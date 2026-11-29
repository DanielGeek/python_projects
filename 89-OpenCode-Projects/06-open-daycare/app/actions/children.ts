"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createChild } from "@/lib/queries/children";

export const createChildSchema = z.object({
  room_id: z.string().uuid("Please select a valid room"),
  full_name: z.string().min(1, "Full name is required"),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  medical_notes: z.string().optional(),
  allergy_tags: z.string().optional(),
});

export async function createChildAction(formData: FormData) {
  const validatedFields = createChildSchema.safeParse({
    room_id: formData.get("room_id"),
    full_name: formData.get("full_name"),
    birth_date: formData.get("birth_date"),
    medical_notes: formData.get("medical_notes"),
    allergy_tags: formData.get("allergy_tags"),
  });

  if (!validatedFields.success) {
    return { error: "Please fill in all required fields correctly" };
  }

  // Parse allergy tags from comma-separated string to array
  const allergyTagsArray = validatedFields.data.allergy_tags
    ? validatedFields.data.allergy_tags
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag.length > 0)
    : [];

  const result = await createChild({
    room_id: validatedFields.data.room_id,
    full_name: validatedFields.data.full_name,
    birth_date: validatedFields.data.birth_date,
    medical_notes: validatedFields.data.medical_notes || undefined,
    allergy_tags: allergyTagsArray,
  });

  if (!result) {
    return { error: "Failed to create child. Please try again." };
  }

  redirect("/children");
}

