"use cache: private";

import Link from "next/link";
import { getDaycareId, getChildrenByRoom } from "@/lib/queries/children";
import { redirect } from "next/navigation";
import ChildrenEmptyState from "@/components/children-empty-state";
import { ChildrenSearch } from "./ChildrenSearch";

export const instant = false;

export default async function ChildrenPage() {
  const daycareId = await getDaycareId();
  if (!daycareId) redirect("/login");

  const childrenByRoom = await getChildrenByRoom(daycareId);

  // Count total children across all rooms
  const totalChildren = childrenByRoom.reduce(
    (sum, group) => sum + group.children.length,
    0
  );

  return (
    <div className="mx-auto w-full max-w-[880px] px-10 pb-20 pt-[34px]">
      <div className="mb-[22px] flex items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-accent">
            MANAGEMENT
          </div>
          <h1 className="font-display text-[30px] font-semibold text-foreground">
            Children
          </h1>
        </div>
        <Link
          href="/add-child"
          className="flex flex-none items-center gap-2 rounded-[14px] bg-gradient-to-b from-[#F4977E] to-[#EE8164] px-[18px] py-3 font-extrabold text-[14.5px] text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.7)]"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add child
        </Link>
      </div>

      {totalChildren === 0 ? (
        <ChildrenEmptyState />
      ) : (
        <ChildrenSearch childrenByRoom={childrenByRoom} />
      )}
    </div>
  );
}
