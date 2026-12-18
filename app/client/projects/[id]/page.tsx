
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import ClientDashboardShell from "../../client-dashboard-shell";
import FeedbackForm from "./feedback-form";

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Flag,
  FileText,
  Download,
  FolderKanban,
  ListTodo,
  AlertCircle,
  MessageSquareText,
} from "lucide-react";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

function formatDate(date: string | null) {
  if (!date) return "Not scheduled";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Unknown date";

  return parsedDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getStatusStyle(status: string) {
  switch (status) {
    case "completed":
    case "done":
      return "bg-emerald-50 text-emerald-700";

    case "active":
    case "in_progress":
      return "bg-blue-50 text-blue-700";

    case "on_hold":
    case "in_review":
      return "bg-amber-50 text-amber-700";

    case "archived":
    case "backlog":
      return "bg-slate-100 text-slate-600";

    default:
      return "bg-violet-50 text-violet-700";
  }
}

function getPriorityStyle(priority: string) {
  switch (priority) {
    case "urgent":
      return "bg-red-50 text-red-700";

    case "high":
      return "bg-orange-50 text-orange-700";

    case "medium":
      return "bg-amber-50 text-amber-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function getStatusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function formatFileSize(size: number | null) {
  if (size === null || size === undefined) return "Size unavailable";

  if (size < 1024) return `${size} B`;

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

async function signOutAction(_formData: FormData) {
  "use server";

  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/login");
}

export default async function ClientProjectDetailsPage({
  params,
}: Props) {
  await connection();

  const { id } = await params;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Verify the client account.
  const { data: clientAccount, error: accountError } = await supabase
    .from("client_accounts")
    .select("id, business_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (accountError) {
    console.error("Client account fetch error:", accountError);

    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-5xl rounded-2xl border border-red-200 bg-white p-6">
          <h1 className="font-bold text-red-700">
            Unable to load your client account
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Please refresh the page or contact your project administrator.
          </p>
        </div>
      </main>
    );
  }

  if (!clientAccount) {
    redirect("/client/dashboard");
  }

  // Only the assigned client can access this project.
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, title, summary, status, start_date, target_date")
    .eq("id", id)
    .eq("client_user_id", user.id)
    .maybeSingle();

  if (projectError) {
    console.error("Client project fetch error:", projectError);

    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-5xl rounded-2xl border border-red-200 bg-white p-6">
          <h1 className="font-bold text-red-700">
            Unable to load project details
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Please refresh the page or contact your project administrator.
          </p>
        </div>
      </main>
    );
  }

  if (!project) {
    notFound();
  }

  // Fetch feedback submitted by the logged-in client.
  const {
    data: savedFeedback,
    error: feedbackError,
  } = await supabase
    .from("project_feedback")
    .select("rating, feedback")
    .eq("project_id", project.id)
    .eq("client_user_id", user.id)
    .maybeSingle();

  if (feedbackError) {
    console.error("Client project feedback fetch error:", feedbackError);
  }

  // Fetch only milestones marked as visible to the client.
  const { data: milestones, error: milestoneError } = await supabase
    .from("milestones")
    .select("id, title, description, target_date, status, sort_order")
    .eq("project_id", project.id)
    .eq("is_client_visible", true)
    .order("sort_order", { ascending: true });

  if (milestoneError) {
    console.error("Client milestone fetch error:", milestoneError);
  }

  const milestoneList = milestones ?? [];

  const completedCount = milestoneList.filter(
    (milestone) =>
      milestone.status === "completed" || milestone.status === "done"
  ).length;

  const progress =
    milestoneList.length > 0
      ? Math.round((completedCount / milestoneList.length) * 100)
      : 0;

  // Fetch only tasks explicitly marked as client-visible.
  const { data: tasks, error: taskError } = await supabase
    .from("tasks")
    .select("id, title, description, status, priority, due_date, visibility")
    .eq("project_id", project.id)
    .eq("visibility", "client")
    .order("created_at", { ascending: false });

  if (taskError) {
    console.error("Client task fetch error:", taskError);
  }

  const taskList = tasks ?? [];

  // Fetch only comments explicitly shared with the client.
  const { data: comments, error: commentError } = await supabase
    .from("comments")
    .select("id, body, author_user_id, created_at")
    .eq("project_id", project.id)
    .eq("visibility", "client")
    .order("created_at", { ascending: true });

  if (commentError) {
    console.error("Client comments fetch error:", commentError);
  }

  const commentList = comments ?? [];

  // Fetch author names from profiles.
  const authorIds = [
    ...new Set(
      commentList
        .map((comment) => comment.author_user_id)
        .filter((authorId): authorId is string => Boolean(authorId))
    ),
  ];

  let authorProfiles: {
    id: string;
    full_name: string | null;
  }[] = [];

  if (authorIds.length > 0) {
    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", authorIds);

    if (profileError) {
      console.error("Comment author profiles fetch error:", profileError);
    } else {
      authorProfiles = profiles ?? [];
    }
  }

  const authorMap = new Map(
    authorProfiles.map((profile) => [profile.id, profile.full_name])
  );

  // Fetch only client-visible project files.
  const { data: projectFiles, error: projectFilesError } = await supabase
    .from("project_files")
    .select(
      "id, storage_path, original_name, mime_type, size_bytes, created_at"
    )
    .eq("project_id", project.id)
    .eq("visibility", "client")
    .order("created_at", { ascending: false });

  if (projectFilesError) {
    console.error("Client project files fetch error:", projectFilesError);
  }

  const fileList = await Promise.all(
    (projectFiles ?? []).map(async (file) => {
      const { data, error } = await supabase.storage
        .from("project-files")
        .createSignedUrl(file.storage_path, 60, {
          download: file.original_name,
        });

      if (error) {
        console.error("Project file download URL error:", error);
      }

      return {
        ...file,
        signedUrl: data?.signedUrl ?? null,
      };
    })
  );

  const organizationName =
    clientAccount.business_name || "Client Workspace";

  const fullName =
    user.user_metadata?.full_name || user.email || "Client";

  return (
    <ClientDashboardShell
      organizationName={organizationName}
      fullName={fullName}
      signOutAction={signOutAction}
    >
      <div className="w-full max-w-none px-2 py-7 sm:px-4 lg:px-5">
        <Link
          href="/client/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition hover:text-violet-800"
        >
          <ArrowLeft size={18} />
          Back to Client Portal
        </Link>

        {/* Project Overview */}
        <header className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                <FolderKanban size={24} className="text-violet-600" />
              </div>

              <div>
                <p className="text-sm font-medium text-violet-600">
                  Project Details
                </p>

                <h1 className="mt-1 text-2xl font-bold text-slate-900">
                  {project.title}
                </h1>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
                project.status
              )}`}
            >
              {getStatusLabel(project.status)}
            </span>
          </div>

          <p className="mt-6 text-sm leading-7 text-slate-600">
            {project.summary || "No project description available."}
          </p>

          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <div className="flex items-center gap-3">
              <CalendarDays size={19} className="text-slate-400" />

              <div>
                <p className="text-xs text-slate-500">Start Date</p>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(project.start_date)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock3 size={19} className="text-slate-400" />

              <div>
                <p className="text-xs text-slate-500">Target Date</p>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(project.target_date)}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Project Progress */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Project Progress
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Based on client-visible completed milestones.
              </p>
            </div>

            <span className="text-2xl font-bold text-violet-700">
              {progress}%
            </span>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-3 text-xs text-slate-500">
            {completedCount} of {milestoneList.length} visible milestones completed
          </p>
        </section>

        {/* Project Milestones */}
        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Project Milestones
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Track the important stages of your project.
            </p>
          </div>

          {milestoneError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Milestones could not be loaded. Please contact your agency
              administrator.
            </div>
          ) : milestoneList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Flag size={32} className="mx-auto text-slate-400" />

              <h3 className="mt-4 font-semibold text-slate-800">
                No visible milestones yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Client-visible milestones will appear here when your agency
                shares them.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {milestoneList.map((milestone) => {
                const isCompleted =
                  milestone.status === "completed" ||
                  milestone.status === "done";

                return (
                  <article
                    key={milestone.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      {isCompleted ? (
                        <CheckCircle2
                          size={21}
                          className="mt-0.5 shrink-0 text-emerald-600"
                        />
                      ) : (
                        <Circle
                          size={21}
                          className="mt-0.5 shrink-0 text-slate-400"
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-semibold text-slate-900">
                            {milestone.title}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                              milestone.status
                            )}`}
                          >
                            {getStatusLabel(milestone.status)}
                          </span>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          {milestone.description ||
                            "No additional description."}
                        </p>

                        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                          <CalendarDays size={15} />
                          Target: {formatDate(milestone.target_date)}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Client-visible Tasks */}
        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Project Tasks
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Tasks shared with you by your agency.
            </p>
          </div>

          {taskError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                <AlertCircle size={18} />
                Tasks could not be loaded.
              </div>

              <p className="mt-2 text-sm text-red-600">
                Please contact your agency administrator.
              </p>
            </div>
          ) : taskList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <ListTodo size={34} className="mx-auto text-slate-400" />

              <h3 className="mt-4 font-semibold text-slate-800">
                No client-visible tasks yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Tasks shared by your agency will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {taskList.map((task) => {
                const isCompleted = task.status === "done";

                return (
                  <article
                    key={task.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      {isCompleted ? (
                        <CheckCircle2
                          size={21}
                          className="mt-0.5 shrink-0 text-emerald-600"
                        />
                      ) : (
                        <Circle
                          size={21}
                          className="mt-0.5 shrink-0 text-slate-400"
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <h3 className="font-semibold text-slate-900">
                            {task.title}
                          </h3>

                          <div className="flex flex-wrap gap-2">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                                task.status
                              )}`}
                            >
                              {getStatusLabel(task.status)}
                            </span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(
                                task.priority
                              )}`}
                            >
                              {getStatusLabel(task.priority)}
                            </span>
                          </div>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          {task.description ||
                            "No task description available."}
                        </p>

                        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                          <CalendarDays size={15} />
                          Due date: {formatDate(task.due_date)}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Client-visible Comments */}
        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Project Updates & Comments
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Updates and messages shared with you by your agency.
            </p>
          </div>

          {commentError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                <AlertCircle size={18} />
                Comments could not be loaded.
              </div>

              <p className="mt-2 text-sm text-red-600">
                Please contact your agency administrator.
              </p>
            </div>
          ) : commentList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <MessageSquareText
                size={34}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-4 font-semibold text-slate-800">
                No shared updates yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Comments and updates shared by your agency will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {commentList.map((comment) => {
                const authorName = comment.author_user_id
                  ? authorMap.get(comment.author_user_id)
                  : null;

                return (
                  <article
                    key={comment.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-50">
                        <MessageSquareText
                          size={18}
                          className="text-violet-600"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {authorName || "Project Team"}
                          </p>

                          <span className="text-xs text-slate-400">
                            {formatDateTime(comment.created_at)}
                          </span>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                          {comment.body}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Client-visible Project Files */}
        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Project Files & Documents
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Documents and files shared with you by your agency.
            </p>
          </div>

          {projectFilesError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Project files could not be loaded. Please contact your agency.
            </div>
          ) : fileList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <FileText size={34} className="mx-auto text-slate-400" />

              <h3 className="mt-4 font-semibold text-slate-800">
                No shared files yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Files shared by your agency will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {fileList.map((file) => (
                <article
                  key={file.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                      <FileText size={21} className="text-violet-600" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-all text-sm font-semibold text-slate-900">
                        {file.original_name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {formatFileSize(file.size_bytes)} ·{" "}
                        {formatDate(file.created_at?.slice(0, 10) ?? null)}
                      </p>
                    </div>
                  </div>

                  {file.signedUrl ? (
                    <a
                      href={file.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700"
                    >
                      <Download size={16} />
                      Download
                    </a>
                  ) : (
                    <span className="text-xs font-medium text-red-600">
                      Download unavailable
                    </span>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Client Project Feedback */}
        <section className="mt-8">
          {feedbackError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Project feedback could not be loaded. Please refresh the page.
            </div>
          ) : (
            <FeedbackForm
              projectId={project.id}
              initialRating={savedFeedback?.rating ?? null}
              initialFeedback={savedFeedback?.feedback ?? ""}
            />
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          BRIEFORA AI · Client Portal
        </footer>
      </div>
    </ClientDashboardShell>
  );
}
