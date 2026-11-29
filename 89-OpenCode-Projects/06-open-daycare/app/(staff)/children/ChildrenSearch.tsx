"use client";

import { useState, useMemo } from "react";
import ChildCard from "@/components/child-card";
import { calculateAge } from "@/lib/utils/date";
import type { ChildrenByRoom } from "@/lib/queries/children";

// Transform server data to client-friendly format for ChildCard
type ChildForCard = {
  id: string;
  name: string;
  initial: string;
  age: string;
  roomName: string;
  avatarColor: string;
  textColor: string;
  tags: { label: string; variant: "allergy" | "link" }[];
};

type ChildrenSearchProps = {
  childrenByRoom: ChildrenByRoom[];
};

// Deterministic color generator from name
function getColorFromName(name: string): { bg: string; text: string } {
  const colors = [
    { bg: "#FBD8CC", text: "#D9684A" }, // peach
    { bg: "#CFEBD8", text: "#3E9B6C" }, // green
    { bg: "#E7DCF6", text: "#7B5FC0" }, // purple
    { bg: "#F9D2DE", text: "#C56486" }, // pink
    { bg: "#F7E7A6", text: "#9A7B1E" }, // yellow
    { bg: "#CCD8F4", text: "#4E72C8" }, // blue
    { bg: "#D4E8E0", text: "#5A8F7B" }, // teal
    { bg: "#FDE4D0", text: "#C4835A" }, // orange
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

export function ChildrenSearch({ childrenByRoom }: ChildrenSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Flatten all children with computed fields
  const allChildren = useMemo(() => {
    return childrenByRoom.flatMap((group) =>
      group.children.map((child) => {
        const colors = getColorFromName(child.full_name);
        const initial = child.full_name.charAt(0).toUpperCase();
        const age = calculateAge(child.birth_date);

        const tags: { label: string; variant: "allergy" | "link" }[] = [];
        if (child.allergy_tags && child.allergy_tags.length > 0) {
          child.allergy_tags.forEach((tag) => {
            tags.push({ label: tag.toUpperCase(), variant: "allergy" });
          });
        }

        return {
          id: child.id,
          name: child.full_name,
          initial,
          age,
          roomName: group.room.name,
          avatarColor: colors.bg,
          textColor: colors.text,
          tags,
        } as ChildForCard;
      })
    );
  }, [childrenByRoom]);

  // Filter children by search query
  const filteredChildren = useMemo(() => {
    if (!searchQuery.trim()) return allChildren;

    const query = searchQuery.toLowerCase();
    return allChildren.filter((child) =>
      child.name.toLowerCase().includes(query)
    );
  }, [allChildren, searchQuery]);

  // Group filtered children by room
  const filteredByRoom = useMemo(() => {
    const grouped: Record<string, ChildForCard[]> = {};

    filteredChildren.forEach((child) => {
      if (!grouped[child.roomName]) {
        grouped[child.roomName] = [];
      }
      grouped[child.roomName].push(child);
    });

    return grouped;
  }, [filteredChildren]);

  if (filteredChildren.length === 0) {
    return (
      <div className="py-12 text-center text-[15px] text-muted-strong">
        {searchQuery.trim() ? "No children found" : "No children yet"}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search bar */}
      <div className="relative">
        <svg
          className="absolute left-4 top-1/2 -translate-y-1/2"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#B0A290"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name…"
          className="w-full rounded-[14px] border-[1.5px] border-[#ECE0D0] bg-white py-3 pl-11 pr-4 text-[15px] text-foreground placeholder:text-[#B0A290] focus:border-[#F2A78E] focus:outline-none"
        />
      </div>

      {/* Results grouped by room */}
      {Object.entries(filteredByRoom).map(([roomName, children]) => (
        <div key={roomName}>
          <div className="mb-[14px] flex items-center gap-3">
            <span className="text-[12.5px] font-extrabold tracking-[0.8px] text-foreground">
              {roomName.toUpperCase()} ROOM
            </span>
            <span className="text-[13px] text-muted-strong">
              {children.length} {children.length === 1 ? "child" : "children"}
            </span>
            <span className="h-px flex-1 bg-[#E7DAC8]" />
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {children.map((child) => (
              <ChildCard key={child.id} child={child} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
