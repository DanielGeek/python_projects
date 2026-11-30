"use server";

import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createClient as createBrowserClient } from "@/utils/supabase/server";

export async function acceptInvitation(code: string) {
  const cookieStore = await cookies();
  const supabase = createBrowserClient(cookieStore);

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

  // Use admin client for server-side operations
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  // Find valid invitation
  const { data: invitation, error: inviteError } = await supabaseAdmin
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
  const { data: room, error: roomError } = await supabaseAdmin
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
  const { data: existingUser } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("id", user.id)
    .single();

  if (!existingUser) {
    const { error: insertError } = await supabaseAdmin.from("users").insert({
      id: user.id,
      daycare_id: room.daycare_id,
      role: "parent",
      full_name: user.user_metadata?.full_name || user.email,
      status: "active",
    });

    if (insertError) {
      console.error("Failed to create user:", insertError);
      return {
        success: false,
        error: "Failed to create user profile",
      };
    }
  }

  // Check if already linked to this child
  const { data: existingLink } = await supabaseAdmin
    .from("parent_children")
    .select("id")
    .eq("user_id", user.id)
    .eq("child_id", invitation.child_id)
    .single();

  if (existingLink) {
    // Already linked, just mark invitation as accepted
    await supabaseAdmin
      .from("parent_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", invitation.id);

    return { success: true };
  }

  // Link parent to child
  const { error: linkError } = await supabaseAdmin.from("parent_children").insert({
    user_id: user.id,
    child_id: invitation.child_id,
    relationship: invitation.relationship,
  });

  if (linkError) {
    console.error("Failed to link parent to child:", linkError);
    return {
      success: false,
      error: "Failed to link parent to child",
    };
  }

  // Mark invitation as accepted
  const { error: updateError } = await supabaseAdmin
    .from("parent_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  if (updateError) {
    console.error("Failed to update invitation:", updateError);
  }

  return { success: true };
}
