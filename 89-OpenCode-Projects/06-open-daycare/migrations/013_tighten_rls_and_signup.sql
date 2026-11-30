-- Migration: 013_tighten_rls_and_signup
-- Description: Limit what each user can read, and stop sign-ups from choosing
--              their own role and daycare
-- Date: 2026-11-30
-- Depends on: 012_create_post_audience

BEGIN;

-- ---------------------------------------------------------------------------
-- Helper functions
-- SECURITY DEFINER avoids policy recursion. They live in a schema that is not
-- exposed by the API and only ever answer for the calling user.
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.current_daycare_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT daycare_id FROM public.users WHERE id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = (SELECT auth.uid()) AND role IN ('staff', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION private.has_child_in_room(target_room_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.parent_children pc
    JOIN public.children c ON c.id = pc.child_id
    WHERE pc.user_id = (SELECT auth.uid()) AND c.room_id = target_room_id
  );
$$;

CREATE OR REPLACE FUNCTION private.is_post_for_my_child(target_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.post_audience pa
    JOIN public.parent_children pc ON pc.child_id = pa.child_id
    WHERE pa.post_id = target_post_id AND pc.user_id = (SELECT auth.uid())
  );
$$;

REVOKE EXECUTE ON FUNCTION
  private.current_daycare_id(),
  private.is_staff(),
  private.has_child_in_room(uuid),
  private.is_post_for_my_child(uuid)
FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  private.current_daycare_id(),
  private.is_staff(),
  private.has_child_in_room(uuid),
  private.is_post_for_my_child(uuid)
TO authenticated;

-- ---------------------------------------------------------------------------
-- Read policies
-- Permissive policies are OR-ed together, so every existing SELECT policy on
-- these tables is removed before the new one is created.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  existing record;
BEGIN
  FOR existing IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
      AND cmd = 'SELECT'
      AND tablename IN (
        'daycares', 'users', 'posts', 'post_images', 'post_audience',
        'parent_invitations'
      )
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', existing.policyname, existing.tablename);
  END LOOP;
END $$;

CREATE POLICY "Users can read their own daycare"
  ON public.daycares FOR SELECT TO authenticated
  USING (id = (SELECT private.current_daycare_id()));

-- Everyone reads their own profile. Staff read their whole daycare; parents
-- only read the staff of their daycare.
CREATE POLICY "Users can read profiles they work with"
  ON public.users FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (
      daycare_id = (SELECT private.current_daycare_id())
      AND ((SELECT private.is_staff()) OR role IN ('staff', 'admin'))
    )
  );

CREATE POLICY "Users can read posts addressed to them"
  ON public.posts FOR SELECT TO authenticated
  USING (
    (
      (SELECT private.is_staff())
      AND EXISTS (
        SELECT 1 FROM public.rooms r
        WHERE r.id = posts.room_id
          AND r.daycare_id = (SELECT private.current_daycare_id())
      )
    )
    OR (is_entire_room AND private.has_child_in_room(room_id))
    OR private.is_post_for_my_child(id)
  );

CREATE POLICY "Users can read images of visible posts"
  ON public.post_images FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_images.post_id)
  );

-- Parents only see the audience rows of their own children.
CREATE POLICY "Users can read audience of visible posts"
  ON public.post_audience FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_audience.post_id)
    AND (
      (SELECT private.is_staff())
      OR EXISTS (
        SELECT 1 FROM public.parent_children pc
        WHERE pc.child_id = post_audience.child_id
          AND pc.user_id = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "Staff can read invitations of their daycare"
  ON public.parent_invitations FOR SELECT TO authenticated
  USING (
    (SELECT private.is_staff())
    AND EXISTS (
      SELECT 1 FROM public.children c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = parent_invitations.child_id
        AND r.daycare_id = (SELECT private.current_daycare_id())
    )
  );

DROP POLICY IF EXISTS "Users can insert invitations" ON public.parent_invitations;
DROP POLICY IF EXISTS "Staff can insert invitations" ON public.parent_invitations;
CREATE POLICY "Staff can insert invitations"
  ON public.parent_invitations FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.is_staff())
    AND EXISTS (
      SELECT 1 FROM public.children c
      JOIN public.rooms r ON r.id = c.room_id
      WHERE c.id = parent_invitations.child_id
        AND r.daycare_id = (SELECT private.current_daycare_id())
    )
  );

-- ---------------------------------------------------------------------------
-- Sign-up
-- The trigger copied role and daycare_id from client-controlled metadata, so
-- anyone could register as staff. Profiles are created by server code with the
-- service role (see lib/actions/activate-account.ts).
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Storage: only staff can list the post images bucket
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  existing record;
BEGIN
  FOR existing IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND cmd = 'SELECT' AND qual LIKE '%post-images%'
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', existing.policyname);
  END LOOP;
END $$;

CREATE POLICY "Staff can list post images"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'post-images' AND (SELECT private.is_staff()));

COMMIT;

-- Check the result: no other SELECT or ALL policy should open these up.
SELECT schemaname, tablename, policyname, cmd, roles, qual
FROM pg_policies
WHERE (schemaname = 'public' AND cmd IN ('SELECT', 'ALL'))
   OR (schemaname = 'storage' AND tablename = 'objects')
ORDER BY 1, 2, 3;
