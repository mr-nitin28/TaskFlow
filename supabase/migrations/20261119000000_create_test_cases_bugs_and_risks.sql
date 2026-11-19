-- =========================================================================
-- Migration: Create Test Cases, Test Runs, Bug Reports & Risk Management
-- Run this script in the SQL Editor of your Supabase Dashboard.
-- =========================================================================

-- 1. Create Enums if not exist
DO $$ BEGIN
    CREATE TYPE test_priority AS ENUM ('low', 'medium', 'high');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE test_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE test_run_outcome AS ENUM ('passed', 'failed', 'blocked');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE test_case_status AS ENUM ('active', 'archived');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bug_severity AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bug_priority AS ENUM ('low', 'medium', 'high');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bug_resolution_status AS ENUM ('open', 'in_progress', 'ready_to_verify', 'closed', 'reopened');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE risk_level AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE risk_status AS ENUM ('open', 'closed', 'reopened');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Test Cases Table (Reusable Scenario Definitions)
CREATE TABLE IF NOT EXISTS public.test_cases (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    display_id TEXT NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    module TEXT NOT NULL DEFAULT 'General',
    test_scenario TEXT NOT NULL,
    priority test_priority NOT NULL DEFAULT 'medium',
    severity test_severity NOT NULL DEFAULT 'medium',
    test_steps TEXT NOT NULL,
    test_data TEXT DEFAULT '',
    expected_result TEXT NOT NULL,
    status test_case_status NOT NULL DEFAULT 'active',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_test_cases_display_project UNIQUE (display_id, project_id)
);

-- 3. Test Runs Table (Individual Execution Snapshots)
CREATE TABLE IF NOT EXISTS public.test_runs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    test_case_id UUID REFERENCES public.test_cases(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    release_version TEXT NOT NULL DEFAULT 'v1.0',
    snapshot_steps TEXT NOT NULL,
    snapshot_test_data TEXT DEFAULT '',
    snapshot_expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    outcome test_run_outcome NOT NULL DEFAULT 'passed',
    notes TEXT,
    tester_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    tester_name TEXT NOT NULL,
    linked_bug_ids TEXT[] DEFAULT '{}',
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 4. Bug Reports Table (Defect Tracking with Reality-Checker Evidence)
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
    severity bug_severity NOT NULL DEFAULT 'medium',
    priority bug_priority NOT NULL DEFAULT 'medium',
    steps_to_reproduce TEXT NOT NULL,
    expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    resolution_status bug_resolution_status NOT NULL DEFAULT 'open',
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

-- 5. Risks Table (Risk Register & Matrix Scoring)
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
    level risk_level NOT NULL,
    mitigation TEXT NOT NULL,
    owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    owner_name TEXT,
    review_date DATE,
    status risk_status NOT NULL DEFAULT 'open',
    linked_bug_id UUID REFERENCES public.bugs(id) ON DELETE SET NULL,
    linked_bug_display_id TEXT,
    linked_test_run_id UUID REFERENCES public.test_runs(id) ON DELETE SET NULL,
    linked_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_risks_display_project UNIQUE (display_id, project_id)
);

-- 6. Extend Tasks Table for Bug Linking
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'linked_bug_id') THEN
        ALTER TABLE public.tasks ADD COLUMN linked_bug_id UUID REFERENCES public.bugs(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 7. High-Performance B-Tree Indexing
CREATE INDEX IF NOT EXISTS idx_test_cases_project_id ON public.test_cases(project_id);
CREATE INDEX IF NOT EXISTS idx_test_cases_team_id ON public.test_cases(team_id);
CREATE INDEX IF NOT EXISTS idx_test_cases_status ON public.test_cases(status);

CREATE INDEX IF NOT EXISTS idx_test_runs_case_id ON public.test_runs(test_case_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_project_id ON public.test_runs(project_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_executed_at ON public.test_runs(executed_at DESC);

CREATE INDEX IF NOT EXISTS idx_bugs_project_id ON public.bugs(project_id);
CREATE INDEX IF NOT EXISTS idx_bugs_team_id ON public.bugs(team_id);
CREATE INDEX IF NOT EXISTS idx_bugs_resolution ON public.bugs(resolution_status);
CREATE INDEX IF NOT EXISTS idx_bugs_linked_task ON public.bugs(linked_task_id);

CREATE INDEX IF NOT EXISTS idx_risks_project_id ON public.risks(project_id);
CREATE INDEX IF NOT EXISTS idx_risks_team_id ON public.risks(team_id);
CREATE INDEX IF NOT EXISTS idx_risks_status ON public.risks(status);
CREATE INDEX IF NOT EXISTS idx_risks_score ON public.risks(score DESC);

-- 8. Row Level Security (RLS) Policies
ALTER TABLE public.test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risks ENABLE ROW LEVEL SECURITY;

-- ── Test Cases Policies ──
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

-- ── Test Runs Policies ──
CREATE POLICY "Test runs viewable by team members" ON public.test_runs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.projects p
            JOIN public.team_members tm ON tm.team_id = p.team_id
            WHERE p.id = test_runs.project_id
              AND tm.user_id = auth.uid()
        )
    );

CREATE POLICY "Test runs insertable by team members" ON public.test_runs
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.projects p
            JOIN public.team_members tm ON tm.team_id = p.team_id
            WHERE p.id = test_runs.project_id
              AND tm.user_id = auth.uid()
        )
    );

-- ── Bugs Policies ──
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

-- ── Risks Policies ──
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
