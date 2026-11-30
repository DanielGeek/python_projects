import "server-only";

import { cookies } from "next/headers";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";

export type ChildParent = {
  userId: string;
  fullName: string;
  relationship: "mom" | "dad" | "guardian";
};

/**
 * Get the parents linked to a child, for staff of that child's daycare.
 *
 * RLS only lets users read their own parent_children rows, so the links are
 * read with the service role after checking the caller's daycare.
 */
export async function getParentsByChild(
  childId: string
): Promise<ChildParent[]> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data: staff } = await supabase
    .from("users")
    .select("role, daycare_id")
    .eq("id", user.id)
    .single();

  if (!staff || (staff.role !== "staff" && staff.role !== "admin")) return [];

  const { data: child } = await supabase
    .from("children")
    .select("rooms!inner(daycare_id)")
    .eq("id", childId)
    .eq("rooms.daycare_id", staff.daycare_id)
    .single();

  if (!child) return [];

  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data, error } = await supabaseAdmin
    .from("parent_children")
    .select("user_id, relationship, users!user_id(full_name)")
    .eq("child_id", childId)
    .order("created_at");

  if (error) {
    console.error("Error fetching linked parents:", error.message);
    return [];
  }

  return data.map((row) => {
    const parent = Array.isArray(row.users) ? row.users[0] : row.users;

    return {
      userId: row.user_id,
      fullName: parent.full_name,
      relationship: row.relationship,
    };
  });
}
