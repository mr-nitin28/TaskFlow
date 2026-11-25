"use client";

import React from "react";
import {
  Bug,
  CheckCircle2,
  CheckSquare,
  Edit2,
  FileText,
  Image as ImageIcon,
  Trash2,
  Wrench,
} from "lucide-react";
import { BugReport, BugResolutionStatus, Project, Task, TestCase } from "@/types";
import {
  BUG_PRIORITY_CONFIG,
  BUG_RESOLUTION_CONFIG,
  BUG_SEVERITY_CONFIG,
} from "@/lib/testBugHelpers";

interface BugRegisterViewProps {
  bugs: BugReport[];
  totalBugsInScope: number;
  hasActiveFilters: boolean;
  viewMode: "table" | "board";
  showProjectColumn: boolean;
  projectLookup: Record<string, Project>;
  testCases: TestCase[];
  tasks: Task[];
  onClearFilters: () => void;
  onSelectBug: (bug: BugReport) => void;
  onOpenTriage: (bug: BugReport, e?: React.MouseEvent) => void;
  onCloseBug: (bug: BugReport, e?: React.MouseEvent) => void;
  onEditBug: (bug: BugReport, e?: React.MouseEvent) => void;
  onDeleteBug: (bug: BugReport, e?: React.MouseEvent) => void;
  onOpenProof: (bug: BugReport, e?: React.MouseEvent) => void;
  onNavigateToTestCase?: (tcId: string, projectId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
  onMoveStage?: (bug: BugReport, nextStatus: BugResolutionStatus) => void;
}

const BOARD_COLUMNS: BugResolutionStatus[] = [
  "open",
  "in_progress",
  "ready_to_verify",
  "reopened",
];

/**
 * Dual-view Defect Register: Sticky-ID enterprise table + Mobile Cards OR 4-column Triage Board.
 */
export default function BugRegisterView({
  bugs,
  totalBugsInScope,
  hasActiveFilters,
  viewMode,
  showProjectColumn,
  projectLookup,
  testCases,
  tasks,
  onClearFilters,
  onSelectBug,
  onOpenTriage,
  onCloseBug,
  onEditBug,
  onDeleteBug,
  onOpenProof,
  onNavigateToTestCase,
  onNavigateToTask,
  onMoveStage,
}: BugRegisterViewProps) {
  if (bugs.length === 0) {
    return (
      <div className="bg-white border border-border-default rounded-3xl p-10 sm:p-12 text-center shadow-xs">
        <div className="max-w-sm mx-auto space-y-2.5">
          <Bug size={34} className="mx-auto text-slate-300" />
          <div className="font-extrabold text-[#2D0A35] text-sm">No defects recorded</div>
          <p className="text-xs text-text-muted leading-relaxed">
            {totalBugsInScope === 0
              ? "No bug reports filed in this scope yet. Use 'Report Bug' to capture failures with logs or screenshots."
              : "No bugs match your active search, severity, priority, or stage filter."}
          </p>
          {hasActiveFilters && totalBugsInScope > 0 && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-1 inline-flex items-center px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Board View Mode ──────────────────────────────────────
  if (viewMode === "board") {
    const closedBugs = bugs.filter((b) => b.resolutionStatus === "closed");

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {BOARD_COLUMNS.map((stage) => {
            const cfg = BUG_RESOLUTION_CONFIG[stage];
            const colBugs = bugs.filter((b) => b.resolutionStatus === stage);

            return (
              <div
                key={stage}
                className="bg-surface-sunken/60 border border-border-default rounded-2xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cfg.color }}
                    />
                    <span className="text-xs font-extrabold text-[#2D0A35] uppercase tracking-wider">
                      {cfg.label}
                    </span>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-full text-[11px] font-mono font-extrabold"
                    style={{ backgroundColor: cfg.bg, color: cfg.color }}
                  >
                    {colBugs.length}
                  </span>
                </div>

                {colBugs.length === 0 ? (
                  <div className="p-6 text-center text-[11px] text-slate-400 italic bg-white/70 rounded-xl border border-dashed border-border-default">
                    Empty queue
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colBugs.map((bug) => {
                      const sev = BUG_SEVERITY_CONFIG[bug.severity] || BUG_SEVERITY_CONFIG.medium;
                      const proj = projectLookup[bug.projectId];
                      const linkedTask = bug.linkedTaskId
                        ? tasks.find((t) => t.id === bug.linkedTaskId)
                        : null;

                      return (
                        <div
                          key={bug.id}
                          onClick={() => onSelectBug(bug)}
                          className="bg-white border border-border-default hover:border-[#CA5995] rounded-2xl p-3.5 shadow-2xs space-y-2.5 cursor-pointer transition-all"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-black text-xs text-rose-600">
                              {bug.displayId}
                            </span>
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                              style={{ backgroundColor: sev.bg, color: sev.color, borderColor: sev.border }}
                            >
                              {sev.label}
                            </span>
                          </div>

                          <div className="font-bold text-xs text-[#2D0A35] line-clamp-2 leading-snug">
                            {bug.title}
                          </div>

                          {showProjectColumn && proj && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-text-secondary">
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: proj.color || "#CA5995" }}
                              />
                              <span className="truncate max-w-36">{proj.name}</span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-border-default/60 text-[10px]">
                            <div className="flex items-center gap-1.5">
                              {bug.proofContent && (
                                <button
                                  type="button"
                                  onClick={(e) => onOpenProof(bug, e)}
                                  className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-100 font-mono inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {bug.proofType === "image" ? <ImageIcon size={9} /> : <FileText size={9} />}
                                  Proof
                                </button>
                              )}
                              {linkedTask && (
                                <span className="inline-flex items-center gap-1 text-[#5D1C6A] font-bold">
                                  <CheckSquare size={10} /> Task
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {stage === "open" && !bug.linkedTaskId && (
                                <button
                                  type="button"
                                  onClick={(e) => onOpenTriage(bug, e)}
                                  className="px-2 py-0.5 rounded bg-purple-50 text-[#5D1C6A] border border-purple-200 font-bold hover:bg-purple-100 cursor-pointer"
                                >
                                  Triage
                                </button>
                              )}
                              {stage === "in_progress" && onMoveStage && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onMoveStage(bug, "ready_to_verify");
                                  }}
                                  className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-bold hover:bg-sky-100 cursor-pointer"
                                >
                                  Ready QA
                                </button>
                              )}
                              {stage === "ready_to_verify" && (
                                <button
                                  type="button"
                                  onClick={(e) => onCloseBug(bug, e)}
                                  className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold hover:bg-emerald-200 cursor-pointer"
                                >
                                  Verify Close
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {closedBugs.length > 0 && (
          <div className="bg-white border border-border-default rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 size={14} /> Closed Defects ({closedBugs.length})
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {closedBugs.map((bug) => (
                <button
                  key={bug.id}
                  type="button"
                  onClick={() => onSelectBug(bug)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 cursor-pointer"
                >
                  <span className="font-mono font-black text-emerald-700">{bug.displayId}</span>
                  <span className="truncate max-w-44">{bug.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Table View (md+) & Mobile Stacked Cards (< md) ───────
  return (
    <>
      <div className="hidden md:block bg-white border border-border-default rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-sunken text-[#5D1C6A] border-b border-border-default uppercase tracking-wider font-extrabold text-[11px]">
                <th scope="col" className="py-3.5 px-4 sticky left-0 bg-surface-sunken z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6]">
                  Bug ID
                </th>
                {showProjectColumn && (
                  <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Project</th>
                )}
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Linked Test</th>
                <th scope="col" className="py-3.5 px-4 min-w-52">Title / Summary</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Severity</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Priority</th>
                <th scope="col" className="py-3.5 px-4 min-w-44">Steps to Reproduce</th>
                <th scope="col" className="py-3.5 px-4 min-w-40">Expected Result</th>
                <th scope="col" className="py-3.5 px-4 min-w-40">Actual Result</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Resolution Stage</th>
                <th scope="col" className="py-3.5 px-4 min-w-44">Proof / Evidence</th>
                <th scope="col" className="py-3.5 px-3 text-right whitespace-nowrap pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/70 font-medium text-[#2D0A35]">
              {bugs.map((bug) => {
                const proj = projectLookup[bug.projectId];
                const sev = BUG_SEVERITY_CONFIG[bug.severity] || BUG_SEVERITY_CONFIG.medium;
                const prio = BUG_PRIORITY_CONFIG[bug.priority] || BUG_PRIORITY_CONFIG.medium;
                const res = BUG_RESOLUTION_CONFIG[bug.resolutionStatus] || BUG_RESOLUTION_CONFIG.open;
                const linkedTestCase = bug.linkedTestId
                  ? testCases.find((tc) => tc.id === bug.linkedTestId)
                  : null;
                const linkedTask = bug.linkedTaskId
                  ? tasks.find((t) => t.id === bug.linkedTaskId)
                  : null;

                return (
                  <tr
                    key={bug.id}
                    onClick={() => onSelectBug(bug)}
                    className="hover:bg-surface-sunken/50 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-black font-mono text-rose-600 sticky left-0 bg-white group-hover:bg-surface-sunken/90 z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6]">
                      {bug.displayId}
                    </td>

                    {showProjectColumn && (
                      <td className="py-3 px-3 whitespace-nowrap">
                        {proj ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-surface-sunken border border-border-default text-[#2D0A35]">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: proj.color || "#CA5995" }}
                            />
                            <span className="truncate max-w-28">{proj.name}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Workspace</span>
                        )}
                      </td>
                    )}

                    <td className="py-3 px-3 whitespace-nowrap">
                      {bug.linkedTestDisplayId || linkedTestCase ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onNavigateToTestCase && (linkedTestCase?.id || bug.linkedTestId)) {
                              onNavigateToTestCase(linkedTestCase?.id || bug.linkedTestId!, bug.projectId);
                            }
                          }}
                          className="inline-flex items-center gap-1 font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer text-[11px]"
                          title="Jump to Test Case"
                        >
                          {bug.linkedTestDisplayId || linkedTestCase?.displayId}
                        </button>
                      ) : (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-bold max-w-60">
                      <div className="line-clamp-2 leading-relaxed" title={bug.title}>
                        {bug.title}
                      </div>
                      {linkedTask && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                          <CheckSquare size={11} className="text-[#5D1C6A]" />
                          <span className="truncate max-w-44">Fix Task: {linkedTask.title}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                        style={{ backgroundColor: sev.bg, color: sev.color, borderColor: sev.border }}
                      >
                        {sev.label}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                        style={{ backgroundColor: prio.bg, color: prio.color, borderColor: prio.border }}
                      >
                        {prio.label}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 max-w-50">
                      <div className="line-clamp-2 text-[11px]" title={bug.stepsToReproduce}>
                        {bug.stepsToReproduce}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-700 max-w-44">
                      <div className="line-clamp-2 text-[11px]" title={bug.expectedResult}>
                        {bug.expectedResult}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-700 max-w-44">
                      <div className="line-clamp-2 text-[11px]" title={bug.actualResult}>
                        {bug.actualResult}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                          style={{ backgroundColor: res.bg, color: res.color, borderColor: res.border }}
                        >
                          {res.label}
                        </span>
                        {linkedTask && onNavigateToTask && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigateToTask(linkedTask.id);
                            }}
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer"
                            title={`Jump to fix task: ${linkedTask.title}`}
                          >
                            <CheckSquare size={10} /> Task
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-48">
                      {bug.proofType === "text_log" && bug.proofContent ? (
                        <button
                          type="button"
                          onClick={(e) => onOpenProof(bug, e)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 text-slate-200 font-mono text-[10px] hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <FileText size={11} className="text-[#FFB090]" />
                          <span className="truncate max-w-24">
                            {bug.proofContent.split("\n")[0]}
                          </span>
                        </button>
                      ) : bug.proofType === "image" && bug.proofContent ? (
                        <button
                          type="button"
                          onClick={(e) => onOpenProof(bug, e)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold hover:bg-purple-100 transition-colors cursor-pointer"
                        >
                          <ImageIcon size={11} /> Screenshot
                        </button>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">No evidence</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap pr-4">
                      <div className="flex items-center justify-end gap-1">
                        {!bug.linkedTaskId && bug.resolutionStatus !== "closed" && (
                          <button
                            type="button"
                            onClick={(e) => onOpenTriage(bug, e)}
                            className="px-2 py-1 rounded-lg bg-purple-50 text-[#5D1C6A] hover:bg-purple-100 border border-purple-200 text-[11px] font-bold transition-colors cursor-pointer"
                            title="Triage & Assign Fix Task"
                          >
                            Triage
                          </button>
                        )}
                        {bug.resolutionStatus === "ready_to_verify" && (
                          <button
                            type="button"
                            onClick={(e) => onCloseBug(bug, e)}
                            className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                            title="Verify & Close Defect"
                          >
                            <CheckCircle2 size={12} /> Close
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => onEditBug(bug, e)}
                          aria-label={`Edit ${bug.displayId}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#5D1C6A] hover:bg-purple-50 transition-colors cursor-pointer"
                          title="Edit Bug Details"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => onDeleteBug(bug, e)}
                          aria-label={`Delete ${bug.displayId}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Bug"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {bugs.map((bug) => {
          const proj = projectLookup[bug.projectId];
          const sev = BUG_SEVERITY_CONFIG[bug.severity] || BUG_SEVERITY_CONFIG.medium;
          const res = BUG_RESOLUTION_CONFIG[bug.resolutionStatus] || BUG_RESOLUTION_CONFIG.open;

          return (
            <div
              key={bug.id}
              onClick={() => onSelectBug(bug)}
              className="bg-white border border-border-default rounded-2xl p-4 shadow-xs space-y-3 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-black text-xs text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                    {bug.displayId}
                  </span>
                  {showProjectColumn && proj && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-sunken border border-border-default text-[10px] font-bold">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: proj.color || "#CA5995" }}
                      />
                      <span className="truncate max-w-24">{proj.name}</span>
                    </span>
                  )}
                </div>

                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0"
                  style={{ backgroundColor: res.bg, color: res.color, borderColor: res.border }}
                >
                  {res.label}
                </span>
              </div>

              <div className="font-extrabold text-sm text-[#2D0A35] leading-snug">{bug.title}</div>

              <div className="text-[11px] text-rose-900 bg-rose-50/70 rounded-xl p-2.5 border border-rose-200/70 line-clamp-2">
                <strong>Actual:</strong> {bug.actualResult}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border-default/60">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                    style={{ backgroundColor: sev.bg, color: sev.color, borderColor: sev.border }}
                  >
                    {sev.label}
                  </span>
                  {bug.proofContent && (
                    <button
                      type="button"
                      onClick={(e) => onOpenProof(bug, e)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-slate-100 font-mono text-[10px]"
                    >
                      {bug.proofType === "image" ? <ImageIcon size={10} /> : <FileText size={10} />}
                      Proof
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {!bug.linkedTaskId && bug.resolutionStatus !== "closed" && (
                    <button
                      type="button"
                      onClick={(e) => onOpenTriage(bug, e)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-[#5D1C6A] border border-purple-200 text-[11px] font-bold cursor-pointer"
                    >
                      <Wrench size={11} /> Triage
                    </button>
                  )}
                  {bug.resolutionStatus === "ready_to_verify" && (
                    <button
                      type="button"
                      onClick={(e) => onCloseBug(bug, e)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                    >
                      <CheckCircle2 size={11} /> Close
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
