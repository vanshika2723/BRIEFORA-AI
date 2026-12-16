
import MilestonesSection from "./milestones/milestones-section";
import StatusUpdateForm from "./status-update-form";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  CalendarDays,
  Building2,
  UserRound,
  ClipboardList,
  Clock,
  Activity,
  FileText,
  CircleDot,
  ListTodo,
  CheckCircle2,
  Plus,
} from "lucide-react";

export const instant = false;

type ProjectPageProps = {
  params: Promise<{ id: string }>;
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

function formatDate(date: string | null) {
  if (!date) return "Not set";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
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

export default async function ProjectDetailsPage({
  params,
}: ProjectPageProps) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select(
      "id, organization_id, request_id, client_user_id, title, summary, status, owner_user_id, start_date, target_date, created_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (projectError) {
    console.error("Project details fetch error:", projectError);
  }

  if (!project) notFound();

  // Fetch project milestones
  const {
    data: milestones,
    error: milestoneError,
  } = await supabase
    .from("milestones")
    .select(
      "id, project_id, title, description, target_date, status, is_client_visible, sort_order, created_at, updated_at"
    )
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

  // Fetch project tasks
  const { data: tasks, error: taskError } = await supabase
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

  // Fetch project activity
  const {
    data: activities,
    error: activityError,
  } = await supabase
    .from("activity_events")
    .select(
      "id, organization_id, project_id, actor_user_id, event_type, event_payload, created_at"
    )
    .eq("project_id", project.id)
    .eq("organization_id", project.organization_id)
    .order("created_at", { ascending: false })
    .limit(30);

  if (activityError) {
    console.error("Project activity fetch error:", activityError);
  }

  const projectActivities = activities ?? [];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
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
              className={`inline-flex w-fit shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${statusStyle(
                project.status
              )}`}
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
          {/* Dates */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                <CalendarDays size={20} />
              </span>
              <h2 className="font-semibold text-slate-900">
                Project Timeline
              </h2>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Start Date
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {formatDate(project.start_date)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Target Date
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {formatDate(project.target_date)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Created On
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {formatDate(project.created_at)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Last Updated
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {formatDate(project.updated_at)}
                </p>
              </div>
            </div>
          </section>

          {/* Client information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <Building2 size={20} />
              </span>
              <h2 className="font-semibold text-slate-900">
                Client Information
              </h2>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Client User ID
                </p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">
                  {project.client_user_id || "Not assigned"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Organization ID
                </p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">
                  {project.organization_id}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Related Request
                </p>
                {project.request_id ? (
                  <Link
                    href={`/app/requests/${project.request_id}`}
                    className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:text-violet-900"
                  >
                    View Original Request
                    <ArrowLeft className="rotate-180" size={14} />
                  </Link>
                ) : (
                  <p className="mt-1 text-sm text-slate-600">
                    No linked request
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Owner information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <UserRound size={20} />
              </span>
              <h2 className="font-semibold text-slate-900">
                Project Ownership
              </h2>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Owner User ID
                </p>
                <p className="mt-1 break-all text-sm font-medium text-slate-800">
                  {project.owner_user_id || "Not assigned"}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Project Status
                </p>
                <span
                  className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                    project.status
                  )}`}
                >
                  {formatStatus(project.status)}
                </span>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <StatusUpdateForm
                  projectId={project.id}
                  currentStatus={project.status}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Integrated milestones section */}
        <MilestonesSection
          projectId={project.id}
          milestones={projectMilestones}
          error={milestoneError?.message ?? null}
        />

        {/* Integrated tasks section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                <ListTodo size={21} />
              </span>

              <div>
                <h2 className="font-semibold text-slate-900">
                  Project Tasks
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage project work, priorities and deadlines.
                </p>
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
              Unable to load task information. Please check tasks table
              permissions and database policies.
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Total Tasks</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {totalTasks}
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-sm text-emerald-700">Completed</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800">
                    {completedTasks}
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-sm text-blue-700">In Progress</p>
                  <p className="mt-1 text-2xl font-bold text-blue-800">
                    {inProgressTasks}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">
                    Task Completion
                  </span>
                  <span className="text-sm font-bold text-violet-700">
                    {taskProgress}%
                  </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-violet-600 transition-all"
                    style={{ width: `${taskProgress}%` }}
                  />
                </div>
              </div>

              {totalTasks === 0 && (
                <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-8 text-center">
                  <ListTodo
                    size={30}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <h3 className="font-semibold text-slate-800">
                    No tasks created yet
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Create your first task to start managing project work.
                  </p>
                </div>
              )}

              {totalTasks > 0 && (
                <div className="mt-6 space-y-3">
                  {projectTasks.slice(0, 5).map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3">
                        <span className="rounded-lg bg-violet-50 p-2 text-violet-700">
                          {task.status === "done" ? (
                            <CheckCircle2 size={18} />
                          ) : (
                            <ListTodo size={18} />
                          )}
                        </span>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {task.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Due: {formatDate(task.due_date)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                          {formatStatus(task.priority)}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                            task.status
                          )}`}
                        >
                          {formatStatus(task.status)}
                        </span>
                      </div>
                    </div>
                  ))}

                  {totalTasks > 5 && (
                    <Link
                      href={`/app/projects/${project.id}/tasks`}
                      className="inline-flex text-sm font-semibold text-violet-700 hover:text-violet-900"
                    >
                      View all {totalTasks} tasks →
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {/* Activity timeline */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-orange-50 p-2.5 text-orange-700">
                <Activity size={20} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">
                  Project Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Recent project events and updates
                </p>
              </div>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {projectActivities.length} Events
            </span>
          </div>

          {projectActivities.length > 0 ? (
            <div className="space-y-6">
              {projectActivities.map((activity) => (
                <div key={activity.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="rounded-full bg-violet-100 p-2 text-violet-700">
                      <CircleDot size={15} />
                    </span>
                    <span className="mt-2 h-full min-h-8 w-px bg-slate-200" />
                  </div>

                  <div className="min-w-0 flex-1 pb-2">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {activity.event_type === "project_status_updated"
                        ? "Project Status Updated"
                        : activity.event_type === "project_created_from_request"
                          ? "Project Created From Request"
                          : activity.event_type === "milestone_created"
                            ? "Milestone Created"
                            : activity.event_type === "task_created"
                              ? "Task Created"
                              : formatStatus(activity.event_type)}
                    </h3>

                    {activity.event_type === "project_status_updated" &&
                      activity.event_payload && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-600">
                            {formatStatus(
                              String(
                                activity.event_payload.old_status || "Unknown"
                              )
                            )}
                          </span>

                          <span className="text-slate-400">→</span>

                          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700">
                            {formatStatus(
                              String(
                                activity.event_payload.new_status || "Unknown"
                              )
                            )}
                          </span>
                        </div>
                      )}

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <Clock size={13} />
                      {formatDate(activity.created_at)}
                    </p>

                    {activity.actor_user_id && (
                      <p className="mt-2 break-all text-xs text-slate-500">
                        Actor: {activity.actor_user_id}
                      </p>
                    )}

                    {activity.event_payload && (
                      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                        {JSON.stringify(activity.event_payload, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
              <FileText
                className="mx-auto mb-3 text-slate-300"
                size={30}
              />
              <h3 className="font-medium text-slate-700">
                No activity recorded yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Project activities will appear here as updates are made.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
