import type { ReactNode } from "react";
import { Suspense } from "react";
import { MobileHeader } from "@/components/mobile-header";
import { Sidebar } from "@/components/sidebar";
import UserSession from "@/components/UserSession";

function ProfileFallback() {
  return (
    <div className="flex items-center gap-[11px] px-2 py-[6px]">
      <div className="h-[38px] w-[38px] flex-none rounded-full bg-[#F2937A]/30" />
      <div className="min-w-0 flex-1">
        <div className="h-3.5 w-24 rounded bg-muted/20" />
        <div className="mt-1.5 h-3 w-20 rounded bg-muted/10" />
      </div>
    </div>
  );
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background lg:flex">
      <Sidebar
        className="hidden lg:flex"
        profileSlot={
          <Suspense fallback={<ProfileFallback />}>
            <UserSession />
          </Suspense>
        }
      />
      <MobileHeader>
        <Sidebar
          profileSlot={
            <Suspense fallback={<ProfileFallback />}>
              <UserSession />
            </Suspense>
          }
        />
      </MobileHeader>
      <main className="min-w-0 flex-1 lg:h-screen lg:overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
