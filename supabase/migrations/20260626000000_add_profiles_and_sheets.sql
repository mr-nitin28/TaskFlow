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

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheets ENABLE ROW LEVEL SECURITY;

-- Create Policies
CREATE POLICY "Users can perform all actions on their own profiles" ON public.profiles 
    FOR ALL TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can perform all actions on their own sheets" ON public.sheets 
    FOR ALL TO authenticated USING (auth.uid() = uid);
