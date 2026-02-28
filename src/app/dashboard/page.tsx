"use client";

import { useState, useEffect } from "react";
import { CheckSquare, FileText, Clock, TrendingUp, Plus, ArrowRight, Sparkles, Zap, Bell, Calendar as CalendarIcon, AlertCircle } from "lucide-react";
import { format, isToday, isBefore, isAfter, startOfDay } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";

const card = {
    background: "#ffffff", border: "1.5px solid #e5e7ee", borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.03)",
};

export default function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState({ tasks: 0, progress: 0, done: 0, notes: 0 });
    const [allTasks, setAllTasks] = useState<any[]>([]);

    useEffect(() => {
        (async () => {
            if (user) {
                const [t, n] = await Promise.all([
                    supabase.from("tasks").select("*").eq("uid", user.id),
                    supabase.from("notes").select("id").eq("uid", user.id),
                ]);
                const tasks = t.data || [];
                const normalized = tasks.map(x => ({ ...x, dueDate: x.due_date || x.dueDate, dueTime: x.due_time || x.dueTime }));
                setAllTasks(normalized);
                setStats({ tasks: tasks.length, progress: tasks.filter((x: any) => x.status === "in-progress").length, done: tasks.filter((x: any) => x.status === "done").length, notes: (n.data || []).length });
            } else {
                try {
                    const tasks = JSON.parse(localStorage.getItem(GUEST_TASKS_KEY) || "[]");
                    const notes = JSON.parse(localStorage.getItem(GUEST_NOTES_KEY) || "[]");
                    const normalized = tasks.map((x: any) => ({ ...x, dueDate: x.due_date || x.dueDate, dueTime: x.due_time || x.dueTime }));
                    setAllTasks(normalized);
                    setStats({ tasks: tasks.length, progress: tasks.filter((x: any) => x.status === "in-progress").length, done: tasks.filter((x: any) => x.status === "done").length, notes: notes.length });
                } catch { /* empty */ }
            }
        })();
    }, [user]);

    const activeScheduledTasks = allTasks.filter(t => t.status !== "done" && t.dueDate);
    const today = startOfDay(new Date());
    const overdueTasks = activeScheduledTasks.filter(t => isBefore(startOfDay(new Date(`${t.dueDate}T00:00:00`)), today));
    const todayTasks = activeScheduledTasks.filter(t => isToday(new Date(`${t.dueDate}T00:00:00`)));
    const upcomingTasks = activeScheduledTasks.filter(t => isAfter(startOfDay(new Date(`${t.dueDate}T00:00:00`)), today)).sort((a, b) => new Date(`${a.dueDate}T00:00:00`).getTime() - new Date(`${b.dueDate}T00:00:00`).getTime());


    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

    const statCards = [
        { icon: CheckSquare, label: "Total Tasks", value: stats.tasks, color: "#4f6ef7", bg: "linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)", iconBg: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)" },
        { icon: Clock, label: "In Progress", value: stats.progress, color: "#f59e0b", bg: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)", iconBg: "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)" },
        { icon: TrendingUp, label: "Completed", value: stats.done, color: "#22c55e", bg: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)", iconBg: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)" },
        { icon: FileText, label: "Notes", value: stats.notes, color: "#a855f7", bg: "linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)", iconBg: "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)" },
    ];

    return (
        <div style={{ maxWidth: 1080, margin: "0 auto" }}>
            <AnimatePresence>
                {(overdueTasks.length > 0 || todayTasks.length > 0) && (
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} layout style={{
                        ...card, padding: "16px 20px", marginBottom: 20,
                        background: overdueTasks.length > 0 ? "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)" : "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
                        borderColor: overdueTasks.length > 0 ? "#fca5a5" : "#bfdbfe",
                        display: "flex", alignItems: "center", gap: 14
                    }}>
                        <div style={{
                            width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                            background: overdueTasks.length > 0 ? "#ef4444" : "#3b82f6", boxShadow: `0 4px 14px ${overdueTasks.length > 0 ? 'rgba(239,68,68,0.3)' : 'rgba(59,130,246,0.3)'}`
                        }}>
                            <Bell size={18} color="#fff" />
                        </div>
                        <div>
                            <div style={{ fontWeight: 800, fontSize: 16, color: overdueTasks.length > 0 ? "#991b1b" : "#1e40af" }}>
                                {overdueTasks.length > 0 ? `You have ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? 's' : ''}!` : `You have ${todayTasks.length} task${todayTasks.length > 1 ? 's' : ''} due today.`}
                            </div>
                            <div style={{ fontSize: 13, color: overdueTasks.length > 0 ? "#b91c1c" : "#1d4ed8", marginTop: 2 }}>
                                {overdueTasks.length > 0 && todayTasks.length > 0 ? `Plus ${todayTasks.length} due today. Let's get to work!` : "Stay on top of your schedule."}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Hero Greeting */}
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 30, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em", lineHeight: 1.3 }}>
                    {greeting},&nbsp;
                    <span className="gradient-text">{user ? user.user_metadata?.display_name || "there" : "Guest"}!</span>
                </h1>
                <p style={{ fontSize: 15, color: "#6b7280", marginTop: 6 }}>
                    {user ? "Here's your productivity overview for today." : "Start working right away — sign up anytime to save your data."}
                </p>
            </div>

            {/* Guest Banner */}
            {!user && (
                <div style={{
                    ...card, padding: "18px 24px", marginBottom: 28,
                    background: "linear-gradient(135deg, #eef2ff 0%, #f3eeff 100%)",
                    borderColor: "#d8d5f0", display: "flex", alignItems: "center",
                    justifyContent: "space-between", flexWrap: "wrap" as const, gap: 14,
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

            {/* Stats Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
                {statCards.map((c) => (
                    <div key={c.label} style={{
                        ...card, padding: "22px 20px", background: c.bg, borderColor: `${c.color}20`,
                        transition: "transform 200ms ease, box-shadow 200ms ease",
                    }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div>
                                <div style={{ fontSize: 11, fontWeight: 700, color: "#8b919e", letterSpacing: "0.08em", textTransform: "uppercase" as const, marginBottom: 8 }}>{c.label}</div>
                                <div style={{ fontSize: 36, fontWeight: 800, color: "#1e2330", lineHeight: 1, letterSpacing: "-0.02em" }}>{c.value}</div>
                            </div>
                            <div style={{
                                width: 46, height: 46, borderRadius: 14, background: c.iconBg,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                boxShadow: `0 4px 14px ${c.color}40`,
                            }}>
                                <c.icon size={22} color="#fff" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div style={{ marginBottom: 32 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 18 }}>
                    <div style={{
                        width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
                        background: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)",
                    }}>
                        <Sparkles size={16} color="#fff" />
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.01em" }}>Quick Actions</h2>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    {[
                        { icon: Plus, label: "New Task", desc: "Create and track a new task", href: "/dashboard/tasks", color: "#4f6ef7", iconBg: "linear-gradient(135deg, #4f6ef7 0%, #6366f1 100%)" },
                        { icon: FileText, label: "New Note", desc: "Write a quick note or idea", href: "/dashboard/notes", color: "#a855f7", iconBg: "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)" },
                    ].map((a) => (
                        <Link key={a.label} href={a.href} style={{ textDecoration: "none" }}>
                            <div style={{
                                ...card, padding: "20px 22px", display: "flex", alignItems: "center", gap: 16,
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

            {/* Roadmap / Upcoming */}
            <div style={{ ...card, padding: "28px 26px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 24 }}>
                    <div style={{
                        width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
                        background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                    }}>
                        <CalendarIcon size={16} color="#fff" />
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.01em" }}>Roadmap</h2>
                </div>

                {activeScheduledTasks.length === 0 ? (
                    <div style={{ textAlign: "center" as const, padding: "36px 0" }}>
                        <div style={{
                            width: 60, height: 60, borderRadius: 16, margin: "0 auto 16px",
                            background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center",
                            border: "1.5px solid #e5e7ee",
                        }}>
                            <Clock size={26} color="#c8ccd8" />
                        </div>
                        <p style={{ fontSize: 15, fontWeight: 600, color: "#5a6170" }}>No upcoming tasks.</p>
                        <p style={{ fontSize: 13, color: "#8b919e", marginTop: 6 }}>Schedule your tasks to see them here!</p>
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column" as const, gap: 12 }}>
                        {[...overdueTasks, ...todayTasks].map(t => (
                            <div key={t.id} style={{ padding: "14px 18px", background: "#f8fafc", borderRadius: 12, borderLeft: overdueTasks.includes(t) ? "3px solid #ef4444" : "3px solid #3b82f6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: 14, color: "#1e2330" }}>{t.title}</div>
                                    <div style={{ fontSize: 12, color: overdueTasks.includes(t) ? "#ef4444" : "#3b82f6", marginTop: 2, fontWeight: 600 }}>
                                        {overdueTasks.includes(t) ? "Overdue" : "Today"} {t.dueTime && `at ${t.dueTime}`}
                                    </div>
                                </div>
                                <Link href="/dashboard/tasks" style={{ color: "#8b919e" }}><ArrowRight size={16} /></Link>
                            </div>
                        ))}
                        {upcomingTasks.slice(0, 3).map(t => (
                            <div key={t.id} style={{ padding: "14px 18px", background: "#ffffff", border: "1.5px solid #e5e7ee", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: 14, color: "#1e2330" }}>{t.title}</div>
                                    <div style={{ fontSize: 12, color: "#8b919e", marginTop: 2 }}>
                                        {format(new Date(`${t.dueDate}T00:00:00`), "MMM d, yyyy")} {t.dueTime && `at ${t.dueTime}`}
                                    </div>
                                </div>
                                <Link href="/dashboard/tasks" style={{ color: "#8b919e" }}><ArrowRight size={16} /></Link>
                            </div>
                        ))}
                        {upcomingTasks.length > 3 && (
                            <div style={{ textAlign: "center", paddingTop: 8 }}>
                                <Link href="/dashboard/tasks" style={{ fontSize: 13, fontWeight: 600, color: "#4f6ef7", textDecoration: "none" }}>View all scheduled tasks</Link>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
