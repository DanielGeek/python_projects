"use cache: private";

import { getUserProfile } from "@/lib/dal";
import { Avatar } from "@/components/avatar";
import LogoutButton from "@/components/auth/LogoutButton";

export default async function UserSession() {
  const profile = await getUserProfile();
  if (!profile) return null;

  return (
    <div className="flex items-center gap-[11px] px-2 py-[6px]">
      <Avatar
        size={38}
        backgroundColor="#F2937A"
        color="#FFFFFF"
        initial={profile.initial}
      />
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-extrabold text-foreground">
          {profile.fullName}
        </div>
        <div className="text-[12px] text-muted">
          {profile.role} · {profile.daycareName}
        </div>
      </div>
      <LogoutButton />
    </div>
  );
}
