# SPEC 15 — Post images table

> **Status:** Implemented
> **Depends on:** SPEC 14
> **Date:** 2026-11-30
> **Objective:** Create the `post_images` table to store image URLs associated with posts, with support for multiple images per post and ordering.

## Why this spec exists

- SPEC 14 creates the `posts` table but has no support for images.
- The create-post modal (SPEC 06) has a "PHOTOS" section with placeholders but no upload logic.
- This spec introduces the `post_images` table to link images to posts.
- Images are stored in Supabase Storage (separate setup), but their URLs and metadata are tracked here.

## Scope

**In:**

- **Table `post_images`:**
  - `id` uuid PK, default `gen_random_uuid()`
  - `post_id` uuid FK → `posts(id)` ON DELETE CASCADE
  - `image_url` text NOT NULL (URL from Supabase Storage)
  - `position` integer NOT NULL (ordering within the post, starting at 0)
  - `created_at` timestamptz, default `now()`
- **RLS:** Enable on `post_images`. Policies:
  - SELECT: authenticated users can read all post images
  - INSERT: authenticated users with `role = 'staff'` can create post images (must also have access to the parent post)
  - UPDATE/DELETE: no policies yet
- **Indexes:** On `post_id` for efficient lookups.
- **Cascade delete:** When a post is deleted, all its images are deleted automatically (ON DELETE CASCADE).
- **Migration file:** `migrations/011_create_post_images.sql` (idempotent).

**Out of scope (for future specs):**

- Supabase Storage bucket setup — separate task (not a migration).
- Server actions to upload images.
- Image compression/resize logic.
- Validation of image formats and sizes.
- Cleanup of orphaned images in Storage when posts are deleted (future trigger/edge function).

## Data model

```sql
-- Table
CREATE TABLE IF NOT EXISTS post_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  position integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE post_images ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can read all post images"
  ON post_images
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Staff can create post images"
  ON post_images
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts
      JOIN users ON users.id = auth.uid()
      WHERE posts.id = post_images.post_id
      AND users.role = 'staff'
      AND users.daycare_id = (
        SELECT daycare_id FROM rooms WHERE rooms.id = posts.room_id
      )
    )
  );

-- Index
CREATE INDEX IF NOT EXISTS idx_post_images_post_id ON post_images(post_id);
```

**Conventions (from existing specs):**

- PK `id` type `uuid` with default `gen_random_uuid()`.
- `position` starts at 0 for consistent ordering.
- ON DELETE CASCADE ensures images are cleaned up when posts are deleted.
- RLS checks access to parent post via join with `posts` and `users` tables.

## Implementation plan

1. **Create migration file.** Write `migrations/011_create_post_images.sql` with:
   - `CREATE TABLE IF NOT EXISTS post_images`
   - Enable RLS
   - SELECT policy for authenticated users (idempotent with `DO $$ ... $$` check)
   - INSERT policy for staff users with access to parent post (idempotent)
   - Index on `post_id` (idempotent with `IF NOT EXISTS`)
   - Comments explaining each section

2. **Apply migration.** Use Supabase MCP `apply_migration` to execute against project `etwevmvxvqafbnqghskm`.

3. **Verify schema.** Query Supabase to confirm:
   - Table `post_images` exists with correct columns and constraints
   - RLS is enabled
   - SELECT and INSERT policies exist
   - Index exists on `post_id`

4. **Test insert.** Manually insert a test post image via Supabase SQL Editor using a valid post_id to verify RLS allows the insert.

5. **Test cascade delete.** Delete a post with images and verify all associated images are deleted automatically.

## Acceptance criteria

- [x] `migrations/011_create_post_images.sql` exists and contains valid SQL. ✅
- [x] Migration applies successfully (no errors). ✅
- [x] Table `post_images` exists with correct columns: `id` (uuid PK), `post_id` (uuid FK → posts), `image_url` (text), `position` (integer), `created_at` (timestamptz). ✅
- [x] ON DELETE CASCADE is set on `post_id` foreign key. ✅
- [x] RLS is enabled on `post_images`. ✅
- [x] SELECT policy allows authenticated users to read all post images. ✅
- [x] INSERT policy allows staff users to create post images for posts in their daycare. ✅
- [x] Index exists on `post_id`. ✅
- [x] Migration file is idempotent (re-running produces no errors or duplicates). ✅
- [x] Test insert with authenticated staff user succeeds. ✅
- [x] Deleting a post deletes all its images (cascade works). ✅

## Decisions

- **Yes:** Separate migration for post_images (not combined with posts or audience). Consistent with one-table-per-migration pattern.
- **Yes:** `position` as integer starting at 0. Simple and explicit ordering.
- **Yes:** `image_url` as text (not binary). URLs point to Supabase Storage; no BLOB storage in database.
- **Yes:** ON DELETE CASCADE. Images are meaningless without their parent post.
- **Yes:** INSERT policy checks access to parent post. Prevents staff from adding images to posts they don't own.
- **Yes:** Single index on `post_id`. Primary query is "get all images for post X".
- **No:** Composite index on `(post_id, position)`. Single index is sufficient for now; can add later if needed.
- **No:** Cleanup of orphaned Storage files. Future spec for trigger/edge function.

## Risks

| Risk | Mitigation |
| --- | --- |
| ON DELETE CASCADE removes images but not Storage files | Acceptable for now; manual cleanup or future spec |
| `position` ordering not enforced | Application logic must ensure correct ordering; no DB constraint needed |
| RLS policy blocks legitimate inserts | Test with authenticated staff user before closing spec |

## What is **not** in this spec

- Supabase Storage bucket setup.
- Server actions to upload images.
- Image compression/resize logic.
- Validation of image formats and sizes.
- Cleanup of orphaned Storage files.
- Display of images in feed.

Each one of those, if it lands, goes in its own spec.
