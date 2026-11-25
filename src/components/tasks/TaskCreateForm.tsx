"use client";

import { Calendar, Clock, Repeat, ArrowUpDown, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TaskSchema, TaskFormValues } from "@/lib/validations";
import Button from "@/components/ui/Button";
import { useData } from "@/context/DataContext";
import { useEffect, useState } from "react";
import { TeamMember } from "@/types";

// Shared Tailwind classes for form inputs
const inputCls = "w-full rounded-xl border border-border-default bg-surface px-3.5 py-2.5 text-sm font-medium text-text-primary outline-none transition-colors focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500/10";
const labelCls = "block text-xs font-bold text-text-muted uppercase tracking-wider mb-2";
const selectCls = `${inputCls} cursor-pointer appearance-none`;
const iconCls = "absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none";

interface TaskCreateFormProps {
  visible: boolean;
  saving: boolean;
  defaultProjectId?: string;
  defaultTeamId?: string;
  onSubmit: (data: TaskFormValues) => Promise<void>;
  onCancel: () => void;
}

export default function TaskCreateForm({
  visible,
  saving,
  defaultProjectId,
  defaultTeamId,
  onSubmit,
  onCancel,
}: TaskCreateFormProps) {
  const { teams, projects, fetchTeamMembers } = useData();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(TaskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      status: "todo",
      dueDate: "",
      dueTime: "",
      recurrence: "none",
      teamId: defaultTeamId || "",
      projectId: defaultProjectId || "",
      assignedTo: "",
    },
  });

  const watchDueDate = useWatch({ control, name: "dueDate" });
  const watchTeamId = useWatch({ control, name: "teamId" });

  useEffect(() => {
    if (defaultProjectId) setValue("projectId", defaultProjectId);
    if (defaultTeamId) setValue("teamId", defaultTeamId);
  }, [defaultProjectId, defaultTeamId, setValue]);

  useEffect(() => {
    let active = true;
    if (watchTeamId) {
      fetchTeamMembers(watchTeamId)
        .then((data) => {
          if (active) setTeamMembers(data);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [watchTeamId, fetchTeamMembers]);

  const visibleMembers = watchTeamId ? teamMembers : [];

  // Available projects for the selected team
  const availableProjects = watchTeamId
    ? projects.filter((p) => p.teamId === watchTeamId)
    : [];

  const handleFormSubmit = async (data: TaskFormValues) => {
    await onSubmit({
      ...data,
      teamId: data.teamId || defaultTeamId || undefined,
      projectId: data.projectId || defaultProjectId || undefined,
      assignedTo: data.assignedTo || undefined,
    });
    reset({
      title: "",
      description: "",
      priority: "medium",
      status: "todo",
      dueDate: "",
      dueTime: "",
      recurrence: "none",
      teamId: defaultTeamId || "",
      projectId: defaultProjectId || "",
      assignedTo: "",
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, height: 0, y: -20 }}
          animate={{ opacity: 1, height: "auto", y: 0 }}
          exit={{ opacity: 0, height: 0, y: -20 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="overflow-hidden mb-5"
        >
          <div className="rounded-2xl border border-border-default bg-surface p-5 md:p-7 shadow-sm">
            <h3 className="flex items-center gap-2.5 text-base md:text-lg font-extrabold text-text-primary mb-5">
              <Sparkles size={18} className="text-secondary-500" /> Create New Task
            </h3>

            <form onSubmit={handleSubmit(handleFormSubmit)} className="grid gap-4 md:gap-5">
              {/* Title */}
              <div>
                <label className={labelCls}>Title *</label>
                <input
                  className={`${inputCls} text-base font-semibold ${errors.title ? "border-brand-danger!" : ""}`}
                  placeholder="What needs to be done?"
                  {...register("title")}
                  autoFocus
                />
                {errors.title && <span className="block mt-1 text-[11px] text-brand-danger">{errors.title.message}</span>}
              </div>

              {/* Due Date & Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Due Date</label>
                  <div className="relative">
                    <Calendar size={15} className={iconCls} />
                    <input type="date" className={`${inputCls} pl-10`} {...register("dueDate")} />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Due Time</label>
                  <div className="relative">
                    <Clock size={15} className={iconCls} />
                    <input type="time" className={`${inputCls} pl-10`} {...register("dueTime")} />
                  </div>
                </div>
              </div>

              {/* Team, Project & Assignee Selection */}
              <div className={`grid grid-cols-1 ${defaultProjectId ? "md:grid-cols-2" : "md:grid-cols-3"} gap-3.5`}>
                <div>
                  <label className={labelCls}>Workspace / Team</label>
                  <div className="relative">
                    <select
                      className={selectCls}
                      {...register("teamId")}
                      onChange={(e) => {
                        register("teamId").onChange(e);
                        if (!defaultProjectId) setValue("projectId", "");
                        setValue("assignedTo", "");
                      }}
                      disabled={Boolean(defaultTeamId)}
                    >
                      <option value="">👤 Personal (No Team)</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          👥 {t.name}
                        </option>
                      ))}
                    </select>
                    <ArrowUpDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none" />
                  </div>
                </div>

                {!defaultProjectId && (
                  <div>
                    <label className={labelCls}>Project</label>
                    <div className="relative">
                      <select
                        className={selectCls}
                        {...register("projectId")}
                        disabled={!watchTeamId || availableProjects.length === 0}
                      >
                        <option value="">📁 No Project (General)</option>
                        {availableProjects.map((p) => (
                          <option key={p.id} value={p.id}>
                            📁 {p.name}
                          </option>
                        ))}
                      </select>
                      <ArrowUpDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none" />
                    </div>
                  </div>
                )}

                <div>
                  <label className={labelCls}>Assignee</label>
                  <div className="relative">
                    <select 
                      className={selectCls} 
                      {...register("assignedTo")} 
                      disabled={!watchTeamId}
                    >
                      <option value="">Unassigned</option>
                      {visibleMembers.map((m) => (
                        <option key={m.userId} value={m.userId}>
                          👤 {m.profile?.displayName || m.profile?.email || "Team Member"}
                        </option>
                      ))}
                    </select>
                    <ArrowUpDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Recurrence (visible when due date is set) */}
              {watchDueDate && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                  <label className={labelCls}>Recurrence</label>
                  <div className="relative">
                    <Repeat size={15} className={iconCls} />
                    <select className={`${selectCls} pl-10`} {...register("recurrence")}>
                      <option value="none">Does not repeat</option>
                      <option value="daily">Daily</option>
                      <option value="weekdays">Weekdays (Mon-Fri)</option>
                      <option value="weekly">Weekly</option>
                    </select>
                    <ArrowUpDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none" />
                  </div>
                </motion.div>
              )}

              {/* Priority & Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Priority</label>
                  <div className="relative">
                    <select className={selectCls} {...register("priority")}>
                      <option value="low">🟢 Low</option>
                      <option value="medium">🟡 Medium</option>
                      <option value="high">🔴 High</option>
                    </select>
                    <ArrowUpDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <div className="relative">
                    <select className={selectCls} {...register("status")}>
                      <option value="todo">⭕ To Do</option>
                      <option value="in-progress">🕐 In Progress</option>
                      <option value="done">✅ Done</option>
                    </select>
                    <ArrowUpDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary-300 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  className={`${inputCls} min-h-20 md:min-h-25 resize-y leading-relaxed`}
                  placeholder="Add details, context, or notes..."
                  {...register("description")}
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse md:flex-row gap-2.5 md:justify-end pt-2 border-t border-border-light">
                <Button variant="secondary" size="md" type="button" onClick={onCancel} className="w-full md:w-auto">
                  Cancel
                </Button>
                <Button variant="primary" size="md" type="submit" loading={saving} className="w-full md:w-auto bg-linear-to-r from-secondary-500 to-secondary-600 shadow-md">
                  Create Task
                </Button>
              </div>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
