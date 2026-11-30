# SPEC 14 — Posts table

> **Status:** Implemented
> **Depends on:** SPEC 08, SPEC 11
> **Date:** 2026-11-30
> **Objective:** Create the `posts` table to persist staff-created posts with type, body, and audience targeting, with RLS policies restricting access to authenticated staff users.

## Why this spec exists

- SPEC 06 built the create-post modal UI but with no persistence (form resets and closes, nothing is saved).
- The feed currently displays mock data in `lib/mock-feed.ts`.
- This spec introduces the `posts` table as the foundation for real post creation and display.

## Scope

**In:**

- **Table `posts`:**
  - `id` uuid PK, default `gen_random_uuid()`
  - `author_id` uuid FK → `users(id)` ON DELETE CASCADE
  - `room_id` uuid FK → `rooms(id)` ON DELETE CASCADE
  - `post_type` enum (`meal`, `nap`, `activity`, `milestone`, `mood`, `photo`, `announcement`)
  - `body` text NOT NULL
  - `is_entire_room` boolean NOT NULL, default `true`
  - `created_at` timestamptz, default `now()`
- **Enum `post_type`:** Created as Postgres enum type with 7 values matching the UI chips from SPEC 06.
- **RLS:** Enable on `posts`. Policies:
  - SELECT: authenticated users can read all posts (staff only for now, parents later)
  - INSERT: authenticated users with `role = 'staff'` can create posts
  - UPDATE/DELETE: no policies yet (future specs for edit/delete)
- **Indexes:** On `author_id`, `room_id`, `created_at` for common queries.
- **Migration file:** `migrations/010_create_posts.sql` (idempotent, follows existing pattern).

**Out of scope (for future specs):**

- `post_images` table — separate spec.
- `post_audience` table — separate spec.
- Server actions to create/read posts — implementation spec.
- Feed integration — implementation spec.
- Edit/delete post flows — future specs.

## Data model

```sql
-- Enum
CREATE TYPE post_type AS ENUM (
  'meal', 'nap', 'activity', 'milestone', 'mood', 'photo', 'announcement'
);

-- Table
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  post_type post_type NOT NULL,
  body text NOT NULL,
  is_entire_room boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can read all posts"
  ON posts
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Staff can create posts"
  ON posts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'staff'
      AND users.daycare_id = (
        SELECT daycare_id FROM rooms WHERE rooms.id = posts.room_id
      )
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_room_id ON posts(room_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
```

**Conventions (from existing specs):**

- PK `id` type `uuid` with default `gen_random_uuid()`.
- Timestamps use `timestamptz` (timezone-aware).
- Foreign keys use ON DELETE CASCADE for posts (if author or room is deleted, posts are deleted).
- Enums stored in English; UI labels map to them directly.
- RLS checks `auth.uid()` against `users` table to verify role and daycare membership.

## Implementation plan

1. **Create migration file.** Write `migrations/010_create_posts.sql` with:
   - `CREATE TYPE post_type` (idempotent with conditional block `DO $$ ... $$`)
   - `CREATE TABLE IF NOT EXISTS posts`
   - Enable RLS
   - SELECT policy for authenticated users (idempotent with `DO $$ ... $$` check)
   - INSERT policy for staff users (idempotent with `DO $$ ... $$` check)
   - Three indexes (idempotent with `IF NOT EXISTS`)
   - Comments explaining each section

2. **Apply migration.** Use Supabase MCP `apply_migration` to execute against project `etwevmvxvqafbnqghskm`.

3. **Verify schema.** Query Supabase to confirm:
   - Enum `post_type` exists with 7 values
   - Table `posts` exists with correct columns and constraints
   - RLS is enabled
   - SELECT and INSERT policies exist
   - Three indexes exist

4. **Test insert.** Manually insert a test post via Supabase SQL Editor using the authenticated staff user's UUID to verify RLS allows the insert.

## Acceptance criteria

- [x] `migrations/010_create_posts.sql` exists and contains valid SQL. ✅ Verified: file exists, contains valid SQL
- [x] Migration applies successfully (no errors). ✅ Verified: applied without errors via Supabase MCP
- [x] Enum `post_type` exists with values: `meal`, `nap`, `activity`, `milestone`, `mood`, `photo`, `announcement`. ✅ Verified: all 7 values present in database
- [x] Table `posts` exists with correct columns: `id` (uuid PK), `author_id` (uuid FK → users), `room_id` (uuid FK → rooms), `post_type`, `body` (text), `is_entire_room` (boolean), `created_at` (timestamptz). ✅ Verified: all 7 columns present with correct types, constraints, and defaults
- [x] RLS is enabled on `posts`. ✅ Verified: relrowsecurity = true
- [x] SELECT policy allows authenticated users to read all posts. ✅ Verified: policy "Authenticated users can read all posts" exists for SELECT command to authenticated role
- [x] INSERT policy allows staff users to create posts in their daycare's rooms. ✅ Verified: policy "Staff can create posts" exists for INSERT command to authenticated role
- [x] Indexes exist on `author_id`, `room_id`, `created_at`. ✅ Verified: idx_posts_author_id, idx_posts_room_id, idx_posts_created_at all present
- [x] Migration file is idempotent (re-running produces no errors or duplicates). ✅ Verified: re-ran migration successfully, no errors
- [x] Test insert with authenticated staff user succeeds. ✅ Verified: test post inserted and retrieved successfully, then cleaned up

## Decisions

- **Yes:** Separate migration for posts (not combined with images/audience). Consistent with one-table-per-migration pattern.
- **Yes:** `post_type` as enum (not text). Constrains values to the 7 types, prevents typos, matches UI chips.
- **Yes:** `is_entire_room` boolean default `true`. Natural default for daycare posts (most posts are for everyone).
- **Yes:** ON DELETE CASCADE for author and room. If a staff user leaves or a room is archived, their posts disappear (acceptable for now).
- **Yes:** SELECT policy for all authenticated users (not just staff). Prepares for future parent feed access.
- **Yes:** INSERT policy checks both role (`staff`) and daycare membership. Prevents cross-daycare posting.
- **Yes:** Three indexes for common queries (by author, by room, by date). Optimizes feed loading.
- **No:** UPDATE/DELETE policies. Future specs for edit/delete flows.
- **No:** Seed data. Posts start from user creation.

## Risks

| Risk | Mitigation |
| --- | --- |
| RLS policy blocks legitimate inserts | Test with authenticated staff user before closing spec |
| ON DELETE CASCADE removes too many posts | Acceptable for now; can change to SET NULL in future spec if needed |
| Enum values don't match UI chips | Verified against SPEC 06 POST_TYPES constant |
| Indexes slow down inserts | Only 3 indexes; acceptable tradeoff for read-heavy workload |

## What is **not** in this spec

- `post_images` table — next spec.
- `post_audience` table — separate spec.
- Server actions to create/read posts.
- Feed integration with real data.
- Edit/delete post flows.
- Realtime subscriptions for new posts.

Each one of those, if it lands, goes in its own spec.
