"use client";

import Link from "next/link";
import { ArrowRight, Circle, Calendar as CalendarIcon, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Task } from "@/types";
import { PRIORITY_CONFIG } from "@/lib/constants";
import Badge from "@/components/ui/Badge";

// ── Types ────────────────────────────────────────────
export interface TaskSection {
  icon: React.ReactNode;
  label: string;
  color: string;
  tasks: Task[];
  getSubtitle: (task: Task) => string;
}

interface TaskFocusProps {
  sections: TaskSection[];
  onQuickComplete: (taskId: string) => void;
}

// ── Animation variants ───────────────────────────────
const containerVariants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const listItemVariants = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
};

// ── Section header ───────────────────────────────────
function SectionHeader({ icon, label, count, color }: { icon: React.ReactNode; label: string; count: number; color: string }) {
  return (
    <div className="flex items-center gap-2 mb-3 mt-4 first:mt-0">
      <div
        className="flex size-6 items-center justify-center rounded-md"
        style={{ background: `${color}15`, color }}
      >
        {icon}
      </div>
      <span className="text-xs font-bold uppercase tracking-wider" style={{ color }}>{label}</span>
      <span className="text-xs font-semibold text-gray-400 ml-auto">{count}</span>
    </div>
  );
}

// ── Single task row ──────────────────────────────────
function TaskItem({
  task,
  subtitle,
  onComplete,
}: {
  task: Task;
  accentColor: string;
  subtitle: string;
  onComplete: (id: string) => void;
}) {
  const pi = PRIORITY_CONFIG[task.priority] ?? PRIORITY_CONFIG.medium;

  return (
    <motion.div
      variants={listItemVariants}
      className="flex items-center gap-3.5 rounded-[12px] bg-white border border-gray-100 px-4 py-3 shadow-[0px_2px_8px_rgba(0,0,0,0.02)] transition-colors hover:shadow-md"
    >
      {/* Quick-complete button */}
      <button
        onClick={(e) => { e.preventDefault(); onComplete(task.id); }}
        className="shrink-0 cursor-pointer bg-transparent border-none p-0 transition-transform hover:scale-110"
        title="Mark as done"
        aria-label={`Complete task: ${task.title}`}
      >
        <Circle size={20} className="text-gray-300 hover:text-emerald-500 transition-colors" />
      </button>

      {/* Title + subtitle */}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-gray-900 truncate">{task.title}</div>
        <div className="text-xs text-gray-400 truncate mt-0.5">{subtitle}</div>
      </div>

      {/* Priority badge */}
      <Badge label={pi.label} color={pi.color} size="sm" />
    </motion.div>
  );
}

// ── Main component ───────────────────────────────────
export default function TaskFocus({ sections, onQuickComplete }: TaskFocusProps) {
  const hasContent = sections.some((s) => s.tasks.length > 0);

  return (
    <motion.div
      className="rounded-[20px] bg-white shadow-[0px_2px_12px_rgba(0,0,0,0.03)] border border-gray-100 overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.5 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-50/50">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Task Focus</h2>
        </div>
        <Link href="/dashboard/tasks" className="flex items-center gap-1 text-sm font-semibold text-secondary-600 no-underline hover:underline">
          View all
        </Link>
      </div>

      {/* Body */}
      <div className="p-6 bg-gray-50/30">
        {!hasContent ? (
          <div className="flex flex-col items-center py-10">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gray-50 border border-gray-100 mb-3">
              <CheckCircle2 size={24} className="text-gray-400" />
            </div>
            <p className="text-sm font-bold text-gray-700">All clear!</p>
            <p className="text-xs text-gray-500 mt-1">No active tasks right now.</p>
          </div>
        ) : (
          <AnimatePresence>
            <motion.div className="flex flex-col gap-4" variants={containerVariants} initial="hidden" animate="show">
              {sections.map((section) => {
                if (section.tasks.length === 0) return null;
                return (
                  <div key={section.label}>
                    <SectionHeader icon={section.icon} label={section.label} count={section.tasks.length} color={section.color} />
                    <div className="flex flex-col gap-2">
                      {section.tasks.map((t) => (
                        <TaskItem
                          key={t.id}
                          task={t}
                          accentColor={section.color}
                          subtitle={section.getSubtitle(t)}
                          onComplete={onQuickComplete}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </motion.div>
  );
}
