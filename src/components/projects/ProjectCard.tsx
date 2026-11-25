"use client";

import React from "react";
import { Project, Task } from "@/types";
import { Calendar, Edit2, Trash2, Layers, ArrowUpRight, Play, Bug, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import { useData } from "@/context/DataContext";

interface ProjectCardProps {
  project: Project;
  tasks: Task[];
  onEdit: (project: Project) => void;
  onDelete: (projectId: string) => void;
  onSelect: (project: Project) => void;
  isSelected?: boolean;
}

const STATUS_BADGES = {
  active: { label: "Active", bg: "bg-plum-50 text-[#5D1C6A] border-purple-200" },
  planning: { label: "Planning", bg: "bg-[#FFF1D3] text-[#5D1C6A] border-cream-300" },
  completed: { label: "Completed", bg: "bg-[#FDF2F8] text-[#CA5995] border-pink-200" },
  on_hold: { label: "On Hold", bg: "bg-rose-50 text-rose-700 border-rose-200" },
};

export default function ProjectCard({
  project,
  tasks,
  onEdit,
  onDelete,
  onSelect,
  isSelected,
}: ProjectCardProps) {
  const { testCases, bugs, risks } = useData();
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter((t) => t.status === "done").length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const caseCount = testCases.filter((tc) => tc.projectId === project.id).length;
  const openBugsCount = bugs.filter((b) => b.projectId === project.id && b.resolutionStatus !== "closed").length;
  const openRisksCount = risks.filter((r) => r.projectId === project.id && r.status !== "closed").length;

  const statusBadge = STATUS_BADGES[project.status] || STATUS_BADGES.active;

  return (
    <div
      onClick={() => onSelect(project)}
      className={`group relative bg-white border rounded-3xl p-5 cursor-pointer transition-all duration-200 hover:shadow-md ${
        isSelected
          ? "border-[#5D1C6A] ring-2 ring-[#5D1C6A]/20 shadow-sm bg-plum-50/20"
          : "border-border-default hover:border-[#CA5995]"
      }`}
    >
      {/* Top Header Row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
            style={{ backgroundColor: project.color || "#5D1C6A" }}
          />
          <div>
            <h4 className="font-black text-[#2D0A35] text-base leading-snug group-hover:text-[#5D1C6A] transition-colors">
              {project.name}
            </h4>
            <span
              className={`inline-block mt-1 px-2.5 py-0.5 text-[10px] font-bold border rounded-full ${statusBadge.bg}`}
            >
              {statusBadge.label}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(project);
            }}
            className="p-1.5 text-slate-400 hover:text-[#5D1C6A] hover:bg-plum-50 rounded-xl transition-colors cursor-pointer"
            title="Edit Project"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(project.id);
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
            title="Delete Project"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <p className="text-xs text-text-secondary font-medium line-clamp-2 mb-4 leading-relaxed">
          {project.description}
        </p>
      )}

      {/* Progress Bar */}
      <div className="space-y-1.5 mb-4">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-text-secondary flex items-center gap-1">
            <Layers size={13} className="text-[#CA5995]" /> Deliverables
          </span>
          <span className="font-black text-[#2D0A35]">
            {completedTasks}/{totalTasks} ({progress}%)
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-surface-sunken overflow-hidden">
          <div
            className="h-full bg-linear-to-r from-[#5D1C6A] to-[#CA5995] transition-all duration-500 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* QA & Reliability Mini Badges */}
      <div className="flex flex-wrap items-center gap-2 mb-3.5 pt-1">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-[#5D1C6A] border border-purple-200">
          <Play size={10} /> {caseCount} Tests
        </span>

        {openBugsCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            <Bug size={10} /> {openBugsCount} Open Bug{openBugsCount > 1 ? "s" : ""}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-50 text-slate-500 border border-slate-200">
            <Bug size={10} /> 0 Bugs
          </span>
        )}

        {openRisksCount > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            <ShieldAlert size={10} /> {openRisksCount} Risk{openRisksCount > 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Footer Dates & Open Link */}
      <div className="flex items-center justify-between text-[11px] text-text-secondary font-semibold pt-3 border-t border-border-default">
        <div className="flex items-center gap-1.5">
          <Calendar size={13} className="text-[#CA5995]" />
          <span>
            {project.startDate
              ? format(new Date(project.startDate), "MMM d")
              : "No start date"}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-bold text-[#5D1C6A] group-hover:text-[#CA5995] transition-colors">
          <span>Open Workspace</span>
          <ArrowUpRight size={13} />
        </div>
      </div>
    </div>
  );
}
