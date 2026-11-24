-- =========================================================================
-- TASKFLOW CRITICAL HOTFIX: Fix Infinite Recursion in relation "team_members"
-- Root Cause: Policies on team_members and related tables were executing
-- recursive subqueries against team_members while RLS was active.
-- Solution: Standard Supabase/PostgreSQL pattern using SECURITY DEFINER
-- helper functions with search_path = public to bypass RLS recursion.
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/kaojupqfineioypeawnb/sql
-- =========================================================================

-- ─────────────────────────────────────────────────────────────────────────
-- 1. SECURITY DEFINER HELPER FUNCTIONS (Bypasses RLS recursion)
-- ─────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.is_team_member(check_team_id UUID, check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.team_members
        WHERE team_id = check_team_id AND user_id = check_user_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE;

CREATE OR REPLACE FUNCTION public.is_team_manager_or_leader(check_team_id UUID, check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.team_members
        WHERE team_id = check_team_id 
          AND user_id = check_user_id 
          AND role IN ('leader', 'manager')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE;

CREATE OR REPLACE FUNCTION public.is_team_leader(check_team_id UUID, check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.team_members
        WHERE team_id = check_team_id 
          AND user_id = check_user_id 
          AND role = 'leader'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE;

-- ─────────────────────────────────────────────────────────────────────────
-- 2. REBUILD POLICIES FOR public.team_members (ZERO RECURSION)
-- ─────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
    DROP POLICY IF EXISTS "Members are viewable by other team members" ON public.team_members;
    DROP POLICY IF EXISTS "Members viewable by team members" ON public.team_members;
    DROP POLICY IF EXISTS "Members can be added by team leaders/managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members insertable by leaders and managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members can be updated by team leaders/managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members updatable by leaders and managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members can be removed by team leaders/managers" ON public.team_members;
    DROP POLICY IF EXISTS "Members deletable by leaders and managers" ON public.team_members;
END $$;

-- A user can always view their own membership row directly,
-- or teammates can view each other via the security definer function,
-- or team creator can view all members.
CREATE POLICY "Members viewable by team members" ON public.team_members
    FOR SELECT USING (
        user_id = auth.uid() 
        OR public.is_team_member(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_members.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Members insertable by leaders and managers" ON public.team_members
    FOR INSERT WITH CHECK (
        user_id = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_members.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Members updatable by leaders and managers" ON public.team_members
    FOR UPDATE USING (
        public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_members.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Members deletable by leaders and managers" ON public.team_members
    FOR DELETE USING (
        user_id = auth.uid() -- A member can leave a team
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_members.team_id AND t.created_by = auth.uid()
        )
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 3. REBUILD POLICIES FOR public.teams
-- ─────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
    DROP POLICY IF EXISTS "Teams are viewable by members" ON public.teams;
    DROP POLICY IF EXISTS "Teams can be created by authenticated users" ON public.teams;
    DROP POLICY IF EXISTS "Teams can be updated by team leaders/managers" ON public.teams;
    DROP POLICY IF EXISTS "Teams can be deleted by team leaders" ON public.teams;
END $$;

CREATE POLICY "Teams are viewable by members" ON public.teams
    FOR SELECT USING (
        created_by = auth.uid() 
        OR public.is_team_member(id, auth.uid())
    );

CREATE POLICY "Teams can be created by authenticated users" ON public.teams
    FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Teams can be updated by team leaders/managers" ON public.teams
    FOR UPDATE USING (
        created_by = auth.uid() 
        OR public.is_team_manager_or_leader(id, auth.uid())
    );

CREATE POLICY "Teams can be deleted by team leaders" ON public.teams
    FOR DELETE USING (
        created_by = auth.uid() 
        OR public.is_team_leader(id, auth.uid())
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 4. REBUILD POLICIES FOR public.team_invitations
-- ─────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
    DROP POLICY IF EXISTS "Invitations viewable by team members" ON public.team_invitations;
    DROP POLICY IF EXISTS "Invitations insertable by team leaders and managers" ON public.team_invitations;
    DROP POLICY IF EXISTS "Invitations updatable by team leaders and managers" ON public.team_invitations;
    DROP POLICY IF EXISTS "Invitations deletable by team leaders and managers" ON public.team_invitations;
END $$;

CREATE POLICY "Invitations viewable by team members" ON public.team_invitations
    FOR SELECT USING (
        invited_by = auth.uid()
        OR public.is_team_member(team_id, auth.uid())
        OR LOWER(email) = LOWER(auth.jwt()->>'email')
    );

CREATE POLICY "Invitations insertable by team leaders and managers" ON public.team_invitations
    FOR INSERT WITH CHECK (
        invited_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_invitations.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Invitations updatable by team leaders and managers" ON public.team_invitations
    FOR UPDATE USING (
        invited_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR LOWER(email) = LOWER(auth.jwt()->>'email')
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_invitations.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Invitations deletable by team leaders and managers" ON public.team_invitations
    FOR DELETE USING (
        invited_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = team_invitations.team_id AND t.created_by = auth.uid()
        )
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 5. REBUILD POLICIES FOR public.projects
-- ─────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
    DROP POLICY IF EXISTS "Projects viewable by team members" ON public.projects;
    DROP POLICY IF EXISTS "Projects insertable by team leaders and managers" ON public.projects;
    DROP POLICY IF EXISTS "Projects updatable by team leaders and managers" ON public.projects;
    DROP POLICY IF EXISTS "Projects deletable by team leaders" ON public.projects;
END $$;

CREATE POLICY "Projects viewable by team members" ON public.projects
    FOR SELECT USING (
        created_by = auth.uid()
        OR public.is_team_member(team_id, auth.uid())
    );

CREATE POLICY "Projects insertable by team leaders and managers" ON public.projects
    FOR INSERT WITH CHECK (
        created_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = projects.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Projects updatable by team leaders and managers" ON public.projects
    FOR UPDATE USING (
        created_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = projects.team_id AND t.created_by = auth.uid()
        )
    );

CREATE POLICY "Projects deletable by team leaders" ON public.projects
    FOR DELETE USING (
        created_by = auth.uid()
        OR public.is_team_leader(team_id, auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.teams t 
            WHERE t.id = projects.team_id AND t.created_by = auth.uid()
        )
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 6. REBUILD POLICIES FOR public.tasks
-- ─────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
    DROP POLICY IF EXISTS "Team tasks are viewable by team members" ON public.tasks;
    DROP POLICY IF EXISTS "Team tasks can be inserted by team members" ON public.tasks;
    DROP POLICY IF EXISTS "Team tasks can be updated by team members" ON public.tasks;
    DROP POLICY IF EXISTS "Team tasks can be deleted by team leaders/managers or the creator" ON public.tasks;
END $$;

CREATE POLICY "Team tasks are viewable by team members" ON public.tasks
    FOR SELECT USING (
        uid = auth.uid()
        OR (team_id IS NOT NULL AND public.is_team_member(team_id, auth.uid()))
    );

CREATE POLICY "Team tasks can be inserted by team members" ON public.tasks
    FOR INSERT WITH CHECK (
        uid = auth.uid()
        OR (team_id IS NOT NULL AND public.is_team_member(team_id, auth.uid()))
    );

CREATE POLICY "Team tasks can be updated by team members" ON public.tasks
    FOR UPDATE USING (
        uid = auth.uid()
        OR (team_id IS NOT NULL AND public.is_team_member(team_id, auth.uid()))
    );

CREATE POLICY "Team tasks can be deleted by team leaders/managers or the creator" ON public.tasks
    FOR DELETE USING (
        uid = auth.uid()
        OR (team_id IS NOT NULL AND (
            public.is_team_manager_or_leader(team_id, auth.uid())
            OR uid = auth.uid()
        ))
    );

-- ─────────────────────────────────────────────────────────────────────────
-- 7. REBUILD POLICIES FOR QA TEST CASES, BUGS, RISKS
-- ─────────────────────────────────────────────────────────────────────────

DO $$ BEGIN
    DROP POLICY IF EXISTS "Test cases viewable by team members" ON public.test_cases;
    DROP POLICY IF EXISTS "Test cases insertable by team members" ON public.test_cases;
    DROP POLICY IF EXISTS "Test cases updatable by team members" ON public.test_cases;
    DROP POLICY IF EXISTS "Test cases deletable by team leaders and managers" ON public.test_cases;
END $$;

CREATE POLICY "Test cases viewable by team members" ON public.test_cases
    FOR SELECT USING (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Test cases insertable by team members" ON public.test_cases
    FOR INSERT WITH CHECK (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Test cases updatable by team members" ON public.test_cases
    FOR UPDATE USING (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Test cases deletable by team leaders and managers" ON public.test_cases
    FOR DELETE USING (
        created_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
    );

DO $$ BEGIN
    DROP POLICY IF EXISTS "Bugs viewable by team members" ON public.bugs;
    DROP POLICY IF EXISTS "Bugs insertable by team members" ON public.bugs;
    DROP POLICY IF EXISTS "Bugs updatable by team members" ON public.bugs;
    DROP POLICY IF EXISTS "Bugs deletable by team leaders and managers" ON public.bugs;
END $$;

CREATE POLICY "Bugs viewable by team members" ON public.bugs
    FOR SELECT USING (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Bugs insertable by team members" ON public.bugs
    FOR INSERT WITH CHECK (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Bugs updatable by team members" ON public.bugs
    FOR UPDATE USING (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Bugs deletable by team leaders and managers" ON public.bugs
    FOR DELETE USING (
        reported_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
    );

DO $$ BEGIN
    DROP POLICY IF EXISTS "Risks viewable by team members" ON public.risks;
    DROP POLICY IF EXISTS "Risks insertable by team members" ON public.risks;
    DROP POLICY IF EXISTS "Risks updatable by team members" ON public.risks;
    DROP POLICY IF EXISTS "Risks deletable by team leaders and managers" ON public.risks;
END $$;

CREATE POLICY "Risks viewable by team members" ON public.risks
    FOR SELECT USING (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Risks insertable by team members" ON public.risks
    FOR INSERT WITH CHECK (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Risks updatable by team members" ON public.risks
    FOR UPDATE USING (public.is_team_member(team_id, auth.uid()));

CREATE POLICY "Risks deletable by team leaders and managers" ON public.risks
    FOR DELETE USING (
        created_by = auth.uid()
        OR public.is_team_manager_or_leader(team_id, auth.uid())
    );
