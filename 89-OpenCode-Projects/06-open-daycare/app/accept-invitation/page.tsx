import { Suspense } from "react";
import Link from "next/link";
import AcceptInvitationForm from "./AcceptInvitationForm";
import SignOutAndRedirect from "./SignOutAndRedirect";
import { findInvitationByCode } from "@/lib/queries/invitations";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

type Props = {
  searchParams: Promise<{ code?: string }>;
};

async function AcceptInvitationContent({ code }: { code: string | undefined }) {
  // Supabase reads Date.now() to check session expiry: keep it out of prerenders.
  await io();
  if (!code) {
    return (
      <ErrorState
        title="Missing invitation code"
        message="Please use the link from your invitation email."
      />
    );
  }

  const invitation = await findInvitationByCode(code);

  if (!invitation) {
    return (
      <ErrorState
        title="Invalid or expired invitation"
        message="This invitation code is invalid, expired, or has already been used."
      />
    );
  }

  // Check if user is authenticated
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <ErrorState
        title="Sign in required"
        message={`Please sign in with ${invitation.email} to accept this invitation.`}
        showSignOut={false}
      />
    );
  }

  // Check if email matches
  if (user.email !== invitation.email) {
    return (
      <ErrorState
        title="Email mismatch"
        message={`This invitation was sent to ${invitation.email}. You're currently signed in as ${user.email}. Please sign out and sign in with the correct email.`}
        showSignOut={true}
        currentEmail={user.email}
        expectedEmail={invitation.email}
      />
    );
  }

  return (
    <AcceptInvitationForm invitation={invitation} code={code} />
  );
}

function ErrorState({ 
  title, 
  message, 
  showSignOut = false,
  currentEmail,
  expectedEmail 
}: { 
  title: string; 
  message: string;
  showSignOut?: boolean;
  currentEmail?: string;
  expectedEmail?: string;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBF4EC] p-5 md:p-10">
      <div className="w-full max-w-[440px] text-center">
        <div className="w-[58px] h-[58px] rounded-[18px] bg-gradient-to-br from-[#F8C3A8] to-[#F2937A] flex items-center justify-center mx-auto mb-[22px] shadow-[0_12px_26px_-10px_rgba(238,129,100,0.65)]">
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
        <h1 className="font-[var(--font-fredoka)] font-semibold text-[32px] leading-[1.15] mb-2 text-[#3F362E]">
          {title}
        </h1>
        <p className="mb-[14px] text-[#94887B] text-[15.5px] leading-[1.55]">
          {message}
        </p>
        
        {showSignOut && currentEmail && expectedEmail && (
          <div className="bg-[#FFF9E6] border border-[#F0D98B] rounded-[14px] py-4 px-5 mb-6 text-left">
            <div className="text-[13px] font-bold text-[#8A7234] mb-2">
              CURRENTLY SIGNED IN AS:
            </div>
            <div className="text-[14px] text-[#3F362E] mb-3">
              {currentEmail}
            </div>
            <div className="text-[13px] font-bold text-[#8A7234] mb-2">
              INVITATION SENT TO:
            </div>
            <div className="text-[14px] text-[#3F362E]">
              {expectedEmail}
            </div>
          </div>
        )}
        
        {showSignOut ? (
          <Link
            href="/login"
            className="inline-block text-center w-full py-[15px] rounded-[15px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)]"
          >
            Go to Sign In
          </Link>
        ) : (
          <Link
            href="/login"
            className="inline-block text-center w-full py-[15px] rounded-[15px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)]"
          >
            Go to Sign In
          </Link>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitationPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FBF4EC]">
          <div className="text-[#94887B] text-lg">Loading...</div>
        </div>
      }
    >
      <AcceptInvitationContentWrapper searchParams={searchParams} />
    </Suspense>
  );
}

async function AcceptInvitationContentWrapper({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return <AcceptInvitationContent code={code} />;
}
