-- Migration: 003_create_rooms
-- Description: Create rooms table with RLS and seed 3 default rooms
-- Date: 2026-11-28
-- Depends on: 001_create_daycares

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daycare_id uuid NOT NULL REFERENCES daycares(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- RLS policy: authenticated users can read rooms from their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'rooms' 
    AND policyname = 'Users can read rooms from their daycare'
  ) THEN
    CREATE POLICY "Users can read rooms from their daycare"
      ON rooms
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = rooms.daycare_id
        )
      );
  END IF;
END $$;

-- RLS policy: authenticated users can insert rooms to their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'rooms' 
    AND policyname = 'Users can insert rooms to their daycare'
  ) THEN
    CREATE POLICY "Users can insert rooms to their daycare"
      ON rooms
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = rooms.daycare_id
        )
      );
  END IF;
END $$;

-- Create index for daycare_id lookups
CREATE INDEX IF NOT EXISTS idx_rooms_daycare_id ON rooms(daycare_id);

-- Seed data: 3 default rooms for "Sunshine Room Daycare"
-- Uses ON CONFLICT DO NOTHING to prevent duplicates on re-run
INSERT INTO rooms (daycare_id, name)
SELECT 
  daycares.id,
  room.name
FROM daycares
CROSS JOIN (
  VALUES ('Sunshine'::text), ('Rainbow'::text), ('Stars'::text)
) AS room(name)
WHERE daycares.name = 'Sunshine Room Daycare'
ON CONFLICT DO NOTHING;
