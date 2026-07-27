-- =========================================================================
-- Migration: Create Projects, Team Invitations & Task Extensions
-- Run this script in the SQL Editor of your Supabase Dashboard.
-- =========================================================================

-- 1. Create Enums if not exist
DO $$ BEGIN
    CREATE TYPE project_status AS ENUM ('active', 'planning', 'completed', 'on_hold');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE invite_status AS ENUM ('pending', 'accepted', 'expired', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Projects Table
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#6366F1' NOT NULL,
    status project_status DEFAULT 'active' NOT NULL,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3. Team Invitations Table
CREATE TABLE IF NOT EXISTS public.team_invitations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    email TEXT NOT NULL,
    role TEXT DEFAULT 'member' NOT NULL CHECK (role IN ('leader', 'manager', 'member')),
    token TEXT NOT NULL UNIQUE,
    status invite_status DEFAULT 'pending' NOT NULL,
    invited_by UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days') NOT NULL
);

-- 4. Extend Tasks Table
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'project_id') THEN
        ALTER TABLE public.tasks ADD COLUMN project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'estimated_hours') THEN
        ALTER TABLE public.tasks ADD COLUMN estimated_hours NUMERIC(5, 2) DEFAULT 0.00;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'actual_hours') THEN
        ALTER TABLE public.tasks ADD COLUMN actual_hours NUMERIC(5, 2) DEFAULT 0.00;
    END IF;
END $$;

-- 5. High-Performance B-Tree Indexing
CREATE INDEX IF NOT EXISTS idx_projects_team_id ON public.projects(team_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.team_invitations(token);
CREATE INDEX IF NOT EXISTS idx_invitations_email_team ON public.team_invitations(email, team_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON public.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_team_assigned ON public.tasks(team_id, assigned_to, status);

-- 6. Row Level Security (RLS) Policies for Projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;

-- Projects RLS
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

-- Invitations RLS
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

-- Trigger Procedure to Auto-Accept Invitations upon User Registration
CREATE OR REPLACE FUNCTION public.handle_invite_on_signup()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.team_members (team_id, user_id, role, joined_at)
    SELECT team_id, NEW.id, role, NOW()
    FROM public.team_invitations
    WHERE LOWER(email) = LOWER(NEW.email)
      AND status = 'pending'
      AND expires_at > NOW();

    UPDATE public.team_invitations
    SET status = 'accepted'
    WHERE LOWER(email) = LOWER(NEW.email)
      AND status = 'pending';

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created_accept_invite
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_invite_on_signup();
