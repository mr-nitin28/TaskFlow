"use client";

import { useState, useEffect, useCallback } from "react";
import {
    CheckSquare, FileText, Clock, TrendingUp, Plus, ArrowRight,
    Sparkles, Zap, Bell, Calendar as CalendarIcon,
    Circle, CheckCircle2, AlertTriangle, Flame
} from "lucide-react";
import { format, isToday, isBefore, isAfter, startOfDay } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";

const cardBase: React.CSSProperties = {
    background: "#ffffff", borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.03)",
};

const priorityConfig: Record<string, { label: string; color: string; bg: string }> = {
    low: { label: "Low", color: "#22c55e", bg: "#f0fdf4" },
    medium: { label: "Medium", color: "#f59e0b", bg: "#fffbeb" },
    high: { label: "High", color: "#ef4444", bg: "#fef2f2" },
};

// Map note background color → accent color for left border
function getNoteAccent(color: string): string {
    const map: Record<string, string> = {
        "#ffffff": "#cbd5e1", "#fef3c7": "#f59e0b", "#dbeafe": "#3b82f6",
        "#dcfce7": "#10b981", "#fce7f3": "#ec4899", "#ede9fe": "#8b5cf6", "#ffedd5": "#f97316",
    };
    return map[color] || "#a855f7";
}

// Extract plain-text preview from note content (JSON or HTML)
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

// Priority sort helper (high → medium → low)
const PRI_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

export default function DashboardPage() {
    const { user } = useAuth();
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();
    const [stats, setStats] = useState({ tasks: 0, progress: 0, done: 0, notes: 0 });
    const [allTasks, setAllTasks] = useState<any[]>([]);
    const [allNotes, setAllNotes] = useState<any[]>([]);

    // Fetch all data (tasks + full notes)
    const fetchData = useCallback(async () => {
        if (user) {
            const [t, n] = await Promise.all([
                supabase.from("tasks").select("*").eq("uid", user.id),
                supabase.from("notes").select("*").eq("uid", user.id).order("updated_at", { ascending: false }),
            ]);
            const tasks = (t.data || []).map((x: any) => ({
                ...x, dueDate: x.due_date || x.dueDate, dueTime: x.due_time || x.dueTime,
            }));
            const notes = (n.data || []).map((x: any) => ({
                id: x.id, title: x.title, content: x.content,
                color: x.color || "#ffffff", updatedAt: x.updated_at,
            }));
            setAllTasks(tasks);
            setAllNotes(notes);
            setStats({
                tasks: tasks.length,
                progress: tasks.filter((x: any) => x.status === "in-progress").length,
                done: tasks.filter((x: any) => x.status === "done").length,
                notes: notes.length,
            });
        } else {
            try {
                const tasks = JSON.parse(localStorage.getItem(GUEST_TASKS_KEY) || "[]").map((x: any) => ({
                    ...x, dueDate: x.due_date || x.dueDate, dueTime: x.due_time || x.dueTime,
                }));
                const notes = JSON.parse(localStorage.getItem(GUEST_NOTES_KEY) || "[]").map((x: any) => ({
                    id: x.id, title: x.title, content: x.content,
                    color: x.color || "#ffffff", updatedAt: x.updatedAt || x.updated_at,
                })).sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
                setAllTasks(tasks);
                setAllNotes(notes);
                setStats({
                    tasks: tasks.length,
                    progress: tasks.filter((x: any) => x.status === "in-progress").length,
                    done: tasks.filter((x: any) => x.status === "done").length,
                    notes: notes.length,
                });
            } catch { /* empty */ }
        }
    }, [user]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Quick-complete a task from the dashboard
    const quickComplete = async (taskId: string) => {
        // Optimistic update
        setAllTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: "done" } : t));
        if (user) {
            await supabase.from("tasks").update({ status: "done", updated_at: new Date().toISOString() }).eq("id", taskId);
        } else {
            const raw = JSON.parse(localStorage.getItem(GUEST_TASKS_KEY) || "[]");
            const updated = raw.map((t: any) => t.id === taskId ? { ...t, status: "done", updatedAt: new Date().toISOString() } : t);
            localStorage.setItem(GUEST_TASKS_KEY, JSON.stringify(updated));
        }
        // Refresh stats
        fetchData();
    };

    // ── Data processing ──────────────────────────────────
    const today = startOfDay(new Date());
    const activeTasks = allTasks.filter(t => t.status !== "done");
    const shownIds = new Set<string>();

    // 1. Overdue – due date < today, sorted by priority then oldest first
    const overdueTasks = activeTasks
        .filter(t => t.dueDate && isBefore(startOfDay(new Date(`${t.dueDate}T00:00:00`)), today))
        .sort((a, b) => (PRI_ORDER[a.priority] ?? 1) - (PRI_ORDER[b.priority] ?? 1) || new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    overdueTasks.forEach(t => shownIds.add(t.id));

    // 2. Due Today – sorted by priority then time
    const todayTasks = activeTasks
        .filter(t => !shownIds.has(t.id) && t.dueDate && isToday(new Date(`${t.dueDate}T00:00:00`)))
        .sort((a, b) => (PRI_ORDER[a.priority] ?? 1) - (PRI_ORDER[b.priority] ?? 1));
    todayTasks.forEach(t => shownIds.add(t.id));

    // 3. High Priority – not yet shown, max 3
    const highPriorityTasks = activeTasks
        .filter(t => !shownIds.has(t.id) && t.priority === "high")
        .slice(0, 3);
    highPriorityTasks.forEach(t => shownIds.add(t.id));

    // 4. In Progress – not yet shown, max 3
    const inProgressTasks = activeTasks
        .filter(t => !shownIds.has(t.id) && t.status === "in-progress")
        .slice(0, 3);
    inProgressTasks.forEach(t => shownIds.add(t.id));

    // 5. Upcoming – future due date, not yet shown, max 5
    const upcomingTasks = activeTasks
        .filter(t => !shownIds.has(t.id) && t.dueDate && isAfter(startOfDay(new Date(`${t.dueDate}T00:00:00`)), today))
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
        .slice(0, 5);

    // Recent notes (max 5)
    const recentNotes = allNotes.slice(0, 5);

    const hasTaskContent = overdueTasks.length + todayTasks.length + highPriorityTasks.length + inProgressTasks.length + upcomingTasks.length > 0;

    // ── Greeting ──────────────────────────────────────────
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

    const statCards = [
        { icon: CheckSquare, label: "Total Tasks", value: stats.tasks, color: "#4f6ef7", bg: "linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)", iconBg: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)" },
        { icon: Clock, label: "In Progress", value: stats.progress, color: "#f59e0b", bg: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)", iconBg: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)" },
        { icon: TrendingUp, label: "Completed", value: stats.done, color: "#22c55e", bg: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)", iconBg: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)" },
        { icon: FileText, label: "Notes", value: stats.notes, color: "#a855f7", bg: "linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)", iconBg: "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)" },
    ];

    // ── Render helpers ────────────────────────────────────
    // Render a single task row in the roadmap
    const renderTaskItem = (task: any, accentColor: string, subtitle: string) => {
        const pi = priorityConfig[task.priority] || priorityConfig.medium;
        return (
            <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20, height: 0 }}
                layout
                style={{
                    padding: "12px 16px", background: "#fff", borderRadius: 10,
                    borderTop: "1px solid #f3f4f6", borderRight: "1px solid #f3f4f6",
                    borderBottom: "1px solid #f3f4f6", borderLeft: `3px solid ${accentColor}`,
                    display: "flex", alignItems: "center", gap: 10,
                    transition: "box-shadow 200ms ease",
                }}
            >
                {/* Quick complete button */}
                <div
                    onClick={(e) => { e.preventDefault(); quickComplete(task.id); }}
                    style={{ cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center" }}
                    title="Mark as done"
                >
                    <Circle size={18} color={accentColor} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "#1e2330", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {task.title}
                    </div>
                    <div style={{ fontSize: 12, color: "#8b919e", marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
                        {subtitle}
                    </div>
                </div>

                {/* Priority badge */}
                <span style={{
                    padding: "2px 8px", borderRadius: 6, fontSize: 10, fontWeight: 700,
                    background: pi.bg, color: pi.color, border: `1px solid ${pi.color}20`,
                    whiteSpace: "nowrap", flexShrink: 0,
                }}>{pi.label}</span>

                {/* Arrow link */}
                <Link href="/dashboard/tasks" style={{ color: "#c8ccd8", flexShrink: 0, display: "flex" }}>
                    <ArrowRight size={15} />
                </Link>
            </motion.div>
        );
    };

    // Section header inside the roadmap
    const renderSectionHeader = (icon: React.ReactNode, label: string, count: number, color: string) => (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, marginTop: 4 }}>
            <div style={{
                width: 24, height: 24, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center",
                background: `${color}18`,
            }}>
                {icon}
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color, letterSpacing: "-0.01em" }}>{label}</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", background: "#f3f4f6", padding: "1px 7px", borderRadius: 6 }}>{count}</span>
        </div>
    );

    return (
        <div style={{ maxWidth: 1080, margin: "0 auto", width: "100%" }}>
            {/* ── Notification Banner ────────────────────── */}
            <AnimatePresence>
                {(overdueTasks.length > 0 || todayTasks.length > 0) && (
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} layout style={{
                        ...cardBase, border: "1.5px solid transparent", padding: "16px 20px", marginBottom: 20,
                        background: overdueTasks.length > 0 ? "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)" : "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
                        borderColor: overdueTasks.length > 0 ? "#fca5a5" : "#bfdbfe",
                        display: "flex", alignItems: "center", gap: 14,
                    }}>
                        <div style={{
                            width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                            background: overdueTasks.length > 0 ? "#ef4444" : "#3b82f6",
                            boxShadow: `0 4px 14px ${overdueTasks.length > 0 ? "rgba(239,68,68,0.3)" : "rgba(59,130,246,0.3)"}`,
                        }}>
                            <Bell size={18} color="#fff" />
                        </div>
                        <div>
                            <div style={{ fontWeight: 800, fontSize: 16, color: overdueTasks.length > 0 ? "#991b1b" : "#1e40af" }}>
                                {overdueTasks.length > 0
                                    ? `You have ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""}!`
                                    : `You have ${todayTasks.length} task${todayTasks.length > 1 ? "s" : ""} due today.`}
                            </div>
                            <div style={{ fontSize: 13, color: overdueTasks.length > 0 ? "#b91c1c" : "#1d4ed8", marginTop: 2 }}>
                                {overdueTasks.length > 0 && todayTasks.length > 0
                                    ? `Plus ${todayTasks.length} due today. Let's get to work!`
                                    : "Stay on top of your schedule."}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Greeting ────────────────────────────────── */}
            <div style={{ marginBottom: isMobile ? 20 : 28 }}>
                <h1 style={{ fontSize: isMobile ? 22 : 30, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em", lineHeight: 1.3 }}>
                    {greeting},&nbsp;
                    <span className="gradient-text">{user ? user.user_metadata?.display_name || "there" : "Guest"}!</span>
                </h1>
                <p style={{ fontSize: isMobile ? 13 : 15, color: "#6b7280", marginTop: 6 }}>
                    {user ? "Here's your productivity overview for today." : "Start working right away — sign up anytime to save your data."}
                </p>
            </div>

            {/* ── Guest Banner ────────────────────────────── */}
            {!user && (
                <div style={{
                    ...cardBase, border: "1.5px solid #d8d5f0",
                    padding: isMobile ? "16px" : "18px 24px", marginBottom: isMobile ? 20 : 28,
                    background: "linear-gradient(135deg, #eef2ff 0%, #f3eeff 100%)",
                    display: "flex", alignItems: isMobile ? "flex-start" : "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap", gap: 14,
                    flexDirection: isMobile ? "column" : "row",
                }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{
                            width: 44, height: 44, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                            background: "linear-gradient(135deg, #4f6ef7, #a855f7)", boxShadow: "0 4px 14px rgba(79,110,247,0.3)",
                        }}>
                            <Zap size={20} color="#fff" />
                        </div>
                        <div>
                            <p style={{ fontWeight: 700, fontSize: 15, color: "#1e2330" }}>Welcome to TaskFlow!</p>
                            <p style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>Your data is stored locally. Create an account to sync everywhere.</p>
                        </div>
                    </div>
                    <Link href="/signup" style={{
                        display: "inline-flex", alignItems: "center", gap: 7, padding: "11px 24px", borderRadius: 12,
                        fontWeight: 700, fontSize: 14, color: "#fff", textDecoration: "none",
                        background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)",
                        boxShadow: "0 4px 14px rgba(79,110,247,0.35)",
                    }}>
                        Create Free Account <ArrowRight size={15} />
                    </Link>
                </div>
            )}

            {/* ── Stats Grid ─────────────────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : isTablet ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: isMobile ? 10 : 16, marginBottom: isMobile ? 24 : 32 }}>
                {statCards.map(c => (
                    <div key={c.label} style={{
                        ...cardBase, border: `1.5px solid ${c.color}20`, padding: isMobile ? "16px 14px" : "22px 20px", background: c.bg,
                        transition: "transform 200ms ease, box-shadow 200ms ease",
                    }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div>
                                <div style={{ fontSize: isMobile ? 10 : 11, fontWeight: 700, color: "#8b919e", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: isMobile ? 6 : 8 }}>{c.label}</div>
                                <div style={{ fontSize: isMobile ? 26 : 36, fontWeight: 800, color: "#1e2330", lineHeight: 1, letterSpacing: "-0.02em" }}>{c.value}</div>
                            </div>
                            <div style={{
                                width: isMobile ? 36 : 46, height: isMobile ? 36 : 46, borderRadius: isMobile ? 10 : 14, background: c.iconBg,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                boxShadow: `0 4px 14px ${c.color}40`,
                            }}>
                                <c.icon size={isMobile ? 17 : 22} color="#fff" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Quick Actions ───────────────────────────── */}
            <div style={{ marginBottom: isMobile ? 24 : 32 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 18 }}>
                    <div style={{
                        width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
                        background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)",
                    }}>
                        <Sparkles size={16} color="#fff" />
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.01em" }}>Quick Actions</h2>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 10 : 16 }}>
                    {[
                        { icon: Plus, label: "New Task", desc: "Create and track a new task", href: "/dashboard/tasks", color: "#4f6ef7", iconBg: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)" },
                        { icon: FileText, label: "New Note", desc: "Write a quick note or idea", href: "/dashboard/notes", color: "#a855f7", iconBg: "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)" },
                    ].map(a => (
                        <Link key={a.label} href={a.href} style={{ textDecoration: "none" }}>
                            <div style={{
                                ...cardBase, border: "1.5px solid #e5e7ee", padding: "20px 22px",
                                display: "flex", alignItems: "center", gap: 16,
                                cursor: "pointer", transition: "all 200ms ease",
                            }}>
                                <div style={{
                                    width: 50, height: 50, borderRadius: 14, background: a.iconBg, flexShrink: 0,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    boxShadow: `0 4px 14px ${a.color}30`,
                                }}>
                                    <a.icon size={22} color="#fff" />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 700, fontSize: 16, color: "#1e2330" }}>{a.label}</div>
                                    <div style={{ fontSize: 13, color: "#8b919e", marginTop: 3 }}>{a.desc}</div>
                                </div>
                                <ArrowRight size={18} color="#c8ccd8" />
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* ── Roadmap: two-column grid ────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: isTablet ? "1fr" : "1fr 1fr", gap: isMobile ? 16 : 20, alignItems: "start" }}>

                {/* ── Left: Task Focus ────────────────────── */}
                <div style={{ ...cardBase, border: "1.5px solid #e5e7ee", padding: "24px 22px", overflow: "hidden" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                            <div style={{
                                width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
                                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                            }}>
                                <CalendarIcon size={16} color="#fff" />
                            </div>
                            <h2 style={{ fontSize: 17, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.01em" }}>Task Focus</h2>
                        </div>
                        <Link href="/dashboard/tasks" style={{ fontSize: 12, fontWeight: 600, color: "#4f6ef7", textDecoration: "none" }}>
                            View all →
                        </Link>
                    </div>

                    {!hasTaskContent ? (
                        <div style={{ textAlign: "center", padding: "36px 0" }}>
                            <div style={{
                                width: 52, height: 52, borderRadius: 14, margin: "0 auto 14px",
                                background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center",
                                border: "1.5px solid #e5e7ee",
                            }}>
                                <CheckCircle2 size={22} color="#c8ccd8" />
                            </div>
                            <p style={{ fontSize: 14, fontWeight: 600, color: "#5a6170" }}>All clear!</p>
                            <p style={{ fontSize: 12, color: "#8b919e", marginTop: 4 }}>No active tasks right now.</p>
                        </div>
                    ) : (
                        <AnimatePresence>
                            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                                {/* Overdue */}
                                {overdueTasks.length > 0 && (
                                    <div>
                                        {renderSectionHeader(
                                            <AlertTriangle size={13} color="#ef4444" />,
                                            "Overdue", overdueTasks.length, "#ef4444"
                                        )}
                                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                            {overdueTasks.map(t => renderTaskItem(t, "#ef4444",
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
                                            {todayTasks.map(t => renderTaskItem(t, "#3b82f6",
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
                                            {highPriorityTasks.map(t => renderTaskItem(t, "#f97316",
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
                                            {inProgressTasks.map(t => renderTaskItem(t, "#f59e0b",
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
                                            {upcomingTasks.map(t => renderTaskItem(t, "#cbd5e1",
                                                `${t.dueDate ? format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy") : ""} ${t.dueTime ? `at ${t.dueTime}` : ""}`
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </AnimatePresence>
                    )}
                </div>

                {/* ── Right: Recent Notes ─────────────────── */}
                <div style={{ ...cardBase, border: "1.5px solid #e5e7ee", padding: "24px 22px", overflow: "hidden" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                            <div style={{
                                width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
                                background: "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)",
                            }}>
                                <FileText size={16} color="#fff" />
                            </div>
                            <h2 style={{ fontSize: 17, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.01em" }}>Recent Notes</h2>
                        </div>
                        <Link href="/dashboard/notes" style={{ fontSize: 12, fontWeight: 600, color: "#a855f7", textDecoration: "none" }}>
                            View all →
                        </Link>
                    </div>

                    {recentNotes.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "36px 0" }}>
                            <div style={{
                                width: 52, height: 52, borderRadius: 14, margin: "0 auto 14px",
                                background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center",
                                border: "1.5px solid #e5e7ee",
                            }}>
                                <FileText size={22} color="#c8ccd8" />
                            </div>
                            <p style={{ fontSize: 14, fontWeight: 600, color: "#5a6170" }}>No notes yet</p>
                            <p style={{ fontSize: 12, color: "#8b919e", marginTop: 4 }}>Capture your first idea!</p>
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {recentNotes.map(note => {
                                const preview = parseNotePreview(note.content);
                                const accent = getNoteAccent(note.color);
                                return (
                                    <Link key={note.id} href="/dashboard/notes" style={{ textDecoration: "none" }}>
                                        <div style={{
                                            padding: "14px 16px", borderRadius: 10, cursor: "pointer",
                                            borderTop: "1px solid #f3f4f6", borderRight: "1px solid #f3f4f6",
                                            borderBottom: "1px solid #f3f4f6", borderLeft: `3px solid ${accent}`,
                                            background: "#fff",
                                            transition: "box-shadow 200ms ease, transform 200ms ease",
                                        }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                                                <div style={{ fontWeight: 700, fontSize: 14, color: "#1e2330", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                                                    {note.title}
                                                </div>
                                                <ArrowRight size={14} color="#c8ccd8" style={{ flexShrink: 0, marginTop: 2 }} />
                                            </div>
                                            {preview && (
                                                <div style={{
                                                    fontSize: 12, color: "#8b919e", marginTop: 4, lineHeight: 1.5,
                                                    overflow: "hidden", display: "-webkit-box",
                                                    WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                                                }}>
                                                    {preview}
                                                </div>
                                            )}
                                            <div style={{ fontSize: 11, color: "#b0b5be", marginTop: 6 }}>
                                                {note.updatedAt ? format(new Date(note.updatedAt), "MMM d, h:mm a") : ""}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
