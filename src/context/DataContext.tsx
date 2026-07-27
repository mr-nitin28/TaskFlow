"use client";

import React, { createContext, useContext, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";
import { Task, Note, Credential, NoteStatus, Team, TeamMember, Profile, Project, TeamInvitation, ProjectStatus, InviteStatus } from "@/types";

interface DbProfile {
    id: string;
    display_name: string | null;
    email: string;
    job_title: string | null;
    updated_at: string;
}

interface DbTeam {
    id: string;
    name: string;
    created_by: string;
    created_at: string;
}

interface DbProject {
    id: string;
    team_id: string;
    name: string;
    description: string | null;
    color: string;
    status: ProjectStatus;
    start_date: string;
    end_date: string | null;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

interface DbTeamInvitation {
    id: string;
    team_id: string;
    email: string;
    role: string;
    token: string;
    status: InviteStatus;
    invited_by: string;
    created_at: string;
    expires_at: string;
}

interface DbTeamMember {
    id: string;
    team_id: string;
    user_id: string;
    role: string;
    joined_at: string;
    profiles?: DbProfile;
}

interface DbTask {
    id: string;
    uid: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    task_order: number;
    due_date: string | null;
    due_time: string | null;
    recurrence: string | null;
    team_id: string | null;
    project_id: string | null;
    assigned_to: string | null;
    estimated_hours: number | null;
    actual_hours: number | null;
    created_at: string;
    updated_at: string;
}

interface DbNote {
    id: string;
    uid: string;
    title: string;
    content: string;
    color: string | null;
    status: NoteStatus | null;
    is_pinned: boolean | null;
    is_favorite: boolean | null;
    created_at: string;
    updated_at: string;
}

interface DbCredential {
    id: string;
    uid: string;
    platform: string;
    username: string;
    encrypted_password?: string;
    url?: string;
    color?: string;
    notes?: string;
    created_at: string;
    updated_at: string;
}
import useSWR from "swr";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";
const GUEST_CREDENTIALS_KEY = "taskflow_guest_credentials";
const GUEST_TEAMS_KEY = "taskflow_guest_teams";
const GUEST_TEAM_MEMBERS_KEY = "taskflow_guest_team_members";
const GUEST_PROFILES_KEY = "taskflow_guest_profiles";
const GUEST_PROJECTS_KEY = "taskflow_guest_projects";
const GUEST_INVITATIONS_KEY = "taskflow_guest_invitations";

function getGuestData<T>(key: string): T[] {
    if (typeof window === "undefined") return [];
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return (data as Record<string, unknown>[]).map((item) => ({
            ...item,
            createdAt: new Date(item.createdAt as string),
            updatedAt: new Date(item.updatedAt as string),
        })) as unknown as T[];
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
    loading: boolean;
    setTasks: (tasks: Task[]) => void;
    setNotes: (notes: Note[]) => void;
    saveTasksToLocal: (tasks: Task[]) => void;
    saveNotesToLocal: (notes: Note[]) => void;
    refreshData: () => Promise<void>;

    createTask: (task: Partial<Task>) => Promise<Task | null>;
    updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
    updateTaskOptimistic: (id: string, updates: Partial<Task>) => void;
    deleteTask: (id: string) => Promise<void>;

    createNote: (note: Partial<Note>) => Promise<Note | null>;
    updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
    updateNoteOptimistic: (id: string, updates: Partial<Note>) => void;
    deleteNote: (id: string) => Promise<void>;

    credentials: Credential[];
    setCredentials: (credentials: Credential[]) => void;
    saveCredentialsToLocal: (credentials: Credential[]) => void;
    createCredential: (credential: Partial<Credential>) => Promise<Credential | null>;
    updateCredential: (id: string, updates: Partial<Credential>) => Promise<void>;
    updateCredentialOptimistic: (id: string, updates: Partial<Credential>) => void;
    deleteCredential: (id: string) => Promise<void>;

    uploadAttachment: (file: File) => Promise<string | null>;

    // Team Workspace extensions
    teams: Team[];
    profiles: Profile[];
    projects: Project[];
    invitations: TeamInvitation[];
    createTeam: (name: string) => Promise<Team | null>;
    addTeamMember: (teamId: string, email: string, role: string) => Promise<void>;
    removeTeamMember: (teamId: string, memberId: string) => Promise<void>;
    updateMemberRole: (teamId: string, memberId: string, role: string) => Promise<void>;
    fetchTeamMembers: (teamId: string) => Promise<TeamMember[]>;

    // Project & Invites Extensions
    createProject: (project: Partial<Project>) => Promise<Project | null>;
    updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
    deleteProject: (id: string) => Promise<void>;
    inviteTeamMember: (teamId: string, email: string, role: "leader" | "manager" | "member") => Promise<TeamInvitation | null>;
    acceptInvitation: (token: string) => Promise<void>;
    cancelInvitation: (invitationId: string) => Promise<void>;
    fetchTeamInvitations: (teamId: string) => Promise<TeamInvitation[]>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
    const { user, loading: authLoading } = useAuth();
    const realtimeCooldown = useRef<number>(0);

    // --- SWR Fetchers ---
    const fetchTasks = async (): Promise<Task[]> => {
        if (!user) return getGuestData<Task>(GUEST_TASKS_KEY);
        
        // Fetch teams first to find all tasks matching team IDs as well
        const { data: teamMemberships } = await supabase
            .from("team_members")
            .select("team_id")
            .eq("user_id", user.id);
            
        const teamIds = (teamMemberships || []).map((tm) => tm.team_id);
        
        let query = supabase.from("tasks").select("*");
        if (teamIds.length > 0) {
            query = query.or(`uid.eq.${user.id},team_id.in.(${teamIds.join(",")})`);
        } else {
            query = query.eq("uid", user.id);
        }
        
        const { data } = await query.order("task_order", { ascending: true });
        
        return (data as DbTask[] || []).map((t) => ({
            id: t.id, 
            uid: t.uid, 
            title: t.title, 
            description: t.description || undefined, 
            status: t.status as "todo" | "in-progress" | "done", 
            priority: t.priority as "low" | "medium" | "high",
            order: t.task_order, 
            dueDate: t.due_date || undefined, 
            dueTime: t.due_time || undefined, 
            recurrence: t.recurrence as "none" | "daily" | "weekly" | "weekdays" | undefined,
            teamId: t.team_id || undefined,
            projectId: t.project_id || undefined,
            assignedTo: t.assigned_to || undefined,
            estimatedHours: t.estimated_hours || 0,
            actualHours: t.actual_hours || 0,
            createdAt: new Date(t.created_at), 
            updatedAt: new Date(t.updated_at),
        }));
    };

    const fetchNotes = async (): Promise<Note[]> => {
        if (!user) return getGuestData<Note>(GUEST_NOTES_KEY).map(n => ({
            ...n, status: n.status || "active", isPinned: n.isPinned ?? false, isFavorite: n.isFavorite ?? false,
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const { data } = await supabase.from("notes").select("*").eq("uid", user.id);
        return (data as DbNote[] || []).map((d) => ({
            id: d.id, uid: d.uid, title: d.title, content: d.content, color: d.color || "#ffffff",
            status: d.status || "active", isPinned: d.is_pinned ?? false, isFavorite: d.is_favorite ?? false,
            createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    };

    const fetchCredentials = async (): Promise<Credential[]> => {
        if (!user) return getGuestData<Credential>(GUEST_CREDENTIALS_KEY).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const { data } = await supabase.from("credentials").select("*").eq("uid", user.id);
        return (data as DbCredential[] || []).map((d) => ({
            id: d.id, uid: d.uid, platform: d.platform, username: d.username, encryptedPassword: d.encrypted_password,
            url: d.url, color: d.color, notes: d.notes || "", createdAt: new Date(d.created_at), updatedAt: new Date(d.updated_at)
        })).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    };

    // --- Team, Profile, Project & Invitation Fetchers ---
    const fetchTeams = async (): Promise<Team[]> => {
        if (!user) return getGuestData<Team>(GUEST_TEAMS_KEY);
        const { data, error } = await supabase
            .from("team_members")
            .select("team_id, teams:team_id(*)")
            .eq("user_id", user.id);
            
        if (error || !data) return [];
        return (data as any[]).map((item) => {
            const t = item.teams;
            if (!t) return null;
            return {
                id: t.id,
                name: t.name,
                createdBy: t.created_by,
                createdAt: new Date(t.created_at)
            };
        }).filter(Boolean) as Team[];
    };

    const fetchProjects = async (): Promise<Project[]> => {
        if (!user) return getGuestData<Project>(GUEST_PROJECTS_KEY);
        const teamIds = teams.map((t) => t.id);
        if (teamIds.length === 0) return [];

        const { data, error } = await supabase
            .from("projects")
            .select("*")
            .in("team_id", teamIds);

        if (error || !data) return [];

        return (data as DbProject[]).map((p) => ({
            id: p.id,
            teamId: p.team_id,
            name: p.name,
            description: p.description || undefined,
            color: p.color || "#6366F1",
            status: p.status || "active",
            startDate: p.start_date,
            endDate: p.end_date || undefined,
            createdBy: p.created_by || undefined,
            createdAt: new Date(p.created_at),
            updatedAt: new Date(p.updated_at),
        }));
    };

    const fetchInvitations = async (): Promise<TeamInvitation[]> => {
        if (!user) return getGuestData<TeamInvitation>(GUEST_INVITATIONS_KEY);
        const teamIds = teams.map((t) => t.id);
        if (teamIds.length === 0) return [];

        const { data, error } = await supabase
            .from("team_invitations")
            .select("*")
            .in("team_id", teamIds);

        if (error || !data) return [];

        return (data as DbTeamInvitation[]).map((inv) => ({
            id: inv.id,
            teamId: inv.team_id,
            email: inv.email,
            role: inv.role as any,
            token: inv.token,
            status: inv.status,
            invitedBy: inv.invited_by,
            createdAt: new Date(inv.created_at),
            expiresAt: new Date(inv.expires_at),
        }));
    };

    const fetchProfiles = async (): Promise<Profile[]> => {
        if (!user) return getGuestData<Profile>(GUEST_PROFILES_KEY);
        const teamIds = teams.map((t) => t.id);
        if (teamIds.length === 0) {
            const { data } = await supabase.from("profiles").select("*").eq("id", user.id);
            return (data as DbProfile[] || []).map((p) => ({
                id: p.id,
                displayName: p.display_name || p.email,
                email: p.email,
                jobTitle: p.job_title || undefined,
                updatedAt: new Date(p.updated_at)
            }));
        }
        
        const { data, error } = await supabase
            .from("team_members")
            .select("user_id, profiles:user_id(*)")
            .in("team_id", teamIds);
            
        if (error || !data) return [];
        
        const uniqueProfiles = new Map<string, Profile>();
        (data as any[]).forEach((item) => {
            const p = item.profiles;
            if (p) {
                uniqueProfiles.set(p.id, {
                    id: p.id,
                    displayName: p.display_name || p.email,
                    email: p.email,
                    jobTitle: p.job_title || undefined,
                    updatedAt: new Date(p.updated_at)
                });
            }
        });
        return Array.from(uniqueProfiles.values());
    };

    // --- SWR Hooks ---
    const swrOpts = { fallbackData: [] as never[], dedupingInterval: 5000, revalidateOnFocus: false };
    
    const { data: teams = [], mutate: mutateTeams, isLoading: teamsLoading } = useSWR(
        authLoading ? null : (user ? `teams-${user.id}` : 'teams-guest'), fetchTeams, swrOpts
    );
    
    const { data: profiles = [], mutate: mutateProfiles, isLoading: profilesLoading } = useSWR(
        authLoading ? null : (user ? `profiles-${user.id}-${teams.map(t => t.id).join(",")}` : 'profiles-guest'), fetchProfiles, swrOpts
    );

    const { data: projects = [], mutate: mutateProjects, isLoading: projectsLoading } = useSWR(
        authLoading ? null : (user ? `projects-${user.id}-${teams.map(t => t.id).join(",")}` : 'projects-guest'), fetchProjects, swrOpts
    );

    const { data: invitations = [], mutate: mutateInvitations, isLoading: invitationsLoading } = useSWR(
        authLoading ? null : (user ? `invitations-${user.id}-${teams.map(t => t.id).join(",")}` : 'invitations-guest'), fetchInvitations, swrOpts
    );

    const { data: tasks = [], mutate: mutateTasks, isLoading: tasksLoading } = useSWR(
        authLoading ? null : (user ? `tasks-${user.id}-${teams.map(t => t.id).join(",")}` : 'tasks-guest'), fetchTasks, swrOpts
    );
    const { data: notes = [], mutate: mutateNotes, isLoading: notesLoading } = useSWR(
        authLoading ? null : (user ? `notes-${user.id}` : 'notes-guest'), fetchNotes, swrOpts
    );
    const { data: credentials = [], mutate: mutateCredentials, isLoading: credentialsLoading } = useSWR(
        authLoading ? null : (user ? `credentials-${user.id}` : 'credentials-guest'), fetchCredentials, swrOpts
    );

    const loading = authLoading || tasksLoading || notesLoading || credentialsLoading || teamsLoading || profilesLoading || projectsLoading || invitationsLoading;

    const refreshData = async () => {
        await Promise.all([mutateTasks(), mutateNotes(), mutateCredentials(), mutateProjects(), mutateInvitations()]);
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
        const credentialsSub = supabase.channel("global-credentials-rt").on("postgres_changes", { event: "*", schema: "public", table: "credentials", filter: `uid=eq.${user.id}` }, () => {
            if (Date.now() >= realtimeCooldown.current) mutateCredentials();
        }).subscribe();

        return () => {
            supabase.removeChannel(tasksSub);
            supabase.removeChannel(notesSub);
            supabase.removeChannel(credentialsSub);
        };
    }, [user, mutateTasks, mutateNotes, mutateCredentials]);

    // --- Legacy Local Save Helpers ---
    const saveTasksToLocal = (newTasks: Task[]) => { if (!user) saveGuestData(GUEST_TASKS_KEY, newTasks); };
    const saveNotesToLocal = (newNotes: Note[]) => { if (!user) saveGuestData(GUEST_NOTES_KEY, newNotes); };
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
    const setCredentials = (newCredentials: Credential[] | ((prev: Credential[]) => Credential[])) => {
        const next = typeof newCredentials === 'function' ? newCredentials(credentials) : newCredentials;
        mutateCredentials(next, false);
        saveCredentialsToLocal(next);
    };

    // --- Mutations: Tasks ---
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
                team_id: task.teamId || null,
                assigned_to: task.assignedTo || null,
            }).select().single();
            if (!error && data) {
                const nt: Task = {
                    id: data.id, 
                    uid: data.uid, 
                    title: data.title, 
                    description: data.description, 
                    status: data.status,
                    priority: data.priority, 
                    dueDate: data.due_date, 
                    dueTime: data.due_time, 
                    recurrence: data.recurrence,
                    teamId: data.team_id,
                    assignedTo: data.assigned_to,
                    order: data.task_order, 
                    createdAt: new Date(data.created_at), 
                    updatedAt: new Date(data.updated_at)
                };
                mutateTasks([...tasks, nt], false);
                return nt;
            }
            return null;
        } else {
            const nt: Task = {
                id: crypto.randomUUID(), 
                uid: "guest", 
                title: task.title || "", 
                description: task.description,
                status: task.status || "todo", 
                priority: task.priority || "medium", 
                dueDate: task.dueDate, 
                dueTime: task.dueTime,
                recurrence: task.recurrence || "none", 
                teamId: task.teamId,
                assignedTo: task.assignedTo,
                order: tasks.length, 
                createdAt: new Date(), 
                updatedAt: new Date(),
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
            const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("description" in updates) db.description = updates.description;
            if ("status" in updates) db.status = updates.status;
            if ("priority" in updates) db.priority = updates.priority;
            if ("dueDate" in updates) db.due_date = updates.dueDate || null;
            if ("dueTime" in updates) db.due_time = updates.dueTime || null;
            if ("recurrence" in updates) db.recurrence = updates.recurrence || null;
            if ("order" in updates) db.task_order = updates.order;
            if ("teamId" in updates) db.team_id = updates.teamId || null;
            if ("assignedTo" in updates) db.assigned_to = updates.assignedTo || null;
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
            const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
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
            const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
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

    // --- Team & Membership Mutators ---
    const createTeam = async (name: string): Promise<Team | null> => {
        if (user) {
            const { data: teamData, error: teamError } = await supabase
                .from("teams")
                .insert({ name, created_by: user.id })
                .select()
                .single();
            if (teamError || !teamData) return null;
            
            const { error: memberError } = await supabase
                .from("team_members")
                .insert({ team_id: teamData.id, user_id: user.id, role: "leader" });
                
            if (memberError) {
                await supabase.from("teams").delete().eq("id", teamData.id);
                return null;
            }
            
            const newTeam: Team = {
                id: teamData.id,
                name: teamData.name,
                createdBy: teamData.created_by,
                createdAt: new Date(teamData.created_at)
            };
            
            await mutateTeams([...teams, newTeam], false);
            return newTeam;
        } else {
            const teamId = crypto.randomUUID();
            const guestTeam: Team = {
                id: teamId,
                name,
                createdBy: "guest",
                createdAt: new Date()
            };
            const next = [...teams, guestTeam];
            mutateTeams(next, false);
            saveGuestData(GUEST_TEAMS_KEY, next);

            // Also create the membership record for the guest creator as "leader"
            const newMember: TeamMember = {
                id: crypto.randomUUID(),
                teamId,
                userId: "guest",
                role: "leader",
                joinedAt: new Date()
            };
            const currentGuestMembers = getGuestData<TeamMember>(GUEST_TEAM_MEMBERS_KEY);
            saveGuestData(GUEST_TEAM_MEMBERS_KEY, [...currentGuestMembers, newMember]);

            // Ensure profile exists for the guest creator
            const currentGuestProfiles = getGuestData<Profile>(GUEST_PROFILES_KEY);
            if (!currentGuestProfiles.some(p => p.id === "guest")) {
                const guestProfile: Profile = {
                    id: "guest",
                    displayName: "Guest Leader",
                    email: "guest@example.com",
                    jobTitle: "Owner",
                    updatedAt: new Date()
                };
                saveGuestData(GUEST_PROFILES_KEY, [...currentGuestProfiles, guestProfile]);
            }

            await mutateProfiles();
            return guestTeam;
        }
    };

    const addTeamMember = async (teamId: string, email: string, role: string): Promise<void> => {
        if (user) {
            const { data: profileData, error: profileError } = await supabase
                .from("profiles")
                .select("id")
                .eq("email", email.trim().toLowerCase())
                .maybeSingle();
                
            if (profileError || !profileData) {
                throw new Error("User with this email not found. They must sign up first.");
            }
            
            const { error } = await supabase
                .from("team_members")
                .insert({ team_id: teamId, user_id: profileData.id, role });
                
            if (error) throw new Error(error.message);
            
            await mutateProfiles();
        } else {
            const fakeId = crypto.randomUUID();
            const fakeProfile: Profile = {
                id: fakeId,
                displayName: email.split("@")[0],
                email,
                jobTitle: "Guest Member",
                updatedAt: new Date()
            };
            
            const currentGuestProfiles = getGuestData<Profile>(GUEST_PROFILES_KEY);
            saveGuestData(GUEST_PROFILES_KEY, [...currentGuestProfiles, fakeProfile]);
            
            const newMember: TeamMember = {
                id: crypto.randomUUID(),
                teamId,
                userId: fakeId,
                role: role as any,
                joinedAt: new Date()
            };
            const currentGuestMembers = getGuestData<TeamMember>(GUEST_TEAM_MEMBERS_KEY);
            saveGuestData(GUEST_TEAM_MEMBERS_KEY, [...currentGuestMembers, newMember]);
            
            await mutateProfiles();
        }
    };

    const removeTeamMember = async (teamId: string, memberId: string): Promise<void> => {
        if (user) {
            const { error } = await supabase
                .from("team_members")
                .delete()
                .eq("team_id", teamId)
                .eq("user_id", memberId);
                
            if (error) throw new Error(error.message);
            await mutateProfiles();
        } else {
            const currentGuestMembers = getGuestData<TeamMember>(GUEST_TEAM_MEMBERS_KEY);
            const next = currentGuestMembers.filter(tm => !(tm.teamId === teamId && tm.userId === memberId));
            saveGuestData(GUEST_TEAM_MEMBERS_KEY, next);
            await mutateProfiles();
        }
    };

    const updateMemberRole = async (teamId: string, memberId: string, role: string): Promise<void> => {
        if (user) {
            const { error } = await supabase
                .from("team_members")
                .update({ role })
                .eq("team_id", teamId)
                .eq("user_id", memberId);
                
            if (error) throw new Error(error.message);
            await mutateProfiles();
        } else {
            const currentGuestMembers = getGuestData<TeamMember>(GUEST_TEAM_MEMBERS_KEY);
            const next = currentGuestMembers.map(tm => 
                (tm.teamId === teamId && tm.userId === memberId) ? { ...tm, role: role as any } : tm
            );
            saveGuestData(GUEST_TEAM_MEMBERS_KEY, next);
            await mutateProfiles();
        }
    };

    const fetchTeamMembers = async (teamId: string): Promise<TeamMember[]> => {
        if (!user) {
            const currentGuestMembers = getGuestData<TeamMember>(GUEST_TEAM_MEMBERS_KEY);
            const currentGuestProfiles = getGuestData<Profile>(GUEST_PROFILES_KEY);
            
            return currentGuestMembers
                .filter(tm => tm.teamId === teamId)
                .map(tm => ({
                    ...tm,
                    profile: currentGuestProfiles.find(p => p.id === tm.userId) || {
                        id: tm.userId,
                        displayName: "Guest User",
                        email: "guest@example.com",
                        updatedAt: new Date()
                    }
                }));
        }
        
        const { data, error } = await supabase
            .from("team_members")
            .select("id, team_id, user_id, role, joined_at, profiles:user_id(*)")
            .eq("team_id", teamId);
            
        if (error || !data) return [];
        
        return (data as any[]).map(item => ({
            id: item.id,
            teamId: item.team_id,
            userId: item.user_id,
            role: item.role as any,
            joinedAt: new Date(item.joined_at),
            profile: item.profiles ? {
                id: item.profiles.id,
                displayName: item.profiles.display_name || item.profiles.email,
                email: item.profiles.email,
                jobTitle: item.profiles.job_title || undefined,
                updatedAt: new Date(item.profiles.updated_at)
            } : undefined
        }));
    };

    // --- Project Operations ---
    const createProject = async (projectData: Partial<Project>): Promise<Project | null> => {
        if (!projectData.teamId || !projectData.name) return null;

        if (user) {
            const { data, error } = await supabase
                .from("projects")
                .insert([{
                    team_id: projectData.teamId,
                    name: projectData.name,
                    description: projectData.description || null,
                    color: projectData.color || "#6366F1",
                    status: projectData.status || "active",
                    start_date: projectData.startDate || new Date().toISOString().split("T")[0],
                    end_date: projectData.endDate || null,
                    created_by: user.id
                }])
                .select()
                .single();

            if (error || !data) throw new Error(error?.message || "Failed to create project");
            await mutateProjects();
            return {
                id: data.id,
                teamId: data.team_id,
                name: data.name,
                description: data.description || undefined,
                color: data.color || "#6366F1",
                status: data.status,
                startDate: data.start_date,
                endDate: data.end_date || undefined,
                createdBy: data.created_by || undefined,
                createdAt: new Date(data.created_at),
                updatedAt: new Date(data.updated_at),
            };
        } else {
            const newProject: Project = {
                id: `guest_proj_${Date.now()}`,
                teamId: projectData.teamId,
                name: projectData.name,
                description: projectData.description,
                color: projectData.color || "#6366F1",
                status: projectData.status || "active",
                startDate: projectData.startDate || new Date().toISOString().split("T")[0],
                endDate: projectData.endDate,
                createdBy: "guest",
                createdAt: new Date(),
                updatedAt: new Date()
            };
            const currentGuestProjects = getGuestData<Project>(GUEST_PROJECTS_KEY);
            saveGuestData(GUEST_PROJECTS_KEY, [...currentGuestProjects, newProject]);
            await mutateProjects();
            return newProject;
        }
    };

    const updateProject = async (id: string, updates: Partial<Project>): Promise<void> => {
        if (user) {
            const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
            if (updates.name !== undefined) dbUpdates.name = updates.name;
            if (updates.description !== undefined) dbUpdates.description = updates.description;
            if (updates.color !== undefined) dbUpdates.color = updates.color;
            if (updates.status !== undefined) dbUpdates.status = updates.status;
            if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate;
            if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate;

            const { error } = await supabase.from("projects").update(dbUpdates).eq("id", id);
            if (error) throw new Error(error.message);
            await mutateProjects();
        } else {
            const currentProjects = getGuestData<Project>(GUEST_PROJECTS_KEY);
            const next = currentProjects.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p);
            saveGuestData(GUEST_PROJECTS_KEY, next);
            await mutateProjects();
        }
    };

    const deleteProject = async (id: string): Promise<void> => {
        if (user) {
            const { error } = await supabase.from("projects").delete().eq("id", id);
            if (error) throw new Error(error.message);
            await mutateProjects();
        } else {
            const currentProjects = getGuestData<Project>(GUEST_PROJECTS_KEY);
            const next = currentProjects.filter(p => p.id !== id);
            saveGuestData(GUEST_PROJECTS_KEY, next);
            await mutateProjects();
        }
    };

    // --- Invitation Operations ---
    const inviteTeamMember = async (teamId: string, email: string, role: "leader" | "manager" | "member"): Promise<TeamInvitation | null> => {
        const token = `inv_${Math.random().toString(36).substring(2)}${Date.now()}`;
        if (user) {
            const { data, error } = await supabase
                .from("team_invitations")
                .insert([{
                    team_id: teamId,
                    email: email.toLowerCase(),
                    role: role,
                    token: token,
                    status: "pending",
                    invited_by: user.id
                }])
                .select()
                .single();

            if (error || !data) throw new Error(error?.message || "Failed to create invite");
            await mutateInvitations();
            return {
                id: data.id,
                teamId: data.team_id,
                email: data.email,
                role: data.role as any,
                token: data.token,
                status: data.status,
                invitedBy: data.invited_by,
                createdAt: new Date(data.created_at),
                expiresAt: new Date(data.expires_at)
            };
        } else {
            const newInvite: TeamInvitation = {
                id: `guest_inv_${Date.now()}`,
                teamId,
                email,
                role,
                token,
                status: "pending",
                invitedBy: "guest",
                createdAt: new Date(),
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            };
            const currentInvites = getGuestData<TeamInvitation>(GUEST_INVITATIONS_KEY);
            saveGuestData(GUEST_INVITATIONS_KEY, [...currentInvites, newInvite]);
            await mutateInvitations();
            return newInvite;
        }
    };

    const acceptInvitation = async (token: string): Promise<void> => {
        if (user) {
            const { data: inv, error: invErr } = await supabase
                .from("team_invitations")
                .select("*")
                .eq("token", token)
                .eq("status", "pending")
                .single();

            if (invErr || !inv) throw new Error("Invalid or expired invitation token");

            // Insert member
            await supabase.from("team_members").insert([{
                team_id: inv.team_id,
                user_id: user.id,
                role: inv.role
            }]);

            // Update invite status
            await supabase.from("team_invitations").update({ status: "accepted" }).eq("id", inv.id);
            await Promise.all([mutateTeams(), mutateInvitations()]);
        } else {
            const currentInvites = getGuestData<TeamInvitation>(GUEST_INVITATIONS_KEY);
            const next = currentInvites.map(i => i.token === token ? { ...i, status: "accepted" as const } : i);
            saveGuestData(GUEST_INVITATIONS_KEY, next);
            await mutateInvitations();
        }
    };

    const cancelInvitation = async (invitationId: string): Promise<void> => {
        if (user) {
            await supabase.from("team_invitations").delete().eq("id", invitationId);
            await mutateInvitations();
        } else {
            const currentInvites = getGuestData<TeamInvitation>(GUEST_INVITATIONS_KEY);
            const next = currentInvites.filter(i => i.id !== invitationId);
            saveGuestData(GUEST_INVITATIONS_KEY, next);
            await mutateInvitations();
        }
    };

    const fetchTeamInvitations = async (teamId: string): Promise<TeamInvitation[]> => {
        if (!user) {
            const currentInvites = getGuestData<TeamInvitation>(GUEST_INVITATIONS_KEY);
            return currentInvites.filter(i => i.teamId === teamId);
        }
        const { data } = await supabase.from("team_invitations").select("*").eq("team_id", teamId);
        return (data || []).map(inv => ({
            id: inv.id,
            teamId: inv.team_id,
            email: inv.email,
            role: inv.role as any,
            token: inv.token,
            status: inv.status,
            invitedBy: inv.invited_by,
            createdAt: new Date(inv.created_at),
            expiresAt: new Date(inv.expires_at)
        }));
    };

    return (
        <DataContext.Provider value={{
            tasks, notes, credentials, loading,
            setTasks, setNotes, setCredentials,
            saveTasksToLocal, saveNotesToLocal, saveCredentialsToLocal, refreshData,
            createTask, updateTask, updateTaskOptimistic, deleteTask,
            createNote, updateNote, updateNoteOptimistic, deleteNote,
            createCredential, updateCredential, updateCredentialOptimistic, deleteCredential,
            uploadAttachment,
            
            // Teams & Projects State
            teams,
            profiles,
            projects,
            invitations,
            createTeam,
            addTeamMember,
            removeTeamMember,
            updateMemberRole,
            fetchTeamMembers,
            createProject,
            updateProject,
            deleteProject,
            inviteTeamMember,
            acceptInvitation,
            cancelInvitation,
            fetchTeamInvitations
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
