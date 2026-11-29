import "server-only";

import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export type InvitationRow = {
  id: string;
  child_id: string;
  inviter_id: string;
  email: string;
  code: string;
  relationship: "mom" | "dad" | "guardian";
  status: "pending" | "accepted" | "expired";
  expires_at: string;
  created_at: string;
  updated_at: string;
};

export type CreateInvitationInput = {
  child_id: string;
  inviter_id: string;
  email: string;
  code: string;
  relationship: "mom" | "dad" | "guardian";
  expires_at: string;
};

/**
 * Checks if there is a pending invitation for the same child and email.
 */
export async function findPendingInvitation(
  childId: string,
  email: string
): Promise<InvitationRow | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("parent_invitations")
    .select("*")
    .eq("child_id", childId)
    .eq("email", email.toLowerCase())
    .eq("status", "pending")
    .single();

  if (error) {
    // No rows found is expected
    return null;
  }

  return data;
}

/**
 * Inserts a new invitation into the database.
 */
export async function insertInvitation(
  input: CreateInvitationInput
): Promise<InvitationRow | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("parent_invitations")
    .insert([
      {
        child_id: input.child_id,
        inviter_id: input.inviter_id,
        email: input.email.toLowerCase(),
        code: input.code,
        relationship: input.relationship,
        expires_at: input.expires_at,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error inserting invitation:", error);
    return null;
  }

  return data;
}

/**
 * Generates a random 6-character alphanumeric code,
 * excluding ambiguous characters (0, O, 1, I).
 */
export function generateInvitationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 chars, no 0/O/1/I
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
