import { Suspense } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getPostsByDaycare } from "@/lib/queries/posts";
import StaffHomeContent from "./page-content";

async function StaffHomePageContent() {
  // Supabase reads Date.now() to check session expiry: keep it out of prerenders.
  await io();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: userRow } = await supabase
    .from("users")
    .select("role, daycare_id")
    .eq("id", user.id)
    .single();

  if (!userRow) {
    redirect("/login");
  }

  // Redirect parents to family portal
  if (userRow.role === "parent") {
    redirect("/family");
  }

  if (!userRow.daycare_id) {
    redirect("/login");
  }

  const posts = await getPostsByDaycare(userRow.daycare_id);

  return <StaffHomeContent initialPosts={posts} />;
}

export default function StaffHomePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <StaffHomePageContent />
    </Suspense>
  );
}
