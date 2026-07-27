"use client";

import React from "react";
import { Project, Task } from "@/types";
import { Calendar, CheckCircle2, Clock, Edit2, Trash2, Layers } from "lucide-react";
import { format } from "date-fns";

interface ProjectCardProps {
  project: Project;
  tasks: Task[];
  onEdit: (project: Project) => void;
  onDelete: (projectId: string) => void;
  onSelect: (project: Project) => void;
  isSelected?: boolean;
}

const STATUS_BADGES = {
  active: { label: "Active", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  planning: { label: "Planning", bg: "bg-blue-50 text-blue-700 border-blue-200" },
  completed: { label: "Completed", bg: "bg-purple-50 text-purple-700 border-purple-200" },
  on_hold: { label: "On Hold", bg: "bg-amber-50 text-amber-700 border-amber-200" },
};

export default function ProjectCard({
  project,
  tasks,
  onEdit,
  onDelete,
  onSelect,
  isSelected,
}: ProjectCardProps) {
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter((t) => t.status === "done").length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const statusBadge = STATUS_BADGES[project.status] || STATUS_BADGES.active;

  return (
    <div
      onClick={() => onSelect(project)}
      className={`group relative bg-white border rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:shadow-lg ${
        isSelected
          ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-md bg-emerald-50/10"
          : "border-slate-200/90 hover:border-emerald-300"
      }`}
    >
      {/* Top Header Row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
            style={{ backgroundColor: project.color || "#10B981" }}
          />
          <div>
            <h4 className="font-extrabold text-slate-900 text-base leading-snug group-hover:text-emerald-600 transition-colors">
              {project.name}
            </h4>
            <span
              className={`inline-block mt-1 px-2.5 py-0.5 text-[10px] font-bold border rounded-full ${statusBadge.bg}`}
            >
              {statusBadge.label}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(project);
            }}
            title="Edit Project"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Delete project "${project.name}"?`)) {
                onDelete(project.id);
              }
            }}
            title="Delete Project"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed font-normal">
          {project.description}
        </p>
      )}

      {/* Progress Bar & Task Counts */}
      <div className="space-y-2 my-4">
        <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
          <span className="flex items-center gap-1.5 text-slate-700">
            <Layers size={13} className="text-emerald-600" />
            {completedTasks} of {totalTasks} tasks done
          </span>
          <span className="font-extrabold text-emerald-600">{progress}%</span>
        </div>
        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/50">
          <div
            className="h-full rounded-full transition-all duration-500 bg-emerald-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Footer Timeline Dates */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px] text-slate-500 font-medium">
        <span className="flex items-center gap-1 text-slate-500">
          <Calendar size={12} className="text-emerald-600" />
          {format(new Date(project.startDate), "MMM d")}
          {project.endDate ? ` - ${format(new Date(project.endDate), "MMM d, yyyy")}` : ""}
        </span>
        <span className="flex items-center gap-1 font-bold text-slate-700">
          <CheckCircle2 size={12} className="text-emerald-500" />
          {totalTasks - completedTasks} active
        </span>
      </div>
    </div>
  );
}
