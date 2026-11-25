"use client";

import React from "react";
import { Bug, ChevronDown, Link as LinkIcon, Play, X, XCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import CustomSelect, { CustomSelectOption } from "@/components/ui/CustomSelect";
import {
  BugReport,
  Project,
  TestCase,
  TestPriority,
  TestRun,
  TestRunOutcome,
  TestSeverity,
} from "@/types";
import {
  TEST_PRIORITY_CONFIG,
  TEST_RUN_OUTCOME_CONFIG,
  TEST_SEVERITY_CONFIG,
} from "@/lib/testBugHelpers";

interface TestCaseFormModalProps {
  isOpen: boolean;
  editingCase: TestCase | null;
  projects: Project[];
  showProjectSelector: boolean;
  selectedProjectId: string;
  onChangeProjectId: (id: string) => void;
  formModule: string;
  onChangeModule: (val: string) => void;
  formPriority: TestPriority;
  onChangePriority: (val: TestPriority) => void;
  formSeverity: TestSeverity;
  onChangeSeverity: (val: TestSeverity) => void;
  formScenario: string;
  onChangeScenario: (val: string) => void;
  formSteps: string;
  onChangeSteps: (val: string) => void;
  formTestData: string;
  onChangeTestData: (val: string) => void;
  formExpected: string;
  onChangeExpected: (val: string) => void;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

/**
 * Create / Edit modal for TestCase items with optional portfolio Project selector.
 */
export function TestCaseFormModal({
  isOpen,
  editingCase,
  projects,
  showProjectSelector,
  selectedProjectId,
  onChangeProjectId,
  formModule,
  onChangeModule,
  formPriority,
  onChangePriority,
  formSeverity,
  onChangeSeverity,
  formScenario,
  onChangeScenario,
  formSteps,
  onChangeSteps,
  formTestData,
  onChangeTestData,
  formExpected,
  onChangeExpected,
  isSubmitting,
  onClose,
  onSubmit,
}: TestCaseFormModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tc-form-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-3xl border border-border-default shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <h3 id="tc-form-modal-title" className="font-extrabold text-[#2D0A35] text-lg">
            {editingCase ? `Edit ${editingCase.displayId}` : "Create Test Case"}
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
            {showProjectSelector && !editingCase && (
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
                          style={{ backgroundColor: p.color || "#5D1C6A" }}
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Module *
                </label>
                <input
                  type="text"
                  required
                  value={formModule}
                  onChange={(e) => onChangeModule(e.target.value)}
                  placeholder="e.g. Auth, Billing"
                  className="w-full px-3.5 py-2 border border-border-default rounded-xl text-xs font-semibold focus:outline-none focus:border-[#5D1C6A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Priority (Urgency)
                </label>
                <CustomSelect<TestPriority>
                  ariaLabel="Priority"
                  fullWidth
                  variant="surface"
                  value={formPriority}
                  onChange={onChangePriority}
                  options={(["low", "medium", "high"] as TestPriority[]).map((p) => ({
                    value: p,
                    label: TEST_PRIORITY_CONFIG[p].label,
                    icon: (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: TEST_PRIORITY_CONFIG[p].color }}
                      />
                    ),
                  }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Severity (Impact)
                </label>
                <CustomSelect<TestSeverity>
                  ariaLabel="Severity"
                  fullWidth
                  variant="surface"
                  value={formSeverity}
                  onChange={onChangeSeverity}
                  options={(["low", "medium", "high", "critical"] as TestSeverity[]).map((s) => ({
                    value: s,
                    label: TEST_SEVERITY_CONFIG[s].label,
                    icon: (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: TEST_SEVERITY_CONFIG[s].color }}
                      />
                    ),
                  }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Test Scenario *
              </label>
              <input
                type="text"
                required
                value={formScenario}
                onChange={(e) => onChangeScenario(e.target.value)}
                placeholder="e.g. Accept team invitation on release candidate"
                className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Test Steps (Ordered) *
              </label>
              <textarea
                required
                rows={4}
                value={formSteps}
                onChange={(e) => onChangeSteps(e.target.value)}
                placeholder={"1. Open team invitation email link\n2. Sign in as invited member\n3. Confirm project displays on dashboard"}
                className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Test Data (Optional)
              </label>
              <textarea
                rows={2}
                value={formTestData}
                onChange={(e) => onChangeTestData(e.target.value)}
                placeholder="email: tester@example.com, role: member"
                className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-mono focus:outline-none focus:border-[#5D1C6A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Expected Result *
              </label>
              <textarea
                required
                rows={2}
                value={formExpected}
                onChange={(e) => onChangeExpected(e.target.value)}
                placeholder="User sees project workspace immediately with expected role permissions"
                className="w-full px-3.5 py-2.5 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
              />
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
              className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
            >
              {editingCase ? "Save Changes" : "Create Test Case"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TestRunModalProps {
  runningCase: TestCase | null;
  lastRecordedRun: { run: TestRun; testCase: TestCase } | null;
  runRelease: string;
  onChangeRelease: (val: string) => void;
  runTester: string;
  onChangeTester: (val: string) => void;
  runOutcome: TestRunOutcome;
  onSelectOutcome: (oc: TestRunOutcome) => void;
  runActualResult: string;
  onChangeActualResult: (val: string) => void;
  runNotes: string;
  onChangeNotes: (val: string) => void;
  isRecordingRun: boolean;
  onClose: () => void;
  onSubmitRun: (e: React.FormEvent) => void;
  onReportBugFromRun: () => void;
  onOpenLinkBug: () => void;
}

/**
 * Interactive execution modal capturing immutable step snapshots and offering immediate
 * escalation to Bug Reports when a run fails.
 */
export function TestRunModal({
  runningCase,
  lastRecordedRun,
  runRelease,
  onChangeRelease,
  runTester,
  onChangeTester,
  runOutcome,
  onSelectOutcome,
  runActualResult,
  onChangeActualResult,
  runNotes,
  onChangeNotes,
  isRecordingRun,
  onClose,
  onSubmitRun,
  onReportBugFromRun,
  onOpenLinkBug,
}: TestRunModalProps) {
  const [showStepsRef, setShowStepsRef] = React.useState(false);

  if (!runningCase) return null;

  return (
    <div
      className="fixed inset-0 z-160 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tc-run-modal-title"
    >
      <div
        className="w-full max-w-lg bg-white rounded-3xl border border-border-default shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-start justify-between gap-2 px-5 sm:px-6 py-4 border-b border-border-default bg-white">
          <div className="min-w-0">
            <span className="text-[11px] font-black text-[#CA5995] uppercase tracking-wider flex items-center gap-1">
              <Play size={11} /> Record Verification Run
            </span>
            <h3 id="tc-run-modal-title" className="font-extrabold text-[#2D0A35] text-base leading-snug mt-0.5">
              {runningCase.displayId}: {runningCase.testScenario}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close execution modal"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {lastRecordedRun ? (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                  <XCircle size={18} />
                  <span>Run recorded as FAILED</span>
                </div>
                <p className="text-xs text-rose-700 leading-relaxed">
                  File a formal Bug Report prefilled with these reproduction steps and actual failure result, or link an existing defect.
                </p>
              </div>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row gap-2 px-5 sm:px-6 py-3.5 border-t border-border-default bg-surface-raised">
              <Button
                variant="primary"
                size="md"
                type="button"
                onClick={onReportBugFromRun}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
              >
                <Bug size={14} /> Report Bug
              </Button>
              <Button
                variant="inverted"
                size="md"
                type="button"
                onClick={onOpenLinkBug}
                className="flex-1"
              >
                <LinkIcon size={14} /> Link Existing Bug
              </Button>
              <Button
                variant="ghost"
                size="md"
                type="button"
                onClick={onClose}
                className="border border-border-default bg-white hover:bg-surface-sunken text-[#2D0A35]"
              >
                Done
              </Button>
            </div>
          </>
        ) : (
          <form onSubmit={onSubmitRun} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
              {/* Reference Steps Accordion */}
              <div className="rounded-2xl border border-border-default bg-surface-sunken/70 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowStepsRef((prev) => !prev)}
                  className="w-full px-3.5 py-2 flex items-center justify-between text-[11px] font-bold text-[#5D1C6A] cursor-pointer"
                >
                  <span>Reference Steps & Expected Outcome</span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform ${showStepsRef ? "rotate-180" : ""}`}
                  />
                </button>
                {showStepsRef && (
                  <div className="px-3.5 pb-3 pt-1 text-[11px] space-y-2 border-t border-border-default/60">
                    <div className="whitespace-pre-wrap text-slate-700">{runningCase.testSteps}</div>
                    <div className="text-emerald-800 font-semibold">
                      <strong>Expected:</strong> {runningCase.expectedResult}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Release / Build *
                  </label>
                  <input
                    type="text"
                    required
                    value={runRelease}
                    onChange={(e) => onChangeRelease(e.target.value)}
                    placeholder="e.g. v1.0, RC-1"
                    className="w-full px-3 py-2 border border-border-default rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Tester Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={runTester}
                    onChange={(e) => onChangeTester(e.target.value)}
                    className="w-full px-3 py-2 border border-border-default rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Execution Outcome *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["passed", "failed", "blocked"] as TestRunOutcome[]).map((oc) => {
                    const cfg = TEST_RUN_OUTCOME_CONFIG[oc];
                    const active = runOutcome === oc;
                    return (
                      <button
                        key={oc}
                        type="button"
                        onClick={() => onSelectOutcome(oc)}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          active ? "shadow-xs" : "opacity-75 hover:opacity-100"
                        }`}
                        style={{
                          backgroundColor: cfg.bg,
                          color: cfg.color,
                          borderColor: cfg.border,
                          ...(active ? { boxShadow: `0 0 0 2px ${cfg.color}` } : {}),
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: cfg.dotColor }}
                        />
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Actual Result *
                </label>
                <textarea
                  required
                  rows={3}
                  value={runActualResult}
                  onChange={(e) => onChangeActualResult(e.target.value)}
                  placeholder="Observed behavior during test execution..."
                  className="w-full px-3 py-2 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={runNotes}
                  onChange={(e) => onChangeNotes(e.target.value)}
                  placeholder="Environment, viewport, browser..."
                  className="w-full px-3 py-2 border border-border-default rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
                />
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
                loading={isRecordingRun}
                className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
              >
                Save Run Record
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface LinkExistingBugModalProps {
  isOpen: boolean;
  linkableBugs: BugReport[];
  totalProjectBugs: number;
  selectedBugId: string;
  onSelectBugId: (id: string) => void;
  isLinking: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function LinkExistingBugModal({
  isOpen,
  linkableBugs,
  totalProjectBugs,
  selectedBugId,
  onSelectBugId,
  isLinking,
  onClose,
  onConfirm,
}: LinkExistingBugModalProps) {
  if (!isOpen) return null;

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
          <h3 className="font-extrabold text-[#2D0A35] text-base">Link Existing Project Bug</h3>
          <button
            type="button"
            aria-label="Close link bug modal"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-600 uppercase">
            Select Bug to Link
          </label>
          {linkableBugs.length === 0 ? (
            <div className="text-xs text-slate-500 italic py-2">
              {totalProjectBugs === 0
                ? "No bugs reported in this project yet. Use \u201CReport Bug\u201D instead."
                : "All reported bugs in this project are already linked to this test run."}
            </div>
          ) : (
            <CustomSelect
              ariaLabel="Select Bug to Link"
              fullWidth
              variant="surface"
              placeholder="Choose a bug..."
              value={selectedBugId}
              onChange={onSelectBugId}
              options={[
                { value: "", label: "Choose a bug..." },
                ...linkableBugs.map((b): CustomSelectOption => ({
                  value: b.id,
                  label: `${b.displayId}: ${b.title}`,
                  description: `Status: ${b.resolutionStatus}`,
                })),
              ]}
            />
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border-default">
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
            type="button"
            loading={isLinking}
            disabled={!selectedBugId || linkableBugs.length === 0}
            onClick={onConfirm}
            className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
          >
            Link Defect
          </Button>
        </div>
      </div>
    </div>
  );
}
