"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, GripVertical, Search, Loader2, CheckCircle2, Circle, Clock, Calendar, Repeat, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Task } from "@/types";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";

const card = {
    background: "#ffffff", border: "1.5px solid #e5e7ee", borderRadius: 16,
    boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.03)",
};

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: any }> = {
    "todo": { label: "To Do", color: "#4f6ef7", bg: "#eef2ff", icon: Circle },
    "in-progress": { label: "In Progress", color: "#f59e0b", bg: "#fffbeb", icon: Clock },
    "done": { label: "Done", color: "#22c55e", bg: "#f0fdf4", icon: CheckCircle2 },
};
const priorityConfig: Record<string, { label: string; color: string; bg: string }> = {
    "low": { label: "Low", color: "#22c55e", bg: "#f0fdf4" },
    "medium": { label: "Medium", color: "#f59e0b", bg: "#fffbeb" },
    "high": { label: "High", color: "#ef4444", bg: "#fef2f2" },
};

function getGuestTasks(): Task[] {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(localStorage.getItem(GUEST_TASKS_KEY) || "[]"); } catch { return []; }
}
function saveGuestTasks(t: Task[]) { if (typeof window !== "undefined") localStorage.setItem(GUEST_TASKS_KEY, JSON.stringify(t)); }

export default function TasksPage() {
    const { user } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [showForm, setShowForm] = useState(false);
    const [title, setTitle] = useState("");
    const [desc, setDesc] = useState("");
    const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
    const [status, setStatus] = useState<"todo" | "in-progress" | "done">("todo");
    const [dueDate, setDueDate] = useState("");
    const [dueTime, setDueTime] = useState("");
    const [recurrence, setRecurrence] = useState<"none" | "daily" | "weekly" | "weekdays">("none");
    const [saving, setSaving] = useState(false);

    const fetchTasks = useCallback(async () => {
        if (user) {
            const { data } = await supabase.from("tasks").select("*").eq("uid", user.id).order("task_order", { ascending: true });
            if (data) setTasks(data.map((d: any) => ({ id: d.id, uid: d.uid, title: d.title, description: d.description, status: d.status, priority: d.priority, dueDate: d.due_date, dueTime: d.due_time, recurrence: d.recurrence, order: d.task_order, createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at) })));
        } else { setTasks(getGuestTasks()); }
        setLoading(false);
    }, [user]);

    useEffect(() => {
        fetchTasks();
        if (user) {
            const ch = supabase.channel("tasks-rt").on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `uid=eq.${user.id}` }, () => fetchTasks()).subscribe();
            return () => { supabase.removeChannel(ch); };
        }
    }, [user, fetchTasks]);

    const handleCreate = async () => {
        if (!title.trim()) return;
        setSaving(true);
        if (user) {
            await supabase.from("tasks").insert({ uid: user.id, title: title.trim(), description: desc.trim(), status, priority, due_date: dueDate || null, due_time: dueTime || null, recurrence: recurrence !== "none" ? recurrence : null, task_order: tasks.length });
        } else {
            const nt: Task = { id: crypto.randomUUID(), uid: "guest", title: title.trim(), description: desc.trim(), status, priority, dueDate: dueDate || undefined, dueTime: dueTime || undefined, recurrence: recurrence !== "none" ? recurrence as any : undefined, order: tasks.length, createdAt: new Date(), updatedAt: new Date() };
            const u = [...tasks, nt]; setTasks(u); saveGuestTasks(u);
        }
        setTitle(""); setDesc(""); setPriority("medium"); setStatus("todo"); setDueDate(""); setDueTime(""); setRecurrence("none"); setShowForm(false); setSaving(false);
    };

    const handleDelete = async (id: string) => {
        if (user) { await supabase.from("tasks").delete().eq("id", id); }
        else { const u = tasks.filter((t) => t.id !== id); setTasks(u); saveGuestTasks(u); }
    };

    const handleStatusChange = async (id: string, ns: string) => {
        if (user) { await supabase.from("tasks").update({ status: ns, updated_at: new Date().toISOString() }).eq("id", id); }
        else { const u = tasks.map((t) => t.id === id ? { ...t, status: ns as any, updatedAt: new Date() } : t); setTasks(u); saveGuestTasks(u); }
    };

    const filtered = tasks
        .filter((t) => filter === "all" || t.status === filter)
        .filter((t) => t.title.toLowerCase().includes(search.toLowerCase()) || t.description?.toLowerCase().includes(search.toLowerCase()));

    const inputStyle = {
        width: "100%", padding: "11px 14px", fontSize: 14, fontWeight: 450 as const, border: "1.5px solid #e5e7ee",
        borderRadius: 12, background: "#ffffff", color: "#1e2330", outline: "none" as const,
        fontFamily: "'Inter', system-ui, sans-serif",
    };

    return (
        <div style={{ maxWidth: 920, margin: "0 auto" }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <div>
                    <h1 style={{ fontSize: 26, fontWeight: 800, color: "#1e2330", letterSpacing: "-0.02em" }}>Tasks</h1>
                    <p style={{ fontSize: 13, color: "#8b919e", marginTop: 4 }}>{tasks.length} total · {tasks.filter((t) => t.status === "done").length} completed</p>
                </div>
                <button onClick={() => setShowForm(!showForm)} style={{
                    display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 22px",
                    borderRadius: 12, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 14,
                    background: "linear-gradient(135deg, #4f6ef7, #6366f1)", color: "#fff",
                    boxShadow: "0 4px 14px rgba(79,110,247,0.35)", fontFamily: "'Inter', sans-serif",
                }}>
                    <Plus size={17} /> New Task
                </button>
            </div>

            {/* Guest Banner */}
            {!user && tasks.length > 0 && (
                <div style={{ ...card, padding: "12px 18px", marginBottom: 18, borderLeft: "4px solid #4f6ef7", display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, color: "#6b7280" }}>💡 <a href="/signup" style={{ color: "#4f6ef7", fontWeight: 700, textDecoration: "none" }}>Sign up</a> to save tasks permanently</span>
                </div>
            )}

            {/* Create Form */}
            <AnimatePresence>
                {showForm && (
                    <motion.div initial={{ opacity: 0, height: 0, y: -20 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -20 }} transition={{ duration: 0.3, ease: "easeInOut" }} style={{ overflow: "hidden", marginBottom: 22 }}>
                        <div style={{ ...card, padding: 24 }}>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#1e2330", marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
                                <Sparkles size={18} color="#4f6ef7" /> Create New Task
                            </h3>
                            <div style={{ display: "grid", gap: 16 }}>
                                <div>
                                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Title *</label>
                                    <input style={inputStyle} placeholder="What needs to be done?" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                                    <div>
                                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Due Date</label>
                                        <div style={{ position: "relative" }}>
                                            <Calendar size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                            <input type="date" style={{ ...inputStyle, paddingLeft: 38 }} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                                        </div>
                                    </div>
                                    <div>
                                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Due Time</label>
                                        <div style={{ position: "relative" }}>
                                            <Clock size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                            <input type="time" style={{ ...inputStyle, paddingLeft: 38 }} value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                                {dueDate && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ overflow: "hidden" }}>
                                        <div>
                                            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Recurrence</label>
                                            <div style={{ position: "relative" }}>
                                                <Repeat size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                                                <select style={{ ...inputStyle, paddingLeft: 38, cursor: "pointer", appearance: "none" as const }} value={recurrence} onChange={(e) => setRecurrence(e.target.value as any)}>
                                                    <option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekdays">Weekdays (Mon-Fri)</option><option value="weekly">Weekly</option>
                                                </select>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                                    <div>
                                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Priority</label>
                                        <select style={{ ...inputStyle, cursor: "pointer", appearance: "none" as const }} value={priority} onChange={(e) => setPriority(e.target.value as any)}>
                                            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Status</label>
                                        <select style={{ ...inputStyle, cursor: "pointer", appearance: "none" as const }} value={status} onChange={(e) => setStatus(e.target.value as any)}>
                                            <option value="todo">To Do</option><option value="in-progress">In Progress</option><option value="done">Done</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#1e2330", marginBottom: 6 }}>Description</label>
                                    <textarea style={{ ...inputStyle, minHeight: 80, resize: "vertical" as const, lineHeight: 1.6 }} placeholder="Add details..." value={desc} onChange={(e) => setDesc(e.target.value)} />
                                </div>
                                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4 }}>
                                    <button onClick={() => setShowForm(false)} style={{ padding: "10px 18px", borderRadius: 10, border: "1.5px solid #e5e7ee", background: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 13, color: "#5a6170", fontFamily: "'Inter', sans-serif" }}>Cancel</button>
                                    <button onClick={handleCreate} disabled={saving || !title.trim()} style={{
                                        padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13,
                                        background: "linear-gradient(135deg, #4f6ef7, #6366f1)", color: "#fff",
                                        boxShadow: "0 3px 10px rgba(79,110,247,0.3)", opacity: saving || !title.trim() ? 0.6 : 1, fontFamily: "'Inter', sans-serif",
                                    }}>
                                        {saving ? "Creating..." : "Create Task"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Toolbar */}
            <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center", flexWrap: "wrap" as const }}>
                <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 300 }}>
                    <Search size={15} style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#8b919e" }} />
                    <input style={{ ...inputStyle, paddingLeft: 38, fontSize: 13 }} placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <div style={{ display: "flex", gap: 4, background: "#f7f8fb", padding: 4, borderRadius: 10, border: "1.5px solid #e5e7ee" }}>
                    {[{ v: "all", l: "All" }, { v: "todo", l: "To Do" }, { v: "in-progress", l: "In Progress" }, { v: "done", l: "Done" }].map((f) => (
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
            </div>

            {/* Task List */}
            {loading ? (
                <div style={{ textAlign: "center" as const, padding: 60 }}>
                    <div style={{ width: 28, height: 28, border: "3px solid #e5e7ee", borderTopColor: "#4f6ef7", borderRadius: "50%", margin: "0 auto", animation: "spin 0.7s linear infinite" }} />
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
            ) : filtered.length === 0 ? (
                <div style={{ ...card, padding: "56px 24px", textAlign: "center" as const }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, margin: "0 auto 14px", background: "#f7f8fb", display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid #e5e7ee" }}>
                        <CheckCircle2 size={24} color="#c8ccd8" />
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 600, color: "#5a6170" }}>No tasks found</p>
                    <p style={{ fontSize: 13, color: "#8b919e", marginTop: 4 }}>Create your first task to get started!</p>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                    {filtered.map((task) => {
                        const pi = priorityConfig[task.priority] || priorityConfig.medium;
                        const si = statusConfig[task.status] || statusConfig.todo;
                        const StatusIcon = si.icon;
                        return (
                            <div key={task.id} style={{
                                ...card, padding: "16px 20px", display: "flex", alignItems: "center", gap: 14,
                                transition: "box-shadow 200ms ease, transform 200ms ease",
                                borderLeft: `4px solid ${si.color}`,
                            }}>
                                <div style={{ cursor: "pointer", flexShrink: 0 }} onClick={() => handleStatusChange(task.id, task.status === "done" ? "todo" : task.status === "todo" ? "in-progress" : "done")}>
                                    <StatusIcon size={20} color={si.color} fill={task.status === "done" ? si.color : "none"} />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{
                                        fontWeight: 600, fontSize: 15, color: task.status === "done" ? "#8b919e" : "#1e2330",
                                        textDecoration: task.status === "done" ? "line-through" : "none",
                                    }}>{task.title}</div>
                                    {task.description && <div style={{ fontSize: 13, color: "#8b919e", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>{task.description}</div>}
                                    {(task.dueDate || task.dueTime) && (
                                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, fontSize: 12, fontWeight: 600, color: task.dueDate && new Date(`${task.dueDate}T${task.dueTime || "00:00"}`) < new Date() && task.status !== "done" ? "#ef4444" : "#6366f1" }}>
                                            <Calendar size={13} />
                                            <span>
                                                {task.dueDate ? format(new Date(`${task.dueDate}T00:00:00`), "MMM d, yyyy") : ""} {task.dueTime ? `at ${task.dueTime}` : ""}
                                                {task.recurrence && task.recurrence !== 'none' ? ` (${task.recurrence})` : ""}
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <span style={{ padding: "4px 12px", borderRadius: 8, fontSize: 12, fontWeight: 700, background: pi.bg, color: pi.color, border: `1px solid ${pi.color}25`, whiteSpace: "nowrap" as const }}>{pi.label}</span>
                                <span style={{ padding: "4px 12px", borderRadius: 8, fontSize: 12, fontWeight: 700, background: si.bg, color: si.color, border: `1px solid ${si.color}25`, whiteSpace: "nowrap" as const }}>{si.label}</span>
                                <button onClick={() => handleDelete(task.id)} style={{
                                    width: 34, height: 34, borderRadius: 10, border: "1.5px solid transparent", cursor: "pointer",
                                    background: "transparent", color: "#c8ccd8", display: "flex", alignItems: "center", justifyContent: "center",
                                    transition: "all 150ms ease", flexShrink: 0,
                                }}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
