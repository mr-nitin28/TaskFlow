"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { useToast } from "@/components/ui/Toast";
import { useData } from "@/context/DataContext";
import {
  Project,
  RiskImpact,
  RiskItem,
  RiskLikelihood,
  RiskStatus,
  TeamMember,
} from "@/types";
import {
  calculateExtendedRiskSummary,
  generateRiskRegisterCsv,
  isRiskReviewOverdue,
} from "@/lib/riskScoring";
import WorkspaceScopeBar from "@/components/shared/WorkspaceScopeBar";
import RiskTelemetryStrip from "./RiskTelemetryStrip";
import RiskHeatmapMatrix from "./RiskHeatmapMatrix";
import RiskAssessmentForm from "./RiskAssessmentForm";
import RiskRegisterView, { RiskDetailDrawer } from "./RiskRegisterView";

interface RisksWorkspaceProps {
  /** If provided, locks view to a single project (used inside /dashboard/projects) */
  lockedProject?: Project;
  onNavigateToBug?: (bugDisplayOrId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
}

/**
 * Executive Risk Desk Console supporting Portfolio Mode ("All Projects")
 * and Locked Single-Project Mode across Guest and Registered accounts.
 */
export default function RisksWorkspace({
  lockedProject,
  onNavigateToBug,
  onNavigateToTask,
}: RisksWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const {
    projects,
    risks,
    bugs,
    tasks,
    fetchTeamMembers,
    ensureWorkspaceProject,
    createRisk,
    updateRisk,
    deleteRisk,
  } = useData();

  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── Scope & URL Sync (Standalone mode) ─────────────────
  const urlProjectId = !lockedProject ? searchParams.get("projectId") || "all" : lockedProject.id;
  const [scopeProjectId, setScopeProjectId] = useState<string>(urlProjectId);

  useEffect(() => {
    if (lockedProject) {
      setScopeProjectId(lockedProject.id);
    } else {
      setScopeProjectId(searchParams.get("projectId") || "all");
    }
  }, [lockedProject, searchParams]);

  const effectiveProjectId = lockedProject ? lockedProject.id : scopeProjectId;

  const projectLookup = useMemo(() => {
    const map: Record<string, Project> = {};
    for (const p of projects) {
      map[p.id] = p;
    }
    return map;
  }, [projects]);

  const handleSelectScopeProject = useCallback(
    (nextProjectId: string) => {
      if (lockedProject) return;
      setScopeProjectId(nextProjectId);
      const params = new URLSearchParams(searchParams.toString());
      if (nextProjectId === "all") {
        params.delete("projectId");
      } else {
        params.set("projectId", nextProjectId);
      }
      const q = params.toString();
      router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
    },
    [lockedProject, pathname, router, searchParams]
  );

  // ── Assessment Form State ──────────────────────────────
  const [formProjectId, setFormProjectId] = useState<string>(
    effectiveProjectId !== "all" ? effectiveProjectId : projects[0]?.id || ""
  );
  const [assetName, setAssetName] = useState("");
  const [threatDescription, setThreatDescription] = useState("");
  const [likelihood, setLikelihood] = useState<RiskLikelihood>(3);
  const [impact, setImpact] = useState<RiskImpact>(3);
  const [mitigation, setMitigation] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [reviewDate, setReviewDate] = useState("");
  const [linkedBugId, setLinkedBugId] = useState("");
  const [linkedTaskId, setLinkedTaskId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync target form project when scope changes
  useEffect(() => {
    if (lockedProject) {
      setFormProjectId(lockedProject.id);
    } else if (effectiveProjectId !== "all") {
      setFormProjectId(effectiveProjectId);
    } else if (!formProjectId && projects[0]?.id) {
      setFormProjectId(projects[0].id);
    }
  }, [lockedProject, effectiveProjectId, projects, formProjectId]);

  const activeFormProject = useMemo(() => {
    if (lockedProject) return lockedProject;
    return projects.find((p) => p.id === formProjectId) || projects[0] || null;
  }, [lockedProject, projects, formProjectId]);

  // Fetch team members for active assessment project
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  useEffect(() => {
    const tid = activeFormProject?.teamId;
    if (tid) {
      fetchTeamMembers(tid).then(setTeamMembers).catch(console.error);
    } else {
      setTeamMembers([]);
    }
  }, [activeFormProject?.teamId, fetchTeamMembers]);

  // ── Register Filters & Detail State ────────────────────
  const [selectedHeatmapCell, setSelectedHeatmapCell] = useState<{
    likelihood: number;
    impact: number;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("open");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [detailRiskId, setDetailRiskId] = useState<string | null>(null);

  // Auto-open via ?riskId=...
  useEffect(() => {
    if (lockedProject) return;
    const riskParam = searchParams.get("riskId");
    if (riskParam) {
      const found = risks.find((r) => r.id === riskParam || r.displayId === riskParam);
      if (found) setDetailRiskId(found.id);
    }
  }, [lockedProject, searchParams, risks]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
        return;
      }
      if (e.key === "Escape" && detailRiskId) {
        setDetailRiskId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detailRiskId]);

  // ── Scoped Collections ─────────────────────────────────
  const scopedRisks = useMemo(() => {
    if (effectiveProjectId === "all") return risks;
    return risks.filter((r) => r.projectId === effectiveProjectId);
  }, [risks, effectiveProjectId]);

  const formBugs = useMemo(() => {
    if (!activeFormProject) return bugs;
    return bugs.filter((b) => b.projectId === activeFormProject.id);
  }, [bugs, activeFormProject]);

  const formTasks = useMemo(() => {
    if (!activeFormProject) return tasks;
    return tasks.filter((t) => t.projectId === activeFormProject.id);
  }, [tasks, activeFormProject]);

  const extendedSummary = useMemo(
    () => calculateExtendedRiskSummary(scopedRisks),
    [scopedRisks]
  );

  const openRisks = useMemo(
    () => scopedRisks.filter((r) => r.status === "open" || r.status === "reopened"),
    [scopedRisks]
  );

  const cellRiskCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (let l = 1; l <= 5; l++) {
      for (let i = 1; i <= 5; i++) {
        counts[`${l}-${i}`] = 0;
      }
    }
    for (const r of openRisks) {
      const key = `${r.likelihood}-${r.impact}`;
      if (counts[key] !== undefined) {
        counts[key]++;
      }
    }
    return counts;
  }, [openRisks]);

  const cellMatchingRisks = useMemo(() => {
    if (!selectedHeatmapCell) return [];
    return openRisks.filter(
      (r) =>
        r.likelihood === selectedHeatmapCell.likelihood &&
        r.impact === selectedHeatmapCell.impact
    );
  }, [openRisks, selectedHeatmapCell]);

  const registerRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRisks
      .filter((r) => {
        if (statusFilter === "open" && r.status === "closed") return false;
        if (statusFilter === "closed" && r.status !== "closed") return false;

        if (levelFilter === "high_critical") {
          if (r.level !== "high" && r.level !== "critical") return false;
        } else if (levelFilter !== "all" && r.level !== levelFilter) {
          return false;
        }

        if (overdueOnly && !isRiskReviewOverdue(r)) return false;

        if (selectedHeatmapCell) {
          if (
            r.likelihood !== selectedHeatmapCell.likelihood ||
            r.impact !== selectedHeatmapCell.impact
          ) {
            return false;
          }
        }

        if (q) {
          const match =
            r.displayId.toLowerCase().includes(q) ||
            r.assetName.toLowerCase().includes(q) ||
            r.threatDescription.toLowerCase().includes(q) ||
            r.mitigation.toLowerCase().includes(q);
          if (!match) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.displayId.localeCompare(a.displayId);
      });
  }, [scopedRisks, statusFilter, levelFilter, overdueOnly, selectedHeatmapCell, search]);

  const detailRisk = useMemo(
    () => (detailRiskId ? risks.find((r) => r.id === detailRiskId) || null : null),
    [detailRiskId, risks]
  );

  // ── Handlers ───────────────────────────────────────────
  const handleSubmitAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) {
      toast("Please identify the feature, asset, or component at risk.", "error");
      return;
    }
    if (!threatDescription.trim()) {
      toast("Please describe the specific threat or failure mode.", "error");
      return;
    }
    if (!mitigation.trim()) {
      toast("Please define a concrete mitigation strategy or contingency action.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const preferred =
        lockedProject?.id || formProjectId || (effectiveProjectId !== "all" ? effectiveProjectId : undefined);
      const target = await ensureWorkspaceProject(preferred);

      const selectedOwner = teamMembers.find((m) => m.userId === ownerId);
      const ownerName = selectedOwner
        ? selectedOwner.profile?.displayName || selectedOwner.profile?.email
        : undefined;
      const selectedBug = bugs.find((b) => b.id === linkedBugId);

      const created = await createRisk({
        projectId: target.projectId,
        teamId: target.teamId,
        assetName: assetName.trim(),
        threatDescription: threatDescription.trim(),
        likelihood,
        impact,
        mitigation: mitigation.trim(),
        ownerId: ownerId || undefined,
        ownerName,
        reviewDate: reviewDate || undefined,
        linkedBugId: linkedBugId || undefined,
        linkedBugDisplayId: selectedBug?.displayId,
        linkedTaskId: linkedTaskId || undefined,
        status: "open",
      });

      if (created) {
        toast(`Recorded risk assessment ${created.displayId}`, "success");
        setAssetName("");
        setThreatDescription("");
        setLikelihood(3);
        setImpact(3);
        setMitigation("");
        setOwnerId("");
        setReviewDate("");
        setLinkedBugId("");
        setLinkedTaskId("");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save risk assessment";
      toast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (risk: RiskItem) => {
    const nextStatus: RiskStatus = risk.status === "closed" ? "reopened" : "closed";
    try {
      await updateRisk(risk.id, { status: nextStatus });
      toast(
        `Risk ${risk.displayId} marked as ${nextStatus === "closed" ? "Closed" : "Reopened"}`,
        "success"
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update risk status";
      toast(msg, "error");
    }
  };

  const handleDeleteRisk = async (risk: RiskItem) => {
    if (!window.confirm(`Delete risk assessment ${risk.displayId}?`)) return;
    try {
      await deleteRisk(risk.id);
      setDetailRiskId(null);
      toast(`Risk ${risk.displayId} removed`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete risk";
      toast(msg, "error");
    }
  };

  const handleExportCsv = () => {
    if (registerRows.length === 0) {
      toast("No matching risk records to export", "error");
      return;
    }
    try {
      const scopeName =
        lockedProject?.name ||
        (effectiveProjectId !== "all"
          ? projectLookup[effectiveProjectId]?.name || "Project"
          : "All Projects Portfolio");
      const csvContent = generateRiskRegisterCsv(registerRows, scopeName);
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStr = format(new Date(), "yyyy-MM-dd");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `risk-register-${scopeName.toLowerCase().replace(/\s+/g, "-")}-${dateStr}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast(`Exported ${registerRows.length} risks to CSV`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to export CSV";
      toast(msg, "error");
    }
  };

  const handleNavigateBug = (bugDisplayOrId: string, projId: string) => {
    if (onNavigateToBug) {
      onNavigateToBug(bugDisplayOrId);
      return;
    }
    const params = new URLSearchParams();
    params.set("bugId", bugDisplayOrId);
    if (projId) params.set("projectId", projId);
    router.push(`/dashboard/bugs?${params.toString()}`);
  };

  const handleNavigateTask = (taskId: string) => {
    if (onNavigateToTask) {
      onNavigateToTask(taskId);
      return;
    }
    router.push(`/dashboard/tasks?taskId=${taskId}`);
  };

  return (
    <div className="space-y-6">
      {!lockedProject && (
        <WorkspaceScopeBar
          selectedProjectId={scopeProjectId}
          onSelectProject={handleSelectScopeProject}
          itemLabel={scopedRisks.length === 1 ? "risk assessment" : "risk assessments"}
          scopedCount={scopedRisks.length}
          totalCount={risks.length}
        />
      )}

      {/* Executive Posture Telemetry Strip */}
      <RiskTelemetryStrip
        summary={extendedSummary}
        activeLevelFilter={levelFilter}
        overdueOnly={overdueOnly}
        onSelectHighCritical={() =>
          setLevelFilter((prev) => (prev === "high_critical" ? "all" : "high_critical"))
        }
        onToggleOverdueOnly={() => setOverdueOnly((prev) => !prev)}
      />

      {/* Split Workbench: Interactive Heatmap + Threat Assessment Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <RiskAssessmentForm
            projects={projects}
            showProjectSelector={!lockedProject}
            selectedProjectId={formProjectId}
            onChangeProjectId={setFormProjectId}
            assetName={assetName}
            onChangeAssetName={setAssetName}
            threatDescription={threatDescription}
            onChangeThreatDescription={setThreatDescription}
            likelihood={likelihood}
            onChangeLikelihood={setLikelihood}
            impact={impact}
            onChangeImpact={setImpact}
            mitigation={mitigation}
            onChangeMitigation={setMitigation}
            ownerId={ownerId}
            onChangeOwnerId={setOwnerId}
            reviewDate={reviewDate}
            onChangeReviewDate={setReviewDate}
            linkedBugId={linkedBugId}
            onChangeLinkedBugId={setLinkedBugId}
            linkedTaskId={linkedTaskId}
            onChangeLinkedTaskId={setLinkedTaskId}
            teamMembers={teamMembers}
            projectBugs={formBugs}
            projectTasks={formTasks}
            selectedCell={selectedHeatmapCell}
            cellMatchingRisks={cellMatchingRisks}
            onInspectRisk={(r) => setDetailRiskId(r.id)}
            onClearSelectedCell={() => setSelectedHeatmapCell(null)}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmitAssessment}
          />
        </div>

        <div className="lg:col-span-7">
          <RiskHeatmapMatrix
            cellRiskCounts={cellRiskCounts}
            draftLikelihood={likelihood}
            draftImpact={impact}
            selectedCell={selectedHeatmapCell}
            onSelectCell={setSelectedHeatmapCell}
          />
        </div>
      </div>

      {/* Prioritized Risk Register */}
      <RiskRegisterView
        rows={registerRows}
        totalRisksInScope={scopedRisks.length}
        search={search}
        onChangeSearch={setSearch}
        levelFilter={levelFilter}
        onChangeLevelFilter={setLevelFilter}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        overdueOnly={overdueOnly}
        onToggleOverdueOnly={() => setOverdueOnly((prev) => !prev)}
        selectedHeatmapCell={selectedHeatmapCell}
        onClearHeatmapCell={() => setSelectedHeatmapCell(null)}
        showProjectColumn={!lockedProject && effectiveProjectId === "all"}
        projectLookup={projectLookup}
        onSelectRisk={(r) => setDetailRiskId(r.id)}
        onToggleStatus={handleToggleStatus}
        onExportCsv={handleExportCsv}
        onNavigateToBug={handleNavigateBug}
        onNavigateToTask={handleNavigateTask}
        searchInputRef={searchInputRef}
      />

      <RiskDetailDrawer
        risk={detailRisk}
        project={detailRisk ? projectLookup[detailRisk.projectId] : null}
        onClose={() => setDetailRiskId(null)}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteRisk}
        onNavigateToBug={handleNavigateBug}
        onNavigateToTask={handleNavigateTask}
      />
    </div>
  );
}
