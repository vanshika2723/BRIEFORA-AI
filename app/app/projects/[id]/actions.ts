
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

type ProjectStatus = (typeof ALLOWED_STATUSES)[number];

type ActionResult = {
  success: boolean;
  message: string;
};

function formatStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

export async function updateProjectStatusAction(
  projectId: string,
  newStatus: string
): Promise<ActionResult> {
  // 1. Validate input
  if (
    typeof projectId !== "string" ||
    !projectId.trim() ||
    projectId.length > 100 ||
    typeof newStatus !== "string" ||
    !ALLOWED_STATUSES.includes(newStatus as ProjectStatus)
  ) {
    return {
      success: false,
      message: "Invalid project or status.",
    };
  }

  const supabase = await createClient();

  // 2. Verify authenticated user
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

  // 3. Fetch project
  const {
    data: project,
    error: projectError,
  } = await supabase
    .from("projects")
    .select("id, organization_id, status, title, client_user_id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError) {
    console.error("Project fetch error:", projectError);

    return {
      success: false,
      message: "Unable to verify project access.",
    };
  }

  if (!project) {
    return {
      success: false,
      message: "Project not found or access denied.",
    };
  }

  // 4. Verify active membership and authorized role
  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("memberships")
    .select("id, role")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .in("role", ["agency_admin", "project_manager"])
    .maybeSingle();

  if (membershipError) {
    console.error("Membership verification error:", membershipError);

    return {
      success: false,
      message: "Unable to verify your permissions.",
    };
  }

  if (!membership) {
    return {
      success: false,
      message: "You do not have permission to update this project.",
    };
  }

  // 5. Check whether status actually changed
  const previousStatus = project.status;

  if (previousStatus === newStatus) {
    return {
      success: true,
      message: "Project status is already up to date.",
    };
  }

  // 6. Update project
  // Matching previous status prevents overwriting a concurrent update.
  const {
    data: updatedProject,
    error: updateError,
  } = await supabase
    .from("projects")
    .update({
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", project.id)
    .eq("organization_id", project.organization_id)
    .eq("status", previousStatus)
    .select("id")
    .maybeSingle();

  if (updateError) {
    console.error("Project status update error:", updateError);

    return {
      success: false,
      message: "Unable to update project status.",
    };
  }

  if (!updatedProject) {
    return {
      success: false,
      message:
        "Project status was changed by another user. Please refresh and try again.",
    };
  }

  // 7. Record activity event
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
  }

  // 8. Create notification for the assigned client
  let notificationError = null;

  if (project.client_user_id) {
    const { error } = await supabase
      .from("notifications")
      .insert({
        recipient_user_id: project.client_user_id,
        project_id: project.id,
        type: "project_status_updated",
        title: `Project "${project.title}" status changed from ${formatStatus(
          previousStatus
        )} to ${formatStatus(newStatus)}.`,
      });

    notificationError = error;

    if (notificationError) {
      console.error(
        "Client project status notification error:",
        notificationError
      );
    }
  }

  // 9. Revalidate affected pages
  revalidatePath("/app/projects");
  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath("/client/dashboard");
  revalidatePath(`/client/projects/${projectId}`);

  // 10. Return result
  if (activityError && notificationError) {
    return {
      success: true,
      message:
        "Status updated, but activity logging and client notification failed.",
    };
  }

  if (notificationError) {
    return {
      success: true,
      message:
        "Status updated successfully, but client notification could not be created.",
    };
  }

  if (activityError) {
    return {
      success: true,
      message:
        "Status updated successfully, but activity logging failed.",
    };
  }

  return {
    success: true,
    message: "Project status updated successfully.",
  };
}
