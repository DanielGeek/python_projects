import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getPostsByDaycare } from "@/lib/queries/posts";
import StaffHomeContent from "./page-content";

async function StaffHomePageContent() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: userData } = await supabase
    .from("users")
    .select("daycare_id")
    .eq("id", user.id)
    .single();

  if (!userData) {
    redirect("/login");
  }

  const posts = await getPostsByDaycare(userData.daycare_id);

  return <StaffHomeContent initialPosts={posts} />;
}

export default function StaffHomePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <StaffHomePageContent />
    </Suspense>
  );
}
