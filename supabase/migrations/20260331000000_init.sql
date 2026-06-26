-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL,
  display_name text NULL,
  avatar_url text NULL,
  updated_at timestamp with time zone NULL DEFAULT timezone ('utc'::text, now()),
  created_at timestamp with time zone NULL DEFAULT timezone ('utc'::text, now()),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE
);

-- Create sheets table
CREATE TABLE IF NOT EXISTS public.sheets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  uid uuid NOT NULL,
  title text NOT NULL,
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  color text NULL DEFAULT '#ffffff'::text,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  status text NULL DEFAULT 'active'::text,
  is_pinned boolean NULL DEFAULT false,
  is_favorite boolean NULL DEFAULT false,
  CONSTRAINT sheets_pkey PRIMARY KEY (id),
  CONSTRAINT sheets_uid_fkey FOREIGN KEY (uid) REFERENCES auth.users (id) ON DELETE CASCADE,
  CONSTRAINT sheets_status_check CHECK (
    status = ANY (ARRAY['active'::text, 'archived'::text, 'draft'::text])
  )
);

-- Create indices for sheets
CREATE INDEX IF NOT EXISTS idx_sheets_status ON public.sheets USING btree (status);
CREATE INDEX IF NOT EXISTS idx_sheets_is_pinned ON public.sheets USING btree (is_pinned);

-- Create tasks table
CREATE TABLE IF NOT EXISTS public.tasks (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    uid uuid NOT NULL,
    title text NOT NULL,
    description text,
    status text NOT NULL DEFAULT 'todo',
    priority text NOT NULL DEFAULT 'medium',
    due_date date,
    due_time time without time zone,
    recurrence text,
    task_order integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT tasks_pkey PRIMARY KEY (id),
    CONSTRAINT tasks_uid_fkey FOREIGN KEY (uid) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create notes table (without status, is_pinned, is_favorite, which are added by migration 20260331115605)
CREATE TABLE IF NOT EXISTS public.notes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    uid uuid NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    color text DEFAULT '#ffffff',
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT notes_pkey PRIMARY KEY (id),
    CONSTRAINT notes_uid_fkey FOREIGN KEY (uid) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create credentials table
CREATE TABLE IF NOT EXISTS public.credentials (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    uid uuid NOT NULL,
    platform text NOT NULL,
    username text NOT NULL,
    encrypted_password text,
    url text,
    color text,
    notes text DEFAULT ''::text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT credentials_pkey PRIMARY KEY (id),
    CONSTRAINT credentials_uid_fkey FOREIGN KEY (uid) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credentials ENABLE ROW LEVEL SECURITY;

-- Create Policies
CREATE POLICY "Users can perform all actions on their own profiles" ON public.profiles 
    FOR ALL TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can perform all actions on their own sheets" ON public.sheets 
    FOR ALL TO authenticated USING (auth.uid() = uid);

CREATE POLICY "Users can perform all actions on their own tasks" ON public.tasks 
    FOR ALL TO authenticated USING (auth.uid() = uid);

CREATE POLICY "Users can perform all actions on their own notes" ON public.notes 
    FOR ALL TO authenticated USING (auth.uid() = uid);

CREATE POLICY "Users can perform all actions on their own credentials" ON public.credentials 
    FOR ALL TO authenticated USING (auth.uid() = uid);

-- Enable Storage bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('attachments', 'attachments', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow authenticated uploads" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'attachments' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Allow public read" ON storage.objects
    FOR SELECT TO public USING (bucket_id = 'attachments');
