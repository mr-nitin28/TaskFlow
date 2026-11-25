"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { Task, Note } from "@/types";
import { supabase } from "@/lib/supabase";

const GUEST_TASKS_KEY = "taskflow_guest_tasks";
const GUEST_NOTES_KEY = "taskflow_guest_notes";
const GUEST_CREDENTIALS_KEY = "taskflow_guest_credentials";
const GUEST_TEAMS_KEY = "taskflow_guest_teams";
const GUEST_PROJECTS_KEY = "taskflow_guest_projects";
const GUEST_TEST_CASES_KEY = "taskflow_guest_test_cases";
const GUEST_TEST_RUNS_KEY = "taskflow_guest_test_runs";
const GUEST_BUGS_KEY = "taskflow_guest_bugs";
const GUEST_RISKS_KEY = "taskflow_guest_risks";

interface AuthContextType {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, name: string) => Promise<{ needsEmailConfirmation: boolean }>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Migrate all guest data from localStorage to Supabase upon sign up / sign in
async function migrateGuestData(userId: string) {
    if (typeof window === "undefined") return;
    try {
        const teamIdMap: Record<string, string> = {};
        const projectIdMap: Record<string, string> = {};

        // 1. Migrate Teams
        const teamsRaw = localStorage.getItem(GUEST_TEAMS_KEY);
        if (teamsRaw) {
            const guestTeams = JSON.parse(teamsRaw) as Array<{ id: string; name: string }>;
            for (const gt of guestTeams) {
                const newTeamId = crypto.randomUUID();
                const { error: teamErr } = await supabase
                    .from("teams")
                    .insert({ id: newTeamId, name: gt.name, created_by: userId });
                if (!teamErr) {
                    await supabase
                        .from("team_members")
                        .upsert({ team_id: newTeamId, user_id: userId, role: "leader" }, { onConflict: "team_id,user_id" });
                    teamIdMap[gt.id] = newTeamId;
                }
            }
            localStorage.removeItem(GUEST_TEAMS_KEY);
            localStorage.removeItem("taskflow_guest_team_members");
            localStorage.removeItem("taskflow_guest_profiles");
        }

        // Find or auto-provision user's default workspace
        let fallbackTeamId = Object.values(teamIdMap)[0];
        if (!fallbackTeamId) {
            const { data: existingTeams } = await supabase
                .from("teams")
                .select("id")
                .eq("created_by", userId)
                .limit(1);
            if (existingTeams && existingTeams.length > 0) {
                fallbackTeamId = existingTeams[0].id;
            } else {
                const defaultTeamId = crypto.randomUUID();
                const { error: defaultErr } = await supabase
                    .from("teams")
                    .insert({ id: defaultTeamId, name: "My Workspace", created_by: userId });
                if (!defaultErr) {
                    await supabase
                        .from("team_members")
                        .upsert({ team_id: defaultTeamId, user_id: userId, role: "leader" }, { onConflict: "team_id,user_id" });
                    fallbackTeamId = defaultTeamId;
                }
            }
        }

        // 2. Migrate Projects
        const projectsRaw = localStorage.getItem(GUEST_PROJECTS_KEY);
        if (projectsRaw) {
            const guestProjects = JSON.parse(projectsRaw) as Array<{
                id: string; teamId: string; name: string; description?: string; color?: string;
                status?: string; startDate?: string; endDate?: string;
            }>;
            for (const gp of guestProjects) {
                const targetTeamId = teamIdMap[gp.teamId] || fallbackTeamId;
                if (targetTeamId) {
                    const newProjId = crypto.randomUUID();
                    const { error: projErr } = await supabase.from("projects").insert({
                        id: newProjId,
                        team_id: targetTeamId,
                        name: gp.name,
                        description: gp.description || null,
                        color: gp.color || "#6366F1",
                        status: gp.status || "active",
                        start_date: gp.startDate || new Date().toISOString().split("T")[0],
                        end_date: gp.endDate || null,
                        created_by: userId
                    });
                    if (!projErr) {
                        projectIdMap[gp.id] = newProjId;
                    }
                }
            }
            localStorage.removeItem(GUEST_PROJECTS_KEY);
        }

        // 3. Migrate Tasks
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
                    due_date: t.dueDate || null,
                    due_time: t.dueTime || null,
                    recurrence: t.recurrence || null,
                    task_order: i,
                    team_id: t.teamId ? (teamIdMap[t.teamId] || fallbackTeamId || null) : null,
                    project_id: t.projectId ? (projectIdMap[t.projectId] || null) : null,
                    assigned_to: userId
                }));
                await supabase.from("tasks").insert(tasksToInsert);
                localStorage.removeItem(GUEST_TASKS_KEY);
            }
        }

        // 4. Migrate Notes
        const notesRaw = localStorage.getItem(GUEST_NOTES_KEY);
        if (notesRaw) {
            const notes = JSON.parse(notesRaw) as Note[];
            if (notes.length > 0) {
                const notesToInsert = notes.map((n) => ({
                    uid: userId,
                    title: n.title,
                    content: n.content || "",
                    color: n.color || "#ffffff",
                    status: n.status || "active",
                    is_pinned: n.isPinned || false,
                    is_favorite: n.isFavorite || false
                }));
                await supabase.from("notes").insert(notesToInsert);
                localStorage.removeItem(GUEST_NOTES_KEY);
            }
        }

        // 5. Migrate Credentials
        const credsRaw = localStorage.getItem(GUEST_CREDENTIALS_KEY);
        if (credsRaw) {
            const creds = JSON.parse(credsRaw) as Array<Record<string, unknown>>;
            if (creds.length > 0) {
                const credsToInsert = creds.map((c) => ({
                    uid: userId,
                    title: c.title,
                    username: c.username,
                    encrypted_data: c.encryptedData || c.encrypted_data,
                    url: c.url,
                    color: c.color,
                    notes: c.notes || ""
                }));
                await supabase.from("credentials").insert(credsToInsert);
                localStorage.removeItem(GUEST_CREDENTIALS_KEY);
            }
        }

        // 6. Migrate QA Test Cases, Bugs & Risks
        const casesRaw = localStorage.getItem(GUEST_TEST_CASES_KEY);
        const testCaseIdMap: Record<string, string> = {};
        if (casesRaw) {
            const guestCases = JSON.parse(casesRaw) as Array<Record<string, unknown>>;
            for (const tc of guestCases) {
                const targetProjId = projectIdMap[tc.projectId as string];
                const targetTeamId = teamIdMap[tc.teamId as string] || fallbackTeamId;
                if (targetProjId && targetTeamId) {
                    const newTcId = crypto.randomUUID();
                    const { error } = await supabase.from("test_cases").insert({
                        id: newTcId,
                        display_id: tc.displayId,
                        project_id: targetProjId,
                        team_id: targetTeamId,
                        module: tc.module || "General",
                        test_scenario: tc.testScenario,
                        priority: tc.priority || "medium",
                        severity: tc.severity || "medium",
                        test_steps: tc.testSteps,
                        test_data: tc.testData || "",
                        expected_result: tc.expectedResult,
                        status: tc.status || "active",
                        created_by: userId
                    });
                    if (!error) testCaseIdMap[tc.id as string] = newTcId;
                }
            }
            localStorage.removeItem(GUEST_TEST_CASES_KEY);
        }

        const bugsRaw = localStorage.getItem(GUEST_BUGS_KEY);
        if (bugsRaw) {
            const guestBugs = JSON.parse(bugsRaw) as Array<Record<string, unknown>>;
            for (const b of guestBugs) {
                const targetProjId = projectIdMap[b.projectId as string];
                const targetTeamId = teamIdMap[b.teamId as string] || fallbackTeamId;
                if (targetProjId && targetTeamId) {
                    await supabase.from("bugs").insert({
                        display_id: b.displayId,
                        project_id: targetProjId,
                        team_id: targetTeamId,
                        linked_test_id: b.linkedTestId ? (testCaseIdMap[b.linkedTestId as string] || null) : null,
                        linked_test_display_id: b.linkedTestDisplayId || null,
                        title: b.title,
                        severity: b.severity || "medium",
                        priority: b.priority || "medium",
                        steps_to_reproduce: b.stepsToReproduce,
                        expected_result: b.expectedResult,
                        actual_result: b.actualResult,
                        proof_type: b.proofType || "none",
                        proof_content: b.proofContent || null,
                        proof_contributor_name: b.proofContributorName || null,
                        resolution_status: b.resolutionStatus || "open",
                        reporter_id: userId
                    });
                }
            }
            localStorage.removeItem(GUEST_BUGS_KEY);
        }

        const risksRaw = localStorage.getItem(GUEST_RISKS_KEY);
        if (risksRaw) {
            const guestRisks = JSON.parse(risksRaw) as Array<Record<string, unknown>>;
            for (const r of guestRisks) {
                const targetProjId = projectIdMap[r.projectId as string];
                const targetTeamId = teamIdMap[r.teamId as string] || fallbackTeamId;
                if (targetProjId && targetTeamId) {
                    await supabase.from("risks").insert({
                        display_id: r.displayId,
                        project_id: targetProjId,
                        team_id: targetTeamId,
                        asset_name: r.assetName,
                        threat_description: r.threatDescription,
                        likelihood: r.likelihood || 3,
                        impact: r.impact || 3,
                        score: r.score || 9,
                        level: r.level || "medium",
                        mitigation: r.mitigation,
                        status: r.status || "open",
                        owner_id: userId,
                        owner_name: r.ownerName || null
                    });
                }
            }
            localStorage.removeItem(GUEST_RISKS_KEY);
        }

        localStorage.removeItem(GUEST_TEST_RUNS_KEY);
        localStorage.removeItem("taskflow_guest_invitations");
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
        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
        });
        if (error) throw error;
    };

    const signUp = async (email: string, password: string, name: string): Promise<{ needsEmailConfirmation: boolean }> => {
        const { data, error } = await supabase.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options: {
                data: {
                    display_name: name.trim(),
                },
                emailRedirectTo: `${window.location.origin}/login`,
            }
        });
        if (error) throw error;
        return {
            needsEmailConfirmation: Boolean(data.user && !data.session),
        };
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
