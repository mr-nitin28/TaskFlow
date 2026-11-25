"use client";

import { Trash2, Calendar, AlertTriangle, Folder, Bug } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Task } from "@/types";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "@/lib/constants";
import Badge from "@/components/ui/Badge";
import { useData } from "@/context/DataContext";

interface TaskCardProps {
  task: Task;
  isSelected: boolean;
  onSelect: (task: Task) => void;
  onCycleStatus: (task: Task) => void;
  onDelete: (id: string) => void;
}

export default function TaskCard({ task, isSelected, onSelect, onCycleStatus, onDelete }: TaskCardProps) {
  const { projects, bugs } = useData();
  const si = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.todo;
  const pi = PRIORITY_CONFIG[task.priority] ?? PRIORITY_CONFIG.medium;
  const StatusIcon = si.icon;
  const isOverdue = !!(task.dueDate && task.status !== "done" && new Date(`${task.dueDate}T${task.dueTime || "23:59"}`) < new Date());

  const project = task.projectId ? projects.find((p) => p.id === task.projectId) : null;
  const linkedBug = bugs.find((b) => b.linkedTaskId === task.id || b.id === task.linkedBugId);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -2 }}
      onClick={() => onSelect(task)}
      className={`
        group relative flex flex-col justify-between rounded-3xl bg-white border cursor-pointer
        p-5 md:p-6 w-full transition-all duration-200 overflow-hidden
        shadow-xs hover:shadow-md min-h-40
      `}
      style={{
        borderTopColor: isSelected ? "#5D1C6A" : "#EFE4D6",
        borderRightColor: isSelected ? "#5D1C6A" : "#EFE4D6",
        borderBottomColor: isSelected ? "#5D1C6A" : "#EFE4D6",
        borderLeftWidth: "5px",
        borderLeftColor: isSelected ? "#5D1C6A" : pi.color,
      }}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left Side: Status & Title & Description */}
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          {/* Status icon */}
          <div
            className="shrink-0 mt-0.5 cursor-pointer transition-transform hover:scale-110"
            onClick={(e) => { e.stopPropagation(); onCycleStatus(task); }}
            title={`Click to change status (${si.label})`}
          >
            <StatusIcon size={22} color={si.color} fill={task.status === "done" ? si.color : "none"} strokeWidth={task.status === "done" ? 1.5 : 2} />
          </div>

          <div className="flex-1 min-w-0">
            <h4
              className={`text-[17px] font-black truncate leading-tight tracking-tight mb-1.5
                ${task.status === "done" ? "text-purple-300 line-through" : "text-[#2D0A35]"}
              `}
            >
              {task.title}
            </h4>

            {task.description && (
              <p className="text-xs text-text-secondary font-semibold line-clamp-2 leading-relaxed">
                {task.description}
              </p>
            )}
          </div>
        </div>

        {/* Delete action button */}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
          className="text-slate-300 hover:text-rose-600 transition-colors p-1 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 cursor-pointer"
          title="Delete task"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Footer Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3.5 border-t border-border-default">
        {/* Tags & Due Date */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            label={`${pi.label} Priority`}
            color={pi.color}
            size="sm"
          />

          {task.dueDate && (
            <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              isOverdue ? "bg-rose-100 text-rose-700 border border-rose-200" : "bg-surface-sunken text-[#5D1C6A]"
            }`}>
              {isOverdue ? <AlertTriangle size={12} /> : <Calendar size={12} />}
              {format(new Date(`${task.dueDate}T00:00:00`), "MMM d")}
              {task.dueTime ? ` at ${task.dueTime}` : ""}
            </span>
          )}

          {project && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border border-purple-200 bg-plum-50 text-[#5D1C6A]"
              title={`Project: ${project.name}`}
            >
              <Folder size={11} style={{ color: project.color || "#5D1C6A" }} />
              <span className="truncate max-w-25">{project.name}</span>
            </span>
          )}

          {linkedBug && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700"
              title={`Linked to Bug: ${linkedBug.displayId}`}
            >
              <Bug size={11} />
              <span>{linkedBug.displayId}</span>
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
