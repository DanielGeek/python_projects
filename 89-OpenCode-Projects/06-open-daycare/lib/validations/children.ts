import { z } from "zod";

export const createChildSchema = z.object({
  room_id: z.string().uuid("Please select a valid room"),
  full_name: z.string().min(1, "Full name is required"),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  medical_notes: z.string().optional(),
  allergy_tags: z.string().optional(),
});

export type CreateChildInput = z.infer<typeof createChildSchema>;
