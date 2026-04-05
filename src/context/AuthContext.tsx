"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { Task, Note } from "@/types";
import { supabase } from "@/lib/supabase";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";

interface AuthContextType {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, name: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Migrate guest data from localStorage to Supabase
async function migrateGuestData(userId: string) {
    try {
        // Migrate tasks
        const tasksRaw = localStorage.getItem(GUEST_TASKS_KEY);
        if (tasksRaw) {
            const tasks = JSON.parse(tasksRaw) as Task[];
            if (tasks.length > 0) {
                const tasksToInsert = tasks.map((t, i: number) => ({
                    uid: userId,
                    title: t.title,
                    description: t.description || "",
                    status: t.status || "todo",
                    priority: t.priority || "medium",
                    task_order: i,
                }));
                await supabase.from("tasks").insert(tasksToInsert);
                localStorage.removeItem(GUEST_TASKS_KEY);
            }
        }

        // Migrate notes
        const notesRaw = localStorage.getItem(GUEST_NOTES_KEY);
        if (notesRaw) {
            const notes = JSON.parse(notesRaw) as Note[];
            if (notes.length > 0) {
                const notesToInsert = notes.map((n) => ({
                    uid: userId,
                    title: n.title,
                    content: n.content || "",
                    color: n.color || "#ffffff",
                }));
                await supabase.from("notes").insert(notesToInsert);
                localStorage.removeItem(GUEST_NOTES_KEY);
            }
        }
    } catch (err) {
        console.error("Error migrating guest data:", err);
    }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);
        });

        // Listen for changes on auth state
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);

            // When user signs up or signs in, migrate guest data
            if ((event === "SIGNED_IN") && session?.user) {
                await migrateGuestData(session.user.id);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const signIn = async (email: string, password: string) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
    };

    const signUp = async (email: string, password: string, name: string) => {
        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    display_name: name,
                },
                emailRedirectTo: `${window.location.origin}/login`,
            }
        });
        if (error) throw error;
    };

    const logout = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
    };

    return (
        <AuthContext.Provider
            value={{ user, session, loading, signIn, signUp, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
