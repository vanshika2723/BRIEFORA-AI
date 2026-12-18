
"use server";

import { randomBytes, createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const ALLOWED_ROLES = [
  "agency_admin",
  "project_manager",
  "team_member",
] as const;

const ALLOWED_STATUSES = [
  "active",
  "inactive",
  "pending",
] as const;

type ActionResult = {
  success: boolean;
  message: string;
};

async function getAuthorizedAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      supabase,
      user: null,
      membership: null,
      error: "Please sign in to continue.",
    };
  }

  const { data: membership, error } = await supabase
    .from("memberships")
    .select("id, organization_id, role, status")
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error || !membership) {
    return {
      supabase,
      user,
      membership: null,
      error: "Active workspace membership not found.",
    };
  }

  if (membership.role !== "agency_admin") {
    return {
      supabase,
      user,
      membership: null,
      error: "Only Agency Admins can manage team members.",
    };
  }

  return {
    supabase,
    user,
    membership,
    error: null,
  };
}

export async function updateMemberRoleAction(
  membershipId: string,
  newRole: string
): Promise<ActionResult> {
  if (
    !membershipId ||
    !ALLOWED_ROLES.includes(
      newRole as (typeof ALLOWED_ROLES)[number]
    )
  ) {
    return { success: false, message: "Invalid member or role." };
  }

  const { supabase, membership, error } =
    await getAuthorizedAdmin();

  if (!membership || error) {
    return {
      success: false,
      message: error || "Permission denied.",
    };
  }

  const { data, error: updateError } = await supabase
    .from("memberships")
    .update({ role: newRole })
    .eq("id", membershipId)
    .eq("organization_id", membership.organization_id)
    .select("id")
    .maybeSingle();

  if (updateError || !data) {
    return {
      success: false,
      message:
        "Role update failed. Check permissions or whether you are changing your own admin role.",
    };
  }

  revalidatePath("/app/team");
  revalidatePath("/app/dashboard");

  return {
    success: true,
    message: "Member role updated successfully.",
  };
}

export async function updateMemberStatusAction(
  membershipId: string,
  newStatus: string
): Promise<ActionResult> {
  if (
    !membershipId ||
    !ALLOWED_STATUSES.includes(
      newStatus as (typeof ALLOWED_STATUSES)[number]
    )
  ) {
    return { success: false, message: "Invalid member or status." };
  }

  const { supabase, membership, error } =
    await getAuthorizedAdmin();

  if (!membership || error) {
    return {
      success: false,
      message: error || "Permission denied.",
    };
  }

  const { data, error: updateError } = await supabase
    .from("memberships")
    .update({ status: newStatus })
    .eq("id", membershipId)
    .eq("organization_id", membership.organization_id)
    .select("id")
    .maybeSingle();

  if (updateError || !data) {
    return {
      success: false,
      message:
        "Status update failed. You cannot deactivate your own active admin membership.",
    };
  }

  revalidatePath("/app/team");
  revalidatePath("/app/dashboard");

  return {
    success: true,
    message: "Member status updated successfully.",
  };
}

export async function createTeamInvitationAction(
  emailInput: string,
  roleInput: string
): Promise<ActionResult> {
  const email = emailInput?.trim().toLowerCase();
  const role = roleInput;

  if (
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return {
      success: false,
      message: "Please enter a valid email address.",
    };
  }

  if (
    role !== "project_manager" &&
    role !== "team_member"
  ) {
    return {
      success: false,
      message: "Please select a valid invitation role.",
    };
  }

  const { user, membership, error } =
    await getAuthorizedAdmin();

  if (!user || !membership || error) {
    return {
      success: false,
      message: error || "Permission denied.",
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (!siteUrl) {
    return {
      success: false,
      message: "Missing NEXT_PUBLIC_SITE_URL configuration.",
    };
  }

  // Check whether this email already belongs to a workspace member.
  // Paginate through Auth users instead of checking only the first page.
  let page = 1;
  const perPage = 1000;
  let invitedUser: { id: string; email?: string } | undefined;

  while (true) {
    const { data, error: usersError } =
      await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage,
      });

    if (usersError) {
      return {
        success: false,
        message: "Could not verify the invited account.",
      };
    }

    invitedUser = data.users.find(
      (item) => item.email?.toLowerCase() === email
    );

    if (invitedUser || data.users.length < perPage) {
      break;
    }

    page += 1;
  }

  if (invitedUser) {
    const { data: existingMembership, error: membershipError } =
      await supabaseAdmin
        .from("memberships")
        .select("id")
        .eq("organization_id", membership.organization_id)
        .eq("user_id", invitedUser.id)
        .maybeSingle();

    if (membershipError) {
      return {
        success: false,
        message: "Could not verify existing workspace membership.",
      };
    }

    if (existingMembership) {
      return {
        success: false,
        message: "This user is already a workspace member.",
      };
    }

    return {
      success: false,
      message:
        "This email already has an account. Invitations for existing accounts need a separate acceptance flow.",
    };
  }

  // Revoke expired pending invitations before creating a new one.
  const { data: oldInvitations, error: oldInvitationsError } =
    await supabaseAdmin
      .from("team_invitations")
      .select("id, expires_at")
      .eq("organization_id", membership.organization_id)
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null);

if (oldInvitationsError) {
  console.error(
    "Previous invitations query error:",
    oldInvitationsError
  );

  return {
    success: false,
    message: `Invitation database error: ${oldInvitationsError.message}`,
  };
}

  if (oldInvitations?.length) {
    const now = Date.now();

    const expiredIds = oldInvitations
      .filter(
        (item) => new Date(item.expires_at).getTime() <= now
      )
      .map((item) => item.id);

    if (expiredIds.length) {
      const { error: revokeError } = await supabaseAdmin
        .from("team_invitations")
        .update({ revoked_at: new Date().toISOString() })
        .in("id", expiredIds);

      if (revokeError) {
        return {
          success: false,
          message: "Could not clear expired invitations.",
        };
      }
    }

    const hasActiveInvitation = oldInvitations.some(
      (item) => new Date(item.expires_at).getTime() > now
    );

    if (hasActiveInvitation) {
      return {
        success: false,
        message:
          "An active invitation already exists for this email.",
      };
    }
  }

  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const expiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: invitation, error: insertError } =
    await supabaseAdmin
      .from("team_invitations")
      .insert({
        organization_id: membership.organization_id,
        email,
        role,
        invited_by: user.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      })
      .select("id")
      .single();

  if (insertError || !invitation) {
    return {
      success: false,
      message:
        "Invitation could not be created. Please try again.",
    };
  }

  // Supabase first establishes the user's session through this callback.
  // The callback then redirects to the acceptance page with the raw token.
  const nextPath =
    `/team/accept-invitation?token=${encodeURIComponent(token)}`;

  const callbackUrl =
    `${siteUrl.replace(/\/$/, "")}/auth/callback` +
    `?next=${encodeURIComponent(nextPath)}`;

  const { error: emailError } =
    await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo: callbackUrl,
      data: {
        invitation_token: token,
        organization_id: membership.organization_id,
        invited_role: role,
      },
    });

  if (emailError) {
    await supabaseAdmin
      .from("team_invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", invitation.id);

    return {
      success: false,
      message: `Invitation email failed: ${emailError.message}`,
    };
  }

  revalidatePath("/app/team");

  return {
    success: true,
    message: `Invitation email sent to ${email}.`,
  };
}
