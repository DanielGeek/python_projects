-- Migration: 010_create_posts
-- Description: Create posts table with post_type enum, RLS policies, and indexes
-- Date: 2026-11-30
-- Depends on: 002_create_users, 003_create_rooms

-- Create post_type enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'post_type') THEN
    CREATE TYPE post_type AS ENUM (
      'meal', 'nap', 'activity', 'milestone', 'mood', 'photo', 'announcement'
    );
  END IF;
END $$;

-- Create posts table
CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  post_type post_type NOT NULL,
  body text NOT NULL,
  is_entire_room boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- RLS policy: authenticated users can read all posts
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'posts' 
    AND policyname = 'Authenticated users can read all posts'
  ) THEN
    CREATE POLICY "Authenticated users can read all posts"
      ON public.posts
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- RLS policy: staff users can create posts in their daycare's rooms
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'posts' 
    AND policyname = 'Staff can create posts'
  ) THEN
    CREATE POLICY "Staff can create posts"
      ON public.posts
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.users
          WHERE public.users.id = auth.uid()
          AND public.users.role = 'staff'
          AND public.users.daycare_id = (
            SELECT daycare_id FROM public.rooms WHERE public.rooms.id = public.posts.room_id
          )
        )
      );
  END IF;
END $$;

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON public.posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_room_id ON public.posts(room_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts(created_at DESC);
