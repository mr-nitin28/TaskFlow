"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, FileText, Wrench } from "lucide-react";
import { BugResolutionStatus } from "@/types";
import { BUG_RESOLUTION_CONFIG, BugPipelineMetrics } from "@/lib/testBugHelpers";

interface BugPipelineStripProps {
  metrics: BugPipelineMetrics;
  activeStageFilter: string;
  onSelectStageFilter: (stage: string) => void;
  onSelectCriticalHigh?: () => void;
}

const PIPELINE_ORDER: BugResolutionStatus[] = [
  "open",
  "in_progress",
  "ready_to_verify",
  "reopened",
  "closed",
];

/**
 * Interactive 5-stage resolution pipeline funnel + critical exposure & proof health strip.
 */
export default function BugPipelineStrip({
  metrics,
  activeStageFilter,
  onSelectStageFilter,
  onSelectCriticalHigh,
}: BugPipelineStripProps) {
  return (
    <div className="space-y-4">
      {/* Interactive Stage Funnel Bar */}
      <div className="bg-white border border-border-default rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted">
            Resolution Triage Pipeline (Click stage to filter)
          </span>
          {activeStageFilter !== "all" && (
            <button
              type="button"
              onClick={() => onSelectStageFilter("all")}
              className="text-[11px] font-bold text-[#5D1C6A] hover:underline cursor-pointer"
            >
              Show All ({metrics.total})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PIPELINE_ORDER.map((stage, idx) => {
            const cfg = BUG_RESOLUTION_CONFIG[stage];
            const count = metrics.byStage[stage] || 0;
            const selected = activeStageFilter === stage;

            return (
              <React.Fragment key={stage}>
                <button
                  type="button"
                  onClick={() => onSelectStageFilter(selected ? "all" : stage)}
                  className={`flex-1 min-w-28 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A] ${
                    selected
                      ? "ring-2 ring-[#5D1C6A] shadow-sm"
                      : "hover:border-[#CA5995]/70"
                  }`}
                  style={{
                    backgroundColor: selected ? cfg.bg : "#FFFFFF",
                    borderColor: selected ? cfg.color : "#EFE4D6",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-extrabold uppercase tracking-tight"
                      style={{ color: cfg.color }}
                    >
                      {cfg.label}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-xs font-black font-mono tabular-nums"
                      style={{
                        backgroundColor: cfg.bg,
                        color: cfg.color,
                      }}
                    >
                      {count}
                    </span>
                  </div>
                  {stage === "ready_to_verify" && count > 0 && (
                    <div className="text-[10px] font-semibold text-sky-700 mt-1">
                      Ready for QA confirmation
                    </div>
                  )}
                </button>
                {idx < PIPELINE_ORDER.length - 1 && (
                  <ChevronRight size={14} className="text-slate-300 hidden xl:block shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 3 Operational Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Critical & High Unresolved */}
        <button
          type="button"
          onClick={onSelectCriticalHigh}
          disabled={!onSelectCriticalHigh}
          className="text-left bg-white border border-border-default hover:border-rose-300 rounded-2xl p-4 shadow-xs relative overflow-hidden transition-colors cursor-pointer"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-rose-600" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
                Critical & High Open
              </span>
              <span className="text-2xl font-black text-rose-600 font-mono tabular-nums mt-0.5 block">
                {metrics.criticalHighOpen}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-text-muted">
            {metrics.activeOpenTotal} active defects total across scope
          </div>
        </button>

        {/* Card 2: Reality-Checker Proof Coverage */}
        <div className="bg-white border border-border-default rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#5D1C6A]" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
                Evidence Coverage
              </span>
              <span className="text-2xl font-black text-[#2D0A35] font-mono tabular-nums mt-0.5 block">
                {metrics.proofCoveragePct}%
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-plum-50 text-[#5D1C6A] shrink-0">
              <FileText size={18} />
            </div>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-text-muted">
            {metrics.proofCount} of {metrics.total} bugs include logs or screenshots
          </div>
        </div>

        {/* Card 3: Fix Task Traceability */}
        <div className="bg-white border border-border-default rounded-2xl p-4 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
                Eng Fix Handoff
              </span>
              <span className="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-0.5 block">
                {metrics.linkedTaskCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
              {metrics.byStage.ready_to_verify > 0 ? <CheckCircle2 size={18} /> : <Wrench size={18} />}
            </div>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-text-muted">
            {metrics.linkedTaskCount} triaged with linked Fix Tasks
          </div>
        </div>
      </div>
    </div>
  );
}
