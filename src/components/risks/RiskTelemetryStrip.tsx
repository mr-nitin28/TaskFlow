"use client";

import React from "react";
import { AlertTriangle, CalendarClock, Link2, ShieldAlert } from "lucide-react";
import { ExtendedRiskSummary, RISK_LEVEL_CONFIG } from "@/lib/riskScoring";

interface RiskTelemetryStripProps {
  summary: ExtendedRiskSummary;
  activeLevelFilter: string;
  overdueOnly: boolean;
  onSelectHighCritical: () => void;
  onToggleOverdueOnly: () => void;
}

/**
 * 4-card executive telemetry strip for Risk Desk showing Portfolio Risk Index bar,
 * High/Critical exposure filter trigger, Overdue review alerts, and Traceability ratio.
 */
export default function RiskTelemetryStrip({
  summary,
  activeLevelFilter,
  overdueOnly,
  onSelectHighCritical,
  onToggleOverdueOnly,
}: RiskTelemetryStripProps) {
  const tierCfg = RISK_LEVEL_CONFIG[summary.overallTier];
  const scorePct = Math.min(100, Math.round((summary.averageScore / 25) * 100));
  const traceabilityPct =
    summary.totalRisks > 0
      ? Math.round((summary.linkedMitigationCount / summary.totalRisks) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* Card 1: Portfolio Risk Posture Index */}
      <div className="bg-white border border-border-default rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between gap-2.5">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#5D1C6A]" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Portfolio Risk Index
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-black text-[#2D0A35] font-mono tabular-nums">
                {summary.formattedAverage}
              </span>
              <span className="text-xs font-bold text-text-muted">/ 25</span>
            </div>
          </div>
          <span
            className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border uppercase"
            style={{
              backgroundColor: tierCfg.bg,
              color: tierCfg.color,
              borderColor: tierCfg.border,
            }}
          >
            {summary.totalRisks === 0 ? "Clear" : tierCfg.label}
          </span>
        </div>

        {/* 0-25 posture gauge */}
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${scorePct}%`,
                backgroundColor: summary.totalRisks === 0 ? "#CBD5E1" : tierCfg.color,
              }}
            />
          </div>
          <div className="text-[11px] text-text-muted font-medium">
            {summary.totalRisks} active open {summary.totalRisks === 1 ? "threat" : "threats"}
          </div>
        </div>
      </div>

      {/* Card 2: High & Critical Exposure (L x I >= 13) */}
      <button
        type="button"
        onClick={onSelectHighCritical}
        className={`text-left bg-white border rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A] ${
          activeLevelFilter === "high_critical"
            ? "border-rose-500 ring-2 ring-rose-500/20"
            : "border-border-default hover:border-rose-300"
        }`}
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-rose-600" />
        <div className="flex items-start justify-between gap-2 w-full">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              High & Critical (13–25)
            </span>
            <span className="text-2xl font-black text-rose-600 font-mono tabular-nums mt-1 block">
              {summary.highCritical}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0">
            <AlertTriangle size={18} />
          </div>
        </div>
        <div className="mt-2 text-[11px] font-medium text-text-muted">
          {summary.lowMedium} low/medium · Click to isolate severe
        </div>
      </button>

      {/* Card 3: Review Date Accountability */}
      <button
        type="button"
        onClick={onToggleOverdueOnly}
        className={`text-left bg-white border rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A] ${
          overdueOnly
            ? "border-amber-500 ring-2 ring-amber-500/20"
            : "border-border-default hover:border-amber-300"
        }`}
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
        <div className="flex items-start justify-between gap-2 w-full">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Overdue Reviews
            </span>
            <span
              className={`text-2xl font-black font-mono tabular-nums mt-1 block ${
                summary.overdueReviewCount > 0 ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              {summary.overdueReviewCount}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 shrink-0">
            <CalendarClock size={18} />
          </div>
        </div>
        <div className="mt-2 text-[11px] font-medium text-text-muted">
          {summary.overdueReviewCount > 0
            ? "Past scheduled review date · Click to filter"
            : "All scheduled risk reviews are current"}
        </div>
      </button>

      {/* Card 4: Linked Defect / Mitigation Traceability */}
      <div className="bg-white border border-border-default rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#CA5995]" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
              Mitigation Traceability
            </span>
            <span className="text-2xl font-black text-[#5D1C6A] font-mono tabular-nums mt-1 block">
              {traceabilityPct}%
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-pink-50 text-[#CA5995] shrink-0">
            {summary.linkedMitigationCount > 0 ? <Link2 size={18} /> : <ShieldAlert size={18} />}
          </div>
        </div>
        <div className="mt-2 text-[11px] font-medium text-text-muted">
          {summary.linkedMitigationCount} of {summary.totalRisks} linked to Bugs or Tasks
        </div>
      </div>
    </div>
  );
}
