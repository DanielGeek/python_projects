-- Migration: 006_create_parent_invitations
-- Description: Create parent_invitations table with RLS and indexes
-- Date: 2026-11-28
-- Depends on: 005_create_enums

-- Create parent_invitations table
CREATE TABLE IF NOT EXISTS parent_invitations (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id     uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  inviter_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email        text NOT NULL,
  code         text NOT NULL UNIQUE,
  relationship parent_relationship NOT NULL,
  status       invitation_status NOT NULL DEFAULT 'pending',
  expires_at   timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE parent_invitations ENABLE ROW LEVEL SECURITY;

-- Indexes for common lookups
CREATE INDEX IF NOT EXISTS idx_parent_invitations_child_id ON parent_invitations(child_id);
CREATE INDEX IF NOT EXISTS idx_parent_invitations_email ON parent_invitations(email);
CREATE INDEX IF NOT EXISTS idx_parent_invitations_code ON parent_invitations(code);
CREATE INDEX IF NOT EXISTS idx_parent_invitations_status ON parent_invitations(status);
CREATE INDEX IF NOT EXISTS idx_parent_invitations_child_email ON parent_invitations(child_id, email);

-- RLS policy: authenticated users can read invitations for children in their daycare
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'parent_invitations' 
    AND policyname = 'Users can read invitations for children in their daycare'
  ) THEN
    CREATE POLICY "Users can read invitations for children in their daycare"
      ON parent_invitations
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = (
            SELECT rooms.daycare_id FROM rooms 
            JOIN children ON children.room_id = rooms.id 
            WHERE children.id = parent_invitations.child_id
          )
        )
      );
  END IF;
END $$;

-- RLS policy: authenticated users can insert invitations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'parent_invitations' 
    AND policyname = 'Users can insert invitations'
  ) THEN
    CREATE POLICY "Users can insert invitations"
      ON parent_invitations
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid() 
          AND users.daycare_id = (
            SELECT rooms.daycare_id FROM rooms 
            JOIN children ON children.room_id = rooms.id 
            WHERE children.id = parent_invitations.child_id
          )
        )
      );
  END IF;
END $$;

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_parent_invitations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS parent_invitations_updated_at ON parent_invitations;
CREATE TRIGGER parent_invitations_updated_at
  BEFORE UPDATE ON parent_invitations
  FOR EACH ROW
  EXECUTE FUNCTION update_parent_invitations_updated_at();
