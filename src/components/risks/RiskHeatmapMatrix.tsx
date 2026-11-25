"use client";

import React from "react";
import { X } from "lucide-react";
import { RiskLevel } from "@/types";
import {
  calculateRiskScore,
  getRiskLevel,
  RISK_LEVEL_CONFIG,
} from "@/lib/riskScoring";

interface RiskHeatmapMatrixProps {
  cellRiskCounts: Record<string, number>;
  draftLikelihood: number;
  draftImpact: number;
  selectedCell: { likelihood: number; impact: number } | null;
  onSelectCell: (cell: { likelihood: number; impact: number } | null) => void;
}

const LIKELIHOOD_LABELS: Record<number, string> = {
  5: "Almost Certain",
  4: "Likely",
  3: "Moderate",
  2: "Unlikely",
  1: "Rare",
};

const IMPACT_LABELS: Record<number, string> = {
  1: "Negligible",
  2: "Minor",
  3: "Moderate",
  4: "Major",
  5: "Catastrophic",
};

/**
 * Interactive 5x5 Likelihood x Impact matrix calibrated with draft position reticle
 * and accessible button coordinates for filtering open threats.
 */
export default function RiskHeatmapMatrix({
  cellRiskCounts,
  draftLikelihood,
  draftImpact,
  selectedCell,
  onSelectCell,
}: RiskHeatmapMatrixProps) {
  return (
    <div className="bg-white border border-border-default rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-default pb-3">
        <div>
          <h3 className="font-extrabold text-[#2D0A35] text-base">
            Risk Heatmap Matrix (5 × 5)
          </h3>
          <p className="text-xs text-text-muted font-medium">
            Select any coordinate cell to filter matching open threats in the register below.
          </p>
        </div>
        {selectedCell && (
          <button
            type="button"
            onClick={() => onSelectCell(null)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-100 text-[#5D1C6A] text-xs font-bold hover:bg-purple-200 transition-colors cursor-pointer self-start sm:self-auto"
          >
            Filtered: L{selectedCell.likelihood} × I{selectedCell.impact} <X size={13} />
          </button>
        )}
      </div>

      {/* Responsive Matrix Grid */}
      <div className="space-y-1.5 sm:space-y-2">
        {[5, 4, 3, 2, 1].map((l) => (
          <div key={l} className="flex items-center gap-1.5 sm:gap-2">
            <div className="w-8 sm:w-28 text-right shrink-0 pr-1">
              <span className="font-mono font-extrabold text-[11px] text-[#5D1C6A]">L{l}</span>
              <span className="hidden sm:inline text-[10px] font-semibold text-text-muted ml-1">
                · {LIKELIHOOD_LABELS[l]}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 flex-1">
              {[1, 2, 3, 4, 5].map((i) => {
                const score = calculateRiskScore(l, i);
                const level = getRiskLevel(score);
                const cfg = RISK_LEVEL_CONFIG[level];
                const count = cellRiskCounts[`${l}-${i}`] || 0;
                const isDraftPosition = draftLikelihood === l && draftImpact === i;
                const isCellSelected =
                  selectedCell?.likelihood === l && selectedCell?.impact === i;

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      onSelectCell(isCellSelected ? null : { likelihood: l, impact: i })
                    }
                    aria-pressed={isCellSelected}
                    aria-label={`Likelihood ${l} (${LIKELIHOOD_LABELS[l]}), Impact ${i} (${IMPACT_LABELS[i]}), Score ${score} ${cfg.label}, ${count} open ${count === 1 ? "risk" : "risks"}`}
                    title={`L${l} × I${i} = ${score} (${cfg.label}) — ${count} open`}
                    className={`
                      relative h-12 sm:h-14 rounded-xl sm:rounded-2xl p-1.5 sm:p-2 flex flex-col justify-between cursor-pointer transition-all duration-150 select-none border text-left
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D1C6A]
                      ${isCellSelected ? "ring-3 ring-[#5D1C6A] shadow-md scale-[1.02]" : "hover:scale-[1.02]"}
                      ${isDraftPosition ? "outline-2 outline-dashed outline-[#5D1C6A] outline-offset-1" : ""}
                    `}
                    style={{
                      backgroundColor: cfg.bg,
                      borderColor: cfg.border,
                      color: cfg.textColor,
                    }}
                  >
                    <div className="flex items-center justify-between w-full text-[10px] sm:text-[11px] font-mono font-bold leading-none">
                      <span>{score}</span>
                      {isDraftPosition && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#5D1C6A] animate-pulse"
                          title="Live assessment reticle"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between w-full">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight">
                        {level === "critical" ? "Crit" : level.slice(0, 3)}
                      </span>
                      {count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-white/95 text-slate-900 font-extrabold text-[10px] shadow-2xs font-mono tabular-nums">
                          {count}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Impact X-Axis */}
        <div className="flex items-center gap-1.5 sm:gap-2 pt-1">
          <div className="w-8 sm:w-28 text-right text-[10px] font-bold text-slate-400 shrink-0 pr-1">
            L \ I
          </div>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 flex-1 text-center font-mono text-[10px] sm:text-[11px] font-bold text-slate-500">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="truncate">
                <span>I{i}</span>
                <span className="hidden lg:inline font-sans font-medium text-[9px] text-slate-400 ml-1">
                  {IMPACT_LABELS[i].slice(0, 4)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="pt-3 border-t border-border-default flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {(Object.entries(RISK_LEVEL_CONFIG) as [RiskLevel, typeof RISK_LEVEL_CONFIG[RiskLevel]][]).map(
            ([lvl, cfg]) => (
              <div key={lvl} className="flex items-center gap-1.5 font-bold text-[11px]">
                <span
                  className="w-3 h-3 rounded-sm border shrink-0"
                  style={{ backgroundColor: cfg.bg, borderColor: cfg.border }}
                />
                <span className="text-[#2D0A35] capitalize">
                  {cfg.label} ({cfg.range})
                </span>
              </div>
            )
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-text-muted font-semibold">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-[#5D1C6A]" />
          <span>Draft Reticle</span>
        </div>
      </div>
    </div>
  );
}
