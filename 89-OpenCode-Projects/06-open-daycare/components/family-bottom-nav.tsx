"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/family/feed", label: "Feed", icon: Home },
  { href: "/family/children", label: "Children", icon: Users },
  { href: "/family/my-account", label: "Account", icon: User },
];

export function FamilyBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#ECE0D0] bg-[#FFFDF9] lg:hidden">
      <div className="flex items-center justify-around px-4 py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors",
                isActive
                  ? "text-[#D9583C] font-bold"
                  : "text-[#6E6359] hover:text-[#3F362E]"
              )}
            >
              <Icon className="h-6 w-6" strokeWidth={2} />
              <span className="text-xs">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
