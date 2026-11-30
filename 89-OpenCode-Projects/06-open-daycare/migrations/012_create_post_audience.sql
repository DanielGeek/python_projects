-- Migration: Create post_audience table
-- Date: 2026-01-30
-- Description: Links posts to specific children for targeted audience
-- Dependencies: posts, children tables

-- Create post_audience table
CREATE TABLE IF NOT EXISTS public.post_audience (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, child_id)
);

-- Enable RLS
ALTER TABLE public.post_audience ENABLE ROW LEVEL SECURITY;

-- Create SELECT policy (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'post_audience' 
    AND policyname = 'Authenticated users can read all post audience'
  ) THEN
    CREATE POLICY "Authenticated users can read all post audience"
      ON public.post_audience
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- Create INSERT policy (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'post_audience' 
    AND policyname = 'Staff can create post audience'
  ) THEN
    CREATE POLICY "Staff can create post audience"
      ON public.post_audience
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.posts
          JOIN public.users ON public.users.id = auth.uid()
          WHERE public.posts.id = public.post_audience.post_id
          AND public.users.role = 'staff'
          AND public.users.daycare_id = (
            SELECT daycare_id FROM public.rooms WHERE public.rooms.id = public.posts.room_id
          )
        )
      );
  END IF;
END $$;
