"use client";

import { Edit3, X, Loader2, Trash2, Calendar, Clock, Repeat, ArrowUpDown } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Task } from "@/types";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "@/lib/constants";
import Button from "@/components/ui/Button";
import { useData } from "@/context/DataContext";
import { useEffect, useState } from "react";
import { TeamMember } from "@/types";

const inputCls = "w-full rounded-xl border border-border-default bg-surface px-3.5 py-2.5 text-sm font-medium text-text-primary outline-none transition-colors focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500/10";
const labelCls = "block text-xs font-bold text-text-muted uppercase tracking-wider mb-2";
const iconCls = "absolute left-3 top-1/2 -translate-y-1/2 text-text-muted";

interface TaskDetailPanelProps {
  task: Task;
  saving: boolean;
  isMobile: boolean;
  onUpdate: (task: Task, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export default function TaskDetailPanel({ task, saving, isMobile, onUpdate, onDelete, onClose }: TaskDetailPanelProps) {
  const { teams, fetchTeamMembers } = useData();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  useEffect(() => {
    if (task.teamId) {
      fetchTeamMembers(task.teamId).then(setTeamMembers);
    } else {
      setTeamMembers([]);
    }
  }, [task.teamId, fetchTeamMembers]);

  return (
    <motion.div
      initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 20 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      className={isMobile ? "fixed inset-0 z-[100] flex flex-col justify-end bg-black/40" : "sticky top-5"}
      onClick={isMobile ? onClose : undefined}
    >
      <div
        className={`
          rounded-2xl border border-border-default bg-surface overflow-hidden flex flex-col
          shadow-[0_1px_4px_rgba(0,0,0,0.04),0_4px_14px_rgba(0,0,0,0.03)]
          ${isMobile ? "rounded-b-none max-h-[92dvh]" : ""}
        `}
        onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-4 bg-surface-raised border-b border-border-default shrink-0">
          <div className="flex items-center gap-1.5">
            <Edit3 size={15} className="text-secondary-500" />
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Edit Task</span>
          </div>
          <div className="flex items-center gap-1.5">
            {saving && (
              <span className="flex items-center gap-1 text-xs font-semibold text-secondary-500">
                <Loader2 size={11} className="animate-spin" /> Saving
              </span>
            )}
            <button onClick={onClose} className="flex items-center justify-center p-1.5 rounded-lg border border-border-default bg-surface cursor-pointer text-text-muted hover:text-text-primary transition-colors">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ── Body ── */}
        <div className={`flex flex-col gap-5 p-4 sm:p-5 overflow-y-auto ${isMobile ? "max-h-[calc(92dvh-140px)]" : "max-h-[calc(100dvh-260px)]"}`}>
          {/* Title */}
          <div>
            <label className={labelCls}>Title</label>
            <input
              className={`${inputCls} text-lg font-bold`}
              value={task.title}
              onChange={(e) => onUpdate(task, { title: e.target.value })}
            />
          </div>

          {/* Status buttons */}
          <div>
            <label className={labelCls}>Status</label>
            <div className="flex gap-2">
              {(Object.entries(STATUS_CONFIG) as [string, (typeof STATUS_CONFIG)[keyof typeof STATUS_CONFIG]][]).map(([key, cfg]) => {
                const Icon = cfg.icon;
                const active = task.status === key;
                return (
                  <button
                    key={key}
                    onClick={() => onUpdate(task, { status: key as Task["status"] })}
                    className={`
                      flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl cursor-pointer text-xs
                      transition-all duration-200 whitespace-nowrap
                      ${active
                        ? "font-bold border-2"
                        : "font-medium border-[1.5px] border-border-default bg-surface-raised text-text-muted"
                      }
                    `}
                    style={active ? { background: cfg.bg, color: cfg.color, borderColor: cfg.color } : undefined}
                  >
                    <Icon size={14} fill={active && key === "done" ? cfg.color : "none"} />
                    {key === "in-progress" ? "Active" : cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority buttons */}
          <div>
            <label className={labelCls}>Priority</label>
            <div className="flex gap-2">
              {(Object.entries(PRIORITY_CONFIG) as [string, (typeof PRIORITY_CONFIG)[keyof typeof PRIORITY_CONFIG]][]).map(([key, cfg]) => {
                const active = task.priority === key;
                return (
                  <button
                    key={key}
                    onClick={() => onUpdate(task, { priority: key as Task["priority"] })}
                    className={`
                      flex-1 flex items-center justify-center py-2.5 rounded-xl cursor-pointer text-xs
                      transition-all duration-200
                      ${active
                        ? "font-bold border-2"
                        : "font-medium border-[1.5px] border-border-default bg-surface-raised text-text-muted"
                      }
                    `}
                    style={active ? { background: `${cfg.color}12`, color: cfg.color, borderColor: cfg.color } : undefined}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Due Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Due Date</label>
              <div className="relative">
                <Calendar size={13} className={iconCls} />
                <input type="date" className={`${inputCls} pl-9`} value={task.dueDate || ""} onChange={(e) => onUpdate(task, { dueDate: e.target.value || undefined })} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Due Time</label>
              <div className="relative">
                <Clock size={13} className={iconCls} />
                <input type="time" className={`${inputCls} pl-9`} value={task.dueTime || ""} onChange={(e) => onUpdate(task, { dueTime: e.target.value || undefined })} />
              </div>
            </div>
          </div>

          {/* Team & Assignee */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Team / Workspace</label>
              <div className="relative">
                <select
                  className={`${inputCls} cursor-pointer appearance-none`}
                  value={task.teamId || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdate(task, { teamId: val || undefined, assignedTo: undefined });
                  }}
                >
                  <option value="">👤 Personal (No Team)</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      👥 {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Assignee</label>
              <div className="relative">
                <select
                  className={`${inputCls} cursor-pointer appearance-none`}
                  value={task.assignedTo || ""}
                  disabled={!task.teamId}
                  onChange={(e) => onUpdate(task, { assignedTo: e.target.value || undefined })}
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      👤 {m.profile?.displayName || m.profile?.email || "Team Member"}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Recurrence (only when due date set) */}
          {task.dueDate && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
              <label className={labelCls}>Recurrence</label>
              <div className="relative">
                <Repeat size={13} className={iconCls} />
                <select
                  className={`${inputCls} pl-9 cursor-pointer appearance-none`}
                  value={task.recurrence || "none"}
                  onChange={(e) => onUpdate(task, { recurrence: e.target.value as Task["recurrence"] })}
                >
                  <option value="none">Does not repeat</option>
                  <option value="daily">Daily</option>
                  <option value="weekdays">Weekdays (Mon-Fri)</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
            </motion.div>
          )}

          {/* Description */}
          <div>
            <label className={labelCls}>Description</label>
            <textarea
              className={`${inputCls} min-h-[100px] resize-y leading-relaxed`}
              placeholder="Add details, notes, or context..."
              value={task.description || ""}
              onChange={(e) => onUpdate(task, { description: e.target.value })}
            />
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between flex-wrap gap-2 px-5 py-3.5 bg-surface-raised border-t border-border-default shrink-0">
          <div className="text-[11px] text-text-muted leading-relaxed">
            <div>Created {format(new Date(task.createdAt), "MMM d, yyyy")}</div>
            <div>Updated {format(new Date(task.updatedAt), "MMM d, yyyy 'at' h:mm a")}</div>
          </div>
          <Button variant="destructive" size="sm" icon={<Trash2 size={13} />} onClick={() => onDelete(task.id)}>
            Delete
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
