import { Suspense } from "react";
import Link from "next/link";
import ActivateAccountForm from "./ActivateAccountForm";
import { findInvitationByCode } from "@/lib/queries/invitations";

type Props = {
  searchParams: Promise<{ code?: string }>;
};

async function ValidateCode({ code }: { code: string | undefined }) {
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

  return (
    <ActivateAccountForm invitation={invitation} code={code} />
  );
}

function ErrorState({ title, message }: { title: string; message: string }) {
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
        <p className="mb-[26px] text-[#94887B] text-[15.5px] leading-[1.55]">
          {message}
        </p>
        <Link
          href="/login"
          className="inline-block text-center w-full py-[15px] rounded-[15px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)]"
        >
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ActivateAccountPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FBF4EC]">
          <div className="text-[#94887B] text-lg">Loading...</div>
        </div>
      }
    >
      <ValidateCodeWrapper searchParams={searchParams} />
    </Suspense>
  );
}

async function ValidateCodeWrapper({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return <ValidateCode code={code} />;
}
