# Design

## Context

The application currently uses a single `(staff)` route group for all authenticated users, with role-based data filtering handled within components. The data model already distinguishes between roles (`admin`, `staff`, `parent`) in the `users` table and tracks parent-child relationships via `parent_children`.

Current routing structure:
- `(staff)/` route group contains all authenticated pages
- Root `/` serves the staff dashboard
- Proxy handles authentication but not role-based routing

## Goals / Non-Goals

**Goals:**
- Separate staff and family experiences with independent layouts
- Implement role-based routing at proxy and server component levels
- Maintain existing staff URLs without breaking changes
- Provide mobile-first experience for families
- Ensure data isolation: parents see only their linked children's content

**Non-Goals:**
- Redesigning staff interface or changing existing staff URLs
- Implementing family content creation (families only consume)
- Building real-time notifications or push notifications
- Handling multi-language support in this change

## Decisions

### 1. Asymmetric Route Structure

**Decision:** Use Next.js route groups and path segments asymmetrically:
- Staff: `(staff)` route group (URLs without prefix)
- Family: `family/` path segment (URLs with `/family` prefix)

**Rationale:**
- Staff are primary users with high-frequency access; short URLs improve UX
- Existing staff routes remain unchanged, avoiding breaking changes
- Family portal is a contained experience; explicit prefix clarifies separation
- Route groups allow shared layouts without affecting URL structure

**Alternatives considered:**
- **Both as route groups** `(staff)/` and `(family)/`: Would require explicit URLs like `/staff-dashboard`, adding friction for primary users
- **Both as path segments** `staff/` and `family/`: Breaks all existing staff bookmarks and links
- **Single layout with conditional rendering**: Harder to maintain, mixes concerns

### 2. Proxy-Based Role Protection

**Decision:** Implement role validation in `proxy.ts` for route protection.

**Rationale:**
- Proxy runs before page rendering in Next.js 16, preventing unauthorized access at the edge
- Centralized protection logic reduces duplication across pages
- Next.js proxy supports cookie-based auth checks efficiently

**Alternatives considered:**
- **Layout-level protection**: Runs after page load, creates flash of unauthorized content
- **Per-page protection**: Duplicates logic, easy to miss on new routes
- **API-level protection only**: Still need UI-level redirects for UX

### 3. Root Route Redirect Logic

**Decision:** Modify `app/page.tsx` to check user role and redirect accordingly:
- `admin`/`staff` → remain at `/`
- `parent` → redirect to `/family`
- Unauthenticated → redirect to `/login`

**Rationale:**
- Single entry point simplifies user experience
- Server-side redirect prevents flash of wrong content
- Aligns with Next.js App Router patterns

**Alternatives considered:**
- **Separate landing pages per role**: More complex routing, harder to maintain
- **Client-side redirect**: Causes layout shift, worse UX

### 4. Family Layout with Bottom Navigation

**Decision:** Create a dedicated `FamilyLayout` component with bottom navigation for mobile-first experience.

**Rationale:**
- Families primarily use mobile devices; bottom nav is thumb-friendly
- Separate from staff layout prevents accidental reuse of desktop-oriented components
- Bottom nav scales well as family features grow

**Alternatives considered:**
- **Reuse staff sidebar**: Desktop-oriented, poor mobile UX
- **Top navigation only**: Less accessible on mobile, takes vertical space
- **No navigation**: Limits scalability as family features expand

### 5. Data Access Pattern for Family Portal

**Decision:** Family queries use `parent_children` relationship to filter data:
- DAL functions accept `parentId` parameter
- Queries join through `parent_children` to get linked child IDs
- All family data queries filter by these child IDs

**Rationale:**
- Enforces data isolation at the database layer
- Prevents accidental data leakage
- Consistent pattern across all family queries

**Alternatives considered:**
- **Filter in component**: Error-prone, easy to forget on new queries
- **Separate database views**: Adds complexity, harder to maintain
- **Row-level security only**: Still need application-level filtering for complex queries

### 6. Route Protection Layering

**Decision:** Implement protection at three levels:
1. **Proxy**: Redirect unauthorized users before page load
2. **Server Components**: Verify role before querying data
3. **DAL functions**: Validate permissions in data access layer

**Rationale:**
- Defense in depth: multiple layers catch misconfigurations
- Proxy handles redirects efficiently
- Server components prevent unauthorized data access
- DAL provides consistent enforcement across all data operations

**Alternatives considered:**
- **Proxy only**: Doesn't protect against direct database calls or API misuse
- **Server components only**: Causes flash of unauthorized content
- **DAL only**: Doesn't handle UI-level redirects

## Risks / Trade-offs

### Risk: Proxy Performance Impact
**Risk:** Role validation in proxy adds latency to every protected route.
**Mitigation:** Proxy only reads cookies and checks role; no database queries. Role is cached in session cookie, so validation is O(1) lookup.

### Risk: Breaking Existing Staff Workflows
**Risk:** Staff users may have bookmarked specific URLs that could break.
**Mitigation:** Staff routes remain unchanged under `(staff)` route group. Only root `/` behavior changes, and staff users are redirected to the same page they already see.

### Risk: Parent Users Accessing Staff Routes
**Risk:** Parents might manually navigate to staff URLs (e.g., `/children`) and see staff content.
**Mitigation:** Proxy intercepts all staff routes and redirects parents to `/family`. Server components also verify role before rendering.

### Risk: Data Leakage Through Shared Queries
**Risk:** Existing queries might not properly filter by parent-child relationship.
**Mitigation:** All family queries use DAL functions that enforce `parent_children` filtering. Code review checklist includes verifying data isolation on every family query.

### Risk: Layout Inconsistency
**Risk:** New family pages might accidentally use staff components.
**Mitigation:** Separate layout files enforce component boundaries. Family pages import from `components/family/` directory; staff pages import from `components/staff/` or shared components.

### Trade-off: Duplicate Some Logic
**Trade-off:** Role checks appear in multiple places (proxy, server components, DAL).
**Rationale:** Duplication is intentional for defense in depth. Each layer serves a different purpose: proxy for redirects, server components for rendering guards, DAL for data access control.

### Trade-off: Additional File Structure
**Trade-off:** New directory structure adds complexity to codebase navigation.
**Rationale:** Clear separation reduces cognitive load when working on family vs. staff features. Explicit boundaries prevent accidental cross-contamination.

## Migration Plan

### Phase 1: Foundation (No User Impact)
1. Create `app/family/` directory structure
2. Implement `FamilyLayout` component
3. Create placeholder pages for family routes

### Phase 2: Route Protection
1. Update proxy to validate roles on `/family/*` routes
2. Add role verification to `app/page.tsx`
3. Update DAL with family-specific query functions

### Phase 3: Family Pages
1. Implement family feed page
2. Implement family account page
3. Implement family children pages

### Phase 4: Testing & Rollout
1. Test role-based redirects with different user types
2. Verify data isolation (parents see only their children)
3. Deploy to staging environment
4. Validate with staff and family test users
5. Deploy to production

### Rollback Strategy
- If issues arise, remove family routes and revert proxy changes
- Staff routes remain unaffected throughout migration
- No database schema changes required, so rollback is straightforward

## Open Questions

(none - all architectural decisions resolved)
