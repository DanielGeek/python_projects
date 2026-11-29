import { z } from "zod";

export const createInvitationSchema = z.object({
  childId: z.string().uuid("Please select a valid child"),
  email: z.string().email("Please enter a valid email address"),
  relationship: z.enum(["mom", "dad", "guardian"]),
});

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;
