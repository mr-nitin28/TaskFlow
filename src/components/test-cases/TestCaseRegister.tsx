"use client";

import React from "react";
import { Archive, Bug, Edit2, HelpCircle, Play, User } from "lucide-react";
import { format } from "date-fns";
import { Project, TestCase, TestRun } from "@/types";
import {
  TEST_PRIORITY_CONFIG,
  TEST_RUN_OUTCOME_CONFIG,
  TEST_SEVERITY_CONFIG,
} from "@/lib/testBugHelpers";

export interface TestCaseRowData {
  testCase: TestCase;
  latestRun: TestRun | null;
}

interface TestCaseRegisterProps {
  rows: TestCaseRowData[];
  totalCasesInScope: number;
  hasActiveFilters: boolean;
  showProjectColumn: boolean;
  projectLookup: Record<string, Project>;
  getRunDefectIds: (run: TestRun | null) => string[];
  onClearFilters: () => void;
  onSelectCase: (tc: TestCase) => void;
  onRecordRun: (tc: TestCase, e?: React.MouseEvent) => void;
  onEditCase: (tc: TestCase, e?: React.MouseEvent) => void;
  onToggleArchive: (tc: TestCase, e?: React.MouseEvent) => void;
  onNavigateToBug?: (bugDisplayOrId: string, projectId: string) => void;
}

/**
 * Dual desktop/mobile register: sticky-ID enterprise table on md+ and spacious
 * touch-friendly stacked verification cards on 360px-767px viewports.
 */
export default function TestCaseRegister({
  rows,
  totalCasesInScope,
  hasActiveFilters,
  showProjectColumn,
  projectLookup,
  getRunDefectIds,
  onClearFilters,
  onSelectCase,
  onRecordRun,
  onEditCase,
  onToggleArchive,
  onNavigateToBug,
}: TestCaseRegisterProps) {
  if (rows.length === 0) {
    return (
      <div className="bg-white border border-border-default rounded-3xl p-10 sm:p-12 text-center shadow-xs">
        <div className="max-w-sm mx-auto space-y-2.5">
          <HelpCircle size={34} className="mx-auto text-slate-300" />
          <div className="font-extrabold text-[#2D0A35] text-sm">No test cases found</div>
          <p className="text-xs text-text-muted leading-relaxed">
            {totalCasesInScope === 0
              ? "No verification scenarios exist in this scope yet. Click 'New Test Case' to author your first QA test."
              : "No test cases match your active search, module, priority, or status filters."}
          </p>
          {hasActiveFilters && totalCasesInScope > 0 && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-1 inline-flex items-center px-3.5 py-1.5 rounded-xl bg-purple-50 text-[#5D1C6A] border border-purple-200 text-xs font-bold hover:bg-purple-100 transition-colors cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table View (md+) */}
      <div className="hidden md:block bg-white border border-border-default rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-sunken text-[#5D1C6A] border-b border-border-default uppercase tracking-wider font-extrabold text-[11px]">
                <th scope="col" className="py-3.5 px-4 sticky left-0 bg-surface-sunken z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6]">
                  Test Case ID
                </th>
                {showProjectColumn && (
                  <th scope="col" className="py-3.5 px-3 whitespace-nowrap">
                    Project
                  </th>
                )}
                <th scope="col" className="py-3.5 px-4 whitespace-nowrap">Module</th>
                <th scope="col" className="py-3.5 px-4 min-w-52">Test Scenario</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Priority</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Severity</th>
                <th scope="col" className="py-3.5 px-4 min-w-44">Test Steps</th>
                <th scope="col" className="py-3.5 px-4 min-w-36">Test Data</th>
                <th scope="col" className="py-3.5 px-4 min-w-44">Expected Result</th>
                <th scope="col" className="py-3.5 px-4 min-w-44">Actual Result</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Execution Date</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Status</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Defect ID</th>
                <th scope="col" className="py-3.5 px-3 whitespace-nowrap">Tester</th>
                <th scope="col" className="py-3.5 px-3 text-right whitespace-nowrap pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/70 font-medium text-[#2D0A35]">
              {rows.map(({ testCase: tc, latestRun }) => {
                const proj = projectLookup[tc.projectId];
                const prio = TEST_PRIORITY_CONFIG[tc.priority] || TEST_PRIORITY_CONFIG.medium;
                const sev = TEST_SEVERITY_CONFIG[tc.severity] || TEST_SEVERITY_CONFIG.medium;
                const outcomeKey = latestRun ? latestRun.outcome : "untested";
                const outcomeCfg = TEST_RUN_OUTCOME_CONFIG[outcomeKey] || TEST_RUN_OUTCOME_CONFIG.untested;
                const defectIds = getRunDefectIds(latestRun);

                return (
                  <tr
                    key={tc.id}
                    onClick={() => onSelectCase(tc)}
                    className={`hover:bg-surface-sunken/50 transition-colors cursor-pointer group ${
                      tc.status === "archived" ? "opacity-60 bg-slate-50" : ""
                    }`}
                  >
                    <td
                      className={`py-3 px-4 font-black font-mono text-[#5D1C6A] sticky left-0 group-hover:bg-surface-sunken/90 z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6] ${
                        tc.status === "archived" ? "bg-slate-50" : "bg-white"
                      }`}
                    >
                      {tc.displayId}
                    </td>

                    {showProjectColumn && (
                      <td className="py-3 px-3 whitespace-nowrap">
                        {proj ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-surface-sunken border border-border-default text-[#2D0A35]">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: proj.color || "#5D1C6A" }}
                            />
                            <span className="truncate max-w-28">{proj.name}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Workspace</span>
                        )}
                      </td>
                    )}

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-plum-600 font-bold text-[11px] border border-purple-200">
                        {tc.module}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-bold max-w-60">
                      <div className="line-clamp-2 leading-relaxed" title={tc.testScenario}>
                        {tc.testScenario}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                        style={{ backgroundColor: prio.bg, color: prio.color, borderColor: prio.border }}
                      >
                        {prio.label}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                        style={{ backgroundColor: sev.bg, color: sev.color, borderColor: sev.border }}
                      >
                        {sev.label}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 max-w-50">
                      <div className="line-clamp-2 text-[11px]" title={tc.testSteps}>
                        {tc.testSteps}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-500 max-w-36">
                      <div className="line-clamp-1 font-mono text-[11px]" title={tc.testData}>
                        {tc.testData || "—"}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-700 max-w-50">
                      <div className="line-clamp-2 text-[11px]" title={tc.expectedResult}>
                        {tc.expectedResult}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-700 max-w-50">
                      {latestRun ? (
                        <div className="line-clamp-2 text-[11px]" title={latestRun.actualResult}>
                          {latestRun.actualResult}
                        </div>
                      ) : (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-slate-600 text-[11px]">
                      {latestRun ? (
                        format(new Date(latestRun.executedAt), "MMM d, HH:mm")
                      ) : (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                        style={{
                          backgroundColor: outcomeCfg.bg,
                          color: outcomeCfg.color,
                          borderColor: outcomeCfg.border,
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: outcomeCfg.dotColor }}
                        />
                        {outcomeCfg.label}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {defectIds.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {defectIds.map((bugId) => (
                            <button
                              key={bugId}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onNavigateToBug) onNavigateToBug(bugId, tc.projectId);
                              }}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                              title="Click to inspect linked bug"
                            >
                              <Bug size={10} />
                              {bugId}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-slate-600 text-[11px]">
                      {latestRun ? latestRun.testerName : <span className="text-slate-300 italic">—</span>}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap pr-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={(e) => onRecordRun(tc, e)}
                          aria-label={`Record run for ${tc.displayId}`}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                          title="Record Execution Run"
                        >
                          <Play size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => onEditCase(tc, e)}
                          aria-label={`Edit ${tc.displayId}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#5D1C6A] hover:bg-purple-50 transition-colors cursor-pointer"
                          title="Edit Test Case"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => onToggleArchive(tc, e)}
                          aria-label={tc.status === "active" ? `Archive ${tc.displayId}` : `Restore ${tc.displayId}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title={tc.status === "active" ? "Archive Test Case" : "Restore Test Case"}
                        >
                          <Archive size={13} />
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

      {/* Mobile Cards View (< 768px) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {rows.map(({ testCase: tc, latestRun }) => {
          const proj = projectLookup[tc.projectId];
          const prio = TEST_PRIORITY_CONFIG[tc.priority] || TEST_PRIORITY_CONFIG.medium;
          const sev = TEST_SEVERITY_CONFIG[tc.severity] || TEST_SEVERITY_CONFIG.medium;
          const outcomeKey = latestRun ? latestRun.outcome : "untested";
          const outcomeCfg = TEST_RUN_OUTCOME_CONFIG[outcomeKey] || TEST_RUN_OUTCOME_CONFIG.untested;
          const defectIds = getRunDefectIds(latestRun);

          return (
            <div
              key={tc.id}
              onClick={() => onSelectCase(tc)}
              className={`bg-white border border-border-default rounded-2xl p-4 shadow-xs space-y-3 cursor-pointer active:scale-[0.99] transition-all ${
                tc.status === "archived" ? "opacity-65 bg-slate-50" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="font-mono font-black text-xs text-[#5D1C6A] bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                    {tc.displayId}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px]">
                    {tc.module}
                  </span>
                  {showProjectColumn && proj && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-sunken border border-border-default text-[10px] font-bold text-[#2D0A35]">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: proj.color || "#5D1C6A" }}
                      />
                      <span className="truncate max-w-24">{proj.name}</span>
                    </span>
                  )}
                </div>

                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0"
                  style={{
                    backgroundColor: outcomeCfg.bg,
                    color: outcomeCfg.color,
                    borderColor: outcomeCfg.border,
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: outcomeCfg.dotColor }}
                  />
                  {outcomeCfg.label}
                </span>
              </div>

              <div className="font-extrabold text-sm text-[#2D0A35] leading-snug">
                {tc.testScenario}
              </div>

              <div className="text-[11px] text-slate-600 line-clamp-2 bg-surface-sunken/70 rounded-xl p-2.5 border border-border-default/60">
                <strong className="text-[#5D1C6A]">Expected:</strong> {tc.expectedResult}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border-default/60">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                    style={{ backgroundColor: prio.bg, color: prio.color, borderColor: prio.border }}
                  >
                    {prio.label}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                    style={{ backgroundColor: sev.bg, color: sev.color, borderColor: sev.border }}
                  >
                    {sev.label}
                  </span>
                  {latestRun && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                      <User size={10} /> {latestRun.testerName}
                    </span>
                  )}
                  {defectIds.map((bid) => (
                    <button
                      key={bid}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onNavigateToBug) onNavigateToBug(bid, tc.projectId);
                      }}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold"
                    >
                      <Bug size={10} /> {bid}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => onRecordRun(tc, e)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold cursor-pointer"
                  >
                    <Play size={11} /> Run
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onEditCase(tc, e)}
                    aria-label={`Edit ${tc.displayId}`}
                    className="p-1.5 rounded-lg text-slate-500 bg-slate-100 cursor-pointer"
                  >
                    <Edit2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
