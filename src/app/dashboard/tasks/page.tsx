"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
    Plus, Trash2, Search, Loader2, CheckCircle2, Circle, Clock,
    Calendar, Repeat, Sparkles, Edit3, X, ArrowUpDown, AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { Task } from "@/types";
import { useIsMobile, useIsTablet, useIsSmallMobile } from "@/hooks/useMediaQuery";
import { TaskSchema, TaskFormValues } from "@/lib/validations";

// Status and priority display configuration
const statusConfig: Record<string, { label: string; color: string; bg: string; icon: typeof Circle }> = {
    "todo": { label: "To Do", color: "#4f6ef7", bg: "#eef2ff", icon: Circle },
    "in-progress": { label: "In Progress", color: "#f59e0b", bg: "#fffbeb", icon: Clock },
    "done": { label: "Done", color: "#22c55e", bg: "#f0fdf4", icon: CheckCircle2 },
};
const priorityConfig: Record<string, { label: string; color: string; bg: string }> = {
    "low": { label: "Low", color: "#22c55e", bg: "#f0fdf4" },
    "medium": { label: "Medium", color: "#f59e0b", bg: "#fffbeb" },
    "high": { label: "High", color: "#ef4444", bg: "#fef2f2" },
};

type SortOption = "created" | "priority" | "dueDate" | "title";

export default function TasksPage() {
    const { user } = useAuth();
    const isSmallMobile = useIsSmallMobile();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();

    // Get data and mutation fns from context
    const { tasks, loading, createTask, updateTask, updateTaskOptimistic, deleteTask } = useData();

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [sort, setSort] = useState<SortOption>("created");
    const [selected, setSelected] = useState<Task | null>(null);
    const [saving, setSaving] = useState(false);

    // Create form state
    const [showForm, setShowForm] = useState(false);
    
    const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<TaskFormValues>({
        resolver: zodResolver(TaskSchema),
        defaultValues: { title: "", description: "", priority: "medium", status: "todo", dueDate: "", dueTime: "", recurrence: "none" }
    });
    const watchDueDate = watch("dueDate");

    const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);

    // Cleanup auto-save timer on unmount
    useEffect(() => {
        return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
    }, []);

    // Close detail panel if selected task was deleted remotely
    useEffect(() => {
        if (selected && !tasks.some(t => t.id === selected.id)) {
            setSelected(null);
        }
    }, [tasks, selected]);

    // Create a new task
    const onSubmitCreate = async (data: TaskFormValues) => {
        setSaving(true);

        await createTask({
            title: data.title.trim(),
            description: data.description?.trim() || undefined,
            status: data.status, priority: data.priority,
            dueDate: data.dueDate || undefined,
            dueTime: data.dueTime || undefined,
            recurrence: (data.recurrence && data.recurrence !== "none") ? data.recurrence : undefined
        });

        reset();
        setShowForm(false); setSaving(false);
    };

    // Delete a task
    const handleDelete = async (id: string) => {
        await deleteTask(id);
        if (selected?.id === id) setSelected(null);
    };

    // Quick status cycle via icon click (todo → in-progress → done → todo)
    const cycleStatus = (task: Task) => {
        const next = task.status === "todo" ? "in-progress" : task.status === "in-progress" ? "done" : "todo";
        handleUpdateTask(task, { status: next as Task["status"] });
    };

    // Update any task field with debounced auto-save
    const handleUpdateTask = (task: Task, updates: Partial<Task>) => {
        // Optimistically update context
        updateTaskOptimistic(task.id, updates);

        // Optimistically update selected
        setSelected(prev => prev?.id === task.id ? { ...prev, ...updates, updatedAt: new Date() } as Task : prev);

        if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(async () => {
            setSaving(true);
            await updateTask(task.id, updates);
            setSaving(false);
        }, 600);
    };

    // Filter + sort
    const filtered = tasks
        .filter(t => filter === "all" || t.status === filter)
        .filter(t => t.title.toLowerCase().includes(search.toLowerCase()) || t.description?.toLowerCase().includes(search.toLowerCase()));

    const sorted = [...filtered].sort((a, b) => {
        switch (sort) {
            case "priority": {
                const order: Record<string, number> = { high: 0, medium: 1, low: 2 };
                return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
            }
            case "dueDate": {
                if (!a.dueDate && !b.dueDate) return 0;
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
            }
            case "title":
                return a.title.localeCompare(b.title);
            default:
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
    });

    // Stats
    const doneCount = tasks.filter(t => t.status === "done").length;
    const progressPercent = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

    // Shared styles
    const inputStyle: React.CSSProperties = {
        width: "100%", paddingTop: 11, paddingRight: 14, paddingBottom: 11, paddingLeft: 14,
        fontSize: 14, fontWeight: 450,
        border: "1.5px solid #e5e7ee", borderRadius: 12, background: "#ffffff",
        color: "#1e2330", outline: "none", fontFamily: "'Inter', system-ui, sans-serif",
        transition: "border-color 0.2s ease",
    };
    const labelStyle: React.CSSProperties = {
        display: "block", fontSize: 12, fontWeight: 700, color: "#8b919e",
        textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8,
    };
    const cardBase: React.CSSProperties = {
        background: "#ffffff", borderRadius: isSmallMobile ? 10 : isMobile ? 12 : 16,
        boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.03)",
        overflow: "hidden", boxSizing: "border-box" as const,
    };

    // Prevent body scroll when mobile detail panel is open
    useEffect(() => {
        if (isMobile && selected) {
            document.body.style.overflow = "hidden";
            return () => { document.body.style.overflow = ""; };
        }
    }, [isMobile, selected]);

    return (
        <div style={{ maxWidth: (selected && !isMobile) ? 1320 : 920, margin: "0 auto", transition: "max-width 0.3s ease", width: "100%", overflowX: "hidden" }}>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                .task-card .task-delete { opacity: 0; transition: opacity 0.2s ease; }
                .task-card:hover .task-delete { opacity: 1; }
                .task-card:hover .task-delete:hover { color: #ef4444 !important; background: #fef2f2 !important; }
                input:focus, select:focus, textarea:focus { border-color: #4f6ef7 !important; box-shadow: 0 0 0 3px rgba(79,110,247,0.08) !important; }
            `}</style>

            {/* ── Header ───────────────────────────────── */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: isMobile ? "stretch" : "flex-start", marginBottom: isSmallMobile ? 14 : isMobile ? 20 : 28, flexDirection: isMobile ? "column" : "row", gap: isMobile ? 12 : 0 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: isSmallMobile ? 8 : isMobile ? 10 : 12, marginBottom: 6 }}>
                        <div style={{
                            width: isSmallMobile ? 30 : isMobile ? 34 : 42, height: isSmallMobile ? 30 : isMobile ? 34 : 42,
                            borderRadius: isSmallMobile ? 8 : isMobile ? 10 : 14,
                            background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            boxShadow: "0 4px 14px rgba(79,110,247,0.35)", flexShrink: 0,
                        }}>
                            <CheckCircle2 size={isSmallMobile ? 14 : isMobile ? 16 : 20} color="#fff" />
                        </div>
                        <h1 style={{ fontSize: isSmallMobile ? 19 : isMobile ? 22 : 30, fontWeight: 900, color: "#1e2330", letterSpacing: "-0.03em", lineHeight: 1 }}>Tasks</h1>
                    </div>
                    <p style={{ fontSize: isSmallMobile ? 11 : isMobile ? 12 : 13, color: "#8b919e", paddingLeft: isSmallMobile ? 38 : isMobile ? 44 : 54 }}>
                        {tasks.length} total · {doneCount} done · {tasks.filter(t => t.status === "in-progress").length} active
                    </p>

                    {/* Progress bar */}
                    {tasks.length > 0 && (
                        <div style={{ marginTop: 8, paddingLeft: isSmallMobile ? 38 : isMobile ? 44 : 54, maxWidth: isMobile ? "100%" : 280 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                <span style={{ fontSize: isSmallMobile ? 10 : 11, fontWeight: 700, color: "#6b7280" }}>Progress</span>
                                <span style={{ fontSize: isSmallMobile ? 10 : 11, fontWeight: 800, color: progressPercent === 100 ? "#22c55e" : "#4f6ef7" }}>{progressPercent}%</span>
                            </div>
                            <div style={{ width: "100%", height: 6, background: "#e5e7ee", borderRadius: 4, overflow: "hidden" }}>
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progressPercent}%` }}
                                    transition={{ duration: 0.6, ease: "easeOut" }}
                                    style={{
                                        height: "100%", borderRadius: 4,
                                        background: progressPercent === 100 ? "#22c55e" : "linear-gradient(90deg, #4f6ef7, #6366f1)",
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </div>
                <button onClick={() => setShowForm(!showForm)} style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
                    padding: isMobile ? "9px 0" : "12px 24px",
                    borderRadius: isSmallMobile ? 10 : 12, border: "none", cursor: "pointer", fontWeight: 700,
                    fontSize: isSmallMobile ? 12 : isMobile ? 13 : 14, width: isMobile ? "100%" : "auto",
                    background: "linear-gradient(135deg, #4f6ef7, #6366f1)", color: "#fff",
                    boxShadow: "0 4px 14px rgba(79,110,247,0.35)", fontFamily: "'Inter', sans-serif",
                    transition: "all 0.2s ease",
                }}>
                    <Plus size={15} /> New Task
                </button>
            </div>

            {/* ── Guest Banner ────────────────────────────── */}
            {!user && tasks.length > 0 && (
                <div style={{
                    ...cardBase,
                    borderTop: "1.5px solid #e5e7ee", borderRight: "1.5px solid #e5e7ee",
                    borderBottom: "1.5px solid #e5e7ee", borderLeft: "4px solid #4f6ef7",
                    padding: "12px 18px", marginBottom: 18, display: "flex", alignItems: "center", gap: 10,
                }}>
                    <Sparkles size={16} color="#4f6ef7" />
                    <span style={{ fontSize: 13, color: "#6b7280" }}>
                        <a href="/signup" style={{ color: "#4f6ef7", fontWeight: 700, textDecoration: "none" }}>Sign up</a> to save tasks permanently
                    </span>
                </div>
            )}

            {/* ── Create Form ─────────────────────────────── */}
            <AnimatePresence>
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0, height: 0, y: -20 }}
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -20 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        style={{ overflow: "hidden", marginBottom: 22 }}
                    >
                        <div style={{ ...cardBase, border: "1.5px solid #e5e7ee", padding: isMobile ? 18 : 28 }}>
                            <h3 style={{ fontSize: isMobile ? 16 : 18, fontWeight: 800, color: "#1e2330", marginBottom: isMobile ? 18 : 24, display: "flex", alignItems: "center", gap: 10 }}>
                                <Sparkles size={isMobile ? 16 : 20} color="#4f6ef7" /> Create New Task
                            </h3>
                            <form onSubmit={handleSubmit(onSubmitCreate)} style={{ display: "grid", gap: isMobile ? 14 : 18 }}>
                                {/* Title */}
                                <div>
                                    <label style={labelStyle}>Title *</label>
                                    <input
                                        style={{
                                            ...inputStyle,
                                            fontSize: isMobile ? 15 : 16, fontWeight: 600,
                                            padding: isMobile ? "12px 14px" : "13px 16px",
                                            borderColor: errors.title ? "#ef4444" : "#e5e7ee",
                                        }}
                                        placeholder="What needs to be done?"
                                        {...register("title")}
                                        autoFocus
                                    />
                                    {errors.title && <span style={{ fontSize: 11, color: "#ef4444", marginTop: 4, display: "block" }}>{errors.title.message}</span>}
                                </div>

                                {/* Due Date & Time */}
                                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                                    <div>
                                        <label style={labelStyle}>Due Date</label>
                                        <div style={{ position: "relative" }}>
                                            <Calendar size={15} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#8b919e", pointerEvents: "none" }} />
                                            <input
                                                type="date"
                                                style={{ ...inputStyle, paddingLeft: 40 }}
                                                {...register("dueDate")}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Due Time</label>
                                        <div style={{ position: "relative" }}>
                                            <Clock size={15} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#8b919e", pointerEvents: "none" }} />
                                            <input
                                                type="time"
                                                style={{ ...inputStyle, paddingLeft: 40 }}
                                                {...register("dueTime")}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Recurrence — shown when due date is set */}
                                {watchDueDate && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ overflow: "hidden" }}>
                                        <div>
                                            <label style={labelStyle}>Recurrence</label>
                                            <div style={{ position: "relative" }}>
                                                <Repeat size={15} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#8b919e", pointerEvents: "none" }} />
                                                <select
                                                    style={{ ...inputStyle, paddingLeft: 40, cursor: "pointer", appearance: "none" as const }}
                                                    {...register("recurrence")}
                                                >
                                                    <option value="none">Does not repeat</option>
                                                    <option value="daily">Daily</option>
                                                    <option value="weekdays">Weekdays (Mon-Fri)</option>
                                                    <option value="weekly">Weekly</option>
                                                </select>
                                                <ArrowUpDown size={13} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "#b0b5c0", pointerEvents: "none" }} />
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {/* Priority & Status */}
                                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                                    <div>
                                        <label style={labelStyle}>Priority</label>
                                        <div style={{ position: "relative" }}>
                                            <select
                                                style={{ ...inputStyle, cursor: "pointer", appearance: "none" as const }}
                                                {...register("priority")}
                                            >
                                                <option value="low">🟢 Low</option>
                                                <option value="medium">🟡 Medium</option>
                                                <option value="high">🔴 High</option>
                                            </select>
                                            <ArrowUpDown size={13} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "#b0b5c0", pointerEvents: "none" }} />
                                        </div>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Status</label>
                                        <div style={{ position: "relative" }}>
                                            <select
                                                style={{ ...inputStyle, cursor: "pointer", appearance: "none" as const }}
                                                {...register("status")}
                                            >
                                                <option value="todo">⭕ To Do</option>
                                                <option value="in-progress">🕐 In Progress</option>
                                                <option value="done">✅ Done</option>
                                            </select>
                                            <ArrowUpDown size={13} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "#b0b5c0", pointerEvents: "none" }} />
                                        </div>
                                    </div>
                                </div>

                                {/* Description */}
                                <div>
                                    <label style={labelStyle}>Description</label>
                                    <textarea
                                        style={{
                                            ...inputStyle,
                                            minHeight: isMobile ? 80 : 100,
                                            resize: "vertical" as const,
                                            lineHeight: 1.7,
                                        }}
                                        placeholder="Add details, context, or notes..."
                                        {...register("description")}
                                    />
                                </div>

                                {/* Actions */}
                                <div style={{ display: "flex", gap: 10, justifyContent: isMobile ? "stretch" : "flex-end", paddingTop: 8, borderTop: "1px solid #f3f4f6", flexDirection: isMobile ? "column-reverse" : "row" }}>
                                    <button
                                        type="button"
                                        onClick={() => setShowForm(false)}
                                        style={{
                                            padding: "11px 22px", borderRadius: 12,
                                            border: "1.5px solid #e5e7ee", background: "#ffffff",
                                            cursor: "pointer", fontWeight: 600, fontSize: 13,
                                            color: "#5a6170", fontFamily: "'Inter', sans-serif",
                                            transition: "all 0.2s ease",
                                            width: isMobile ? "100%" : "auto",
                                        }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        style={{
                                            padding: "11px 28px", borderRadius: 12,
                                            border: "none", cursor: saving ? "not-allowed" : "pointer",
                                            fontWeight: 700, fontSize: 13,
                                            background: "linear-gradient(135deg, #4f6ef7, #6366f1)",
                                            color: "#fff", fontFamily: "'Inter', sans-serif",
                                            boxShadow: "0 4px 14px rgba(79,110,247,0.3)",
                                            opacity: saving ? 0.6 : 1,
                                            transition: "all 0.2s ease",
                                            width: isMobile ? "100%" : "auto",
                                        }}
                                    >
                                        {saving ? "Creating..." : "Create Task"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Toolbar: Search + Filter + Sort ─────────── */}
            {isMobile ? (
                <div style={{ display: "flex", flexDirection: "column", gap: isSmallMobile ? 6 : 8, marginBottom: isSmallMobile ? 10 : 14 }}>
                    {/* Search - full width */}
                    <div style={{ position: "relative" }}>
                        <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                        <input style={{ ...inputStyle, paddingTop: isSmallMobile ? 8 : 10, paddingRight: isSmallMobile ? 10 : 14, paddingBottom: isSmallMobile ? 8 : 10, paddingLeft: isSmallMobile ? 32 : 38, fontSize: 13, borderRadius: isSmallMobile ? 9 : 12 }} placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                    {/* Filter tabs - full width row */}
                    <div style={{ display: "flex", gap: 2, background: "#f7f8fb", padding: isSmallMobile ? 2 : 3, borderRadius: isSmallMobile ? 8 : 9, border: "1.5px solid #e5e7ee" }}>
                        {[
                            { v: "all", l: "All" },
                            { v: "todo", l: isSmallMobile ? "Todo" : "To Do" },
                            { v: "in-progress", l: isSmallMobile ? "Active" : "Active" },
                            { v: "done", l: "Done" },
                        ].map(f => (
                            <button key={f.v} onClick={() => setFilter(f.v)} style={{
                                padding: isSmallMobile ? "5px 0" : "6px 0", borderRadius: isSmallMobile ? 6 : 7,
                                border: "none", cursor: "pointer",
                                fontSize: isSmallMobile ? 11 : 12, fontWeight: filter === f.v ? 700 : 500,
                                fontFamily: "'Inter', sans-serif", flex: 1,
                                background: filter === f.v ? "#ffffff" : "transparent",
                                color: filter === f.v ? "#4f6ef7" : "#8b919e",
                                boxShadow: filter === f.v ? "0 1px 4px rgba(0,0,0,0.06)" : "none",
                                transition: "all 150ms ease", whiteSpace: "nowrap",
                            }}>{f.l}</button>
                        ))}
                    </div>
                    {/* Sort - full width on small mobile, inline on regular mobile */}
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                        <ArrowUpDown size={12} style={{ position: "absolute", left: 10, color: "#8b919e", pointerEvents: "none", zIndex: 1 }} />
                        <select
                            value={sort} onChange={e => setSort(e.target.value as SortOption)}
                            style={{ ...inputStyle, paddingTop: isSmallMobile ? 7 : 8, paddingRight: 10, paddingBottom: isSmallMobile ? 7 : 8, paddingLeft: isSmallMobile ? 28 : 30, fontSize: isSmallMobile ? 11 : 12, cursor: "pointer", appearance: "none", borderRadius: isSmallMobile ? 8 : 10 }}
                        >
                            <option value="created">Sort: Newest First</option>
                            <option value="priority">Sort: Priority</option>
                            <option value="dueDate">Sort: Due Date</option>
                            <option value="title">Sort: A-Z</option>
                        </select>
                    </div>
                </div>
            ) : (
                <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center", flexWrap: "wrap" }}>
                    <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 280 }}>
                        <Search size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                        <input style={{ ...inputStyle, paddingLeft: 38, fontSize: 13 }} placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                    <div style={{ display: "flex", gap: 4, background: "#f7f8fb", padding: 4, borderRadius: 10, border: "1.5px solid #e5e7ee" }}>
                        {[
                            { v: "all", l: "All" },
                            { v: "todo", l: "To Do" },
                            { v: "in-progress", l: "Active" },
                            { v: "done", l: "Done" },
                        ].map(f => (
                            <button key={f.v} onClick={() => setFilter(f.v)} style={{
                                padding: "7px 14px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13,
                                fontWeight: filter === f.v ? 700 : 500, fontFamily: "'Inter', sans-serif",
                                background: filter === f.v ? "#ffffff" : "transparent",
                                color: filter === f.v ? "#4f6ef7" : "#8b919e",
                                boxShadow: filter === f.v ? "0 1px 4px rgba(0,0,0,0.06)" : "none",
                                transition: "all 150ms ease",
                            }}>{f.l}</button>
                        ))}
                    </div>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                        <ArrowUpDown size={14} style={{ position: "absolute", left: 12, color: "#8b919e", pointerEvents: "none" }} />
                        <select
                            value={sort} onChange={e => setSort(e.target.value as SortOption)}
                            style={{ ...inputStyle, width: "auto", paddingLeft: 34, paddingRight: 14, fontSize: 13, cursor: "pointer", appearance: "none", minWidth: 140 }}
                        >
                            <option value="created">Newest First</option>
                            <option value="priority">Priority</option>
                            <option value="dueDate">Due Date</option>
                            <option value="title">Name (A-Z)</option>
                        </select>
                    </div>
                </div>
            )}

            {/* ── Content Area ────────────────────────── */}
            {loading ? (
                <div style={{ textAlign: "center", padding: isSmallMobile ? 50 : 80 }}>
                    <Loader2 size={isSmallMobile ? 28 : 36} color="#4f6ef7" style={{ animation: "spin 0.8s linear infinite" }} />
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: (selected && !isMobile && !isTablet) ? "400px 1fr" : "1fr", gap: isSmallMobile ? 10 : isMobile ? 14 : 24, alignItems: "start" }}>

                    {/* ── Task List ───────────────── */}
                    <div style={{ display: "flex", flexDirection: "column", gap: isSmallMobile ? 6 : isMobile ? 8 : 10 }}>
                        {sorted.length === 0 ? (
                            <div style={{ ...cardBase, border: "1.5px solid #e5e7ee", padding: isSmallMobile ? "30px 14px" : isMobile ? "40px 20px" : "56px 24px", textAlign: "center" }}>
                                <div style={{ width: isSmallMobile ? 40 : isMobile ? 48 : 56, height: isSmallMobile ? 40 : isMobile ? 48 : 56, borderRadius: isSmallMobile ? 12 : 16, margin: "0 auto 12px", background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid #e5e7ee" }}>
                                    <CheckCircle2 size={isSmallMobile ? 18 : isMobile ? 20 : 24} color="#c8ccd8" />
                                </div>
                                <p style={{ fontSize: isSmallMobile ? 13 : isMobile ? 14 : 15, fontWeight: 600, color: "#5a6170" }}>No tasks found</p>
                                <p style={{ fontSize: isSmallMobile ? 11 : 13, color: "#8b919e", marginTop: 4 }}>Create your first task to get started!</p>
                            </div>
                        ) : (
                            sorted.map(task => {
                                const pi = priorityConfig[task.priority] || priorityConfig.medium;
                                const si = statusConfig[task.status] || statusConfig.todo;
                                const StatusIcon = si.icon;
                                const isSelected = selected?.id === task.id;
                                const isOverdue = !!(task.dueDate && task.status !== "done" && new Date(`${task.dueDate}T${task.dueTime || "23:59"}`) < new Date());

                                return (
                                    <motion.div
                                        key={task.id}
                                        layout
                                        className="task-card"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        whileHover={isMobile ? undefined : { boxShadow: "0 2px 12px rgba(79,110,247,0.08), 0 1px 4px rgba(0,0,0,0.04)" }}
                                        onClick={() => setSelected(task)}
                                        style={{
                                            ...cardBase,
                                            borderTop: `1.5px solid ${isSelected ? "#c4b5fd" : "#e5e7ee"}`,
                                            borderRight: `1.5px solid ${isSelected ? "#c4b5fd" : "#e5e7ee"}`,
                                            borderBottom: `1.5px solid ${isSelected ? "#c4b5fd" : "#e5e7ee"}`,
                                            borderLeft: `3.5px solid ${si.color}`,
                                            padding: isSmallMobile ? "10px 10px" : isMobile ? "12px 14px" : "16px 20px",
                                            display: "flex", alignItems: "flex-start", gap: isSmallMobile ? 8 : isMobile ? 10 : 14,
                                            cursor: "pointer",
                                            background: isSelected ? "#f8f7ff" : "#ffffff",
                                            transition: "background 200ms ease, border-color 200ms ease, box-shadow 200ms ease",
                                            width: "100%", boxSizing: "border-box" as const,
                                        }}
                                    >
                                        {/* Status icon – click to cycle */}
                                        <div
                                            style={{ cursor: "pointer", flexShrink: 0, marginTop: isSmallMobile ? 1 : 2 }}
                                            onClick={e => { e.stopPropagation(); cycleStatus(task); }}
                                            title={`Click to change status (${si.label})`}
                                        >
                                            <StatusIcon size={isSmallMobile ? 16 : isMobile ? 18 : 22} color={si.color} fill={task.status === "done" ? si.color : "none"} />
                                        </div>

                                        {/* Title, badge, description, due date */}
                                        <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                                            {/* Title row with inline priority badge */}
                                            <div style={{ display: "flex", alignItems: "center", gap: isSmallMobile ? 4 : 6, maxWidth: "100%" }}>
                                                <div style={{
                                                    fontWeight: 600, fontSize: isSmallMobile ? 12 : isMobile ? 13 : 15,
                                                    color: task.status === "done" ? "#8b919e" : "#1e2330",
                                                    textDecoration: task.status === "done" ? "line-through" : "none",
                                                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                                                    flex: 1, minWidth: 0, lineHeight: 1.3,
                                                }}>{task.title}</div>
                                                <span style={{
                                                    padding: isSmallMobile ? "1px 4px" : isMobile ? "2px 6px" : "4px 10px",
                                                    borderRadius: isSmallMobile ? 4 : isMobile ? 5 : 8,
                                                    fontSize: isSmallMobile ? 8 : isMobile ? 9 : 11, fontWeight: 700,
                                                    background: pi.bg, color: pi.color, border: `1px solid ${pi.color}25`,
                                                    whiteSpace: "nowrap", flexShrink: 0, lineHeight: 1.4,
                                                }}>{pi.label}</span>
                                            </div>
                                            {/* Description - single line truncated */}
                                            {task.description && (
                                                <div style={{
                                                    fontSize: isSmallMobile ? 10 : isMobile ? 11 : 13,
                                                    color: "#8b919e", marginTop: 2,
                                                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                                                    lineHeight: 1.3,
                                                }}>
                                                    {task.description}
                                                </div>
                                            )}
                                            {/* Due date & recurrence - compact on small mobile */}
                                            {(task.dueDate || task.dueTime) && (
                                                <div style={{
                                                    display: "flex", alignItems: "center", gap: isSmallMobile ? 3 : 4,
                                                    marginTop: isSmallMobile ? 3 : isMobile ? 4 : 6,
                                                    fontSize: isSmallMobile ? 9 : isMobile ? 10 : 12, fontWeight: 600,
                                                    color: isOverdue ? "#ef4444" : "#6366f1",
                                                    overflow: "hidden",
                                                }}>
                                                    {isOverdue ? <AlertTriangle size={isSmallMobile ? 9 : isMobile ? 10 : 12} style={{ flexShrink: 0 }} /> : <Calendar size={isSmallMobile ? 9 : isMobile ? 10 : 12} style={{ flexShrink: 0 }} />}
                                                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                        {task.dueDate ? format(new Date(`${task.dueDate}T00:00:00`), isSmallMobile ? "M/d" : isMobile ? "MMM d" : "MMM d, yyyy") : ""}
                                                        {task.dueTime && !isSmallMobile ? ` ${task.dueTime}` : ""}
                                                        {task.recurrence && task.recurrence !== "none" && !isSmallMobile ? ` · ${task.recurrence}` : ""}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Delete — hidden by default, revealed on card hover (desktop only) */}
                                        {!isMobile && (
                                            <button
                                                className="task-delete"
                                                onClick={e => { e.stopPropagation(); handleDelete(task.id); }}
                                                style={{
                                                    width: 32, height: 32, borderRadius: 8, border: "none", cursor: "pointer",
                                                    background: "transparent", color: "#c8ccd8", display: "flex",
                                                    alignItems: "center", justifyContent: "center", flexShrink: 0,
                                                    transition: "color 0.15s ease, background 0.15s ease",
                                                }}
                                                title="Delete task"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </motion.div>
                                );
                            })
                        )}
                    </div>

                    {/* ── Detail / Edit Panel ────────────── */}
                    {selected && (
                        <motion.div
                            initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 20 : 0 }}
                            animate={{ opacity: 1, x: 0, y: 0 }}
                            style={isMobile ? {
                                position: "fixed", inset: 0, zIndex: 100,
                                background: "rgba(0,0,0,0.4)", display: "flex",
                                flexDirection: "column", justifyContent: "flex-end",
                            } : { position: "sticky", top: 20 }}
                            onClick={isMobile ? () => setSelected(null) : undefined}
                        >
                            <div
                                style={{
                                    ...cardBase, border: "1.5px solid #e5e7ee", overflow: "hidden",
                                    ...(isMobile ? {
                                        borderRadius: isSmallMobile ? "16px 16px 0 0" : "20px 20px 0 0",
                                        maxHeight: "92vh",
                                        display: "flex", flexDirection: "column" as const,
                                    } : {}),
                                }}
                                onClick={isMobile ? (e: React.MouseEvent) => e.stopPropagation() : undefined}
                            >

                                {/* Panel header */}
                                <div style={{
                                    padding: isSmallMobile ? "12px 14px" : isMobile ? "14px 18px" : "18px 24px",
                                    background: "#fafbfc", borderBottom: "1px solid #e5e7ee",
                                    display: "flex", justifyContent: "space-between", alignItems: "center",
                                }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                        <Edit3 size={isSmallMobile ? 14 : 16} color="#4f6ef7" />
                                        <span style={{ fontSize: isSmallMobile ? 11 : 12, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>Edit Task</span>
                                    </div>
                                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                        {saving && (
                                            <span style={{ fontSize: isSmallMobile ? 10 : 12, color: "#4f6ef7", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                                                <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} /> Saving
                                            </span>
                                        )}
                                        <button onClick={() => setSelected(null)} style={{
                                            padding: isSmallMobile ? "5px 8px" : "6px 10px", borderRadius: 8,
                                            border: "1.5px solid #e5e7ee",
                                            background: "#fff", cursor: "pointer", color: "#5a6170", display: "flex", alignItems: "center",
                                        }}>
                                            <X size={isSmallMobile ? 14 : 16} />
                                        </button>
                                    </div>
                                </div>

                                {/* Panel body – all editable fields */}
                                <div style={{
                                    padding: isSmallMobile ? 12 : isMobile ? 16 : 24,
                                    display: "flex", flexDirection: "column",
                                    gap: isSmallMobile ? 14 : isMobile ? 16 : 22,
                                    maxHeight: isMobile ? "calc(92vh - 140px)" : "calc(100vh - 260px)",
                                    overflowY: "auto",
                                }}>

                                    {/* Title */}
                                    <div>
                                        <label style={labelStyle}>Title</label>
                                        <input
                                            style={{ ...inputStyle, fontSize: isSmallMobile ? 15 : 18, fontWeight: 700, paddingTop: isSmallMobile ? 10 : 12, paddingRight: isSmallMobile ? 12 : 16, paddingBottom: isSmallMobile ? 10 : 12, paddingLeft: isSmallMobile ? 12 : 16 }}
                                            value={selected.title}
                                            onChange={e => handleUpdateTask(selected, { title: e.target.value })}
                                        />
                                    </div>

                                    {/* Status button group */}
                                    <div>
                                        <label style={labelStyle}>Status</label>
                                        <div style={{ display: "flex", gap: isSmallMobile ? 4 : 8 }}>
                                            {(Object.entries(statusConfig) as [string, typeof statusConfig[string]][]).map(([key, cfg]) => {
                                                const Icon = cfg.icon;
                                                const active = selected.status === key;
                                                return (
                                                    <button
                                                        key={key}
                                                        onClick={() => handleUpdateTask(selected, { status: key as Task["status"] })}
                                                        style={{
                                                            flex: 1, padding: isSmallMobile ? "7px 4px" : "10px 8px",
                                                            borderRadius: isSmallMobile ? 8 : 10, cursor: "pointer",
                                                            display: "flex", alignItems: "center", justifyContent: "center",
                                                            gap: isSmallMobile ? 3 : 6,
                                                            fontSize: isSmallMobile ? 11 : 13, fontWeight: active ? 700 : 500,
                                                            background: active ? cfg.bg : "#f9fafb",
                                                            color: active ? cfg.color : "#8b919e",
                                                            border: active ? `2px solid ${cfg.color}` : "1.5px solid #e5e7ee",
                                                            transition: "all 0.2s ease", fontFamily: "'Inter', sans-serif",
                                                            whiteSpace: "nowrap",
                                                        }}
                                                    >
                                                        <Icon size={isSmallMobile ? 12 : 15} fill={active && key === "done" ? cfg.color : "none"} />
                                                        {isSmallMobile && key === "in-progress" ? "Active" : cfg.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Priority button group */}
                                    <div>
                                        <label style={labelStyle}>Priority</label>
                                        <div style={{ display: "flex", gap: isSmallMobile ? 4 : 8 }}>
                                            {(Object.entries(priorityConfig) as [string, typeof priorityConfig[string]][]).map(([key, cfg]) => {
                                                const active = selected.priority === key;
                                                return (
                                                    <button
                                                        key={key}
                                                        onClick={() => handleUpdateTask(selected, { priority: key as Task["priority"] })}
                                                        style={{
                                                            flex: 1, padding: isSmallMobile ? "7px 4px" : "10px 8px",
                                                            borderRadius: isSmallMobile ? 8 : 10, cursor: "pointer",
                                                            display: "flex", alignItems: "center", justifyContent: "center",
                                                            fontSize: isSmallMobile ? 11 : 13, fontWeight: active ? 700 : 500,
                                                            background: active ? cfg.bg : "#f9fafb",
                                                            color: active ? cfg.color : "#8b919e",
                                                            border: active ? `2px solid ${cfg.color}` : "1.5px solid #e5e7ee",
                                                            transition: "all 0.2s ease", fontFamily: "'Inter', sans-serif",
                                                        }}
                                                    >
                                                        {cfg.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Due Date & Time - side by side even on small mobile */}
                                    <div style={{ display: "grid", gridTemplateColumns: isSmallMobile ? "1fr 1fr" : isMobile ? "1fr" : "1fr 1fr", gap: isSmallMobile ? 8 : 12 }}>
                                        <div>
                                            <label style={labelStyle}>Due Date</label>
                                            <div style={{ position: "relative" }}>
                                                <Calendar size={isSmallMobile ? 12 : 14} style={{ position: "absolute", left: isSmallMobile ? 8 : 12, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                                <input
                                                    type="date" style={{ ...inputStyle, paddingLeft: isSmallMobile ? 26 : 36, ...(isSmallMobile ? { paddingTop: 8, paddingRight: 8, paddingBottom: 8 } : {}) }}
                                                    value={selected.dueDate || ""}
                                                    onChange={e => handleUpdateTask(selected, { dueDate: e.target.value || undefined })}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Due Time</label>
                                            <div style={{ position: "relative" }}>
                                                <Clock size={isSmallMobile ? 12 : 14} style={{ position: "absolute", left: isSmallMobile ? 8 : 12, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                                <input
                                                    type="time" style={{ ...inputStyle, paddingLeft: isSmallMobile ? 26 : 36, ...(isSmallMobile ? { paddingTop: 8, paddingRight: 8, paddingBottom: 8 } : {}) }}
                                                    value={selected.dueTime || ""}
                                                    onChange={e => handleUpdateTask(selected, { dueTime: e.target.value || undefined })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Recurrence – visible only when a due date is set */}
                                    {selected.dueDate && (
                                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ overflow: "hidden" }}>
                                            <div>
                                                <label style={labelStyle}>Recurrence</label>
                                                <div style={{ position: "relative" }}>
                                                    <Repeat size={isSmallMobile ? 12 : 14} style={{ position: "absolute", left: isSmallMobile ? 8 : 12, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                                    <select
                                                        style={{ ...inputStyle, paddingLeft: isSmallMobile ? 26 : 36, cursor: "pointer", appearance: "none" }}
                                                        value={selected.recurrence || "none"}
                                                        onChange={e => handleUpdateTask(selected, { recurrence: e.target.value as Task["recurrence"] })}
                                                    >
                                                        <option value="none">Does not repeat</option>
                                                        <option value="daily">Daily</option>
                                                        <option value="weekdays">Weekdays (Mon-Fri)</option>
                                                        <option value="weekly">Weekly</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* Description */}
                                    <div>
                                        <label style={labelStyle}>Description</label>
                                        <textarea
                                            style={{ ...inputStyle, minHeight: isSmallMobile ? 80 : 120, resize: "vertical", lineHeight: 1.7 }}
                                            placeholder="Add details, notes, or context..."
                                            value={selected.description || ""}
                                            onChange={e => handleUpdateTask(selected, { description: e.target.value })}
                                        />
                                    </div>
                                </div>

                                {/* Panel footer – timestamps + delete */}
                                <div style={{
                                    padding: isSmallMobile ? "10px 12px" : isMobile ? "12px 16px" : "14px 24px",
                                    background: "#fafbfc", borderTop: "1px solid #e5e7ee",
                                    display: "flex", justifyContent: "space-between", alignItems: "center",
                                    flexWrap: "wrap", gap: 8,
                                }}>
                                    <div style={{ fontSize: isSmallMobile ? 9 : 11, color: "#9ca3af", lineHeight: 1.5 }}>
                                        <div>Created {format(new Date(selected.createdAt), isSmallMobile ? "M/d/yy" : "MMM d, yyyy")}</div>
                                        <div>Updated {format(new Date(selected.updatedAt), isSmallMobile ? "M/d/yy h:mma" : "MMM d, yyyy 'at' h:mm a")}</div>
                                    </div>
                                    <button
                                        onClick={() => handleDelete(selected.id)}
                                        style={{
                                            display: "flex", alignItems: "center", gap: isSmallMobile ? 4 : 6,
                                            padding: isSmallMobile ? "6px 10px" : "8px 16px",
                                            borderRadius: isSmallMobile ? 8 : 10, cursor: "pointer",
                                            fontSize: isSmallMobile ? 11 : 13, fontWeight: 600, fontFamily: "'Inter', sans-serif",
                                            background: "#fef2f2", color: "#ef4444", border: "1.5px solid #fecaca",
                                            transition: "all 0.2s ease",
                                        }}
                                    >
                                        <Trash2 size={isSmallMobile ? 12 : 14} /> Delete
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            )}
        </div>
    );
}
