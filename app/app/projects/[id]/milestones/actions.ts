
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type MilestoneInput = {
  title: string;
  description: string;
  target_date: string;
  status: string;
  is_client_visible: boolean;
};

const ALLOWED_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "delayed",
];

async function getAuthorizedProject(projectId: string) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false as const,
      message: "Please login to manage milestones.",
    };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, organization_id, title, client_user_id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    return {
      success: false as const,
      message: "Project not found or access denied.",
    };
  }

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
      success: false as const,
      message: "You do not have permission to manage milestones.",
    };
  }

  return {
    success: true as const,
    supabase,
    user,
    project,
  };
}

function validateMilestone(form: MilestoneInput) {
  if (!form.title?.trim()) {
    return "Milestone title is required.";
  }

  if (!ALLOWED_STATUSES.includes(form.status)) {
    return "Invalid milestone status.";
  }

  if (
    form.target_date &&
    !/^\d{4}-\d{2}-\d{2}$/.test(form.target_date)
  ) {
    return "Invalid target date.";
  }

  return null;
}

async function createMilestoneCompletionNotification(
  supabase: Awaited<ReturnType<typeof createClient>>,
  project: {
    id: string;
    client_user_id: string | null;
    title: string;
  },
  milestoneTitle: string
) {
  if (!project.client_user_id) {
    return true;
  }

  const { error } = await supabase
    .from("notifications")
    .insert({
      recipient_user_id: project.client_user_id,
      project_id: project.id,
      type: "milestone_completed",
      title: `Milestone "${milestoneTitle}" completed in project "${project.title}".`,
    });

  if (error) {
    console.error(
      "Milestone completion notification error:",
      error
    );
    return false;
  }

  revalidatePath("/client/dashboard");
  revalidatePath(`/client/projects/${project.id}`);

  return true;
}

export async function createMilestoneAction(
  projectId: string,
  form: MilestoneInput
) {
  const validationError = validateMilestone(form);

  if (!projectId || validationError) {
    return {
      success: false,
      message: validationError || "Invalid project.",
    };
  }

  const access = await getAuthorizedProject(projectId);

  if (!access.success) {
    return {
      success: false,
      message: access.message,
    };
  }

  const { supabase, user, project } = access;

  const { data: existing, error: countError } = await supabase
    .from("milestones")
    .select("sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: false })
    .limit(1);

  if (countError) {
    console.error("Milestone order fetch error:", countError);

    return {
      success: false,
      message: "Unable to prepare milestone order.",
    };
  }

  const nextSortOrder =
    existing && existing.length > 0
      ? existing[0].sort_order + 1
      : 1;

  const { data: milestone, error: insertError } = await supabase
    .from("milestones")
    .insert({
      project_id: projectId,
      title: form.title.trim(),
      description: form.description?.trim() || null,
      target_date: form.target_date || null,
      status: form.status,
      is_client_visible: Boolean(form.is_client_visible),
      sort_order: nextSortOrder,
    })
    .select("id")
    .single();

  if (insertError) {
    console.error("Milestone creation error:", insertError);

    return {
      success: false,
      message: "Unable to create milestone. Please try again.",
    };
  }

  const { error: activityError } = await supabase
    .from("activity_events")
    .insert({
      organization_id: project.organization_id,
      project_id: projectId,
      actor_user_id: user.id,
      event_type: "milestone_created",
      event_payload: {
        milestone_id: milestone.id,
        milestone_title: form.title.trim(),
        status: form.status,
      },
    });

  if (activityError) {
    console.error("Milestone activity logging error:", activityError);
  }

  // Notify client if milestone is created as completed and visible.
  if (
    form.status === "completed" &&
    form.is_client_visible &&
    project.client_user_id
  ) {
    await createMilestoneCompletionNotification(
      supabase,
      project,
      form.title.trim()
    );
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/milestones`);

  return {
    success: true,
    message: "Milestone created successfully.",
  };
}

export async function updateMilestoneAction(
  projectId: string,
  milestoneId: string,
  form: MilestoneInput
) {
  const validationError = validateMilestone(form);

  if (!projectId || !milestoneId || validationError) {
    return {
      success: false,
      message: validationError || "Invalid milestone.",
    };
  }

  const access = await getAuthorizedProject(projectId);

  if (!access.success) {
    return {
      success: false,
      message: access.message,
    };
  }

  const { supabase, user, project } = access;

  const { data: existing, error: fetchError } = await supabase
    .from("milestones")
    .select("id, title, status, is_client_visible")
    .eq("id", milestoneId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (fetchError || !existing) {
    return {
      success: false,
      message: "Milestone not found.",
    };
  }

  const { error: updateError } = await supabase
    .from("milestones")
    .update({
      title: form.title.trim(),
      description: form.description?.trim() || null,
      target_date: form.target_date || null,
      status: form.status,
      is_client_visible: Boolean(form.is_client_visible),
      updated_at: new Date().toISOString(),
    })
    .eq("id", milestoneId)
    .eq("project_id", projectId);

  if (updateError) {
    console.error("Milestone update error:", updateError);

    return {
      success: false,
      message: "Unable to update milestone. Please try again.",
    };
  }

  const { error: activityError } = await supabase
    .from("activity_events")
    .insert({
      organization_id: project.organization_id,
      project_id: projectId,
      actor_user_id: user.id,
      event_type: "milestone_updated",
      event_payload: {
        milestone_id: milestoneId,
        milestone_title: form.title.trim(),
        previous_title: existing.title,
        previous_status: existing.status,
        new_status: form.status,
      },
    });

  if (activityError) {
    console.error("Milestone activity logging error:", activityError);
  }

  // Notify only when the milestone newly becomes completed and visible.
  const newlyCompleted =
    existing.status !== "completed" &&
    form.status === "completed";

  if (
    newlyCompleted &&
    form.is_client_visible &&
    project.client_user_id
  ) {
    await createMilestoneCompletionNotification(
      supabase,
      project,
      form.title.trim()
    );
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/milestones`);

  return {
    success: true,
    message: "Milestone updated successfully.",
  };
}

export async function deleteMilestoneAction(
  projectId: string,
  milestoneId: string
) {
  if (!projectId || !milestoneId) {
    return {
      success: false,
      message: "Invalid milestone.",
    };
  }

  const access = await getAuthorizedProject(projectId);

  if (!access.success) {
    return {
      success: false,
      message: access.message,
    };
  }

  const { supabase, user, project } = access;

  const { data: existing, error: fetchError } = await supabase
    .from("milestones")
    .select("id, title, status")
    .eq("id", milestoneId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (fetchError || !existing) {
    return {
      success: false,
      message: "Milestone not found.",
    };
  }

  const { error: deleteError } = await supabase
    .from("milestones")
    .delete()
    .eq("id", milestoneId)
    .eq("project_id", projectId);

  if (deleteError) {
    console.error("Milestone deletion error:", deleteError);

    return {
      success: false,
      message: "Unable to delete milestone. Please try again.",
    };
  }

  const { error: activityError } = await supabase
    .from("activity_events")
    .insert({
      organization_id: project.organization_id,
      project_id: projectId,
      actor_user_id: user.id,
      event_type: "milestone_deleted",
      event_payload: {
        milestone_id: milestoneId,
        milestone_title: existing.title,
        previous_status: existing.status,
      },
    });

  if (activityError) {
    console.error("Milestone activity logging error:", activityError);
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/milestones`);

  return {
    success: true,
    message: "Milestone deleted successfully.",
  };
}
