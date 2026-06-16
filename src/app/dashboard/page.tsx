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
  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto w-full animate-pulse px-1">
        {/* Greeting Skeleton */}
        <div className="mb-6 md:mb-8 mt-2">
          <div className="h-9 bg-gray-200/80 rounded-xl w-64 mb-3" />
          <div className="h-5 bg-gray-200/80 rounded-lg w-96 max-w-full" />
        </div>

        {/* Stats Grid Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="flex flex-col bg-white rounded-[20px] p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 min-h-[140px] justify-between"
            >
              <div className="flex justify-between items-start">
                <div className="h-4.5 bg-gray-100 rounded-md w-24" />
                <div className="size-7 bg-gray-100 rounded-md" />
              </div>
              <div className="h-10 bg-gray-200/80 rounded-lg w-12" />
            </div>
          ))}
        </div>

        {/* Quick Actions Skeleton */}
        <div className="mb-8">
          <div className="h-6 bg-gray-200/80 rounded-md w-32 mb-3.5" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-center gap-4 rounded-[16px] border border-gray-100 bg-white py-5 px-4 h-[92px] shadow-[0px_2px_12px_rgba(0,0,0,0.03)]"
              >
                <div className="size-12 bg-gray-100 rounded-xl shrink-0" />
                <div className="h-5 bg-gray-200/80 rounded-md w-32" />
              </div>
            ))}
          </div>
        </div>

        {/* Two-Column Panels Skeleton */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pb-12">
          {/* Task Focus Skeleton */}
          <div className="rounded-[20px] bg-white shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden min-h-[400px]">
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-50/50">
              <div className="h-5 bg-gray-200 rounded-md w-28" />
              <div className="h-4 bg-gray-100 rounded-md w-16" />
            </div>
            <div className="p-6 bg-gray-50/30 flex flex-col gap-4">
              <div>
                <div className="flex items-center gap-2 mb-3 mt-1">
                  <div className="size-6 bg-gray-200/70 rounded-md" />
                  <div className="h-3.5 bg-gray-200/70 rounded-md w-24" />
                </div>
                <div className="flex flex-col gap-2">
                  {[...Array(2)].map((_, idx) => (
                    <div key={idx} className="flex items-center gap-3.5 rounded-[12px] bg-white border border-gray-100 px-4 py-3 shadow-sm">
                      <div className="size-5 rounded-full bg-gray-100 border border-gray-200" />
                      <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                        <div className="h-4 bg-gray-200/80 rounded-md w-1/2" />
                        <div className="h-3 bg-gray-100 rounded-md w-1/4" />
                      </div>
                      <div className="h-5 bg-gray-100 rounded-md w-12" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Notes Skeleton */}
          <div className="rounded-[20px] bg-white shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden min-h-[400px]">
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-50/50">
              <div className="h-5 bg-gray-200 rounded-md w-28" />
              <div className="h-4 bg-gray-100 rounded-md w-16" />
            </div>
            <div className="p-6 bg-gray-50/30 flex flex-col gap-3">
              {[...Array(3)].map((_, idx) => (
                <div key={idx} className="rounded-[12px] bg-white border border-gray-100 px-4 py-3.5 shadow-sm flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <div className="h-4 bg-gray-200/80 rounded-md w-1/3" />
                    <div className="size-3.5 bg-gray-100 rounded" />
                  </div>
                  <div className="h-3.5 bg-gray-100 rounded-md w-3/4" />
                  <div className="h-3 bg-gray-100/60 rounded-md w-20 mt-1" />
                </div>
              ))}
              <div className="h-[48px] rounded-[12px] border-2 border-dashed border-gray-200 bg-white" />
            </div>
          </div>
        </div>
      </div>
    );
  }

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
      <div className="mb-8">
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
