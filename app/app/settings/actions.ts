
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),
});

const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must contain at least 2 characters.")
    .max(100, "Organization name cannot exceed 100 characters."),
});

async function getActiveMembership() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false as const,
      message: "Please login to continue.",
    };
  }

  const { data: membership, error } = await supabase
    .from("memberships")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (error || !membership) {
    return {
      success: false as const,
      message: "Active workspace membership not found.",
    };
  }

  return {
    success: true as const,
    supabase,
    user,
    membership,
  };
}

export async function updateProfileAction(input: {
  fullName: string;
}) {
  const validation = profileSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid name.",
    };
  }

  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        message: "Please login to update your profile.",
      };
    }

    const { error } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        full_name: validation.data.fullName,
      },
    });

    if (error) {
      console.error("Profile update error:", error);

      return {
        success: false,
        message: "Unable to update your profile.",
      };
    }

    revalidatePath("/app/dashboard");
    revalidatePath("/app/settings");

    return {
      success: true,
      message: "Profile updated successfully.",
    };
  } catch (error) {
    console.error("Profile update failed:", error);

    return {
      success: false,
      message: "Something went wrong. Please try again.",
    };
  }
}

export async function updateOrganizationAction(input: {
  name: string;
}) {
  const validation = organizationSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message:
        validation.error.issues[0]?.message ??
        "Invalid organization name.",
    };
  }

  try {
    const access = await getActiveMembership();

    if (!access.success) {
      return access;
    }

    const { supabase, membership } = access;

    if (membership.role !== "agency_admin") {
      return {
        success: false,
        message: "Only organization administrators can update workspace settings.",
      };
    }

    const { data, error } = await supabase
      .from("organizations")
      .update({
        name: validation.data.name,
      })
      .eq("id", membership.organization_id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Organization update error:", error);

      return {
        success: false,
        message:
          "Unable to update organization. Please check your permissions.",
      };
    }

    revalidatePath("/app/dashboard");
    revalidatePath("/app/settings");
    revalidatePath("/app/team");

    return {
      success: true,
      message: "Organization updated successfully.",
    };
  } catch (error) {
    console.error("Organization update failed:", error);

    return {
      success: false,
      message: "Something went wrong. Please try again.",
    };
  }
}
