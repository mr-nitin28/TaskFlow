"use client";

import React, { createContext, useContext, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";
import {
    Task, Note, Credential, NoteStatus, Team, TeamMember, Profile, Project,
    TeamInvitation, ProjectStatus, InviteStatus,
    TestCase, TestRun, BugReport, RiskItem,
    TestPriority, TestSeverity, TestRunOutcome, TestCaseStatus,
    BugSeverity, BugPriority, BugResolutionStatus, BugProofType,
    RiskLikelihood, RiskImpact, RiskLevel, RiskStatus
} from "@/types";
import { calculateRiskScore, getRiskLevel } from "@/lib/riskScoring";
import { getNextDisplayId } from "@/lib/testBugHelpers";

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

interface DbTestCase {
    id: string;
    display_id: string;
    project_id: string;
    team_id: string;
    module: string;
    test_scenario: string;
    priority: string;
    severity: string;
    test_steps: string;
    test_data: string;
    expected_result: string;
    status: string;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

interface DbTestRun {
    id: string;
    test_case_id: string;
    project_id: string;
    release_version: string;
    snapshot_steps: string;
    snapshot_test_data: string;
    snapshot_expected_result: string;
    actual_result: string;
    outcome: string;
    notes: string | null;
    tester_id: string | null;
    tester_name: string;
    linked_bug_ids: string[] | null;
    executed_at: string;
    created_at: string;
}

interface DbBugReport {
    id: string;
    display_id: string;
    project_id: string;
    team_id: string;
    linked_test_id: string | null;
    linked_test_display_id: string | null;
    linked_test_run_id: string | null;
    linked_task_id: string | null;
    title: string;
    severity: string;
    priority: string;
    steps_to_reproduce: string;
    expected_result: string;
    actual_result: string;
    resolution_status: string;
    reopen_reason: string | null;
    proof_type: string;
    proof_content: string | null;
    proof_contributor_name: string | null;
    proof_updated_at: string | null;
    reported_by: string | null;
    reported_by_name: string | null;
    created_at: string;
    updated_at: string;
}

interface DbRiskItem {
    id: string;
    display_id: string;
    project_id: string;
    team_id: string;
    asset_name: string;
    threat_description: string;
    likelihood: number;
    impact: number;
    score: number;
    level: string;
    mitigation: string;
    owner_id: string | null;
    owner_name: string | null;
    review_date: string | null;
    status: string;
    linked_bug_id: string | null;
    linked_bug_display_id: string | null;
    linked_test_run_id: string | null;
    linked_task_id: string | null;
    created_by: string | null;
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
const GUEST_TEST_CASES_KEY = "taskflow_guest_test_cases";
const GUEST_TEST_RUNS_KEY = "taskflow_guest_test_runs";
const GUEST_BUGS_KEY = "taskflow_guest_bugs";
const GUEST_RISKS_KEY = "taskflow_guest_risks";

function getGuestData<T>(key: string): T[] {
    if (typeof window === "undefined") return [];
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return (data as Record<string, unknown>[]).map((item) => ({
            ...item,
            createdAt: item.createdAt ? new Date(item.createdAt as string) : new Date(),
            updatedAt: item.updatedAt ? new Date(item.updatedAt as string) : new Date(),
            executedAt: item.executedAt ? new Date(item.executedAt as string) : undefined,
            proofUpdatedAt: item.proofUpdatedAt ? new Date(item.proofUpdatedAt as string) : undefined,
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
    ensureWorkspaceProject: (preferredProjectId?: string) => Promise<{ projectId: string; teamId: string }>;
    createProject: (project: Partial<Project>) => Promise<Project | null>;
    updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
    deleteProject: (id: string) => Promise<void>;
    inviteTeamMember: (teamId: string, email: string, role: "leader" | "manager" | "member") => Promise<TeamInvitation | null>;
    acceptInvitation: (token: string) => Promise<void>;
    cancelInvitation: (invitationId: string) => Promise<void>;
    fetchTeamInvitations: (teamId: string) => Promise<TeamInvitation[]>;

    // ── Test Cases, Bugs & Risks Extensions ────────────────
    testCases: TestCase[];
    testRuns: TestRun[];
    bugs: BugReport[];
    risks: RiskItem[];
    createTestCase: (tc: Partial<TestCase>) => Promise<TestCase | null>;
    updateTestCase: (id: string, updates: Partial<TestCase>) => Promise<void>;
    deleteTestCase: (id: string) => Promise<void>;
    createTestRun: (run: Partial<TestRun>) => Promise<TestRun | null>;
    linkBugToTestRun: (runId: string, bugId: string) => Promise<void>;
    createBug: (bug: Partial<BugReport>) => Promise<BugReport | null>;
    updateBug: (id: string, updates: Partial<BugReport>) => Promise<void>;
    deleteBug: (id: string) => Promise<void>;
    createRisk: (risk: Partial<RiskItem>) => Promise<RiskItem | null>;
    updateRisk: (id: string, updates: Partial<RiskItem>) => Promise<void>;
    deleteRisk: (id: string) => Promise<void>;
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

        // 0. Auto-claim any pending invitations for this user's email
        if (user.email) {
            try {
                const { data: pendingInvites } = await supabase
                    .from("team_invitations")
                    .select("id, team_id, role")
                    .eq("email", user.email.toLowerCase())
                    .eq("status", "pending");

                if (pendingInvites && pendingInvites.length > 0) {
                    for (const inv of pendingInvites) {
                        await supabase
                            .from("team_members")
                            .upsert(
                                { team_id: inv.team_id, user_id: user.id, role: inv.role },
                                { onConflict: "team_id,user_id" }
                            );
                        await supabase
                            .from("team_invitations")
                            .update({ status: "accepted" })
                            .eq("id", inv.id);
                    }
                }
            } catch (err) {
                console.error("Error auto-claiming team invitations:", err);
            }
        }

        // 1. Fetch teams where user is an active member
        const { data: memberData, error: memberError } = await supabase
            .from("team_members")
            .select("team_id, teams:team_id(*)")
            .eq("user_id", user.id);
            
        let userTeams: Team[] = [];
        if (!memberError && memberData) {
            userTeams = (memberData as unknown as { teams: DbTeam | null }[]).map((item) => {
                const t = item.teams;
                if (!t) return null;
                return {
                    id: t.id,
                    name: t.name,
                    createdBy: t.created_by,
                    createdAt: new Date(t.created_at)
                };
            }).filter(Boolean) as Team[];
        }

        // 2. Also check teams created by the user (self-heal missing membership rows)
        const { data: createdTeams } = await supabase
            .from("teams")
            .select("*")
            .eq("created_by", user.id);

        if (createdTeams && createdTeams.length > 0) {
            for (const ct of createdTeams as DbTeam[]) {
                if (!userTeams.some(t => t.id === ct.id)) {
                    userTeams.push({
                        id: ct.id,
                        name: ct.name,
                        createdBy: ct.created_by,
                        createdAt: new Date(ct.created_at)
                    });
                    // Self-heal membership in database
                    supabase
                        .from("team_members")
                        .upsert(
                            { team_id: ct.id, user_id: user.id, role: "leader" },
                            { onConflict: "team_id,user_id" }
                        )
                        .then(() => {});
                }
            }
        }

        // 3. Auto-provision default workspace if registered user has zero teams
        if (userTeams.length === 0) {
            const teamId = crypto.randomUUID();
            const { error: teamInsertErr } = await supabase
                .from("teams")
                .insert({ id: teamId, name: "My Workspace", created_by: user.id });

            if (!teamInsertErr) {
                await supabase
                    .from("team_members")
                    .upsert(
                        { team_id: teamId, user_id: user.id, role: "leader" },
                        { onConflict: "team_id,user_id" }
                    );

                userTeams = [{
                    id: teamId,
                    name: "My Workspace",
                    createdBy: user.id,
                    createdAt: new Date()
                }];
            }
        }

        return userTeams;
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
            role: inv.role as TeamMember["role"],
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
        (data as unknown as { user_id: string; profiles: DbProfile | null }[]).forEach((item) => {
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

    const fetchTestCases = async (): Promise<TestCase[]> => {
        if (!user) return getGuestData<TestCase>(GUEST_TEST_CASES_KEY);
        const teamIds = teams.map((t) => t.id);
        if (teamIds.length === 0) return [];
        const { data, error } = await supabase
            .from("test_cases")
            .select("*")
            .in("team_id", teamIds);
        if (error || !data) return [];
        return (data as DbTestCase[]).map((tc) => ({
            id: tc.id,
            displayId: tc.display_id,
            projectId: tc.project_id,
            teamId: tc.team_id,
            module: tc.module,
            testScenario: tc.test_scenario,
            priority: tc.priority as TestPriority,
            severity: tc.severity as TestSeverity,
            testSteps: tc.test_steps,
            testData: tc.test_data,
            expectedResult: tc.expected_result,
            status: tc.status as TestCaseStatus,
            createdBy: tc.created_by || undefined,
            createdAt: new Date(tc.created_at),
            updatedAt: new Date(tc.updated_at),
        }));
    };

    const fetchTestRuns = async (): Promise<TestRun[]> => {
        if (!user) return getGuestData<TestRun>(GUEST_TEST_RUNS_KEY);
        const projectIds = projects.map((p) => p.id);
        if (projectIds.length === 0) return [];
        const { data, error } = await supabase
            .from("test_runs")
            .select("*")
            .in("project_id", projectIds);
        if (error || !data) return [];
        return (data as DbTestRun[]).map((tr) => ({
            id: tr.id,
            testCaseId: tr.test_case_id,
            projectId: tr.project_id,
            releaseVersion: tr.release_version,
            snapshotSteps: tr.snapshot_steps,
            snapshotTestData: tr.snapshot_test_data,
            snapshotExpectedResult: tr.snapshot_expected_result,
            actualResult: tr.actual_result,
            outcome: tr.outcome as TestRunOutcome,
            notes: tr.notes || undefined,
            testerId: tr.tester_id || undefined,
            testerName: tr.tester_name,
            linkedBugIds: tr.linked_bug_ids || [],
            executedAt: new Date(tr.executed_at),
            createdAt: new Date(tr.created_at),
        }));
    };

    const fetchBugs = async (): Promise<BugReport[]> => {
        if (!user) return getGuestData<BugReport>(GUEST_BUGS_KEY);
        const teamIds = teams.map((t) => t.id);
        if (teamIds.length === 0) return [];
        const { data, error } = await supabase
            .from("bugs")
            .select("*")
            .in("team_id", teamIds);
        if (error || !data) return [];
        return (data as DbBugReport[]).map((b) => ({
            id: b.id,
            displayId: b.display_id,
            projectId: b.project_id,
            teamId: b.team_id,
            linkedTestId: b.linked_test_id || undefined,
            linkedTestDisplayId: b.linked_test_display_id || undefined,
            linkedTestRunId: b.linked_test_run_id || undefined,
            linkedTaskId: b.linked_task_id || undefined,
            title: b.title,
            severity: b.severity as BugSeverity,
            priority: b.priority as BugPriority,
            stepsToReproduce: b.steps_to_reproduce,
            expectedResult: b.expected_result,
            actualResult: b.actual_result,
            resolutionStatus: b.resolution_status as BugResolutionStatus,
            reopenReason: b.reopen_reason || undefined,
            proofType: (b.proof_type || "none") as BugProofType,
            proofContent: b.proof_content || undefined,
            proofContributorName: b.proof_contributor_name || undefined,
            proofUpdatedAt: b.proof_updated_at ? new Date(b.proof_updated_at) : undefined,
            reportedBy: b.reported_by || undefined,
            reportedByName: b.reported_by_name || undefined,
            createdAt: new Date(b.created_at),
            updatedAt: new Date(b.updated_at),
        }));
    };

    const fetchRisks = async (): Promise<RiskItem[]> => {
        if (!user) return getGuestData<RiskItem>(GUEST_RISKS_KEY);
        const teamIds = teams.map((t) => t.id);
        if (teamIds.length === 0) return [];
        const { data, error } = await supabase
            .from("risks")
            .select("*")
            .in("team_id", teamIds);
        if (error || !data) return [];
        return (data as DbRiskItem[]).map((r) => ({
            id: r.id,
            displayId: r.display_id,
            projectId: r.project_id,
            teamId: r.team_id,
            assetName: r.asset_name,
            threatDescription: r.threat_description,
            likelihood: r.likelihood as RiskLikelihood,
            impact: r.impact as RiskImpact,
            score: r.score,
            level: r.level as RiskLevel,
            mitigation: r.mitigation,
            ownerId: r.owner_id || undefined,
            ownerName: r.owner_name || undefined,
            reviewDate: r.review_date || undefined,
            status: r.status as RiskStatus,
            linkedBugId: r.linked_bug_id || undefined,
            linkedBugDisplayId: r.linked_bug_display_id || undefined,
            linkedTestRunId: r.linked_test_run_id || undefined,
            linkedTaskId: r.linked_task_id || undefined,
            createdBy: r.created_by || undefined,
            createdAt: new Date(r.created_at),
            updatedAt: new Date(r.updated_at),
        }));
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

    const { data: testCases = [], mutate: mutateTestCases, isLoading: testCasesLoading } = useSWR(
        authLoading ? null : (user ? `test-cases-${user.id}-${projects.map(p => p.id).join(",")}` : 'test-cases-guest'), fetchTestCases, swrOpts
    );
    const { data: testRuns = [], mutate: mutateTestRuns, isLoading: testRunsLoading } = useSWR(
        authLoading ? null : (user ? `test-runs-${user.id}-${projects.map(p => p.id).join(",")}` : 'test-runs-guest'), fetchTestRuns, swrOpts
    );
    const { data: bugs = [], mutate: mutateBugs, isLoading: bugsLoading } = useSWR(
        authLoading ? null : (user ? `bugs-${user.id}-${projects.map(p => p.id).join(",")}` : 'bugs-guest'), fetchBugs, swrOpts
    );
    const { data: risks = [], mutate: mutateRisks, isLoading: risksLoading } = useSWR(
        authLoading ? null : (user ? `risks-${user.id}-${projects.map(p => p.id).join(",")}` : 'risks-guest'), fetchRisks, swrOpts
    );

    const loading = authLoading || tasksLoading || notesLoading || credentialsLoading || teamsLoading || profilesLoading || projectsLoading || invitationsLoading || testCasesLoading || testRunsLoading || bugsLoading || risksLoading;

    const refreshData = async () => {
        await Promise.all([
            mutateTasks(), mutateNotes(), mutateCredentials(), mutateProjects(),
            mutateInvitations(), mutateTestCases(), mutateTestRuns(), mutateBugs(), mutateRisks()
        ]);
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
                project_id: task.projectId || null,
                assigned_to: task.assignedTo || null,
            }).select().single();

            if (error) {
                console.error("Failed to create task in Supabase:", error);
                throw error;
            }

            if (data) {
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
                    projectId: data.project_id,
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
                projectId: task.projectId,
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
            // eslint-disable-next-line react-hooks/purity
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
            if ("projectId" in updates) db.project_id = updates.projectId || null;
            if ("assignedTo" in updates) db.assigned_to = updates.assignedTo || null;
            
            const { error } = await supabase.from("tasks").update(db).eq("id", id);
            if (error) {
                console.error("Failed to update task in Supabase:", error);
                throw error;
            }
            mutateTasks(); // Revalidate
        } else {
            saveGuestData(GUEST_TASKS_KEY, tasks.map(t => t.id === id ? { ...t, ...updates, updatedAt: new Date() } : t));
        }

        // Auto-advance linked bug to ready_to_verify when fix task is completed
        if (updates.status === "done") {
            const linkedBugs = bugs.filter((b) => b.linkedTaskId === id);
            for (const b of linkedBugs) {
                if (b.resolutionStatus === "open" || b.resolutionStatus === "in_progress") {
                    await updateBug(b.id, { resolutionStatus: "ready_to_verify" });
                }
            }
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
            const teamId = crypto.randomUUID();
            const { error: teamError } = await supabase
                .from("teams")
                .insert({ id: teamId, name, created_by: user.id });

            if (teamError) {
                console.error("createTeam error:", teamError);
                return null;
            }
            
            // Ensure creator is recorded as leader in team_members
            await supabase
                .from("team_members")
                .upsert(
                    { team_id: teamId, user_id: user.id, role: "leader" },
                    { onConflict: "team_id,user_id" }
                );
            
            const newTeam: Team = {
                id: teamId,
                name,
                createdBy: user.id,
                createdAt: new Date()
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
                role: role as TeamMember["role"],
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
                (tm.teamId === teamId && tm.userId === memberId) ? { ...tm, role: role as TeamMember["role"] } : tm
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
        
        return (data as unknown as (DbTeamMember & { profiles?: DbProfile })[]).map(item => ({
            id: item.id,
            teamId: item.team_id,
            userId: item.user_id,
            role: item.role as TeamMember["role"],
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
        let targetTeamId = projectData.teamId || teams[0]?.id;
        if (!targetTeamId && !user) {
            targetTeamId = getGuestData<Team>(GUEST_TEAMS_KEY)[0]?.id;
        }
        if (!targetTeamId) {
            const defaultTeam = await createTeam("My Workspace");
            if (defaultTeam) targetTeamId = defaultTeam.id;
        }
        if (!targetTeamId || !projectData.name) return null;

        if (user) {
            const projectId = crypto.randomUUID();
            const { data, error } = await supabase
                .from("projects")
                .insert([{
                    id: projectId,
                    team_id: targetTeamId,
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

            if (error || !data) {
                console.error("createProject error:", error);
                throw new Error(error?.message || "Failed to create project");
            }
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
                teamId: targetTeamId,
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
            const dbUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() };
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

    const ensureWorkspaceProject = async (preferredProjectId?: string): Promise<{ projectId: string; teamId: string }> => {
        const currentProjects = !user ? getGuestData<Project>(GUEST_PROJECTS_KEY) : projects;
        const matched =
            (preferredProjectId ? currentProjects.find(p => p.id === preferredProjectId) : undefined) ||
            currentProjects[0] ||
            projects[0];

        if (matched) {
            return { projectId: matched.id, teamId: matched.teamId };
        }

        const currentTeams = !user ? getGuestData<Team>(GUEST_TEAMS_KEY) : teams;
        let targetTeamId: string | undefined = currentTeams[0]?.id || teams[0]?.id;
        if (!targetTeamId) {
            const createdTeam = await createTeam("My Workspace");
            targetTeamId = createdTeam?.id;
        }
        if (!targetTeamId) {
            throw new Error("Failed to initialize workspace team");
        }

        const createdProject = await createProject({
            teamId: targetTeamId,
            name: "General Workspace",
            description: "Default workspace for standalone QA scenarios, bug reports, and risk governance.",
            color: "#5D1C6A",
            status: "active",
        });

        if (!createdProject) {
            throw new Error("Failed to initialize default workspace project");
        }

        return { projectId: createdProject.id, teamId: createdProject.teamId };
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
                role: data.role as TeamMember["role"],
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
            role: inv.role as TeamMember["role"],
            token: inv.token,
            status: inv.status,
            invitedBy: inv.invited_by,
            createdAt: new Date(inv.created_at),
            expiresAt: new Date(inv.expires_at)
        }));
    };

    // ── Test Cases Mutations ──────────────────────────────
    const createTestCase = async (tc: Partial<TestCase>): Promise<TestCase | null> => {
        let resolvedProjectId = tc.projectId;
        let resolvedTeamId = tc.teamId;
        if (!resolvedProjectId || !resolvedTeamId) {
            const ensured = await ensureWorkspaceProject(resolvedProjectId);
            resolvedProjectId = ensured.projectId;
            resolvedTeamId = ensured.teamId;
        }
        const scopedIds = (resolvedProjectId
            ? testCases.filter(t => t.projectId === resolvedProjectId)
            : testCases
        ).map(t => t.displayId);
        const displayId = tc.displayId || getNextDisplayId("TC", scopedIds);
        if (user) {
            const { data, error } = await supabase.from("test_cases").insert({
                display_id: displayId,
                project_id: resolvedProjectId,
                team_id: resolvedTeamId,
                module: tc.module || "General",
                test_scenario: tc.testScenario || "",
                priority: tc.priority || "medium",
                severity: tc.severity || "medium",
                test_steps: tc.testSteps || "",
                test_data: tc.testData || "",
                expected_result: tc.expectedResult || "",
                status: tc.status || "active",
                created_by: user.id,
            }).select().single();

            if (error) {
                console.error("Failed to create test case in Supabase:", error);
                throw new Error(error.message);
            }
            if (data) {
                const ntc: TestCase = {
                    id: data.id,
                    displayId: data.display_id,
                    projectId: data.project_id,
                    teamId: data.team_id,
                    module: data.module,
                    testScenario: data.test_scenario,
                    priority: data.priority as TestPriority,
                    severity: data.severity as TestSeverity,
                    testSteps: data.test_steps,
                    testData: data.test_data,
                    expectedResult: data.expected_result,
                    status: data.status as TestCaseStatus,
                    createdBy: data.created_by,
                    createdAt: new Date(data.created_at),
                    updatedAt: new Date(data.updated_at),
                };
                mutateTestCases([...testCases, ntc], false);
                return ntc;
            }
            return null;
        } else {
            const ntc: TestCase = {
                id: crypto.randomUUID(),
                displayId,
                projectId: resolvedProjectId,
                teamId: resolvedTeamId,
                module: tc.module || "General",
                testScenario: tc.testScenario || "",
                priority: tc.priority || "medium",
                severity: tc.severity || "medium",
                testSteps: tc.testSteps || "",
                testData: tc.testData || "",
                expectedResult: tc.expectedResult || "",
                status: tc.status || "active",
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            const next = [...testCases, ntc];
            mutateTestCases(next, false);
            saveGuestData(GUEST_TEST_CASES_KEY, next);
            return ntc;
        }
    };

    const updateTestCase = async (id: string, updates: Partial<TestCase>): Promise<void> => {
        const next = testCases.map(tc => tc.id === id ? { ...tc, ...updates, updatedAt: new Date() } : tc);
        mutateTestCases(next, false);
        if (user) {
            const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
            if ("module" in updates) db.module = updates.module;
            if ("testScenario" in updates) db.test_scenario = updates.testScenario;
            if ("priority" in updates) db.priority = updates.priority;
            if ("severity" in updates) db.severity = updates.severity;
            if ("testSteps" in updates) db.test_steps = updates.testSteps;
            if ("testData" in updates) db.test_data = updates.testData;
            if ("expectedResult" in updates) db.expected_result = updates.expectedResult;
            if ("status" in updates) db.status = updates.status;

            const { error } = await supabase.from("test_cases").update(db).eq("id", id);
            if (error) {
                console.error("Failed to update test case in Supabase:", error);
                throw new Error(error.message);
            }
            mutateTestCases();
        } else {
            saveGuestData(GUEST_TEST_CASES_KEY, next);
        }
    };

    const deleteTestCase = async (id: string): Promise<void> => {
        const next = testCases.filter(tc => tc.id !== id);
        mutateTestCases(next, false);
        if (user) {
            const { error } = await supabase.from("test_cases").delete().eq("id", id);
            if (error) throw new Error(error.message);
            mutateTestCases();
        } else {
            saveGuestData(GUEST_TEST_CASES_KEY, next);
        }
    };

    // ── Test Runs Mutations ───────────────────────────────
    const createTestRun = async (run: Partial<TestRun>): Promise<TestRun | null> => {
        const parentCase = testCases.find(tc => tc.id === run.testCaseId);
        let resolvedProjectId = run.projectId || parentCase?.projectId;
        if (!resolvedProjectId) {
            const ensured = await ensureWorkspaceProject();
            resolvedProjectId = ensured.projectId;
        }
        const snapshotSteps = run.snapshotSteps || parentCase?.testSteps || "";
        const snapshotTestData = run.snapshotTestData || parentCase?.testData || "";
        const snapshotExpectedResult = run.snapshotExpectedResult || parentCase?.expectedResult || "";

        if (user) {
            const { data, error } = await supabase.from("test_runs").insert({
                test_case_id: run.testCaseId,
                project_id: resolvedProjectId,
                release_version: run.releaseVersion || "v1.0",
                snapshot_steps: snapshotSteps,
                snapshot_test_data: snapshotTestData,
                snapshot_expected_result: snapshotExpectedResult,
                actual_result: run.actualResult || "",
                outcome: run.outcome || "passed",
                notes: run.notes || null,
                tester_id: user.id,
                tester_name: run.testerName || user.email || "Tester",
                linked_bug_ids: run.linkedBugIds || [],
                executed_at: run.executedAt ? new Date(run.executedAt).toISOString() : new Date().toISOString(),
            }).select().single();

            if (error) {
                console.error("Failed to create test run in Supabase:", error);
                throw new Error(error.message);
            }
            if (data) {
                const ntr: TestRun = {
                    id: data.id,
                    testCaseId: data.test_case_id,
                    projectId: data.project_id,
                    releaseVersion: data.release_version,
                    snapshotSteps: data.snapshot_steps,
                    snapshotTestData: data.snapshot_test_data,
                    snapshotExpectedResult: data.snapshot_expected_result,
                    actualResult: data.actual_result,
                    outcome: data.outcome as TestRunOutcome,
                    notes: data.notes || undefined,
                    testerId: data.tester_id || undefined,
                    testerName: data.tester_name,
                    linkedBugIds: data.linked_bug_ids || [],
                    executedAt: new Date(data.executed_at),
                    createdAt: new Date(data.created_at),
                };
                mutateTestRuns([...testRuns, ntr], false);
                return ntr;
            }
            return null;
        } else {
            const ntr: TestRun = {
                id: crypto.randomUUID(),
                testCaseId: run.testCaseId || "",
                projectId: resolvedProjectId,
                releaseVersion: run.releaseVersion || "v1.0",
                snapshotSteps,
                snapshotTestData,
                snapshotExpectedResult,
                actualResult: run.actualResult || "",
                outcome: run.outcome || "passed",
                notes: run.notes,
                testerName: run.testerName || "Guest Tester",
                linkedBugIds: run.linkedBugIds || [],
                executedAt: run.executedAt ? new Date(run.executedAt) : new Date(),
                createdAt: new Date(),
            };
            const next = [...testRuns, ntr];
            mutateTestRuns(next, false);
            saveGuestData(GUEST_TEST_RUNS_KEY, next);
            return ntr;
        }
    };

    const linkBugToTestRun = async (runId: string, bugId: string): Promise<void> => {
        const targetRun = testRuns.find(r => r.id === runId);
        const targetBug = bugs.find(b => b.id === bugId);
        if (!targetRun || !targetBug) {
            throw new Error("Target test run or bug report could not be found");
        }

        const updatedLinked = Array.from(new Set([...(targetRun.linkedBugIds || []), targetBug.displayId]));
        const nextRuns = testRuns.map(r => (r.id === runId ? { ...r, linkedBugIds: updatedLinked } : r));

        const parentCase = testCases.find(tc => tc.id === targetRun.testCaseId);
        const shouldUpdateBugLink = !targetBug.linkedTestRunId || !targetBug.linkedTestId;
        const nextBugTestId = targetBug.linkedTestId || targetRun.testCaseId;
        const nextBugTestDisplayId = targetBug.linkedTestDisplayId || parentCase?.displayId;
        const nextBugTestRunId = targetBug.linkedTestRunId || runId;

        const nextBugs = shouldUpdateBugLink
            ? bugs.map(b => (
                b.id === bugId
                    ? {
                        ...b,
                        linkedTestId: nextBugTestId,
                        linkedTestDisplayId: nextBugTestDisplayId,
                        linkedTestRunId: nextBugTestRunId,
                        updatedAt: new Date(),
                    }
                    : b
            ))
            : bugs;

        mutateTestRuns(nextRuns, false);
        if (shouldUpdateBugLink) {
            mutateBugs(nextBugs, false);
        }

        if (user) {
            const { error: runErr } = await supabase
                .from("test_runs")
                .update({ linked_bug_ids: updatedLinked })
                .eq("id", runId);

            if (runErr) {
                console.error("Failed to link bug to test run in Supabase:", runErr);
                mutateTestRuns(testRuns, false);
                mutateBugs(bugs, false);
                throw new Error(runErr.message);
            }

            if (shouldUpdateBugLink) {
                const { error: bugErr } = await supabase
                    .from("bugs")
                    .update({
                        linked_test_id: nextBugTestId || null,
                        linked_test_display_id: nextBugTestDisplayId || null,
                        linked_test_run_id: nextBugTestRunId || null,
                        updated_at: new Date().toISOString(),
                    })
                    .eq("id", bugId);

                if (bugErr) {
                    console.error("Failed to update reverse bug link in Supabase:", bugErr);
                }
                mutateBugs();
            }
            mutateTestRuns();
        } else {
            saveGuestData(GUEST_TEST_RUNS_KEY, nextRuns);
            if (shouldUpdateBugLink) {
                saveGuestData(GUEST_BUGS_KEY, nextBugs);
            }
        }
    };

    // ── Bug Reports Mutations ─────────────────────────────
    const createBug = async (bug: Partial<BugReport>): Promise<BugReport | null> => {
        let resolvedProjectId = bug.projectId;
        let resolvedTeamId = bug.teamId;
        if (!resolvedProjectId || !resolvedTeamId) {
            const ensured = await ensureWorkspaceProject(resolvedProjectId);
            resolvedProjectId = ensured.projectId;
            resolvedTeamId = ensured.teamId;
        }
        const scopedBugIds = (resolvedProjectId
            ? bugs.filter(b => b.projectId === resolvedProjectId)
            : bugs
        ).map(b => b.displayId);
        const displayId = bug.displayId || getNextDisplayId("BUG", scopedBugIds);
        const linkedTc = bug.linkedTestId ? testCases.find(tc => tc.id === bug.linkedTestId) : null;
        const linkedTestDisplayId = bug.linkedTestDisplayId || linkedTc?.displayId;

        if (user) {
            const { data, error } = await supabase.from("bugs").insert({
                display_id: displayId,
                project_id: resolvedProjectId,
                team_id: resolvedTeamId,
                linked_test_id: bug.linkedTestId || null,
                linked_test_display_id: linkedTestDisplayId || null,
                linked_test_run_id: bug.linkedTestRunId || null,
                linked_task_id: bug.linkedTaskId || null,
                title: bug.title || "Untitled Bug",
                severity: bug.severity || "medium",
                priority: bug.priority || "medium",
                steps_to_reproduce: bug.stepsToReproduce || "",
                expected_result: bug.expectedResult || "",
                actual_result: bug.actualResult || "",
                resolution_status: bug.resolutionStatus || "open",
                reopen_reason: bug.reopenReason || null,
                proof_type: bug.proofType || "none",
                proof_content: bug.proofContent || null,
                proof_contributor_name: bug.proofContributorName || user.email || "Reporter",
                proof_updated_at: bug.proofContent ? new Date().toISOString() : null,
                reported_by: user.id,
                reported_by_name: bug.reportedByName || user.email || "Reporter",
            }).select().single();

            if (error) {
                console.error("Failed to create bug report in Supabase:", error);
                throw new Error(error.message);
            }
            if (data) {
                const nb: BugReport = {
                    id: data.id,
                    displayId: data.display_id,
                    projectId: data.project_id,
                    teamId: data.team_id,
                    linkedTestId: data.linked_test_id || undefined,
                    linkedTestDisplayId: data.linked_test_display_id || undefined,
                    linkedTestRunId: data.linked_test_run_id || undefined,
                    linkedTaskId: data.linked_task_id || undefined,
                    title: data.title,
                    severity: data.severity as BugSeverity,
                    priority: data.priority as BugPriority,
                    stepsToReproduce: data.steps_to_reproduce,
                    expectedResult: data.expected_result,
                    actualResult: data.actual_result,
                    resolutionStatus: data.resolution_status as BugResolutionStatus,
                    reopenReason: data.reopen_reason || undefined,
                    proofType: (data.proof_type || "none") as BugProofType,
                    proofContent: data.proof_content || undefined,
                    proofContributorName: data.proof_contributor_name || undefined,
                    proofUpdatedAt: data.proof_updated_at ? new Date(data.proof_updated_at) : undefined,
                    reportedBy: data.reported_by || undefined,
                    reportedByName: data.reported_by_name || undefined,
                    createdAt: new Date(data.created_at),
                    updatedAt: new Date(data.updated_at),
                };
                mutateBugs([...bugs, nb], false);

                if (bug.linkedTestRunId) {
                    const targetRun = testRuns.find(r => r.id === bug.linkedTestRunId);
                    if (targetRun) {
                        const updatedLinked = Array.from(new Set([...(targetRun.linkedBugIds || []), displayId]));
                        await supabase.from("test_runs").update({ linked_bug_ids: updatedLinked }).eq("id", bug.linkedTestRunId);
                        mutateTestRuns(testRuns.map(r => r.id === bug.linkedTestRunId ? { ...r, linkedBugIds: updatedLinked } : r), false);
                    }
                }
                return nb;
            }
            return null;
        } else {
            const nb: BugReport = {
                id: crypto.randomUUID(),
                displayId,
                projectId: resolvedProjectId,
                teamId: resolvedTeamId,
                linkedTestId: bug.linkedTestId,
                linkedTestDisplayId,
                linkedTestRunId: bug.linkedTestRunId,
                linkedTaskId: bug.linkedTaskId,
                title: bug.title || "Untitled Bug",
                severity: bug.severity || "medium",
                priority: bug.priority || "medium",
                stepsToReproduce: bug.stepsToReproduce || "",
                expectedResult: bug.expectedResult || "",
                actualResult: bug.actualResult || "",
                resolutionStatus: bug.resolutionStatus || "open",
                reopenReason: bug.reopenReason,
                proofType: bug.proofType || "none",
                proofContent: bug.proofContent,
                proofContributorName: bug.proofContributorName || "Guest Contributor",
                proofUpdatedAt: bug.proofContent ? new Date() : undefined,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            const next = [...bugs, nb];
            mutateBugs(next, false);
            saveGuestData(GUEST_BUGS_KEY, next);

            if (bug.linkedTestRunId) {
                const nextRuns = testRuns.map(r => {
                    if (r.id === bug.linkedTestRunId) {
                        return { ...r, linkedBugIds: Array.from(new Set([...(r.linkedBugIds || []), displayId])) };
                    }
                    return r;
                });
                mutateTestRuns(nextRuns, false);
                saveGuestData(GUEST_TEST_RUNS_KEY, nextRuns);
            }
            return nb;
        }
    };

    const updateBug = async (id: string, updates: Partial<BugReport>): Promise<void> => {
        const next = bugs.map(b => b.id === id ? { ...b, ...updates, updatedAt: new Date() } : b);
        mutateBugs(next, false);
        if (user) {
            const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
            if ("title" in updates) db.title = updates.title;
            if ("severity" in updates) db.severity = updates.severity;
            if ("priority" in updates) db.priority = updates.priority;
            if ("stepsToReproduce" in updates) db.steps_to_reproduce = updates.stepsToReproduce;
            if ("expectedResult" in updates) db.expected_result = updates.expectedResult;
            if ("actualResult" in updates) db.actual_result = updates.actualResult;
            if ("resolutionStatus" in updates) db.resolution_status = updates.resolutionStatus;
            if ("reopenReason" in updates) db.reopen_reason = updates.reopenReason || null;
            if ("linkedTaskId" in updates) db.linked_task_id = updates.linkedTaskId || null;
            if ("proofType" in updates) db.proof_type = updates.proofType;
            if ("proofContent" in updates) {
                db.proof_content = updates.proofContent || null;
                db.proof_updated_at = new Date().toISOString();
            }
            if ("proofContributorName" in updates) db.proof_contributor_name = updates.proofContributorName || null;

            const { error } = await supabase.from("bugs").update(db).eq("id", id);
            if (error) {
                console.error("Failed to update bug report in Supabase:", error);
                throw new Error(error.message);
            }
            mutateBugs();
        } else {
            saveGuestData(GUEST_BUGS_KEY, next);
        }
    };

    const deleteBug = async (id: string): Promise<void> => {
        const deletedBug = bugs.find(b => b.id === id);
        const next = bugs.filter(b => b.id !== id);
        mutateBugs(next, false);

        const affectedRuns = deletedBug
            ? testRuns.filter(r => (r.linkedBugIds || []).includes(deletedBug.displayId))
            : [];
        const nextRuns = affectedRuns.length > 0 && deletedBug
            ? testRuns.map(r => (
                (r.linkedBugIds || []).includes(deletedBug.displayId)
                    ? { ...r, linkedBugIds: (r.linkedBugIds || []).filter(bid => bid !== deletedBug.displayId) }
                    : r
            ))
            : testRuns;

        if (affectedRuns.length > 0) {
            mutateTestRuns(nextRuns, false);
        }

        if (user) {
            const { error } = await supabase.from("bugs").delete().eq("id", id);
            if (error) throw new Error(error.message);
            if (affectedRuns.length > 0 && deletedBug) {
                for (const run of affectedRuns) {
                    const cleaned = (run.linkedBugIds || []).filter(bid => bid !== deletedBug.displayId);
                    await supabase.from("test_runs").update({ linked_bug_ids: cleaned }).eq("id", run.id);
                }
                mutateTestRuns();
            }
            mutateBugs();
        } else {
            saveGuestData(GUEST_BUGS_KEY, next);
            if (affectedRuns.length > 0) {
                saveGuestData(GUEST_TEST_RUNS_KEY, nextRuns);
            }
        }
    };

    // ── Risk Management Mutations ─────────────────────────
    const createRisk = async (risk: Partial<RiskItem>): Promise<RiskItem | null> => {
        let resolvedProjectId = risk.projectId;
        let resolvedTeamId = risk.teamId;
        if (!resolvedProjectId || !resolvedTeamId) {
            const ensured = await ensureWorkspaceProject(resolvedProjectId);
            resolvedProjectId = ensured.projectId;
            resolvedTeamId = ensured.teamId;
        }
        const scopedRiskIds = (resolvedProjectId
            ? risks.filter(r => r.projectId === resolvedProjectId)
            : risks
        ).map(r => r.displayId);
        const displayId = risk.displayId || getNextDisplayId("RSK", scopedRiskIds);
        const likelihood = risk.likelihood || 3;
        const impact = risk.impact || 3;
        const score = calculateRiskScore(likelihood, impact);
        const level = getRiskLevel(score);

        if (user) {
            const { data, error } = await supabase.from("risks").insert({
                display_id: displayId,
                project_id: resolvedProjectId,
                team_id: resolvedTeamId,
                asset_name: risk.assetName || "",
                threat_description: risk.threatDescription || "",
                likelihood,
                impact,
                score,
                level,
                mitigation: risk.mitigation || "",
                owner_id: risk.ownerId || null,
                owner_name: risk.ownerName || null,
                review_date: risk.reviewDate || null,
                status: risk.status || "open",
                linked_bug_id: risk.linkedBugId || null,
                linked_bug_display_id: risk.linkedBugDisplayId || null,
                linked_test_run_id: risk.linkedTestRunId || null,
                linked_task_id: risk.linkedTaskId || null,
                created_by: user.id,
            }).select().single();

            if (error) {
                console.error("Failed to create risk item in Supabase:", error);
                throw new Error(error.message);
            }
            if (data) {
                const nr: RiskItem = {
                    id: data.id,
                    displayId: data.display_id,
                    projectId: data.project_id,
                    teamId: data.team_id,
                    assetName: data.asset_name,
                    threatDescription: data.threat_description,
                    likelihood: data.likelihood as RiskLikelihood,
                    impact: data.impact as RiskImpact,
                    score: data.score,
                    level: data.level as RiskLevel,
                    mitigation: data.mitigation,
                    ownerId: data.owner_id || undefined,
                    ownerName: data.owner_name || undefined,
                    reviewDate: data.review_date || undefined,
                    status: data.status as RiskStatus,
                    linkedBugId: data.linked_bug_id || undefined,
                    linkedBugDisplayId: data.linked_bug_display_id || undefined,
                    linkedTestRunId: data.linked_test_run_id || undefined,
                    linkedTaskId: data.linked_task_id || undefined,
                    createdBy: data.created_by || undefined,
                    createdAt: new Date(data.created_at),
                    updatedAt: new Date(data.updated_at),
                };
                mutateRisks([...risks, nr], false);
                return nr;
            }
            return null;
        } else {
            const nr: RiskItem = {
                id: crypto.randomUUID(),
                displayId,
                projectId: resolvedProjectId,
                teamId: resolvedTeamId,
                assetName: risk.assetName || "",
                threatDescription: risk.threatDescription || "",
                likelihood,
                impact,
                score,
                level,
                mitigation: risk.mitigation || "",
                ownerId: risk.ownerId,
                ownerName: risk.ownerName,
                reviewDate: risk.reviewDate,
                status: risk.status || "open",
                linkedBugId: risk.linkedBugId,
                linkedBugDisplayId: risk.linkedBugDisplayId,
                linkedTestRunId: risk.linkedTestRunId,
                linkedTaskId: risk.linkedTaskId,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            const next = [...risks, nr];
            mutateRisks(next, false);
            saveGuestData(GUEST_RISKS_KEY, next);
            return nr;
        }
    };

    const updateRisk = async (id: string, updates: Partial<RiskItem>): Promise<void> => {
        let recalcScore: number | undefined;
        let recalcLevel: RiskLevel | undefined;

        const current = risks.find(r => r.id === id);
        const l = updates.likelihood ?? current?.likelihood;
        const i = updates.impact ?? current?.impact;
        if (l !== undefined && i !== undefined) {
            recalcScore = calculateRiskScore(l, i);
            recalcLevel = getRiskLevel(recalcScore);
        }

        const mergedUpdates: Partial<RiskItem> = {
            ...updates,
            ...(recalcScore !== undefined ? { score: recalcScore } : {}),
            ...(recalcLevel !== undefined ? { level: recalcLevel } : {}),
            updatedAt: new Date(),
        };

        const next = risks.map(r => r.id === id ? { ...r, ...mergedUpdates } : r);
        mutateRisks(next, false);

        if (user) {
            const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
            if ("assetName" in updates) db.asset_name = updates.assetName;
            if ("threatDescription" in updates) db.threat_description = updates.threatDescription;
            if ("likelihood" in updates) db.likelihood = updates.likelihood;
            if ("impact" in updates) db.impact = updates.impact;
            if (recalcScore !== undefined) db.score = recalcScore;
            if (recalcLevel !== undefined) db.level = recalcLevel;
            if ("mitigation" in updates) db.mitigation = updates.mitigation;
            if ("ownerId" in updates) db.owner_id = updates.ownerId || null;
            if ("ownerName" in updates) db.owner_name = updates.ownerName || null;
            if ("reviewDate" in updates) db.review_date = updates.reviewDate || null;
            if ("status" in updates) db.status = updates.status;
            if ("linkedBugId" in updates) db.linked_bug_id = updates.linkedBugId || null;
            if ("linkedBugDisplayId" in updates) db.linked_bug_display_id = updates.linkedBugDisplayId || null;
            if ("linkedTaskId" in updates) db.linked_task_id = updates.linkedTaskId || null;

            const { error } = await supabase.from("risks").update(db).eq("id", id);
            if (error) {
                console.error("Failed to update risk item in Supabase:", error);
                throw new Error(error.message);
            }
            mutateRisks();
        } else {
            saveGuestData(GUEST_RISKS_KEY, next);
        }
    };

    const deleteRisk = async (id: string): Promise<void> => {
        const next = risks.filter(r => r.id !== id);
        mutateRisks(next, false);
        if (user) {
            const { error } = await supabase.from("risks").delete().eq("id", id);
            if (error) throw new Error(error.message);
            mutateRisks();
        } else {
            saveGuestData(GUEST_RISKS_KEY, next);
        }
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
            ensureWorkspaceProject,
            createProject,
            updateProject,
            deleteProject,
            inviteTeamMember,
            acceptInvitation,
            cancelInvitation,
            fetchTeamInvitations,

            // ── Test Cases, Bugs & Risks Extensions ────────────────
            testCases,
            testRuns,
            bugs,
            risks,
            createTestCase,
            updateTestCase,
            deleteTestCase,
            createTestRun,
            linkBugToTestRun,
            createBug,
            updateBug,
            deleteBug,
            createRisk,
            updateRisk,
            deleteRisk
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
