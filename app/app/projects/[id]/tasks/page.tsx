
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import TaskActions from "./task-actions";
import TaskComments from "./task-comments";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  ListTodo,
  Plus,
  UserRound,
  AlertCircle,
} from "lucide-react";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

type Task = {
  id: string;
  project_id: string;
  milestone_id: string | null;
  title: string;
  description: string | null;
  assignee_user_id: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  visibility: string;
  created_at: string;
  updated_at: string;
};

type AssigneeProfile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

type CommentRow = {
  id: string;
  task_id: string;
  body: string;
  visibility: string;
  author_user_id: string;
  created_at: string;
};

type TaskCommentItem = {
  id: string;
  body: string;
  visibility: string;
  author_user_id: string;
  created_at: string;
  author_name: string;
};

function formatDate(date: string | null) {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function statusStyle(status: string) {
  switch (status) {
    case "done":
      return "bg-emerald-50 text-emerald-700";
    case "in_progress":
      return "bg-blue-50 text-blue-700";
    case "in_review":
      return "bg-violet-50 text-violet-700";
    case "todo":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function priorityStyle(priority: string) {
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

export default async function ProjectTasksPage({ params }: Props) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, title, organization_id")
    .eq("id", id)
    .maybeSingle();

  if (projectError) {
    console.error("Task project fetch error:", projectError);
  }

  if (!project) notFound();

  // Check whether the current user is an active organization member.
  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (membershipError) {
    console.error("Task comments membership fetch error:", membershipError);
  }

  const canComment = !!membership && !membershipError;

  const { data: tasks, error } = await supabase
    .from("tasks")
    .select(
      "id, project_id, milestone_id, title, description, assignee_user_id, status, priority, due_date, visibility, created_at, updated_at"
    )
    .eq("project_id", id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Project tasks fetch error:", error);
  }

  const items = (tasks ?? []) as Task[];
  const taskIds = items.map((task) => task.id);

  // Fetch profile details for assigned team members.
  const assigneeIds = [
    ...new Set(
      items
        .map((task) => task.assignee_user_id)
        .filter((userId): userId is string => !!userId)
    ),
  ];

  let assigneeMap = new Map<string, AssigneeProfile>();

  if (assigneeIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", assigneeIds);

    if (profilesError) {
      console.error("Task assignee profiles fetch error:", profilesError);
    }

    assigneeMap = new Map(
      ((profiles ?? []) as AssigneeProfile[]).map((profile) => [
        profile.id,
        profile,
      ])
    );
  }

  // Fetch comments. Existing RLS policy controls which comments each user sees.
  let commentMap = new Map<string, TaskCommentItem[]>();

  if (taskIds.length > 0) {
    const { data: comments, error: commentsError } = await supabase
      .from("comments")
      .select("id, task_id, body, visibility, author_user_id, created_at")
      .eq("project_id", id)
      .in("task_id", taskIds)
      .order("created_at", { ascending: true });

    if (commentsError) {
      console.error("Task comments fetch error:", commentsError);
    } else {
      const commentRows = (comments ?? []) as CommentRow[];

      const authorIds = [
        ...new Set(commentRows.map((comment) => comment.author_user_id)),
      ];

      let authorMap = new Map<string, string>();

      if (authorIds.length > 0) {
        const { data: authors, error: authorsError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", authorIds);

        if (authorsError) {
          console.error("Comment author profiles fetch error:", authorsError);
        }

        authorMap = new Map(
          (authors ?? []).map((author) => [
            author.id,
            author.full_name?.trim() || "Team member",
          ])
        );
      }

      commentMap = new Map();

      for (const comment of commentRows) {
        const existing = commentMap.get(comment.task_id) ?? [];

        existing.push({
          id: comment.id,
          body: comment.body,
          visibility: comment.visibility,
          author_user_id: comment.author_user_id,
          created_at: comment.created_at,
          author_name:
            authorMap.get(comment.author_user_id) || "Team member",
        });

        commentMap.set(comment.task_id, existing);
      }
    }
  }

  const completed = items.filter((task) => task.status === "done").length;
  const inProgress = items.filter(
    (task) => task.status === "in_progress"
  ).length;
  const pending = items.filter(
    (task) => ["backlog", "todo"].includes(task.status)
  ).length;

  const progress =
    items.length > 0
      ? Math.round((completed / items.length) * 100)
      : 0;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Link
          href={`/app/projects/${id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back to Project
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-violet-700">
                <ListTodo size={18} />
                Project Tasks
              </div>

              <h1 className="text-2xl font-bold text-slate-900">
                {project.title}
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage project work, priorities and deadlines.
              </p>
            </div>

            <Link
              href={`/app/projects/${id}/tasks/new`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <Plus size={17} />
              Add Task
            </Link>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Total Tasks</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {items.length}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Completed</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {completed}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-sm text-blue-700">In Progress</p>
              <p className="mt-1 text-2xl font-bold text-blue-800">
                {inProgress}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-sm text-amber-700">Pending</p>
              <p className="mt-1 text-2xl font-bold text-amber-800">
                {pending}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                Task Completion
              </span>
              <span className="text-sm font-bold text-violet-700">
                {progress}%
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-violet-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-2">
            <ListTodo size={20} className="text-violet-700" />
            <h2 className="font-semibold text-slate-900">All Tasks</h2>
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle size={18} />
                Unable to load tasks
              </div>
              <p className="mt-2">
                Please check the tasks table permissions and database policies.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
              <ListTodo size={34} className="mx-auto mb-3 text-slate-300" />
              <h3 className="font-semibold text-slate-800">
                No tasks created yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Create your first task to start managing project work.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((task) => {
                const assignee = task.assignee_user_id
                  ? assigneeMap.get(task.assignee_user_id)
                  : null;

                const assigneeName = assignee?.full_name?.trim();
                const taskComments = commentMap.get(task.id) ?? [];

                return (
                  <div key={task.id} className="py-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 gap-3">
                        <span className="mt-1 h-fit rounded-xl bg-violet-50 p-2.5 text-violet-700">
                          {task.status === "done" ? (
                            <CheckCircle2 size={20} />
                          ) : (
                            <ListTodo size={20} />
                          )}
                        </span>

                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-900">
                            {task.title}
                          </h3>

                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-500">
                            {task.description || "No description provided."}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={13} />
                              Due: {formatDate(task.due_date)}
                            </span>

                            <span className="inline-flex items-center gap-1">
                              <UserRound size={13} />
                              {task.assignee_user_id
                                ? `Assignee: ${assigneeName || "Member profile unavailable"}`
                                : "Unassigned"}
                            </span>

                            <span className="inline-flex items-center gap-1">
                              <Clock size={13} />
                              Created: {formatDate(task.created_at)}
                            </span>

                            <span>
                              {task.visibility === "client"
                                ? "Client visible"
                                : "Internal"}
                            </span>

                            {task.milestone_id && (
                              <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
                                Linked to milestone
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                        <span
                          className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${priorityStyle(
                            task.priority
                          )}`}
                        >
                          {formatLabel(task.priority)}
                        </span>

                        <span
                          className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                            task.status
                          )}`}
                        >
                          {formatLabel(task.status)}
                        </span>

                        <TaskActions projectId={id} taskId={task.id} />
                      </div>
                    </div>

                    <TaskComments
                      projectId={id}
                      taskId={task.id}
                      comments={taskComments}
                      canComment={canComment}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
