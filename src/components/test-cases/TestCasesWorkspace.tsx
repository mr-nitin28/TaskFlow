"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import Button from "@/components/ui/Button";
import CustomSelect, { CustomSelectOption } from "@/components/ui/CustomSelect";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Project, TestCase, TestPriority, TestRun, TestRunOutcome, TestSeverity } from "@/types";
import {
  calculateTestCoverageMetrics,
  getLatestTestRun,
} from "@/lib/testBugHelpers";
import WorkspaceScopeBar from "@/components/shared/WorkspaceScopeBar";
import TestCaseMetricsStrip from "./TestCaseMetricsStrip";
import TestCaseRegister from "./TestCaseRegister";
import TestCaseDetailDrawer from "./TestCaseDetailDrawer";
import {
  LinkExistingBugModal,
  TestCaseFormModal,
  TestRunModal,
} from "./TestCaseModals";

export interface ReportBugFromTestPrefill {
  title: string;
  linkedTestId: string;
  linkedTestDisplayId: string;
  linkedTestRunId: string;
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  severity: "low" | "medium" | "high" | "critical";
  priority: "low" | "medium" | "high";
}

interface TestCasesWorkspaceProps {
  /** If provided, locks view to a single project (used inside /dashboard/projects) */
  lockedProject?: Project;
  onNavigateToBug?: (bugDisplayOrId: string) => void;
  onRequestReportBug?: (prefill: ReportBugFromTestPrefill) => void;
  showCreateTrigger?: boolean;
  externalCreateTriggerCount?: number;
}

/**
 * Full QA Execution Studio workspace supporting both Portfolio Mode ("All Projects")
 * and Locked Single-Project Mode across Guest and Registered accounts.
 */
export default function TestCasesWorkspace({
  lockedProject,
  onNavigateToBug,
  onRequestReportBug,
  showCreateTrigger = true,
  externalCreateTriggerCount = 0,
}: TestCasesWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    projects,
    testCases,
    testRuns,
    bugs,
    ensureWorkspaceProject,
    createTestCase,
    updateTestCase,
    deleteTestCase,
    createTestRun,
    linkBugToTestRun,
  } = useData();

  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── Scope & URL Sync (Standalone mode) ─────────────────
  const urlProjectId = !lockedProject ? searchParams.get("projectId") || "all" : lockedProject.id;
  const [scopeProjectId, setScopeProjectId] = useState<string>(urlProjectId);

  useEffect(() => {
    if (lockedProject) {
      setScopeProjectId(lockedProject.id);
    } else {
      setScopeProjectId(searchParams.get("projectId") || "all");
    }
  }, [lockedProject, searchParams]);

  const effectiveProjectId = lockedProject ? lockedProject.id : scopeProjectId;

  const projectLookup = useMemo(() => {
    const map: Record<string, Project> = {};
    for (const p of projects) {
      map[p.id] = p;
    }
    return map;
  }, [projects]);

  const handleSelectScopeProject = useCallback(
    (nextProjectId: string) => {
      if (lockedProject) return;
      setScopeProjectId(nextProjectId);
      const params = new URLSearchParams(searchParams.toString());
      if (nextProjectId === "all") {
        params.delete("projectId");
      } else {
        params.set("projectId", nextProjectId);
      }
      const q = params.toString();
      router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
    },
    [lockedProject, pathname, router, searchParams]
  );

  // ── Filters & Search ───────────────────────────────────
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [releaseFilter, setReleaseFilter] = useState("all");

  // ── Modals & Drawer State ──────────────────────────────
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  const [runningCaseId, setRunningCaseId] = useState<string | null>(null);
  const [detailCaseId, setDetailCaseId] = useState<string | null>(null);

  // Auto-open case drawer via ?caseId=...
  useEffect(() => {
    if (lockedProject) return;
    const caseParam = searchParams.get("caseId");
    if (caseParam && testCases.some((tc) => tc.id === caseParam || tc.displayId === caseParam)) {
      const found = testCases.find((tc) => tc.id === caseParam || tc.displayId === caseParam);
      if (found) setDetailCaseId(found.id);
    }
  }, [lockedProject, searchParams, testCases]);

  // Link bug modal state for a failed run
  const [linkingRunId, setLinkingRunId] = useState<string | null>(null);
  const [selectedBugToLink, setSelectedBugToLink] = useState("");
  const [isLinkingBug, setIsLinkingBug] = useState(false);

  // ── Form State for Create / Edit ───────────────────────
  const [formProjectId, setFormProjectId] = useState("");
  const [formModule, setFormModule] = useState("");
  const [formScenario, setFormScenario] = useState("");
  const [formPriority, setFormPriority] = useState<TestPriority>("medium");
  const [formSeverity, setFormSeverity] = useState<TestSeverity>("medium");
  const [formSteps, setFormSteps] = useState("");
  const [formTestData, setFormTestData] = useState("");
  const [formExpected, setFormExpected] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Form State for Recording a Run ─────────────────────
  const [runRelease, setRunRelease] = useState("v1.0");
  const [runOutcome, setRunOutcome] = useState<TestRunOutcome>("passed");
  const [runActualResult, setRunActualResult] = useState("");
  const [runNotes, setRunNotes] = useState("");
  const [runTester, setRunTester] = useState(
    user?.email?.split("@")[0] || "Tester"
  );
  const [isRecordingRun, setIsRecordingRun] = useState(false);
  const [lastRecordedRun, setLastRecordedRun] = useState<{
    run: TestRun;
    testCase: TestCase;
  } | null>(null);

  // ── Scoped Collections ─────────────────────────────────
  const scopedCases = useMemo(() => {
    if (effectiveProjectId === "all") return testCases;
    return testCases.filter((tc) => tc.projectId === effectiveProjectId);
  }, [testCases, effectiveProjectId]);

  const scopedRuns = useMemo(() => {
    if (effectiveProjectId === "all") return testRuns;
    return testRuns.filter((tr) => tr.projectId === effectiveProjectId);
  }, [testRuns, effectiveProjectId]);

  const scopedBugs = useMemo(() => {
    if (effectiveProjectId === "all") return bugs;
    return bugs.filter((b) => b.projectId === effectiveProjectId);
  }, [bugs, effectiveProjectId]);

  // Metrics
  const coverageMetrics = useMemo(
    () => calculateTestCoverageMetrics(scopedCases, scopedRuns, scopedBugs, releaseFilter),
    [scopedCases, scopedRuns, scopedBugs, releaseFilter]
  );

  const runningCase = useMemo(
    () => (runningCaseId ? testCases.find((tc) => tc.id === runningCaseId) || null : null),
    [runningCaseId, testCases]
  );

  const detailCase = useMemo(
    () => (detailCaseId ? testCases.find((tc) => tc.id === detailCaseId) || null : null),
    [detailCaseId, testCases]
  );

  const linkingRun = useMemo(() => {
    if (!linkingRunId) return null;
    return (
      testRuns.find((r) => r.id === linkingRunId) ||
      (lastRecordedRun?.run.id === linkingRunId ? lastRecordedRun.run : null)
    );
  }, [linkingRunId, testRuns, lastRecordedRun]);

  // Keyboard shortcuts: / focuses search, Escape closes topmost overlay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
        return;
      }

      if (e.key === "Escape") {
        if (linkingRunId) {
          setLinkingRunId(null);
        } else if (runningCaseId) {
          setRunningCaseId(null);
          setLastRecordedRun(null);
        } else if (isCreateModalOpen) {
          setIsCreateModalOpen(false);
        } else if (detailCaseId) {
          setDetailCaseId(null);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [linkingRunId, runningCaseId, isCreateModalOpen, detailCaseId]);

  const getRunDefectIds = useCallback(
    (run: TestRun | null): string[] => {
      if (!run) return [];
      const linkedFromBugs = bugs
        .filter((b) => b.linkedTestRunId === run.id)
        .map((b) => b.displayId);
      return Array.from(new Set([...(run.linkedBugIds || []), ...linkedFromBugs]));
    },
    [bugs]
  );

  const linkableBugs = useMemo(() => {
    if (!linkingRun) return [];
    const sameProjectBugs = bugs.filter((b) => b.projectId === linkingRun.projectId);
    const alreadyLinked = new Set(getRunDefectIds(linkingRun));
    return sameProjectBugs.filter((b) => !alreadyLinked.has(b.displayId));
  }, [linkingRun, bugs, getRunDefectIds]);

  const modules = useMemo(() => {
    const list = Array.from(new Set(scopedCases.map((tc) => tc.module).filter(Boolean)));
    return list.sort();
  }, [scopedCases]);

  const releases = useMemo(() => {
    const list = Array.from(new Set(scopedRuns.map((tr) => tr.releaseVersion).filter(Boolean)));
    if (!list.includes("v1.0")) list.unshift("v1.0");
    return list.sort();
  }, [scopedRuns]);

  const rows = useMemo(() => {
    return scopedCases.map((tc) => ({
      testCase: tc,
      latestRun: getLatestTestRun(tc.id, scopedRuns, releaseFilter),
    }));
  }, [scopedCases, scopedRuns, releaseFilter]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(({ testCase: tc, latestRun }) => {
      const matchSearch =
        !q ||
        tc.displayId.toLowerCase().includes(q) ||
        tc.testScenario.toLowerCase().includes(q) ||
        tc.module.toLowerCase().includes(q);
      if (!matchSearch) return false;

      if (moduleFilter !== "all" && tc.module !== moduleFilter) return false;
      if (priorityFilter !== "all" && tc.priority !== priorityFilter) return false;

      if (statusFilter === "archived") {
        if (tc.status !== "archived") return false;
      } else if (statusFilter !== "all") {
        if (tc.status === "archived") return false;
        const runStatus = latestRun ? latestRun.outcome : "untested";
        if (runStatus !== statusFilter) return false;
      }

      return true;
    });
  }, [rows, search, moduleFilter, priorityFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    moduleFilter !== "all" ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    releaseFilter !== "all";

  const clearAllFilters = () => {
    setSearch("");
    setModuleFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
    setReleaseFilter("all");
  };

  // ── Handlers ───────────────────────────────────────────
  const openCreateModal = useCallback(() => {
    setEditingCase(null);
    setFormProjectId(
      effectiveProjectId !== "all" ? effectiveProjectId : projects[0]?.id || ""
    );
    setFormModule("");
    setFormScenario("");
    setFormPriority("medium");
    setFormSeverity("medium");
    setFormSteps("");
    setFormTestData("");
    setFormExpected("");
    setIsCreateModalOpen(true);
  }, [effectiveProjectId, projects]);

  useEffect(() => {
    if (externalCreateTriggerCount > 0) {
      openCreateModal();
    }
  }, [externalCreateTriggerCount, openCreateModal]);

  const openEditModal = (tc: TestCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingCase(tc);
    setFormProjectId(tc.projectId);
    setFormModule(tc.module);
    setFormScenario(tc.testScenario);
    setFormPriority(tc.priority);
    setFormSeverity(tc.severity);
    setFormSteps(tc.testSteps);
    setFormTestData(tc.testData || "");
    setFormExpected(tc.expectedResult);
    setIsCreateModalOpen(true);
  };

  const handleSaveTestCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formScenario.trim()) {
      toast("Please enter a test scenario describing what is being verified.", "error");
      return;
    }
    if (!formSteps.trim()) {
      toast("Please provide the test steps so teammates can reproduce this test.", "error");
      return;
    }
    if (!formExpected.trim()) {
      toast("Please enter the expected outcome for this test case.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCase) {
        await updateTestCase(editingCase.id, {
          module: formModule.trim() || "General",
          testScenario: formScenario.trim(),
          priority: formPriority,
          severity: formSeverity,
          testSteps: formSteps.trim(),
          testData: formTestData.trim(),
          expectedResult: formExpected.trim(),
        });
        toast(`Updated test case ${editingCase.displayId}`, "success");
      } else {
        const preferred =
          lockedProject?.id || formProjectId || (effectiveProjectId !== "all" ? effectiveProjectId : undefined);
        const target = await ensureWorkspaceProject(preferred);
        const created = await createTestCase({
          projectId: target.projectId,
          teamId: target.teamId,
          module: formModule.trim() || "General",
          testScenario: formScenario.trim(),
          priority: formPriority,
          severity: formSeverity,
          testSteps: formSteps.trim(),
          testData: formTestData.trim(),
          expectedResult: formExpected.trim(),
          status: "active",
        });
        if (created) {
          toast(`Created test case ${created.displayId}`, "success");
        }
      }
      setIsCreateModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save test case";
      toast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleArchive = async (tc: TestCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nextStatus = tc.status === "active" ? "archived" : "active";
    try {
      await updateTestCase(tc.id, { status: nextStatus });
      toast(
        `Test case ${tc.displayId} ${nextStatus === "archived" ? "archived" : "restored"}`,
        "success"
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast(msg, "error");
    }
  };

  const handleDeleteCase = async (tc: TestCase) => {
    if (!window.confirm(`Delete test case ${tc.displayId}? This cannot be undone.`)) return;
    try {
      await deleteTestCase(tc.id);
      setDetailCaseId(null);
      toast(`Deleted test case ${tc.displayId}`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete test case";
      toast(msg, "error");
    }
  };

  const openRunModal = (tc: TestCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRunningCaseId(tc.id);
    setRunRelease(releaseFilter !== "all" ? releaseFilter : "v1.0");
    setRunOutcome("passed");
    setRunActualResult(tc.expectedResult);
    setRunNotes("");
    setRunTester((prev) => {
      const hydrated = user?.email?.split("@")[0];
      return (!prev || prev === "Tester") && hydrated ? hydrated : prev || "Tester";
    });
    setLastRecordedRun(null);
  };

  const handleSelectRunOutcome = (oc: TestRunOutcome) => {
    setRunOutcome(oc);
    if (!runningCase) return;
    if (oc === "passed" && !runActualResult.trim()) {
      setRunActualResult(runningCase.expectedResult);
    } else if (
      (oc === "failed" || oc === "blocked") &&
      runActualResult.trim() === runningCase.expectedResult.trim()
    ) {
      setRunActualResult("");
    }
  };

  const handleRecordRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!runningCase) return;
    if (!runActualResult.trim()) {
      toast("Please record what actually occurred during execution.", "error");
      return;
    }

    setIsRecordingRun(true);
    try {
      const createdRun = await createTestRun({
        testCaseId: runningCase.id,
        projectId: runningCase.projectId,
        releaseVersion: runRelease.trim() || "v1.0",
        snapshotSteps: runningCase.testSteps,
        snapshotTestData: runningCase.testData,
        snapshotExpectedResult: runningCase.expectedResult,
        actualResult: runActualResult.trim() || (runOutcome === "passed" ? "As expected" : "Failed"),
        outcome: runOutcome,
        notes: runNotes.trim() || undefined,
        testerName: runTester.trim() || "Tester",
        executedAt: new Date(),
      });

      if (createdRun) {
        toast(`Recorded run for ${runningCase.displayId}: ${runOutcome.toUpperCase()}`, "success");
        if (runOutcome === "failed") {
          setLastRecordedRun({ run: createdRun, testCase: runningCase });
        } else {
          setRunningCaseId(null);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record test run";
      toast(msg, "error");
    } finally {
      setIsRecordingRun(false);
    }
  };

  const handleNavigateBug = (bugDisplayOrId: string, projectId?: string) => {
    if (onNavigateToBug) {
      onNavigateToBug(bugDisplayOrId);
      return;
    }
    const params = new URLSearchParams();
    params.set("bugId", bugDisplayOrId);
    if (projectId && projectId !== "all") {
      params.set("projectId", projectId);
    }
    router.push(`/dashboard/bugs?${params.toString()}`);
  };

  const handleReportBugFromRun = () => {
    if (!lastRecordedRun) return;
    const { run, testCase: tc } = lastRecordedRun;

    if (onRequestReportBug) {
      onRequestReportBug({
        title: `Failure in ${tc.displayId}: ${tc.testScenario}`,
        linkedTestId: tc.id,
        linkedTestDisplayId: tc.displayId,
        linkedTestRunId: run.id,
        stepsToReproduce: tc.testSteps,
        expectedResult: tc.expectedResult,
        actualResult: run.actualResult,
        severity: tc.severity,
        priority: tc.priority,
      });
      setRunningCaseId(null);
      setLastRecordedRun(null);
      return;
    }

    const params = new URLSearchParams();
    params.set("newFromRun", run.id);
    params.set("testCaseId", tc.id);
    params.set("projectId", tc.projectId);
    setRunningCaseId(null);
    setLastRecordedRun(null);
    router.push(`/dashboard/bugs?${params.toString()}`);
  };

  const handleConfirmLinkBug = async () => {
    if (!linkingRun || !selectedBugToLink || isLinkingBug) return;
    const targetBug = bugs.find((b) => b.id === selectedBugToLink);
    if (!targetBug) return;

    setIsLinkingBug(true);
    try {
      await linkBugToTestRun(linkingRun.id, targetBug.id);
      toast(`Linked ${targetBug.displayId} to run`, "success");
      setLinkingRunId(null);
      setRunningCaseId(null);
      setLastRecordedRun(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to link bug";
      toast(msg, "error");
    } finally {
      setIsLinkingBug(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Cross-Project Workspace Scope Bar (Standalone only) */}
      {!lockedProject && (
        <WorkspaceScopeBar
          selectedProjectId={scopeProjectId}
          onSelectProject={handleSelectScopeProject}
          itemLabel={scopedCases.length === 1 ? "test case" : "test cases"}
          scopedCount={scopedCases.length}
          totalCount={testCases.length}
        />
      )}

      {/* Telemetry Strip */}
      <TestCaseMetricsStrip
        metrics={coverageMetrics}
        activeStatusFilter={statusFilter}
        onSelectStatusFilter={setStatusFilter}
        onNavigateBugsQueue={
          !lockedProject
            ? () => {
                const params = new URLSearchParams();
                if (effectiveProjectId !== "all") params.set("projectId", effectiveProjectId);
                const q = params.toString();
                router.push(q ? `/dashboard/bugs?${q}` : "/dashboard/bugs");
              }
            : onNavigateToBug
            ? () => onNavigateToBug("")
            : undefined
        }
      />

      {/* Faceted Search & Filter Toolbar */}
      <div className="bg-white border border-border-default rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-56">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, scenario, or module (press /)..."
              aria-label="Search test cases"
              className="w-full pl-10 pr-4 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] font-semibold focus:outline-none focus:border-[#5D1C6A] focus:bg-white transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CustomSelect
              ariaLabel="Filter by module"
              value={moduleFilter}
              onChange={setModuleFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Modules" },
                ...modules.map((m): CustomSelectOption => ({ value: m, label: m })),
              ]}
            />

            <CustomSelect
              ariaLabel="Filter by priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Priorities" },
                {
                  value: "high",
                  label: "High",
                  icon: <span className="w-2 h-2 rounded-full bg-[#E11D48]" />,
                },
                {
                  value: "medium",
                  label: "Medium",
                  icon: <span className="w-2 h-2 rounded-full bg-[#CA5995]" />,
                },
                {
                  value: "low",
                  label: "Low",
                  icon: <span className="w-2 h-2 rounded-full bg-[#5D1C6A]" />,
                },
              ]}
            />

            <CustomSelect
              ariaLabel="Filter by execution status"
              value={statusFilter}
              onChange={setStatusFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Statuses" },
                {
                  value: "untested",
                  label: "Untested",
                  icon: <span className="w-2 h-2 rounded-full bg-slate-400" />,
                },
                {
                  value: "passed",
                  label: "Passed",
                  icon: <span className="w-2 h-2 rounded-full bg-emerald-500" />,
                },
                {
                  value: "failed",
                  label: "Failed",
                  icon: <span className="w-2 h-2 rounded-full bg-rose-500" />,
                },
                {
                  value: "blocked",
                  label: "Blocked",
                  icon: <span className="w-2 h-2 rounded-full bg-amber-500" />,
                },
                {
                  value: "archived",
                  label: "Archived",
                  icon: <span className="w-2 h-2 rounded-full bg-slate-500" />,
                },
              ]}
            />

            <CustomSelect
              ariaLabel="Filter by release version"
              value={releaseFilter}
              onChange={setReleaseFilter}
              variant="cream"
              options={[
                { value: "all", label: "All Releases" },
                ...releases.map((rel): CustomSelectOption => ({ value: rel, label: rel })),
              ]}
            />

            {showCreateTrigger && (
              <Button
                onClick={openCreateModal}
                className="bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md shrink-0"
              >
                <Plus size={16} /> New Test Case
              </Button>
            )}
          </div>
        </div>

        {/* Scrollable Quick Module Pills */}
        {modules.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-1 border-t border-border-default/60">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-text-muted shrink-0 mr-1">
              Modules:
            </span>
            <button
              type="button"
              onClick={() => setModuleFilter("all")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                moduleFilter === "all"
                  ? "bg-[#5D1C6A] text-white"
                  : "bg-surface-sunken text-text-secondary hover:text-[#2D0A35]"
              }`}
            >
              All ({scopedCases.length})
            </button>
            {modules.map((m) => {
              const count = scopedCases.filter((tc) => tc.module === m).length;
              const active = moduleFilter === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModuleFilter(active ? "all" : m)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                    active
                      ? "bg-[#5D1C6A] text-white"
                      : "bg-surface-sunken text-text-secondary hover:text-[#2D0A35]"
                  }`}
                >
                  {m} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Register Table (md+) & Mobile Cards (< md) */}
      <TestCaseRegister
        rows={filteredRows}
        totalCasesInScope={scopedCases.length}
        hasActiveFilters={hasActiveFilters}
        showProjectColumn={!lockedProject && effectiveProjectId === "all"}
        projectLookup={projectLookup}
        getRunDefectIds={getRunDefectIds}
        onClearFilters={clearAllFilters}
        onSelectCase={(tc) => setDetailCaseId(tc.id)}
        onRecordRun={openRunModal}
        onEditCase={openEditModal}
        onToggleArchive={handleToggleArchive}
        onNavigateToBug={handleNavigateBug}
      />

      {/* Modals & Drawer */}
      <TestCaseFormModal
        isOpen={isCreateModalOpen}
        editingCase={editingCase}
        projects={projects}
        showProjectSelector={!lockedProject}
        selectedProjectId={formProjectId}
        onChangeProjectId={setFormProjectId}
        formModule={formModule}
        onChangeModule={setFormModule}
        formPriority={formPriority}
        onChangePriority={setFormPriority}
        formSeverity={formSeverity}
        onChangeSeverity={setFormSeverity}
        formScenario={formScenario}
        onChangeScenario={setFormScenario}
        formSteps={formSteps}
        onChangeSteps={setFormSteps}
        formTestData={formTestData}
        onChangeTestData={setFormTestData}
        formExpected={formExpected}
        onChangeExpected={setFormExpected}
        isSubmitting={isSubmitting}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleSaveTestCase}
      />

      <TestRunModal
        runningCase={runningCase}
        lastRecordedRun={lastRecordedRun}
        runRelease={runRelease}
        onChangeRelease={setRunRelease}
        runTester={runTester}
        onChangeTester={setRunTester}
        runOutcome={runOutcome}
        onSelectOutcome={handleSelectRunOutcome}
        runActualResult={runActualResult}
        onChangeActualResult={setRunActualResult}
        runNotes={runNotes}
        onChangeNotes={setRunNotes}
        isRecordingRun={isRecordingRun}
        onClose={() => {
          setRunningCaseId(null);
          setLastRecordedRun(null);
        }}
        onSubmitRun={handleRecordRun}
        onReportBugFromRun={handleReportBugFromRun}
        onOpenLinkBug={() => {
          if (!lastRecordedRun) return;
          setLinkingRunId(lastRecordedRun.run.id);
          setSelectedBugToLink("");
        }}
      />

      <LinkExistingBugModal
        isOpen={Boolean(linkingRun)}
        linkableBugs={linkableBugs}
        totalProjectBugs={
          linkingRun ? bugs.filter((b) => b.projectId === linkingRun.projectId).length : 0
        }
        selectedBugId={selectedBugToLink}
        onSelectBugId={setSelectedBugToLink}
        isLinking={isLinkingBug}
        onClose={() => setLinkingRunId(null)}
        onConfirm={handleConfirmLinkBug}
      />

      <TestCaseDetailDrawer
        testCase={detailCase}
        project={detailCase ? projectLookup[detailCase.projectId] : null}
        runs={testRuns}
        getRunDefectIds={getRunDefectIds}
        onClose={() => setDetailCaseId(null)}
        onEdit={(tc) => {
          setDetailCaseId(null);
          openEditModal(tc);
        }}
        onRecordRun={(tc) => {
          setDetailCaseId(null);
          openRunModal(tc);
        }}
        onToggleArchive={handleToggleArchive}
        onDelete={handleDeleteCase}
        onNavigateToBug={handleNavigateBug}
      />
    </div>
  );
}
