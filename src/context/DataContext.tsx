"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";
import { Task, Note, Sheet } from "@/types";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";
const GUEST_SHEETS_KEY = "taskflow_guest_sheets";

function getGuestTasks(): Task[] {
    if (typeof window === "undefined") return [];
    try {
        const tasks = JSON.parse(localStorage.getItem(GUEST_TASKS_KEY) || "[]");
        return tasks.map((t: any) => ({
            ...t,
            createdAt: new Date(t.createdAt),
            updatedAt: new Date(t.updatedAt),
        }));
    } catch {
        return [];
    }
}

function saveGuestTasks(tasks: Task[]) {
    if (typeof window !== "undefined") {
        localStorage.setItem(GUEST_TASKS_KEY, JSON.stringify(tasks));
    }
}

function getGuestNotes(): Note[] {
    if (typeof window === "undefined") return [];
    try {
        const notes = JSON.parse(localStorage.getItem(GUEST_NOTES_KEY) || "[]");
        return notes.map((n: any) => ({
            ...n,
            createdAt: new Date(n.createdAt),
            updatedAt: new Date(n.updatedAt),
        }));
    } catch {
        return [];
    }
}

function saveGuestNotes(notes: Note[]) {
    if (typeof window !== "undefined") {
        localStorage.setItem(GUEST_NOTES_KEY, JSON.stringify(notes));
    }
}

function getGuestSheets(): Sheet[] {
    if (typeof window === "undefined") return [];
    try {
        const sheets = JSON.parse(localStorage.getItem(GUEST_SHEETS_KEY) || "[]");
        return sheets.map((s: any) => ({
            ...s,
            createdAt: new Date(s.createdAt),
            updatedAt: new Date(s.updatedAt),
        }));
    } catch {
        return [];
    }
}

function saveGuestSheets(sheets: Sheet[]) {
    if (typeof window !== "undefined") {
        localStorage.setItem(GUEST_SHEETS_KEY, JSON.stringify(sheets));
    }
}

interface DataContextType {
    tasks: Task[];
    notes: Note[];
    sheets: Sheet[];
    loading: boolean;
    setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
    setSheets: React.Dispatch<React.SetStateAction<Sheet[]>>;
    saveTasksToLocal: (tasks: Task[]) => void;
    saveNotesToLocal: (notes: Note[]) => void;
    saveSheetsToLocal: (sheets: Sheet[]) => void;
    refreshData: () => Promise<void>;

    // Mutation helpers
    createTask: (task: Partial<Task>) => Promise<Task | null>;
    updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
    updateTaskOptimistic: (id: string, updates: Partial<Task>) => void;
    deleteTask: (id: string) => Promise<void>;

    createNote: (note: Partial<Note>) => Promise<Note | null>;
    updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
    updateNoteOptimistic: (id: string, updates: Partial<Note>) => void;
    deleteNote: (id: string) => Promise<void>;

    createSheet: (sheet: Partial<Sheet>) => Promise<Sheet | null>;
    updateSheet: (id: string, updates: Partial<Sheet>) => Promise<void>;
    updateSheetOptimistic: (id: string, updates: Partial<Sheet>) => void;
    deleteSheet: (id: string) => Promise<void>;

    uploadAttachment: (file: File) => Promise<string | null>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
    const { user, loading: authLoading } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [notes, setNotes] = useState<Note[]>([]);
    const [sheets, setSheets] = useState<Sheet[]>([]);
    const [loading, setLoading] = useState(true);

    // Cooldown ref to suppress real-time refetch after our own saves
    const realtimeCooldown = useRef<number>(0);

    const fetchData = useCallback(async () => {
        if (authLoading) return;

        setLoading(true);
        if (user) {
            // Fetch Tasks
            const { data: tasksData } = await supabase
                .from("tasks")
                .select("*")
                .eq("uid", user.id)
                .order("task_order", { ascending: true });

            if (tasksData) {
                setTasks(tasksData.map((t: any) => ({
                    id: t.id,
                    uid: t.uid,
                    title: t.title,
                    description: t.description,
                    status: t.status,
                    priority: t.priority,
                    order: t.task_order,
                    createdAt: new Date(t.created_at),
                    updatedAt: new Date(t.updated_at),
                })));
            } else {
                setTasks([]);
            }

            // Fetch Notes
            const { data: notesData } = await supabase
                .from("notes")
                .select("*")
                .eq("uid", user.id);

            if (notesData) {
                setNotes(notesData.map((d: any) => ({
                    id: d.id,
                    uid: d.uid,
                    title: d.title,
                    content: d.content,
                    color: d.color || "#ffffff",
                    createdAt: new Date(d.created_at),
                    updatedAt: new Date(d.updated_at)
                })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
            } else {
                setNotes([]);
            }
            // Fetch Sheets
            const { data: sheetsData } = await supabase
                .from("sheets")
                .select("*")
                .eq("uid", user.id);

            if (sheetsData) {
                setSheets(sheetsData.map((d: any) => ({
                    id: d.id,
                    uid: d.uid,
                    title: d.title,
                    data: d.data || [],
                    columns: d.columns || [],
                    color: d.color || "#ffffff",
                    createdAt: new Date(d.created_at),
                    updatedAt: new Date(d.updated_at)
                })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
            } else {
                setSheets([]);
            }
        } else {
            // Guest mode
            setTasks(getGuestTasks());
            setNotes(getGuestNotes().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
            setSheets(getGuestSheets().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        }
        setLoading(false);
    }, [user, authLoading]);

    useEffect(() => {
        fetchData();

        if (user) {
            // Listen for changes on tasks
            const tasksSub = supabase.channel("global-tasks-rt")
                .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `uid=eq.${user.id}` }, () => {
                    if (Date.now() < realtimeCooldown.current) return;
                    fetchData();
                }).subscribe();

            // Listen for changes on notes
            const notesSub = supabase.channel("global-notes-rt")
                .on("postgres_changes", { event: "*", schema: "public", table: "notes", filter: `uid=eq.${user.id}` }, () => {
                    if (Date.now() < realtimeCooldown.current) return;
                    fetchData();
                }).subscribe();

            // Listen for changes on sheets
            const sheetsSub = supabase.channel("global-sheets-rt")
                .on("postgres_changes", { event: "*", schema: "public", table: "sheets", filter: `uid=eq.${user.id}` }, () => {
                    if (Date.now() < realtimeCooldown.current) return;
                    fetchData();
                }).subscribe();

            return () => {
                supabase.removeChannel(tasksSub);
                supabase.removeChannel(notesSub);
                supabase.removeChannel(sheetsSub);
            };
        }
    }, [user, fetchData]);

    const saveTasksToLocal = (newTasks: Task[]) => {
        if (!user) {
            saveGuestTasks(newTasks);
        }
    };

    const saveNotesToLocal = (newNotes: Note[]) => {
        if (!user) {
            saveGuestNotes(newNotes);
        }
    };

    const saveSheetsToLocal = (newSheets: Sheet[]) => {
        if (!user) {
            saveGuestSheets(newSheets);
        }
    };

    const createTask = async (task: Partial<Task>): Promise<Task | null> => {
        if (user) {
            const { data, error } = await supabase.from("tasks").insert({
                uid: user.id,
                title: task.title,
                description: task.description,
                status: task.status || "todo",
                priority: task.priority || "medium",
                due_date: task.dueDate || null,
                due_time: task.dueTime || null,
                recurrence: task.recurrence || null,
                task_order: tasks.length,
            }).select().single();
            if (!error && data) {
                const newTask: Task = {
                    id: data.id, uid: data.uid, title: data.title,
                    description: data.description, status: data.status, priority: data.priority,
                    dueDate: data.due_date, dueTime: data.due_time, recurrence: data.recurrence,
                    order: data.task_order, createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                return newTask;
            }
            return null;
        } else {
            const nt: Task = {
                id: crypto.randomUUID(), uid: "guest", title: task.title || "",
                description: task.description, status: task.status as any || "todo", priority: task.priority as any || "medium",
                dueDate: task.dueDate, dueTime: task.dueTime,
                recurrence: task.recurrence as any,
                order: tasks.length, createdAt: new Date(), updatedAt: new Date(),
            };
            const u = [...tasks, nt]; setTasks(u); saveGuestTasks(u);
            return nt;
        }
    };

    const updateTaskOptimistic = (id: string, updates: Partial<Task>) => {
        setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates, updatedAt: new Date() } : t));
    };

    const updateTask = async (id: string, updates: Partial<Task>) => {
        if (user) {
            realtimeCooldown.current = Date.now() + 3000;
            const db: Record<string, any> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("description" in updates) db.description = updates.description;
            if ("status" in updates) db.status = updates.status;
            if ("priority" in updates) db.priority = updates.priority;
            if ("dueDate" in updates) db.due_date = updates.dueDate || null;
            if ("dueTime" in updates) db.due_time = updates.dueTime || null;
            if ("recurrence" in updates) db.recurrence = updates.recurrence || null;
            if ("order" in updates) db.task_order = updates.order;
            await supabase.from("tasks").update(db).eq("id", id);
        } else {
            setTasks(prev => {
                const next = prev.map(t => t.id === id ? { ...t, ...updates, updatedAt: new Date() } : t);
                saveGuestTasks(next);
                return next;
            });
        }
    };

    const deleteTask = async (id: string) => {
        if (user) {
            await supabase.from("tasks").delete().eq("id", id);
        } else {
            setTasks(prev => {
                const next = prev.filter(t => t.id !== id);
                saveGuestTasks(next);
                return next;
            });
        }
    };

    const createNote = async (note: Partial<Note>): Promise<Note | null> => {
        if (user) {
            const { data, error } = await supabase.from("notes").insert({
                uid: user.id,
                title: note.title,
                content: note.content || "",
                color: note.color || "#ffffff"
            }).select().single();
            if (!error && data) {
                const newNote: Note = {
                    id: data.id, uid: data.uid, title: data.title, content: data.content,
                    color: data.color || "#ffffff", createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                return newNote;
            }
            return null;
        } else {
            const nn: Note = {
                id: crypto.randomUUID(), uid: "guest", title: note.title || "",
                content: note.content || "", color: note.color || "#ffffff",
                createdAt: new Date(), updatedAt: new Date(),
            };
            const u = [nn, ...notes]; setNotes(u); saveGuestNotes(u);
            return nn;
        }
    };

    const updateNoteOptimistic = (id: string, updates: Partial<Note>) => {
        setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates, updatedAt: new Date() } : n));
    };

    const updateNote = async (id: string, updates: Partial<Note>) => {
        if (user) {
            realtimeCooldown.current = Date.now() + 3000;
            const db: Record<string, any> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("content" in updates) db.content = updates.content;
            if ("color" in updates) db.color = updates.color;
            await supabase.from("notes").update(db).eq("id", id);
        } else {
            setNotes(prev => {
                const next = prev.map(n => n.id === id ? { ...n, ...updates, updatedAt: new Date() } : n);
                saveGuestNotes(next);
                return next;
            });
        }
    };

    const deleteNote = async (id: string) => {
        if (user) {
            await supabase.from("notes").delete().eq("id", id);
        } else {
            setNotes(prev => {
                const next = prev.filter(n => n.id !== id);
                saveGuestNotes(next);
                return next;
            });
        }
    };

    const createSheet = async (sheet: Partial<Sheet>): Promise<Sheet | null> => {
        if (user) {
            const { data, error } = await supabase.from("sheets").insert({
                uid: user.id,
                title: sheet.title || "Untitled Sheet",
                data: sheet.data || [],
                columns: sheet.columns || [],
                color: sheet.color || "#ffffff"
            }).select().single();
            if (!error && data) {
                const newSheet: Sheet = {
                    id: data.id, uid: data.uid, title: data.title, data: data.data,
                    columns: data.columns, color: data.color || "#ffffff",
                    createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                return newSheet;
            }
            return null;
        } else {
            const ns: Sheet = {
                id: crypto.randomUUID(), uid: "guest", title: sheet.title || "Untitled Sheet",
                data: sheet.data || [], columns: sheet.columns || [], color: sheet.color || "#ffffff",
                createdAt: new Date(), updatedAt: new Date(),
            };
            const u = [ns, ...sheets]; setSheets(u); saveGuestSheets(u);
            return ns;
        }
    };

    const updateSheetOptimistic = (id: string, updates: Partial<Sheet>) => {
        setSheets(prev => prev.map(s => s.id === id ? { ...s, ...updates, updatedAt: new Date() } : s));
    };

    const updateSheet = async (id: string, updates: Partial<Sheet>) => {
        if (user) {
            realtimeCooldown.current = Date.now() + 3000;
            const db: Record<string, any> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("data" in updates) db.data = updates.data;
            if ("columns" in updates) db.columns = updates.columns;
            if ("color" in updates) db.color = updates.color;
            await supabase.from("sheets").update(db).eq("id", id);
        } else {
            setSheets(prev => {
                const next = prev.map(s => s.id === id ? { ...s, ...updates, updatedAt: new Date() } : s);
                saveGuestSheets(next);
                return next;
            });
        }
    };

    const deleteSheet = async (id: string) => {
        if (user) {
            await supabase.from("sheets").delete().eq("id", id);
        } else {
            setSheets(prev => {
                const next = prev.filter(s => s.id !== id);
                saveGuestSheets(next);
                return next;
            });
        }
    };

    const uploadAttachment = async (file: File): Promise<string | null> => {
        if (!user) return null; // Only authenticated users can upload

        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('attachments')
            .upload(filePath, file);

        if (uploadError) {
            console.error('Error uploading file:', uploadError);
            return null;
        }

        const { data } = supabase.storage
            .from('attachments')
            .getPublicUrl(filePath);

        return data.publicUrl;
    };

    return (
        <DataContext.Provider value={{
            tasks, notes, sheets, loading, setTasks, setNotes, setSheets, saveTasksToLocal, saveNotesToLocal, saveSheetsToLocal, refreshData: fetchData,
            createTask, updateTask, updateTaskOptimistic, deleteTask,
            createNote, updateNote, updateNoteOptimistic, deleteNote,
            createSheet, updateSheet, updateSheetOptimistic, deleteSheet,
            uploadAttachment
        }}>
            {children}
        </DataContext.Provider>
    );
}

export function useData() {
    const context = useContext(DataContext);
    if (context === undefined) {
        throw new Error("useData must be used within a DataProvider");
    }
    return context;
}
