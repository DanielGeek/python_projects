-- Migration: 007_create_parent_children
-- Description: Create parent_children table linking parents to children
-- Date: 2026-11-28
-- Depends on: 005_create_enums

-- Create parent_children table
CREATE TABLE IF NOT EXISTS parent_children (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  child_id     uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  relationship parent_relationship NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, child_id)
);

-- Enable Row Level Security
ALTER TABLE parent_children ENABLE ROW LEVEL SECURITY;

-- Indexes for common lookups
CREATE INDEX IF NOT EXISTS idx_parent_children_user_id ON parent_children(user_id);
CREATE INDEX IF NOT EXISTS idx_parent_children_child_id ON parent_children(child_id);

-- RLS policy: users can read their own parent_children rows
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'parent_children' 
    AND policyname = 'Users can read their own parent_children'
  ) THEN
    CREATE POLICY "Users can read their own parent_children"
      ON parent_children
      FOR SELECT
      TO authenticated
      USING (user_id = auth.uid());
  END IF;
END $$;

-- RLS policy: service role can insert (for server actions)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'parent_children' 
    AND policyname = 'Service role can insert parent_children'
  ) THEN
    CREATE POLICY "Service role can insert parent_children"
      ON parent_children
      FOR INSERT
      TO service_role
      WITH CHECK (true);
  END IF;
END $$;
