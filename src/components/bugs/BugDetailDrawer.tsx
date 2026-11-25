"use client";

import React, { useState } from "react";
import {
  Bug,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Edit2,
  ExternalLink,
  RotateCcw,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import { BugReport, Project, Task, TestCase } from "@/types";
import {
  BUG_PRIORITY_CONFIG,
  BUG_RESOLUTION_CONFIG,
  BUG_SEVERITY_CONFIG,
} from "@/lib/testBugHelpers";

interface BugDetailDrawerProps {
  bug: BugReport | null;
  project?: Project | null;
  linkedTestCase?: TestCase | null;
  linkedTask?: Task | null;
  onClose: () => void;
  onEdit: (bug: BugReport) => void;
  onCloseBug: (bug: BugReport) => void;
  onReopenBug: (bug: BugReport) => void;
  onOpenTriage: (bug: BugReport) => void;
  onDeleteBug: (bug: BugReport) => void;
  onNavigateToTestCase?: (tcId: string, projectId: string) => void;
  onNavigateToTask?: (taskId: string) => void;
  onOpenProofModal: (bug: BugReport) => void;
}

/**
 * Slide-over evidence-first defect drawer with side-by-side Expected vs Actual comparison,
 * reproduction steps, proof inspection, and verification actions.
 */
export default function BugDetailDrawer({
  bug,
  project,
  linkedTestCase,
  linkedTask,
  onClose,
  onEdit,
  onCloseBug,
  onReopenBug,
  onOpenTriage,
  onDeleteBug,
  onNavigateToTestCase,
  onNavigateToTask,
  onOpenProofModal,
}: BugDetailDrawerProps) {
  const [copiedLog, setCopiedLog] = useState(false);

  if (!bug) return null;

  const resCfg = BUG_RESOLUTION_CONFIG[bug.resolutionStatus] || BUG_RESOLUTION_CONFIG.open;
  const sevCfg = BUG_SEVERITY_CONFIG[bug.severity] || BUG_SEVERITY_CONFIG.medium;
  const prioCfg = BUG_PRIORITY_CONFIG[bug.priority] || BUG_PRIORITY_CONFIG.medium;

  const handleCopyLog = async () => {
    if (!bug.proofContent) return;
    try {
      await navigator.clipboard.writeText(bug.proofContent);
      setCopiedLog(true);
      setTimeout(() => setCopiedLog(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bug-drawer-title"
    >
      <div
        className="w-full max-w-2xl h-full bg-white shadow-2xl border-l border-border-default overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono font-black text-sm text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-md border border-rose-200">
                {bug.displayId}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                style={{
                  backgroundColor: resCfg.bg,
                  color: resCfg.color,
                  borderColor: resCfg.border,
                }}
              >
                {resCfg.label}
              </span>
              {project && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface-sunken border border-border-default text-[11px] font-bold text-[#2D0A35]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: project.color || "#CA5995" }}
                  />
                  {project.name}
                </span>
              )}
            </div>
            <h3 id="bug-drawer-title" className="font-black text-[#2D0A35] text-lg leading-snug">
              {bug.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close bug detail drawer"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* Metadata Attributes & Cross-Links */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-surface-sunken/70 p-4 rounded-2xl border border-border-default">
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block mb-1">
                Severity
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-bold border inline-block"
                style={{ backgroundColor: sevCfg.bg, color: sevCfg.color, borderColor: sevCfg.border }}
              >
                {sevCfg.label}
              </span>
            </div>
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block mb-1">
                Priority
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-bold border inline-block"
                style={{ backgroundColor: prioCfg.bg, color: prioCfg.color, borderColor: prioCfg.border }}
              >
                {prioCfg.label}
              </span>
            </div>
            <div>
              <span className="text-text-muted font-bold uppercase text-[10px] block mb-1">
                Reported
              </span>
              <span className="font-semibold text-[#2D0A35]">
                {format(new Date(bug.createdAt), "MMM d, yyyy")}
              </span>
            </div>

            {(bug.linkedTestDisplayId || linkedTestCase) && (
              <div className="col-span-2 sm:col-span-3 pt-2 border-t border-border-default flex items-center justify-between gap-2">
                <span className="text-text-muted font-bold uppercase text-[10px]">
                  Originating Test Case
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigateToTestCase) {
                      onNavigateToTestCase(linkedTestCase?.id || bug.linkedTestId!, bug.projectId);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200 hover:bg-purple-100 cursor-pointer"
                >
                  <Bug size={11} />
                  {bug.linkedTestDisplayId || linkedTestCase?.displayId}
                  <ExternalLink size={10} />
                </button>
              </div>
            )}

            {linkedTask && (
              <div className="col-span-2 sm:col-span-3 pt-2 border-t border-border-default flex items-center justify-between gap-2">
                <span className="text-text-muted font-bold uppercase text-[10px]">
                  Engineering Fix Task
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigateToTask) onNavigateToTask(linkedTask.id);
                  }}
                  className="inline-flex items-center gap-1.5 font-bold text-[#5D1C6A] bg-white px-2.5 py-1 rounded-lg border border-purple-200 hover:bg-purple-50 cursor-pointer"
                >
                  <CheckSquare size={12} />
                  <span className="truncate max-w-52">{linkedTask.title}</span>
                  <ExternalLink size={10} />
                </button>
              </div>
            )}

            {bug.reopenReason && (
              <div className="col-span-2 sm:col-span-3 pt-2 border-t border-rose-200 text-rose-800 font-semibold">
                <strong>Reopen Reason:</strong> {bug.reopenReason}
              </div>
            )}
          </div>

          {/* Steps to Reproduce */}
          <div className="space-y-2 text-xs">
            <span className="block font-extrabold text-text-muted uppercase tracking-wider text-[11px]">
              Steps to Reproduce
            </span>
            <div className="bg-surface-sunken p-3.5 rounded-2xl border border-border-default whitespace-pre-wrap leading-relaxed font-medium text-[#2D0A35]">
              {bug.stepsToReproduce}
            </div>
          </div>

          {/* Side-by-Side Expected vs Actual Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200 space-y-1">
              <span className="block font-extrabold text-emerald-800 uppercase tracking-wider text-[10px]">
                Expected Behavior
              </span>
              <div className="text-emerald-950 font-semibold leading-relaxed whitespace-pre-wrap">
                {bug.expectedResult}
              </div>
            </div>
            <div className="bg-rose-50/70 p-3.5 rounded-2xl border border-rose-200 space-y-1">
              <span className="block font-extrabold text-rose-800 uppercase tracking-wider text-[10px]">
                Actual Observed Failure
              </span>
              <div className="text-rose-950 font-semibold leading-relaxed whitespace-pre-wrap">
                {bug.actualResult}
              </div>
            </div>
          </div>

          {/* Proof / Evidence Viewer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-text-muted uppercase tracking-wider text-[11px]">
                Reality-Checker Proof / Log
              </span>
              {bug.proofContent && (
                <div className="flex items-center gap-2">
                  {bug.proofType === "text_log" && (
                    <button
                      type="button"
                      onClick={handleCopyLog}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5D1C6A] hover:underline cursor-pointer"
                    >
                      {copiedLog ? <Check size={12} /> : <Copy size={12} />}
                      {copiedLog ? "Copied" : "Copy log"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenProofModal(bug)}
                    className="text-[11px] font-bold text-[#CA5995] hover:underline cursor-pointer"
                  >
                    Expand preview
                  </button>
                </div>
              )}
            </div>

            {bug.proofContent ? (
              <div className="space-y-1.5">
                {bug.proofType === "text_log" ? (
                  <pre className="bg-slate-900 text-slate-100 font-mono text-xs p-4 rounded-2xl overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner max-h-48">
                    {bug.proofContent}
                  </pre>
                ) : (
                  <div className="rounded-2xl overflow-hidden border border-border-default bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bug.proofContent}
                      alt={`Evidence for ${bug.displayId}`}
                      className="w-full object-contain max-h-52 cursor-pointer"
                      onClick={() => onOpenProofModal(bug)}
                    />
                  </div>
                )}
                <div className="text-[10px] text-slate-500">
                  Supplied by {bug.proofContributorName || "Contributor"}
                  {bug.proofUpdatedAt
                    ? ` on ${format(new Date(bug.proofUpdatedAt), "MMM d, yyyy")}`
                    : ""}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 text-slate-400 italic text-xs border border-dashed border-slate-200">
                No evidence log or screenshot attached yet.
              </div>
            )}
          </div>
        </div>

        {/* Action Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!bug.linkedTaskId && bug.resolutionStatus !== "closed" && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onOpenTriage(bug)}
                className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
              >
                <Wrench size={13} /> Triage Fix Task
              </Button>
            )}
            {bug.resolutionStatus === "ready_to_verify" && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onCloseBug(bug)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <CheckCircle2 size={13} /> Verify & Close
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => onReopenBug(bug)}
                >
                  <RotateCcw size={13} /> Reopen
                </Button>
              </>
            )}
            {bug.resolutionStatus === "closed" && (
              <Button variant="inverted" size="sm" onClick={() => onReopenBug(bug)}>
                <RotateCcw size={13} /> Reopen Defect
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(bug)}
              className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
            >
              <Edit2 size={13} /> Edit
            </Button>
            <button
              type="button"
              onClick={() => onDeleteBug(bug)}
              className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
