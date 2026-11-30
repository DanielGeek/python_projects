"use cache: private";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getChildrenForParent } from "@/lib/queries/family";
import Link from "next/link";

export const instant = false;

async function FamilyChildrenContent() {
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

  const children = await getChildrenForParent(user.id);

  return (
    <div className="mx-auto max-w-[680px] px-5 py-8 pb-24 md:px-10">
      <div className="mb-6">
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-[#D9583C]">
          MY CHILDREN
        </div>
        <h1 className="m-0 font-display text-[30px] font-semibold text-foreground">
          Your children
        </h1>
      </div>

      {children.length === 0 ? (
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
        <div className="flex flex-col gap-4">
          {children.map((child) => (
            <Link
              key={child.id}
              href={`/family/children/${child.id}`}
              className="flex items-center gap-[13px] rounded-[18px] border border-line bg-surface p-5 transition-colors hover:bg-[#F6ECDF]"
            >
              <div className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full bg-[#A9D9E8] font-display text-[16px] font-semibold text-[#1F7A93]">
                {child.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="text-[15px] font-extrabold text-foreground">
                  {child.full_name}
                </div>
                <div className="text-[13px] text-muted">
                  {child.room_name ? child.room_name : "No room assigned"}
                </div>
              </div>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#CBB89F"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function FamilyChildrenPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-lg text-muted">Loading children...</div>
        </div>
      }
    >
      <FamilyChildrenContent />
    </Suspense>
  );
}
