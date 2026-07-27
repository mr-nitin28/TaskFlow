"use client";

import React, { useMemo } from "react";
import { Project, Task, TeamMember } from "@/types";
import { format, addDays, startOfDay, isSameDay } from "date-fns";
import { Calendar as CalendarIcon, CheckCircle2, Clock, User as UserIcon } from "lucide-react";

interface ProjectTimelineViewProps {
  project: Project;
  tasks: Task[];
  members: TeamMember[];
  onTaskClick?: (task: Task) => void;
}

export default function ProjectTimelineView({
  project,
  tasks,
  members,
  onTaskClick,
}: ProjectTimelineViewProps) {
  const projectTasks = useMemo(() => {
    return tasks.filter((t) => t.projectId === project.id);
  }, [tasks, project]);

  // Generate a 14-day timeline window starting from project.startDate or today
  const timelineDays = useMemo(() => {
    const start = startOfDay(new Date(project.startDate || new Date()));
    return Array.from({ length: 14 }).map((_, i) => addDays(start, i));
  }, [project.startDate]);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: project.color || "#10B981" }} />
            {project.name} — Timeline Roadmap
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Visual task scheduling across timeline days ({timelineDays.length} day view)
          </p>
        </div>
      </div>

      {/* Grid Timeline Container */}
      <div className="overflow-x-auto">
        <div className="min-w-[850px]">
          {/* Days Header */}
          <div className="grid grid-cols-15 border-b border-slate-100 pb-3 text-xs font-bold text-slate-600">
            <div className="col-span-4 pl-2 text-slate-700">Task & Assignee</div>
            <div className="col-span-11 grid grid-cols-14 gap-1 text-center">
              {timelineDays.map((day, idx) => (
                <div
                  key={idx}
                  className={`py-1 rounded-xl transition-all ${
                    isSameDay(day, new Date())
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-300 font-extrabold shadow-xs"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">{format(day, "EEE")}</div>
                  <div className="text-xs font-bold text-slate-800">{format(day, "d")}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Task Rows */}
          <div className="divide-y divide-slate-100 py-1">
            {projectTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 font-medium">
                No tasks assigned to this project yet. Create tasks and link them to {project.name}.
              </div>
            ) : (
              projectTasks.map((task) => {
                const assignedMember = members.find((m) => m.userId === task.assignedTo);
                const taskDueDate = task.dueDate ? new Date(`${task.dueDate}T00:00:00`) : null;

                return (
                  <div
                    key={task.id}
                    onClick={() => onTaskClick?.(task)}
                    className="grid grid-cols-15 items-center py-3 hover:bg-emerald-50/20 rounded-xl px-2 transition-colors cursor-pointer"
                  >
                    {/* Left Column: Task Name & Assignee */}
                    <div className="col-span-4 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            task.status === "done"
                              ? "bg-emerald-500"
                              : task.status === "in-progress"
                              ? "bg-amber-500"
                              : "bg-slate-400"
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {task.title}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 mt-0.5 flex items-center gap-1 font-medium">
                        <UserIcon size={11} className="text-emerald-600" />
                        {assignedMember?.profile?.displayName || "Unassigned"}
                      </div>
                    </div>

                    {/* Right 14 Day Timeline Grid */}
                    <div className="col-span-11 grid grid-cols-14 gap-1 items-center">
                      {timelineDays.map((day, idx) => {
                        const isDueDay = taskDueDate ? isSameDay(day, taskDueDate) : false;

                        return (
                          <div key={idx} className="h-7 flex items-center justify-center">
                            {isDueDay ? (
                              <div
                                title={`Due on ${format(day, "MMM d")}`}
                                className="w-full h-5.5 rounded-lg flex items-center justify-center text-[10px] font-extrabold text-white bg-emerald-500 shadow-xs animate-pulse"
                              >
                                Due
                              </div>
                            ) : (
                              <div className="w-full h-1 bg-slate-100 rounded-full" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
