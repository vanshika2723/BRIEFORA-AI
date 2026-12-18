
import ProjectFilesManager from "./files/project-files-manager";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import MilestonesSection from "./milestones/milestones-section";
import StatusUpdateForm from "./status-update-form";

import {
  ArrowLeft,
  CalendarDays,
  Building2,
  UserRound,
  ClipboardList,
  Activity,
  FileText,
  CircleDot,
  ListTodo,
  CheckCircle2,
  Plus,
  Star,
  MessageSquareText,
} from "lucide-react";

export const instant = false;

type ProjectPageProps = {
  params: Promise<{ id: string }>;
};

type Project = {
  id: string;
  organization_id: string;
  request_id: string | null;
  client_user_id: string | null;
  title: string;
  summary: string | null;
  status: string;
  owner_user_id: string | null;
  start_date: string | null;
  target_date: string | null;
  created_at: string;
  updated_at: string;
};

type Milestone = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  status: string;
  is_client_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type Task = {
  id: string;
  project_id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  visibility: string;
};

type ActivityEvent = {
  id: string;
  organization_id: string;
  project_id: string;
  actor_user_id: string | null;
  event_type: string;
  event_payload: Record<string, unknown> | null;
  created_at: string;
};

type ProjectFeedback = {
  id: string;
  project_id: string;
  client_user_id: string;
  rating: number;
  feedback: string;
  created_at: string;
  updated_at: string;
};

function formatDate(date: string | null) {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not set";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function formatDateTime(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Unknown date";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function formatStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function statusStyle(status: string) {
  switch (status) {
    case "active":
    case "in_progress":
      return "bg-emerald-50 text-emerald-700";

    case "completed":
    case "done":
      return "bg-blue-50 text-blue-700";

    case "on_hold":
    case "delayed":
      return "bg-amber-50 text-amber-700";

    case "archived":
      return "bg-slate-100 text-slate-600";

    default:
      return "bg-violet-50 text-violet-700";
  }
}

function getActivityTitle(eventType: string) {
  const titles: Record<string, string> = {
    project_created: "Project Created",
    project_created_from_request: "Project Created From Request",
    project_status_updated: "Project Status Updated",
    milestone_created: "Milestone Created",
    milestone_updated: "Milestone Updated",
    milestone_deleted: "Milestone Deleted",
    task_created: "Task Created",
    task_updated: "Task Updated",
    task_deleted: "Task Deleted",
  };

  return titles[eventType] || formatStatus(eventType);
}

function getActivityDescription(event: ActivityEvent) {
  const payload = event.event_payload;

  if (!payload) return null;

  const title =
    typeof payload.title === "string"
      ? payload.title
      : typeof payload.milestone_title === "string"
        ? payload.milestone_title
        : null;

  switch (event.event_type) {
    case "project_status_updated":
      return "Project status was changed.";

    case "project_created":
    case "project_created_from_request":
      return title ? `Project: ${title}` : "A new project was created.";

    case "milestone_created":
      return title ? `Milestone: ${title}` : "A new milestone was created.";

    case "milestone_updated":
      return title ? `Updated milestone: ${title}` : "Milestone details were updated.";

    case "milestone_deleted":
      return title ? `Deleted milestone: ${title}` : "A milestone was deleted.";

    case "task_created":
      return title ? `New task: ${title}` : "A new task was created.";

    case "task_updated":
      return title ? `Updated task: ${title}` : "Task details were updated.";

    case "task_deleted":
      return title ? `Deleted task: ${title}` : "A task was deleted.";

    default:
      return title;
  }
}

export default async function ProjectDetailsPage({
  params,
}: ProjectPageProps) {
  await connection();

  const { id } = await params;

  if (!id) notFound();

  const supabase = await createClient();

  // 1. Verify authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Verify active organization membership
  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("memberships")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error("Membership fetch error:", membershipError);
    throw new Error("Unable to verify organization membership.");
  }

  if (!membership) {
    notFound();
  }

  // 3. Fetch project only from the user's active organization
  const {
    data: projectData,
    error: projectError,
  } = await supabase
    .from("projects")
    .select(`
      id,
      organization_id,
      request_id,
      client_user_id,
      title,
      summary,
      status,
      owner_user_id,
      start_date,
      target_date,
      created_at,
      updated_at
    `)
    .eq("id", id)
    .eq("organization_id", membership.organization_id)
    .maybeSingle();

  if (projectError) {
    console.error("Project details fetch error:", projectError);
    throw new Error("Unable to load project details.");
  }

  if (!projectData) {
    notFound();
  }

  const project = projectData as Project;

  // 4. Fetch project milestones
  const {
    data: milestones,
    error: milestoneError,
  } = await supabase
    .from("milestones")
    .select(`
      id,
      project_id,
      title,
      description,
      target_date,
      status,
      is_client_visible,
      sort_order,
      created_at,
      updated_at
    `)
    .eq("project_id", project.id)
    .order("sort_order", { ascending: true });

  if (milestoneError) {
    console.error("Project milestones fetch error:", milestoneError);
  }

  const projectMilestones = (milestones ?? []) as Milestone[];

  const totalMilestones = projectMilestones.length;

  const completedMilestones = projectMilestones.filter(
    (milestone) => milestone.status === "completed"
  ).length;

  const pendingMilestones = projectMilestones.filter(
    (milestone) => milestone.status === "pending"
  ).length;

  const milestoneProgress =
    totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

  // 5. Fetch project tasks
  const {
    data: tasks,
    error: taskError,
  } = await supabase
    .from("tasks")
    .select("id, project_id, title, status, priority, due_date, visibility")
    .eq("project_id", project.id);

  if (taskError) {
    console.error("Project tasks fetch error:", taskError);
  }

  const projectTasks = (tasks ?? []) as Task[];

  const totalTasks = projectTasks.length;

  const completedTasks = projectTasks.filter(
    (task) => task.status === "done"
  ).length;

  const inProgressTasks = projectTasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  const taskProgress =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

  // 6. Fetch project activity
  const {
    data: activities,
    error: activityError,
  } = await supabase
    .from("activity_events")
    .select(`
      id,
      organization_id,
      project_id,
      actor_user_id,
      event_type,
      event_payload,
      created_at
    `)
    .eq("project_id", project.id)
    .eq("organization_id", project.organization_id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (activityError) {
    console.error("Project activity fetch error:", activityError);
  }

  const projectActivities = (activities ?? []) as ActivityEvent[];

  // 7. Fetch activity actor names
  const actorIds = [
    ...new Set(
      projectActivities
        .map((activity) => activity.actor_user_id)
        .filter((actorId): actorId is string => !!actorId)
    ),
  ];

  const {
    data: actorProfiles,
    error: actorProfileError,
  } =
    actorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", actorIds)
      : { data: [], error: null };

  if (actorProfileError) {
    console.error("Activity actor profiles fetch error:", actorProfileError);
  }

  const actorNameMap = new Map(
    (actorProfiles ?? []).map((profile) => [
      profile.id,
      profile.full_name || "Team Member",
    ])
  );

  // 8. Fetch client feedback
  const {
    data: feedbackData,
    error: feedbackError,
  } = project.client_user_id
    ? await supabase
        .from("project_feedback")
        .select(
          "id, project_id, client_user_id, rating, feedback, created_at, updated_at"
        )
        .eq("project_id", project.id)
        .eq("client_user_id", project.client_user_id)
        .maybeSingle()
    : { data: null, error: null };

  if (feedbackError) {
    console.error("Client project feedback fetch error:", feedbackError);
  }

  const clientFeedback = feedbackData as ProjectFeedback | null;

  return (
    <main className="min-h-screen w-full min-w-0 bg-slate-50 py-6">
      <div className="w-full min-w-0 space-y-6 px-4 sm:px-6 lg:px-8">

        {/* Back navigation */}
        <Link
          href="/app/projects"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back to Projects
        </Link>

        {/* Project header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-lg bg-violet-50 p-2 text-violet-700">
                  <ClipboardList size={21} />
                </span>

                <span className="text-sm font-medium text-slate-500">
                  Project Overview
                </span>
              </div>

              <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {project.title}
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Project ID: {project.id}
              </p>
            </div>

            <span
              className={`inline-flex w-fit shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${statusStyle(project.status)}`}
            >
              {formatStatus(project.status)}
            </span>
          </div>

          <div className="mt-7 border-t border-slate-100 pt-6">
            <h2 className="mb-2 text-sm font-semibold text-slate-800">
              Project Summary
            </h2>

            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">
              {project.summary || "No project summary available yet."}
            </p>
          </div>
        </section>

        {/* Project information */}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                <CalendarDays size={20} />
              </span>
              <h2 className="font-semibold text-slate-900">Project Timeline</h2>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Start Date</p>
                <p className="mt-1 font-semibold text-slate-800">{formatDate(project.start_date)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Target Date</p>
                <p className="mt-1 font-semibold text-slate-800">{formatDate(project.target_date)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Created On</p>
                <p className="mt-1 font-semibold text-slate-800">{formatDate(project.created_at)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Last Updated</p>
                <p className="mt-1 font-semibold text-slate-800">{formatDate(project.updated_at)}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <Building2 size={20} />
              </span>
              <h2 className="font-semibold text-slate-900">Client Information</h2>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Client User ID</p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">{project.client_user_id || "Not assigned"}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Organization ID</p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">{project.organization_id}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Related Request</p>
                {project.request_id ? (
                  <Link
                    href={`/app/requests/${project.request_id}`}
                    className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:text-violet-900"
                  >
                    View Original Request
                    <ArrowLeft className="rotate-180" size={14} />
                  </Link>
                ) : (
                  <p className="mt-1 text-sm text-slate-600">No linked request</p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <UserRound size={20} />
              </span>
              <h2 className="font-semibold text-slate-900">Project Ownership</h2>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Owner User ID</p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">{project.owner_user_id || "Not assigned"}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Project Status</p>
                <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(project.status)}`}>
                  {formatStatus(project.status)}
                </span>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-5">
                <StatusUpdateForm projectId={project.id} currentStatus={project.status} />
              </div>
            </div>
          </section>
        </div>

        {/* Milestones */}
        <MilestonesSection
          projectId={project.id}
          milestones={projectMilestones}
          error={milestoneError?.message ?? null}
        />

        {/* Tasks */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                <ListTodo size={21} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Project Tasks</h2>
                <p className="mt-1 text-sm text-slate-500">Manage project work, priorities and deadlines.</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/app/projects/${project.id}/tasks`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ListTodo size={16} />
                View All Tasks
              </Link>

              <Link
                href={`/app/projects/${project.id}/tasks/new`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <Plus size={16} />
                Add Task
              </Link>
            </div>
          </div>

          {taskError ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Unable to load task information. Please check tasks table permissions and database policies.
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Total Tasks</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{totalTasks}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-sm text-emerald-700">Completed</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800">{completedTasks}</p>
                </div>
                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-sm text-blue-700">In Progress</p>
                  <p className="mt-1 text-2xl font-bold text-blue-800">{inProgressTasks}</p>
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">Task Completion</span>
                  <span className="text-sm font-bold text-violet-700">{taskProgress}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${taskProgress}%` }} />
                </div>
              </div>

              {totalTasks === 0 && (
                <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-8 text-center">
                  <ListTodo size={30} className="mx-auto mb-3 text-slate-300" />
                  <h3 className="font-semibold text-slate-800">No tasks created yet</h3>
                  <p className="mt-1 text-sm text-slate-500">Create your first task to start managing project work.</p>
                </div>
              )}

              {totalTasks > 0 && (
                <div className="mt-6 space-y-3">
                  {projectTasks.slice(0, 5).map((task) => (
                    <div key={task.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3">
                        <span className="rounded-lg bg-violet-50 p-2 text-violet-700">
                          {task.status === "done" ? <CheckCircle2 size={18} /> : <ListTodo size={18} />}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-800">{task.title}</p>
                          <p className="mt-1 text-xs text-slate-500">Due: {formatDate(task.due_date)}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{formatStatus(task.priority)}</span>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(task.status)}`}>{formatStatus(task.status)}</span>
                      </div>
                    </div>
                  ))}

                  {totalTasks > 5 && (
                    <Link href={`/app/projects/${project.id}/tasks`} className="inline-flex text-sm font-semibold text-violet-700 hover:text-violet-900">
                      View all {totalTasks} tasks →
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {/* Project Files */}
        <ProjectFilesManager projectId={project.id} />

        {/* Client Feedback */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <MessageSquareText size={21} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Client Feedback & Rating</h2>
              <p className="mt-1 text-sm text-slate-500">Review the feedback submitted by your client.</p>
            </div>
          </div>

          {feedbackError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Unable to load client feedback. Please check project_feedback table permissions and RLS policies.
            </div>
          ) : clientFeedback ? (
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Client Rating</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1" aria-label={`${clientFeedback.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((value) => (
                        <Star
                          key={value}
                          size={22}
                          className={value <= clientFeedback.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-bold text-slate-800">{clientFeedback.rating}/5</span>
                  </div>
                </div>
                <span className="text-xs text-slate-500">Submitted: {formatDateTime(clientFeedback.created_at)}</span>
              </div>

              <div className="mt-5 border-t border-slate-200 pt-5">
                <h3 className="mb-2 text-sm font-semibold text-slate-800">Client's Comments</h3>
                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{clientFeedback.feedback}</p>
              </div>

              {clientFeedback.updated_at !== clientFeedback.created_at && (
                <p className="mt-4 text-xs text-slate-400">Last updated: {formatDateTime(clientFeedback.updated_at)}</p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-9 text-center">
              <Star size={30} className="mx-auto mb-3 text-slate-300" />
              <h3 className="font-semibold text-slate-800">No feedback submitted yet</h3>
              <p className="mt-1 text-sm text-slate-500">Client feedback will appear here after the client submits a rating and review.</p>
            </div>
          )}
        </section>

        {/* Project Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-orange-50 p-2.5 text-orange-700">
                <Activity size={20} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Project Activity</h2>
                <p className="text-xs text-slate-500">Recent project events and updates</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {projectActivities.length} Events
            </span>
          </div>

          {activityError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Unable to load project activity. Please check activity_events table permissions and database policies.
            </div>
          ) : projectActivities.length > 0 ? (
            <div className="space-y-6">
              {projectActivities.map((activity, index) => {
                const payload = activity.event_payload;

                return (
                  <div key={activity.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span className="rounded-full bg-violet-100 p-2 text-violet-700">
                        <CircleDot size={15} />
                      </span>
                      {index !== projectActivities.length - 1 && (
                        <span className="mt-2 h-full min-h-8 w-px bg-slate-200" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-800">{getActivityTitle(activity.event_type)}</h3>
                        <span className="text-xs text-slate-400">{formatDateTime(activity.created_at)}</span>
                      </div>

                      {getActivityDescription(activity) && (
                        <p className="mt-2 text-sm text-slate-600">{getActivityDescription(activity)}</p>
                      )}

                      {activity.event_type === "project_status_updated" && payload && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-600">
                            {formatStatus(String(payload.old_status ?? "Unknown"))}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700">
                            {formatStatus(String(payload.new_status ?? "Unknown"))}
                          </span>
                        </div>
                      )}

                      {activity.actor_user_id && (
                        <p className="mt-2 text-xs text-slate-500">
                          By: <span className="font-semibold text-slate-700">{actorNameMap.get(activity.actor_user_id) || "Team Member"}</span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
              <FileText className="mx-auto mb-3 text-slate-300" size={30} />
              <h3 className="font-medium text-slate-700">No activity recorded yet</h3>
              <p className="mt-1 text-sm text-slate-500">Project activities will appear here as updates are made.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
