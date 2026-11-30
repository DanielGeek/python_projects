-- Migration: 011_create_post_images
-- Description: Create post_images table to store image URLs associated with posts
-- Date: 2026-11-30
-- Depends on: 010_create_posts

-- Create post_images table
CREATE TABLE IF NOT EXISTS public.post_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  position integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.post_images ENABLE ROW LEVEL SECURITY;

-- RLS policy: authenticated users can read all post images
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'post_images' 
    AND policyname = 'Authenticated users can read all post images'
  ) THEN
    CREATE POLICY "Authenticated users can read all post images"
      ON public.post_images
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- RLS policy: staff users can create post images for posts in their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'post_images' 
    AND policyname = 'Staff can create post images'
  ) THEN
    CREATE POLICY "Staff can create post images"
      ON public.post_images
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.posts
          JOIN public.users ON public.users.id = auth.uid()
          WHERE public.posts.id = public.post_images.post_id
          AND public.users.role = 'staff'
          AND public.users.daycare_id = (
            SELECT daycare_id FROM public.rooms WHERE public.rooms.id = public.posts.room_id
          )
        )
      );
  END IF;
END $$;

-- Create index for efficient lookups by post_id
CREATE INDEX IF NOT EXISTS idx_post_images_post_id ON public.post_images(post_id);
