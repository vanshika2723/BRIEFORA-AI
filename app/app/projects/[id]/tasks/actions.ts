
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type CreateTaskInput = {
  projectId: string;
  title: string;
  description: string;
  milestoneId: string | null;
  assigneeUserId?: string | null;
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
    .select("id, organization_id, title, client_user_id")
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

// Validate that the assignee is an active member of this organization.
async function validateAssignee(
  supabase: Awaited<ReturnType<typeof createClient>>,
  assigneeUserId: string | null | undefined,
  organizationId: string
) {
  if (
    assigneeUserId === undefined ||
    assigneeUserId === null ||
    assigneeUserId === ""
  ) {
    return true;
  }

  const { data: membership, error } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("user_id", assigneeUserId)
    .eq("status", "active")
    .maybeSingle();

  return !error && !!membership;
}

async function createProjectNotifications(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  projectId: string,
  actorUserId: string,
  title: string
) {
  const { data: members, error: membersError } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("status", "active");

  if (membersError) {
    console.error("Notification recipients fetch error:", membersError);
    return;
  }

  const recipients = (members ?? [])
    .filter((member) => member.user_id !== actorUserId)
    .map((member) => ({
      recipient_user_id: member.user_id,
      project_id: projectId,
      type: "task_update",
      title,
    }));

  if (recipients.length === 0) return;

  const { error } = await supabase
    .from("notifications")
    .insert(recipients);

  if (error) {
    console.error("Project notification creation error:", error);
  }
}

// Notify the assigned client when a client-visible task is completed.
async function createClientTaskCompletionNotification(
  supabase: Awaited<ReturnType<typeof createClient>>,
  project: {
    id: string;
    title: string;
    client_user_id: string | null;
  },
  taskTitle: string
) {
  if (!project.client_user_id) return false;

  const { error } = await supabase
    .from("notifications")
    .insert({
      recipient_user_id: project.client_user_id,
      project_id: project.id,
      type: "task_completed",
      title: `Task "${taskTitle}" completed in project "${project.title}".`,
    });

  if (error) {
    console.error("Client task completion notification error:", error);
    return false;
  }

  revalidatePath("/client/dashboard");
  revalidatePath(`/client/projects/${project.id}`);

  return true;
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

  const validAssignee = await validateAssignee(
    auth.supabase,
    input.assigneeUserId,
    auth.project.organization_id
  );

  if (!validAssignee) {
    return {
      success: false,
      error: "Selected assignee is not an active member of this organization.",
    };
  }

  const { data: task, error: taskError } = await auth.supabase
    .from("tasks")
    .insert({
      project_id: input.projectId,
      milestone_id: input.milestoneId || null,
      assignee_user_id: input.assigneeUserId || null,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      status: input.status,
      priority: input.priority,
      due_date: input.dueDate || null,
      visibility: input.visibility,
    })
    .select("id, title, status, priority, assignee_user_id")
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
        assignee_user_id: task.assignee_user_id,
      },
    });

  if (activityError) {
    console.error("Task activity log error:", activityError);
  }

  // Also handle a task created directly in the completed state.
  if (
    input.status === "done" &&
    input.visibility === "client" &&
    auth.project.client_user_id
  ) {
    await createClientTaskCompletionNotification(
      auth.supabase,
      auth.project,
      task.title
    );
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

  const validAssignee = await validateAssignee(
    auth.supabase,
    input.assigneeUserId,
    auth.project.organization_id
  );

  if (!validAssignee) {
    return {
      success: false,
      error: "Selected assignee is not an active member of this organization.",
    };
  }

  // Fetch the previous task state to detect a new completion.
  const { data: existingTask, error: existingTaskError } =
    await auth.supabase
      .from("tasks")
      .select("id, title, status, visibility")
      .eq("id", input.taskId)
      .eq("project_id", input.projectId)
      .maybeSingle();

  if (existingTaskError || !existingTask) {
    return {
      success: false,
      error: "Task not found or you do not have access to it.",
    };
  }

  const updateData = {
    milestone_id: input.milestoneId || null,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    status: input.status,
    priority: input.priority,
    due_date: input.dueDate || null,
    visibility: input.visibility,
    updated_at: new Date().toISOString(),

    // Preserve existing assignment if the caller did not provide this field.
    ...(input.assigneeUserId !== undefined
      ? { assignee_user_id: input.assigneeUserId || null }
      : {}),
  };

  const { data: task, error } = await auth.supabase
    .from("tasks")
    .update(updateData)
    .eq("id", input.taskId)
    .eq("project_id", input.projectId)
    .select("id, title, status, priority, assignee_user_id")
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
        assignee_user_id: task.assignee_user_id,
      },
    });

  if (activityError) {
    console.error("Task update activity log error:", activityError);
  }

  // Notify only when the task newly becomes done and is client-visible.
  const newlyCompleted =
    existingTask.status !== "done" &&
    input.status === "done";

  if (
    newlyCompleted &&
    input.visibility === "client" &&
    auth.project.client_user_id
  ) {
    await createClientTaskCompletionNotification(
      auth.supabase,
      auth.project,
      task.title
    );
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

// ADD TASK COMMENT

// ADD TASK COMMENT
export async function addTaskCommentAction(input: {
  projectId: string;
  taskId: string;
  body: string;
  visibility: "internal" | "client";
}) {
  const projectId = input.projectId?.trim();
  const taskId = input.taskId?.trim();
  const body = input.body?.trim();

  if (!projectId || !taskId || !body) {
    return {
      success: false,
      error: "Project, task and comment are required.",
    };
  }

  if (body.length > 10000) {
    return {
      success: false,
      error: "Comment cannot exceed 10,000 characters.",
    };
  }

  if (!["internal", "client"].includes(input.visibility)) {
    return {
      success: false,
      error: "Invalid comment visibility.",
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Please log in to continue.",
    };
  }

  // Fetch project details required for client notification.
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, organization_id, title, client_user_id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    return {
      success: false,
      error: "Project not found or access denied.",
    };
  }

  // Only active organization members can comment.
  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (membershipError || !membership) {
    return {
      success: false,
      error: "You are not authorized to comment on this project.",
    };
  }

  // Verify that the task belongs to the selected project.
  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("id, title")
    .eq("id", taskId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (taskError || !task) {
    return {
      success: false,
      error: "Task not found in this project.",
    };
  }

  const { data: comment, error: commentError } = await supabase
    .from("comments")
    .insert({
      project_id: projectId,
      task_id: taskId,
      author_user_id: user.id,
      body,
      visibility: input.visibility,
    })
    .select("id")
    .single();

  if (commentError || !comment) {
    console.error("Task comment creation error:", commentError);

    return {
      success: false,
      error:
        commentError?.code === "42501"
          ? "Database permission denied. Please check comment policies."
          : "Unable to add comment. Please try again.",
    };
  }

  // Notify the assigned client only for client-visible comments.
  if (input.visibility === "client" && project.client_user_id) {
    const { error: notificationError } = await supabase
      .from("notifications")
      .insert({
        recipient_user_id: project.client_user_id,
        project_id: project.id,
        type: "client_comment_added",
        title: `New client-visible comment on task "${task.title}" in project "${project.title}".`,
      });

    if (notificationError) {
      console.error(
        "Client comment notification error:",
        notificationError
      );
    } else {
      revalidatePath("/client/dashboard");
      revalidatePath(`/client/projects/${project.id}`);
    }
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/tasks`);
  revalidatePath(`/app/projects/${projectId}/tasks/${taskId}/edit`);

  return {
    success: true,
    commentId: comment.id,
  };
}
