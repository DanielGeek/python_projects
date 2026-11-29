# SPEC 12 — Invitation system (database + email + modal integration)

> **Status:** Implemented
> **Depends on:** SPEC 05
> **Date:** 2026-11-28
> **Objective:** Persist parent invitations in the database, send invitation emails via Resend, and connect the link-parent modal to the real invitation flow.

## Why this spec exists

- SPEC 05 implemented the link-parent modal with mock data (fixed code "7K4P9", no persistence).
- This spec replaces the mock behavior with real invitation creation: a server action generates a unique code, persists it in the database, and sends an email to the parent.
- Introduces the first email-sending capability in the app (via Resend) and the first server action.
- Creates the data model to link parents to children (many-to-many with relationship).

## Scope

**In:**

- **Migration `005_create_parent_invitations.sql`:** table `parent_invitations` with columns: `id` (uuid), `child_id` (uuid, FK to children), `inviter_id` (uuid, FK to users — the staff member who sent it), `email` (text), `code` (text, unique), `relationship` (enum: mom/dad/guardian), `status` (enum: pending/accepted/expired), `expires_at` (timestamptz), `created_at`, `updated_at`. RLS enabled.
- **Migration `006_create_parent_children.sql`:** table `parent_children` with columns: `id` (uuid), `user_id` (uuid, FK to users), `child_id` (uuid, FK to children), `relationship` (enum: mom/dad/guardian), `created_at`. Composite unique constraint on `(user_id, child_id)`. RLS enabled.
- **Enums:** `invitation_status` (pending/accepted/expired) and `parent_relationship` (mom/dad/guardian).
- **Email service** `lib/email/resend.ts`: initializes Resend client with `RESEND_API_KEY` from env.
- **Email template** `lib/email/templates/invitation.tsx`: React Email component with the invitation email (daycare name, child name, invitation code, activation link).
- **Server action** `lib/actions/create-invitation.ts`: `createInvitation(childId, email, relationship)` → validates input, generates a 6-char alphanumeric code, inserts into DB, sends email via Resend, returns `{ success, code, error }`.
- **Modal integration** `components/link-parent-modal.tsx`: replaces the fixed mock code with a call to the server action on "Send invitation". Shows loading and error states.
- **Dependencies:** add `resend` and `@react-email/components` to `package.json`.
- **Environment:** document `RESEND_API_KEY` in `.env.template`.

**Out of scope (for future specs):**

- Parent registration / account activation with the invitation code (SPEC 13).
- Invitation expiration cron job (auto-expire after 7 days).
- Resend or cancel invitation from the UI.
- Adding the parent to the profile's parent list after sending (requires SPEC 13 to create the user first).
- Email open/click tracking.

## Data model

```sql
-- Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invitation_status') THEN
    CREATE TYPE invitation_status AS ENUM ('pending', 'accepted', 'expired');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'parent_relationship') THEN
    CREATE TYPE parent_relationship AS ENUM ('mom', 'dad', 'guardian');
  END IF;
END $$;

-- parent_invitations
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

-- parent_children
CREATE TABLE IF NOT EXISTS parent_children (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  child_id     uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  relationship parent_relationship NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, child_id)
);
```

```ts
// lib/actions/create-invitation.ts
// Server action signature:
async function createInvitation(
  childId: string,
  email: string,
  relationship: "mom" | "dad" | "guardian"
): Promise<{ success: boolean; code?: string; error?: string }>

// Generates a 6-char alphanumeric code (uppercase, excludes ambiguous chars: 0, O, 1, I)
// Code example: "7K4P9A"
// Email sent via Resend with the template from lib/email/templates/invitation.tsx
```

Conventions:

- Codes are 6 characters, uppercase alphanumeric, excluding ambiguous characters (0, O, 1, I).
- Invitations expire in 7 days from creation (`expires_at = now() + interval '7 days'`).
- One pending invitation per `(child_id, email)` at a time — reject if one exists.
- Server actions use `zod` for input validation (consistent with project patterns).

## Implementation plan

1. **Install dependencies.** Add `resend` and `@react-email/components` to `package.json`. Run `npm install`. Manual: `npm ls resend @react-email/components` shows installed.

2. **Create enum migration.** `migrations/005_create_enums.sql` — create enums `invitation_status` and `parent_relationship` idempotently. Manual: enums exist in Supabase.

3. **Create parent_invitations migration.** `migrations/006_create_parent_invitations.sql` — table with RLS, indexes on `child_id`, `email`, `code`, `status`. Policies: authenticated users can read invitations for children in their daycare; authenticated users can insert invitations. Manual: table exists with RLS.

4. **Create parent_children migration.** `migrations/007_create_parent_children.sql` — table with RLS, composite unique constraint. Policies: authenticated users can read their own parent_children rows. Manual: table exists with RLS.

5. **Email service.** `lib/email/resend.ts`: export a singleton `resend` client initialized with `process.env.RESEND_API_KEY`. Manual: module imports without error when env var is set.

6. **Email template.** `lib/email/templates/invitation.tsx`: React Email component. Content: greeting with parent name (or "there"), child name, daycare name, invitation code displayed prominently, expiration notice, activation link (`/activate-account?code=XXXXXX`). Branding: OpenDayCare logo/colors. Manual: template renders without error.

7. **Server action.** `lib/actions/create-invitation.ts`: `createInvitation` function. Steps: validate input with zod, get current user from Supabase auth, check for existing pending invitation, generate code, insert into DB, send email via Resend, return result. Handle errors (email failure, duplicate invitation). Manual: call action with test data, verify row in DB.

8. **Modal integration.** Update `components/link-parent-modal.tsx`: import `createInvitation`, add `isSending` and `error` state. On "Send invitation": call server action with child ID (passed as prop), email, and relationship. On success: briefly show success message or close modal. On error: show error inline. Remove the fixed mock code display (replace with a note: "We'll email them the code"). Manual: fill form, click send, verify email is received (or Resend logs show delivery).

9. **Update child profile.** `app/(staff)/children/[id]/page-content.tsx`: pass `childId` to the modal component. Manual: modal receives child ID.

10. **Update .env.template.** Add `RESEND_API_KEY=your_resend_api_key_here`. Manual: file documents the variable.

## Acceptance criteria

- [x] `npm run build` and `npm run lint` pass without errors.
- [x] Migration for enums applies cleanly (enums exist).
- [x] Migration `006_create_parent_invitations` applies cleanly (table exists, RLS enabled).
- [x] Migration `007_create_parent_children` applies cleanly (table exists, RLS enabled, unique constraint works).
- [x] `lib/email/resend.ts` exports a Resend client initialized with `RESEND_API_KEY`.
- [x] Email template `lib/email/templates/invitation.tsx` renders with child name, daycare name, code, and activation link.
- [x] Server action `createInvitation` validates input, generates a unique 6-char code, inserts a row into `parent_invitations`, and sends an email.
- [x] Duplicate pending invitation for the same `(child_id, email)` is rejected with an error.
- [x] Modal calls `createInvitation` on "Send invitation" instead of just closing.
- [x] Modal shows a loading state while the server action is running.
- [x] Modal shows an error message if the server action fails.
- [x] Modal closes or shows success after a successful invitation.
- [x] The fixed mock code "7K4P9" is removed from the modal (replaced with real flow).
- [x] `RESEND_API_KEY` is documented in `.env.template`.
- [x] `resend` and `@react-email/components` are in `package.json` dependencies.
- [x] No new files touch authentication cookies or session management.

## Decisions

- **Yes:** two separate tables (`parent_invitations` and `parent_children`). Invitations are ephemeral (expire, can be re-sent); parent_children is the persistent link. Clean separation.
- **Yes:** 6-character alphanumeric code. Good balance between brevity (easy to read from email) and collision resistance (~2.1 billion combinations with 32-char alphabet).
- **Yes:** exclude ambiguous characters (0, O, 1, I) from code generation. Reduces user confusion when reading codes from email.
- **Yes:** React Email for templates. Official Resend recommendation, component-based, easy to maintain.
- **Yes:** server action instead of API route. Simpler, type-safe, follows Next.js 15+ conventions for form actions.
- **Yes:** one pending invitation per `(child_id, email)`. Prevents duplicate emails and confusion. Re-sending replaces the old one or is rejected (reject for now, simpler).
- **Yes:** invitation expires in 7 days. Matches the mockup text "Expires in 7 days".
- **No:** auto-expiration cron job. Not critical for MVP; manual expiration check is enough. Deferred to future spec if needed.
- **No:** adding parent to profile list after sending. The parent user doesn't exist yet (they need to register first). Deferred to SPEC 13.
- **No:** invitation cancellation / resend from UI. Deferred to future spec.

## Risks

| Risk | Mitigation |
| --- | --- |
| Resend API key not configured in production | `.env.template` documents the variable; build fails gracefully if missing (checked at runtime). |
| Email delivery failures (Resend downtime, spam filters) | Server action returns error; modal shows inline error. Retry is manual (re-open modal, re-send). |
| Code collision (extremely unlikely with 6 chars) | `code` column has UNIQUE constraint; generate-and-retry on conflict (max 3 attempts). |
| RLS policies too permissive during development | Policies restrict to authenticated users in the same daycare; tighten when multi-tenancy is enforced. |

## What is **not** in this spec

- Parent registration / account activation with the invitation code (SPEC 13).
- Invitation expiration cron job.
- Resend or cancel invitation from the UI.
- Adding the parent to the profile's parent list after sending.
- Email open/click tracking.

Each one of those, if it lands, goes in its own spec.
