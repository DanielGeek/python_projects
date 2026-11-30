"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { activateAccount } from "@/lib/actions/activate-account";
import type { InvitationWithChild } from "@/lib/queries/invitations";

type Props = {
  invitation: InvitationWithChild;
  code: string;
};

export default function ActivateAccountForm({ invitation, code }: Props) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const childName = invitation.children.full_name;
  const initial = childName.charAt(0).toUpperCase();

  const passwordsMatch = password === confirmPassword && password.length >= 6;
  const isFormValid = isAuthorized && passwordsMatch;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!isFormValid) return;

    setIsSubmitting(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.set("code", code);

    const result = await activateAccount(formData);

    if (result.success) {
      router.push("/login?activated=true");
    } else if (result.needsLogin && result.redirectUrl) {
      // User already exists, redirect to accept invitation
      router.push(result.redirectUrl);
    } else {
      if (result.error === "Email already registered") {
        setError(
          "This email is already registered. You'll be redirected to accept the invitation."
        );
        // Auto-redirect after a short delay
        setTimeout(() => {
          if (result.redirectUrl) {
            router.push(result.redirectUrl);
          }
        }, 2000);
      } else {
        setError(result.error || "Something went wrong");
        setIsSubmitting(false);
      }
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
          Welcome to OpenDayCare
        </h1>

        {/* Subtitle */}
        <p className="mb-[26px] text-[#94887B] text-[15.5px] leading-[1.55]">
          You&apos;ve been invited to follow your child&apos;s day. Create a password to
          activate the account.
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

          {/* Email field */}
          <div className="text-xs font-bold tracking-[0.7px] text-[#94887B] mb-2">
            EMAIL
          </div>
          <input
            type="email"
            name="email"
            value={invitation.email}
            readOnly
            className="w-full py-3.5 px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] mb-[18px]"
          />

          {/* Full name field */}
          <div className="text-xs font-bold tracking-[0.7px] text-[#94887B] mb-2">
            YOUR NAME
          </div>
          <input
            type="text"
            name="fullName"
            placeholder="Enter your full name"
            required
            className="w-full py-3.5 px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] placeholder-[#B6A99B] mb-[18px]"
          />

          {/* Create password field */}
          <div className="text-xs font-bold tracking-[0.7px] text-[#94887B] mb-2">
            CREATE PASSWORD
          </div>
          <input
            type="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
            className="w-full py-3.5 px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] placeholder-[#B6A99B] mb-[18px]"
          />

          {/* Confirm password field */}
          <div className="text-xs font-bold tracking-[0.7px] text-[#94887B] mb-2">
            CONFIRM PASSWORD
          </div>
          <input
            type="password"
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            required
            className={`w-full py-3.5 px-4 rounded-[14px] border-[1.5px] bg-white text-[15px] text-[#3F362E] placeholder-[#B6A99B] mb-[18px] ${
              confirmPassword && !passwordsMatch ? "border-[#E74C3C]" : "border-[#EADFD0]"
            }`}
          />

          {/* Authorization checkbox */}
          <input type="hidden" name="photoConsent" value={isAuthorized ? "on" : ""} />
          <label className="flex items-start gap-3 bg-[#FBF1D6] rounded-[14px] py-3.5 px-4 mb-6 cursor-pointer">
            <button
              type="button"
              onClick={() => setIsAuthorized(!isAuthorized)}
              className="flex-none w-6 h-6 rounded-lg flex items-center justify-center mt-0.5 transition-colors"
              style={{
                backgroundColor: isAuthorized ? "#5FB97E" : "transparent",
                border: isAuthorized ? "none" : "1.5px solid #EADFD0",
              }}
              aria-checked={isAuthorized}
              role="checkbox"
            >
              {isAuthorized && (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
            <span className="text-sm text-[#8A7234] leading-[1.45]">
              I authorize the daycare to take and share photos of my child within
              the app.
            </span>
          </label>

          {/* Activate button */}
          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className={`block text-center w-full py-[15px] rounded-[15px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] transition-opacity ${
              !isFormValid || isSubmitting ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {isSubmitting ? "Activating..." : "Activate my account"}
          </button>
        </form>

        {/* Sign in link */}
        <p className="text-center mt-[22px] mb-0 text-[#94887B] text-[14.5px]">
          Already have an account?{" "}
          <Link href="/login" className="text-[#C5503A] font-extrabold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
