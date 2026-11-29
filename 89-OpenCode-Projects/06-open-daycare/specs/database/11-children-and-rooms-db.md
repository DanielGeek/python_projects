# SPEC 11 — Children and rooms from database

> **Status:** Implemented
> **Depends on:** SPEC 02, SPEC 04, SPEC 07, SPEC 08, SPEC 10
> **Date:** 2026-11-28
> **Objective:** Replace mock children data with real database queries against `rooms` and `children` tables, seed 3 default rooms, make `/children` display children grouped by room, convert `/add-child` to a real create form, and add an empty state when no children exist.

## Why this spec exists

- SPEC 02 built `/children` and `/children/[id]` with mock data in `lib/mock-children.ts`.
- SPEC 04 built `/add-child` as a form that only navigates — no persistence.
- The database now has `rooms` and `children` tables (from the schema reference), plus RLS and enums.
- This spec bridges the children UI to real data, replacing all mock data with Supabase queries, and adds the create flow.

## Scope

**In:**

- **Migration for `rooms` and `children` tables.** Create tables with RLS, enums (`child_status`), and seed 3 rooms ("Sunshine", "Rainbow", "Stars") for the existing daycare. No children seeded.
- **Room-based grouping on `/children`.** Children displayed grouped by their room. Each room shows as a section header with a dynamic count. Empty rooms are hidden.
- **Empty state.** When no children exist, show a friendly empty state with illustration placeholder, text, and "Add child" button.
- **Real data for `/children`.** Replace `mockChildren` import with a Supabase query in a Server Component.
- **Real data for `/children/[id]`.** Replace `mockChildProfiles` with a Supabase query fetching the child by UUID.
- **Real create in `/add-child`.** Form submits to a Server Action that inserts into `children`. After save, child appears in `/children`.
- **Room selector.** Room dropdown now reads from the `rooms` table instead of a hardcoded array.
- **Allergy tags stored as Postgres `text[]`.** Input remains free-text but is split on commas and stored as an array.
- **Child profile page.** `full_name` replaces slug-based lookup. Route stays `/children/[id]` with UUID.

**Out of scope (for future specs):**

- Edit child (pre-filled form with existing data).
- Delete/archive child.
- Photo upload for children.
- Link parent flow.
- Daily summary persistence.
- Room CRUD (create/edit/delete rooms).

## Data model

```ts
// lib/queries/children.ts

export type ChildRow = {
  id: string;           // uuid
  room_id: string;      // uuid FK → rooms
  full_name: string;
  birth_date: string;   // ISO date string
  enrolled_at: string;  // ISO date string
  medical_notes: string | null;
  allergy_tags: string[] | null;
  photo_consent: boolean;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
};

export type RoomRow = {
  id: string;           // uuid
  daycare_id: string;   // uuid
  name: string;
  created_at: string;
};

export type ChildrenByRoom = {
  room: { id: string; name: string };
  children: ChildRow[];
};
```

Conventions:

- Query only `status = 'active'` children on the listing.
- Slug-based IDs are replaced with UUIDs. The `child.id` in URLs becomes the database UUID.
- `age` is computed on the fly from `birth_date` in a utility function.

## Implementation plan

1. **Migration for rooms.** `migrations/003_create_rooms.sql`: `rooms` table, RLS policies, seed 3 rooms ("Sunshine", "Rainbow", "Stars") for the existing daycare.
2. **Migration for children.** `migrations/004_create_children.sql`: `children` table, `child_status` enum, RLS, indexes. Seed zero children.
3. **Child query helpers.** `lib/queries/children.ts`: `getChildrenByRoom(daycareId)`, `getChildById(childId)`, `getRooms(daycareId)`, `createChild(input)`, `getDaycareId(userId)`.
4. **Age utility.** `lib/utils/date.ts` with `calculateAge(birthDate)` returning "3 years", "6 months", etc.
5. **Update `/children` page.** Server Component. Query from DB, group by room, dynamic section headers. Empty state when 0 children.
6. **Empty state component.** `components/children-empty-state.tsx`: placeholder SVG, "No children yet", "Add child" button.
7. **Update `/children/[id]`.** UUID in URL, real DB query, computed age. Same visual layout from SPEC 02.
8. **Update `/add-child`.** Real form submission via Server Action. Room dropdown from DB. Allergy tags split by commas → `text[]`. Redirect to `/children`.
9. **Server Action.** `app/actions/children.ts` with `createChild(formData)`: zod validation, insert with defaults, redirect.
10. **Room selector dynamic.** Options from `rooms` table.
11. **Remove mock data.** Delete `lib/mock-children.ts` usage.
12. **Update ChildCard.** Accept `ChildRow`, compute age, show room name + allergy pills.
13. **SearchBar.** Filters server-fetched data client-side.
14. **Test flow.** Create → appears → click → profile loads.

## Acceptance criteria

- [x] `npm run build` and `npm run lint` pass without errors.
- [x] Migration 003 creates `rooms` table with RLS and seeds 3 rooms (Sunshine, Rainbow, Stars).
- [x] Migration 004 creates `children` table with RLS, `child_status` enum, `allergy_tags` as `text[]`.
- [x] `/children` loads children from database (no mock data).
- [x] Children are grouped by room with section header showing room name + dynamic count.
- [x] Empty rooms are not shown.
- [x] With 0 children, `/children` shows empty state with text + "Add child" button.
- [x] Creating a child via `/add-child` inserts row and child appears in `/children`.
- [x] Room dropdown in `/add-child` populated from `rooms` table.
- [x] Allergy tags split by commas, stored as `text[]`.
- [x] `/children/[id]` with UUID loads profile from DB with computed age.
- [x] `/children/[id]` with invalid UUID shows "Child not found" fallback.
- [x] Search filters children in real time (case-insensitive).
- [x] No `mockChildren` or `mockChildProfiles` imports in children pages.
- [x] ChildCard displays real data: name, age, room, allergy tags.
- [x] No visual regression on `/children` and `/children/[id]` layouts.

## Decisions

- **Yes:** Seed 3 rooms matching SPEC 04's hardcoded options.
- **Yes:** No children seeded — real data starts from user creation.
- **Yes:** Replace mock data entirely, no dual-path.
- **Yes:** Hide empty rooms in listing.
- **Yes:** Empty state with CTA button.
- **Yes:** UUIDs in URLs for child profiles.
- **Yes:** Allergy tags as `text[]`, split from comma input.
- **Yes:** `enrolled_at` defaults to today, `photo_consent` defaults to `true`.
- **Yes:** Only `active` children shown.
- **Yes:** Server Component for `/children`, client-side search on fetched data.
- **No:** Edit/delete, room CRUD, photo upload, link parent, daily summary persistence.

## Risks

| Risk | Mitigation |
| --- | --- |
| RLS policies too restrictive, blocking reads/writes | Test with the authenticated staff user (`daniel@google.com`). Verify `daycare_id` matches. |
| Age computation edge cases (leap years, <1 year) | Utility function handles months vs years; test with `calculateAge`. |
| Allergy tag parsing — edge cases (empty input, trailing commas) | Trim and filter empty strings when splitting. Store `NULL` if no tags. |
| `/children/[id]` URL change breaks existing bookmarks | Acceptable — mock slug IDs are gone. UUIDs are the new contract. |
| Add-child form validation | Zod schema enforces `full_name` and `birth_date` as required fields. |
| Child not appearing after create | Server Action redirects to `/children` which re-fetches. Verify `getChildrenByRoom` includes the new row. |

## What is **not** in this spec

- Edit child (pre-filled form).
- Delete/archive child.
- Photo upload for children.
- Link parent flow.
- Daily summary persistence.
- Room CRUD (create/edit/delete rooms).
- Mobile mockup (responsive adaptation without design source).

Each one of those, if it lands, goes in its own spec.
