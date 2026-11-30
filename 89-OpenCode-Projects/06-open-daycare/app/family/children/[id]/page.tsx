"use cache: private";

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import { getChildForParent } from "@/lib/queries/family";

export const instant = false;

interface ChildDetailPageProps {
  params: Promise<{ id: string }>;
}

async function ChildDetailContent({ childId }: { childId: string }) {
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

  // Get child data (this also verifies the child is linked to this parent)
  const child = await getChildForParent(user.id, childId);

  if (!child) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[680px] px-5 py-8 pb-24 md:px-10">
      <div className="mb-6">
        <Link
          href="/family/children"
          className="mb-4 inline-flex items-center gap-2 text-[14px] font-bold text-[#D9583C] hover:underline"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to children
        </Link>

        <div className="flex items-center gap-[18px] rounded-[18px] border border-line bg-surface p-6">
          <div className="flex h-[64px] w-[64px] flex-none items-center justify-center rounded-full bg-[#A9D9E8] font-display text-[26px] font-semibold text-[#1F7A93]">
            {child.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="m-0 font-display text-[24px] font-semibold text-foreground">
              {child.full_name}
            </h1>
            <div className="mt-1 text-[14px] text-muted">
              {child.room_name && <span>{child.room_name}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Basic Info */}
        <div className="rounded-[18px] border border-line bg-surface p-[22px]">
          <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
            BASIC INFORMATION
          </div>
          <div className="space-y-3">
            <div className="flex justify-between border-b border-[#F0E6D8] pb-3">
              <span className="text-[15px] text-foreground/80">Full Name</span>
              <span className="text-[15px] font-bold text-foreground">
                {child.full_name}
              </span>
            </div>
            {child.birth_date && (
              <div className="flex justify-between border-b border-[#F0E6D8] pb-3">
                <span className="text-[15px] text-foreground/80">
                  Date of Birth
                </span>
                <span className="text-[15px] font-bold text-foreground">
                  {new Date(child.birth_date).toLocaleDateString()}
                </span>
              </div>
            )}
            {child.enrolled_at && (
              <div className="flex justify-between">
                <span className="text-[15px] text-foreground/80">
                  Enrolled Since
                </span>
                <span className="text-[15px] font-bold text-foreground">
                  {new Date(child.enrolled_at).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Medical Notes */}
        {child.medical_notes && (
          <div className="rounded-[18px] border border-line bg-surface p-[22px]">
            <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
              MEDICAL NOTES
            </div>
            <p className="m-0 text-[15px] leading-[1.6] text-foreground/80">
              {child.medical_notes}
            </p>
          </div>
        )}

        {/* Allergies */}
        {child.allergy_tags && child.allergy_tags.length > 0 && (
          <div className="rounded-[18px] border border-line bg-surface p-[22px]">
            <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
              ALLERGIES
            </div>
            <div className="flex flex-wrap gap-2">
              {child.allergy_tags.map((tag: string) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#F9D2DE] px-3 py-1 text-[13px] font-bold text-[#C56486]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default async function ChildDetailPage({ params }: ChildDetailPageProps) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-lg text-muted">Loading child details...</div>
        </div>
      }
    >
      <ChildDetailContent childId={id} />
    </Suspense>
  );
}
