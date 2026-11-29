# SPEC 13 — Parent registration with invitation code

> **Status:** Implemented
> **Depends on:** SPEC 12
> **Date:** 2026-11-28
> **Objective:** Replace the mock activate-account page with a real registration flow that validates an invitation code, creates a Supabase Auth user, and links the parent to the child.

## Why this spec exists

- SPEC 03 implemented `/activate-account` with fixed mock data (code "7K4P9", hardcoded email "lucy.fernandez@gmail.com").
- SPEC 12 creates real invitations with unique codes sent via email.
- This spec connects both: the parent receives the email, clicks the link with the code, and registers their account.

## Scope

**In:**

- **Replace** `app/activate-account/page.tsx` — no longer uses mock data; reads the code from `?code=XXXXXX` in the URL.
- **Server action** `lib/actions/activate-account.ts`: `activateAccount(code, email, password, fullName)` → validates the code (exists, not expired, status=pending, email matches), creates user in Supabase Auth with metadata (`daycare_id`, `role=parent`, `full_name`), inserts into `parent_children`, marks invitation as `accepted`.
- **Code validation on the server** — the code is validated before showing the form (or on submit).
- **Real form:** full name (text input), email (pre-populated from invitation, readonly), password, confirm password, authorization checkbox for photo consent.
- **Error handling:** invalid code, expired code, email mismatch, weak password, passwords don't match.
- **Post-activation:** redirect to `/login` with success message.
- **RLS policies:** the parent can only see their linked child (via `parent_children`).

**Out of scope (for future specs):**

- Multi-child support (a parent with multiple children — requires a "add more children" flow after registration).
- Password strength meter.
- Social login (Google, Apple).
- Email verification (Supabase Auth handles this if configured).

## Data model

```ts
// lib/actions/activate-account.ts
async function activateAccount(
  code: string,
  email: string,
  password: string,
  fullName: string
): Promise<{ success: boolean; error?: string }>

// Steps:
// 1. Find invitation by code where status='pending' AND expires_at > now()
// 2. Validate email matches invitation.email
// 3. Create user in Supabase Auth with metadata:
//    { daycare_id: invitation.child.daycare_id, role: 'parent', full_name }
// 4. Insert into parent_children (user_id, child_id, relationship)
// 5. Update invitation status to 'accepted'
```

Conventions:

- The invitation code is the single source of truth for linking a parent to a child.
- The parent's `daycare_id` comes from the child's room → daycare chain, not from user input.
- Password requirements follow Supabase Auth defaults (min 6 characters).

## Implementation plan

1. **Server action.** `lib/actions/activate-account.ts` — function `activateAccount` with code validation, Supabase Auth user creation, `parent_children` insertion, invitation status update. Use zod for input validation. Manual: call action with a real invitation code, verify user is created in auth.users and row exists in parent_children.

2. **Update activate-account page.** `app/activate-account/page.tsx` — read `?code=` from URL search params. Validate code on the server (server component or server action call). If valid: show the registration form with pre-populated email and child info. If invalid/expired: show error message. Manual: `/activate-account?code=VALID` shows form; `/activate-account?code=BAD` shows error.

3. **Registration form.** Full name input, email (readonly, pre-populated from invitation), password input, confirm password input, authorization checkbox ("I authorize the daycare to take and share photos of my child within the app."). Password match validation. Manual: form fields render and validate.

4. **Submit handler.** Call `activateAccount`, handle errors inline, redirect to `/login?activated=true` on success. Manual: submit form, user is created, redirect happens.

5. **Update login page.** `app/login/page.tsx` — detect `?activated=true` query param and show a success message ("Account activated! You can now sign in."). Manual: after activation, login page shows success banner.

6. **RLS policies for parents.** Update or add policies so parent-role users can only read children linked via `parent_children`. Manual: a parent user can only see their linked child's data.

## Acceptance criteria

- [x] `npm run build` and `npm run lint` pass without errors.
- [x] `/activate-account?code=XXXXXX` shows the registration form if the code is valid and not expired.
- [x] `/activate-account?code=INVALID` shows "Invalid or expired invitation code" error.
- [x] `/activate-account?code=EXPIRED` (invitation past expires_at) shows expiration error.
- [x] `/activate-account` without a code shows an error or redirect to login.
- [x] The form validates that passwords match before enabling submit.
- [x] The authorization checkbox is required to activate (button disabled until checked).
- [x] On submit, a user is created in Supabase Auth with `role=parent` in metadata.
- [x] A row is inserted into `parent_children` linking the parent to the child.
- [x] The invitation status is updated to `accepted`.
- [x] After activation, redirect to `/login?activated=true`.
- [x] Login page shows a success message when `?activated=true` is present.
- [x] `app/activate-account/page.tsx` no longer uses any mock data.
- [x] Parent-role users can only read their linked child's data (RLS).
- [x] Email field is readonly and pre-populated from the invitation.

## Decisions

- **Yes:** replace mock activate-account page entirely. No need to keep the mock version; the real flow covers the same UI.
- **Yes:** read code from URL query param (`?code=XXXXXX`). Simplest approach; the email link contains the full URL.
- **Yes:** full name collected during registration (not just email + password). Needed for the `users.full_name` column and profile display.
- **Yes:** email is readonly in the form. It comes from the invitation and must match; the parent cannot change it.
- **Yes:** authorization checkbox kept from SPEC 03. Legal requirement for photo consent in daycare contexts.
- **Yes:** redirect to `/login?activated=true` instead of auto-login. Simpler, lets the parent choose their password and sign in consciously.
- **No:** multi-child flow during registration. If a parent is invited to multiple children, they register once and additional links can be added later. Deferred.
- **No:** password strength meter. Supabase Auth minimum (6 chars) is sufficient for MVP.
- **No:** email verification step. Supabase Auth can be configured later; not blocking for MVP.

## Risks

| Risk | Mitigation |
| --- | --- |
| Invitation code exposed in URL (browser history, logs) | Codes are single-use (marked `accepted` after registration). Short expiration (7 days). No sensitive data in the code itself. |
| Parent registers with a different email than the invitation | Server action validates email match; form pre-populates and locks the email field. |
| Supabase Auth creation succeeds but parent_children insert fails | Wrap in a transaction or check both steps; return specific error if partial failure. |
| RLS policies allow parent to see other children | Policies use `parent_children` join; verified in acceptance criteria. |

## What is **not** in this spec

- Multi-child support (a parent invited to multiple children).
- Password strength meter.
- Social login (Google, Apple).
- Email verification step.
- "Add more children" flow after registration.

Each one of those, if it lands, goes in its own spec.
