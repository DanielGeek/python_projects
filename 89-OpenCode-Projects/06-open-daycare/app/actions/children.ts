"use server";

import { redirect } from "next/navigation";
import { createChild } from "@/lib/queries/children";
import { createChildSchema } from "@/lib/validations/children";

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
