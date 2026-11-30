import type { ReactNode } from "react";
import { FamilyBottomNav } from "@/components/family-bottom-nav";
import { FamilyHeader } from "@/components/family-header";

export default function FamilyLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F6ECDF] flex flex-col pb-20 lg:pb-0">
      <FamilyHeader />
      <main className="flex-1">{children}</main>
      <FamilyBottomNav />
    </div>
  );
}
