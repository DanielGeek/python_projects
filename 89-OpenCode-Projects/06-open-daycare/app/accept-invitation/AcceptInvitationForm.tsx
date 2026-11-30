"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { acceptInvitation } from "@/lib/actions/accept-invitation";
import type { InvitationWithChild } from "@/lib/queries/invitations";

type Props = {
  invitation: InvitationWithChild;
  code: string;
};

export default function AcceptInvitationForm({ invitation, code }: Props) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const childName = invitation.children.full_name;
  const initial = childName.charAt(0).toUpperCase();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setIsSubmitting(true);
    setError("");

    try {
      const result = await acceptInvitation(code);
      console.log("Accept invitation result:", result);

      if (result.success) {
        router.push("/family/feed?invitation=accepted");
      } else {
        setError(result.error || "Something went wrong");
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error("Error accepting invitation:", err);
      setError("An unexpected error occurred");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBF4EC] p-5 md:p-10">
      <div className="w-full max-w-[440px]">
        {/* Logo */}
        <div className="w-[58px] h-[58px] rounded-[18px] bg-gradient-to-br from-[#F8C3A8] to-[#F2937A] flex items-center justify-center mb-[22px] shadow-[0_12px_26px_-10px_rgba(238,129,100,0.65)]">
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </div>

        {/* Title */}
        <h1 className="font-[var(--font-fredoka)] font-semibold text-[32px] leading-[1.15] mb-2 text-[#3F362E]">
          Accept Invitation
        </h1>

        {/* Subtitle */}
        <p className="mb-[26px] text-[#94887B] text-[15.5px] leading-[1.55]">
          You&apos;ve been invited to follow your child&apos;s day. Click below to
          link your account.
        </p>

        {/* Invitation card */}
        <div className="flex items-center gap-3.5 bg-white border-[1.5px] border-[#EADFD0] rounded-2xl py-3.5 px-4 mb-[22px]">
          <div className="w-11 h-11 rounded-full flex items-center justify-center font-[var(--font-fredoka)] font-semibold text-[19px] bg-[#A9D9E8] text-[#1F7A93]">
            {initial}
          </div>
          <div>
            <div className="text-[13px] text-[#94887B]">
              You&apos;ve been invited to follow
            </div>
            <div className="font-[var(--font-fredoka)] font-semibold text-[17px] text-[#3F362E]">
              {childName}
            </div>
          </div>
        </div>

        {/* Email info */}
        <div className="bg-[#E7F3FF] border border-[#B8D8F5] rounded-[14px] py-3 px-4 mb-[22px] text-[#0066CC] text-sm">
          Signed in as <strong>{invitation.email}</strong>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-[#FEE2E2] border border-[#FECACA] rounded-[14px] py-3 px-4 mb-4 text-[#DC2626] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Invitation code field */}
          <div className="text-xs font-bold tracking-[0.7px] text-[#94887B] mb-2">
            INVITATION CODE
          </div>
          <input
            type="text"
            value={code}
            readOnly
            className="w-full py-3.5 px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[18px] tracking-[3px] font-bold text-[#3F362E] mb-[18px] font-[var(--font-fredoka)]"
          />

          {/* Accept button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={`block text-center w-full py-[15px] rounded-[15px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] transition-opacity ${
              isSubmitting ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isSubmitting ? "Accepting..." : "Accept invitation"}
          </button>
        </form>

        {/* Sign out link */}
        <p className="text-center mt-[22px] mb-0 text-[#94887B] text-[14.5px]">
          Not you?{" "}
          <Link href="/login" className="text-[#C5503A] font-extrabold">
            Sign out
          </Link>
        </p>
      </div>
    </div>
  );
}
