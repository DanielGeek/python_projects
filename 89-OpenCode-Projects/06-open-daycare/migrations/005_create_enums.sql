-- Migration: 005_create_enums
-- Description: Create enums for invitation system
-- Date: 2026-11-28

-- Create invitation_status enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invitation_status') THEN
    CREATE TYPE invitation_status AS ENUM ('pending', 'accepted', 'expired');
  END IF;
END $$;

-- Create parent_relationship enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'parent_relationship') THEN
    CREATE TYPE parent_relationship AS ENUM ('mom', 'dad', 'guardian');
  END IF;
END $$;
