"use client";

import React, { createContext, useContext, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";
import { Task, Note, Sheet, Credential } from "@/types";
import useSWR from "swr";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";
const GUEST_SHEETS_KEY = "taskflow_guest_sheets";
const GUEST_CREDENTIALS_KEY = "taskflow_guest_credentials";

function getGuestData<T>(key: string): T[] {
    if (typeof window === "undefined") return [];
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return data.map((item: any) => ({
            ...item,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
        }));
    } catch {
        return [];
    }
}

function saveGuestData<T>(key: string, data: T[]) {
    if (typeof window !== "undefined") {
        localStorage.setItem(key, JSON.stringify(data));
    }
}

interface DataContextType {
    tasks: Task[];
    notes: Note[];
    sheets: Sheet[];
    loading: boolean;
    setTasks: (tasks: Task[]) => void;
    setNotes: (notes: Note[]) => void;
    setSheets: (sheets: Sheet[]) => void;
    saveTasksToLocal: (tasks: Task[]) => void;
    saveNotesToLocal: (notes: Note[]) => void;
    saveSheetsToLocal: (sheets: Sheet[]) => void;
    refreshData: () => Promise<void>;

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

    credentials: Credential[];
    setCredentials: (credentials: Credential[]) => void;
    saveCredentialsToLocal: (credentials: Credential[]) => void;
    createCredential: (credential: Partial<Credential>) => Promise<Credential | null>;
    updateCredential: (id: string, updates: Partial<Credential>) => Promise<void>;
    updateCredentialOptimistic: (id: string, updates: Partial<Credential>) => void;
    deleteCredential: (id: string) => Promise<void>;

    uploadAttachment: (file: File) => Promise<string | null>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
    const { user, loading: authLoading } = useAuth();
    const realtimeCooldown = useRef<number>(0);

    // --- SWR Fetchers ---
    const fetchTasks = async (): Promise<Task[]> => {
        if (!user) return getGuestData<Task>(GUEST_TASKS_KEY);
        const { data } = await supabase.from("tasks").select("*").eq("uid", user.id).order("task_order", { ascending: true });
        return (data || []).map((t: any) => ({
            id: t.id, uid: t.uid, title: t.title, description: t.description, status: t.status, priority: t.priority,
            order: t.task_order, dueDate: t.due_date, dueTime: t.due_time, recurrence: t.recurrence,
            createdAt: new Date(t.created_at), updatedAt: new Date(t.updated_at),
        }));
    };

    const fetchNotes = async (): Promise<Note[]> => {
        if (!user) return getGuestData<Note>(GUEST_NOTES_KEY).map(n => ({
            ...n, status: n.status || "active", isPinned: n.isPinned ?? false, isFavorite: n.isFavorite ?? false,
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const { data } = await supabase.from("notes").select("*").eq("uid", user.id);
        return (data || []).map((d: any) => ({
            id: d.id, uid: d.uid, title: d.title, content: d.content, color: d.color || "#ffffff",
            status: d.status || "active", isPinned: d.is_pinned ?? false, isFavorite: d.is_favorite ?? false,
            createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    };

    const fetchSheets = async (): Promise<Sheet[]> => {
        if (!user) return getGuestData<Sheet>(GUEST_SHEETS_KEY).map(s => ({
            ...s, status: s.status || "active", isPinned: s.isPinned ?? false, isFavorite: s.isFavorite ?? false,
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const { data } = await supabase.from("sheets").select("*").eq("uid", user.id);
        return (data || []).map((d: any) => ({
            id: d.id, uid: d.uid, title: d.title, data: d.data || [], columns: d.columns || [], color: d.color || "#ffffff",
            status: d.status || "active", isPinned: d.is_pinned ?? false, isFavorite: d.is_favorite ?? false,
            createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    };

    const fetchCredentials = async (): Promise<Credential[]> => {
        if (!user) return getGuestData<Credential>(GUEST_CREDENTIALS_KEY).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const { data } = await supabase.from("credentials").select("*").eq("uid", user.id);
        return (data || []).map((d: any) => ({
            id: d.id, uid: d.uid, platform: d.platform, username: d.username, encryptedPassword: d.encrypted_password,
            url: d.url, color: d.color, notes: d.notes || "", createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    };

    // --- SWR Hooks ---
    // Only fetch if auth loading is complete
    const { data: tasks = [], mutate: mutateTasks, isLoading: tasksLoading } = useSWR(
        authLoading ? null : (user ? `tasks-${user.id}` : 'tasks-guest'), fetchTasks, { fallbackData: [] }
    );
    const { data: notes = [], mutate: mutateNotes, isLoading: notesLoading } = useSWR(
        authLoading ? null : (user ? `notes-${user.id}` : 'notes-guest'), fetchNotes, { fallbackData: [] }
    );
    const { data: sheets = [], mutate: mutateSheets, isLoading: sheetsLoading } = useSWR(
        authLoading ? null : (user ? `sheets-${user.id}` : 'sheets-guest'), fetchSheets, { fallbackData: [] }
    );
    const { data: credentials = [], mutate: mutateCredentials, isLoading: credentialsLoading } = useSWR(
        authLoading ? null : (user ? `credentials-${user.id}` : 'credentials-guest'), fetchCredentials, { fallbackData: [] }
    );

    const loading = authLoading || tasksLoading || notesLoading || sheetsLoading || credentialsLoading;

    const refreshData = async () => {
        await Promise.all([mutateTasks(), mutateNotes(), mutateSheets(), mutateCredentials()]);
    };

    // --- Realtime Subscriptions ---
    useEffect(() => {
        if (!user) return;
        const tasksSub = supabase.channel("global-tasks-rt").on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `uid=eq.${user.id}` }, () => {
            if (Date.now() >= realtimeCooldown.current) mutateTasks();
        }).subscribe();
        const notesSub = supabase.channel("global-notes-rt").on("postgres_changes", { event: "*", schema: "public", table: "notes", filter: `uid=eq.${user.id}` }, () => {
            if (Date.now() >= realtimeCooldown.current) mutateNotes();
        }).subscribe();
        const sheetsSub = supabase.channel("global-sheets-rt").on("postgres_changes", { event: "*", schema: "public", table: "sheets", filter: `uid=eq.${user.id}` }, () => {
            if (Date.now() >= realtimeCooldown.current) mutateSheets();
        }).subscribe();
        const credentialsSub = supabase.channel("global-credentials-rt").on("postgres_changes", { event: "*", schema: "public", table: "credentials", filter: `uid=eq.${user.id}` }, () => {
            if (Date.now() >= realtimeCooldown.current) mutateCredentials();
        }).subscribe();

        return () => {
            supabase.removeChannel(tasksSub);
            supabase.removeChannel(notesSub);
            supabase.removeChannel(sheetsSub);
            supabase.removeChannel(credentialsSub);
        };
    }, [user, mutateTasks, mutateNotes, mutateSheets, mutateCredentials]);

    // --- Legacy Local Save Helpers ---
    const saveTasksToLocal = (newTasks: Task[]) => { if (!user) saveGuestData(GUEST_TASKS_KEY, newTasks); };
    const saveNotesToLocal = (newNotes: Note[]) => { if (!user) saveGuestData(GUEST_NOTES_KEY, newNotes); };
    const saveSheetsToLocal = (newSheets: Sheet[]) => { if (!user) saveGuestData(GUEST_SHEETS_KEY, newSheets); };
    const saveCredentialsToLocal = (newCredentials: Credential[]) => { if (!user) saveGuestData(GUEST_CREDENTIALS_KEY, newCredentials); };

    // --- Backward Compatibility Setters ---
    const setTasks = (newTasks: Task[] | ((prev: Task[]) => Task[])) => {
        const next = typeof newTasks === 'function' ? newTasks(tasks) : newTasks;
        mutateTasks(next, false);
        saveTasksToLocal(next);
    };
    const setNotes = (newNotes: Note[] | ((prev: Note[]) => Note[])) => {
        const next = typeof newNotes === 'function' ? newNotes(notes) : newNotes;
        mutateNotes(next, false);
        saveNotesToLocal(next);
    };
    const setSheets = (newSheets: Sheet[] | ((prev: Sheet[]) => Sheet[])) => {
        const next = typeof newSheets === 'function' ? newSheets(sheets) : newSheets;
        mutateSheets(next, false);
        saveSheetsToLocal(next);
    };
    const setCredentials = (newCredentials: Credential[] | ((prev: Credential[]) => Credential[])) => {
        const next = typeof newCredentials === 'function' ? newCredentials(credentials) : newCredentials;
        mutateCredentials(next, false);
        saveCredentialsToLocal(next);
    };

    // --- Mutations: Tasks ---
    const createTask = async (task: Partial<Task>): Promise<Task | null> => {
        if (user) {
            const { data, error } = await supabase.from("tasks").insert({
                uid: user.id, title: task.title, description: task.description, status: task.status || "todo",
                priority: task.priority || "medium", due_date: task.dueDate || null, due_time: task.dueTime || null,
                recurrence: task.recurrence || null, task_order: tasks.length,
            }).select().single();
            if (!error && data) {
                const nt: Task = {
                    id: data.id, uid: data.uid, title: data.title, description: data.description, status: data.status,
                    priority: data.priority, dueDate: data.due_date, dueTime: data.due_time, recurrence: data.recurrence,
                    order: data.task_order, createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                mutateTasks([...tasks, nt], false);
                return nt;
            }
            return null;
        } else {
            const nt: Task = {
                id: crypto.randomUUID(), uid: "guest", title: task.title || "", description: task.description,
                status: (task.status as any) || "todo", priority: (task.priority as any) || "medium", dueDate: task.dueDate, dueTime: task.dueTime,
                recurrence: task.recurrence as any, order: tasks.length, createdAt: new Date(), updatedAt: new Date(),
            };
            const next = [...tasks, nt];
            mutateTasks(next, false);
            saveGuestData(GUEST_TASKS_KEY, next);
            return nt;
        }
    };

    const updateTaskOptimistic = (id: string, updates: Partial<Task>) => {
        mutateTasks(tasks.map(t => t.id === id ? { ...t, ...updates, updatedAt: new Date() } : t), false);
    };

    const updateTask = async (id: string, updates: Partial<Task>) => {
        updateTaskOptimistic(id, updates);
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
            mutateTasks(); // Revalidate
        } else {
            saveGuestData(GUEST_TASKS_KEY, tasks.map(t => t.id === id ? { ...t, ...updates, updatedAt: new Date() } : t));
        }
    };

    const deleteTask = async (id: string) => {
        const next = tasks.filter(t => t.id !== id);
        mutateTasks(next, false);
        if (user) {
            await supabase.from("tasks").delete().eq("id", id);
            mutateTasks(); // Revalidate
        } else {
            saveGuestData(GUEST_TASKS_KEY, next);
        }
    };

    // --- Mutations: Notes ---
    const createNote = async (note: Partial<Note>): Promise<Note | null> => {
        if (user) {
            const { data, error } = await supabase.from("notes").insert({
                uid: user.id, title: note.title, content: note.content || "", color: note.color || "#ffffff",
                status: note.status || "active", is_pinned: note.isPinned ?? false, is_favorite: note.isFavorite ?? false,
            }).select().single();
            if (!error && data) {
                const nn: Note = {
                    id: data.id, uid: data.uid, title: data.title, content: data.content, color: data.color || "#ffffff",
                    status: data.status || "active", isPinned: data.is_pinned ?? false, isFavorite: data.is_favorite ?? false,
                    createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                mutateNotes([nn, ...notes], false);
                return nn;
            }
            return null;
        } else {
            const nn: Note = {
                id: crypto.randomUUID(), uid: "guest", title: note.title || "", content: note.content || "",
                color: note.color || "#ffffff", status: note.status || "active",
                isPinned: note.isPinned ?? false, isFavorite: note.isFavorite ?? false,
                createdAt: new Date(), updatedAt: new Date(),
            };
            const next = [nn, ...notes];
            mutateNotes(next, false);
            saveGuestData(GUEST_NOTES_KEY, next);
            return nn;
        }
    };

    const updateNoteOptimistic = (id: string, updates: Partial<Note>) => {
        mutateNotes(notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: new Date() } : n), false);
    };

    const updateNote = async (id: string, updates: Partial<Note>) => {
        updateNoteOptimistic(id, updates);
        if (user) {
            realtimeCooldown.current = Date.now() + 3000;
            const db: Record<string, any> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("content" in updates) db.content = updates.content;
            if ("color" in updates) db.color = updates.color;
            if ("status" in updates) db.status = updates.status;
            if ("isPinned" in updates) db.is_pinned = updates.isPinned;
            if ("isFavorite" in updates) db.is_favorite = updates.isFavorite;
            await supabase.from("notes").update(db).eq("id", id);
            mutateNotes(); // Revalidate
        } else {
            saveGuestData(GUEST_NOTES_KEY, notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: new Date() } : n));
        }
    };

    const deleteNote = async (id: string) => {
        const next = notes.filter(n => n.id !== id);
        mutateNotes(next, false);
        if (user) {
            await supabase.from("notes").delete().eq("id", id);
            mutateNotes();
        } else {
            saveGuestData(GUEST_NOTES_KEY, next);
        }
    };

    // --- Mutations: Sheets ---
    const createSheet = async (sheet: Partial<Sheet>): Promise<Sheet | null> => {
        if (user) {
            const { data, error } = await supabase.from("sheets").insert({
                uid: user.id, title: sheet.title || "Untitled Sheet", data: sheet.data || [], columns: sheet.columns || [], color: sheet.color || "#ffffff",
                status: sheet.status || "active", is_pinned: sheet.isPinned ?? false, is_favorite: sheet.isFavorite ?? false
            }).select().single();
            if (!error && data) {
                const ns: Sheet = {
                    id: data.id, uid: data.uid, title: data.title, data: data.data, columns: data.columns, color: data.color || "#ffffff",
                    status: data.status, isPinned: data.is_pinned, isFavorite: data.is_favorite,
                    createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                mutateSheets([ns, ...sheets], false);
                return ns;
            }
            return null;
        } else {
            const ns: Sheet = { 
                id: crypto.randomUUID(), uid: "guest", title: sheet.title || "Untitled Sheet", data: sheet.data || [], columns: sheet.columns || [], color: sheet.color || "#ffffff", 
                status: sheet.status || "active", isPinned: sheet.isPinned ?? false, isFavorite: sheet.isFavorite ?? false,
                createdAt: new Date(), updatedAt: new Date() 
            };
            const next = [ns, ...sheets];
            mutateSheets(next, false);
            saveGuestData(GUEST_SHEETS_KEY, next);
            return ns;
        }
    };

    const updateSheetOptimistic = (id: string, updates: Partial<Sheet>) => {
        mutateSheets(sheets.map(s => s.id === id ? { ...s, ...updates, updatedAt: new Date() } : s), false);
    };

    const updateSheet = async (id: string, updates: Partial<Sheet>) => {
        updateSheetOptimistic(id, updates);
        if (user) {
            realtimeCooldown.current = Date.now() + 3000;
            const db: Record<string, any> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("data" in updates) db.data = updates.data;
            if ("columns" in updates) db.columns = updates.columns;
            if ("color" in updates) db.color = updates.color;
            if ("status" in updates) db.status = updates.status;
            if ("isPinned" in updates) db.is_pinned = updates.isPinned;
            if ("isFavorite" in updates) db.is_favorite = updates.isFavorite;
            await supabase.from("sheets").update(db).eq("id", id);
            mutateSheets();
        } else {
            saveGuestData(GUEST_SHEETS_KEY, sheets.map(s => s.id === id ? { ...s, ...updates, updatedAt: new Date() } : s));
        }
    };

    const deleteSheet = async (id: string) => {
        const next = sheets.filter(s => s.id !== id);
        mutateSheets(next, false);
        if (user) {
            await supabase.from("sheets").delete().eq("id", id);
            mutateSheets();
        } else {
            saveGuestData(GUEST_SHEETS_KEY, next);
        }
    };

    // --- Mutations: Credentials ---
    const createCredential = async (credential: Partial<Credential>): Promise<Credential | null> => {
        if (user) {
            const insertPayload = {
                uid: user.id,
                platform: credential.platform || "Untitled",
                username: credential.username || "",
                encrypted_password: credential.encryptedPassword || "",
                url: credential.url || null,
                color: credential.color || "#10B981",
                notes: credential.notes || "",
            };
            const { data, error } = await supabase.from("credentials").insert(insertPayload).select().single();
            if (error) {
                console.error("[createCredential] Supabase insert failed:", error.message, error.details, error.hint);
                throw new Error(error.message);
            }
            if (data) {
                const nc: Credential = {
                    id: data.id, uid: data.uid, platform: data.platform, username: data.username, encryptedPassword: data.encrypted_password,
                    url: data.url, color: data.color, notes: data.notes || "", createdAt: new Date(data.created_at), updatedAt: new Date(data.updated_at)
                };
                mutateCredentials([nc, ...credentials], false);
                return nc;
            }
            return null;
        } else {
            const nc: Credential = {
                id: crypto.randomUUID(), uid: "guest", platform: credential.platform || "Untitled", username: credential.username || "", encryptedPassword: credential.encryptedPassword || "",
                url: credential.url || "", color: credential.color || "#10B981", notes: credential.notes || "", createdAt: new Date(), updatedAt: new Date()
            };
            const next = [nc, ...credentials];
            mutateCredentials(next, false);
            saveGuestData(GUEST_CREDENTIALS_KEY, next);
            return nc;
        }
    };

    const updateCredentialOptimistic = (id: string, updates: Partial<Credential>) => {
        mutateCredentials(credentials.map(c => c.id === id ? { ...c, ...updates, updatedAt: new Date() } : c), false);
    };

    const updateCredential = async (id: string, updates: Partial<Credential>) => {
        updateCredentialOptimistic(id, updates);
        if (user) {
            realtimeCooldown.current = Date.now() + 3000;
            const db: Record<string, any> = { updated_at: new Date().toISOString() };
            if ("platform" in updates) db.platform = updates.platform;
            if ("username" in updates) db.username = updates.username;
            if ("encryptedPassword" in updates) db.encrypted_password = updates.encryptedPassword;
            if ("url" in updates) db.url = updates.url;
            if ("color" in updates) db.color = updates.color;
            if ("notes" in updates) db.notes = updates.notes;
            const { error } = await supabase.from("credentials").update(db).eq("id", id);
            if (error) {
                console.error("[updateCredential] Supabase update failed:", error.message, error.details, error.hint);
                mutateCredentials(); // Revert optimistic update
                throw new Error(error.message);
            }
            mutateCredentials();
        } else {
            saveGuestData(GUEST_CREDENTIALS_KEY, credentials.map(c => c.id === id ? { ...c, ...updates, updatedAt: new Date() } : c));
        }
    };

    const deleteCredential = async (id: string) => {
        const next = credentials.filter(c => c.id !== id);
        mutateCredentials(next, false);
        if (user) {
            const { error } = await supabase.from("credentials").delete().eq("id", id);
            if (error) {
                console.error("[deleteCredential] Supabase delete failed:", error.message, error.details, error.hint);
                mutateCredentials(); // Revert optimistic update
                throw new Error(error.message);
            }
            mutateCredentials();
        } else {
            saveGuestData(GUEST_CREDENTIALS_KEY, next);
        }
    };

    const uploadAttachment = async (file: File): Promise<string | null> => {
        if (!user) return null;
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;
        const { error } = await supabase.storage.from('attachments').upload(filePath, file);
        if (error) return null;
        const { data } = supabase.storage.from('attachments').getPublicUrl(filePath);
        return data.publicUrl;
    };

    return (
        <DataContext.Provider value={{
            tasks, notes, sheets, credentials, loading,
            setTasks, setNotes, setSheets, setCredentials,
            saveTasksToLocal, saveNotesToLocal, saveSheetsToLocal, saveCredentialsToLocal, refreshData,
            createTask, updateTask, updateTaskOptimistic, deleteTask,
            createNote, updateNote, updateNoteOptimistic, deleteNote,
            createSheet, updateSheet, updateSheetOptimistic, deleteSheet,
            createCredential, updateCredential, updateCredentialOptimistic, deleteCredential,
            uploadAttachment
        }}>
            {children}
        </DataContext.Provider>
    );
}

export function useData() {
    const context = useContext(DataContext);
    if (context === undefined) throw new Error("useData must be used within a DataProvider");
    return context;
}
