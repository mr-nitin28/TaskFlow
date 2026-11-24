-- =========================================================================
-- TASKFLOW MASTER DATABASE SCHEMA MIGRATION
-- Project: TaskFlow (Project Management, QA Testing & Risk Governance)
-- Target: Supabase (PostgreSQL 15+)
-- Idempotent script: Safe to execute on a brand new or existing database.
-- Run in the Supabase Dashboard SQL Editor (Project: insent)
-- =========================================================================

-- ─────────────────────────────────────────────────────────────────────────
-- 0. EXTENSIONS & PREREQUISITES
-- ─────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────────────────
-- 1. ENUMS DEFINITION
-- ─────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
    CREATE TYPE public.project_status AS ENUM ('active', 'planning', 'completed', 'on_hold');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.invite_status AS ENUM ('pending', 'accepted', 'expired', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.test_priority AS ENUM ('low', 'medium', 'high');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.test_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.test_run_outcome AS ENUM ('passed', 'failed', 'blocked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.test_case_status AS ENUM ('active', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.bug_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.bug_priority AS ENUM ('low', 'medium', 'high');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.bug_resolution_status AS ENUM ('open', 'in_progress', 'ready_to_verify', 'closed', 'reopened');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.risk_level AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE public.risk_status AS ENUM ('open', 'closed', 'reopened');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────
-- 2. PUBLIC PROFILES (Synchronized from auth.users)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    display_name TEXT,
    email TEXT,
    job_title TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
END $$;

CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Trigger: auto-sync user creation to profiles + auto-provision default workspace
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    new_team_id UUID := gen_random_uuid();
BEGIN
    INSERT INTO public.profiles (id, display_name, email, job_title, updated_at)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email),
        NEW.email,
        NEW.raw_user_meta_data->>'job_title',
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        display_name = COALESCE(EXCLUDED.display_name, public.profiles.display_name),
        email = COALESCE(EXCLUDED.email, public.profiles.email),
        updated_at = NOW();

    -- Automatically provision a default workspace for every new user
    INSERT INTO public.teams (id, name, created_by, created_at)
    VALUES (new_team_id, 'My Workspace', NEW.id, NOW())
    ON CONFLICT DO NOTHING;

    INSERT INTO public.team_members (team_id, user_id, role, joined_at)
    VALUES (new_team_id, NEW.id, 'leader', NOW())
    ON CONFLICT DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Trigger: auto-sync user updates to profiles
CREATE OR REPLACE FUNCTION public.handle_update_user()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.profiles
    SET 
        display_name = COALESCE(NEW.raw_user_meta_data->>'display_name', display_name),
        job_title = NEW.raw_user_meta_data->>'job_title',
        updated_at = NOW()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
    AFTER UPDATE ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_update_user();

-- Backfill existing users into profiles if any exist
INSERT INTO public.profiles (id, display_name, email, job_title, updated_at)
SELECT 
    id, 
    COALESCE(raw_user_meta_data->>'display_name', email), 
    email, 
    raw_user_meta_data->>'job_title', 
    NOW()
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────
-- 3. TEAMS & TEAM MEMBERS
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.teams (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.team_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('leader', 'manager', 'member')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_team_members UNIQUE (team_id, user_id)
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Team Policies
DO $$ BEGIN
    DROP POLICY IF EXISTS "Teams are viewable by members" ON public.teams;
    DROP POLICY IF EXISTS "Teams can be created by authenticated users" ON public.teams;
    DROP POLICY IF EXISTS "Teams can be updated by team leaders/managers" ON public.teams;
    DROP POLICY IF EXISTS "Teams can be deleted by team leaders" ON public.teams;
END $$;

CREATE POLICY "Teams are viewable by members" ON public.teams
    FOR SELECT USING (
        created_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = teams.id AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Teams can be created by authenticated users" ON public.teams
    FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Trigger: auto-add team creator as 'leader' in team_members
CREATE OR REPLACE FUNCTION public.handle_new_team()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.team_members (team_id, user_id, role, joined_at)
    VALUES (NEW.id, NEW.created_by, 'leader', NOW())
    ON CONFLICT (team_id, user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_team_created ON public.teams;
CREATE TRIGGER on_team_created
    AFTER INSERT ON public.teams
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_team();

CREATE POLICY "Teams can be updated by team leaders/managers" ON public.teams
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = teams.id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
    );

CREATE POLICY "Teams can be deleted by team leaders" ON public.teams
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = teams.id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role = 'leader'
        )
    );

-- Team Members Policies
DO $$ BEGIN
    DROP POLICY IF EXISTS "Members are viewable by other team members" ON public.team_members;
    DROP POLICY IF EXISTS "Members can be added by team leaders/managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members can be updated by team leaders/managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members can be removed by team leaders/managers" ON public.team_members;
END $$;

CREATE POLICY "Members are viewable by other team members" ON public.team_members
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm 
            WHERE tm.team_id = team_members.team_id AND tm.user_id = auth.uid()
        )
    );

CREATE POLICY "Members can be added by team leaders/managers" ON public.team_members
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members tm 
            WHERE tm.team_id = team_members.team_id 
              AND tm.user_id = auth.uid() 
              AND tm.role IN ('leader', 'manager')
        )
        OR
        -- Allow the creator of a team to insert the first member row as leader
        NOT EXISTS (
            SELECT 1 FROM public.team_members tm 
            WHERE tm.team_id = team_members.team_id
        )
    );

CREATE POLICY "Members can be updated by team leaders/managers" ON public.team_members
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm 
            WHERE tm.team_id = team_members.team_id 
              AND tm.user_id = auth.uid() 
              AND tm.role IN ('leader', 'manager')
        )
    );

CREATE POLICY "Members can be removed by team leaders/managers" ON public.team_members
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.team_members tm 
            WHERE tm.team_id = team_members.team_id 
              AND tm.user_id = auth.uid() 
              AND tm.role IN ('leader', 'manager')
        )
        OR auth.uid() = user_id
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 4. PROJECTS & INVITATIONS
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#6366F1' NOT NULL,
    status public.project_status DEFAULT 'active' NOT NULL,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.team_invitations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    email TEXT NOT NULL,
    role TEXT DEFAULT 'member' NOT NULL CHECK (role IN ('leader', 'manager', 'member')),
    token TEXT NOT NULL UNIQUE,
    status public.invite_status DEFAULT 'pending' NOT NULL,
    invited_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days') NOT NULL
);

ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;

-- Projects Policies
DO $$ BEGIN
    DROP POLICY IF EXISTS "Projects viewable by team members" ON public.projects;
    DROP POLICY IF EXISTS "Projects insertable by team leaders and managers" ON public.projects;
    DROP POLICY IF EXISTS "Projects updatable by team leaders and managers" ON public.projects;
    DROP POLICY IF EXISTS "Projects deletable by team leaders" ON public.projects;
END $$;

CREATE POLICY "Projects viewable by team members" ON public.projects
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = projects.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Projects insertable by team leaders and managers" ON public.projects
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = projects.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
    );

CREATE POLICY "Projects updatable by team leaders and managers" ON public.projects
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = projects.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
    );

CREATE POLICY "Projects deletable by team leaders" ON public.projects
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = projects.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role = 'leader'
        )
    );

-- Invitations Policies
DO $$ BEGIN
    DROP POLICY IF EXISTS "Invitations viewable by team members" ON public.team_invitations;
    DROP POLICY IF EXISTS "Invitations insertable by team leaders and managers" ON public.team_invitations;
    DROP POLICY IF EXISTS "Invitations updatable by team leaders and managers" ON public.team_invitations;
END $$;

CREATE POLICY "Invitations viewable by team members" ON public.team_invitations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = team_invitations.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Invitations insertable by team leaders and managers" ON public.team_invitations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = team_invitations.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
    );

CREATE POLICY "Invitations updatable by team leaders and managers" ON public.team_invitations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = team_invitations.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
    );

-- Trigger: auto-accept pending invites on user signup
CREATE OR REPLACE FUNCTION public.handle_invite_on_signup()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.team_members (team_id, user_id, role, joined_at)
    SELECT team_id, NEW.id, role, NOW()
    FROM public.team_invitations
    WHERE LOWER(email) = LOWER(NEW.email)
      AND status = 'pending'
    ON CONFLICT (team_id, user_id) DO NOTHING;

    UPDATE public.team_invitations
    SET status = 'accepted'
    WHERE LOWER(email) = LOWER(NEW.email)
      AND status = 'pending';

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_invite_check ON auth.users;
CREATE TRIGGER on_auth_user_invite_check
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_invite_on_signup();

-- ─────────────────────────────────────────────────────────────────────────
-- 5. TASKS (Personal & Team Deliverables)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    uid UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo' NOT NULL CHECK (status IN ('todo', 'in-progress', 'done')),
    priority TEXT DEFAULT 'medium' NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    due_date TEXT,
    due_time TEXT,
    recurrence TEXT CHECK (recurrence IN ('none', 'daily', 'weekly', 'weekdays') OR recurrence IS NULL),
    task_order INT DEFAULT 0,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
    project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    estimated_hours NUMERIC(5, 2) DEFAULT 0.00,
    actual_hours NUMERIC(5, 2) DEFAULT 0.00,
    linked_bug_id UUID, -- Foreign key constraint added below after bugs table creation
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Team tasks are viewable by team members" ON public.tasks;
    DROP POLICY IF EXISTS "Team tasks can be inserted by team members" ON public.tasks;
    DROP POLICY IF EXISTS "Team tasks can be updated by team members" ON public.tasks;
    DROP POLICY IF EXISTS "Team tasks can be deleted by team leaders/managers or the creator" ON public.tasks;
END $$;

CREATE POLICY "Team tasks are viewable by team members" ON public.tasks
    FOR SELECT USING (
        uid = auth.uid() OR
        (team_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = tasks.team_id AND team_members.user_id = auth.uid()
        ))
    );

CREATE POLICY "Team tasks can be inserted by team members" ON public.tasks
    FOR INSERT WITH CHECK (
        uid = auth.uid() OR
        (team_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = tasks.team_id AND team_members.user_id = auth.uid()
        ))
    );

CREATE POLICY "Team tasks can be updated by team members" ON public.tasks
    FOR UPDATE USING (
        uid = auth.uid() OR
        (team_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = tasks.team_id AND team_members.user_id = auth.uid()
        ))
    );

CREATE POLICY "Team tasks can be deleted by team leaders/managers or the creator" ON public.tasks
    FOR DELETE USING (
        uid = auth.uid() OR
        (team_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = tasks.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        ))
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 6. NOTES (Personal Rich-Text Workspace)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.notes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    uid UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    color TEXT DEFAULT '#ffffff',
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'trash')),
    is_pinned BOOLEAN DEFAULT FALSE,
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Users can manage their own notes" ON public.notes;
END $$;

CREATE POLICY "Users can manage their own notes" ON public.notes
    FOR ALL USING (auth.uid() = uid);

-- ─────────────────────────────────────────────────────────────────────────
-- 7. CREDENTIALS (Personal AES Encrypted Vault)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.credentials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    uid UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    platform TEXT DEFAULT 'Untitled' NOT NULL,
    username TEXT DEFAULT '',
    encrypted_password TEXT DEFAULT '' NOT NULL,
    url TEXT,
    color TEXT DEFAULT '#10B981',
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.credentials ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Users can manage their own credentials" ON public.credentials;
END $$;

CREATE POLICY "Users can manage their own credentials" ON public.credentials
    FOR ALL USING (auth.uid() = uid);

-- ─────────────────────────────────────────────────────────────────────────
-- 8. TEST CASES (Reusable QA Scenarios)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.test_cases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    display_id TEXT NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    module TEXT NOT NULL DEFAULT 'General',
    test_scenario TEXT NOT NULL,
    priority public.test_priority NOT NULL DEFAULT 'medium',
    severity public.test_severity NOT NULL DEFAULT 'medium',
    test_steps TEXT NOT NULL,
    test_data TEXT DEFAULT '',
    expected_result TEXT NOT NULL,
    status public.test_case_status NOT NULL DEFAULT 'active',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_test_cases_display_project UNIQUE (display_id, project_id)
);

ALTER TABLE public.test_cases ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Test cases viewable by team members" ON public.test_cases;
    DROP POLICY IF EXISTS "Test cases insertable by team members" ON public.test_cases;
    DROP POLICY IF EXISTS "Test cases updatable by team members" ON public.test_cases;
    DROP POLICY IF EXISTS "Test cases deletable by team leaders and managers" ON public.test_cases;
END $$;

CREATE POLICY "Test cases viewable by team members" ON public.test_cases
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = test_cases.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Test cases insertable by team members" ON public.test_cases
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = test_cases.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Test cases updatable by team members" ON public.test_cases
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = test_cases.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Test cases deletable by team leaders and managers" ON public.test_cases
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = test_cases.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
        OR auth.uid() = created_by
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 9. TEST RUNS (Execution Snapshots)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.test_runs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    test_case_id UUID REFERENCES public.test_cases(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    release_version TEXT NOT NULL DEFAULT 'v1.0',
    snapshot_steps TEXT NOT NULL,
    snapshot_test_data TEXT DEFAULT '',
    snapshot_expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    outcome public.test_run_outcome NOT NULL DEFAULT 'passed',
    notes TEXT,
    tester_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    tester_name TEXT NOT NULL,
    linked_bug_ids TEXT[] DEFAULT '{}',
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

ALTER TABLE public.test_runs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Test runs viewable by team members" ON public.test_runs;
    DROP POLICY IF EXISTS "Test runs insertable by team members" ON public.test_runs;
    DROP POLICY IF EXISTS "Test runs updatable by team members" ON public.test_runs;
    DROP POLICY IF EXISTS "Test runs deletable by team leaders and managers" ON public.test_runs;
END $$;

CREATE POLICY "Test runs viewable by team members" ON public.test_runs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.projects p
            JOIN public.team_members tm ON tm.team_id = p.team_id
            WHERE p.id = test_runs.project_id AND tm.user_id = auth.uid()
        )
    );

CREATE POLICY "Test runs insertable by team members" ON public.test_runs
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.projects p
            JOIN public.team_members tm ON tm.team_id = p.team_id
            WHERE p.id = test_runs.project_id AND tm.user_id = auth.uid()
        )
    );

CREATE POLICY "Test runs updatable by team members" ON public.test_runs
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.projects p
            JOIN public.team_members tm ON tm.team_id = p.team_id
            WHERE p.id = test_runs.project_id AND tm.user_id = auth.uid()
        )
    );

CREATE POLICY "Test runs deletable by team leaders and managers" ON public.test_runs
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.projects p
            JOIN public.team_members tm ON tm.team_id = p.team_id
            WHERE p.id = test_runs.project_id 
              AND tm.user_id = auth.uid()
              AND tm.role IN ('leader', 'manager')
        )
        OR auth.uid() = tester_id
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 10. BUGS (Defect Reports with Proof Evidence)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.bugs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    display_id TEXT NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    linked_test_id UUID REFERENCES public.test_cases(id) ON DELETE SET NULL,
    linked_test_display_id TEXT,
    linked_test_run_id UUID REFERENCES public.test_runs(id) ON DELETE SET NULL,
    linked_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    severity public.bug_severity NOT NULL DEFAULT 'medium',
    priority public.bug_priority NOT NULL DEFAULT 'medium',
    steps_to_reproduce TEXT NOT NULL,
    expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    resolution_status public.bug_resolution_status NOT NULL DEFAULT 'open',
    reopen_reason TEXT,
    proof_type TEXT NOT NULL DEFAULT 'none' CHECK (proof_type IN ('none', 'text_log', 'image')),
    proof_content TEXT,
    proof_contributor_name TEXT,
    proof_updated_at TIMESTAMP WITH TIME ZONE,
    reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reported_by_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_bugs_display_project UNIQUE (display_id, project_id)
);

ALTER TABLE public.bugs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Bugs viewable by team members" ON public.bugs;
    DROP POLICY IF EXISTS "Bugs insertable by team members" ON public.bugs;
    DROP POLICY IF EXISTS "Bugs updatable by team members" ON public.bugs;
    DROP POLICY IF EXISTS "Bugs deletable by team leaders and managers" ON public.bugs;
END $$;

CREATE POLICY "Bugs viewable by team members" ON public.bugs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = bugs.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Bugs insertable by team members" ON public.bugs
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = bugs.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Bugs updatable by team members" ON public.bugs
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = bugs.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Bugs deletable by team leaders and managers" ON public.bugs
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = bugs.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
        OR auth.uid() = reported_by
    );

-- Add circular foreign key for tasks -> bugs if not present
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_tasks_linked_bug'
    ) THEN
        ALTER TABLE public.tasks 
        ADD CONSTRAINT fk_tasks_linked_bug 
        FOREIGN KEY (linked_bug_id) REFERENCES public.bugs(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────
-- 11. RISKS (5-Point Governance & Heatmap Register)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.risks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    display_id TEXT NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    asset_name TEXT NOT NULL,
    threat_description TEXT NOT NULL,
    likelihood INT NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
    impact INT NOT NULL CHECK (impact BETWEEN 1 AND 5),
    score INT NOT NULL CHECK (score BETWEEN 1 AND 25),
    level public.risk_level NOT NULL,
    mitigation TEXT NOT NULL,
    owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    owner_name TEXT,
    review_date DATE,
    status public.risk_status NOT NULL DEFAULT 'open',
    linked_bug_id UUID REFERENCES public.bugs(id) ON DELETE SET NULL,
    linked_bug_display_id TEXT,
    linked_test_run_id UUID REFERENCES public.test_runs(id) ON DELETE SET NULL,
    linked_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_risks_display_project UNIQUE (display_id, project_id)
);

ALTER TABLE public.risks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Risks viewable by team members" ON public.risks;
    DROP POLICY IF EXISTS "Risks insertable by team members" ON public.risks;
    DROP POLICY IF EXISTS "Risks updatable by team members" ON public.risks;
    DROP POLICY IF EXISTS "Risks deletable by team leaders and managers" ON public.risks;
END $$;

CREATE POLICY "Risks viewable by team members" ON public.risks
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = risks.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Risks insertable by team members" ON public.risks
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = risks.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Risks updatable by team members" ON public.risks
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = risks.team_id 
              AND team_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Risks deletable by team leaders and managers" ON public.risks
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = risks.team_id 
              AND team_members.user_id = auth.uid() 
              AND team_members.role IN ('leader', 'manager')
        )
        OR auth.uid() = created_by
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 12. HIGH-PERFORMANCE B-TREE INDEXING
-- ─────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_team_members_team_user ON public.team_members(team_id, user_id);
CREATE INDEX IF NOT EXISTS idx_projects_team_id ON public.projects(team_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.team_invitations(token);
CREATE INDEX IF NOT EXISTS idx_invitations_email_team ON public.team_invitations(email, team_id);
CREATE INDEX IF NOT EXISTS idx_tasks_uid ON public.tasks(uid);
CREATE INDEX IF NOT EXISTS idx_tasks_team_id ON public.tasks(team_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON public.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_team_assigned ON public.tasks(team_id, assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_tasks_linked_bug ON public.tasks(linked_bug_id);
CREATE INDEX IF NOT EXISTS idx_notes_uid ON public.notes(uid);
CREATE INDEX IF NOT EXISTS idx_credentials_uid ON public.credentials(uid);
CREATE INDEX IF NOT EXISTS idx_test_cases_project ON public.test_cases(project_id);
CREATE INDEX IF NOT EXISTS idx_test_cases_team ON public.test_cases(team_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_case ON public.test_runs(test_case_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_project ON public.test_runs(project_id);
CREATE INDEX IF NOT EXISTS idx_bugs_project ON public.bugs(project_id);
CREATE INDEX IF NOT EXISTS idx_bugs_team ON public.bugs(team_id);
CREATE INDEX IF NOT EXISTS idx_bugs_resolution ON public.bugs(resolution_status);
CREATE INDEX IF NOT EXISTS idx_bugs_linked_task ON public.bugs(linked_task_id);
CREATE INDEX IF NOT EXISTS idx_risks_project ON public.risks(project_id);
CREATE INDEX IF NOT EXISTS idx_risks_team ON public.risks(team_id);
CREATE INDEX IF NOT EXISTS idx_risks_score ON public.risks(score DESC);
CREATE INDEX IF NOT EXISTS idx_risks_status ON public.risks(status);

-- ─────────────────────────────────────────────────────────────────────────
-- 13. REALTIME REPLICATION PUBLICATION
-- ─────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE 
            public.tasks,
            public.notes,
            public.credentials,
            public.projects,
            public.test_cases,
            public.test_runs,
            public.bugs,
            public.risks;
    END IF;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
