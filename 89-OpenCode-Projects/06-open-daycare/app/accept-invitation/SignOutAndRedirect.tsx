"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { useTransition } from "react";

export default function SignOutAndRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const code = searchParams.get("code");

  function handleSignOut() {
    startTransition(async () => {
      await logout();
    });
  }

  return (
    <button
      onClick={handleSignOut}
      disabled={pending}
      className="inline-block text-center w-full py-[15px] rounded-[15px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] text-white font-extrabold text-base shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] disabled:opacity-50"
    >
      {pending ? "Signing out..." : "Sign out and sign in with correct email"}
    </button>
  );
}
