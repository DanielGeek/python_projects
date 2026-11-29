"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { createChildAction } from "@/app/actions/children";
import type { RoomRow } from "@/lib/queries/children";

type AddChildFormProps = {
  rooms: RoomRow[];
};

// Validates date format (mm/dd/yyyy) and ensures it's a real date
function isValidDate(dateString: string): boolean {
  const dateRegex = /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/;

  if (!dateRegex.test(dateString)) {
    return false;
  }

  const [month, day, year] = dateString.split("/").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

// Convert mm/dd/yyyy to YYYY-MM-DD for database
function formatDateForDB(dateString: string): string {
  const [month, day, year] = dateString.split("/").map(Number);
  return `${year}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

export default function AddChildForm({ rooms }: AddChildFormProps) {
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [allergyTags, setAllergyTags] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.id || "");
  const [isRoomDropdownOpen, setIsRoomDropdownOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const roomDropdownRef = useRef<HTMLDivElement>(null);

  // Save button validation
  const isSaveEnabled = fullName.trim().length > 0 && isValidDate(dateOfBirth);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (roomDropdownRef.current && !roomDropdownRef.current.contains(event.target as Node)) {
        setIsRoomDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleSubmit(formData: FormData) {
    setError(null);

    // Convert date format for database
    const formattedDate = formatDateForDB(dateOfBirth);
    formData.set("birth_date", formattedDate);
    formData.set("room_id", selectedRoomId);
    formData.set("medical_notes", medicalNotes);
    formData.set("allergy_tags", allergyTags);

    const result = await createChildAction(formData);

    if (result?.error) {
      setError(result.error);
    }
  }

  return (
    <div className="min-h-screen flex items-start justify-center p-10 md:p-10">
      <div className="w-full max-w-[520px] bg-[#FBF4EC] border border-[#ECE0D0] rounded-3xl shadow-[0_20px_50px_-24px_rgba(63,54,46,0.35)] overflow-hidden">
        {/* Header bar */}
        <div className="flex items-center justify-between px-[26px] py-5 border-b border-[#ECE0D0]">
          <Link href="/children" className="text-[#94887B] font-bold text-[15px]">
            Cancel
          </Link>
          <span className="font-[var(--font-fredoka)] font-semibold text-lg text-[#3F362E]">
            Add child
          </span>
          <button
            type="submit"
            form="add-child-form"
            disabled={!isSaveEnabled}
            className={!isSaveEnabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}
          >
            <span className="text-[#D9583C] font-extrabold text-[15px]">
              Save
            </span>
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="px-[26px] pt-4">
            <div className="text-[13px] text-[#E74C3C] font-bold">{error}</div>
          </div>
        )}

        {/* Form */}
        <form id="add-child-form" action={handleSubmit} className="p-6 md:p-[24px_26px]">
          {/* Full Name field */}
          <div className="mb-[18px]">
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-2">
              FULL NAME
            </div>
            <input
              type="text"
              name="full_name"
              placeholder="E.g. Martina Lopez"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full py-[13px] px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] placeholder:text-[#B6A99B] focus:outline-none"
            />
          </div>

          {/* Date of Birth and Room row */}
          <div className="flex gap-[14px] mb-[18px]">
            {/* Date of Birth */}
            <div className="flex-1">
              <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-2">
                DATE OF BIRTH
              </div>
              <input
                type="text"
                placeholder="mm/dd/yyyy"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                required
                className={`w-full py-[13px] px-4 rounded-[14px] border-[1.5px] bg-white text-[15px] text-[#3F362E] placeholder:text-[#B6A99B] focus:outline-none ${
                  dateOfBirth.trim().length > 0 && !isValidDate(dateOfBirth)
                    ? "border-[#E74C3C]"
                    : "border-[#EADFD0]"
                }`}
              />
              {dateOfBirth.trim().length > 0 && !isValidDate(dateOfBirth) && (
                <div className="mt-2 text-[12px] text-[#E74C3C]">
                  Please enter a valid date (mm/dd/yyyy)
                </div>
              )}
            </div>

            {/* Room dropdown */}
            <div className="flex-1 relative" ref={roomDropdownRef}>
              <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-2">
                ROOM
              </div>
              <button
                type="button"
                onClick={() => setIsRoomDropdownOpen(!isRoomDropdownOpen)}
                className="w-full flex items-center gap-2 py-[13px] px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] font-bold text-[#3F362E] focus:outline-none"
              >
                <span>
                  {rooms.find((r) => r.id === selectedRoomId)?.name || "Select room"}
                </span>
                <span className="flex-1" />
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#B0A290"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {/* Hidden input for room_id */}
              <input type="hidden" name="room_id" value={selectedRoomId} />

              {/* Dropdown menu */}
              {isRoomDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border-[1.5px] border-[#EADFD0] rounded-[14px] shadow-[0_10px_20px_-8px_rgba(63,54,46,0.2)] z-10">
                  {rooms.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        setSelectedRoomId(room.id);
                        setIsRoomDropdownOpen(false);
                      }}
                      className="w-full text-left py-3 px-4 text-[15px] text-[#3F362E] hover:bg-[#FBF4EC] first:rounded-t-[14px] last:rounded-b-[14px] focus:outline-none"
                    >
                      {room.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Allergies field */}
          <div className="mb-[18px]">
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-2">
              ALLERGIES (TAGS)
            </div>
            <input
              type="text"
              name="allergy_tags"
              placeholder="E.g. Peanuts, Lactose"
              value={allergyTags}
              onChange={(e) => setAllergyTags(e.target.value)}
              className="w-full py-[13px] px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] placeholder:text-[#B6A99B] focus:outline-none"
            />
            <div className="mt-1 text-[11px] text-[#A89A8B]">
              Separate multiple allergies with commas
            </div>
          </div>

          {/* Medical Notes field */}
          <div>
            <div className="text-xs font-extrabold tracking-[0.7px] text-[#94887B] mb-2">
              MEDICAL NOTES
            </div>
            <textarea
              name="medical_notes"
              placeholder="Instructions, medication, contacts…"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              className="w-full min-h-[90px] resize-y py-[13px] px-4 rounded-[14px] border-[1.5px] border-[#EADFD0] bg-white text-[15px] text-[#3F362E] leading-[1.5] placeholder:text-[#B6A99B] focus:outline-none"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
