"use server";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const activateAccountSchema = z.object({
  code: z.string().min(1, "Code is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
  fullName: z.string().min(1, "Full name is required"),
  photoConsent: z.boolean().refine((val) => val === true, {
    message: "You must authorize photo consent",
  }),
});

export async function activateAccount(formData: FormData) {
  const rawData = {
    code: formData.get("code"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    fullName: formData.get("fullName"),
    photoConsent: formData.get("photoConsent") === "on",
  };

  const result = activateAccountSchema.safeParse(rawData);

  if (!result.success) {
    return { success: false, error: result.error.issues[0].message };
  }

  const { code, email, password, fullName } = result.data;

  // Create admin client for server-side operations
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

  // 1. Find valid invitation
  const { data: invitation, error: inviteError } = await supabaseAdmin
    .from("parent_invitations")
    .select("*, children!inner(full_name, room_id)")
    .eq("code", code)
    .eq("email", email)
    .eq("status", "pending")
    .gte("expires_at", new Date().toISOString())
    .single();

  if (inviteError || !invitation) {
    return {
      success: false,
      error: "Invalid or expired invitation code",
    };
  }

  // 2. Get daycare_id from child's room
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

  // 3. Create user in Supabase Auth or sign in if exists
  let userId: string;
  const { data: existingAuthUser } = await supabaseAdmin.auth.admin.getUserByEmail(email);

  if (existingAuthUser?.user) {
    // User already exists, sign in to get session
    const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      return {
        success: false,
        error: "Email already registered. Please sign in with your existing account.",
      };
    }

    userId = signInData.user.id;
  } else {
    // Create new user
    try {
      const { data: authData, error: authError } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            role: "parent",
          },
        });

      if (authError) {
        console.error("Auth create user error:", authError);
        return {
          success: false,
          error: authError.message || "Failed to create account",
        };
      }

      userId = authData.user.id;
    } catch (err) {
      console.error("Unexpected error creating user:", err);
      return {
        success: false,
        error: "Database error creating new user",
      };
    }
  }

  // 4. Insert or update user in users table
  const { data: existingUser } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("id", userId)
    .single();

  if (existingUser) {
    // User exists, ensure they have the correct role and status
    const { error: updateError } = await supabaseAdmin
      .from("users")
      .update({ role: "parent", status: "active" })
      .eq("id", userId);

    if (updateError) {
      console.error("Failed to update user:", updateError);
    }
  } else {
    // Create new user record
    const { error: userError } = await supabaseAdmin.from("users").insert({
      id: userId,
      daycare_id: room.daycare_id,
      role: "parent",
      full_name: fullName,
      status: "active",
    });

    if (userError) {
      // If user was just created in auth, we can try to clean up
      if (!existingAuthUser?.user) {
        await supabaseAdmin.auth.admin.deleteUser(userId);
      }
      return {
        success: false,
        error: "Failed to create user profile",
      };
    }
  }

  // 5. Insert into parent_children
  const { error: linkError } = await supabaseAdmin
    .from("parent_children")
    .insert({
      user_id: userId,
      child_id: invitation.child_id,
      relationship: invitation.relationship,
    });

  if (linkError) {
    // Rollback: delete user
    await supabaseAdmin.from("users").delete().eq("id", userId);
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return {
      success: false,
      error: "Failed to link parent to child",
    };
  }

  // 6. Mark invitation as accepted
  const { error: updateError } = await supabaseAdmin
    .from("parent_invitations")
    .update({ status: "accepted" })
    .eq("id", invitation.id);

  if (updateError) {
    console.error("Failed to update invitation status:", updateError);
  }

  return { success: true };
}
