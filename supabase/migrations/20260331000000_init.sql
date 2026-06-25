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
    platform text NOT NULL DEFAULT 'Untitled',
    username text NOT NULL,
    encrypted_password text,
    url text,
    color text DEFAULT '#10B981',
    notes text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT credentials_pkey PRIMARY KEY (id),
    CONSTRAINT credentials_uid_fkey FOREIGN KEY (uid) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Enable RLS
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credentials ENABLE ROW LEVEL SECURITY;

-- Create Policies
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
