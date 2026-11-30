"use cache: private";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getParentAccountData } from "@/lib/queries/family";

export const instant = false;

async function FamilyAccountContent() {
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
    .select("role")
    .eq("id", user.id)
    .single();

  if (!userRow || userRow.role !== "parent") {
    redirect("/");
  }

  const accountData = await getParentAccountData(user.id);

  if (!accountData) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-[680px] px-5 py-8 pb-24 md:px-10">
      <div className="mb-[22px]">
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-[#D9583C]">
          SETTINGS
        </div>
        <h1 className="m-0 font-display text-[30px] font-semibold text-foreground">
          My account
        </h1>
      </div>

      {/* Profile Card */}
      <div className="mb-[18px] flex items-center gap-[18px] rounded-[18px] border border-line bg-surface p-[22px]">
        <div className="flex h-[64px] w-[64px] flex-none items-center justify-center rounded-full bg-[#C9B6E8] font-display text-[26px] font-semibold text-white">
          {accountData.full_name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <div className="font-display text-[20px] font-semibold text-foreground">
            {accountData.full_name}
          </div>
          {accountData.email && (
            <div className="text-[14px] text-muted-strong">
              {accountData.email}
            </div>
          )}
          {accountData.children.length > 0 && (
            <div className="mt-1 text-[13px] text-muted">
              {accountData.children.length === 1
                ? `Parent of ${accountData.children[0].full_name}`
                : `Parent of ${accountData.children.length} children`}
            </div>
          )}
        </div>
      </div>

      {/* Children Section */}
      {accountData.children.length > 0 && (
        <div className="mb-[18px] rounded-[18px] border border-line bg-surface p-[22px]">
          <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
            MY CHILDREN
          </div>
          <div className="flex flex-col gap-4">
            {accountData.children.map(
              (child: {
                id: string;
                full_name: string;
                room_name?: string | null;
              }) => (
                <div key={child.id} className="flex items-center gap-[13px]">
                  <div className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full bg-[#A9D9E8] font-display text-[16px] font-semibold text-[#1F7A93]">
                    {child.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-[15px] font-extrabold text-foreground">
                      {child.full_name}
                    </div>
                    <div className="text-[13px] text-muted">
                      {child.room_name || "No room assigned"}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-4">
        <a
          href="/login"
          className="block w-full rounded-[14px] border border-[#F2C4B6] bg-[#FBEAE3] py-[14px] text-center text-[15px] font-extrabold text-[#D9583C]"
        >
          Sign out
        </a>
      </div>
    </div>
  );
}

export default async function FamilyAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-lg text-muted">Loading account...</div>
        </div>
      }
    >
      <FamilyAccountContent />
    </Suspense>
  );
}
