"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function acceptInvitation(code: string) {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Get current user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to accept an invitation",
    };
  }

  // Find valid invitation
  const { data: invitation, error: inviteError } = await supabase
    .from("parent_invitations")
    .select("*, children!inner(full_name, room_id)")
    .eq("code", code)
    .eq("email", user.email)
    .eq("status", "pending")
    .gte("expires_at", new Date().toISOString())
    .single();

  if (inviteError || !invitation) {
    return {
      success: false,
      error: "Invalid or expired invitation code",
    };
  }

  // Get daycare_id from child's room
  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("daycare_id")
    .eq("id", invitation.children.room_id)
    .single();

  if (roomError || !room) {
    return {
      success: false,
      error: "Room not found",
    };
  }

  // Ensure user exists in users table with correct role
  const { data: existingUser } = await supabase
    .from("users")
    .select("id")
    .eq("id", user.id)
    .single();

  if (!existingUser) {
    const { error: insertError } = await supabase.from("users").insert({
      id: user.id,
      daycare_id: room.daycare_id,
      role: "parent",
      full_name: user.user_metadata?.full_name || user.email,
      status: "active",
    });

    if (insertError) {
      return {
        success: false,
        error: "Failed to create user profile",
      };
    }
  }

  // Check if already linked to this child
  const { data: existingLink } = await supabase
    .from("parent_children")
    .select("id")
    .eq("user_id", user.id)
    .eq("child_id", invitation.child_id)
    .single();

  if (existingLink) {
    // Already linked, just mark invitation as accepted
    await supabase
      .from("parent_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", invitation.id);

    return { success: true };
  }

  // Link parent to child
  const { error: linkError } = await supabase.from("parent_children").insert({
    user_id: user.id,
    child_id: invitation.child_id,
    relationship: invitation.relationship,
  });

  if (linkError) {
    return {
      success: false,
      error: "Failed to link parent to child",
    };
  }

  // Mark invitation as accepted
  await supabase
    .from("parent_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  return { success: true };
}
