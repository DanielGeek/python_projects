-- Migration: 009_fix_rooms_unique_constraint
-- Description: Add unique constraint on (daycare_id, name) to rooms table
--              and fix seed data insert to prevent duplicates
-- Date: 2026-11-30
-- Depends on: 003_create_rooms

-- Add unique constraint on (daycare_id, name) to prevent duplicate room names per daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rooms_daycare_id_name_unique'
      AND conrelid = 'rooms'::regclass
  ) THEN
    ALTER TABLE rooms
      ADD CONSTRAINT rooms_daycare_id_name_unique UNIQUE (daycare_id, name);
  END IF;
END $$;

-- Fix seed data: use WHERE NOT EXISTS instead of ON CONFLICT DO NOTHING
-- Now that the unique constraint exists, this is safe and idempotent
INSERT INTO rooms (daycare_id, name)
SELECT
  daycares.id,
  room.name
FROM daycares
CROSS JOIN (
  VALUES ('Sunshine'::text), ('Rainbow'::text), ('Stars'::text)
) AS room(name)
WHERE daycares.name = 'Sunshine Room Daycare'
  AND NOT EXISTS (
    SELECT 1 FROM rooms
    WHERE rooms.daycare_id = daycares.id
      AND rooms.name = room.name
  );
