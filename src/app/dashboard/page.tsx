"use client";

import { useMemo } from "react";
import {
  AlertTriangle, Flame, Clock,
  Calendar as CalendarIcon,
  Zap, ArrowRight,
} from "lucide-react";
import { format, isToday, isBefore, isAfter, startOfDay } from "date-fns";
import { useData } from "@/context/DataContext";
import { Task } from "@/types";
import { QUOTES, PRIORITY_ORDER } from "@/lib/constants";

import DashboardGreeting from "@/components/dashboard/DashboardGreeting";
import StatsGrid from "@/components/dashboard/StatsGrid";
import QuickActions from "@/components/dashboard/QuickActions";
import TaskFocus, { type TaskSection } from "@/components/dashboard/TaskFocus";
import RecentNotes from "@/components/dashboard/RecentNotes";

export default function DashboardPage() {
  const { tasks, notes, loading, updateTask } = useData();

  // ── Aggregate stats ──────────────────────────────────
  const stats = useMemo(() => ({
    total: tasks.length,
    inProgress: tasks.filter((t: Task) => t.status === "in-progress").length,
    done: tasks.filter((t: Task) => t.status === "done").length,
    notes: notes.length,
  }), [tasks, notes]);

  // ── Task categorisation (overdue → today → high → active → upcoming) ──
  const taskSections: TaskSection[] = useMemo(() => {
    const today = startOfDay(new Date());
    const active = tasks.filter((t: Task) => t.status !== "done");
    const shown = new Set<string>();

    // Helper: mark ids as shown and return filtered list
    const collect = (list: Task[]) => {
      list.forEach((t) => shown.add(t.id));
      return list;
    };

    const overdue = collect(
      active
        .filter((t) => t.dueDate && isBefore(startOfDay(new Date(`${t.dueDate}T00:00:00`)), today))
        .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1)
          || new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    );

    const todayList = collect(
      active
        .filter((t) => !shown.has(t.id) && t.dueDate && isToday(new Date(`${t.dueDate}T00:00:00`)))
        .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1))
    );

    const highPriority = collect(
      active.filter((t) => !shown.has(t.id) && t.priority === "high").slice(0, 3)
    );

    const inProgress = collect(
      active.filter((t) => !shown.has(t.id) && t.status === "in-progress").slice(0, 3)
    );

    const upcoming = active
      .filter((t) => !shown.has(t.id) && t.dueDate && isAfter(startOfDay(new Date(`${t.dueDate}T00:00:00`)), today))
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 5);

    return [
      {
        icon: <AlertTriangle size={13} color="#EF4444" />,
        label: "Overdue",
        color: "#EF4444",
        tasks: overdue,
        getSubtitle: (t) =>
          `${t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d") : ""} ${t.dueTime ? `at ${t.dueTime}` : ""} · Overdue`,
      },
      {
        icon: <CalendarIcon size={13} color="#3B82F6" />,
        label: "Due Today",
        color: "#3B82F6",
        tasks: todayList,
        getSubtitle: (t) => (t.dueTime ? `Today at ${t.dueTime}` : "Due today"),
      },
      {
        icon: <Flame size={13} color="#F97316" />,
        label: "High Priority",
        color: "#F97316",
        tasks: highPriority,
        getSubtitle: (t) =>
          t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy")
            : t.status === "in-progress" ? "In progress" : "To do",
      },
      {
        icon: <Clock size={13} color="#F59E0B" />,
        label: "In Progress",
        color: "#F59E0B",
        tasks: inProgress,
        getSubtitle: (t) =>
          t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy") : "Working on it",
      },
      {
        icon: <CalendarIcon size={13} color="#6B7280" />,
        label: "Coming Up",
        color: "#6B7280",
        tasks: upcoming,
        getSubtitle: (t) =>
          `${t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy") : ""} ${t.dueTime ? `at ${t.dueTime}` : ""}`,
      },
    ];
  }, [tasks]);

  // ── Quick-complete (uses DataContext's updateTask — fixes direct supabase call) ──
  const quickComplete = async (taskId: string) => {
    await updateTask(taskId, { status: "done" });
  };

  const recentNotes = notes.slice(0, 5);

  // ── Render ───────────────────────────────────────────
  return (
    <div className="max-w-[1240px] mx-auto w-full animate-[fadeInUp_0.5s_ease_both]">

      <DashboardGreeting />

      {/* Stats grid */}
      <StatsGrid
        totalTasks={stats.total}
        inProgress={stats.inProgress}
        completed={stats.done}
        totalNotes={stats.notes}
      />

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <QuickActions />
      </div>

      {/* Two-column: Task Focus + Recent Notes */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pb-12">
        <TaskFocus sections={taskSections} onQuickComplete={quickComplete} />
        <RecentNotes notes={recentNotes} />
      </div>

    </div>
  );
}
