"use client";

import React, { useState, useMemo, useEffect, useCallback, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Project, Task, TeamMember } from "@/types";
import { TaskFormValues } from "@/lib/validations";
import {
  FolderKanban,
  Plus,
  Calendar,
  Layers,
  Search,
  LayoutGrid,
  GanttChartSquare,
  ArrowLeft,
  CheckSquare,
  Play,
  Bug,
  ShieldAlert,
  Edit2,
  Clock,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import Loader from "@/components/ui/Loader";
import CustomSelect from "@/components/ui/CustomSelect";
import ProjectCard from "@/components/projects/ProjectCard";
import ProjectModal from "@/components/projects/ProjectModal";
import ProjectTimelineView from "@/components/projects/ProjectTimelineView";
import ProjectTestCasesView from "@/components/projects/ProjectTestCasesView";
import ProjectBugsView, { InitialBugPrefill } from "@/components/projects/ProjectBugsView";
import ProjectRisksView from "@/components/projects/ProjectRisksView";
import TaskCard from "@/components/tasks/TaskCard";
import TaskCreateForm from "@/components/tasks/TaskCreateForm";
import TaskDetailPanel from "@/components/tasks/TaskDetailPanel";

export type ProjectViewTab = "tasks" | "timeline" | "tests" | "bugs" | "risks";

function ProjectsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { user } = useAuth();
  const { toast } = useToast();
  const {
    teams,
    projects,
    tasks,
    testCases,
    bugs,
    risks,
    fetchTeamMembers,
    createTeam,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    updateTask,
    updateTaskOptimistic,
    deleteTask,
  } = useData();

  // ── URL-Driven State ────────────────────────────────────
  const urlProjectId = searchParams.get("projectId");
  const urlView = (searchParams.get("view") as ProjectViewTab) || "tasks";

  const selectedProject = useMemo(() => {
    if (!urlProjectId) return null;
    return projects.find((p) => p.id === urlProjectId) || null;
  }, [projects, urlProjectId]);

  const activeView: ProjectViewTab = urlView;

  const navigateToProjectView = useCallback(
    (projectId: string | null, view: ProjectViewTab = "tasks") => {
      const params = new URLSearchParams(searchParams.toString());
      if (projectId) {
        params.set("projectId", projectId);
        params.set("view", view);
      } else {
        params.delete("projectId");
        params.delete("view");
      }
      params.delete("taskId");
      params.delete("newTask");
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, pathname, router]
  );

  const switchTab = useCallback(
    (view: ProjectViewTab) => {
      if (!selectedProject) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set("view", view);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, pathname, router, selectedProject]
  );

  // ── Team & Project Catalog State ────────────────────────
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id || "");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [catalogViewMode, setCatalogViewMode] = useState<"grid" | "timeline">("grid");

  // Options for CustomSelects
  const teamOptions = useMemo(() => {
    if (teams.length === 0) return [{ value: "", label: "No teams available" }];
    return teams.map((t) => ({ value: t.id, label: `👥 ${t.name}` }));
  }, [teams]);

  const statusOptions = [
    { value: "all", label: "All Statuses" },
    { value: "active", label: "Active" },
    { value: "planning", label: "Planning" },
    { value: "completed", label: "Completed" },
    { value: "on_hold", label: "On Hold" },
  ];

  // Modals state
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Set default team if not set
  useEffect(() => {
    if (teams.length > 0 && !selectedTeamId) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  // Load team members for selected team
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const activeTeamId = selectedProject ? selectedProject.teamId : selectedTeamId;
  useEffect(() => {
    if (!activeTeamId) return;
    fetchTeamMembers(activeTeamId).then(setTeamMembers).catch(console.error);
  }, [activeTeamId, fetchTeamMembers]);

  // Filter projects for catalog
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchTeam = selectedTeamId ? p.teamId === selectedTeamId : true;
      const matchStatus = statusFilter !== "all" ? p.status === statusFilter : true;
      const matchSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchTeam && matchStatus && matchSearch;
    });
  }, [projects, selectedTeamId, statusFilter, searchQuery]);

  // ── Project Tasks State (For Deliverables Tab) ───────────
  const projectTasks = useMemo(() => {
    if (!selectedProject) return [];
    return tasks.filter((t) => t.projectId === selectedProject.id);
  }, [tasks, selectedProject]);

  const [isTaskFormVisible, setIsTaskFormVisible] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const handleCreateProjectTask = async (data: TaskFormValues) => {
    if (!selectedProject) return;
    setIsSavingTask(true);
    try {
      await createTask({
        title: data.title.trim(),
        description: data.description?.trim() || undefined,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate || undefined,
        dueTime: data.dueTime || undefined,
        recurrence: data.recurrence && data.recurrence !== "none" ? data.recurrence : undefined,
        teamId: selectedProject.teamId,
        projectId: selectedProject.id,
        assignedTo: data.assignedTo || undefined,
      });
      setIsTaskFormVisible(false);
      toast("Deliverable task added to project", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create task";
      toast(msg, "error");
    } finally {
      setIsSavingTask(false);
    }
  };

  const handleUpdateTask = (task: Task, updates: Partial<Task>) => {
    updateTaskOptimistic(task.id, updates);
    updateTask(task.id, updates).catch((err) => {
      toast(err.message || "Failed to update task", "error");
    });
  };

  const cycleTaskStatus = (task: Task) => {
    const next =
      task.status === "todo"
        ? "in-progress"
        : task.status === "in-progress"
        ? "done"
        : "todo";
    handleUpdateTask(task, { status: next });
  };

  // Cross-view bridging state (e.g. Test Run Failure -> Bug Report form)
  const [pendingBugPrefill, setPendingBugPrefill] = useState<InitialBugPrefill | null>(null);

  const handleRequestReportBug = (prefill: InitialBugPrefill) => {
    setPendingBugPrefill(prefill);
    switchTab("bugs");
  };

  const handleSaveProject = async (projectData: Partial<Project>) => {
    try {
      let targetTeamId = projectData.teamId || selectedTeamId || teams[0]?.id;
      if (!targetTeamId) {
        toast("Creating your workspace...", "info");
        const newTeam = await createTeam("My Workspace");
        if (newTeam) {
          targetTeamId = newTeam.id;
          setSelectedTeamId(newTeam.id);
        }
      }
      if (editingProject) {
        await updateProject(editingProject.id, { ...projectData, teamId: targetTeamId });
        toast("Project updated successfully!", "success");
      } else {
        const created = await createProject({ ...projectData, teamId: targetTeamId });
        if (created) {
          toast(`Project "${created.name}" created!`, "success");
          navigateToProjectView(created.id, "tasks");
        }
      }
      setIsProjectModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save project";
      toast(msg, "error");
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProject(projectId);
      toast("Project deleted", "success");
      if (selectedProject?.id === projectId) {
        navigateToProjectView(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete project";
      toast(msg, "error");
    }
  };

  // ════════════════════════════════════════════════════════
  // ── RENDER: SELECTED PROJECT WORKSPACE ───────────────────
  // ════════════════════════════════════════════════════════
  if (selectedProject) {
    const totalPTasks = projectTasks.length;
    const completedPTasks = projectTasks.filter((t) => t.status === "done").length;
    const projectCaseCount = testCases.filter((tc) => tc.projectId === selectedProject.id).length;
    const projectBugCount = bugs.filter((b) => b.projectId === selectedProject.id).length;
    const openBugCount = bugs.filter(
      (b) => b.projectId === selectedProject.id && b.resolutionStatus !== "closed"
    ).length;
    const openRiskCount = risks.filter(
      (r) => r.projectId === selectedProject.id && r.status !== "closed"
    ).length;

    return (
      <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-8">
        {/* Guest Collaboration Banner */}
        {!user && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-center gap-2.5 text-amber-900 font-medium">
              <Users size={18} className="text-amber-700 shrink-0" />
              <span>
                <strong>Guest Mode:</strong> You are working locally in your browser. To invite teammates and collaborate on tests, bugs, and risks, sign in to your workspace.
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push("/login")}
              className="bg-white border-amber-300 text-amber-900 hover:bg-amber-100 shrink-0 font-bold"
            >
              Sign In to Collaborate
            </Button>
          </div>
        )}

        {/* Back Button & Project Header */}
        <div className="space-y-4 border-b border-border-default pb-5">
          <button
            onClick={() => navigateToProjectView(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#5D1C6A] transition-colors cursor-pointer group"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to All Projects</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className="w-5 h-5 rounded-full mt-1.5 shrink-0 shadow-xs"
                style={{ backgroundColor: selectedProject.color || "#5D1C6A" }}
              />
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#2D0A35]">
                    {selectedProject.name}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize bg-purple-50 text-[#5D1C6A] border-purple-200">
                    {selectedProject.status.replace("_", " ")}
                  </span>
                </div>
                {selectedProject.description && (
                  <p className="text-xs text-text-secondary font-medium mt-1 max-w-2xl leading-relaxed">
                    {selectedProject.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 font-semibold mt-2">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#CA5995]" />
                    <span>
                      Start: {selectedProject.startDate ? format(new Date(selectedProject.startDate), "MMM d, yyyy") : "N/A"}
                    </span>
                  </div>
                  {selectedProject.endDate && (
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-[#5D1C6A]" />
                      <span>Target: {format(new Date(selectedProject.endDate), "MMM d, yyyy")}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Layers size={13} className="text-[#CA5995]" />
                    <span>
                      {completedPTasks}/{totalPTasks} Deliverables
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingProject(selectedProject);
                  setIsProjectModalOpen(true);
                }}
                className="border-border-default text-slate-700 hover:text-[#5D1C6A]"
              >
                <Edit2 size={13} /> Edit Project
              </Button>
            </div>
          </div>

          {/* ── Project Workspace Tab Bar ───────────────────── */}
          <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-border-default/70">
            {/* Tab 1: Tasks / Deliverables */}
            <button
              onClick={() => switchTab("tasks")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === "tasks"
                  ? "bg-[#5D1C6A] text-white shadow-md shadow-[#5D1C6A]/20"
                  : "bg-white text-slate-600 hover:bg-surface-sunken border border-border-default"
              }`}
            >
              <CheckSquare size={15} />
              <span>Deliverables</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  activeView === "tasks" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {totalPTasks}
              </span>
            </button>

            {/* Tab 2: Timeline */}
            <button
              onClick={() => switchTab("timeline")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === "timeline"
                  ? "bg-[#5D1C6A] text-white shadow-md shadow-[#5D1C6A]/20"
                  : "bg-white text-slate-600 hover:bg-surface-sunken border border-border-default"
              }`}
            >
              <GanttChartSquare size={15} />
              <span>Timeline</span>
            </button>

            {/* Tab 3: Test Cases */}
            <button
              onClick={() => switchTab("tests")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === "tests"
                  ? "bg-[#5D1C6A] text-white shadow-md shadow-[#5D1C6A]/20"
                  : "bg-white text-slate-600 hover:bg-surface-sunken border border-border-default"
              }`}
            >
              <Play size={15} />
              <span>Test Cases</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  activeView === "tests" ? "bg-white/20 text-white" : "bg-purple-100 text-[#5D1C6A]"
                }`}
              >
                {projectCaseCount}
              </span>
            </button>

            {/* Tab 4: Bug Reports */}
            <button
              onClick={() => switchTab("bugs")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === "bugs"
                  ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
                  : "bg-white text-slate-600 hover:bg-surface-sunken border border-border-default"
              }`}
            >
              <Bug size={15} />
              <span>Bug Reports</span>
              {openBugCount > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-rose-100 text-rose-800 font-extrabold">
                  {openBugCount} open
                </span>
              ) : (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    activeView === "bugs" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {projectBugCount}
                </span>
              )}
            </button>

            {/* Tab 5: Risks */}
            <button
              onClick={() => switchTab("risks")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeView === "risks"
                  ? "bg-[#5D1C6A] text-white shadow-md shadow-[#5D1C6A]/20"
                  : "bg-white text-slate-600 hover:bg-surface-sunken border border-border-default"
              }`}
            >
              <ShieldAlert size={15} />
              <span>Risks</span>
              {openRiskCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-100 text-amber-900 font-extrabold">
                  {openRiskCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Tab Content Views ────────────────────────────── */}
        {activeView === "tasks" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#2D0A35]">
                  Project Deliverables & Work Items
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Tasks assigned specifically to milestone delivery for {selectedProject.name}.
                </p>
              </div>
              <Button
                onClick={() => setIsTaskFormVisible(!isTaskFormVisible)}
                className="bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md"
              >
                <Plus size={16} /> Add Deliverable Task
              </Button>
            </div>

            {/* Inline Task Creation Form (with project prefilled & locked) */}
            <TaskCreateForm
              visible={isTaskFormVisible}
              saving={isSavingTask}
              defaultProjectId={selectedProject.id}
              defaultTeamId={selectedProject.teamId}
              onSubmit={handleCreateProjectTask}
              onCancel={() => setIsTaskFormVisible(false)}
            />

            {/* Tasks Grid */}
            {projectTasks.length === 0 ? (
              <div className="bg-white border border-border-default rounded-3xl p-12 text-center space-y-3 shadow-xs">
                <CheckSquare size={36} className="mx-auto text-slate-300" />
                <h4 className="font-extrabold text-[#2D0A35] text-base">
                  No deliverables created yet
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Start planning your project roadmap by adding tasks and assigning them to team members.
                </p>
                <Button
                  onClick={() => setIsTaskFormVisible(true)}
                  className="mx-auto bg-[#5D1C6A] text-white"
                >
                  <Plus size={16} /> Add First Deliverable
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {projectTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isSelected={selectedTask?.id === task.id}
                    onSelect={setSelectedTask}
                    onCycleStatus={cycleTaskStatus}
                    onDelete={deleteTask}
                  />
                ))}
              </div>
            )}

            {/* Task Detail Panel Drawer */}
            {selectedTask && (
              <TaskDetailPanel
                task={selectedTask}
                saving={false}
                isMobile={false}
                onUpdate={handleUpdateTask}
                onDelete={(id) => {
                  deleteTask(id);
                  setSelectedTask(null);
                }}
                onClose={() => setSelectedTask(null)}
              />
            )}
          </div>
        )}

        {activeView === "timeline" && (
          <div className="space-y-4">
            <ProjectTimelineView
              project={selectedProject}
              tasks={projectTasks}
              members={teamMembers}
            />
          </div>
        )}

        {activeView === "tests" && (
          <ProjectTestCasesView
            project={selectedProject}
            onNavigateToBug={() => {
              switchTab("bugs");
            }}
            onRequestReportBug={handleRequestReportBug}
          />
        )}

        {activeView === "bugs" && (
          <ProjectBugsView
            project={selectedProject}
            initialNewBugData={pendingBugPrefill}
            onClearInitialNewBug={() => setPendingBugPrefill(null)}
            onNavigateToTestCase={() => {
              switchTab("tests");
            }}
            onNavigateToTask={() => {
              switchTab("tasks");
            }}
          />
        )}

        {activeView === "risks" && (
          <ProjectRisksView
            project={selectedProject}
            onNavigateToBug={() => switchTab("bugs")}
            onNavigateToTask={() => switchTab("tasks")}
          />
        )}

        {/* Edit Project Modal */}
        {activeTeamId && (
          <ProjectModal
            isOpen={isProjectModalOpen}
            onClose={() => setIsProjectModalOpen(false)}
            onSave={handleSaveProject}
            initialData={editingProject}
            teamId={activeTeamId}
          />
        )}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════
  // ── RENDER: ALL PROJECTS CATALOG / TIMELINE ─────────────
  // ════════════════════════════════════════════════════════
  return (
    <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-8">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border-default pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#2D0A35] flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-plum-50 text-[#5D1C6A]">
              <FolderKanban size={24} />
            </div>
            Projects & QA Hub
          </h1>
          <p className="text-sm text-text-secondary font-medium mt-1">
            Organize team tasks into milestone projects, manage test cases, track bugs, and assess delivery risks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={async () => {
              let teamId = selectedTeamId;
              if (!teamId && teams.length > 0) {
                teamId = teams[0].id;
                setSelectedTeamId(teamId);
              }
              if (!teamId) {
                toast("Initializing your workspace...", "info");
                const newTeam = await createTeam("My Workspace");
                if (newTeam) {
                  setSelectedTeamId(newTeam.id);
                }
              }
              setEditingProject(null);
              setIsProjectModalOpen(true);
            }}
            className="bg-[#5D1C6A] hover:bg-plum-800 text-white shadow-md shadow-purple-900/10"
          >
            <Plus size={16} /> Create Project
          </Button>
        </div>
      </div>

      {/* Team Selector & Controls Row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white border border-border-default rounded-2xl p-4 shadow-xs">
        {/* Team Selector */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Workspace:
          </span>
          <CustomSelect
            options={teamOptions}
            value={selectedTeamId}
            onChange={(val) => {
              setSelectedTeamId(val);
            }}
          />
        </div>

        {/* Filters & View Switches */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-45">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full pl-9 pr-3.5 py-2 bg-surface-sunken border border-border-default rounded-xl text-xs text-[#2D0A35] focus:outline-none focus:border-[#5D1C6A] focus:bg-white font-medium shadow-xs"
            />
          </div>

          {/* Status Filter */}
          <CustomSelect
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
          />

          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setCatalogViewMode("grid")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                catalogViewMode === "grid"
                  ? "bg-white text-[#5D1C6A] shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <LayoutGrid size={13} /> Grid
            </button>
            <button
              onClick={() => setCatalogViewMode("timeline")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                catalogViewMode === "timeline"
                  ? "bg-white text-[#5D1C6A] shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <GanttChartSquare size={13} /> Timeline
            </button>
          </div>
        </div>
      </div>

      {/* Projects Grid or Global Timeline */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-border-default rounded-3xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-plum-50 text-[#5D1C6A] flex items-center justify-center mx-auto">
            <FolderKanban size={32} />
          </div>
          <h3 className="text-base font-extrabold text-[#2D0A35]">No Projects Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto font-medium leading-relaxed">
            {teams.length === 0
              ? "You haven't created a Team workspace yet. Navigate to Teams to setup your workspace first."
              : "No projects match your filter. Create a new project to start tracking test cases, bugs, and risks."}
          </p>
          {teams.length > 0 && (
            <Button
              onClick={() => {
                setEditingProject(null);
                setIsProjectModalOpen(true);
              }}
              className="mx-auto bg-[#5D1C6A] text-white"
            >
              <Plus size={16} /> Create First Project
            </Button>
          )}
        </div>
      ) : catalogViewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              tasks={tasks}
              onEdit={(p) => {
                setEditingProject(p);
                setIsProjectModalOpen(true);
              }}
              onDelete={handleDeleteProject}
              onSelect={(p) => navigateToProjectView(p.id, "tasks")}
              isSelected={false}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {filteredProjects.map((project) => (
            <ProjectTimelineView
              key={project.id}
              project={project}
              tasks={tasks.filter((t) => t.projectId === project.id)}
              members={teamMembers}
            />
          ))}
        </div>
      )}

      {/* Project Modal */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleSaveProject}
        initialData={editingProject}
        teamId={selectedTeamId || teams[0]?.id || ""}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader />
        </div>
      }
    >
      <ProjectsPageContent />
    </Suspense>
  );
}
