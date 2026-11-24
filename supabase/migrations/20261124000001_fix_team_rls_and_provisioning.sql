-- =========================================================================
-- TASKFLOW HOTFIX MIGRATION: Team RLS & Auto-Provisioning
-- Fixes: Chicken-and-egg team RLS, auto-adds creators as 'leader',
-- and auto-provisions a default 'My Workspace' on user registration.
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/kaojupqfineioypeawnb/sql
-- =========================================================================

-- 1. Fix teams SELECT policy to allow creators to select their own team
DROP POLICY IF EXISTS "Teams are viewable by members" ON public.teams;
CREATE POLICY "Teams are viewable by members" ON public.teams
    FOR SELECT USING (
        created_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.team_members 
            WHERE team_members.team_id = teams.id AND team_members.user_id = auth.uid()
        )
    );

-- 2. Trigger: Automatically insert creator into team_members as 'leader'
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

-- 3. Update auth signup trigger to automatically provision 'My Workspace' for all new users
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

-- 4. Backfill existing registered users who have no team
DO $$
DECLARE
    user_record RECORD;
    new_team_id UUID;
BEGIN
    FOR user_record IN 
        SELECT id FROM auth.users u
        WHERE NOT EXISTS (
            SELECT 1 FROM public.team_members tm WHERE tm.user_id = u.id
        )
    LOOP
        new_team_id := gen_random_uuid();
        INSERT INTO public.teams (id, name, created_by, created_at)
        VALUES (new_team_id, 'My Workspace', user_record.id, NOW())
        ON CONFLICT DO NOTHING;

        INSERT INTO public.team_members (team_id, user_id, role, joined_at)
        VALUES (new_team_id, user_record.id, 'leader', NOW())
        ON CONFLICT DO NOTHING;
    END LOOP;
END $$;
