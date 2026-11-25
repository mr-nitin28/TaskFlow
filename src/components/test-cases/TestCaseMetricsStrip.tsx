"use client";

import React from "react";
import { Bug, ClipboardCheck, Clock, Layers } from "lucide-react";
import type { TestCoverageMetrics } from "@/lib/testBugHelpers";

interface TestCaseMetricsStripProps {
  metrics: TestCoverageMetrics;
  activeStatusFilter: string;
  onSelectStatusFilter: (status: string) => void;
  onNavigateBugsQueue?: () => void;
}

/**
 * 4-card QA execution telemetry bento strip displaying proportional pass/fail/blocked
 * coverage bars, active suite size, actionable queue, and linked open defects.
 */
export default function TestCaseMetricsStrip({
  metrics,
  activeStatusFilter,
  onSelectStatusFilter,
  onNavigateBugsQueue,
}: TestCaseMetricsStripProps) {
  const denom = Math.max(metrics.activeCases, 1);
  const passPct = (metrics.passed / denom) * 100;
  const failPct = (metrics.failed / denom) * 100;
  const blockedPct = (metrics.blocked / denom) * 100;
  const untestedPct = (metrics.untested / denom) * 100;

  const rateColor =
    metrics.executedCount === 0
      ? "text-slate-600 bg-slate-100 border-slate-200"
      : metrics.passRate >= 80
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : metrics.passRate >= 50
      ? "text-amber-700 bg-amber-50 border-amber-200"
      : "text-rose-700 bg-rose-50 border-rose-200";

  const outcomeChips = [
    { key: "passed", label: "Passed", count: metrics.passed, dot: "#16A34A" },
    { key: "failed", label: "Failed", count: metrics.failed, dot: "#DC2626" },
    { key: "blocked", label: "Blocked", count: metrics.blocked, dot: "#D97706" },
    { key: "untested", label: "Untested", count: metrics.untested, dot: "#94A3B8" },
  ] as const;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      {/* Card 1: Suite Verification Coverage & Pass Rate Gauge (5 cols) */}
      <div className="md:col-span-5 bg-white border border-border-default rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between gap-3">
        <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-[#5D1C6A] via-[#CA5995] to-emerald-500" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Execution Pass Coverage
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-[#2D0A35] font-mono tabular-nums">
                {metrics.executedCount === 0 ? "—" : `${metrics.passRate}%`}
              </span>
              <span className="text-xs font-semibold text-text-muted">
                across {metrics.executedCount} executed
              </span>
            </div>
          </div>

          <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border font-mono ${rateColor}`}>
            {metrics.executedCount === 0
              ? "No Runs"
              : `${metrics.passed}/${metrics.executedCount} Pass`}
          </span>
        </div>

        {/* Stacked proportional bar */}
        <div
          className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex"
          role="img"
          aria-label={`Test suite breakdown: ${metrics.passed} passed, ${metrics.failed} failed, ${metrics.blocked} blocked, ${metrics.untested} untested`}
        >
          {metrics.activeCases > 0 && (
            <>
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${passPct}%` }}
              />
              <div
                className="h-full bg-rose-500 transition-all duration-300"
                style={{ width: `${failPct}%` }}
              />
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${blockedPct}%` }}
              />
              <div
                className="h-full bg-slate-300 transition-all duration-300"
                style={{ width: `${untestedPct}%` }}
              />
            </>
          )}
        </div>

        {/* Clickable outcome micro-pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {outcomeChips.map((chip) => {
            const isSelected = activeStatusFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onSelectStatusFilter(isSelected ? "all" : chip.key)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#5D1C6A] text-white border-[#5D1C6A]"
                    : "bg-surface-sunken/70 text-[#2D0A35] border-border-default hover:border-[#CA5995]"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: isSelected ? "#FFB090" : chip.dot }}
                />
                <span>{chip.label}</span>
                <span className="font-mono tabular-nums font-extrabold">{chip.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 2: Total & Active Scenarios (2 cols) */}
      <div className="md:col-span-2 bg-white border border-border-default rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#5D1C6A]" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Active Suite
            </span>
            <span className="text-2xl font-black text-[#2D0A35] font-mono tabular-nums mt-1 block">
              {metrics.activeCases}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-plum-50 text-[#5D1C6A] shrink-0">
            <ClipboardCheck size={18} />
          </div>
        </div>
        <div className="mt-2 text-[11px] font-semibold text-text-muted flex items-center gap-1">
          <Layers size={11} className="text-[#CA5995]" />
          <span>
            {metrics.totalCases} total · {metrics.archivedCases} archived
          </span>
        </div>
      </div>

      {/* Card 3: Attention / Untested Queue (3 cols) */}
      <button
        type="button"
        onClick={() =>
          onSelectStatusFilter(
            activeStatusFilter === "untested"
              ? "all"
              : metrics.failed > 0 && activeStatusFilter !== "failed"
              ? "failed"
              : "untested"
          )
        }
        className={`md:col-span-3 text-left bg-white border rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A] ${
          activeStatusFilter === "untested" || activeStatusFilter === "failed"
            ? "border-[#5D1C6A] ring-2 ring-[#5D1C6A]/20"
            : "border-border-default hover:border-[#CA5995]"
        }`}
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
        <div className="flex items-start justify-between gap-2 w-full">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Verification Queue
            </span>
            <span className="text-2xl font-black text-[#2D0A35] font-mono tabular-nums mt-1 block">
              {metrics.untested + metrics.failed + metrics.blocked}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-amber-50 text-amber-700 shrink-0">
            <Clock size={18} />
          </div>
        </div>
        <div className="mt-2 text-[11px] font-semibold text-text-secondary">
          {metrics.failed > 0
            ? `${metrics.failed} failed · ${metrics.untested} pending run`
            : `${metrics.untested} awaiting first execution`}
        </div>
      </button>

      {/* Card 4: Linked Open Defects (2 cols) */}
      <button
        type="button"
        onClick={onNavigateBugsQueue}
        disabled={!onNavigateBugsQueue}
        className={`md:col-span-2 text-left bg-white border border-border-default rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between transition-all ${
          onNavigateBugsQueue
            ? "hover:border-rose-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A]"
            : "cursor-default"
        }`}
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
        <div className="flex items-start justify-between gap-2 w-full">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Active Bugs
            </span>
            <span className="text-2xl font-black text-rose-600 font-mono tabular-nums mt-1 block">
              {metrics.linkedOpenBugCount}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-rose-50 text-rose-600 shrink-0">
            <Bug size={18} />
          </div>
        </div>
        <div className="mt-2 text-[11px] font-semibold text-text-muted">
          {onNavigateBugsQueue ? "Open defects from runs ->" : "Linked open regressions"}
        </div>
      </button>
    </div>
  );
}
