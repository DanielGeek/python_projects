"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import HealthNote from "@/components/health-note";
import InfoCard from "@/components/info-card";
import ParentRow from "@/components/parent-row";
import LinkParentModal from "@/components/link-parent-modal";
import { calculateAge, formatDate } from "@/lib/utils/date";
import type { ChildWithRoom } from "@/lib/queries/children";
import type { ChildParent } from "@/lib/queries/parents";

type ChildProfileContentProps = {
  child: ChildWithRoom;
  parents: ChildParent[];
};

const RELATIONSHIP_LABELS: Record<ChildParent["relationship"], string> = {
  mom: "Mom",
  dad: "Dad",
  guardian: "Guardian",
};

// Deterministic color generator from name
function getColorFromName(name: string): { bg: string; text: string } {
  const colors = [
    { bg: "#FBD8CC", text: "#D9684A" },
    { bg: "#CFEBD8", text: "#3E9B6C" },
    { bg: "#E7DCF6", text: "#7B5FC0" },
    { bg: "#F9D2DE", text: "#C56486" },
    { bg: "#F7E7A6", text: "#9A7B1E" },
    { bg: "#CCD8F4", text: "#4E72C8" },
    { bg: "#D4E8E0", text: "#5A8F7B" },
    { bg: "#FDE4D0", text: "#C4835A" },
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

export default function ChildProfileContent({
  child,
  parents,
}: ChildProfileContentProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const colors = getColorFromName(child.full_name);
  const initial = child.full_name.charAt(0).toUpperCase();
  const age = calculateAge(child.birth_date);
  const subtitle = `${age} · ${child.rooms.name}`;

  const infoRows = [
    { label: "Date of birth", value: formatDate(child.birth_date) },
    { label: "Room", value: child.rooms.name },
    { label: "Enrolled", value: formatDate(child.enrolled_at) },
  ];

  return (
    <>
      <div className="mx-auto w-full max-w-[820px] px-10 pb-20 pt-[34px]">
        <Link
          href="/children"
          className="mb-5 flex items-center gap-[7px] text-[14px] font-bold text-[#94887B]"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to Children
        </Link>

        <div className="flex flex-wrap gap-[26px]">
          {/* Left column */}
          <div className="flex min-w-[300px] flex-1 flex-col gap-[18px]">
            {/* Header */}
            <div className="flex items-center gap-[18px]">
              <Avatar
                size={84}
                backgroundColor={colors.bg}
                color={colors.text}
                initial={initial}
              />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-[28px] font-semibold text-foreground">
                  {child.full_name}
                </h1>
                <p className="mt-[3px] text-[15px] text-[#94887B]">
                  {subtitle}
                </p>
              </div>
              <Link
                href="/add-child"
                className="flex-none rounded-xl border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] px-4 py-[9px] text-[14px] font-bold text-[#6E6359]"
              >
                Edit
              </Link>
            </div>

            {/* Health note */}
            <HealthNote note={child.medical_notes || ""} />

            {/* Info card */}
            <InfoCard rows={infoRows} />
          </div>

          {/* Right column */}
          <div className="flex w-[300px] flex-none flex-col gap-3.5">
            {/* Daily summary button */}
            <Link
              href="/daily-summary"
              className="flex items-center justify-center gap-[9px] rounded-[14px] bg-[#3F362E] py-[13px] font-extrabold text-[15px] text-white"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
              Daily summary
            </Link>

            {/* Linked parents card */}
            <div
              className="rounded-2xl border p-[18px]"
              style={{ background: "#FFFDF9", borderColor: "#ECE0D0" }}
            >
              <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
                LINKED PARENTS
              </div>
              <div className="flex flex-col gap-[14px]">
                {parents.map((parent) => {
                  const parentColors = getColorFromName(parent.fullName);

                  return (
                    <ParentRow
                      key={parent.userId}
                      parent={{
                        name: parent.fullName,
                        initial: parent.fullName.charAt(0).toUpperCase(),
                        avatarColor: parentColors.bg,
                        textColor: parentColors.text,
                        relation: RELATIONSHIP_LABELS[parent.relationship],
                        status: "active",
                        statusText: "active",
                      }}
                    />
                  );
                })}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="flex items-center gap-3 pt-2 bg-transparent border-none cursor-pointer p-0"
                >
                  <span
                    className="flex flex-none items-center justify-center rounded-full"
                    style={{
                      width: 40,
                      height: 40,
                      border: "1.5px dashed #D8CBBA",
                      color: "#B0A290",
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                  <span className="text-[14.5px] font-extrabold text-[#C5503A]">
                    Link another parent
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <LinkParentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        childId={child.id}
        childName={child.full_name}
      />
    </>
  );
}
