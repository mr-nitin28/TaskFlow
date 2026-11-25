"use client";

import React, { useState, useMemo } from "react";
import {
  BugReport,
  Project,
  TeamMember,
  BugSeverity,
  BugPriority,
  BugProofType,
} from "@/types";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import {
  Plus,
  Search,
  Bug,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Edit2,
  Trash2,
  CheckSquare,
  X,
  RotateCcw,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  BUG_SEVERITY_CONFIG,
  BUG_PRIORITY_CONFIG,
  BUG_RESOLUTION_CONFIG,
} from "@/lib/testBugHelpers";

export interface InitialBugPrefill {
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

interface ProjectBugsViewProps {
  project: Project;
  initialNewBugData?: InitialBugPrefill | null;
  onClearInitialNewBug?: () => void;
  onNavigateToTask?: (taskId: string) => void;
  onNavigateToTestCase?: (tcId: string) => void;
}

export default function ProjectBugsView({
  project,
  initialNewBugData,
  onClearInitialNewBug,
  onNavigateToTask,
  onNavigateToTestCase,
}: ProjectBugsViewProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    bugs,
    testCases,
    tasks,
    fetchTeamMembers,
    createBug,
    updateBug,
    deleteBug,
    createTask,
  } = useData();

  // ── Filters & Search ────────────────────────────────────
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [resolutionFilter, setResolutionFilter] = useState("all");

  // ── Modals State ────────────────────────────────────────
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingBug, setEditingBug] = useState<BugReport | null>(null);
  const [detailBug, setDetailBug] = useState<BugReport | null>(null);
  const [proofModalBug, setProofModalBug] = useState<BugReport | null>(null);
  const [reopenModalBug, setReopenModalBug] = useState<BugReport | null>(null);
  const [reopenReasonText, setReopenReasonText] = useState("");

  // Triage: Create or link fix task
  const [triageBug, setTriageBug] = useState<BugReport | null>(null);
  const [selectedTaskToLink, setSelectedTaskToLink] = useState("");
  const [fixTaskAssignee, setFixTaskAssignee] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  // ── Form State for Create / Edit ────────────────────────
  const [formTitle, setFormTitle] = useState("");
  const [formSeverity, setFormSeverity] = useState<BugSeverity>("medium");
  const [formPriority, setFormPriority] = useState<BugPriority>("medium");
  const [formSteps, setFormSteps] = useState("");
  const [formExpected, setFormExpected] = useState("");
  const [formActual, setFormActual] = useState("");
  const [formLinkedTestId, setFormLinkedTestId] = useState("");
  const [formLinkedTestRunId, setFormLinkedTestRunId] = useState("");
  const [formProofType, setFormProofType] = useState<BugProofType>("none");
  const [formProofContent, setFormProofContent] = useState("");
  const [formProofContributor, setFormProofContributor] = useState(
    user?.email?.split("@")[0] || "Contributor"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load team members
  React.useEffect(() => {
    if (project.teamId) {
      fetchTeamMembers(project.teamId).then(setTeamMembers).catch(console.error);
    }
  }, [project.teamId, fetchTeamMembers]);

  // Handle incoming prefilled bug from a failed test run
  React.useEffect(() => {
    if (initialNewBugData) {
      setEditingBug(null);
      setFormTitle(initialNewBugData.title);
      setFormSeverity(initialNewBugData.severity);
      setFormPriority(initialNewBugData.priority);
      setFormSteps(initialNewBugData.stepsToReproduce);
      setFormExpected(initialNewBugData.expectedResult);
      setFormActual(initialNewBugData.actualResult);
      setFormLinkedTestId(initialNewBugData.linkedTestId);
      setFormLinkedTestRunId(initialNewBugData.linkedTestRunId);
      setFormProofType("none");
      setFormProofContent("");
      setIsCreateModalOpen(true);
      if (onClearInitialNewBug) onClearInitialNewBug();
    }
  }, [initialNewBugData, onClearInitialNewBug]);

  // ── Data Scope: Project Bugs ────────────────────────────
  const projectBugs = useMemo(() => {
    return bugs.filter((b) => b.projectId === project.id);
  }, [bugs, project.id]);

  const projectCases = useMemo(() => {
    return testCases.filter((tc) => tc.projectId === project.id);
  }, [testCases, project.id]);

  const projectTasks = useMemo(() => {
    return tasks.filter((t) => t.projectId === project.id);
  }, [tasks, project.id]);

  // Filtered Bugs
  const filteredBugs = useMemo(() => {
    return projectBugs.filter((b) => {
      // Search
      const matchSearch =
        b.displayId.toLowerCase().includes(search.toLowerCase()) ||
        b.title.toLowerCase().includes(search.toLowerCase()) ||
        b.stepsToReproduce.toLowerCase().includes(search.toLowerCase());
      if (!matchSearch) return false;

      // Severity
      if (severityFilter !== "all" && b.severity !== severityFilter) return false;

      // Priority
      if (priorityFilter !== "all" && b.priority !== priorityFilter) return false;

      // Resolution
      if (resolutionFilter !== "all" && b.resolutionStatus !== resolutionFilter) return false;

      return true;
    });
  }, [projectBugs, search, severityFilter, priorityFilter, resolutionFilter]);

  // ── Handlers ───────────────────────────────────────────
  const openCreateModal = () => {
    setEditingBug(null);
    setFormTitle("");
    setFormSeverity("medium");
    setFormPriority("medium");
    setFormSteps("");
    setFormExpected("");
    setFormActual("");
    setFormLinkedTestId("");
    setFormLinkedTestRunId("");
    setFormProofType("none");
    setFormProofContent("");
    setFormProofContributor(user?.email?.split("@")[0] || "Contributor");
    setIsCreateModalOpen(true);
  };

  const openEditModal = (bug: BugReport, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingBug(bug);
    setFormTitle(bug.title);
    setFormSeverity(bug.severity);
    setFormPriority(bug.priority);
    setFormSteps(bug.stepsToReproduce);
    setFormExpected(bug.expectedResult);
    setFormActual(bug.actualResult);
    setFormLinkedTestId(bug.linkedTestId || "");
    setFormLinkedTestRunId(bug.linkedTestRunId || "");
    setFormProofType(bug.proofType);
    setFormProofContent(bug.proofContent || "");
    setFormProofContributor(bug.proofContributorName || "");
    setIsCreateModalOpen(true);
  };

  const handleSaveBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast("Please provide a concise summary title for this bug.", "error");
      return;
    }
    if (!formSteps.trim()) {
      toast("Please list the steps required to reproduce this defect.", "error");
      return;
    }
    if (!formExpected.trim() || !formActual.trim()) {
      toast("Please describe both the expected behavior and what actually happened.", "error");
      return;
    }
    if (formProofType !== "none" && !formProofContent.trim()) {
      toast(
        formProofType === "image"
          ? "Please provide an image screenshot URL for proof or select 'None'."
          : "Please paste the console or error log text for proof or select 'None'.",
        "error"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingBug) {
        await updateBug(editingBug.id, {
          title: formTitle.trim(),
          severity: formSeverity,
          priority: formPriority,
          stepsToReproduce: formSteps.trim(),
          expectedResult: formExpected.trim(),
          actualResult: formActual.trim(),
          linkedTestId: formLinkedTestId || undefined,
          proofType: formProofType,
          proofContent: formProofContent.trim() || undefined,
          proofContributorName: formProofContributor.trim() || undefined,
        });
        toast(`Updated bug ${editingBug.displayId}`, "success");
      } else {
        const created = await createBug({
          projectId: project.id,
          teamId: project.teamId,
          title: formTitle.trim(),
          severity: formSeverity,
          priority: formPriority,
          stepsToReproduce: formSteps.trim(),
          expectedResult: formExpected.trim(),
          actualResult: formActual.trim(),
          linkedTestId: formLinkedTestId || undefined,
          linkedTestRunId: formLinkedTestRunId || undefined,
          proofType: formProofType,
          proofContent: formProofContent.trim() || undefined,
          proofContributorName: formProofContributor.trim() || user?.email || "Reporter",
          resolutionStatus: "open",
        });
        if (created) {
          toast(`Filed bug ${created.displayId}`, "success");
        }
      }
      setIsCreateModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save bug report";
      toast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Close Bug (Tester explicit action)
  const handleCloseBug = async (bug: BugReport) => {
    try {
      await updateBug(bug.id, { resolutionStatus: "closed" });
      toast(`Bug ${bug.displayId} verified and closed`, "success");
      if (detailBug?.id === bug.id) {
        setDetailBug({ ...detailBug, resolutionStatus: "closed" });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to close bug";
      toast(msg, "error");
    }
  };

  // Open Reopen Modal
  const openReopenDialog = (bug: BugReport) => {
    setReopenModalBug(bug);
    setReopenReasonText("");
  };

  const handleConfirmReopen = async () => {
    if (!reopenModalBug) return;
    if (!reopenReasonText.trim()) {
      toast("Please provide a reason for reopening this defect", "error");
      return;
    }
    try {
      await updateBug(reopenModalBug.id, {
        resolutionStatus: "reopened",
        reopenReason: reopenReasonText.trim(),
      });
      toast(`Bug ${reopenModalBug.displayId} reopened`, "success");
      if (detailBug?.id === reopenModalBug.id) {
        setDetailBug({
          ...detailBug,
          resolutionStatus: "reopened",
          reopenReason: reopenReasonText.trim(),
        });
      }
      setReopenModalBug(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reopen bug";
      toast(msg, "error");
    }
  };

  // Triage: Create Fix Task
  const handleCreateFixTask = async () => {
    if (!triageBug) return;
    try {
      const createdTask = await createTask({
        title: `Fix ${triageBug.displayId}: ${triageBug.title}`,
        description: `Bug Details:\nSteps: ${triageBug.stepsToReproduce}\nExpected: ${triageBug.expectedResult}\nActual: ${triageBug.actualResult}`,
        priority: triageBug.priority,
        status: "todo",
        projectId: project.id,
        teamId: project.teamId,
        assignedTo: fixTaskAssignee || undefined,
      });

      if (createdTask) {
        await updateBug(triageBug.id, {
          linkedTaskId: createdTask.id,
          resolutionStatus: "in_progress",
        });
        toast(`Created fix task and assigned work`, "success");
        setTriageBug(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create fix task";
      toast(msg, "error");
    }
  };

  // Triage: Link Existing Task
  const handleLinkExistingTask = async () => {
    if (!triageBug || !selectedTaskToLink) return;
    try {
      await updateBug(triageBug.id, {
        linkedTaskId: selectedTaskToLink,
        resolutionStatus: "in_progress",
      });
      toast(`Linked existing task as fix work`, "success");
      setTriageBug(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to link task";
      toast(msg, "error");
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
              placeholder="Search by Bug ID, title, or reproduction steps..."
              className="w-full pl-10 pr-4 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] font-semibold focus:outline-none focus:border-[#5D1C6A] focus:bg-white transition-colors"
            />
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Severity:
            </span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
            >
              <option value="all">All Severities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Priority:
            </span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          {/* Resolution Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Resolution:
            </span>
            <select
              value={resolutionFilter}
              onChange={(e) => setResolutionFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-border-default rounded-xl text-xs font-bold text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] cursor-pointer"
            >
              <option value="all">All Resolutions</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="ready_to_verify">Ready to Verify</option>
              <option value="closed">Closed</option>
              <option value="reopened">Reopened</option>
            </select>
          </div>

          {/* Report Bug Action */}
          <Button
            onClick={openCreateModal}
            className="bg-rose-600 hover:bg-rose-700 text-white shadow-md shrink-0"
          >
            <Plus size={16} /> Report Bug
          </Button>
        </div>
      </div>

      {/* ── Bug Reports Register Table (Exact Schema Columns) ── */}
      {/*
        Exact desktop columns and order:
        Bug ID | Linked Test ID | Title / Summary | Severity | Priority | Steps to Reproduce | Expected Result | Actual Result | Resolution Status | Reality-Checker Proof / Log
      */}
      <div className="bg-white border border-border-default rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-sunken text-[#5D1C6A] border-b border-border-default uppercase tracking-wider font-extrabold text-[11px]">
                <th className="py-3.5 px-4 sticky left-0 bg-surface-sunken z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6]">
                  Bug ID
                </th>
                <th className="py-3.5 px-3 whitespace-nowrap">Linked Test ID</th>
                <th className="py-3.5 px-4 min-w-50">Title / Summary</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Severity</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Priority</th>
                <th className="py-3.5 px-4 min-w-45">Steps to Reproduce</th>
                <th className="py-3.5 px-4 min-w-40">Expected Result</th>
                <th className="py-3.5 px-4 min-w-40">Actual Result</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Resolution Status</th>
                <th className="py-3.5 px-4 min-w-45">Reality-Checker Proof / Log</th>
                <th className="py-3.5 px-3 text-right whitespace-nowrap pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default/70 font-medium text-[#2D0A35]">
              {filteredBugs.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <div className="max-w-sm mx-auto space-y-2">
                      <Bug size={32} className="mx-auto text-slate-300" />
                      <div className="font-bold text-slate-700 text-sm">
                        No bugs recorded
                      </div>
                      <p className="text-xs text-slate-500">
                        {projectBugs.length === 0
                          ? "No defects currently reported in this project. Use 'Report Bug' to file a failure with evidence."
                          : "No bugs match your active filter."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBugs.map((bug) => {
                  const sev = BUG_SEVERITY_CONFIG[bug.severity] || BUG_SEVERITY_CONFIG.medium;
                  const prio = BUG_PRIORITY_CONFIG[bug.priority] || BUG_PRIORITY_CONFIG.medium;
                  const res = BUG_RESOLUTION_CONFIG[bug.resolutionStatus] || BUG_RESOLUTION_CONFIG.open;
                  const linkedTestCase = bug.linkedTestId
                    ? projectCases.find((tc) => tc.id === bug.linkedTestId)
                    : null;
                  const linkedTask = bug.linkedTaskId
                    ? projectTasks.find((t) => t.id === bug.linkedTaskId)
                    : null;

                  return (
                    <tr
                      key={bug.id}
                      onClick={() => setDetailBug(bug)}
                      className="hover:bg-surface-sunken/50 transition-colors cursor-pointer group"
                    >
                      {/* 1. Bug ID (Sticky on horizontal scroll) */}
                      <td className="py-3 px-4 font-black font-mono text-rose-600 sticky left-0 bg-white group-hover:bg-surface-sunken/90 z-10 whitespace-nowrap shadow-[1px_0_0_#EFE4D6]">
                        {bug.displayId}
                      </td>

                      {/* 2. Linked Test ID */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {bug.linkedTestDisplayId || linkedTestCase ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onNavigateToTestCase && (linkedTestCase?.id || bug.linkedTestId)) {
                                onNavigateToTestCase(linkedTestCase?.id || bug.linkedTestId!);
                              }
                            }}
                            className="inline-flex items-center gap-1 font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer text-[11px]"
                            title="Jump to Test Case"
                          >
                            {bug.linkedTestDisplayId || linkedTestCase?.displayId}
                          </button>
                        ) : (
                          <span className="text-slate-300 italic">—</span>
                        )}
                      </td>

                      {/* 3. Title / Summary */}
                      <td className="py-3 px-4 font-bold max-w-60">
                        <div className="line-clamp-2 leading-relaxed" title={bug.title}>
                          {bug.title}
                        </div>
                        {linkedTask && (
                          <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                            <CheckSquare size={11} className="text-[#5D1C6A]" />
                            <span>Fix Task: {linkedTask.title}</span>
                          </div>
                        )}
                      </td>

                      {/* 4. Severity */}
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

                      {/* 5. Priority */}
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

                      {/* 6. Steps to Reproduce */}
                      <td className="py-3 px-4 text-slate-600 max-w-50">
                        <div className="line-clamp-2 text-[11px]" title={bug.stepsToReproduce}>
                          {bug.stepsToReproduce}
                        </div>
                      </td>

                      {/* 7. Expected Result */}
                      <td className="py-3 px-4 text-slate-700 max-w-45">
                        <div className="line-clamp-2 text-[11px]" title={bug.expectedResult}>
                          {bug.expectedResult}
                        </div>
                      </td>

                      {/* 8. Actual Result */}
                      <td className="py-3 px-4 text-slate-700 max-w-45">
                        <div className="line-clamp-2 text-[11px]" title={bug.actualResult}>
                          {bug.actualResult}
                        </div>
                      </td>

                      {/* 9. Resolution Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                            style={{
                              backgroundColor: res.bg,
                              color: res.color,
                              borderColor: res.border,
                            }}
                          >
                            {res.label}
                          </span>
                          {linkedTask && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onNavigateToTask) {
                                  onNavigateToTask(linkedTask.id);
                                }
                              }}
                              className="inline-flex items-center gap-1 font-mono text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 hover:bg-purple-100 transition-colors cursor-pointer"
                              title={`Jump to fix task: ${linkedTask.title}`}
                            >
                              <CheckSquare size={10} /> Task
                            </button>
                          )}
                        </div>
                      </td>

                      {/* 10. Reality-Checker Proof / Log */}
                      <td className="py-3 px-4 max-w-50">
                        {bug.proofType === "text_log" && bug.proofContent ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProofModalBug(bug);
                            }}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 text-slate-200 font-mono text-[10px] hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <FileText size={11} className="text-[#FFB090]" />
                            <span className="truncate max-w-25">
                              {bug.proofContent.split("\n")[0]}
                            </span>
                          </button>
                        ) : bug.proofType === "image" && bug.proofContent ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProofModalBug(bug);
                            }}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold hover:bg-purple-100 transition-colors cursor-pointer"
                          >
                            <ImageIcon size={11} /> Screenshot
                          </button>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">
                            No evidence added
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap pr-4">
                        <div className="flex items-center justify-end gap-1">
                          {/* Triage button if not yet in progress */}
                          {!bug.linkedTaskId && bug.resolutionStatus !== "closed" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTriageBug(bug);
                                setSelectedTaskToLink("");
                                setFixTaskAssignee("");
                              }}
                              className="px-2 py-1 rounded-lg bg-purple-50 text-[#5D1C6A] hover:bg-purple-100 border border-purple-200 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Triage & Assign Fix Task"
                            >
                              Triage
                            </button>
                          )}

                          {/* Quick Verify & Close if ready to verify */}
                          {bug.resolutionStatus === "ready_to_verify" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCloseBug(bug);
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                              title="Verify & Close Defect"
                            >
                              <CheckCircle2 size={12} /> Close
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => openEditModal(bug, e)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#5D1C6A] hover:bg-purple-50 transition-colors cursor-pointer"
                            title="Edit Bug Details"
                          >
                            <Edit2 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (window.confirm(`Delete bug report ${bug.displayId}?`)) {
                                await deleteBug(bug.id);
                                toast(`Bug ${bug.displayId} removed`, "success");
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Bug"
                          >
                            <Trash2 size={13} />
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

      {/* ── Modal: Create / Edit Bug Report ──────────────── */}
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
                {editingBug ? `Edit Bug ${editingBug.displayId}` : "Report New Bug"}
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBug} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Title / Summary *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Invitee accepts invite but workspace shows blank projects"
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-bold focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Severity (Impact) *
                  </label>
                  <select
                    value={formSeverity}
                    onChange={(e) => setFormSeverity(e.target.value as BugSeverity)}
                    className="w-full px-3 py-2 border rounded-xl text-xs font-bold focus:outline-none focus:border-rose-500"
                  >
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🟠 High</option>
                    <option value="critical">🔴 Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Priority (Scheduling) *
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as BugPriority)}
                    className="w-full px-3 py-2 border rounded-xl text-xs font-bold focus:outline-none focus:border-rose-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Originating Test Case
                  </label>
                  <select
                    value={formLinkedTestId}
                    onChange={(e) => setFormLinkedTestId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs font-semibold focus:outline-none focus:border-rose-500"
                  >
                    <option value="">None (Standalone Bug)</option>
                    {projectCases.map((tc) => (
                      <option key={tc.id} value={tc.id}>
                        {tc.displayId}: {tc.testScenario}
                      </option>
                    ))}
                  </select>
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
                  onChange={(e) => setFormSteps(e.target.value)}
                  placeholder={"1. Click invite link in browser\n2. Sign in as test user\n3. Observe empty projects table"}
                  className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500 leading-relaxed"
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
                    onChange={(e) => setFormExpected(e.target.value)}
                    placeholder="Project cards and milestones render immediately"
                    className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500"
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
                    onChange={(e) => setFormActual(e.target.value)}
                    placeholder="Blank screen or 403 Forbidden console error"
                    className="w-full px-3.5 py-2.5 border rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              {/* Reality-Checker Proof / Log Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                    Reality-Checker Proof / Log (Evidence)
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormProofType("none")}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        formProofType === "none"
                          ? "bg-slate-700 text-white"
                          : "bg-white text-slate-600 border"
                      }`}
                    >
                      None
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormProofType("text_log")}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        formProofType === "text_log"
                          ? "bg-slate-700 text-white"
                          : "bg-white text-slate-600 border"
                      }`}
                    >
                      Pasted Log
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormProofType("image")}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        formProofType === "image"
                          ? "bg-slate-700 text-white"
                          : "bg-white text-slate-600 border"
                      }`}
                    >
                      Image URL / Data
                    </button>
                  </div>
                </div>

                {formProofType === "text_log" && (
                  <div>
                    <textarea
                      rows={3}
                      value={formProofContent}
                      onChange={(e) => setFormProofContent(e.target.value)}
                      placeholder="Paste terminal log, console errors, stack trace, or server output..."
                      className="w-full p-3 font-mono text-xs bg-slate-900 text-slate-100 rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500"
                    />
                  </div>
                )}

                {formProofType === "image" && (
                  <div>
                    <input
                      type="text"
                      value={formProofContent}
                      onChange={(e) => setFormProofContent(e.target.value)}
                      placeholder="Enter image URL or data URI screenshot..."
                      className="w-full px-3.5 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500 bg-white"
                    />
                  </div>
                )}

                {formProofType !== "none" && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Evidence Contributor
                    </label>
                    <input
                      type="text"
                      value={formProofContributor}
                      onChange={(e) => setFormProofContributor(e.target.value)}
                      className="w-full px-3 py-1.5 border rounded-lg text-xs font-medium bg-white"
                    />
                  </div>
                )}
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
                  className="bg-rose-600 hover:bg-rose-700 text-white"
                >
                  {editingBug ? "Save Changes" : "Submit Bug Report"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Triage Defect ────────────────────────── */}
      {triageBug && (
        <div
          className="fixed inset-0 z-160 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setTriageBug(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[11px] font-black text-purple-700 uppercase tracking-wider">
                  Triage Defect
                </span>
                <h3 className="font-extrabold text-[#2D0A35] text-base">
                  {triageBug.displayId}: {triageBug.title}
                </h3>
              </div>
              <button
                onClick={() => setTriageBug(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Option 1: Create new Fix Task */}
              <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/50 space-y-3">
                <div className="font-bold text-xs text-[#5D1C6A] uppercase tracking-wider flex items-center gap-1.5">
                  <Plus size={14} /> Option A: Create New Fix Task
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Assign Task To:
                  </label>
                  <select
                    value={fixTaskAssignee}
                    onChange={(e) => setFixTaskAssignee(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-purple-200 rounded-xl text-xs font-semibold focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.profile?.displayName || m.profile?.email || "Team Member"}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreateFixTask}
                  className="w-full bg-[#5D1C6A] hover:bg-plum-800 text-white"
                >
                  Create & Link Fix Task
                </Button>
              </div>

              {/* Option 2: Link existing Project Task */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckSquare size={14} /> Option B: Link Existing Project Task
                </div>
                <div>
                  <select
                    value={selectedTaskToLink}
                    onChange={(e) => setSelectedTaskToLink(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none"
                  >
                    <option value="">Select an existing task...</option>
                    {projectTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.status})
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selectedTaskToLink}
                  onClick={handleLinkExistingTask}
                  className="w-full"
                >
                  Link Selected Task
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <Button variant="secondary" size="sm" onClick={() => setTriageBug(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Full Proof / Log Viewer ─────────────── */}
      {proofModalBug && (
        <div
          className="fixed inset-0 z-170 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setProofModalBug(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] bg-white rounded-3xl p-6 shadow-2xl overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <FileText className="text-rose-600" size={20} />
                <h3 className="font-extrabold text-[#2D0A35] text-base">
                  Reality-Checker Proof / Log — {proofModalBug.displayId}
                </h3>
              </div>
              <button
                onClick={() => setProofModalBug(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <div><strong>Summary:</strong> {proofModalBug.title}</div>
              <div><strong>Recorded by:</strong> {proofModalBug.proofContributorName || "Contributor"}</div>
              {proofModalBug.proofUpdatedAt && (
                <div><strong>Recorded at:</strong> {format(new Date(proofModalBug.proofUpdatedAt), "MMM d, yyyy 'at' HH:mm")}</div>
              )}
            </div>

            <div className="mt-3">
              {proofModalBug.proofType === "text_log" && proofModalBug.proofContent ? (
                <div className="bg-slate-900 text-slate-100 font-mono text-xs p-4 rounded-2xl overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                  {proofModalBug.proofContent}
                </div>
              ) : proofModalBug.proofType === "image" && proofModalBug.proofContent ? (
                <div className="rounded-2xl overflow-hidden border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={proofModalBug.proofContent} alt="Bug Evidence" className="w-full object-contain max-h-[60vh]" />
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs italic">
                  No evidence attached.
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t">
              <Button variant="secondary" size="sm" onClick={() => setProofModalBug(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Reopen Defect ────────────────────────── */}
      {reopenModalBug && (
        <div
          className="fixed inset-0 z-170 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setReopenModalBug(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-rose-700">
                <RotateCcw size={18} />
                <h3 className="font-extrabold text-[#2D0A35] text-base">
                  Reopen Defect {reopenModalBug.displayId}
                </h3>
              </div>
              <button
                onClick={() => setReopenModalBug(null)}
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
                value={reopenReasonText}
                onChange={(e) => setReopenReasonText(e.target.value)}
                placeholder="Explain why the fix failed re-verification..."
                className="w-full px-3 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="secondary" size="sm" onClick={() => setReopenModalBug(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmReopen}
                className="bg-rose-600 hover:bg-rose-700 text-white"
              >
                Confirm Reopen
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Drawer: Bug Detail View ─────────────────────── */}
      {detailBug && (
        <div
          className="fixed inset-0 z-150 flex items-center justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setDetailBug(null)}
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
                    <span className="font-mono font-black text-sm text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                      {detailBug.displayId}
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                      style={{
                        backgroundColor:
                          BUG_RESOLUTION_CONFIG[detailBug.resolutionStatus]?.bg || "#FEE2E2",
                        color:
                          BUG_RESOLUTION_CONFIG[detailBug.resolutionStatus]?.color || "#DC2626",
                        borderColor:
                          BUG_RESOLUTION_CONFIG[detailBug.resolutionStatus]?.border || "#FCA5A5",
                      }}
                    >
                      {BUG_RESOLUTION_CONFIG[detailBug.resolutionStatus]?.label || detailBug.resolutionStatus}
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 text-lg leading-snug">
                    {detailBug.title}
                  </h3>
                </div>
                <button
                  onClick={() => setDetailBug(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Bug Attributes */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">Severity</span>
                  <span className="font-bold text-slate-800 capitalize">{detailBug.severity}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">Priority</span>
                  <span className="font-bold text-slate-800 capitalize">{detailBug.priority}</span>
                </div>
                {detailBug.linkedTestDisplayId && (
                  <div>
                    <span className="text-slate-400 font-bold uppercase text-[10px] block">Originating Test</span>
                    <span className="font-mono font-bold text-purple-700">{detailBug.linkedTestDisplayId}</span>
                  </div>
                )}
                {detailBug.reopenReason && (
                  <div className="col-span-2 pt-2 border-t border-slate-200 text-rose-800 font-semibold">
                    <strong>Reopen Reason:</strong> {detailBug.reopenReason}
                  </div>
                )}
              </div>

              {/* Steps, Expected, Actual */}
              <div className="space-y-4 text-xs">
                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Steps to Reproduce
                  </span>
                  <div className="bg-surface-sunken p-3.5 rounded-2xl border border-border-default whitespace-pre-wrap leading-relaxed font-medium text-slate-800">
                    {detailBug.stepsToReproduce}
                  </div>
                </div>

                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Expected Result
                  </span>
                  <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200 text-emerald-950 font-semibold">
                    {detailBug.expectedResult}
                  </div>
                </div>

                <div>
                  <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Actual Result
                  </span>
                  <div className="bg-rose-50/60 p-3 rounded-xl border border-rose-200 text-rose-950 font-semibold">
                    {detailBug.actualResult}
                  </div>
                </div>
              </div>

              {/* Reality-Checker Proof / Log */}
              <div>
                <span className="block font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Reality-Checker Proof / Log
                </span>
                {detailBug.proofContent ? (
                  <div className="space-y-2">
                    {detailBug.proofType === "text_log" ? (
                      <div className="bg-slate-900 text-slate-100 font-mono text-xs p-4 rounded-2xl overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner max-h-48">
                        {detailBug.proofContent}
                      </div>
                    ) : (
                      <div className="rounded-2xl overflow-hidden border border-slate-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={detailBug.proofContent} alt="Evidence" className="w-full object-contain max-h-48" />
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400">
                      Supplied by {detailBug.proofContributorName || "Contributor"} on{" "}
                      {detailBug.proofUpdatedAt
                        ? format(new Date(detailBug.proofUpdatedAt), "MMM d, yyyy")
                        : "record date"}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 text-slate-400 italic text-xs border">
                    No evidence added.
                  </div>
                )}
              </div>
            </div>

            {/* Verification / Workflow Actions */}
            <div className="pt-4 border-t flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {detailBug.resolutionStatus === "ready_to_verify" && (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleCloseBug(detailBug)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 size={13} /> Close Defect
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => openReopenDialog(detailBug)}
                    >
                      <RotateCcw size={13} /> Reopen
                    </Button>
                  </>
                )}
                {detailBug.resolutionStatus === "closed" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openReopenDialog(detailBug)}
                  >
                    <RotateCcw size={13} /> Reopen Defect
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const b = detailBug;
                    setDetailBug(null);
                    openEditModal(b);
                  }}
                >
                  <Edit2 size={13} /> Edit
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
