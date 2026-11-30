import { getUserProfile } from "@/lib/dal";
import { Avatar } from "@/components/avatar";
import LogoutButton from "@/components/auth/LogoutButton";

export async function FamilyHeader() {
  "use cache: private";

  const profile = await getUserProfile();
  if (!profile) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#ECE0D0] bg-[#FFFDF9]">
      <div className="mx-auto flex h-16 max-w-[720px] items-center justify-between px-5 md:px-10">
        <div className="flex items-center gap-[11px]">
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
            <div className="text-[12px] text-muted">Parent</div>
          </div>
        </div>
        <LogoutButton />
      </div>
    </header>
  );
}
