"use client";

import React from "react";
import {
  Bug,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Download,
  ExternalLink,
  HelpCircle,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import CustomSelect from "@/components/ui/CustomSelect";
import { Project, RiskItem } from "@/types";
import { isRiskReviewOverdue, RISK_LEVEL_CONFIG } from "@/lib/riskScoring";

interface RiskRegisterViewProps {
  rows: RiskItem[];
  totalRisksInScope: number;
  search: string;
  onChangeSearch: (val: string) => void;
  levelFilter: string;
  onChangeLevelFilter: (val: string) => void;
  statusFilter: string;
  onChangeStatusFilter: (val: string) => void;
  overdueOnly: boolean;
  onToggleOverdueOnly: () => void;
  selectedHeatmapCell: { likelihood: number; impact: number } | null;
  onClearHeatmapCell: () => void;
  showProjectColumn: boolean;
  projectLookup: Record<string, Project>;
  onSelectRisk: (risk: RiskItem) => void;
  onToggleStatus: (risk: RiskItem) => void;
  onExportCsv: () => void;
  onNavigateToBug?: (bugDisplayOrId: string, projectId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

/**
 * Prioritized Risk Register sorted by Score DESC with desktop table, mobile cards,
 * overdue review alerts, and CSV compliance export.
 */
export default function RiskRegisterView({
  rows,
  totalRisksInScope,
  search,
  onChangeSearch,
  levelFilter,
  onChangeLevelFilter,
  statusFilter,
  onChangeStatusFilter,
  overdueOnly,
  onToggleOverdueOnly,
  selectedHeatmapCell,
  onClearHeatmapCell,
  showProjectColumn,
  projectLookup,
  onSelectRisk,
  onToggleStatus,
  onExportCsv,
  onNavigateToBug,
  onNavigateToTask,
  searchInputRef,
}: RiskRegisterViewProps) {
  return (
    <div className="bg-white border border-border-default rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
      {/* Register Toolbar */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-52">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Search asset, threat, ID, or mitigation (press /)..."
              aria-label="Search risk register"
              className="w-full pl-9 pr-3.5 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] font-semibold focus:outline-none focus:border-[#5D1C6A] focus:bg-white"
            />
          </div>

          <CustomSelect
            ariaLabel="Filter by risk level"
            value={levelFilter}
            onChange={onChangeLevelFilter}
            variant="cream"
            options={[
              { value: "all", label: "All Levels" },
              {
                value: "high_critical",
                label: "High & Critical (13–25)",
                icon: <span className="w-2 h-2 rounded-full bg-[#DC2626]" />,
              },
              {
                value: "critical",
                label: "Critical (20–25)",
                icon: (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: RISK_LEVEL_CONFIG.critical.color }}
                  />
                ),
              },
              {
                value: "high",
                label: "High (13–19)",
                icon: (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: RISK_LEVEL_CONFIG.high.color }}
                  />
                ),
              },
              {
                value: "medium",
                label: "Medium (6–12)",
                icon: (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: RISK_LEVEL_CONFIG.medium.color }}
                  />
                ),
              },
              {
                value: "low",
                label: "Low (1–5)",
                icon: (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: RISK_LEVEL_CONFIG.low.color }}
                  />
                ),
              },
            ]}
          />

          <CustomSelect
            ariaLabel="Filter by risk status"
            value={statusFilter}
            onChange={onChangeStatusFilter}
            variant="cream"
            options={[
              {
                value: "open",
                label: "Open & Reopened",
                icon: <span className="w-2 h-2 rounded-full bg-emerald-500" />,
              },
              {
                value: "closed",
                label: "Closed History",
                icon: <span className="w-2 h-2 rounded-full bg-slate-400" />,
              },
              { value: "all", label: "All Statuses" },
            ]}
          />

          {overdueOnly && (
            <button
              type="button"
              onClick={onToggleOverdueOnly}
              className="px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              Overdue Only <X size={12} />
            </button>
          )}

          {selectedHeatmapCell && (
            <button
              type="button"
              onClick={onClearHeatmapCell}
              className="px-2.5 py-1.5 rounded-xl bg-purple-100 text-[#5D1C6A] font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              Cell L{selectedHeatmapCell.likelihood}×I{selectedHeatmapCell.impact} <X size={12} />
            </button>
          )}
        </div>

        <Button
          onClick={onExportCsv}
          variant="secondary"
          className="border-[#CA5995] text-[#5D1C6A] hover:bg-purple-50 shrink-0 font-bold"
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

      {/* Empty State */}
      {rows.length === 0 ? (
        <div className="py-12 text-center text-slate-400 border border-dashed border-border-default rounded-2xl">
          <div className="max-w-sm mx-auto space-y-2 px-4">
            <HelpCircle size={32} className="mx-auto text-slate-300" />
            <div className="font-extrabold text-[#2D0A35] text-sm">No risks found</div>
            <p className="text-xs text-text-muted leading-relaxed">
              {totalRisksInScope === 0
                ? "No risk assessments recorded yet. Use the 'Assess Threat' workbench above to register your first threat."
                : "No risk entries match your active register filters."}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto border border-border-default rounded-2xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-sunken text-[#5D1C6A] border-b border-border-default uppercase tracking-wider font-extrabold text-[11px]">
                  <th scope="col" className="py-3 px-4 font-mono whitespace-nowrap">ID</th>
                  {showProjectColumn && (
                    <th scope="col" className="py-3 px-3 whitespace-nowrap">Project</th>
                  )}
                  <th scope="col" className="py-3 px-4 min-w-36">Asset</th>
                  <th scope="col" className="py-3 px-4 min-w-52">Threat</th>
                  <th scope="col" className="py-3 px-2.5 text-center whitespace-nowrap">L</th>
                  <th scope="col" className="py-3 px-2.5 text-center whitespace-nowrap">I</th>
                  <th scope="col" className="py-3 px-3 whitespace-nowrap min-w-28">Score</th>
                  <th scope="col" className="py-3 px-3 whitespace-nowrap">Level</th>
                  <th scope="col" className="py-3 px-4 min-w-48">Mitigation & Links</th>
                  <th scope="col" className="py-3 px-3 whitespace-nowrap">Owner / Review</th>
                  <th scope="col" className="py-3 px-3 text-right whitespace-nowrap pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-default/70 font-medium text-[#2D0A35]">
                {rows.map((risk) => {
                  const cfg = RISK_LEVEL_CONFIG[risk.level];
                  const proj = projectLookup[risk.projectId];
                  const overdue = isRiskReviewOverdue(risk);
                  const barPct = Math.round((risk.score / 25) * 100);

                  return (
                    <tr
                      key={risk.id}
                      onClick={() => onSelectRisk(risk)}
                      className={`hover:bg-surface-sunken/50 transition-colors cursor-pointer group ${
                        risk.status === "closed" ? "opacity-60 bg-slate-50" : ""
                      }`}
                    >
                      <td className="py-3 px-4 font-black font-mono text-[#5D1C6A] whitespace-nowrap">
                        {risk.displayId}
                      </td>

                      {showProjectColumn && (
                        <td className="py-3 px-3 whitespace-nowrap">
                          {proj ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-surface-sunken border border-border-default">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: proj.color || "#5D1C6A" }}
                              />
                              <span className="truncate max-w-28">{proj.name}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Workspace</span>
                          )}
                        </td>
                      )}

                      <td className="py-3 px-4 font-bold text-[#2D0A35] whitespace-nowrap">
                        {risk.assetName}
                      </td>

                      <td className="py-3 px-4 text-slate-700 max-w-56">
                        <div className="line-clamp-2 leading-relaxed" title={risk.threatDescription}>
                          {risk.threatDescription}
                        </div>
                      </td>

                      <td className="py-3 px-2.5 text-center font-mono font-bold text-slate-700">
                        {risk.likelihood}
                      </td>

                      <td className="py-3 px-2.5 text-center font-mono font-bold text-slate-700">
                        {risk.impact}
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-[#2D0A35] tabular-nums w-5">
                            {risk.score}
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden min-w-14">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${barPct}%`, backgroundColor: cfg.color }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                          style={{ backgroundColor: cfg.bg, color: cfg.color, borderColor: cfg.border }}
                        >
                          {cfg.label}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-600 max-w-56 space-y-1">
                        <div className="line-clamp-2 text-[11px]" title={risk.mitigation}>
                          {risk.mitigation}
                        </div>
                        {(risk.linkedBugId || risk.linkedTaskId) && (
                          <div className="flex flex-wrap gap-1">
                            {risk.linkedBugId && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onNavigateToBug) {
                                    onNavigateToBug(risk.linkedBugDisplayId || risk.linkedBugId!, risk.projectId);
                                  }
                                }}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold hover:bg-rose-100 cursor-pointer"
                              >
                                <Bug size={9} /> {risk.linkedBugDisplayId || "Bug"}
                              </button>
                            )}
                            {risk.linkedTaskId && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onNavigateToTask) onNavigateToTask(risk.linkedTaskId!);
                                }}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-50 text-[#5D1C6A] border border-purple-200 text-[10px] font-bold hover:bg-purple-100 cursor-pointer"
                              >
                                <CheckSquare size={9} /> Task
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-[11px]">
                        <div className="font-semibold text-[#2D0A35]">
                          {risk.ownerName || <span className="text-slate-400 italic">Unassigned</span>}
                        </div>
                        {risk.reviewDate && (
                          <div
                            className={`text-[10px] flex items-center gap-1 mt-0.5 font-semibold ${
                              overdue ? "text-amber-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            <CalendarClock size={10} />
                            {format(new Date(risk.reviewDate), "MMM d")}
                            {overdue && " (Overdue)"}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap pr-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStatus(risk);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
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
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards (< 768px) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {rows.map((risk) => {
              const cfg = RISK_LEVEL_CONFIG[risk.level];
              const proj = projectLookup[risk.projectId];
              const overdue = isRiskReviewOverdue(risk);

              return (
                <div
                  key={risk.id}
                  onClick={() => onSelectRisk(risk)}
                  className={`border border-border-default rounded-2xl p-4 space-y-2.5 cursor-pointer ${
                    risk.status === "closed" ? "opacity-65 bg-slate-50" : "bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-black text-xs text-[#5D1C6A] bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                        {risk.displayId}
                      </span>
                      {showProjectColumn && proj && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-sunken border border-border-default text-[10px] font-bold">
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: proj.color || "#5D1C6A" }}
                          />
                          <span className="truncate max-w-24">{proj.name}</span>
                        </span>
                      )}
                    </div>

                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold border font-mono shrink-0"
                      style={{ backgroundColor: cfg.bg, color: cfg.color, borderColor: cfg.border }}
                    >
                      {risk.score} · {cfg.label}
                    </span>
                  </div>

                  <div className="font-extrabold text-sm text-[#2D0A35]">{risk.assetName}</div>
                  <div className="text-xs text-slate-600 line-clamp-2">{risk.threatDescription}</div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-default/60 text-[11px]">
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="font-mono font-bold text-[#2D0A35]">
                        L{risk.likelihood}×I{risk.impact}
                      </span>
                      {overdue && (
                        <span className="text-amber-700 font-bold inline-flex items-center gap-1">
                          <CalendarClock size={11} /> Overdue
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStatus(risk);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        risk.status === "closed"
                          ? "bg-purple-50 text-[#5D1C6A] border-purple-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {risk.status === "closed" ? "Reopen" : "Close"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function RiskDetailDrawer({
  risk,
  project,
  onClose,
  onToggleStatus,
  onDelete,
  onNavigateToBug,
  onNavigateToTask,
}: {
  risk: RiskItem | null;
  project?: Project | null;
  onClose: () => void;
  onToggleStatus: (risk: RiskItem) => void;
  onDelete: (risk: RiskItem) => void;
  onNavigateToBug?: (bugDisplayOrId: string, projectId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
}) {
  if (!risk) return null;

  const cfg = RISK_LEVEL_CONFIG[risk.level];
  const overdue = isRiskReviewOverdue(risk);

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="risk-drawer-title"
    >
      <div
        className="w-full max-w-lg h-full bg-white shadow-2xl border-l border-border-default overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono font-black text-sm text-[#5D1C6A] bg-purple-50 px-2.5 py-0.5 rounded-md border border-purple-200">
                {risk.displayId}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                style={{ backgroundColor: cfg.bg, color: cfg.color, borderColor: cfg.border }}
              >
                {cfg.label} ({risk.score})
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  risk.status === "closed"
                    ? "bg-slate-100 text-slate-600 border-slate-300"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {risk.status.toUpperCase()}
              </span>
              {project && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface-sunken border border-border-default text-[11px] font-bold">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: project.color || "#5D1C6A" }}
                  />
                  {project.name}
                </span>
              )}
            </div>
            <h3 id="risk-drawer-title" className="font-black text-[#2D0A35] text-lg leading-snug">
              {risk.assetName}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close risk drawer"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-xs bg-surface-sunken p-4 rounded-2xl border border-border-default">
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block">
                Likelihood
              </span>
              <span className="font-bold text-[#2D0A35] font-mono">L: {risk.likelihood} / 5</span>
            </div>
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block">
                Impact
              </span>
              <span className="font-bold text-[#2D0A35] font-mono">I: {risk.impact} / 5</span>
            </div>
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block">
                Assigned Owner
              </span>
              <span className="font-semibold text-[#2D0A35]">{risk.ownerName || "Unassigned"}</span>
            </div>
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block">
                Review Date
              </span>
              <span className={`font-semibold ${overdue ? "text-amber-700 font-bold" : "text-[#2D0A35]"}`}>
                {risk.reviewDate ? format(new Date(risk.reviewDate), "MMM d, yyyy") : "Not scheduled"}
                {overdue && " (Overdue)"}
              </span>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <span className="block font-extrabold text-text-muted uppercase tracking-wider mb-1 text-[11px]">
                Threat Description
              </span>
              <div className="bg-white p-3.5 rounded-2xl border border-border-default leading-relaxed font-medium text-[#2D0A35]">
                {risk.threatDescription}
              </div>
            </div>

            <div>
              <span className="block font-extrabold text-text-muted uppercase tracking-wider mb-1 text-[11px]">
                Mitigation Action Plan
              </span>
              <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200 text-emerald-950 font-semibold leading-relaxed">
                {risk.mitigation}
              </div>
            </div>
          </div>

          {(risk.linkedBugId || risk.linkedTaskId) && (
            <div className="pt-2 border-t border-border-default space-y-2 text-xs">
              <span className="block font-extrabold text-text-muted uppercase tracking-wider text-[11px]">
                Traceability Links
              </span>
              {risk.linkedBugId && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigateToBug) {
                      onNavigateToBug(risk.linkedBugDisplayId || risk.linkedBugId!, risk.projectId);
                    }
                  }}
                  className="flex items-center gap-2 text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                >
                  <Bug size={14} />
                  <span>Linked Defect: {risk.linkedBugDisplayId || risk.linkedBugId}</span>
                  <ExternalLink size={11} />
                </button>
              )}
              {risk.linkedTaskId && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigateToTask) onNavigateToTask(risk.linkedTaskId!);
                  }}
                  className="flex items-center gap-2 text-[#5D1C6A] hover:text-purple-900 font-bold cursor-pointer"
                >
                  <CheckSquare size={14} />
                  <span>Linked Project Task</span>
                  <ExternalLink size={11} />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant={risk.status === "closed" ? "inverted" : "destructive"}
              size="md"
              onClick={() => onToggleStatus(risk)}
            >
              {risk.status === "closed" ? (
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
              onClick={() => onDelete(risk)}
              className="px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
          <Button
            variant="ghost"
            size="md"
            onClick={onClose}
            className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
