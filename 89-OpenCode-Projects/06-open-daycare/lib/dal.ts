import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export const verifySession = cache(async () => {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { isAuth: false, userId: null };
  }

  return { isAuth: true, userId: user.id };
});

export const getUser = cache(async () => {
  const session = await verifySession();
  if (!session.isAuth) return null;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  return user;
});

export type UserProfile = {
  id: string;
  fullName: string;
  role: string;
  daycareName: string;
  initial: string;
};

export const getUserProfile = cache(async (): Promise<UserProfile | null> => {
  const session = await verifySession();
  if (!session.isAuth) return null;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: userRow } = await supabase
    .from("users")
    .select("full_name, role, daycare_id")
    .eq("id", session.userId!)
    .single();

  if (!userRow || !userRow.daycare_id) return null;

  const { data: daycare } = await supabase
    .from("daycares")
    .select("name")
    .eq("id", userRow.daycare_id)
    .single();

  const fullName = userRow.full_name;
  const roleLabel = userRow.role === "admin" ? "Admin" : userRow.role === "staff" ? "Teacher" : "Parent";
  const initial = fullName.charAt(0).toUpperCase();

  return {
    id: session.userId!,
    fullName,
    role: roleLabel,
    daycareName: daycare?.name ?? "",
    initial,
  };
});

// Role verification utilities
export const getUserRole = cache(async (): Promise<string | null> => {
  const session = await verifySession();
  if (!session.isAuth) return null;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: userRow } = await supabase
    .from("users")
    .select("role")
    .eq("id", session.userId!)
    .single();

  return userRow?.role ?? null;
});

export const isParent = cache(async (): Promise<boolean> => {
  const role = await getUserRole();
  return role === "parent";
});

export const isStaffOrAdmin = cache(async (): Promise<boolean> => {
  const role = await getUserRole();
  return role === "staff" || role === "admin";
});

export const requireParent = cache(async () => {
  const role = await getUserRole();
  if (role !== "parent") {
    throw new Error("Unauthorized: parent role required");
  }
});

export const requireStaffOrAdmin = cache(async () => {
  const role = await getUserRole();
  if (role !== "staff" && role !== "admin") {
    throw new Error("Unauthorized: staff or admin role required");
  }
});
