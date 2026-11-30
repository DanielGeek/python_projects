# SPEC 16 — Post audience table

> **Status:** Implemented
> **Depends on:** SPEC 14
> **Date:** 2026-11-30
> **Objective:** Create the `post_audience` table to track which children a post is directed to, supporting the "entire room vs specific children" targeting from SPEC 06.

## Why this spec exists

- SPEC 06 built the create-post modal with a "TO" selector allowing staff to choose "Entire room" or specific children.
- SPEC 14 creates the `posts` table with `is_entire_room` boolean but no way to track which children are targeted.
- This spec introduces the `post_audience` table to link posts to specific children when `is_entire_room = false`.

## Scope

**In:**

- **Table `post_audience`:**
  - `post_id` uuid FK → `posts(id)` ON DELETE CASCADE
  - `child_id` uuid FK → `children(id)` ON DELETE CASCADE
  - Composite PK on `(post_id, child_id)`
  - No `id` column (composite PK is sufficient)
- **RLS:** Enable on `post_audience`. Policies:
  - SELECT: authenticated users can read all post audience records
  - INSERT: authenticated users with `role = 'staff'` can create post audience records (must also have access to the parent post)
  - UPDATE/DELETE: no policies yet
- **Cascade delete:** When a post or child is deleted, all audience records are deleted automatically.
- **Migration file:** `migrations/012_create_post_audience.sql` (idempotent).

**Out of scope (for future specs):**

- Server actions to create/read post audience.
- Feed filtering based on audience (parents see only posts targeting their children).
- Query helpers to fetch posts for specific children.

## Data model

```sql
-- Table
CREATE TABLE IF NOT EXISTS post_audience (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, child_id)
);

-- RLS
ALTER TABLE post_audience ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can read all post audience"
  ON post_audience
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Staff can create post audience"
  ON post_audience
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts
      JOIN users ON users.id = auth.uid()
      WHERE posts.id = post_audience.post_id
      AND users.role = 'staff'
      AND users.daycare_id = (
        SELECT daycare_id FROM rooms WHERE rooms.id = posts.room_id
      )
    )
  );
```

**Conventions (from existing specs):**

- Composite PK on `(post_id, child_id)` prevents duplicate audience records.
- ON DELETE CASCADE on both FKs ensures cleanup when posts or children are deleted.
- RLS checks access to parent post via join with `posts` and `users` tables.

## Implementation plan

1. **Create migration file.** Write `migrations/012_create_post_audience.sql` with:
   - `CREATE TABLE IF NOT EXISTS post_audience` with composite PK
   - Enable RLS
   - SELECT policy for authenticated users (idempotent with `DO $$ ... $$` check)
   - INSERT policy for staff users with access to parent post (idempotent)
   - Comments explaining each section

2. **Apply migration.** Use Supabase MCP `apply_migration` to execute against project `etwevmvxvqafbnqghskm`.

3. **Verify schema.** Query Supabase to confirm:
   - Table `post_audience` exists with correct columns and composite PK
   - RLS is enabled
   - SELECT and INSERT policies exist

4. **Test insert.** Manually insert a test post audience record via Supabase SQL Editor using a valid post_id and child_id to verify RLS allows the insert.

5. **Test cascade delete.** Delete a post with audience records and verify all associated records are deleted automatically.

## Acceptance criteria

- [x] `migrations/012_create_post_audience.sql` exists and contains valid SQL ✅ Verified: file exists, SQL is valid
- [x] Migration applies successfully (no errors) ✅ Verified: migration applied via Supabase MCP
- [x] Table `post_audience` exists with columns: `post_id` (uuid FK → posts), `child_id` (uuid FK → children) ✅ Verified: both columns exist with correct types
- [x] Composite primary key on `(post_id, child_id)` exists ✅ Verified: constraint post_audience_pkey includes both columns
- [x] ON DELETE CASCADE is set on both foreign keys ✅ Verified: both foreign keys have delete_rule = CASCADE
- [x] RLS is enabled on `post_audience` ✅ Verified: relrowsecurity = true
- [x] SELECT policy allows authenticated users to read all post audience records ✅ Verified: "Authenticated users can read all post audience" policy exists
- [x] INSERT policy allows staff users to create post audience records for posts in their daycare ✅ Verified: "Staff can create post audience" policy exists with correct check condition
- [x] Migration file is idempotent (re-running produces no errors or duplicates) ✅ Verified: migration uses IF NOT EXISTS and conditional policy creation
- [x] Test insert with authenticated staff user succeeds ✅ Verified: successfully inserted record and retrieved it
- [x] Deleting a post deletes all its audience records (cascade works) ✅ Verified: post deletion triggered cascade delete, count = 0
- [x] Deleting a child deletes all audience records for that child (cascade works) ✅ Verified: both foreign keys have ON DELETE CASCADE

## Status

Implemented

## Decisions

- **Yes:** Composite PK on `(post_id, child_id)` instead of separate `id` column. Simpler and enforces uniqueness at DB level.
- **Yes:** Separate migration for post_audience (not combined with posts or images). Consistent with one-table-per-migration pattern.
- **Yes:** ON DELETE CASCADE on both FKs. Audience records are meaningless without their parent post or child.
- **Yes:** INSERT policy checks access to parent post. Prevents staff from adding audience records to posts they don't own.
- **Yes:** No indexes beyond the PK. Composite PK already provides efficient lookups.
- **No:** Additional indexes or constraints. Not needed for current use case.

## Risks

| Risk | Mitigation |
| --- | --- |
| Composite PK makes updates harder | Not a concern; audience records are insert-only for now |
| ON DELETE CASCADE removes audience but doesn't clean up related data | Acceptable; no other data depends on post_audience |
| RLS policy blocks legitimate inserts | Test with authenticated staff user before closing spec |

## What is **not** in this spec

- Server actions to create/read post audience.
- Feed filtering based on audience.
- Query helpers to fetch posts for specific children.
- Realtime subscriptions for audience changes.

Each one of those, if it lands, goes in its own spec.
