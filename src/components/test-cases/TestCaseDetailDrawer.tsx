"use client";

import React, { useState } from "react";
import { Archive, Bug, Check, Copy, Edit2, History, Play, Trash2, User, X } from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import { Project, TestCase, TestRun } from "@/types";
import {
  TEST_PRIORITY_CONFIG,
  TEST_RUN_OUTCOME_CONFIG,
  TEST_SEVERITY_CONFIG,
} from "@/lib/testBugHelpers";

interface TestCaseDetailDrawerProps {
  testCase: TestCase | null;
  project?: Project | null;
  runs: TestRun[];
  getRunDefectIds: (run: TestRun | null) => string[];
  onClose: () => void;
  onEdit: (tc: TestCase) => void;
  onRecordRun: (tc: TestCase) => void;
  onToggleArchive: (tc: TestCase) => void;
  onDelete: (tc: TestCase) => void;
  onNavigateToBug?: (bugDisplayOrId: string, projectId: string) => void;
}

/**
 * Slide-over detail workbench for viewing scenario steps, test data, expected outcome,
 * and immutable historical TestRun snapshots with linked defects.
 */
export default function TestCaseDetailDrawer({
  testCase,
  project,
  runs,
  getRunDefectIds,
  onClose,
  onEdit,
  onRecordRun,
  onToggleArchive,
  onDelete,
  onNavigateToBug,
}: TestCaseDetailDrawerProps) {
  const [copiedData, setCopiedData] = useState(false);

  if (!testCase) return null;

  const prio = TEST_PRIORITY_CONFIG[testCase.priority] || TEST_PRIORITY_CONFIG.medium;
  const sev = TEST_SEVERITY_CONFIG[testCase.severity] || TEST_SEVERITY_CONFIG.medium;

  const sortedRuns = runs
    .filter((r) => r.testCaseId === testCase.id)
    .sort((a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime());

  const handleCopyTestData = async () => {
    if (!testCase.testData) return;
    try {
      await navigator.clipboard.writeText(testCase.testData);
      setCopiedData(true);
      setTimeout(() => setCopiedData(false), 1800);
    } catch {
      // Clipboard unsupported in restricted context
    }
  };

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tc-drawer-title"
    >
      <div
        className="w-full max-w-xl h-full bg-white shadow-2xl border-l border-border-default overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono font-black text-sm text-[#5D1C6A] bg-purple-50 px-2.5 py-0.5 rounded-md border border-purple-200">
                {testCase.displayId}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs">
                {testCase.module}
              </span>
              {project && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface-sunken border border-border-default text-[11px] font-bold text-[#2D0A35]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: project.color || "#5D1C6A" }}
                  />
                  {project.name}
                </span>
              )}
              {testCase.status === "archived" && (
                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase">
                  Archived
                </span>
              )}
            </div>
            <h3 id="tc-drawer-title" className="font-black text-[#2D0A35] text-lg leading-snug">
              {testCase.testScenario}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                style={{ backgroundColor: prio.bg, color: prio.color, borderColor: prio.border }}
              >
                Priority: {prio.label}
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                style={{ backgroundColor: sev.bg, color: sev.color, borderColor: sev.border }}
              >
                Severity: {sev.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close test case detail drawer"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Case Definition */}
          <div className="space-y-4 text-xs">
            <div>
              <span className="block font-extrabold text-text-muted uppercase tracking-wider mb-1.5 text-[11px]">
                Steps to Execute
              </span>
              <div className="bg-surface-sunken p-3.5 rounded-2xl border border-border-default whitespace-pre-wrap leading-relaxed font-medium text-[#2D0A35]">
                {testCase.testSteps}
              </div>
            </div>

            {testCase.testData && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-extrabold text-text-muted uppercase tracking-wider text-[11px]">
                    Test Data
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyTestData}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5D1C6A] hover:underline cursor-pointer"
                  >
                    {copiedData ? <Check size={12} /> : <Copy size={12} />}
                    {copiedData ? "Copied" : "Copy data"}
                  </button>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap">
                  {testCase.testData}
                </div>
              </div>
            )}

            <div>
              <span className="block font-extrabold text-text-muted uppercase tracking-wider mb-1.5 text-[11px]">
                Expected Result
              </span>
              <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200 text-emerald-950 font-semibold leading-relaxed">
                {testCase.expectedResult}
              </div>
            </div>
          </div>

          {/* Execution History */}
          <div className="space-y-3 pt-4 border-t border-border-default">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-[#2D0A35] text-sm flex items-center gap-2">
                <History size={16} className="text-[#CA5995]" /> Execution History
              </h4>
              <span className="text-xs text-text-muted font-semibold tabular-nums">
                {sortedRuns.length} recorded {sortedRuns.length === 1 ? "run" : "runs"}
              </span>
            </div>

            {sortedRuns.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                No execution runs recorded yet. Use &ldquo;Record New Run&rdquo; below to run verification.
              </div>
            ) : (
              <div className="space-y-3">
                {sortedRuns.map((run) => {
                  const oc = TEST_RUN_OUTCOME_CONFIG[run.outcome] || TEST_RUN_OUTCOME_CONFIG.untested;
                  const runDefectIds = getRunDefectIds(run);
                  const stepsChangedSinceRun =
                    Boolean(run.snapshotSteps) &&
                    run.snapshotSteps.trim() !== testCase.testSteps.trim();

                  return (
                    <div
                      key={run.id}
                      className="p-3.5 rounded-2xl border border-border-default bg-white space-y-2 text-xs shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                            style={{
                              backgroundColor: oc.bg,
                              color: oc.color,
                              borderColor: oc.border,
                            }}
                          >
                            {oc.label}
                          </span>
                          <span className="font-bold text-[#2D0A35]">
                            Release: {run.releaseVersion}
                          </span>
                          {stepsChangedSinceRun && (
                            <span
                              className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold"
                              title="Test steps were modified after this run was recorded"
                            >
                              Snapshot Diff
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {format(new Date(run.executedAt), "MMM d, yyyy 'at' HH:mm")}
                        </span>
                      </div>

                      <div>
                        <div className="font-bold text-slate-800 text-[11px]">Actual Result:</div>
                        <div className="text-slate-600 text-[11px] leading-relaxed whitespace-pre-wrap">
                          {run.actualResult}
                        </div>
                      </div>

                      {run.notes && (
                        <div className="text-[11px] text-slate-500 italic bg-slate-50 px-2.5 py-1.5 rounded-lg">
                          Note: {run.notes}
                        </div>
                      )}

                      {runDefectIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 text-[11px]">
                          <span className="text-slate-500 font-semibold">Defect:</span>
                          {runDefectIds.map((bid) => (
                            <button
                              key={bid}
                              type="button"
                              onClick={() => {
                                onClose();
                                if (onNavigateToBug) {
                                  onNavigateToBug(bid, testCase.projectId);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                            >
                              <Bug size={10} />
                              {bid}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <User size={10} /> Tester: {run.testerName}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => onEdit(testCase)}
              className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
            >
              <Edit2 size={13} /> Edit Case
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => onToggleArchive(testCase)}
              className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
            >
              <Archive size={13} /> {testCase.status === "active" ? "Archive" : "Restore"}
            </Button>
            <button
              type="button"
              onClick={() => onDelete(testCase)}
              className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
          <Button
            variant="primary"
            size="md"
            type="button"
            onClick={() => onRecordRun(testCase)}
            className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
          >
            <Play size={14} /> Record New Run
          </Button>
        </div>
      </div>
    </div>
  );
}
