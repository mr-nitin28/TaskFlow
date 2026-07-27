-- =========================================================================
-- Migration: Create Team Workspace Tables & Sync User Profiles
-- Run this script in the SQL Editor of your Supabase Dashboard.
-- =========================================================================

-- 1. Create Public Profiles Table
-- Holds public-facing data derived from auth.users (accessible by all users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  email text,
  job_title text,
  updated_at timestamp with time zone default now()
);

-- Enable Row Level Security (RLS) on Profiles
alter table public.profiles enable row level security;

-- Policies for Profiles
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

-- Trigger Function to Sync Profiles on User Creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, email, job_title, updated_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.email),
    new.email,
    new.raw_user_meta_data->>'job_title',
    now()
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to execute when auth.users row is inserted
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger Function to Sync Profiles on User Update
create or replace function public.handle_update_user()
returns trigger as $$
begin
  update public.profiles
  set 
    display_name = coalesce(new.raw_user_meta_data->>'display_name', display_name),
    job_title = new.raw_user_meta_data->>'job_title',
    updated_at = now()
  where id = new.id;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to execute when auth.users row is updated
create or replace trigger on_auth_user_updated
  after update on auth.users
  for each row execute procedure public.handle_update_user();

-- Backfill profiles for existing users (if any)
insert into public.profiles (id, display_name, email, job_title, updated_at)
select 
  id, 
  coalesce(raw_user_meta_data->>'display_name', email), 
  email, 
  raw_user_meta_data->>'job_title', 
  now()
from auth.users
on conflict (id) do nothing;

-- 2. Create Teams Table
create table if not exists public.teams (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  created_by uuid references auth.users(id) on delete cascade not null,
  created_at timestamp with time zone default now() not null
);

-- Enable RLS on Teams
alter table public.teams enable row level security;

-- Policies for Teams
create policy "Teams are viewable by members" on public.teams
  for select using (
    exists (
      select 1 from public.team_members 
      where team_members.team_id = id and team_members.user_id = auth.uid()
    )
  );

create policy "Teams can be created by authenticated users" on public.teams
  for insert with check (auth.uid() = created_by);

create policy "Teams can be updated by team leaders/managers" on public.teams
  for update using (
    exists (
      select 1 from public.team_members 
      where team_members.team_id = id 
        and team_members.user_id = auth.uid() 
        and team_members.role in ('leader', 'manager')
    )
  );

create policy "Teams can be deleted by team leaders" on public.teams
  for delete using (
    exists (
      select 1 from public.team_members 
      where team_members.team_id = id 
        and team_members.user_id = auth.uid() 
        and team_members.role = 'leader'
    )
  );

-- 3. Create Team Members Table
create table if not exists public.team_members (
  id uuid default gen_random_uuid() primary key,
  team_id uuid references public.teams(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('leader', 'manager', 'member')),
  joined_at timestamp with time zone default now() not null,
  unique(team_id, user_id)
);

-- Enable RLS on Team Members
alter table public.team_members enable row level security;

-- Policies for Team Members
create policy "Members are viewable by other team members" on public.team_members
  for select using (
    exists (
      select 1 from public.team_members tm 
      where tm.team_id = team_id and tm.user_id = auth.uid()
    )
  );

create policy "Members can be added by team leaders/managers" on public.team_members
  for insert with check (
    exists (
      select 1 from public.team_members tm 
      where tm.team_id = team_id 
        and tm.user_id = auth.uid() 
        and tm.role in ('leader', 'manager')
    )
    or
    -- Allow the creator of a team to insert the first member row as leader
    not exists (
      select 1 from public.team_members tm 
      where tm.team_id = team_id
    )
  );

create policy "Members can be updated by team leaders/managers" on public.team_members
  for update using (
    exists (
      select 1 from public.team_members tm 
      where tm.team_id = team_id 
        and tm.user_id = auth.uid() 
        and tm.role in ('leader', 'manager')
    )
  );

create policy "Members can be removed by team leaders/managers" on public.team_members
  for delete using (
    exists (
      select 1 from public.team_members tm 
      where tm.team_id = team_id 
        and tm.user_id = auth.uid() 
        and tm.role in ('leader', 'manager')
    )
    or
    -- Allow users to leave the team themselves
    auth.uid() = user_id
  );

-- 4. Update Tasks Table with Team Workspace fields
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'tasks' and column_name = 'team_id') then
    alter table public.tasks add column team_id uuid references public.teams(id) on delete cascade;
  end if;
  
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'tasks' and column_name = 'assigned_to') then
    alter table public.tasks add column assigned_to uuid references auth.users(id) on delete set null;
  end if;
end;
$$;

-- Enable Team Tasks viewing/updating
create policy "Team tasks are viewable by team members" on public.tasks
  for select using (
    uid = auth.uid() or
    (team_id is not null and exists (
      select 1 from public.team_members 
      where team_members.team_id = tasks.team_id and team_members.user_id = auth.uid()
    ))
  );

create policy "Team tasks can be inserted by team members" on public.tasks
  for insert with check (
    uid = auth.uid() or
    (team_id is not null and exists (
      select 1 from public.team_members 
      where team_members.team_id = tasks.team_id and team_members.user_id = auth.uid()
    ))
  );

create policy "Team tasks can be updated by team members" on public.tasks
  for update using (
    uid = auth.uid() or
    (team_id is not null and exists (
      select 1 from public.team_members 
      where team_members.team_id = tasks.team_id and team_members.user_id = auth.uid()
    ))
  );

create policy "Team tasks can be deleted by team leaders/managers or the creator" on public.tasks
  for delete using (
    uid = auth.uid() or
    (team_id is not null and exists (
      select 1 from public.team_members 
      where team_members.team_id = tasks.team_id 
        and team_members.user_id = auth.uid() 
        and team_members.role in ('leader', 'manager')
    ))
  );
