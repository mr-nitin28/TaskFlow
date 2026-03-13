"use client";

import { useMemo } from "react";
import {
    CheckSquare, FileText, Clock, TrendingUp, Plus, ArrowRight,
    Sparkles, Zap, Bell, Calendar as CalendarIcon,
    Circle, CheckCircle2, AlertTriangle, Flame, Lightbulb
} from "lucide-react";
import { format, isToday, isBefore, isAfter, startOfDay } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";
import { Task, Note } from "@/types";
import { useData } from "@/context/DataContext";
import { useRouter } from "next/navigation";
import "./dashboard.css";

// ── Helpers ────────────────────────────────────────────
const priorityConfig: Record<string, { label: string; color: string; bg: string }> = {
    low: { label: "Low", color: "#22c55e", bg: "#f0fdf4" },
    medium: { label: "Medium", color: "#f59e0b", bg: "#fffbeb" },
    high: { label: "High", color: "#ef4444", bg: "#fef2f2" },
};

function getNoteAccent(color: string): string {
    const map: Record<string, string> = {
        "#ffffff": "#cbd5e1", "#fef3c7": "#f59e0b", "#dbeafe": "#3b82f6",
        "#dcfce7": "#10b981", "#fce7f3": "#ec4899", "#ede9fe": "#8b5cf6", "#ffedd5": "#f97316",
    };
    return map[color] || "#a855f7";
}

function parseNotePreview(content: string): string {
    if (!content) return "";
    try {
        const parsed = JSON.parse(content);
        if (parsed && typeof parsed === "object" && "text" in parsed) {
            return (parsed.text || "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().slice(0, 120);
        }
    } catch { /* old text format */ }
    return content.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().slice(0, 120);
}

const PRI_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

// Motivational quotes
const QUOTES = [
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
    { text: "Small steps every day lead to big results.", author: "Anonymous" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
    { text: "Productivity is never an accident. It is always the result of commitment.", author: "Paul J. Meyer" },
    { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
];

// ── Framer Motion Variants ─────────────────────────────
const containerVariants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.08 } },
};

const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] as const } },
};

const listItemVariants = {
    hidden: { opacity: 0, x: -12 },
    show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
};

export default function DashboardPage() {
    const { user } = useAuth();
    const router = useRouter();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();
    const { tasks, notes, loading, setTasks, saveTasksToLocal } = useData();

    // Pick today's motivational quote (stable per day)
    const dailyQuote = useMemo(() => {
        const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
        return QUOTES[dayOfYear % QUOTES.length];
    }, []);

    // Stats
    const stats = {
        tasks: tasks.length,
        progress: tasks.filter((x: Task) => x.status === "in-progress").length,
        done: tasks.filter((x: Task) => x.status === "done").length,
        notes: notes.length,
    };

    const completionPct = stats.tasks > 0 ? Math.round((stats.done / stats.tasks) * 100) : 0;

    // Quick-complete a task from the dashboard
    const quickComplete = async (taskId: string) => {
        const task = tasks.find((t) => t.id === taskId);
        if (!task) return;

        setTasks(tasks.map((t) => t.id === taskId ? { ...t, status: "done" } : t));

        if (user) {
            await supabase.from("tasks").update({ status: "done" }).eq("id", taskId);
        } else {
            const updated = tasks.map((t) => t.id === taskId ? { ...t, status: "done" as const } : t);
            saveTasksToLocal(updated);
        }
    };

    // ── Data processing ──────────────────────────────────
    const today = startOfDay(new Date());
    const activeTasks = tasks.filter((t: Task) => t.status !== "done");
    const shownIds = new Set<string>();

    const overdueTasks = activeTasks
        .filter((t: Task) => t.dueDate && isBefore(startOfDay(new Date(`${t.dueDate} T00:00:00`)), today))
        .sort((a: Task, b: Task) => (PRI_ORDER[a.priority] ?? 1) - (PRI_ORDER[b.priority] ?? 1) || new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
    overdueTasks.forEach((t: Task) => shownIds.add(t.id));

    const todayTasks = activeTasks
        .filter((t: Task) => !shownIds.has(t.id) && t.dueDate && isToday(new Date(`${t.dueDate} T00:00:00`)))
        .sort((a: Task, b: Task) => (PRI_ORDER[a.priority] ?? 1) - (PRI_ORDER[b.priority] ?? 1));
    todayTasks.forEach((t: Task) => shownIds.add(t.id));

    const highPriorityTasks = activeTasks
        .filter((t: Task) => !shownIds.has(t.id) && t.priority === "high")
        .slice(0, 3);
    highPriorityTasks.forEach((t: Task) => shownIds.add(t.id));

    const inProgressTasks = activeTasks
        .filter((t: Task) => !shownIds.has(t.id) && t.status === "in-progress")
        .slice(0, 3);
    inProgressTasks.forEach((t: Task) => shownIds.add(t.id));

    const upcomingTasks = activeTasks
        .filter((t: Task) => !shownIds.has(t.id) && t.dueDate && isAfter(startOfDay(new Date(`${t.dueDate} T00:00:00`)), today))
        .sort((a: Task, b: Task) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
        .slice(0, 5);

    const recentNotes = notes.slice(0, 5);
    const hasTaskContent = overdueTasks.length + todayTasks.length + highPriorityTasks.length + inProgressTasks.length + upcomingTasks.length > 0;

    // Greeting
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

    // ── Render helpers ────────────────────────────────────
    const renderTaskItem = (task: any, accentColor: string, subtitle: string) => {
        const pi = priorityConfig[task.priority] || priorityConfig.medium;
        return (
            <motion.div
                key={task.id}
                variants={listItemVariants}
                className="task-item"
                style={{ borderLeft: `3px solid ${accentColor}` }}
            >
                <button
                    onClick={(e) => { e.preventDefault(); quickComplete(task.id); }}
                    className="task-check-btn"
                    title="Mark as done"
                    aria-label={`Complete task: ${task.title}`}
                >
                    <Circle size={18} color={accentColor} />
                </button>

                <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="task-title">{task.title}</div>
                    <div className="task-subtitle">{subtitle}</div>
                </div>

                <span
                    className="task-priority-badge"
                    style={{
                        background: pi.bg,
                        color: pi.color,
                        border: `1px solid ${pi.color}20`,
                    }}
                >
                    {pi.label}
                </span>

                <Link href="/dashboard/tasks" className="task-arrow" aria-label="Go to tasks">
                    <ArrowRight size={15} />
                </Link>
            </motion.div>
        );
    };

    const renderSectionHeader = (icon: React.ReactNode, label: string, count: number, color: string) => (
        <div className="task-section-header">
            <div className="task-section-icon" style={{ background: `${color}18` }}>
                {icon}
            </div>
            <span className="task-section-label" style={{ color }}>{label}</span>
            <span className="task-section-count">{count}</span>
        </div>
    );

    // Progress ring calculations
    const circumference = 2 * Math.PI * 40; // radius = 40
    const strokeOffset = circumference - (completionPct / 100) * circumference;

    return (
        <div className="dash-container">

            {/* ── Notification Banner ────────────────────── */}
            <AnimatePresence>
                {(overdueTasks.length > 0 || todayTasks.length > 0) && (
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        layout
                        className={`notif-banner ${overdueTasks.length > 0 ? "notif-banner--overdue" : "notif-banner--today"}`}
                    >
                        <div className={`notif-icon ${overdueTasks.length > 0 ? "notif-icon--overdue" : "notif-icon--today"}`}>
                            <Bell size={19} color="#fff" />
                        </div>
                        <div>
                            <div className={`notif-title ${overdueTasks.length > 0 ? "notif-title--overdue" : "notif-title--today"}`}>
                                {overdueTasks.length > 0
                                    ? `You have ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""}!`
                                    : `You have ${todayTasks.length} task${todayTasks.length > 1 ? "s" : ""} due today.`}
                            </div>
                            <div className={`notif-sub ${overdueTasks.length > 0 ? "notif-sub--overdue" : "notif-sub--today"}`}>
                                {overdueTasks.length > 0 && todayTasks.length > 0
                                    ? `Plus ${todayTasks.length} due today. Let's get to work!`
                                    : "Stay on top of your schedule."}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Greeting ────────────────────────────────── */}
            <div className="greeting-section">
                <h1 className="greeting-title">
                    {greeting},&nbsp;
                    <span className="gradient-text">{user ? user.user_metadata?.display_name || "there" : "Guest"}!</span>
                </h1>
                <p className="greeting-sub">
                    {user ? "Here's your productivity overview for today." : "Start working right away — sign up anytime to save your data."}
                </p>
            </div>

            {/* ── Guest Banner ────────────────────────────── */}
            {!user && (
                <div className="guest-banner">
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div className="guest-banner-icon">
                            <Zap size={21} color="#fff" />
                        </div>
                        <div>
                            <p style={{ fontWeight: 700, fontSize: 15, color: "#1e2330" }}>Welcome to TaskFlow!</p>
                            <p style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>Your data is stored locally. Create an account to sync everywhere.</p>
                        </div>
                    </div>
                    <Link href="/signup" className="guest-banner-cta">
                        Create Free Account <ArrowRight size={15} />
                    </Link>
                </div>
            )}

            {/* ── Productivity Progress Ring ─────────────── */}
            {stats.tasks > 0 && (
                <div className="progress-ring-container">
                    <svg className="progress-ring-svg" viewBox="0 0 100 100">
                        <defs>
                            <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#4f6ef7" />
                                <stop offset="100%" stopColor="#06b6d4" />
                            </linearGradient>
                        </defs>
                        <circle className="progress-ring-bg" cx="50" cy="50" r="40" />
                        <circle
                            className="progress-ring-fg"
                            cx="50" cy="50" r="40"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeOffset}
                        />
                        <text className="progress-ring-text" x="50" y="50" textAnchor="middle" dominantBaseline="central">
                            {completionPct}%
                        </text>
                    </svg>
                    <div className="progress-info">
                        <div className="progress-label">Completion Rate</div>
                        <div className="progress-detail">
                            {stats.done} of {stats.tasks} tasks completed · {stats.progress} in progress
                        </div>
                    </div>
                </div>
            )}

            {/* ── Stats Grid ─────────────────────────────── */}
            <motion.div
                className="stats-grid"
                variants={containerVariants}
                initial="hidden"
                animate="show"
            >
                {[
                    { icon: CheckSquare, label: "Total Tasks", value: stats.tasks, theme: "tasks" },
                    { icon: Clock, label: "In Progress", value: stats.progress, theme: "progress" },
                    { icon: TrendingUp, label: "Completed", value: stats.done, theme: "done" },
                    { icon: FileText, label: "Notes", value: stats.notes, theme: "notes" },
                ].map((c) => (
                    <motion.div
                        key={c.label}
                        variants={cardVariants}
                        className={`stat-card stat-card--${c.theme}`}
                    >
                        <div className="stat-card-inner">
                            <div>
                                <div className="stat-label">{c.label}</div>
                                <div className="stat-value">{c.value}</div>
                            </div>
                            <div className="stat-icon-box">
                                <c.icon size={isMobile ? 18 : 22} color="#fff" />
                            </div>
                        </div>
                    </motion.div>
                ))}
            </motion.div>

            {/* ── Quick Actions ───────────────────────────── */}
            <motion.div
                style={{ marginBottom: isMobile ? 24 : 32 }}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.45 }}
            >
                <div className="section-header">
                    <div className="section-header-icon" style={{ background: "linear-gradient(135deg, #4f6ef7, #6366f1)" }}>
                        <Sparkles size={17} color="#fff" />
                    </div>
                    <h2 className="section-header-title">Quick Actions</h2>
                </div>
                <div className="qa-grid">
                    <Link href="/dashboard/tasks" style={{ textDecoration: "none" }}>
                        <div className="qa-card qa-card--task">
                            <div className="qa-icon-box qa-icon-box--task">
                                <Plus size={22} color="#fff" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div className="qa-title">New Task</div>
                                <div className="qa-desc">Create and track a new task</div>
                            </div>
                            <ArrowRight size={18} className="qa-arrow" />
                        </div>
                    </Link>
                    <Link href="/dashboard/notes" style={{ textDecoration: "none" }}>
                        <div className="qa-card qa-card--note">
                            <div className="qa-icon-box qa-icon-box--note">
                                <FileText size={22} color="#fff" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div className="qa-title">New Note</div>
                                <div className="qa-desc">Write a quick note or idea</div>
                            </div>
                            <ArrowRight size={18} className="qa-arrow" />
                        </div>
                    </Link>
                </div>
            </motion.div>

            {/* ── Roadmap: two-column grid ────────────────── */}
            <div className="roadmap-grid">

                {/* ── Left: Task Focus ────────────────────── */}
                <motion.div
                    className="content-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.5 }}
                >
                    <div className="content-card-header">
                        <div className="section-header" style={{ marginBottom: 0 }}>
                            <div className="section-header-icon" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                                <CalendarIcon size={17} color="#fff" />
                            </div>
                            <h2 className="section-header-title">Task Focus</h2>
                        </div>
                        <Link href="/dashboard/tasks" className="content-card-link" style={{ color: "#4f6ef7" }}>
                            View all <ArrowRight size={13} />
                        </Link>
                    </div>

                    {!hasTaskContent ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">
                                <CheckCircle2 size={24} color="#c8ccd8" />
                            </div>
                            <p className="empty-state-title">All clear!</p>
                            <p className="empty-state-sub">No active tasks right now.</p>
                        </div>
                    ) : (
                        <AnimatePresence>
                            <motion.div
                                style={{ display: "flex", flexDirection: "column", gap: 14 }}
                                variants={containerVariants}
                                initial="hidden"
                                animate="show"
                            >
                                {/* Overdue */}
                                {overdueTasks.length > 0 && (
                                    <div>
                                        {renderSectionHeader(
                                            <AlertTriangle size={13} color="#ef4444" />,
                                            "Overdue", overdueTasks.length, "#ef4444"
                                        )}
                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                            {overdueTasks.map((t: Task) => renderTaskItem(t, "#ef4444",
                                                `${t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d") : ""} ${t.dueTime ? `at ${t.dueTime}` : ""} · Overdue`
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Due Today */}
                                {todayTasks.length > 0 && (
                                    <div>
                                        {renderSectionHeader(
                                            <CalendarIcon size={13} color="#3b82f6" />,
                                            "Due Today", todayTasks.length, "#3b82f6"
                                        )}
                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                            {todayTasks.map((t: Task) => renderTaskItem(t, "#3b82f6",
                                                t.dueTime ? `Today at ${t.dueTime}` : "Due today"
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* High Priority */}
                                {highPriorityTasks.length > 0 && (
                                    <div>
                                        {renderSectionHeader(
                                            <Flame size={13} color="#f97316" />,
                                            "High Priority", highPriorityTasks.length, "#f97316"
                                        )}
                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                            {highPriorityTasks.map((t: Task) => renderTaskItem(t, "#f97316",
                                                t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy") : (t.status === "in-progress" ? "In progress" : "To do")
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* In Progress */}
                                {inProgressTasks.length > 0 && (
                                    <div>
                                        {renderSectionHeader(
                                            <Clock size={13} color="#f59e0b" />,
                                            "In Progress", inProgressTasks.length, "#f59e0b"
                                        )}
                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                            {inProgressTasks.map((t: Task) => renderTaskItem(t, "#f59e0b",
                                                t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy") : "Working on it"
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Upcoming */}
                                {upcomingTasks.length > 0 && (
                                    <div>
                                        {renderSectionHeader(
                                            <CalendarIcon size={13} color="#6b7280" />,
                                            "Coming Up", upcomingTasks.length, "#6b7280"
                                        )}
                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                            {upcomingTasks.map((t: Task) => renderTaskItem(t, "#cbd5e1",
                                                `${t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy") : ""} ${t.dueTime ? `at ${t.dueTime}` : ""}`
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    )}
                </motion.div>

                {/* ── Right: Recent Notes ─────────────────── */}
                <motion.div
                    className="content-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                >
                    <div className="content-card-header">
                        <div className="section-header" style={{ marginBottom: 0 }}>
                            <div className="section-header-icon" style={{ background: "linear-gradient(135deg, #a855f7, #9333ea)" }}>
                                <FileText size={17} color="#fff" />
                            </div>
                            <h2 className="section-header-title">Recent Notes</h2>
                        </div>
                        <Link href="/dashboard/notes" className="content-card-link" style={{ color: "#a855f7" }}>
                            View all <ArrowRight size={13} />
                        </Link>
                    </div>

                    {recentNotes.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">
                                <FileText size={24} color="#c8ccd8" />
                            </div>
                            <p className="empty-state-title">No notes yet</p>
                            <p className="empty-state-sub">Capture your first idea!</p>
                        </div>
                    ) : (
                        <motion.div
                            style={{ display: "flex", flexDirection: "column", gap: 8 }}
                            variants={containerVariants}
                            initial="hidden"
                            animate="show"
                        >
                            {recentNotes.map((note: Note) => {
                                const preview = parseNotePreview(note.content);
                                const accent = getNoteAccent(note.color);
                                return (
                                    <motion.div key={note.id} variants={listItemVariants}>
                                        <Link href="/dashboard/notes" className="note-item" style={{ borderLeft: `3px solid ${accent}` }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                                                <div className="note-title">{note.title}</div>
                                                <ArrowRight size={14} className="note-arrow" style={{ marginTop: 2 }} />
                                            </div>
                                            {preview && <div className="note-preview">{preview}</div>}
                                            <div className="note-date">
                                                {note.updatedAt ? format(new Date(note.updatedAt), "MMM d, h:mm a") : ""}
                                            </div>
                                        </Link>
                                    </motion.div>
                                );
                            })}
                        </motion.div>
                    )}
                </motion.div>
            </div>

            {/* ── Motivational Quote ─────────────────────── */}
            <motion.div
                className="motivation-card"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.65, duration: 0.5 }}
            >
                <div className="motivation-icon">
                    <Lightbulb size={20} color="#fff" />
                </div>
                <div className="motivation-text">
                    <strong>&ldquo;{dailyQuote.text}&rdquo;</strong>
                    <span style={{ display: "block", marginTop: 4, fontSize: 12, opacity: 0.75 }}>
                        — {dailyQuote.author}
                    </span>
                </div>
            </motion.div>
        </div>
    );
}
