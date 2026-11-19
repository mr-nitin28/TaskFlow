"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { CheckCircle2, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Task } from "@/types";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";
import { TaskFormValues } from "@/lib/validations";
import { PRIORITY_ORDER } from "@/lib/constants";

import PageHeader from "@/components/ui/PageHeader";
import GuestBanner from "@/components/ui/GuestBanner";
import Loader from "@/components/ui/Loader";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import TaskToolbar, { type SortOption } from "@/components/tasks/TaskToolbar";
import TaskCreateForm from "@/components/tasks/TaskCreateForm";
import TaskCard from "@/components/tasks/TaskCard";
import TaskDetailPanel from "@/components/tasks/TaskDetailPanel";

function TasksContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const { user } = useAuth();
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const { tasks, loading, createTask, updateTask, updateTaskOptimistic, deleteTask } = useData();

  // ── UI state ─────────────────────────────────────────
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<SortOption>("created");
  const [saving, setSaving] = useState(false);

  // URL-driven state
  const selectedId = searchParams.get("taskId");
  const selected = selectedId ? (tasks.find((t) => t.id === selectedId) || null) : null;
  const showForm = searchParams.get("newTask") === "true";

  const setSelected = useCallback((taskOrNull: Task | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (taskOrNull) {
      params.set("taskId", taskOrNull.id);
    } else {
      params.delete("taskId");
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [searchParams, pathname, router]);

  const setShowForm = useCallback((visible: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    if (visible) {
      params.set("newTask", "true");
    } else {
      params.delete("newTask");
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [searchParams, pathname, router]);

  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);

  // Cleanup auto-save timer on unmount
  useEffect(() => {
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, []);

  // Close detail panel if selected task was deleted remotely
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (selectedId && !loading && !tasks.some((t) => t.id === selectedId)) {
      setSelected(null);
    }
  }, [tasks, selectedId, loading, setSelected]);

  // Prevent body scroll when mobile detail panel is open
  useEffect(() => {
    if (isMobile && selected) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [isMobile, selected]);

  // ── Actions ──────────────────────────────────────────

  /** Create a new task from the form */
  const handleCreate = async (data: TaskFormValues) => {
    setSaving(true);
    try {
      await createTask({
        title: data.title.trim(),
        description: data.description?.trim() || undefined,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate || undefined,
        dueTime: data.dueTime || undefined,
        recurrence: data.recurrence && data.recurrence !== "none" ? data.recurrence : undefined,
        teamId: data.teamId || undefined,
        projectId: data.projectId || undefined,
        assignedTo: data.assignedTo || undefined,
      });
      setShowForm(false);
      toast("Task created successfully", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create task";
      toast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  /** Delete a task */
  const handleDelete = async (id: string) => {
    await deleteTask(id);
    if (selected?.id === id) setSelected(null);
  };

  /** Cycle status: todo → in-progress → done → todo */
  const cycleStatus = (task: Task) => {
    const next = task.status === "todo" ? "in-progress" : task.status === "in-progress" ? "done" : "todo";
    handleUpdateTask(task, { status: next as Task["status"] });
  };

  /** Optimistic update with debounced persist */
  const handleUpdateTask = (task: Task, updates: Partial<Task>) => {
    updateTaskOptimistic(task.id, updates);

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      setSaving(true);
      try {
        await updateTask(task.id, updates);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to save task update";
        toast(msg, "error");
      } finally {
        setSaving(false);
      }
    }, 600);
  };

  // ── Derived data ─────────────────────────────────────

  const filtered = tasks
    .filter((t) => filter === "all" || t.status === filter)
    .filter(
      (t) =>
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description?.toLowerCase().includes(search.toLowerCase())
    );

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case "priority":
        return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
      case "dueDate": {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      case "title":
        return a.title.localeCompare(b.title);
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const activeCount = tasks.filter((t) => t.status === "in-progress").length;
  const progressPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  // ── Render ───────────────────────────────────────────
  return (
    <div
      className="max-w-[1240px] mx-auto w-full overflow-x-hidden transition-[max-width] duration-300 animate-[fadeInUp_0.5s_ease_both]"
    >
      {/* Dashboard Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6 mt-2">
        {/* Task Velocity */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col justify-between min-h-[140px]">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-bold text-gray-400 tracking-wider">TASK VELOCITY</span>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">{progressPct}% <span className="text-sm font-semibold text-gray-400 font-sans tracking-normal ml-0.5">Complete</span></span>
          </div>
          <div className="flex flex-col gap-2.5 mt-4">
            <div className="flex justify-between text-xs font-semibold text-gray-500">
              <span>{doneCount} Completed</span>
              <span>{tasks.length} Total</span>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-[#5D1C6A] to-[#CA5995] rounded-full"
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>
        </div>

        {/* Milestones Card */}
        <div className="bg-[#2D0A35] rounded-3xl p-6 shadow-xs flex flex-col justify-between relative overflow-hidden min-h-[140px] border border-[#3D1047]">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-full bg-[#CA5995]/20 flex items-center justify-center text-[#FFB090]">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <span className="text-[11px] font-bold text-purple-200/80 tracking-wider uppercase">Milestones</span>
            </div>
            <h3 className="text-white text-[22px] font-black mt-1 tracking-tight">Active Release</h3>
            <p className="text-purple-200/80 text-xs font-semibold mt-0.5">Sprint Goal Q3</p>
          </div>
          
          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-[#CA5995]/15 rounded-full blur-2xl"></div>
        </div>
      </div>

      <div className="flex justify-end mb-4">
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => setShowForm(!showForm)}
            className="shadow-md shadow-[#5D1C6A]/20"
          >
            New Task
          </Button>
      </div>

      {/* Create form */}
      <TaskCreateForm
        visible={showForm}
        saving={saving}
        onSubmit={handleCreate}
        onCancel={() => setShowForm(false)}
      />

      {/* Toolbar */}
      <TaskToolbar
        filter={filter}
        onFilterChange={setFilter}
        sort={sort}
        onSortChange={setSort}
      />

      {/* Content area */}
      {loading ? (
        <Loader />
      ) : (
        <div
          className="grid items-start gap-3 md:gap-6"
          style={{
            gridTemplateColumns: selected && !isMobile && !isTablet ? "400px 1fr" : "1fr",
          }}
        >
          {/* Task list */}
          <div className={`grid gap-4 md:gap-5 items-start ${!selected ? "grid-cols-1 lg:grid-cols-2 xl:grid-cols-2" : "grid-cols-1"}`}>
            {sorted.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={22} className="text-primary-300" />}
                title="No tasks found"
                subtitle="Create your first task to get started!"
              />
            ) : (
              sorted.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isSelected={selected?.id === task.id}
                  onSelect={setSelected}
                  onCycleStatus={cycleStatus}
                  onDelete={handleDelete}
                />
              ))
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <TaskDetailPanel
              task={selected}
              saving={saving}
              isMobile={isMobile}
              onUpdate={handleUpdateTask}
              onDelete={handleDelete}
              onClose={() => setSelected(null)}
            />
          )}
        </div>
      )}

      {/* Pro Tip Footprint */}
      {!loading && tasks.length > 0 && (
        <div className="mt-8 flex items-center justify-center w-full pb-8">
          <div className="inline-flex items-center gap-2 bg-[#f8fafc] px-4 py-2 rounded-full border border-gray-200/70 shadow-sm transition-all hover:bg-white hover:shadow-md cursor-default">
            <span className="text-xl leading-none" role="img" aria-label="lightbulb">💡</span>
            <span className="text-xs font-bold text-gray-500 tracking-wider uppercase ml-1">Pro Tip:</span>
            <span className="text-[13px] text-gray-600 font-medium tracking-tight flex items-center">
              Press
              <span className="px-1.5 py-0.5 mx-1.5 rounded-md bg-white border border-gray-200 text-gray-800 font-mono text-[10px] shadow-sm font-bold min-w-[24px] text-center">CMD</span>
              +
              <span className="px-1.5 py-0.5 mx-1.5 rounded-md bg-white border border-gray-200 text-gray-800 font-mono text-[10px] shadow-sm font-bold min-w-[20px] text-center">K</span>
              to search tasks everywhere
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Loader />}>
      <TasksContent />
    </Suspense>
  );
}
