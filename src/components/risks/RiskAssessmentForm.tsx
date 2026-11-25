"use client";

import React, { useState } from "react";
import { ShieldAlert, Sparkles } from "lucide-react";
import Button from "@/components/ui/Button";
import CustomSelect, { CustomSelectOption } from "@/components/ui/CustomSelect";
import {
  BugReport,
  Project,
  RiskImpact,
  RiskItem,
  RiskLikelihood,
  Task,
  TeamMember,
} from "@/types";
import {
  calculateRiskScore,
  getRiskLevel,
  RISK_LEVEL_CONFIG,
} from "@/lib/riskScoring";

interface RiskAssessmentFormProps {
  projects: Project[];
  showProjectSelector: boolean;
  selectedProjectId: string;
  onChangeProjectId: (id: string) => void;
  assetName: string;
  onChangeAssetName: (val: string) => void;
  threatDescription: string;
  onChangeThreatDescription: (val: string) => void;
  likelihood: RiskLikelihood;
  onChangeLikelihood: (val: RiskLikelihood) => void;
  impact: RiskImpact;
  onChangeImpact: (val: RiskImpact) => void;
  mitigation: string;
  onChangeMitigation: (val: string) => void;
  ownerId: string;
  onChangeOwnerId: (val: string) => void;
  reviewDate: string;
  onChangeReviewDate: (val: string) => void;
  linkedBugId: string;
  onChangeLinkedBugId: (val: string) => void;
  linkedTaskId: string;
  onChangeLinkedTaskId: (val: string) => void;
  teamMembers: TeamMember[];
  projectBugs: BugReport[];
  projectTasks: Task[];
  selectedCell: { likelihood: number; impact: number } | null;
  cellMatchingRisks: RiskItem[];
  onInspectRisk: (risk: RiskItem) => void;
  onClearSelectedCell: () => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Interactive Threat Assessment Form paired with Heatmap Cell Quick-Inspector tab.
 */
export default function RiskAssessmentForm({
  projects,
  showProjectSelector,
  selectedProjectId,
  onChangeProjectId,
  assetName,
  onChangeAssetName,
  threatDescription,
  onChangeThreatDescription,
  likelihood,
  onChangeLikelihood,
  impact,
  onChangeImpact,
  mitigation,
  onChangeMitigation,
  ownerId,
  onChangeOwnerId,
  reviewDate,
  onChangeReviewDate,
  linkedBugId,
  onChangeLinkedBugId,
  linkedTaskId,
  onChangeLinkedTaskId,
  teamMembers,
  projectBugs,
  projectTasks,
  selectedCell,
  cellMatchingRisks,
  onInspectRisk,
  onClearSelectedCell,
  isSubmitting,
  onSubmit,
}: RiskAssessmentFormProps) {
  const [panelTab, setPanelTab] = useState<"assess" | "cell">("assess");

  const draftScore = calculateRiskScore(likelihood, impact);
  const draftLevel = getRiskLevel(draftScore);
  const draftCfg = RISK_LEVEL_CONFIG[draftLevel];

  return (
    <div className="bg-white border border-border-default rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPanelTab("assess")}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center gap-1.5 ${
              panelTab === "assess" || !selectedCell
                ? "bg-[#5D1C6A] text-white"
                : "bg-surface-sunken text-text-secondary hover:text-[#2D0A35]"
            }`}
          >
            <ShieldAlert size={14} /> Assess Threat
          </button>
          {selectedCell && (
            <button
              type="button"
              onClick={() => setPanelTab("cell")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                panelTab === "cell"
                  ? "bg-[#CA5995] text-white"
                  : "bg-pink-50 text-[#5D1C6A] hover:bg-pink-100"
              }`}
            >
              Cell L{selectedCell.likelihood}×I{selectedCell.impact} ({cellMatchingRisks.length})
            </button>
          )}
        </div>

        <span
          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border font-mono tabular-nums"
          style={{
            backgroundColor: draftCfg.bg,
            color: draftCfg.color,
            borderColor: draftCfg.border,
          }}
        >
          L{likelihood} × I{impact} = {draftScore} ({draftCfg.label})
        </span>
      </div>

      {panelTab === "cell" && selectedCell ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#2D0A35]">
              Open risks at L{selectedCell.likelihood} × I{selectedCell.impact}
            </span>
            <button
              type="button"
              onClick={() => {
                onClearSelectedCell();
                setPanelTab("assess");
              }}
              className="text-[#5D1C6A] font-bold hover:underline cursor-pointer"
            >
              Clear selection
            </button>
          </div>

          {cellMatchingRisks.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-surface-sunken/70 border border-dashed border-border-default space-y-2">
              <div className="text-xs font-bold text-[#2D0A35]">
                No open risks recorded at this coordinate
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeLikelihood(selectedCell.likelihood as RiskLikelihood);
                  onChangeImpact(selectedCell.impact as RiskImpact);
                  setPanelTab("assess");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5D1C6A] text-white text-xs font-bold cursor-pointer"
              >
                <Sparkles size={12} /> Pre-fill Form with L{selectedCell.likelihood}×I{selectedCell.impact}
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {cellMatchingRisks.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onInspectRisk(r)}
                  className="w-full text-left p-3 rounded-2xl border border-border-default hover:border-[#CA5995] bg-surface-sunken/40 transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-xs text-[#5D1C6A]">
                      {r.displayId}
                    </span>
                    <span className="text-[11px] font-bold text-text-muted">
                      {r.ownerName || "Unassigned"}
                    </span>
                  </div>
                  <div className="font-bold text-xs text-[#2D0A35]">{r.assetName}</div>
                  <div className="text-[11px] text-slate-600 line-clamp-2">
                    {r.threatDescription}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3.5">
          {showProjectSelector && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Target Project
              </label>
              {projects.length > 0 ? (
                <CustomSelect
                  ariaLabel="Target Project"
                  fullWidth
                  variant="surface"
                  value={selectedProjectId}
                  onChange={onChangeProjectId}
                  options={projects.map((p): CustomSelectOption => ({
                    value: p.id,
                    label: p.name,
                    icon: (
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: p.color || "#5D1C6A" }}
                      />
                    ),
                  }))}
                />
              ) : (
                <div className="px-3 py-2 rounded-xl border border-dashed border-purple-200 bg-purple-50/60 text-[11px] font-semibold text-[#5D1C6A]">
                  Auto-provisions <strong>General Workspace</strong> on first assessment.
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Asset / Component Name *
            </label>
            <input
              type="text"
              required
              value={assetName}
              onChange={(e) => onChangeAssetName(e.target.value)}
              placeholder="e.g. Auth Session Middleware, Billing Webhook"
              className="w-full px-3.5 py-2 border border-border-default rounded-xl text-xs font-semibold focus:outline-none focus:border-[#5D1C6A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Threat / Failure Mode *
            </label>
            <textarea
              required
              rows={2}
              value={threatDescription}
              onChange={(e) => onChangeThreatDescription(e.target.value)}
              placeholder="e.g. RLS policy misconfiguration leaks workspace records across roles"
              className="w-full px-3.5 py-2 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
            />
          </div>

          {/* Calibrated 1-5 Tactile Selectors + Synced Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-surface-sunken p-3.5 rounded-2xl border border-border-default">
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-[#2D0A35]">
                <span>Likelihood</span>
                <span className="font-mono text-[#5D1C6A] bg-white px-2 py-0.5 rounded-md border border-border-default text-[11px]">
                  L: {likelihood}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {([1, 2, 3, 4, 5] as RiskLikelihood[]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChangeLikelihood(val)}
                    className={`py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                      likelihood === val
                        ? "bg-[#5D1C6A] text-white border-[#5D1C6A]"
                        : "bg-white text-slate-600 border-border-default hover:border-[#CA5995]"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
              <input
                aria-label="Likelihood slider"
                type="range"
                min={1}
                max={5}
                step={1}
                value={likelihood}
                onChange={(e) => onChangeLikelihood(parseInt(e.target.value, 10) as RiskLikelihood)}
                className="w-full accent-[#5D1C6A] cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-[#2D0A35]">
                <span>Impact</span>
                <span className="font-mono text-[#5D1C6A] bg-white px-2 py-0.5 rounded-md border border-border-default text-[11px]">
                  I: {impact}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {([1, 2, 3, 4, 5] as RiskImpact[]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChangeImpact(val)}
                    className={`py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                      impact === val
                        ? "bg-[#5D1C6A] text-white border-[#5D1C6A]"
                        : "bg-white text-slate-600 border-border-default hover:border-[#CA5995]"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
              <input
                aria-label="Impact slider"
                type="range"
                min={1}
                max={5}
                step={1}
                value={impact}
                onChange={(e) => onChangeImpact(parseInt(e.target.value, 10) as RiskImpact)}
                className="w-full accent-[#5D1C6A] cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Mitigation Action *
            </label>
            <textarea
              required
              rows={2}
              value={mitigation}
              onChange={(e) => onChangeMitigation(e.target.value)}
              placeholder="Concrete preventive control, rollback trigger, or owner action..."
              className="w-full px-3.5 py-2 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Owner
              </label>
              <CustomSelect
                ariaLabel="Owner"
                fullWidth
                variant="surface"
                value={ownerId}
                onChange={onChangeOwnerId}
                options={[
                  { value: "", label: "Unassigned" },
                  ...teamMembers.map((m): CustomSelectOption => ({
                    value: m.userId,
                    label: m.profile?.displayName || m.profile?.email || "Team Member",
                    description: m.role,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Review Date
              </label>
              <input
                type="date"
                value={reviewDate}
                onChange={(e) => onChangeReviewDate(e.target.value)}
                className="w-full px-3 py-2 border border-border-default rounded-xl text-xs font-semibold focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Link Defect
              </label>
              <CustomSelect
                ariaLabel="Link Defect"
                fullWidth
                variant="surface"
                value={linkedBugId}
                onChange={onChangeLinkedBugId}
                options={[
                  { value: "", label: "None" },
                  ...projectBugs.map((b): CustomSelectOption => ({
                    value: b.id,
                    label: b.displayId,
                    description: b.title,
                  })),
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Link Task
              </label>
              <CustomSelect
                ariaLabel="Link Task"
                fullWidth
                variant="surface"
                value={linkedTaskId}
                onChange={onChangeLinkedTaskId}
                options={[
                  { value: "", label: "None" },
                  ...projectTasks.map((t): CustomSelectOption => ({
                    value: t.id,
                    label: t.title,
                    description: `Status: ${t.status}`,
                  })),
                ]}
              />
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            type="submit"
            loading={isSubmitting}
            className="w-full bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md"
          >
            Submit Risk Assessment
          </Button>
        </form>
      )}
    </div>
  );
}
