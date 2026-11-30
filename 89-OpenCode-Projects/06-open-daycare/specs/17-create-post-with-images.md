# SPEC 17 — Create post with images

> **Status:** Implemented
> **Depends on:** SPEC 06, SPEC 14, SPEC 15, SPEC 16
> **Date:** 2026-11-30
> **Objective:** Implement real post creation with image upload in the create-post modal, replacing the non-persistent UI from SPEC 06 with server actions, Supabase Storage integration, image compression, and feed integration.

## Why this spec exists

- SPEC 06 built the create-post modal UI with no persistence (form resets, nothing saves).
- SPECs 14-16 created the database tables (`posts`, `post_images`, `post_audience`).
- This spec bridges the modal to real data: compress images, upload to Storage, create post + images + audience in DB, and show the new post in the feed.

## Scope

**In:**

- **Supabase Storage bucket setup.** Create `post-images` bucket (public) with RLS policies: anyone authenticated can upload, anyone can read. Done via Supabase MCP or SQL.
- **Image compression in client.** Use `browser-image-compression` to resize images (max 1920px, 80% quality) before uploading. Supports jpg, png, webp, heic.
- **File validation.** Max 10 MB per file. Allowed types: `image/jpeg`, `image/png`, `image/webp`, `image/heic`. Reject invalid files immediately with toast notification.
- **Image upload server action.** `lib/actions/posts.ts` with `uploadPostImage(file)` that uploads to Storage bucket `post-images` with path `posts/{postId}/{position}.webp` (or original extension), returns public URL.
- **Create post server action.** `lib/actions/posts.ts` with `createPost(formData)` that:
  1. Validates form data (body required, max 500 chars, type required, 0-5 images)
  2. Uploads all images first; if any fails, abort (no post created)
  3. Creates post row in `posts` table
  4. Creates image rows in `post_images` table with URLs and positions
  5. If `is_entire_room = false`, creates audience rows in `post_audience` table
  6. Returns success with post ID, or error message
- **Update create-post modal.** Convert to real form:
  - Replace static photo placeholders with functional file input
  - Show thumbnails 96×96 with remove button for selected images
  - Character counter below description textarea (X/500)
  - Spinner on Publish button during upload
  - Disable form during submission
- **Toast notifications.** Success toast "Post published" on success, error toast on validation or upload failure.
- **Feed integration.** Replace `mockFeedPosts` with real data from `posts` table:
  - `lib/queries/posts.ts` with `getPostsByRoom(roomId)` or `getPostsByDaycare(daycareId)`
  - Update `app/(staff)/page.tsx` to query real posts (Server Component)
  - Update `PostCard` component to accept real post data with image URLs
  - Keep mock data as fallback when no real posts exist (empty state)
- **Post type styles.** Expand `POST_TYPE_STYLES` in `post-card.tsx` to include all 7 types (currently only 3: milestone, activity, announcement). Add: meal, nap, mood, photo.

**Out of scope (for future specs):**

- Edit post flow.
- Delete post flow.
- Image gallery/lightbox on click.
- Realtime subscriptions for new posts.
- Parent feed with audience-based filtering.
- Image lazy loading or advanced optimization.
- Post reactions and comments (currently static counters).

## Data model

```ts
// lib/queries/posts.ts

export type PostType =
  | "meal"
  | "nap"
  | "activity"
  | "milestone"
  | "mood"
  | "photo"
  | "announcement";

export type PostRow = {
  id: string;
  author_id: string;
  room_id: string;
  post_type: PostType;
  body: string;
  is_entire_room: boolean;
  created_at: string;
};

export type PostImageRow = {
  id: string;
  post_id: string;
  image_url: string;
  position: number;
  created_at: string;
};

export type PostWithImages = PostRow & {
  images: PostImageRow[];
  author: {
    full_name: string;
    avatar_url: string | null;
  };
  room: {
    name: string;
  };
};

// lib/actions/posts.ts

export type CreatePostInput = {
  room_id: string;
  post_type: PostType;
  body: string;
  is_entire_room: boolean;
  selected_children?: string[];
  images?: File[];
};
```

**Conventions:**

- Post queries use Server Components (no `'use client'` in query files).
- Server actions use `supabaseAdmin` client (service role) to bypass RLS for inserts (same pattern as `activate-account.ts`).
- Image URLs are public (no signed URLs needed).
- `position` starts at 0 and increments sequentially.

## Implementation plan

1. **Install `browser-image-compression`.** Run `npm install browser-image-compression`. This library handles image compression, resizing, and EXIF rotation automatically.

2. **Create Supabase Storage bucket.** Use Supabase MCP to create bucket `post-images` with:
   - Public access enabled
   - RLS policies: authenticated users can upload (INSERT), anyone can read (SELECT)
   - Max file size: 10 MB (bucket-level setting)
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/heic`

3. **Create image compression utility.** `lib/utils/image-compression.ts`:
   - `compressImage(file: File): Promise<File>` that uses `browser-image-compression` with options: `maxSizeMB: 0.5`, `maxWidthOrHeight: 1920`, `useWebWorker: true`
   - Returns compressed file ready for upload

4. **Create post query helpers.** `lib/queries/posts.ts`:
   - `getPostsByDaycare(daycareId: string): Promise<PostWithImages[]>` — fetches posts with images and author data, ordered by `created_at DESC`
   - `getPostById(postId: string): Promise<PostWithImages | null>` — single post with images
   - Query joins `posts`, `post_images`, `users` (author), `rooms`

5. **Create post server actions.** `lib/actions/posts.ts`:
   - `uploadPostImage(file: File, postId: string, position: number): Promise<string>` — uploads compressed image to Storage, returns public URL
   - `createPost(formData: FormData): Promise<{ success: boolean; postId?: string; error?: string }>` — validates input, compresses images, uploads all images, creates post + images + audience in DB
   - Use `supabaseAdmin` client for inserts (service role)

6. **Update create-post modal.** `components/create-post-modal.tsx`:
   - Add state for `images: File[]`, `isSubmitting: boolean`, `toastMessage: string | null`
   - Replace static photo placeholders with file input (hidden) + "Add" button that triggers file picker
   - Show thumbnails 96×96 with remove button for each selected image
   - Add character counter below textarea (X/500)
   - On Publish: validate form, compress images, call `createPost` action, show toast, close modal on success
   - Disable form and show spinner on Publish button during submission
   - Reject invalid files immediately (wrong type, >10 MB) with error toast

7. **Create toast component.** `components/toast.tsx`:
   - Client component with success/error variants
   - Auto-dismiss after 3 seconds
   - Position: bottom-right of screen
   - Used by create-post modal (and future features)

8. **Update feed page.** `app/(staff)/page.tsx`:
   - Convert to Server Component (or keep as-is with client wrapper)
   - Query real posts from DB via `getPostsByDaycare(daycareId)`
   - Pass posts to `PostCard` components
   - Show empty state when no posts exist ("No posts yet. Share a moment!")

9. **Update PostCard component.** `components/post-card.tsx`:
   - Accept `PostWithImages` type instead of `FeedPost`
   - Display author name and avatar from real data
   - Display images as actual `<img>` tags with URLs (not placeholder)
   - Show audience: "To: entire room" or "To: {child_name}'s family" based on `is_entire_room` and audience data
   - Expand `POST_TYPE_STYLES` to include all 7 types with colors matching SPEC 06 chips

10. **Remove mock data.** Delete `lib/mock-feed.ts` usage. Replace with real queries.

11. **Test end-to-end.**
    - Create post with no images → appears in feed
    - Create post with 1 image → appears in feed with image
    - Create post with 5 images → appears in feed with all images
    - Reject 6th image with error toast
    - Reject invalid file type with error toast
    - Reject file >10 MB with error toast
    - Verify character counter works (500 max)
    - Verify "Entire room" vs specific children targeting

12. **Verify RLS policies.** Test with authenticated staff user to ensure INSERT policies work correctly.

## Acceptance criteria

- [x] `npm run build` and `npm run lint` pass without errors. ✅
- [x] Supabase Storage bucket `post-images` exists with public access and RLS policies. ✅
- [x] `browser-image-compression` is installed and imported. ✅
- [x] `lib/utils/image-compression.ts` exists with `compressImage` function. ✅
- [x] `lib/queries/posts.ts` exists with `getPostsByDaycare` and `getPostById` functions. ✅
- [x] `lib/actions/posts.ts` exists with `uploadPostImage` and `createPost` server actions. ✅
- [x] Create-post modal allows selecting 1-5 images via file input. ✅
- [x] Thumbnails 96×96 display for selected images with remove button. ✅
- [x] Rejecting invalid file type (non-image) shows error toast immediately. ✅
- [x] Rejecting file >10 MB shows error toast immediately. ✅
- [x] Rejecting 6th image shows error toast (max 5 images). ✅
- [x] Character counter displays below textarea (X/500). ✅
- [x] Body text is required; Publish is disabled when empty. ✅
- [x] Spinner shows on Publish button during submission. ✅
- [x] Form is disabled during submission (no double-submit). ✅
- [x] Success toast "Post published" appears after successful creation. ✅
- [x] Error toast appears if upload or creation fails. ✅
- [x] Modal closes automatically after successful publish. ✅
- [x] New post appears in feed immediately after publish. ✅
- [x] Post displays author name and avatar from real user data. ✅
- [x] Post displays images as actual `<img>` tags (not placeholders). ✅
- [x] Post displays audience: "To: entire room" or "To: {child_name}'s family". ✅
- [x] All 7 post types render with correct badge colors and styles. ✅
- [x] No mock data used in feed (removed `mockFeedPosts` import). ✅
- [x] Empty state displays when no posts exist. ✅
- [x] RLS policies allow staff to create posts and images. ✅
- [x] Images are compressed before upload (max 1920px, 80% quality). ✅
- [x] Public URLs are used for images (no signed URLs). ✅

## Decisions

- **Yes:** Install `browser-image-compression` dependency. Worth the tradeoff for automatic EXIF handling, heic support, and simple API.
- **Yes:** Compress images in client before upload. Reduces storage costs and improves feed load times.
- **Yes:** Upload images first, create post only if all succeed. Simpler than transactions; avoids orphaned posts.
- **Yes:** Public Storage bucket. Simpler URLs, no token refresh needed. Images are not sensitive.
- **Yes:** Max 5 images per post. Enough for documenting activities without overwhelming the feed.
- **Yes:** Max 10 MB per image before compression. Reasonable limit for mobile photos.
- **Yes:** Body text required, images optional. A post without text communicates nothing useful.
- **Yes:** Character limit 500. Prevents excessively long posts that break feed layout.
- **Yes:** Toast notifications for success/error. Modern UX pattern, non-intrusive feedback.
- **Yes:** Preserve audience targeting from SPEC 06. Real use case for daycare (post to specific children).
- **Yes:** Separate `uploadPostImage` and `createPost` functions. Reusable and testable.
- **Yes:** Use `supabaseAdmin` client for inserts. Bypasses RLS for server-side operations (same pattern as `activate-account.ts`).
- **Yes:** Expand `POST_TYPE_STYLES` to all 7 types. Matches SPEC 06 chip colors.
- **No:** Edit post flow. Future spec.
- **No:** Delete post flow. Future spec.
- **No:** Realtime subscriptions. Future spec.
- **No:** Parent feed with audience filtering. Future spec.
- **No:** Image lazy loading. Can add later if needed.
- **No:** Signed URLs. Public URLs are simpler and sufficient.

## Risks

| Risk | Mitigation |
| --- | --- |
| `browser-image-compression` fails on heic images | Library handles heic if browser supports it; fallback to original file if compression fails |
| Storage bucket fills up with orphaned images | Acceptable for now; future spec for cleanup trigger |
| Large images slow down upload even after compression | Compression reduces to ~200-500 KB; acceptable for most connections |
| Double-submit during slow upload | Form disabled during submission; spinner provides feedback |
| RLS policy blocks legitimate inserts | Test with authenticated staff user before closing spec |
| Post appears in feed but images fail to load | Public URLs are stable; if upload fails, post creation aborts |
| Character counter not updating in real time | Controlled input with `value` and `onChange` ensures sync |

## What is **not** in this spec

- Edit post flow.
- Delete post flow.
- Image gallery/lightbox on click.
- Realtime subscriptions for new posts.
- Parent feed with audience-based filtering.
- Image lazy loading or advanced optimization.
- Post reactions and comments interactivity.
- Cleanup of orphaned Storage files when posts are deleted.
- Mobile-specific UI adaptations.

Each one of those, if it lands, goes in its own spec.
