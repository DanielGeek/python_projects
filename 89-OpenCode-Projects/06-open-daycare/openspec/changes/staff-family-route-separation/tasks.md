# Tasks

## 1. Family Portal Structure

- [ ] 1.1 Create `app/family/` directory structure with layout and placeholder pages, then verify all routes are accessible at `/family`, `/family/feed`, `/family/my-account`, `/family/children`
- [ ] 1.2 Create `FamilyLayout` component with bottom navigation including links to feed, children, and account sections, then verify navigation renders on all family pages
- [ ] 1.3 Implement family root page (`app/family/page.tsx`) that redirects to `/family/feed`, then verify navigation to `/family` redirects correctly

## 2. Role-Based Routing

- [ ] 2.1 Update `proxy.ts` to validate user role on `/family/*` routes (require "parent" role), then verify parents can access family routes and non-parents are redirected to `/`
- [ ] 2.2 Update `proxy.ts` to protect staff routes from parent users, then verify parents attempting to access staff routes are redirected to `/family`
- [ ] 2.3 Modify `app/page.tsx` to implement role-based redirect logic (staff/admin stay at `/`, parent redirects to `/family`, unauthenticated redirects to `/login`), then verify each role type is redirected correctly from root
- [ ] 2.4 Add role verification utilities to `lib/dal.ts` for checking user roles in server components, then verify functions correctly identify admin, staff, and parent roles

## 3. Family Portal Pages

- [ ] 3.1 Create DAL query functions for family feed that filter posts by parent's linked children using `parent_children` table, then verify queries return only posts from linked children
- [ ] 3.2 Implement family feed page (`app/family/feed/page.tsx`) displaying posts from linked children, then verify page shows correct content for parents with linked children and empty state for parents without linked children
- [ ] 3.3 Create DAL query functions for family children list filtered by parent-child relationship, then verify queries return only the parent's linked children
- [ ] 3.4 Implement family children list page (`app/family/children/page.tsx`) showing linked children, then verify page displays only the authenticated parent's children
- [ ] 3.5 Implement family child detail page (`app/family/children/[id]/page.tsx`) showing details for a specific linked child, then verify page displays child details for linked children and returns 404 for unlinked children
- [ ] 3.6 Create DAL query functions for family account data, then verify queries return parent profile and linked children information
- [ ] 3.7 Implement family account page (`app/family/my-account/page.tsx`) displaying parent profile and linked children, then verify page shows correct account information

## 4. Server Component Protection

- [ ] 4.1 Add role verification to all family portal server components to check user has "parent" role before rendering, then verify parent users can render pages and non-parents receive access denied
- [ ] 4.2 Add role verification to staff layout and pages to check user has "admin" or "staff" role before rendering, then verify staff users can render pages and parents receive redirect to `/family`
- [ ] 4.3 Verify all DAL functions used by family pages filter data by parent-child relationship, then verify no data leakage occurs when parents attempt to access unlinked children's data

## 5. Integration Testing

- [ ] 5.1 Test complete flow: parent user logs in, accesses root `/`, gets redirected to `/family`, navigates through all family pages, and verifies they cannot access staff routes
- [ ] 5.2 Test complete flow: staff user logs in, accesses root `/`, remains at staff dashboard, navigates through staff pages, and verifies they cannot access family routes
- [ ] 5.3 Test data isolation: parent with multiple linked children sees only their children's content in feed and children pages, then verify no other children's data appears
- [ ] 5.4 Test edge case: parent with no linked children accesses family portal and sees appropriate empty states instead of errors
- [ ] 5.5 Test unauthenticated access: unauthenticated users attempting to access `/`, `/family/*`, or staff routes are redirected to `/login`

## Workflow follow-up

- Archive the change after all integration tests pass and code review is complete
- Verify archived specs are merged into main specs directory
- Update documentation to reflect new family portal structure
