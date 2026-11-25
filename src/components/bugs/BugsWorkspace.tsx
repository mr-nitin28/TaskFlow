"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Kanban, Plus, Search, Table2 } from "lucide-react";
import Button from "@/components/ui/Button";
import CustomSelect from "@/components/ui/CustomSelect";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import {
  BugPriority,
  BugProofType,
  BugReport,
  BugResolutionStatus,
  BugSeverity,
  Project,
  TeamMember,
} from "@/types";
import { calculateBugPipelineMetrics } from "@/lib/testBugHelpers";
import WorkspaceScopeBar from "@/components/shared/WorkspaceScopeBar";
import BugPipelineStrip from "./BugPipelineStrip";
import BugRegisterView from "./BugRegisterView";
import BugDetailDrawer from "./BugDetailDrawer";
import {
  BugFormModal,
  BugProofModal,
  BugReopenModal,
  BugTriageModal,
} from "./BugModals";

export interface InitialBugPrefill {
  title: string;
  linkedTestId: string;
  linkedTestDisplayId: string;
  linkedTestRunId: string;
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  severity: "low" | "medium" | "high" | "critical";
  priority: "low" | "medium" | "high";
}

interface BugsWorkspaceProps {
  /** If provided, locks view to a single project (used inside /dashboard/projects) */
  lockedProject?: Project;
  initialNewBugData?: InitialBugPrefill | null;
  onClearInitialNewBug?: () => void;
  onNavigateToTask?: (taskId: string) => void;
  onNavigateToTestCase?: (tcId: string) => void;
  showCreateTrigger?: boolean;
  externalCreateTriggerCount?: number;
}

/**
 * Evidence-first Defect Triage & Resolution Studio supporting Portfolio Mode ("All Projects")
 * and Locked Single-Project Mode across Guest and Registered accounts.
 */
export default function BugsWorkspace({
  lockedProject,
  initialNewBugData,
  onClearInitialNewBug,
  onNavigateToTask,
  onNavigateToTestCase,
  showCreateTrigger = true,
  externalCreateTriggerCount = 0,
}: BugsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    projects,
    bugs,
    testCases,
    testRuns,
    tasks,
    fetchTeamMembers,
    ensureWorkspaceProject,
    createBug,
    updateBug,
    deleteBug,
    createTask,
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

  // ── Filters & View State ───────────────────────────────
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [resolutionFilter, setResolutionFilter] = useState("all");
  const [proofFilter, setProofFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "board">("table");

  // ── Modals & Drawer State ──────────────────────────────
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingBug, setEditingBug] = useState<BugReport | null>(null);
  const [detailBugId, setDetailBugId] = useState<string | null>(null);
  const [proofModalBug, setProofModalBug] = useState<BugReport | null>(null);
  const [reopenModalBug, setReopenModalBug] = useState<BugReport | null>(null);
  const [reopenReasonText, setReopenReasonText] = useState("");

  // Triage: Create or link fix task
  const [triageBug, setTriageBug] = useState<BugReport | null>(null);
  const [selectedTaskToLink, setSelectedTaskToLink] = useState("");
  const [fixTaskAssignee, setFixTaskAssignee] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  // ── Form State for Create / Edit ───────────────────────
  const [formProjectId, setFormProjectId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formSeverity, setFormSeverity] = useState<BugSeverity>("medium");
  const [formPriority, setFormPriority] = useState<BugPriority>("medium");
  const [formSteps, setFormSteps] = useState("");
  const [formExpected, setFormExpected] = useState("");
  const [formActual, setFormActual] = useState("");
  const [formLinkedTestId, setFormLinkedTestId] = useState("");
  const [formLinkedTestRunId, setFormLinkedTestRunId] = useState("");
  const [formProofType, setFormProofType] = useState<BugProofType>("none");
  const [formProofContent, setFormProofContent] = useState("");
  const [formProofContributor, setFormProofContributor] = useState(
    user?.email?.split("@")[0] || "Contributor"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hydrate incoming prefilled bug (prop bridge for Projects tab)
  useEffect(() => {
    if (!initialNewBugData) return;
    setEditingBug(null);
    setFormProjectId(lockedProject?.id || "");
    setFormTitle(initialNewBugData.title);
    setFormSeverity(initialNewBugData.severity);
    setFormPriority(initialNewBugData.priority);
    setFormSteps(initialNewBugData.stepsToReproduce);
    setFormExpected(initialNewBugData.expectedResult);
    setFormActual(initialNewBugData.actualResult);
    setFormLinkedTestId(initialNewBugData.linkedTestId);
    setFormLinkedTestRunId(initialNewBugData.linkedTestRunId);
    setFormProofType("none");
    setFormProofContent("");
    setIsCreateModalOpen(true);
    if (onClearInitialNewBug) onClearInitialNewBug();
  }, [initialNewBugData, lockedProject?.id, onClearInitialNewBug]);

  // Hydrate standalone URL bridges (?bugId=... or ?newFromRun=...&testCaseId=...)
  const handledRunBridgeRef = useRef<string | null>(null);
  useEffect(() => {
    if (lockedProject) return;

    const bugParam = searchParams.get("bugId");
    if (bugParam) {
      const found = bugs.find((b) => b.id === bugParam || b.displayId === bugParam);
      if (found) setDetailBugId(found.id);
    }

    const runParam = searchParams.get("newFromRun");
    const tcParam = searchParams.get("testCaseId");
    if (runParam && tcParam && handledRunBridgeRef.current !== runParam) {
      const targetRun = testRuns.find((r) => r.id === runParam);
      const targetTc = testCases.find((tc) => tc.id === tcParam);
      if (targetRun && targetTc) {
        handledRunBridgeRef.current = runParam;
        setEditingBug(null);
        setFormProjectId(targetTc.projectId);
        setFormTitle(`Failure in ${targetTc.displayId}: ${targetTc.testScenario}`);
        setFormSeverity(targetTc.severity);
        setFormPriority(targetTc.priority);
        setFormSteps(targetRun.snapshotSteps || targetTc.testSteps);
        setFormExpected(targetRun.snapshotExpectedResult || targetTc.expectedResult);
        setFormActual(targetRun.actualResult);
        setFormLinkedTestId(targetTc.id);
        setFormLinkedTestRunId(targetRun.id);
        setFormProofType("none");
        setFormProofContent("");
        setIsCreateModalOpen(true);
      }
    }
  }, [lockedProject, searchParams, bugs, testRuns, testCases]);

  // Load team members when triage opens on a bug's team
  useEffect(() => {
    const teamId = triageBug?.teamId || lockedProject?.teamId;
    if (teamId) {
      fetchTeamMembers(teamId).then(setTeamMembers).catch(console.error);
    }
  }, [triageBug?.teamId, lockedProject?.teamId, fetchTeamMembers]);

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

      if (e.key === "Escape") {
        if (reopenModalBug) setReopenModalBug(null);
        else if (proofModalBug) setProofModalBug(null);
        else if (triageBug) setTriageBug(null);
        else if (isCreateModalOpen) setIsCreateModalOpen(false);
        else if (detailBugId) setDetailBugId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [reopenModalBug, proofModalBug, triageBug, isCreateModalOpen, detailBugId]);

  // ── Scoped Collections ─────────────────────────────────
  const scopedBugs = useMemo(() => {
    if (effectiveProjectId === "all") return bugs;
    return bugs.filter((b) => b.projectId === effectiveProjectId);
  }, [bugs, effectiveProjectId]);

  const pipelineMetrics = useMemo(
    () => calculateBugPipelineMetrics(scopedBugs),
    [scopedBugs]
  );

  const filteredBugs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedBugs.filter((b) => {
      const matchSearch =
        !q ||
        b.displayId.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.stepsToReproduce.toLowerCase().includes(q);
      if (!matchSearch) return false;

      if (severityFilter !== "all") {
        if (severityFilter === "critical_high") {
          if (b.severity !== "critical" && b.severity !== "high") return false;
        } else if (b.severity !== severityFilter) {
          return false;
        }
      }
      if (priorityFilter !== "all" && b.priority !== priorityFilter) return false;
      if (resolutionFilter !== "all" && b.resolutionStatus !== resolutionFilter) return false;

      if (proofFilter === "with_proof" && (!b.proofContent || b.proofType === "none")) return false;
      if (proofFilter === "missing_proof" && b.proofType !== "none" && b.proofContent) return false;

      return true;
    });
  }, [scopedBugs, search, severityFilter, priorityFilter, resolutionFilter, proofFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    severityFilter !== "all" ||
    priorityFilter !== "all" ||
    resolutionFilter !== "all" ||
    proofFilter !== "all";

  const clearAllFilters = () => {
    setSearch("");
    setSeverityFilter("all");
    setPriorityFilter("all");
    setResolutionFilter("all");
    setProofFilter("all");
  };

  const detailBug = useMemo(
    () => (detailBugId ? bugs.find((b) => b.id === detailBugId) || null : null),
    [detailBugId, bugs]
  );

  // Scoped cases for bug creation dropdown
  const formTargetProjectId =
    lockedProject?.id || formProjectId || (effectiveProjectId !== "all" ? effectiveProjectId : projects[0]?.id || "");
  const formCases = useMemo(() => {
    if (!formTargetProjectId) return testCases;
    return testCases.filter((tc) => tc.projectId === formTargetProjectId);
  }, [testCases, formTargetProjectId]);

  const triageTasks = useMemo(() => {
    if (!triageBug) return [];
    return tasks.filter((t) => t.projectId === triageBug.projectId);
  }, [tasks, triageBug]);

  // ── Handlers ───────────────────────────────────────────
  const openCreateModal = useCallback(() => {
    setEditingBug(null);
    setFormProjectId(
      effectiveProjectId !== "all" ? effectiveProjectId : projects[0]?.id || ""
    );
    setFormTitle("");
    setFormSeverity("medium");
    setFormPriority("medium");
    setFormSteps("");
    setFormExpected("");
    setFormActual("");
    setFormLinkedTestId("");
    setFormLinkedTestRunId("");
    setFormProofType("none");
    setFormProofContent("");
    setFormProofContributor(user?.email?.split("@")[0] || "Contributor");
    setIsCreateModalOpen(true);
  }, [effectiveProjectId, projects, user?.email]);

  useEffect(() => {
    if (externalCreateTriggerCount > 0) {
      openCreateModal();
    }
  }, [externalCreateTriggerCount, openCreateModal]);

  const openEditModal = (bug: BugReport, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingBug(bug);
    setFormProjectId(bug.projectId);
    setFormTitle(bug.title);
    setFormSeverity(bug.severity);
    setFormPriority(bug.priority);
    setFormSteps(bug.stepsToReproduce);
    setFormExpected(bug.expectedResult);
    setFormActual(bug.actualResult);
    setFormLinkedTestId(bug.linkedTestId || "");
    setFormLinkedTestRunId(bug.linkedTestRunId || "");
    setFormProofType(bug.proofType);
    setFormProofContent(bug.proofContent || "");
    setFormProofContributor(bug.proofContributorName || "");
    setIsCreateModalOpen(true);
  };

  const handleSaveBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast("Please provide a concise summary title for this defect.", "error");
      return;
    }
    if (!formSteps.trim()) {
      toast("Please list the steps required to reproduce this defect.", "error");
      return;
    }
    if (!formExpected.trim() || !formActual.trim()) {
      toast("Please describe both expected behavior and observed actual result.", "error");
      return;
    }
    if (formProofType !== "none" && !formProofContent.trim()) {
      toast(
        formProofType === "image"
          ? "Please provide a screenshot URL for proof or choose 'None'."
          : "Please paste console/error log output or choose 'None'.",
        "error"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingBug) {
        await updateBug(editingBug.id, {
          title: formTitle.trim(),
          severity: formSeverity,
          priority: formPriority,
          stepsToReproduce: formSteps.trim(),
          expectedResult: formExpected.trim(),
          actualResult: formActual.trim(),
          linkedTestId: formLinkedTestId || undefined,
          proofType: formProofType,
          proofContent: formProofContent.trim() || undefined,
          proofContributorName: formProofContributor.trim() || undefined,
        });
        toast(`Updated bug ${editingBug.displayId}`, "success");
      } else {
        const preferred =
          lockedProject?.id || formProjectId || (effectiveProjectId !== "all" ? effectiveProjectId : undefined);
        const target = await ensureWorkspaceProject(preferred);
        const created = await createBug({
          projectId: target.projectId,
          teamId: target.teamId,
          title: formTitle.trim(),
          severity: formSeverity,
          priority: formPriority,
          stepsToReproduce: formSteps.trim(),
          expectedResult: formExpected.trim(),
          actualResult: formActual.trim(),
          linkedTestId: formLinkedTestId || undefined,
          linkedTestRunId: formLinkedTestRunId || undefined,
          proofType: formProofType,
          proofContent: formProofContent.trim() || undefined,
          proofContributorName: formProofContributor.trim() || user?.email || "Reporter",
          resolutionStatus: "open",
        });
        if (created) {
          toast(`Filed bug ${created.displayId}`, "success");
        }
      }
      setIsCreateModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save bug report";
      toast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseBug = async (bug: BugReport, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await updateBug(bug.id, { resolutionStatus: "closed" });
      toast(`Bug ${bug.displayId} verified and closed`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to close bug";
      toast(msg, "error");
    }
  };

  const handleMoveStage = async (bug: BugReport, nextStatus: BugResolutionStatus) => {
    try {
      await updateBug(bug.id, { resolutionStatus: nextStatus });
      toast(`Moved ${bug.displayId} stage updated`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update bug stage";
      toast(msg, "error");
    }
  };

  const handleConfirmReopen = async () => {
    if (!reopenModalBug) return;
    if (!reopenReasonText.trim()) {
      toast("Please provide a reason for reopening this defect.", "error");
      return;
    }
    try {
      await updateBug(reopenModalBug.id, {
        resolutionStatus: "reopened",
        reopenReason: reopenReasonText.trim(),
      });
      toast(`Bug ${reopenModalBug.displayId} reopened`, "success");
      setReopenModalBug(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reopen bug";
      toast(msg, "error");
    }
  };

  const handleDeleteBug = async (bug: BugReport, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Delete bug report ${bug.displayId}?`)) return;
    try {
      await deleteBug(bug.id);
      if (detailBugId === bug.id) setDetailBugId(null);
      toast(`Bug ${bug.displayId} removed`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete bug";
      toast(msg, "error");
    }
  };

  const handleCreateFixTask = async () => {
    if (!triageBug) return;
    try {
      const createdTask = await createTask({
        title: `Fix ${triageBug.displayId}: ${triageBug.title}`,
        description: `Bug Details:\nSteps: ${triageBug.stepsToReproduce}\nExpected: ${triageBug.expectedResult}\nActual: ${triageBug.actualResult}`,
        priority: triageBug.priority,
        status: "todo",
        projectId: triageBug.projectId,
        teamId: triageBug.teamId,
        assignedTo: fixTaskAssignee || undefined,
      });
      if (createdTask) {
        await updateBug(triageBug.id, {
          linkedTaskId: createdTask.id,
          resolutionStatus: "in_progress",
        });
        toast("Created fix task and moved bug to In Progress", "success");
        setTriageBug(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create fix task";
      toast(msg, "error");
    }
  };

  const handleLinkExistingTask = async () => {
    if (!triageBug || !selectedTaskToLink) return;
    try {
      await updateBug(triageBug.id, {
        linkedTaskId: selectedTaskToLink,
        resolutionStatus: "in_progress",
      });
      toast("Linked existing task and moved bug to In Progress", "success");
      setTriageBug(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to link task";
      toast(msg, "error");
    }
  };

  const handleNavigateTestCase = (tcId: string, projId: string) => {
    if (onNavigateToTestCase) {
      onNavigateToTestCase(tcId);
      return;
    }
    const params = new URLSearchParams();
    params.set("caseId", tcId);
    if (projId) params.set("projectId", projId);
    router.push(`/dashboard/test-cases?${params.toString()}`);
  };

  const handleNavigateTask = (taskId: string) => {
    if (onNavigateToTask) {
      onNavigateToTask(taskId);
      return;
    }
    router.push(`/dashboard/tasks?taskId=${taskId}`);
  };

  return (
    <div className="space-y-5">
      {!lockedProject && (
        <WorkspaceScopeBar
          selectedProjectId={scopeProjectId}
          onSelectProject={handleSelectScopeProject}
          itemLabel={scopedBugs.length === 1 ? "bug report" : "bug reports"}
          scopedCount={scopedBugs.length}
          totalCount={bugs.length}
        />
      )}

      {/* Stage Funnel & Health Telemetry */}
      <BugPipelineStrip
        metrics={pipelineMetrics}
        activeStageFilter={resolutionFilter}
        onSelectStageFilter={setResolutionFilter}
        onSelectCriticalHigh={() =>
          setSeverityFilter((prev) => (prev === "critical_high" ? "all" : "critical_high"))
        }
      />

      {/* Search, Filters & View Switcher */}
      <div className="bg-white border border-border-default rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-56">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Bug ID, summary, or reproduction steps (press /)..."
              aria-label="Search bug reports"
              className="w-full pl-10 pr-4 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] font-semibold focus:outline-none focus:border-[#5D1C6A] focus:bg-white transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CustomSelect
              ariaLabel="Filter by severity"
              value={severityFilter}
              onChange={setSeverityFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Severities" },
                {
                  value: "critical_high",
                  label: "Critical & High",
                  icon: <span className="w-2 h-2 rounded-full bg-rose-600" />,
                },
                {
                  value: "critical",
                  label: "Critical",
                  icon: <span className="w-2 h-2 rounded-full bg-[#DC2626]" />,
                },
                {
                  value: "high",
                  label: "High",
                  icon: <span className="w-2 h-2 rounded-full bg-[#EA580C]" />,
                },
                {
                  value: "medium",
                  label: "Medium",
                  icon: <span className="w-2 h-2 rounded-full bg-[#D97706]" />,
                },
                {
                  value: "low",
                  label: "Low",
                  icon: <span className="w-2 h-2 rounded-full bg-[#16A34A]" />,
                },
              ]}
            />

            <CustomSelect
              ariaLabel="Filter by priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Priorities" },
                {
                  value: "high",
                  label: "High",
                  icon: <span className="w-2 h-2 rounded-full bg-[#E11D48]" />,
                },
                {
                  value: "medium",
                  label: "Medium",
                  icon: <span className="w-2 h-2 rounded-full bg-[#CA5995]" />,
                },
                {
                  value: "low",
                  label: "Low",
                  icon: <span className="w-2 h-2 rounded-full bg-[#5D1C6A]" />,
                },
              ]}
            />

            <CustomSelect
              ariaLabel="Filter by evidence status"
              value={proofFilter}
              onChange={setProofFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Evidence" },
                {
                  value: "with_proof",
                  label: "With Proof Only",
                  icon: <span className="w-2 h-2 rounded-full bg-emerald-500" />,
                },
                {
                  value: "missing_proof",
                  label: "Missing Proof",
                  icon: <span className="w-2 h-2 rounded-full bg-amber-500" />,
                },
              ]}
            />

            {/* Register vs Board Switch */}
            <div className="flex items-center bg-surface-sunken p-1 rounded-xl border border-border-default text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  viewMode === "table"
                    ? "bg-white text-[#5D1C6A] shadow-2xs"
                    : "text-text-muted hover:text-[#2D0A35]"
                }`}
              >
                <Table2 size={13} /> Register
              </button>
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  viewMode === "board"
                    ? "bg-white text-[#5D1C6A] shadow-2xs"
                    : "text-text-muted hover:text-[#2D0A35]"
                }`}
              >
                <Kanban size={13} /> Board
              </button>
            </div>

            {showCreateTrigger && (
              <Button
                onClick={openCreateModal}
                className="bg-rose-600 hover:bg-rose-700 text-white shadow-md shrink-0"
              >
                <Plus size={16} /> Report Bug
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Register Table / Kanban Board / Mobile Cards */}
      <BugRegisterView
        bugs={filteredBugs}
        totalBugsInScope={scopedBugs.length}
        hasActiveFilters={hasActiveFilters}
        viewMode={viewMode}
        showProjectColumn={!lockedProject && effectiveProjectId === "all"}
        projectLookup={projectLookup}
        testCases={testCases}
        tasks={tasks}
        onClearFilters={clearAllFilters}
        onSelectBug={(b) => setDetailBugId(b.id)}
        onOpenTriage={(b, e) => {
          if (e) e.stopPropagation();
          setTriageBug(b);
          setSelectedTaskToLink("");
          setFixTaskAssignee("");
        }}
        onCloseBug={handleCloseBug}
        onEditBug={openEditModal}
        onDeleteBug={handleDeleteBug}
        onOpenProof={(b, e) => {
          if (e) e.stopPropagation();
          setProofModalBug(b);
        }}
        onNavigateToTestCase={handleNavigateTestCase}
        onNavigateToTask={handleNavigateTask}
        onMoveStage={handleMoveStage}
      />

      {/* Modals & Drawer */}
      <BugFormModal
        isOpen={isCreateModalOpen}
        editingBug={editingBug}
        projects={projects}
        showProjectSelector={!lockedProject}
        selectedProjectId={formProjectId}
        onChangeProjectId={setFormProjectId}
        projectCases={formCases}
        formTitle={formTitle}
        onChangeTitle={setFormTitle}
        formSeverity={formSeverity}
        onChangeSeverity={setFormSeverity}
        formPriority={formPriority}
        onChangePriority={setFormPriority}
        formLinkedTestId={formLinkedTestId}
        onChangeLinkedTestId={setFormLinkedTestId}
        formSteps={formSteps}
        onChangeSteps={setFormSteps}
        formExpected={formExpected}
        onChangeExpected={setFormExpected}
        formActual={formActual}
        onChangeActual={setFormActual}
        formProofType={formProofType}
        onChangeProofType={setFormProofType}
        formProofContent={formProofContent}
        onChangeProofContent={setFormProofContent}
        formProofContributor={formProofContributor}
        onChangeProofContributor={setFormProofContributor}
        isSubmitting={isSubmitting}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleSaveBug}
      />

      <BugTriageModal
        bug={triageBug}
        teamMembers={teamMembers}
        projectTasks={triageTasks}
        fixTaskAssignee={fixTaskAssignee}
        onChangeAssignee={setFixTaskAssignee}
        selectedTaskToLink={selectedTaskToLink}
        onChangeSelectedTask={setSelectedTaskToLink}
        onCreateFixTask={handleCreateFixTask}
        onLinkExistingTask={handleLinkExistingTask}
        onClose={() => setTriageBug(null)}
      />

      <BugProofModal bug={proofModalBug} onClose={() => setProofModalBug(null)} />

      <BugReopenModal
        bug={reopenModalBug}
        reopenReason={reopenReasonText}
        onChangeReason={setReopenReasonText}
        onConfirm={handleConfirmReopen}
        onClose={() => setReopenModalBug(null)}
      />

      <BugDetailDrawer
        bug={detailBug}
        project={detailBug ? projectLookup[detailBug.projectId] : null}
        linkedTestCase={
          detailBug?.linkedTestId
            ? testCases.find((tc) => tc.id === detailBug.linkedTestId) || null
            : null
        }
        linkedTask={
          detailBug?.linkedTaskId
            ? tasks.find((t) => t.id === detailBug.linkedTaskId) || null
            : null
        }
        onClose={() => setDetailBugId(null)}
        onEdit={(b) => {
          setDetailBugId(null);
          openEditModal(b);
        }}
        onCloseBug={handleCloseBug}
        onReopenBug={(b) => {
          setReopenModalBug(b);
          setReopenReasonText("");
        }}
        onOpenTriage={(b) => {
          setTriageBug(b);
          setSelectedTaskToLink("");
          setFixTaskAssignee("");
        }}
        onDeleteBug={handleDeleteBug}
        onNavigateToTestCase={handleNavigateTestCase}
        onNavigateToTask={handleNavigateTask}
        onOpenProofModal={(b) => setProofModalBug(b)}
      />
    </div>
  );
}
