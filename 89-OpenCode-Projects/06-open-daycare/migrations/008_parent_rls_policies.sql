-- Migration: 008_parent_rls_policies
-- Description: Update RLS policies so parents can only see their linked children
-- Date: 2026-11-29

-- Update RLS policy for children table to allow parents to see their linked children
DO $$
BEGIN
  -- Drop existing policy if it exists
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'children' 
    AND policyname = 'Users can read children from their daycare'
  ) THEN
    DROP POLICY "Users can read children from their daycare" ON children;
  END IF;

  -- Create new policy that allows:
  -- 1. Staff/admin: read all children in their daycare
  -- 2. Parents: read only their linked children
  CREATE POLICY "Users can read children from their daycare"
    ON children
    FOR SELECT
    TO authenticated
    USING (
      -- Staff/admin can see all children in their daycare
      EXISTS (
        SELECT 1 FROM users 
        WHERE users.id = auth.uid() 
        AND users.role IN ('staff', 'admin')
        AND users.daycare_id = (
          SELECT daycare_id FROM rooms WHERE rooms.id = children.room_id
        )
      )
      OR
      -- Parents can see their linked children
      EXISTS (
        SELECT 1 FROM parent_children
        WHERE parent_children.user_id = auth.uid()
        AND parent_children.child_id = children.id
      )
    );
END $$;

-- Also update the insert and update policies to be more restrictive
DO $$
BEGIN
  -- Drop existing insert policy if it exists
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'children' 
    AND policyname = 'Users can insert children to their daycare'
  ) THEN
    DROP POLICY "Users can insert children to their daycare" ON children;
  END IF;

  -- Only staff/admin can insert children
  CREATE POLICY "Staff can insert children to their daycare"
    ON children
    FOR INSERT
    TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM users 
        WHERE users.id = auth.uid() 
        AND users.role IN ('staff', 'admin')
        AND users.daycare_id = (
          SELECT daycare_id FROM rooms WHERE rooms.id = children.room_id
        )
      )
    );
END $$;

DO $$
BEGIN
  -- Drop existing update policy if it exists
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'children' 
    AND policyname = 'Users can update children in their daycare'
  ) THEN
    DROP POLICY "Users can update children in their daycare" ON children;
  END IF;

  -- Only staff/admin can update children
  CREATE POLICY "Staff can update children in their daycare"
    ON children
    FOR UPDATE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM users 
        WHERE users.id = auth.uid() 
        AND users.role IN ('staff', 'admin')
        AND users.daycare_id = (
          SELECT daycare_id FROM rooms WHERE rooms.id = children.room_id
        )
      )
    );
END $$;
