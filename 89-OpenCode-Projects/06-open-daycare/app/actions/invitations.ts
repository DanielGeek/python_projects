"use server";

import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { render } from "@react-email/components";
import { resend } from "@/lib/email/resend";
import InvitationEmail from "@/lib/email/templates/invitation";
import { createInvitationSchema } from "@/lib/validations/invitations";
import {
  findPendingInvitation,
  insertInvitation,
  generateInvitationCode,
  type InvitationRow,
} from "@/lib/queries/invitations";

export async function createInvitationAction(formData: FormData) {
  const rawValues = {
    childId: formData.get("childId"),
    email: formData.get("email"),
    relationship: formData.get("relationship"),
  };

  const validatedFields = createInvitationSchema.safeParse({
    childId: rawValues.childId,
    email: rawValues.email,
    relationship: rawValues.relationship,
  });

  if (!validatedFields.success) {
    return { success: false, error: "Please fill in all fields correctly" };
  }

  const { childId, email, relationship } = validatedFields.data;

  // Get current user
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be logged in to send invitations" };
  }

  // Use admin client for server-side operations
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  // Check for existing pending invitation — if one exists, update its code and resend
  const existing = await findPendingInvitation(childId, email);
  let invitation: InvitationRow | null;

  if (existing) {
    // Regenerate code and update expiration
    const newCode = generateInvitationCode();
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("parent_invitations")
      .update({ code: newCode, expires_at: newExpiresAt, relationship })
      .eq("id", existing.id)
      .select()
      .single();

    if (updateError || !updated) {
      console.error("Failed to update invitation:", updateError);
      return { success: false, error: "Failed to update invitation. Please try again." };
    }
    invitation = updated;
  } else {
    // Generate code and expiration
    const code = generateInvitationCode();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

    // Insert invitation
    invitation = await insertInvitation({
      child_id: childId,
      inviter_id: user.id,
      email,
      code,
      relationship,
      expires_at: expiresAt,
    });

    if (!invitation) {
      return { success: false, error: "Failed to create invitation. Please try again." };
    }
  }

  // invitation is guaranteed to exist here (either created or updated)
  if (!invitation) {
    return { success: false, error: "Failed to create invitation. Please try again." };
  }

  // Get child and daycare info for the email
  const { data: child } = await supabaseAdmin
    .from("children")
    .select("full_name, room_id")
    .eq("id", childId)
    .single();

  if (!child) {
    return { success: false, error: "Child not found" };
  }

  const { data: room } = await supabaseAdmin
    .from("rooms")
    .select("daycare_id")
    .eq("id", child.room_id)
    .single();

  if (!room) {
    return { success: false, error: "Room not found" };
  }

  const { data: daycare } = await supabaseAdmin
    .from("daycares")
    .select("name")
    .eq("id", room.daycare_id)
    .single();

  if (!daycare) {
    return { success: false, error: "Daycare not found" };
  }

  // Send email
  const activationUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/activate-account?code=${invitation.code}`;
  const acceptInvitationUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/accept-invitation?code=${invitation.code}`;

  const emailHtml = await render(
    InvitationEmail({
      parentName: email, // We don't have the parent's name yet, use email as placeholder
      childName: child.full_name,
      daycareName: daycare.name,
      invitationCode: invitation.code,
      activationUrl,
      acceptInvitationUrl,
    })
  );

  const { error: emailError } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "noreply@yourdomain.com",
    to: email,
    subject: `You're invited to follow ${child.full_name}'s day at ${daycare.name}`,
    html: emailHtml,
  });

  if (emailError) {
    console.error("Error sending invitation email:", JSON.stringify(emailError, null, 2));
    return { success: false, error: "Failed to send invitation email. Please try again." };
  }

  return { success: true, code: invitation.code };
}
