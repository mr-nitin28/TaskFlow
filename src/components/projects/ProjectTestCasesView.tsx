"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  TestCase,
  TestRun,
  Project,
  TestPriority,
  TestSeverity,
  TestRunOutcome,
} from "@/types";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import {
  Plus,
  Search,
  Play,
  History,
  Edit2,
  Archive,
  Bug,
  Link as LinkIcon,
  XCircle,
  HelpCircle,
  User,
  X,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  TEST_PRIORITY_CONFIG,
  TEST_SEVERITY_CONFIG,
  TEST_RUN_OUTCOME_CONFIG,
  getLatestTestRun,
} from "@/lib/testBugHelpers";

interface ProjectTestCasesViewProps {
  project: Project;
  onNavigateToBug?: (bugId: string) => void;
  onRequestReportBug?: (prefill: {
    title: string;
    linkedTestId: string;
    linkedTestDisplayId: string;
    linkedTestRunId: string;
    stepsToReproduce: string;
    expectedResult: string;
    actualResult: string;
    severity: "low" | "medium" | "high" | "critical";
    priority: "low" | "medium" | "high";
  }) => void;
}

export default function ProjectTestCasesView({
  project,
  onNavigateToBug,
  onRequestReportBug,
}: ProjectTestCasesViewProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    testCases,
    testRuns,
    bugs,
    createTestCase,
    updateTestCase,
    createTestRun,
    linkBugToTestRun,
  } = useData();

  // ── Filters & Search ────────────────────────────────────
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [releaseFilter, setReleaseFilter] = useState("all");

  // ── Modals State (ID-backed so edits stay live) ─────────
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  const [runningCaseId, setRunningCaseId] = useState<string | null>(null);
  const [detailCaseId, setDetailCaseId] = useState<string | null>(null);

  // Link bug modal state for a failed run
  const [linkingRunId, setLinkingRunId] = useState<string | null>(null);
  const [selectedBugToLink, setSelectedBugToLink] = useState("");
  const [isLinkingBug, setIsLinkingBug] = useState(false);

  // ── Form State for Create / Edit ────────────────────────
  const [formModule, setFormModule] = useState("");
  const [formScenario, setFormScenario] = useState("");
  const [formPriority, setFormPriority] = useState<TestPriority>("medium");
  const [formSeverity, setFormSeverity] = useState<TestSeverity>("medium");
  const [formSteps, setFormSteps] = useState("");
  const [formTestData, setFormTestData] = useState("");
  const [formExpected, setFormExpected] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Form State for Recording a Run ──────────────────────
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

  // ── Data Scope: Project Test Cases & Runs ───────────────
  const projectCases = useMemo(() => {
    return testCases.filter((tc) => tc.projectId === project.id);
  }, [testCases, project.id]);

  const projectRuns = useMemo(() => {
    return testRuns.filter((tr) => tr.projectId === project.id);
  }, [testRuns, project.id]);

  const projectBugs = useMemo(() => {
    return bugs.filter((b) => b.projectId === project.id);
  }, [bugs, project.id]);

  // Derived active records from latest SWR state
  const runningCase = useMemo(
    () => (runningCaseId ? projectCases.find((tc) => tc.id === runningCaseId) || null : null),
    [runningCaseId, projectCases]
  );

  const detailCase = useMemo(
    () => (detailCaseId ? projectCases.find((tc) => tc.id === detailCaseId) || null : null),
    [detailCaseId, projectCases]
  );

  const linkingRun = useMemo(() => {
    if (!linkingRunId) return null;
    return (
      projectRuns.find((r) => r.id === linkingRunId) ||
      (lastRecordedRun?.run.id === linkingRunId ? lastRecordedRun.run : null)
    );
  }, [linkingRunId, projectRuns, lastRecordedRun]);

  // Close topmost modal/drawer on Escape key
  useEffect(() => {
    const hasOpenOverlay = Boolean(
      linkingRunId || runningCaseId || isCreateModalOpen || detailCaseId
    );
    if (!hasOpenOverlay) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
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
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [linkingRunId, runningCaseId, isCreateModalOpen, detailCaseId]);

  const getRunDefectIds = useCallback(
    (run: TestRun | null): string[] => {
      if (!run) return [];
      const linkedFromBugs = projectBugs
        .filter((b) => b.linkedTestRunId === run.id)
        .map((b) => b.displayId);
      return Array.from(new Set([...(run.linkedBugIds || []), ...linkedFromBugs]));
    },
    [projectBugs]
  );

  const linkableBugs = useMemo(() => {
    if (!linkingRun) return projectBugs;
    const alreadyLinked = new Set(getRunDefectIds(linkingRun));
    return projectBugs.filter((b) => !alreadyLinked.has(b.displayId));
  }, [linkingRun, projectBugs, getRunDefectIds]);

  // Distinct modules for filter
  const modules = useMemo(() => {
    const list = Array.from(new Set(projectCases.map((tc) => tc.module).filter(Boolean)));
    return list.sort();
  }, [projectCases]);

  // Distinct releases for filter
  const releases = useMemo(() => {
    const list = Array.from(
      new Set(projectRuns.map((tr) => tr.releaseVersion).filter(Boolean))
    );
    if (!list.includes("v1.0")) list.unshift("v1.0");
    return list.sort();
  }, [projectRuns]);

  // Combined Rows with Latest Run
  const rows = useMemo(() => {
    return projectCases.map((tc) => {
      const latestRun = getLatestTestRun(tc.id, projectRuns, releaseFilter);
      return {
        testCase: tc,
        latestRun,
      };
    });
  }, [projectCases, projectRuns, releaseFilter]);

  // Filtered Rows
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(({ testCase: tc, latestRun }) => {
      // Search
      const matchSearch =
        !q ||
        tc.displayId.toLowerCase().includes(q) ||
        tc.testScenario.toLowerCase().includes(q) ||
        tc.module.toLowerCase().includes(q);
      if (!matchSearch) return false;

      // Module
      if (moduleFilter !== "all" && tc.module !== moduleFilter) return false;

      // Status
      if (statusFilter === "archived") {
        if (tc.status !== "archived") return false;
      } else if (statusFilter !== "all") {
        if (tc.status === "archived") return false;
        const runStatus = latestRun ? latestRun.outcome : "untested";
        if (runStatus !== statusFilter) return false;
      }

      return true;
    });
  }, [rows, search, moduleFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    moduleFilter !== "all" ||
    statusFilter !== "all" ||
    releaseFilter !== "all";

  const clearAllFilters = () => {
    setSearch("");
    setModuleFilter("all");
    setStatusFilter("all");
    setReleaseFilter("all");
  };

  // ── Handlers ───────────────────────────────────────────
  const openCreateModal = () => {
    setEditingCase(null);
    setFormModule("");
    setFormScenario("");
    setFormPriority("medium");
    setFormSeverity("medium");
    setFormSteps("");
    setFormTestData("");
    setFormExpected("");
    setIsCreateModalOpen(true);
  };

  const openEditModal = (tc: TestCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingCase(tc);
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
        const created = await createTestCase({
          projectId: project.id,
          teamId: project.teamId,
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

  const openRunModal = (tc: TestCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRunningCaseId(tc.id);
    setRunRelease(releaseFilter !== "all" ? releaseFilter : "v1.0");
    setRunOutcome("passed");
    setRunActualResult(tc.expectedResult); // Default to expected for quick pass
    setRunNotes("");
    setRunTester((prev) => {
      const hydrated = user?.email?.split("@")[0];
      return (!prev || prev === "Tester") && hydrated ? hydrated : prev || "Tester";
    });
    setLastRecordedRun(null);
  };

  const handleRecordRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!runningCase) return;

    if (!runActualResult.trim()) {
      toast("Please record what actually occurred during test execution.", "error");
      return;
    }

    setIsRecordingRun(true);
    try {
      const createdRun = await createTestRun({
        testCaseId: runningCase.id,
        projectId: project.id,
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
        toast(`Recorded execution for ${runningCase.displayId}: ${runOutcome.toUpperCase()}`, "success");
        if (runOutcome === "failed") {
          setLastRecordedRun({ run: createdRun, testCase: runningCase });
        } else {
          setRunningCaseId(null);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record run";
      toast(msg, "error");
    } finally {
      setIsRecordingRun(false);
    }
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
    } else {
      toast("Bug reporting view is unavailable in this context.", "error");
    }
  };

  const openLinkBugModal = () => {
    if (!lastRecordedRun) return;
    setLinkingRunId(lastRecordedRun.run.id);
    setSelectedBugToLink("");
  };

  const handleConfirmLinkBug = async () => {
    if (!linkingRun || !selectedBugToLink || isLinkingBug) return;
    const targetBug = projectBugs.find((b) => b.id === selectedBugToLink);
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
    <div className="space-y-6">
      {/* ── Toolbar & Filters Row ────────────────────────── */}
      <div className="bg-white border border-border-default rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-55">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, scenario, or module..."
              className="w-full pl-10 pr-4 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] font-semibold focus:outline-none focus:border-[#5D1C6A] focus:bg-white transition-colors"
            />
          </div>

          {/* Module Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Module:
            </span>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
            >
              <option value="all">All Modules</option>
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Status:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="untested">Untested</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
              <option value="blocked">Blocked</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {/* Release Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Release:
            </span>
            <select
              value={releaseFilter}
              onChange={(e) => setReleaseFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
            >
              <option value="all">All Releases</option>
              {releases.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
          </div>

          {/* New Test Case Action */}
          <Button
            onClick={openCreateModal}
            className="bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md shrink-0"
          >
            <Plus size={16} /> New Test Case
          </Button>
        </div>
      </div>

      {/* ── Test Register Table (Strict Schema Order) ─────── */}
      {/* 
        Exact desktop columns in order:
        Test Case ID | Module | Test Scenario | Priority | Severity | Test Steps | Test Data | Expected Result | Actual Result | Execution Date | Status | Defect ID | Tester
      */}
      <div className="bg-white border border-border-default rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-sunken text-[#5D1C6A] border-b border-border-default uppercase tracking-wider font-extrabold text-[11px]">
                <th className="py-3.5 px-4 sticky left-0 bg-surface-sunken z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6]">
                  Test Case ID
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">Module</th>
                <th className="py-3.5 px-4 min-w-50">Test Scenario</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Priority</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Severity</th>
                <th className="py-3.5 px-4 min-w-45">Test Steps</th>
                <th className="py-3.5 px-4 min-w-35">Test Data</th>
                <th className="py-3.5 px-4 min-w-45">Expected Result</th>
                <th className="py-3.5 px-4 min-w-45">Actual Result</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Execution Date</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Defect ID</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Tester</th>
                <th className="py-3.5 px-3 text-right whitespace-nowrap pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/70 font-medium text-[#2D0A35]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-12 text-center text-slate-400">
                    <div className="max-w-sm mx-auto space-y-2">
                      <HelpCircle size={32} className="mx-auto text-slate-300" />
                      <div className="font-bold text-slate-700 text-sm">
                        No test cases found
                      </div>
                      <p className="text-xs text-slate-500">
                        {projectCases.length === 0
                          ? "This project doesn't have any test cases yet. Click 'New Test Case' to create your first verification scenario."
                          : "No test cases match your search or filter criteria."}
                      </p>
                      {hasActiveFilters && projectCases.length > 0 && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="mt-2 inline-flex items-center px-3 py-1.5 rounded-xl bg-purple-50 text-[#5D1C6A] border border-purple-200 text-xs font-bold hover:bg-purple-100 transition-colors cursor-pointer"
                        >
                          Clear all filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map(({ testCase: tc, latestRun }) => {
                  const prio = TEST_PRIORITY_CONFIG[tc.priority] || TEST_PRIORITY_CONFIG.medium;
                  const sev = TEST_SEVERITY_CONFIG[tc.severity] || TEST_SEVERITY_CONFIG.medium;
                  const outcomeKey = latestRun ? latestRun.outcome : "untested";
                  const outcomeCfg = TEST_RUN_OUTCOME_CONFIG[outcomeKey] || TEST_RUN_OUTCOME_CONFIG.untested;
                  const defectIds = getRunDefectIds(latestRun);

                  return (
                    <tr
                      key={tc.id}
                      onClick={() => setDetailCaseId(tc.id)}
                      className={`hover:bg-surface-sunken/50 transition-colors cursor-pointer group ${
                        tc.status === "archived" ? "opacity-60 bg-slate-50" : ""
                      }`}
                    >
                      {/* 1. Test Case ID (Sticky on horizontal scroll) */}
                      <td
                        className={`py-3 px-4 font-black font-mono text-[#5D1C6A] sticky left-0 group-hover:bg-surface-sunken/90 z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6] ${
                          tc.status === "archived" ? "bg-slate-50" : "bg-white"
                        }`}
                      >
                        {tc.displayId}
                      </td>

                      {/* 2. Module */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-plum-600 font-bold text-[11px] border border-purple-200">
                          {tc.module}
                        </span>
                      </td>

                      {/* 3. Test Scenario */}
                      <td className="py-3 px-4 font-bold max-w-60">
                        <div className="line-clamp-2 leading-relaxed" title={tc.testScenario}>
                          {tc.testScenario}
                        </div>
                      </td>

                      {/* 4. Priority */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                          style={{
                            backgroundColor: prio.bg,
                            color: prio.color,
                            borderColor: prio.border,
                          }}
                        >
                          {prio.label}
                        </span>
                      </td>

                      {/* 5. Severity */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                          style={{
                            backgroundColor: sev.bg,
                            color: sev.color,
                            borderColor: sev.border,
                          }}
                        >
                          {sev.label}
                        </span>
                      </td>

                      {/* 6. Test Steps */}
                      <td className="py-3 px-4 text-slate-600 max-w-50">
                        <div className="line-clamp-2 text-[11px]" title={tc.testSteps}>
                          {tc.testSteps}
                        </div>
                      </td>

                      {/* 7. Test Data */}
                      <td className="py-3 px-4 text-slate-500 max-w-37.5">
                        <div className="line-clamp-1 font-mono text-[11px]" title={tc.testData}>
                          {tc.testData || "—"}
                        </div>
                      </td>

                      {/* 8. Expected Result */}
                      <td className="py-3 px-4 text-slate-700 max-w-50">
                        <div className="line-clamp-2 text-[11px]" title={tc.expectedResult}>
                          {tc.expectedResult}
                        </div>
                      </td>

                      {/* 9. Actual Result (Empty if untested) */}
                      <td className="py-3 px-4 text-slate-700 max-w-50">
                        {latestRun ? (
                          <div className="line-clamp-2 text-[11px]" title={latestRun.actualResult}>
                            {latestRun.actualResult}
                          </div>
                        ) : (
                          <span className="text-slate-300 italic">—</span>
                        )}
                      </td>

                      {/* 10. Execution Date (Empty if untested) */}
                      <td className="py-3 px-3 whitespace-nowrap text-slate-600 text-[11px]">
                        {latestRun ? (
                          format(new Date(latestRun.executedAt), "MMM d, HH:mm")
                        ) : (
                          <span className="text-slate-300 italic">—</span>
                        )}
                      </td>

                      {/* 11. Status (Untested, Passed, Failed, Blocked) */}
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

                      {/* 12. Defect ID */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {defectIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {defectIds.map((bugId) => (
                              <button
                                key={bugId}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onNavigateToBug) onNavigateToBug(bugId);
                                }}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                                title="Click to view bug"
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

                      {/* 13. Tester (Empty if untested) */}
                      <td className="py-3 px-3 whitespace-nowrap text-slate-600 text-[11px]">
                        {latestRun ? (
                          latestRun.testerName
                        ) : (
                          <span className="text-slate-300 italic">—</span>
                        )}
                      </td>

                      {/* Row Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap pr-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => openRunModal(tc, e)}
                            aria-label={`Record run for ${tc.displayId}`}
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                            title="Run Check / Record Run"
                          >
                            <Play size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => openEditModal(tc, e)}
                            aria-label={`Edit ${tc.displayId}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#5D1C6A] hover:bg-purple-50 transition-colors cursor-pointer"
                            title="Edit Case"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleToggleArchive(tc, e)}
                            aria-label={tc.status === "active" ? `Archive ${tc.displayId}` : `Restore ${tc.displayId}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            title={tc.status === "active" ? "Archive Case" : "Restore Case"}
                          >
                            <Archive size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal: Create / Edit Test Case ──────────────── */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-150 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setIsCreateModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-3xl p-6 shadow-2xl overflow-y-auto max-h-[90vh] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-[#2D0A35] text-lg">
                {editingCase ? `Edit ${editingCase.displayId}` : "Create Test Case"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTestCase} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Module *
                  </label>
                  <input
                    type="text"
                    required
                    value={formModule}
                    onChange={(e) => setFormModule(e.target.value)}
                    placeholder="e.g. Auth, Billing, Dashboard"
                    className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-semibold focus:outline-none focus:border-[#5D1C6A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Priority (Urgency)
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TestPriority)}
                    className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
                  >
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Severity (Impact if Fails)
                </label>
                <select
                  value={formSeverity}
                  onChange={(e) => setFormSeverity(e.target.value as TestSeverity)}
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
                >
                  <option value="low">🟢 Low</option>
                  <option value="medium">🟡 Medium</option>
                  <option value="high">🟠 High</option>
                  <option value="critical">🔴 Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Test Scenario *
                </label>
                <input
                  type="text"
                  required
                  value={formScenario}
                  onChange={(e) => setFormScenario(e.target.value)}
                  placeholder="e.g. Accept team invitation on release candidate"
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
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
                  onChange={(e) => setFormSteps(e.target.value)}
                  placeholder={"1. Open team invitation email link\n2. Log in as an invited member\n3. Confirm project displays on dashboard"}
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A] leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Test Data (Multiline)
                </label>
                <textarea
                  rows={2}
                  value={formTestData}
                  onChange={(e) => setFormTestData(e.target.value)}
                  placeholder="email: tester@example.com, role: member"
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-mono focus:outline-none focus:border-[#5D1C6A]"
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
                  onChange={(e) => setFormExpected(e.target.value)}
                  placeholder="User sees project workspace immediately with appropriate member role"
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  variant="secondary"
                  size="md"
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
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
      )}

      {/* ── Modal: Record Test Run ──────────────────────── */}
      {runningCase && (
        <div
          className="fixed inset-0 z-160 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => {
            setRunningCaseId(null);
            setLastRecordedRun(null);
          }}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl overflow-y-auto max-h-[90vh] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[11px] font-black text-[#CA5995] uppercase tracking-wider">
                  Record Execution
                </span>
                <h3 className="font-extrabold text-[#2D0A35] text-base">
                  {runningCase.displayId}: {runningCase.testScenario}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close execution modal"
                onClick={() => {
                  setRunningCaseId(null);
                  setLastRecordedRun(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* If a run was just marked failed, offer Report bug / Link bug */}
            {lastRecordedRun ? (
              <div className="space-y-4 py-2">
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                    <XCircle size={18} />
                    <span>Run recorded as FAILED</span>
                  </div>
                  <p className="text-xs text-rose-700 leading-relaxed">
                    Would you like to file a formal Bug Report or link an existing defect for this failure? All steps, test data, and expected results will be automatically transferred.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    type="button"
                    onClick={handleReportBugFromRun}
                    className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    <Bug size={14} /> Report Bug
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    type="button"
                    onClick={openLinkBugModal}
                    className="flex-1 border-rose-300 text-rose-800"
                  >
                    <LinkIcon size={14} /> Link Existing Bug
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    type="button"
                    onClick={() => {
                      setRunningCaseId(null);
                      setLastRecordedRun(null);
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRecordRun} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                      Release / Build *
                    </label>
                    <input
                      type="text"
                      required
                      value={runRelease}
                      onChange={(e) => setRunRelease(e.target.value)}
                      placeholder="e.g. v1.0, RC-1"
                      className="w-full px-3 py-2 border rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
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
                      onChange={(e) => setRunTester(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Outcome *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["passed", "failed", "blocked"] as TestRunOutcome[]).map((oc) => {
                      const cfg = TEST_RUN_OUTCOME_CONFIG[oc];
                      const active = runOutcome === oc;
                      return (
                        <button
                          key={oc}
                          type="button"
                          onClick={() => {
                            setRunOutcome(oc);
                            if (oc === "passed" && !runActualResult.trim()) {
                              setRunActualResult(runningCase.expectedResult);
                            } else if (
                              (oc === "failed" || oc === "blocked") &&
                              runActualResult.trim() === runningCase.expectedResult.trim()
                            ) {
                              setRunActualResult("");
                            }
                          }}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            active
                              ? "shadow-xs"
                              : "opacity-70 hover:opacity-100"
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
                    onChange={(e) => setRunActualResult(e.target.value)}
                    placeholder="Observed behavior during test execution..."
                    className="w-full px-3 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={runNotes}
                    onChange={(e) => setRunNotes(e.target.value)}
                    placeholder="Environment, browser version, flags..."
                    className="w-full px-3 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-[#5D1C6A]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    variant="secondary"
                    size="md"
                    type="button"
                    onClick={() => setRunningCaseId(null)}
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
      )}

      {/* ── Modal: Link Existing Bug ────────────────────── */}
      {linkingRun && (
        <div
          className="fixed inset-0 z-170 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setLinkingRunId(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-[#2D0A35] text-base">
                Link Existing Project Bug
              </h3>
              <button
                type="button"
                aria-label="Close link bug modal"
                onClick={() => setLinkingRunId(null)}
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
                <div className="text-xs text-slate-400 italic py-2">
                  {projectBugs.length === 0
                    ? "No bugs reported in this project yet. Use \u201CReport Bug\u201D instead."
                    : "All reported bugs in this project are already linked to this test run."}
                </div>
              ) : (
                <select
                  value={selectedBugToLink}
                  onChange={(e) => setSelectedBugToLink(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-bold focus:outline-none focus:border-[#5D1C6A]"
                >
                  <option value="">Choose a bug...</option>
                  {linkableBugs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.displayId}: {b.title} ({b.resolutionStatus})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                variant="secondary"
                size="md"
                type="button"
                onClick={() => setLinkingRunId(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                type="button"
                loading={isLinkingBug}
                disabled={!selectedBugToLink || linkableBugs.length === 0}
                onClick={handleConfirmLinkBug}
                className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
              >
                Link Defect
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Drawer / Modal: Test Case Detail & Chronological Run History ── */}
      {detailCase && (
        <div
          className="fixed inset-0 z-150 flex items-center justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setDetailCaseId(null)}
        >
          <div
            className="w-full max-w-xl h-full bg-white shadow-2xl p-6 overflow-y-auto space-y-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-black text-sm text-[#5D1C6A] bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                      {detailCase.displayId}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs">
                      {detailCase.module}
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 text-lg leading-snug">
                    {detailCase.testScenario}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close test case detail drawer"
                  onClick={() => setDetailCaseId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Case Definition Fields */}
              <div className="space-y-4 text-xs">
                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Steps to Execute
                  </span>
                  <div className="bg-surface-sunken p-3.5 rounded-2xl border border-border-default whitespace-pre-wrap leading-relaxed font-medium text-slate-800">
                    {detailCase.testSteps}
                  </div>
                </div>

                {detailCase.testData && (
                  <div>
                    <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Test Data
                    </span>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-wrap">
                      {detailCase.testData}
                    </div>
                  </div>
                )}

                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Expected Result
                  </span>
                  <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200 text-emerald-950 font-semibold">
                    {detailCase.expectedResult}
                  </div>
                </div>
              </div>

              {/* Chronological Run History */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                    <History size={16} className="text-[#CA5995]" /> Execution History
                  </h4>
                  <span className="text-xs text-slate-500 font-semibold">
                    {projectRuns.filter((r) => r.testCaseId === detailCase.id).length} recorded run(s)
                  </span>
                </div>

                {projectRuns.filter((r) => r.testCaseId === detailCase.id).length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    No runs recorded yet. Click &ldquo;Record New Run&rdquo; below to run this test case.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {projectRuns
                      .filter((r) => r.testCaseId === detailCase.id)
                      .sort(
                        (a, b) =>
                          new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime()
                      )
                      .map((run) => {
                        const oc = TEST_RUN_OUTCOME_CONFIG[run.outcome] || TEST_RUN_OUTCOME_CONFIG.untested;
                        const runDefectIds = getRunDefectIds(run);
                        return (
                          <div
                            key={run.id}
                            className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2 text-xs shadow-2xs"
                          >
                            <div className="flex items-center justify-between">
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
                                <span className="font-bold text-slate-700">
                                  Release: {run.releaseVersion}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-400">
                                {format(new Date(run.executedAt), "MMM d, yyyy 'at' HH:mm")}
                              </span>
                            </div>

                            <div>
                              <div className="font-bold text-slate-800 text-[11px]">Actual Result:</div>
                              <div className="text-slate-600 text-[11px] leading-relaxed">
                                {run.actualResult}
                              </div>
                            </div>

                            {runDefectIds.length > 0 && (
                              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 text-[11px]">
                                <span className="text-slate-500 font-semibold">Defect:</span>
                                {runDefectIds.map((bid) => (
                                  <button
                                    key={bid}
                                    type="button"
                                    onClick={() => {
                                      setDetailCaseId(null);
                                      if (onNavigateToBug) onNavigateToBug(bid);
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                                  >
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

            {/* Bottom Actions in Drawer */}
            <div className="pt-4 border-t flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="md"
                type="button"
                onClick={() => {
                  const tc = detailCase;
                  setDetailCaseId(null);
                  openEditModal(tc);
                }}
              >
                <Edit2 size={14} /> Edit Case
              </Button>
              <Button
                variant="primary"
                size="md"
                type="button"
                onClick={() => {
                  const tc = detailCase;
                  setDetailCaseId(null);
                  openRunModal(tc);
                }}
                className="bg-[#5D1C6A] hover:bg-plum-800 text-white"
              >
                <Play size={14} /> Record New Run
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
