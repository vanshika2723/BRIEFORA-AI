
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type CreateTaskInput = {
  projectId: string;
  title: string;
  description: string;
  milestoneId: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  visibility: string;
};

type UpdateTaskInput = CreateTaskInput & {
  taskId: string;
};

const allowedStatuses = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
];

const allowedPriorities = ["low", "medium", "high", "urgent"];

async function getAuthorizedProject(projectId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabase,
      user: null,
      project: null,
      error: "Please log in to continue.",
    };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    return {
      supabase,
      user,
      project: null,
      error: "Project not found or access denied.",
    };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("role")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (
    membershipError ||
    !membership ||
    !["agency_admin", "project_manager"].includes(membership.role)
  ) {
    return {
      supabase,
      user,
      project: null,
      error: "You are not authorized to manage tasks in this project.",
    };
  }

  return {
    supabase,
    user,
    project,
    error: null,
  };
}

function validateTaskInput(input: CreateTaskInput) {
  const title = input.title?.trim();

  if (!input.projectId?.trim() || !title) {
    return { error: "Project and task title are required." };
  }

  if (title.length > 200) {
    return { error: "Task title cannot exceed 200 characters." };
  }

  if ((input.description ?? "").length > 10000) {
    return { error: "Description is too long." };
  }

  if (!allowedStatuses.includes(input.status)) {
    return { error: "Invalid task status." };
  }

  if (!allowedPriorities.includes(input.priority)) {
    return { error: "Invalid task priority." };
  }

  if (!["internal", "client"].includes(input.visibility)) {
    return { error: "Invalid task visibility." };
  }

  if (
    input.dueDate &&
    !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)
  ) {
    return { error: "Invalid due date." };
  }

  return { error: null };
}

async function validateMilestone(
  supabase: Awaited<ReturnType<typeof createClient>>,
  milestoneId: string | null,
  projectId: string
) {
  if (!milestoneId) return true;

  const { data: milestone, error } = await supabase
    .from("milestones")
    .select("id")
    .eq("id", milestoneId)
    .eq("project_id", projectId)
    .maybeSingle();

  return !error && !!milestone;
}

// CREATE TASK
export async function createTaskAction(input: CreateTaskInput) {
  const validation = validateTaskInput(input);

  if (validation.error) {
    return { success: false, error: validation.error };
  }

  const auth = await getAuthorizedProject(input.projectId);

  if (auth.error || !auth.user || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
    };
  }

  const validMilestone = await validateMilestone(
    auth.supabase,
    input.milestoneId,
    input.projectId
  );

  if (!validMilestone) {
    return { success: false, error: "Selected milestone is invalid." };
  }

  const { data: task, error: taskError } = await auth.supabase
    .from("tasks")
    .insert({
      project_id: input.projectId,
      milestone_id: input.milestoneId || null,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      status: input.status,
      priority: input.priority,
      due_date: input.dueDate || null,
      visibility: input.visibility,
    })
    .select("id, title, status, priority")
    .single();

  if (taskError || !task) {
    console.error("Task creation error:", taskError);

    return {
      success: false,
      error:
        taskError?.code === "42501"
          ? "Database permission denied. Task write permissions need to be configured."
          : "Unable to create task. Please try again.",
    };
  }

  const { error: activityError } = await auth.supabase
    .from("activity_events")
    .insert({
      organization_id: auth.project.organization_id,
      project_id: input.projectId,
      actor_user_id: auth.user.id,
      event_type: "task_created",
      event_payload: {
        task_id: task.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
      },
    });

  if (activityError) {
    console.error("Task activity log error:", activityError);
  }

  revalidatePath(`/app/projects/${input.projectId}`);
  revalidatePath(`/app/projects/${input.projectId}/tasks`);

  return { success: true, taskId: task.id };
}

// UPDATE TASK
export async function updateTaskAction(input: UpdateTaskInput) {
  const validation = validateTaskInput(input);

  if (validation.error) {
    return { success: false, error: validation.error };
  }

  if (!input.taskId?.trim()) {
    return { success: false, error: "Task ID is required." };
  }

  const auth = await getAuthorizedProject(input.projectId);

  if (auth.error || !auth.user || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
    };
  }

  const validMilestone = await validateMilestone(
    auth.supabase,
    input.milestoneId,
    input.projectId
  );

  if (!validMilestone) {
    return { success: false, error: "Selected milestone is invalid." };
  }

  const { data: task, error } = await auth.supabase
    .from("tasks")
    .update({
      milestone_id: input.milestoneId || null,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      status: input.status,
      priority: input.priority,
      due_date: input.dueDate || null,
      visibility: input.visibility,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.taskId)
    .eq("project_id", input.projectId)
    .select("id, title, status, priority")
    .maybeSingle();

  if (error || !task) {
    console.error("Task update error:", error);

    return {
      success: false,
      error:
        error?.code === "42501"
          ? "Database permission denied. Task update permissions need to be configured."
          : "Unable to update task. Please try again.",
    };
  }

  const { error: activityError } = await auth.supabase
    .from("activity_events")
    .insert({
      organization_id: auth.project.organization_id,
      project_id: input.projectId,
      actor_user_id: auth.user.id,
      event_type: "task_updated",
      event_payload: {
        task_id: task.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
      },
    });

  if (activityError) {
    console.error("Task update activity log error:", activityError);
  }

  revalidatePath(`/app/projects/${input.projectId}`);
  revalidatePath(`/app/projects/${input.projectId}/tasks`);

  return { success: true, taskId: task.id };
}

// DELETE TASK
export async function deleteTaskAction(input: {
  projectId: string;
  taskId: string;
}) {
  const projectId = input.projectId?.trim();
  const taskId = input.taskId?.trim();

  if (!projectId || !taskId) {
    return { success: false, error: "Project ID and Task ID are required." };
  }

  const auth = await getAuthorizedProject(projectId);

  if (auth.error || !auth.user || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
    };
  }

  const { data: task, error: fetchError } = await auth.supabase
    .from("tasks")
    .select("id, title")
    .eq("id", taskId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (fetchError || !task) {
    return {
      success: false,
      error: "Task not found or you do not have access to it.",
    };
  }

  const { error: deleteError } = await auth.supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("project_id", projectId);

  if (deleteError) {
    console.error("Task deletion error:", deleteError);

    return {
      success: false,
      error:
        deleteError.code === "42501"
          ? "Database permission denied. Task delete permissions need to be configured."
          : "Unable to delete task. Please try again.",
    };
  }

  const { error: activityError } = await auth.supabase
    .from("activity_events")
    .insert({
      organization_id: auth.project.organization_id,
      project_id: projectId,
      actor_user_id: auth.user.id,
      event_type: "task_deleted",
      event_payload: {
        task_id: taskId,
        title: task.title,
      },
    });

  if (activityError) {
    console.error("Task deletion activity log error:", activityError);
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/tasks`);

  return { success: true };
}
