
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_STATUSES = [
  "planning",
  "active",
  "on_hold",
  "completed",
  "archived",
] as const;

export async function updateProjectStatusAction(
  projectId: string,
  newStatus: string
) {
  if (
    !projectId ||
    !ALLOWED_STATUSES.includes(
      newStatus as (typeof ALLOWED_STATUSES)[number]
    )
  ) {
    return {
      success: false,
      message: "Invalid project or status.",
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      message: "Please login to update project status.",
    };
  }

  // Fetch current project and verify its organization.
  const { data: project, error: fetchError } = await supabase
    .from("projects")
    .select("id, organization_id, status, title")
    .eq("id", projectId)
    .maybeSingle();

  if (fetchError || !project) {
    console.error("Project fetch error:", fetchError);

    return {
      success: false,
      message: "Project not found or access denied.",
    };
  }

  // Confirm the user has an active authorized membership.
  const { data: membership, error: membershipError } =
    await supabase
      .from("memberships")
      .select("id")
      .eq("organization_id", project.organization_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .in("role", ["agency_admin", "project_manager"])
      .maybeSingle();

  if (membershipError || !membership) {
    return {
      success: false,
      message: "You do not have permission to update this project.",
    };
  }

  const previousStatus = project.status;

  if (previousStatus === newStatus) {
    return {
      success: true,
      message: "Project status is already up to date.",
    };
  }

  const { data: updatedProject, error: updateError } = await supabase
    .from("projects")
    .update({
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId)
    .eq("organization_id", project.organization_id)
    .select("id")
    .maybeSingle();

  if (updateError || !updatedProject) {
    console.error("Project status update error:", updateError);

    return {
      success: false,
      message: "Unable to update project status.",
    };
  }

  // Record the status change in project activity.
  const { error: activityError } = await supabase
    .from("activity_events")
    .insert({
      organization_id: project.organization_id,
      project_id: project.id,
      actor_user_id: user.id,
      event_type: "project_status_updated",
      event_payload: {
        project_title: project.title,
        old_status: previousStatus,
        new_status: newStatus,
        source: "project_status_form",
      },
    });

  if (activityError) {
    console.error("Project activity insert error:", activityError);

    return {
      success: true,
      message:
        "Status updated, but activity logging failed. Please check activity_events permissions.",
    };
  }

  revalidatePath("/app/projects");
  revalidatePath(`/app/projects/${projectId}`);

  return {
    success: true,
    message: "Project status updated and activity recorded successfully.",
  };
}
