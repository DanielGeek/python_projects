# Proposal

## Why

The application currently serves both staff and families through a single interface, but these user groups have fundamentally different needs and usage patterns. Staff need a comprehensive dashboard for managing children, creating posts, and viewing all content. Families need a focused, mobile-first experience to see updates about their own children. Without proper separation, the codebase becomes harder to maintain, protection logic is scattered, and user experience suffers from trying to serve two distinct audiences with one layout.

## What Changes

- Create a dedicated family portal at `/family/*` with mobile-first layout and bottom navigation
- Keep staff interface under `(staff)` route group (URLs remain unchanged)
- Implement role-based route protection: redirect users to appropriate portal based on role
- Add family-specific layouts with simplified navigation (feed, account, children)
- Modify root route `/` to redirect authenticated users based on their role (staff/admin → staff dashboard, parent → family portal)
- Ensure families can only access content related to their own children

## Capabilities

### New Capabilities

- `family-portal`: Complete family experience including layout, navigation, feed view, account management, and child-specific views. Families see only content related to their linked children.
- `role-based-routing`: Route protection and redirection logic that ensures users access only the portal appropriate to their role (staff, admin, parent). Middleware and DAL enforce role boundaries.

### Modified Capabilities

(none - this is a new feature with no existing specs to modify)

## Impact

**Routes:**
- New: `app/family/` directory with layout, pages (feed, my-account, children)
- Modified: `app/page.tsx` adds role-based redirect logic
- Modified: `proxy.ts` adds role validation for `/family/*` routes
- Modified: `lib/dal.ts` adds role-checking utilities

**Components:**
- New: `FamilyLayout` component with bottom navigation
- New: Family-specific pages (feed, account, children views)

**Security:**
- Proxy validates role on protected routes
- DAL functions verify parent-child relationships before returning data
- Parent users blocked from accessing staff routes and vice versa

**Existing staff routes remain unchanged** - URLs like `/children`, `/add-child`, `/notices` continue working as before.
