"use client";

import React, { useState, useMemo } from "react";
import {
  RiskItem,
  Project,
  TeamMember,
  RiskLikelihood,
  RiskImpact,
  RiskLevel,
  RiskStatus,
} from "@/types";
import { useData } from "@/context/DataContext";
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Download,
  Search,
  X,
  RotateCcw,
  Bug,
  CheckSquare,
  HelpCircle,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  calculateRiskScore,
  getRiskLevel,
  calculateRiskSummary,
  generateRiskRegisterCsv,
  RISK_LEVEL_CONFIG,
} from "@/lib/riskScoring";

interface ProjectRisksViewProps {
  project: Project;
  onNavigateToBug?: (bugId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
}

export default function ProjectRisksView({
  project,
  onNavigateToBug,
  onNavigateToTask,
}: ProjectRisksViewProps) {
  const { toast } = useToast();
  const {
    risks,
    bugs,
    tasks,
    fetchTeamMembers,
    createRisk,
    updateRisk,
    deleteRisk,
  } = useData();

  // ── Team Members & Linked Data ──────────────────────────
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  React.useEffect(() => {
    if (project.teamId) {
      fetchTeamMembers(project.teamId).then(setTeamMembers).catch(console.error);
    }
  }, [project.teamId, fetchTeamMembers]);

  // Project-scoped data
  const projectRisks = useMemo(() => {
    return risks.filter((r) => r.projectId === project.id);
  }, [risks, project.id]);

  const projectBugs = useMemo(() => {
    return bugs.filter((b) => b.projectId === project.id);
  }, [bugs, project.id]);

  const projectTasks = useMemo(() => {
    return tasks.filter((t) => t.projectId === project.id);
  }, [tasks, project.id]);

  // ── 1. Summary Row Computation (Open Risks Scope) ────────
  const summaryMetrics = useMemo(() => {
    return calculateRiskSummary(projectRisks);
  }, [projectRisks]);

  // ── Form State: Assess New Risk (Desktop Left Panel) ─────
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

  // Live draft score and level from form sliders
  const draftScore = useMemo(() => {
    return calculateRiskScore(likelihood, impact);
  }, [likelihood, impact]);

  const draftLevel = useMemo(() => {
    return getRiskLevel(draftScore);
  }, [draftScore]);

  // ── 4. Heatmap Cell Matrix ──────────────────────────────
  // 5x5 grid: Impact 1..5 (left to right), Likelihood 5..1 (top to bottom)
  // Saved open-risk counts per cell
  const openRisks = useMemo(() => {
    return projectRisks.filter((r) => r.status === "open" || r.status === "reopened");
  }, [projectRisks]);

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

  // Heatmap interactive cell filter
  const [selectedHeatmapCell, setSelectedHeatmapCell] = useState<{
    likelihood: number;
    impact: number;
  } | null>(null);

  // ── 5. Risk Register Filters & Sort ──────────────────────
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("open"); // Default to open risks

  // Modals & Detail
  const [detailRisk, setDetailRisk] = useState<RiskItem | null>(null);

  // Filtered & Sorted Risks for the Register
  const registerRows = useMemo(() => {
    return projectRisks
      .filter((r) => {
        // Status filter (open, closed, all)
        if (statusFilter === "open" && r.status === "closed") return false;
        if (statusFilter === "closed" && r.status !== "closed") return false;

        // Level filter
        if (levelFilter !== "all" && r.level !== levelFilter) return false;

        // Heatmap cell filter
        if (selectedHeatmapCell) {
          if (
            r.likelihood !== selectedHeatmapCell.likelihood ||
            r.impact !== selectedHeatmapCell.impact
          ) {
            return false;
          }
        }

        // Search by asset or threat
        if (search.trim()) {
          const q = search.toLowerCase();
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
        // Sort highest score first with stable tie-breaker (displayId desc)
        if (b.score !== a.score) return b.score - a.score;
        return b.displayId.localeCompare(a.displayId);
      });
  }, [projectRisks, statusFilter, levelFilter, selectedHeatmapCell, search]);

  // ── Handlers ───────────────────────────────────────────
  const handleSubmitAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) {
      toast("Please identify the feature, asset, or component at risk.", "error");
      return;
    }
    if (!threatDescription.trim()) {
      toast("Please describe the specific threat, vulnerability, or failure mode.", "error");
      return;
    }
    if (!mitigation.trim()) {
      toast("Please define a concrete mitigation strategy or contingency plan.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedOwner = teamMembers.find((m) => m.userId === ownerId);
      const ownerName = selectedOwner
        ? selectedOwner.profile?.displayName || selectedOwner.profile?.email
        : undefined;

      const selectedBug = projectBugs.find((b) => b.id === linkedBugId);

      const created = await createRisk({
        projectId: project.id,
        teamId: project.teamId,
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
        // Reset form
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

  const handleExportCsv = () => {
    if (registerRows.length === 0) {
      toast("No matching risk records to export", "error");
      return;
    }

    try {
      const csvContent = generateRiskRegisterCsv(registerRows, project.name);
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStr = format(new Date(), "yyyy-MM-dd");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `risk-register-${project.name.toLowerCase().replace(/\s+/g, "-")}-${dateStr}.csv`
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

  const handleToggleRiskStatus = async (risk: RiskItem) => {
    const nextStatus: RiskStatus = risk.status === "closed" ? "reopened" : "closed";
    try {
      await updateRisk(risk.id, { status: nextStatus });
      toast(
        `Risk ${risk.displayId} marked as ${nextStatus === "closed" ? "Closed" : "Reopened"}`,
        "success"
      );
      if (detailRisk?.id === risk.id) {
        setDetailRisk({ ...detailRisk, status: nextStatus });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update risk status";
      toast(msg, "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Summary Row (4 Equal-Width Cards) ─────────── */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Open Risk Portfolio · Scope: Metrics computed from all open risks in {project.name}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Risks */}
          <div className="bg-white border border-border-default rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#5D1C6A]" />
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Total Risks
                </span>
                <span className="text-2xl font-black text-[#2D0A35] font-mono">
                  {summaryMetrics.totalRisks}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50 text-[#5D1C6A]">
                <ShieldAlert size={20} />
              </div>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 font-medium">
              Active open threats
            </div>
          </div>

          {/* Card 2: High & Critical */}
          <div className="bg-white border border-border-default rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  High & Critical
                </span>
                <span className="text-2xl font-black text-rose-600 font-mono">
                  {summaryMetrics.highCritical}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle size={20} />
              </div>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 font-medium">
              Scores 13–25 requiring mitigation
            </div>
          </div>

          {/* Card 3: Low & Medium */}
          <div className="bg-white border border-border-default rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Low & Medium
                </span>
                <span className="text-2xl font-black text-amber-600 font-mono">
                  {summaryMetrics.lowMedium}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                <CheckCircle2 size={20} />
              </div>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 font-medium">
              Scores 1–12 monitored
            </div>
          </div>

          {/* Card 4: Average Score */}
          <div className="bg-white border border-border-default rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#CA5995]" />
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Average Score
                </span>
                <span className="text-2xl font-black text-[#5D1C6A] font-mono">
                  {summaryMetrics.formattedAverage}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-pink-50 text-[#CA5995]">
                <TrendingUp size={20} />
              </div>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 font-medium">
              Mean score across open risks
            </div>
          </div>
        </div>
      </div>

      {/* ── 2 & 4. Two Panels: Assess New Risk & Risk Heatmap ─ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Panel: Assess New Risk (5 cols on desktop) */}
        <div className="lg:col-span-5 bg-white border border-border-default rounded-3xl p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-extrabold text-[#2D0A35] text-base flex items-center gap-2">
              <ShieldAlert size={18} className="text-[#5D1C6A]" /> Assess New Risk
            </h3>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border font-mono"
              style={{
                backgroundColor: RISK_LEVEL_CONFIG[draftLevel].bg,
                color: RISK_LEVEL_CONFIG[draftLevel].color,
                borderColor: RISK_LEVEL_CONFIG[draftLevel].border,
              }}
            >
              L{likelihood} × I{impact} = {draftScore} ({RISK_LEVEL_CONFIG[draftLevel].label})
            </span>
          </div>

          <form onSubmit={handleSubmitAssessment} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Asset Name *
              </label>
              <input
                type="text"
                required
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="e.g. Customer Onboarding Service, Billing Gateway"
                className="w-full px-3.5 py-2 border rounded-xl text-xs font-semibold focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Threat Description *
              </label>
              <textarea
                required
                rows={2}
                value={threatDescription}
                onChange={(e) => setThreatDescription(e.target.value)}
                placeholder="e.g. New customers may miss Monday onboarding due to invite failure"
                className="w-full px-3.5 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>

            {/* Integer Sliders 1 to 5 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-sunken p-3.5 rounded-2xl border border-border-default">
              {/* Likelihood Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-bold text-[#2D0A35]">
                  <span>Likelihood</span>
                  <span className="font-mono text-[#5D1C6A] bg-white px-2 py-0.5 rounded-md border text-[11px]">
                    L: {likelihood}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={likelihood}
                  onChange={(e) => setLikelihood(parseInt(e.target.value, 10) as RiskLikelihood)}
                  className="w-full accent-[#5D1C6A] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>1: Rare</span>
                  <span>5: Almost certain</span>
                </div>
              </div>

              {/* Impact Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-bold text-[#2D0A35]">
                  <span>Impact</span>
                  <span className="font-mono text-[#5D1C6A] bg-white px-2 py-0.5 rounded-md border text-[11px]">
                    I: {impact}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={impact}
                  onChange={(e) => setImpact(parseInt(e.target.value, 10) as RiskImpact)}
                  className="w-full accent-[#5D1C6A] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>1: Negligible</span>
                  <span>5: Catastrophic</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Mitigation Action *
              </label>
              <textarea
                required
                rows={2}
                value={mitigation}
                onChange={(e) => setMitigation(e.target.value)}
                placeholder="e.g. Provide manual invite bypass, deploy hotfix before Monday release"
                className="w-full px-3.5 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Owner
                </label>
                <select
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.profile?.displayName || m.profile?.email || "Team Member"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Review Date
                </label>
                <input
                  type="date"
                  value={reviewDate}
                  onChange={(e) => setReviewDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Link Bug
                </label>
                <select
                  value={linkedBugId}
                  onChange={(e) => setLinkedBugId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold focus:outline-none"
                >
                  <option value="">None</option>
                  {projectBugs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.displayId}: {b.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Link Task
                </label>
                <select
                  value={linkedTaskId}
                  onChange={(e) => setLinkedTaskId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-semibold focus:outline-none"
                >
                  <option value="">None</option>
                  {projectTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              type="submit"
              loading={isSubmitting}
              className="w-full bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md"
            >
              Submit Assessment
            </Button>
          </form>
        </div>

        {/* Right Panel: Risk Heatmap (7 cols on desktop) */}
        <div className="lg:col-span-7 bg-white border border-border-default rounded-3xl p-5 md:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="font-extrabold text-[#2D0A35] text-base">
                Risk Heatmap (5×5 Matrix)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Click any matrix cell to filter open risks in the register below.
              </p>
            </div>
            {selectedHeatmapCell && (
              <button
                onClick={() => setSelectedHeatmapCell(null)}
                className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-900 text-xs font-bold hover:bg-purple-200 transition-colors cursor-pointer flex items-center gap-1"
              >
                Filtered: L{selectedHeatmapCell.likelihood}×I{selectedHeatmapCell.impact} <X size={13} />
              </button>
            )}
          </div>

          {/* 5x5 Matrix Layout */}
          <div className="w-full overflow-x-auto pb-2">
            <div className="min-w-110 space-y-2">
              {/* Likelihood 5 down to 1 (Y-Axis) */}
              {[5, 4, 3, 2, 1].map((l) => (
                <div key={l} className="flex items-center gap-2">
                  <div className="w-12 text-right text-[11px] font-bold text-slate-500 shrink-0 font-mono">
                    L: {l}
                  </div>
                  <div className="grid grid-cols-5 gap-2 flex-1">
                    {[1, 2, 3, 4, 5].map((i) => {
                      const score = calculateRiskScore(l, i);
                      const level = getRiskLevel(score);
                      const cfg = RISK_LEVEL_CONFIG[level];
                      const count = cellRiskCounts[`${l}-${i}`] || 0;
                      const isDraftPosition = likelihood === l && impact === i;
                      const isCellSelected =
                        selectedHeatmapCell?.likelihood === l &&
                        selectedHeatmapCell?.impact === i;

                      return (
                        <div
                          key={i}
                          onClick={() => {
                            if (isCellSelected) {
                              setSelectedHeatmapCell(null);
                            } else {
                              setSelectedHeatmapCell({ likelihood: l, impact: i });
                            }
                          }}
                          className={`
                            relative h-14 rounded-2xl p-2 flex flex-col justify-between cursor-pointer transition-all duration-150 select-none border
                            ${isCellSelected ? "ring-3 ring-[#5D1C6A] shadow-md scale-[1.02]" : "hover:scale-[1.02]"}
                            ${isDraftPosition ? "outline-2 outline-dashed outline-[#5D1C6A] outline-offset-1" : ""}
                          `}
                          style={{
                            backgroundColor: cfg.bg,
                            borderColor: cfg.border,
                            color: cfg.textColor,
                          }}
                          title={`Likelihood ${l} × Impact ${i} = Score ${score} (${cfg.label}). Saved open risks: ${count}${isDraftPosition ? " [Draft position]" : ""}`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono font-bold leading-none">
                            <span>{score}</span>
                            {/* Draft position indicator indicator chip */}
                            {isDraftPosition && (
                              <span
                                className="w-2 h-2 rounded-full bg-[#5D1C6A] animate-pulse"
                                title="Draft position from form"
                              />
                            )}
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-tight">
                              {level === "critical" ? "Crit" : level.slice(0, 3)}
                            </span>
                            {count > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-white/90 text-slate-900 font-extrabold text-[10px] shadow-2xs font-mono">
                                {count}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Impact 1 up to 5 (X-Axis) */}
              <div className="flex items-center gap-2 pt-1">
                <div className="w-12 text-right text-[10px] font-bold text-slate-400 shrink-0">
                  L \ I
                </div>
                <div className="grid grid-cols-5 gap-2 flex-1 text-center font-mono text-[11px] font-bold text-slate-500">
                  <div>I: 1</div>
                  <div>I: 2</div>
                  <div>I: 3</div>
                  <div>I: 4</div>
                  <div>I: 5</div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Level Legend */}
          <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
              {(Object.entries(RISK_LEVEL_CONFIG) as [RiskLevel, typeof RISK_LEVEL_CONFIG[RiskLevel]][]).map(
                ([lvl, cfg]) => (
                  <div key={lvl} className="flex items-center gap-1.5 font-bold">
                    <span
                      className="w-3.5 h-3.5 rounded-md border"
                      style={{ backgroundColor: cfg.bg, borderColor: cfg.border }}
                    />
                    <span className="text-slate-700 capitalize">
                      {cfg.label} ({cfg.range})
                    </span>
                  </div>
                )
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-[#5D1C6A]" />
              <span>Draft Position</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 5. Risk Register (Full-Width Table Below) ─────── */}
      <div className="bg-white border border-border-default rounded-3xl p-5 md:p-6 shadow-xs space-y-4">
        {/* Register Toolbar: Search, Filters & Export CSV */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Search */}
            <div className="relative flex-1 min-w-50">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by asset, threat, or mitigation..."
                className="w-full pl-9 pr-3.5 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] font-semibold focus:outline-none focus:border-[#5D1C6A] focus:bg-white"
              />
            </div>

            {/* Level Filter */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Level:
              </span>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
              >
                <option value="all">All Levels</option>
                <option value="low">Low (1–5)</option>
                <option value="medium">Medium (6–12)</option>
                <option value="high">High (13–19)</option>
                <option value="critical">Critical (20–25)</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Status:
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
              >
                <option value="open">Open (Default)</option>
                <option value="closed">Closed History</option>
                <option value="all">All Statuses</option>
              </select>
            </div>

            {/* Active Heatmap Cell indicator */}
            {selectedHeatmapCell && (
              <span className="px-2.5 py-1 rounded-xl bg-purple-100 text-[#5D1C6A] font-bold text-xs flex items-center gap-1.5">
                Matrix Cell L{selectedHeatmapCell.likelihood}×I{selectedHeatmapCell.impact}
                <button
                  onClick={() => setSelectedHeatmapCell(null)}
                  className="hover:text-rose-600 cursor-pointer"
                >
                  <X size={12} />
                </button>
              </span>
            )}
          </div>

          {/* Export CSV Button */}
          <Button
            onClick={handleExportCsv}
            variant="secondary"
            className="border-[#CA5995] text-[#5D1C6A] hover:bg-purple-50 shrink-0 font-bold"
          >
            <Download size={14} /> Export CSV
          </Button>
        </div>

        {/* Primary Columns: ID, Asset, Threat, L, I, Score, Level, Mitigation */}
        <div className="overflow-x-auto border border-border-default rounded-2xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-sunken text-[#5D1C6A] border-b border-border-default uppercase tracking-wider font-extrabold text-[11px]">
                <th className="py-3 px-4 font-mono whitespace-nowrap">ID</th>
                <th className="py-3 px-4 min-w-35">Asset</th>
                <th className="py-3 px-4 min-w-50">Threat</th>
                <th className="py-3 px-3 text-center whitespace-nowrap" aria-label="Likelihood">
                  L
                </th>
                <th className="py-3 px-3 text-center whitespace-nowrap" aria-label="Impact">
                  I
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Score</th>
                <th className="py-3 px-3 whitespace-nowrap">Level</th>
                <th className="py-3 px-4 min-w-50">Mitigation</th>
                <th className="py-3 px-3 whitespace-nowrap">Owner</th>
                <th className="py-3 px-3 text-right whitespace-nowrap pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/70 font-medium text-[#2D0A35]">
              {registerRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <div className="max-w-sm mx-auto space-y-2">
                      <HelpCircle size={32} className="mx-auto text-slate-300" />
                      <div className="font-bold text-slate-700 text-sm">
                        No risks found
                      </div>
                      <p className="text-xs text-slate-500">
                        {projectRisks.length === 0
                          ? "No risk assessments have been recorded yet. Use the 'Assess New Risk' form above to register your first threat."
                          : "No risk entries match your active register filter."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                registerRows.map((risk) => {
                  const cfg = RISK_LEVEL_CONFIG[risk.level];
                  return (
                    <tr
                      key={risk.id}
                      onClick={() => setDetailRisk(risk)}
                      className={`hover:bg-surface-sunken/50 transition-colors cursor-pointer group ${
                        risk.status === "closed" ? "opacity-60 bg-slate-50" : ""
                      }`}
                    >
                      {/* ID */}
                      <td className="py-3 px-4 font-black font-mono text-[#5D1C6A] whitespace-nowrap">
                        {risk.displayId}
                      </td>

                      {/* Asset */}
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {risk.assetName}
                      </td>

                      {/* Threat */}
                      <td className="py-3 px-4 text-slate-700 max-w-55">
                        <div className="line-clamp-2 leading-relaxed" title={risk.threatDescription}>
                          {risk.threatDescription}
                        </div>
                      </td>

                      {/* Likelihood (L) */}
                      <td
                        className="py-3 px-3 text-center font-mono font-bold text-slate-700"
                        aria-label={`Likelihood: ${risk.likelihood}`}
                      >
                        {risk.likelihood}
                      </td>

                      {/* Impact (I) */}
                      <td
                        className="py-3 px-3 text-center font-mono font-bold text-slate-700"
                        aria-label={`Impact: ${risk.impact}`}
                      >
                        {risk.impact}
                      </td>

                      {/* Score */}
                      <td className="py-3 px-3 text-right font-mono font-black text-slate-900 tabular-nums">
                        {risk.score}
                      </td>

                      {/* Level */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                          style={{
                            backgroundColor: cfg.bg,
                            color: cfg.color,
                            borderColor: cfg.border,
                          }}
                        >
                          {cfg.label}
                        </span>
                      </td>

                      {/* Mitigation */}
                      <td className="py-3 px-4 text-slate-600 max-w-60">
                        <div className="line-clamp-2 text-[11px]" title={risk.mitigation}>
                          {risk.mitigation}
                        </div>
                      </td>

                      {/* Owner */}
                      <td className="py-3 px-3 whitespace-nowrap text-slate-700 text-[11px]">
                        {risk.ownerName || <span className="text-slate-400 italic">Unassigned</span>}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap pr-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleRiskStatus(risk);
                          }}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            risk.status === "closed"
                              ? "bg-purple-50 text-[#5D1C6A] border-purple-200 hover:bg-purple-100"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          }`}
                        >
                          {risk.status === "closed" ? "Reopen" : "Close"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal / Drawer: Risk Detail & Edit ──────────── */}
      {detailRisk && (
        <div
          className="fixed inset-0 z-150 flex items-center justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setDetailRisk(null)}
        >
          <div
            className="w-full max-w-lg h-full bg-white shadow-2xl p-6 overflow-y-auto space-y-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-black text-sm text-[#5D1C6A] bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                      {detailRisk.displayId}
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                      style={{
                        backgroundColor: RISK_LEVEL_CONFIG[detailRisk.level].bg,
                        color: RISK_LEVEL_CONFIG[detailRisk.level].color,
                        borderColor: RISK_LEVEL_CONFIG[detailRisk.level].border,
                      }}
                    >
                      {RISK_LEVEL_CONFIG[detailRisk.level].label} ({detailRisk.score})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        detailRisk.status === "closed"
                          ? "bg-slate-100 text-slate-600 border-slate-300"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {detailRisk.status.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 text-lg leading-snug">
                    {detailRisk.assetName}
                  </h3>
                </div>
                <button
                  onClick={() => setDetailRisk(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Assessment Breakdown */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-surface-sunken p-4 rounded-2xl border border-border-default">
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">
                    Likelihood
                  </span>
                  <span className="font-bold text-slate-800 font-mono">
                    L: {detailRisk.likelihood}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">
                    Impact
                  </span>
                  <span className="font-bold text-slate-800 font-mono">
                    I: {detailRisk.impact}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">
                    Assigned Owner
                  </span>
                  <span className="font-semibold text-slate-800">
                    {detailRisk.ownerName || "Unassigned"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">
                    Review Date
                  </span>
                  <span className="font-semibold text-slate-800">
                    {detailRisk.reviewDate
                      ? format(new Date(detailRisk.reviewDate), "MMM d, yyyy")
                      : "Not set"}
                  </span>
                </div>
              </div>

              {/* Threat and Mitigation */}
              <div className="space-y-4 text-xs">
                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Threat Description
                  </span>
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 leading-relaxed font-medium text-slate-800">
                    {detailRisk.threatDescription}
                  </div>
                </div>

                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Mitigation Action Plan
                  </span>
                  <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200 text-emerald-950 font-semibold leading-relaxed">
                    {detailRisk.mitigation}
                  </div>
                </div>
              </div>

              {/* Linked Items */}
              {(detailRisk.linkedBugId || detailRisk.linkedTaskId) && (
                <div className="pt-2 border-t space-y-2 text-xs">
                  <span className="block font-bold text-slate-500 uppercase tracking-wider">
                    Linked Items
                  </span>
                  {detailRisk.linkedBugId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onNavigateToBug) {
                          onNavigateToBug(detailRisk.linkedBugId!);
                        }
                      }}
                      className="flex items-center gap-2 text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                    >
                      <Bug size={14} />
                      <span>
                        Linked Defect: {detailRisk.linkedBugDisplayId || detailRisk.linkedBugId}
                      </span>
                    </button>
                  )}
                  {detailRisk.linkedTaskId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onNavigateToTask) {
                          onNavigateToTask(detailRisk.linkedTaskId!);
                        }
                      }}
                      className="flex items-center gap-2 text-[#5D1C6A] hover:text-purple-900 font-semibold cursor-pointer"
                    >
                      <CheckSquare size={14} />
                      <span>Linked Project Task</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  variant={detailRisk.status === "closed" ? "secondary" : "destructive"}
                  size="md"
                  onClick={() => handleToggleRiskStatus(detailRisk)}
                >
                  {detailRisk.status === "closed" ? (
                    <>
                      <RotateCcw size={14} /> Reopen Risk
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} /> Close Risk
                    </>
                  )}
                </Button>
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm(`Delete risk assessment ${detailRisk.displayId}?`)) {
                      await deleteRisk(detailRisk.id);
                      setDetailRisk(null);
                      toast(`Risk ${detailRisk.displayId} removed`, "success");
                    }
                  }}
                  className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => setDetailRisk(null)}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
