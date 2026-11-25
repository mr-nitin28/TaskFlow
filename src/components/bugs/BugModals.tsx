"use client";

import React, { useState } from "react";
import {
  Check,
  CheckSquare,
  Copy,
  FileText,
  ImageOff,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import CustomSelect, { CustomSelectOption } from "@/components/ui/CustomSelect";
import {
  BugPriority,
  BugProofType,
  BugReport,
  BugSeverity,
  Project,
  Task,
  TeamMember,
  TestCase,
} from "@/types";
import {
  BUG_PRIORITY_CONFIG,
  BUG_SEVERITY_CONFIG,
} from "@/lib/testBugHelpers";

interface BugFormModalProps {
  isOpen: boolean;
  editingBug: BugReport | null;
  projects: Project[];
  showProjectSelector: boolean;
  selectedProjectId: string;
  onChangeProjectId: (id: string) => void;
  projectCases: TestCase[];
  formTitle: string;
  onChangeTitle: (val: string) => void;
  formSeverity: BugSeverity;
  onChangeSeverity: (val: BugSeverity) => void;
  formPriority: BugPriority;
  onChangePriority: (val: BugPriority) => void;
  formLinkedTestId: string;
  onChangeLinkedTestId: (val: string) => void;
  formSteps: string;
  onChangeSteps: (val: string) => void;
  formExpected: string;
  onChangeExpected: (val: string) => void;
  formActual: string;
  onChangeActual: (val: string) => void;
  formProofType: BugProofType;
  onChangeProofType: (val: BugProofType) => void;
  formProofContent: string;
  onChangeProofContent: (val: string) => void;
  formProofContributor: string;
  onChangeProofContributor: (val: string) => void;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Create / Edit Defect modal supporting optional Portfolio Project selection and proof capture.
 */
export function BugFormModal({
  isOpen,
  editingBug,
  projects,
  showProjectSelector,
  selectedProjectId,
  onChangeProjectId,
  projectCases,
  formTitle,
  onChangeTitle,
  formSeverity,
  onChangeSeverity,
  formPriority,
  onChangePriority,
  formLinkedTestId,
  onChangeLinkedTestId,
  formSteps,
  onChangeSteps,
  formExpected,
  onChangeExpected,
  formActual,
  onChangeActual,
  formProofType,
  onChangeProofType,
  formProofContent,
  onChangeProofContent,
  formProofContributor,
  onChangeProofContributor,
  isSubmitting,
  onClose,
  onSubmit,
}: BugFormModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bug-form-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-3xl border border-border-default shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <h3 id="bug-form-modal-title" className="font-extrabold text-[#2D0A35] text-lg">
            {editingBug ? `Edit Bug ${editingBug.displayId}` : "Report New Defect"}
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
            {showProjectSelector && !editingBug && (
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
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
                          style={{ backgroundColor: p.color || "#CA5995" }}
                        />
                      ),
                    }))}
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl border border-dashed border-purple-200 bg-purple-50/60 text-xs font-semibold text-[#5D1C6A]">
                    A default <strong>General Workspace</strong> project will be created automatically on save.
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Title / Summary *
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => onChangeTitle(e.target.value)}
                placeholder="e.g. Invitee accepts invite but workspace shows blank projects"
                className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Severity (Impact) *
                </label>
                <CustomSelect<BugSeverity>
                  ariaLabel="Severity"
                  fullWidth
                  variant="surface"
                  value={formSeverity}
                  onChange={onChangeSeverity}
                  options={(["low", "medium", "high", "critical"] as BugSeverity[]).map((s) => ({
                    value: s,
                    label: BUG_SEVERITY_CONFIG[s].label,
                    icon: (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: BUG_SEVERITY_CONFIG[s].color }}
                      />
                    ),
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Priority (Scheduling) *
                </label>
                <CustomSelect<BugPriority>
                  ariaLabel="Priority"
                  fullWidth
                  variant="surface"
                  value={formPriority}
                  onChange={onChangePriority}
                  options={(["low", "medium", "high"] as BugPriority[]).map((p) => ({
                    value: p,
                    label: BUG_PRIORITY_CONFIG[p].label,
                    icon: (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: BUG_PRIORITY_CONFIG[p].color }}
                      />
                    ),
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Originating Test Case
                </label>
                <CustomSelect
                  ariaLabel="Originating Test Case"
                  fullWidth
                  variant="surface"
                  value={formLinkedTestId}
                  onChange={onChangeLinkedTestId}
                  options={[
                    { value: "", label: "None (Standalone Bug)" },
                    ...projectCases.map((tc): CustomSelectOption => ({
                      value: tc.id,
                      label: tc.displayId,
                      description: tc.testScenario,
                    })),
                  ]}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Steps to Reproduce *
              </label>
              <textarea
                required
                rows={3}
                value={formSteps}
                onChange={(e) => onChangeSteps(e.target.value)}
                placeholder={"1. Click invite link in browser\n2. Sign in as test user\n3. Observe empty projects table"}
                className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500 leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Expected Result *
                </label>
                <textarea
                  required
                  rows={2}
                  value={formExpected}
                  onChange={(e) => onChangeExpected(e.target.value)}
                  placeholder="Project cards and milestones render immediately"
                  className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Actual Result *
                </label>
                <textarea
                  required
                  rows={2}
                  value={formActual}
                  onChange={(e) => onChangeActual(e.target.value)}
                  placeholder="Blank screen or console authorization error"
                  className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            {/* Proof / Evidence */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                  Reality-Checker Proof / Log
                </label>
                <div className="flex gap-2">
                  {(["none", "text_log", "image"] as BugProofType[]).map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => onChangeProofType(pt)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        formProofType === pt
                          ? "bg-[#2D0A35] text-white"
                          : "bg-white text-slate-600 border border-slate-200"
                      }`}
                    >
                      {pt === "none" ? "None" : pt === "text_log" ? "Pasted Log" : "Image URL / Data"}
                    </button>
                  ))}
                </div>
              </div>

              {formProofType === "text_log" && (
                <textarea
                  rows={3}
                  value={formProofContent}
                  onChange={(e) => onChangeProofContent(e.target.value)}
                  placeholder="Paste terminal log, console errors, stack trace, or HTTP response..."
                  className="w-full p-3 font-mono text-xs bg-slate-900 text-slate-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              )}

              {formProofType === "image" && (
                <input
                  type="text"
                  value={formProofContent}
                  onChange={(e) => onChangeProofContent(e.target.value)}
                  placeholder="Enter screenshot HTTPS URL or data:image URI..."
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500 bg-white"
                />
              )}

              {formProofType !== "none" && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Evidence Contributor
                  </label>
                  <input
                    type="text"
                    value={formProofContributor}
                    onChange={(e) => onChangeProofContributor(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium bg-white"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-end gap-2.5 px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised">
            <Button
              variant="ghost"
              size="md"
              type="button"
              onClick={onClose}
              className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              loading={isSubmitting}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {editingBug ? "Save Changes" : "Submit Bug Report"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface BugTriageModalProps {
  bug: BugReport | null;
  teamMembers: TeamMember[];
  projectTasks: Task[];
  fixTaskAssignee: string;
  onChangeAssignee: (id: string) => void;
  selectedTaskToLink: string;
  onChangeSelectedTask: (id: string) => void;
  onCreateFixTask: () => void;
  onLinkExistingTask: () => void;
  onClose: () => void;
}

export function BugTriageModal({
  bug,
  teamMembers,
  projectTasks,
  fixTaskAssignee,
  onChangeAssignee,
  selectedTaskToLink,
  onChangeSelectedTask,
  onCreateFixTask,
  onLinkExistingTask,
  onClose,
}: BugTriageModalProps) {
  if (!bug) return null;

  return (
    <div
      className="fixed inset-0 z-160 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-border-default pb-3">
          <div>
            <span className="text-[11px] font-black text-purple-700 uppercase tracking-wider">
              Triage Defect
            </span>
            <h3 className="font-extrabold text-[#2D0A35] text-base">
              {bug.displayId}: {bug.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close triage modal"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/50 space-y-3">
            <div className="font-bold text-xs text-[#5D1C6A] uppercase tracking-wider flex items-center gap-1.5">
              <Plus size={14} /> Option A: Create New Fix Task
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Assign Task To:
              </label>
              <CustomSelect
                ariaLabel="Assign Fix Task To"
                fullWidth
                variant="surface"
                value={fixTaskAssignee}
                onChange={onChangeAssignee}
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
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateFixTask}
              className="w-full bg-[#5D1C6A] hover:bg-plum-800 text-white"
            >
              Create & Link Fix Task
            </Button>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CheckSquare size={14} /> Option B: Link Existing Project Task
            </div>
            <CustomSelect
              ariaLabel="Link Existing Project Task"
              fullWidth
              variant="surface"
              placeholder="Select an existing task..."
              value={selectedTaskToLink}
              onChange={onChangeSelectedTask}
              options={[
                { value: "", label: "Select an existing task..." },
                ...projectTasks.map((t): CustomSelectOption => ({
                  value: t.id,
                  label: t.title,
                  description: `Status: ${t.status}`,
                })),
              ]}
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={!selectedTaskToLink}
              onClick={onLinkExistingTask}
              className="w-full"
            >
              Link Selected Task
            </Button>
          </div>
        </div>

        <div className="shrink-0 flex justify-end px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

export function BugProofModal({
  bug,
  onClose,
}: {
  bug: BugReport | null;
  onClose: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!bug) return null;

  const handleCopy = async () => {
    if (!bug.proofContent) return;
    try {
      await navigator.clipboard.writeText(bug.proofContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-170 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-white rounded-3xl border border-border-default shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <div className="flex items-center gap-2">
            <FileText className="text-rose-600" size={20} />
            <h3 className="font-extrabold text-[#2D0A35] text-base">
              Reality-Checker Proof / Log — {bug.displayId}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close proof modal"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          <div className="text-xs text-slate-600 space-y-1">
            <div><strong>Summary:</strong> {bug.title}</div>
            <div><strong>Recorded by:</strong> {bug.proofContributorName || "Contributor"}</div>
            {bug.proofUpdatedAt && (
              <div>
                <strong>Recorded at:</strong>{" "}
                {format(new Date(bug.proofUpdatedAt), "MMM d, yyyy 'at' HH:mm")}
              </div>
            )}
          </div>

          <div>
            {bug.proofType === "text_log" && bug.proofContent ? (
              <div className="space-y-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#5D1C6A] hover:underline cursor-pointer"
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? "Copied to clipboard" : "Copy log"}
                  </button>
                </div>
                <pre className="bg-slate-900 text-slate-100 font-mono text-xs p-4 rounded-2xl overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                  {bug.proofContent}
                </pre>
              </div>
            ) : bug.proofType === "image" && bug.proofContent ? (
              imgError ? (
                <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2 text-xs text-slate-500">
                  <ImageOff size={24} className="mx-auto text-slate-400" />
                  <div>Unable to load image preview from URL.</div>
                </div>
              ) : (
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bug.proofContent}
                    alt={`Bug Evidence for ${bug.displayId}`}
                    onError={() => setImgError(true)}
                    className="w-full object-contain max-h-[60vh]"
                  />
                </div>
              )
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs italic">
                No evidence attached.
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 flex justify-end px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export function BugReopenModal({
  bug,
  reopenReason,
  onChangeReason,
  onConfirm,
  onClose,
}: {
  bug: BugReport | null;
  reopenReason: string;
  onChangeReason: (val: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!bug) return null;

  return (
    <div
      className="fixed inset-0 z-170 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-default pb-3">
          <div className="flex items-center gap-2 text-rose-700">
            <RotateCcw size={18} />
            <h3 className="font-extrabold text-[#2D0A35] text-base">
              Reopen Defect {bug.displayId}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close reopen modal"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
            Reopen Reason (Required) *
          </label>
          <textarea
            required
            rows={3}
            value={reopenReason}
            onChange={(e) => onChangeReason(e.target.value)}
            placeholder="Explain why the fix failed re-verification..."
            className="w-full px-3 py-2 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border-default">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onConfirm}
            className="bg-rose-600 hover:bg-rose-700 text-white"
          >
            Confirm Reopen
          </Button>
        </div>
      </div>
    </div>
  );
}
