"use client";

import { Trash2, Calendar, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Task } from "@/types";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "@/lib/constants";
import Badge from "@/components/ui/Badge";

interface TaskCardProps {
  task: Task;
  isSelected: boolean;
  onSelect: (task: Task) => void;
  onCycleStatus: (task: Task) => void;
  onDelete: (id: string) => void;
}

export default function TaskCard({ task, isSelected, onSelect, onCycleStatus, onDelete }: TaskCardProps) {
  const si = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.todo;
  const pi = PRIORITY_CONFIG[task.priority] ?? PRIORITY_CONFIG.medium;
  const StatusIcon = si.icon;
  const isOverdue = !!(task.dueDate && task.status !== "done" && new Date(`${task.dueDate}T${task.dueTime || "23:59"}`) < new Date());

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -2, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01)" }}
      onClick={() => onSelect(task)}
      className={`
        group relative flex flex-col justify-between rounded-xl bg-white border cursor-pointer
        p-5 md:p-6 w-full transition-all duration-200 overflow-hidden
        shadow-sm hover:shadow-md min-h-[160px]
      `}
      style={{
        borderTopColor: isSelected ? "#111827" : (pi.color + "40"),
        borderRightColor: isSelected ? "#111827" : (pi.color + "40"),
        borderBottomColor: isSelected ? "#111827" : (pi.color + "40"),
        borderLeftWidth: "4px",
        borderLeftColor: isSelected ? "#111827" : pi.color,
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
              className={`text-[17px] font-bold truncate leading-tight tracking-tight mb-1.5
                ${task.status === "done" ? "text-gray-400 line-through" : "text-[#1e293b]"}
              `}
            >
              {task.title}
            </h4>
            
            {/* Description */}
            {task.description && (
              <p className="text-[14px] text-gray-500 line-clamp-2 leading-relaxed">
                {task.description}
              </p>
            )}
          </div>
        </div>

        {/* Right Side: Stacked Priority Badge */}
        <div className="flex flex-col items-end shrink-0 pl-2">
          <div 
            className="flex flex-col items-center justify-center px-3 py-1.5 rounded-full min-w-[70px]"
            style={{ backgroundColor: pi.color + "15" }}
          >
            <span className="text-[9px] font-bold leading-[1.2] tracking-wider uppercase" style={{ color: pi.color }}>
              {pi.label}
            </span>
            <span className="text-[9px] font-bold leading-[1.2] tracking-wider uppercase" style={{ color: pi.color }}>
              PRIORITY
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Footer: Dates & Avatars */}
      <div className="flex items-center justify-between mt-6 pt-1">
        {/* Dates */}
        <div className={`flex items-center gap-4 text-xs font-semibold ${isOverdue ? "text-red-600" : "text-gray-500"}`}>
          {(task.dueDate) && (
            <div className="flex items-center gap-1.5">
              <Calendar size={14} strokeWidth={2.5} className="text-gray-400" />
              <span>{format(new Date(`${task.dueDate}T00:00:00`), "MMM dd, yyyy")}</span>
            </div>
          )}
          {(task.dueTime) && (
            <div className="flex items-center gap-1.5">
              {/* Using Clock-style SVG since Calendar is already imported but Clock isn't mapped above */}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span>{task.dueTime}</span>
            </div>
          )}
          {/* Delete Icon (shows on hover) */}
          <button
            className="opacity-100 md:opacity-0 md:group-hover:opacity-100 ml-1 size-7 flex items-center justify-center rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all focus:outline-none"
            onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
            title="Delete task"
            aria-label="Delete task"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Mock Avatars */}
        <div className="flex items-center -space-x-1.5">
          <div className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center overflow-hidden bg-secondary-100 text-[10px] font-bold text-secondary-600 z-10">
            JD
          </div>
          <div className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center overflow-hidden bg-primary-100 text-[10px] font-bold text-primary-600 z-0">
            MR
          </div>
        </div>
      </div>
    </motion.div>
  );
}
