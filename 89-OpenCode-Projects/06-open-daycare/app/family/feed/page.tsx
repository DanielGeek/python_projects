import { Suspense } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getPostsForParent, getParentChildIds } from "@/lib/queries/family";
import { FamilyPostCard } from "@/components/family-post-card";

async function FamilyFeedContent() {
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

  // Verify user is a parent
  const { data: userRow } = await supabase
    .from("users")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (!userRow || userRow.role !== "parent") {
    redirect("/");
  }

  // Get posts for this parent's children
  const [posts, childIds] = await Promise.all([
    getPostsForParent(user.id),
    getParentChildIds(user.id),
  ]);
  const noChildren = childIds.length === 0;

  return (
    <div className="mx-auto max-w-[720px] px-5 py-8 pb-24 md:px-10">
      <div className="mb-5">
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-[#D9583C]">
          YOUR FAMILY
        </div>
        <h1 className="m-0 font-display text-[30px] font-semibold text-foreground">
          Hi, {userRow.full_name.split(" ")[0]}
        </h1>
        <p className="m-0 mt-[5px] text-[14.5px] text-muted-strong">
          Here&apos;s how today is going
        </p>
      </div>

      <div className="mb-[22px]">
        <div className="flex items-center gap-[14px]">
          <span className="text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
            TODAY
          </span>
          <span className="h-px flex-1 bg-[#E7DAC8]" />
        </div>
      </div>

      {posts.length === 0 ? (
        noChildren ? (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-line bg-surface p-12 text-center">
            <div className="mb-4 text-[48px]">👨‍👩‍👧‍👦</div>
            <h2 className="m-0 mb-2 text-[18px] font-bold text-foreground">
              No children linked
            </h2>
            <p className="m-0 text-[15px] text-muted">
              Your children will appear here once they&apos;re linked to your account.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-line bg-surface p-12 text-center">
            <div className="mb-4 text-[48px]">📭</div>
            <h2 className="m-0 mb-2 text-[18px] font-bold text-foreground">
              No posts yet
            </h2>
            <p className="m-0 text-[15px] text-muted">
              When your children&apos;s teachers post updates, they&apos;ll appear here.
            </p>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-4">
          {posts.map((post) => (
            <FamilyPostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}

export default async function FamilyFeedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-lg text-muted">Loading feed...</div>
        </div>
      }
    >
      <FamilyFeedContent />
    </Suspense>
  );
}

export const instant = false;
