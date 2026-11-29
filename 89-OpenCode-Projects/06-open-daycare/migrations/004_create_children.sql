-- Migration: 004_create_children
-- Description: Create children table with enums, RLS, and relationships
-- Date: 2026-11-28
-- Depends on: 003_create_rooms

-- Create child_status enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'child_status') THEN
    CREATE TYPE child_status AS ENUM ('active', 'archived');
  END IF;
END $$;

-- Create children table
CREATE TABLE IF NOT EXISTS children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  birth_date date NOT NULL,
  enrolled_at date NOT NULL DEFAULT CURRENT_DATE,
  medical_notes text,
  allergy_tags text[] DEFAULT '{}',
  photo_consent boolean NOT NULL DEFAULT true,
  status child_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE children ENABLE ROW LEVEL SECURITY;

-- RLS policy: users can read active children from rooms in their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'children' 
    AND policyname = 'Users can read children from their daycare'
  ) THEN
    CREATE POLICY "Users can read children from their daycare"
      ON children
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = (
            SELECT daycare_id FROM rooms WHERE rooms.id = children.room_id
          )
        )
      );
  END IF;
END $$;

-- RLS policy: authenticated users can insert children to rooms in their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'children' 
    AND policyname = 'Users can insert children to their daycare'
  ) THEN
    CREATE POLICY "Users can insert children to their daycare"
      ON children
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = (
            SELECT daycare_id FROM rooms WHERE rooms.id = children.room_id
          )
        )
      );
  END IF;
END $$;

-- RLS policy: users can update children in their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'children' 
    AND policyname = 'Users can update children in their daycare'
  ) THEN
    CREATE POLICY "Users can update children in their daycare"
      ON children
      FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = (
            SELECT daycare_id FROM rooms WHERE rooms.id = children.room_id
          )
        )
      );
  END IF;
END $$;

-- Create indexes for common lookups
CREATE INDEX IF NOT EXISTS idx_children_room_id ON children(room_id);
CREATE INDEX IF NOT EXISTS idx_children_status ON children(status);
CREATE INDEX IF NOT EXISTS idx_children_full_name ON children(full_name);

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS children_updated_at ON children;
CREATE TRIGGER children_updated_at
  BEFORE UPDATE ON children
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
