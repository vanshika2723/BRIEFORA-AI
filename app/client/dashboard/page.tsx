
import NotificationReadButton from "./notification-read-button";
import MarkAllReadButton from "./mark-all-read-button";
import ClientDashboardShell from "../client-dashboard-shell";

import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import {
  BriefcaseBusiness,
  CalendarDays,
  FolderKanban,
  Building2,
  Clock3,
  CheckCircle2,
  FileText,
  AlertCircle,
  Bell,
  BellRing,
  ArrowRight,
  Clock,
  Sparkles,
  CircleDot,
  TrendingUp,
  Layers3,
} from "lucide-react";

export const instant = false;

type Notification = {
  id: string;
  recipient_user_id: string;
  project_id: string | null;
  type: string;
  title: string;
  read_at: string | null;
  created_at: string;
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
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusStyle(status: string) {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";
    case "active":
      return "bg-blue-50 text-blue-700 ring-1 ring-blue-100";
    case "on_hold":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";
    case "archived":
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
    default:
      return "bg-violet-50 text-violet-700 ring-1 ring-violet-100";
  }
}

function getStatusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function getNotificationIcon(type: string) {
  switch (type) {
    case "project_status_updated":
      return <FolderKanban size={19} />;

    case "milestone_completed":
    case "task_completed":
      return <CheckCircle2 size={19} />;

    case "client_comment_added":
      return <BellRing size={19} />;

    case "client_file_uploaded":
      return <FileText size={19} />;

    default:
      return <Bell size={19} />;
  }
}

async function signOutAction(_formData: FormData) {
  "use server";

  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/login");
}

export default async function ClientDashboardPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: clientAccounts, error: accountError } = await supabase
    .from("client_accounts")
    .select("id, organization_id, business_name, contact_email")
    .eq("user_id", user.id);

  if (accountError) {
    console.error("Client account fetch error:", accountError);

    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-6xl rounded-2xl border border-red-200 bg-white p-6">
          <h1 className="text-lg font-bold text-slate-900">
            Unable to load your client account
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Please refresh the page or contact your project administrator.
          </p>
        </div>
      </main>
    );
  }

  if (!clientAccounts || clientAccounts.length === 0) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50">
            <Building2 className="text-violet-600" size={26} />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Client account not found
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your login is successful, but no client account is linked to this
            email yet. Please contact your agency administrator.
          </p>

          <Link
            href="/"
            className="mt-6 inline-block text-sm font-semibold text-violet-600 hover:text-violet-700"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const { data: projects, error: projectError } = await supabase
    .from("projects")
    .select(
      "id, title, summary, status, start_date, target_date, organization_id"
    )
    .eq("client_user_id", user.id)
    .order("created_at", { ascending: false });

  if (projectError) {
    console.error("Client projects fetch error:", projectError);
  }

  const projectList = projects ?? [];

  const activeCount = projectList.filter(
    (project) => project.status === "active"
  ).length;

  const completedCount = projectList.filter(
    (project) => project.status === "completed"
  ).length;

  const onHoldCount = projectList.filter(
    (project) => project.status === "on_hold"
  ).length;

  const { data: notifications, error: notificationError } = await supabase
    .from("notifications")
    .select(
      "id, recipient_user_id, project_id, type, title, read_at, created_at"
    )
    .eq("recipient_user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (notificationError) {
    console.error("Client notifications fetch error:", notificationError);
  }

  const notificationList = (notifications ?? []) as Notification[];

  const unreadCount = notificationList.filter(
    (notification) => !notification.read_at
  ).length;

  const assignedProjectIds = new Set(
    projectList.map((project) => project.id)
  );

  const firstAccount = clientAccounts[0];

  const displayName =
    firstAccount.business_name ||
    user.user_metadata?.full_name ||
    user.email ||
    "Client";

  const organizationName =
    firstAccount.business_name || "Client Workspace";

  const fullName =
    user.user_metadata?.full_name ||
    user.email ||
    "Client";

  return (
    <ClientDashboardShell
      organizationName={organizationName}
      fullName={fullName}
      signOutAction={signOutAction}
    >
      <div className="w-full max-w-none px-2 py-7 sm:px-4 lg:px-5">
        {/* Header */}
        <header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-extrabold tracking-tight text-violet-700"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
                <BriefcaseBusiness size={19} />
              </span>
              BRIEFORA AI
            </Link>

            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  Client Workspace
                </span>

                <span className="flex items-center gap-1 text-xs text-emerald-600">
                  <CircleDot size={11} />
                  Account connected
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, {displayName}
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Track your projects, monitor progress and stay updated with your agency.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Building2 size={21} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-slate-400">Your organization</p>

              <p className="max-w-48 truncate text-sm font-bold text-slate-800">
                {displayName}
              </p>

              <p className="mt-0.5 text-xs text-emerald-600">
                Verified client account
              </p>
            </div>
          </div>
        </header>

        {/* Welcome Banner */}
        <section className="relative mt-7 overflow-hidden rounded-2xl border border-violet-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-violet-100/60 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-24 right-48 h-48 w-48 rounded-full bg-blue-100/50 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-violet-700">
                <Sparkles size={16} />
                Your project overview
              </div>

              <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
                Everything about your projects, in one place.
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Follow delivery progress, check important updates and stay connected
                with your agency team through your client workspace.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/70 px-4 py-3">
              <Layers3 className="text-violet-600" size={23} />

              <div>
                <p className="text-xs text-violet-600">Total assigned</p>

                <p className="text-2xl font-bold text-slate-900">
                  {projectList.length} Projects
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Summary Cards */}
        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-200">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <FolderKanban size={20} />
              </div>

              <span className="text-xs font-medium text-slate-400">
                All time
              </span>
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
              {projectList.length}
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-700">
              Total Projects
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Projects assigned to you
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Clock3 size={20} />
              </div>

              <TrendingUp size={17} className="text-blue-500" />
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
              {activeCount}
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-700">
              Active Projects
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Currently in progress
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={20} />
              </div>

              <span className="text-xs font-medium text-emerald-600">
                Completed
              </span>
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
              {completedCount}
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-700">
              Completed Projects
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Successfully delivered
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-amber-200">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Clock size={20} />
              </div>

              <span className="text-xs font-medium text-amber-600">
                On hold
              </span>
            </div>

            <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
              {onHoldCount}
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-700">
              On Hold Projects
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Temporarily paused
            </p>
          </div>
        </section>

        {/* Notifications */}
        <section className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <Bell size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Notifications
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Stay updated with your latest project activities.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {notificationList.length} Total
              </span>

              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                {unreadCount} Unread
              </span>

              {unreadCount > 0 && <MarkAllReadButton />}
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {notificationError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Notifications could not be loaded. Please refresh the page.
              </div>
            ) : notificationList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-5 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                  <Bell size={23} />
                </div>

                <h3 className="mt-3 font-semibold text-slate-800">
                  No notifications yet
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Project updates shared by your agency will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notificationList.map((notification) => {
                  const hasValidProject =
                    notification.project_id !== null &&
                    assignedProjectIds.has(notification.project_id);

                  return (
                    <article
                      key={notification.id}
                      className={`flex flex-col justify-between gap-4 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                        notification.read_at
                          ? "border-slate-100 bg-white hover:bg-slate-50"
                          : "border-violet-100 bg-violet-50/40 hover:bg-violet-50/70"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white text-violet-600 shadow-sm">
                          {getNotificationIcon(notification.type)}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="break-words text-sm font-semibold text-slate-900">
                              {notification.title}
                            </h3>

                            {!notification.read_at && (
                              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-700">
                                New
                              </span>
                            )}
                          </div>

                          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock size={13} />
                            {formatDateTime(notification.created_at)}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {notification.read_at ? "Read" : "Unread"}
                          </p>

                          {!notification.read_at && (
                            <div className="mt-3">
                              <NotificationReadButton
                                notificationId={notification.id}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {hasValidProject && (
                        <Link
                          href={`/client/projects/${notification.project_id}`}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
                        >
                          View Project
                          <ArrowRight size={14} />
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <p className="mt-4 text-xs text-slate-400">
              Showing your latest 20 notifications.
            </p>
          </div>
        </section>

        {/* Projects */}
        <section id="my-projects" className="mt-9 scroll-mt-20">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-violet-700">
                <FolderKanban size={18} />

                <span className="text-xs font-bold uppercase tracking-wider">
                  Project Management
                </span>
              </div>

              <h2 className="mt-2 text-xl font-bold text-slate-900">
                My Projects
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and track projects assigned to your client account.
              </p>
            </div>

            <span className="w-fit rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
              {projectList.length} Projects
            </span>
          </div>

          {projectError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                <AlertCircle size={18} />
                Projects could not be loaded.
              </div>

              <p className="mt-2 text-sm text-red-600">
                Please contact your agency administrator.
              </p>
            </div>
          ) : projectList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <FolderKanban size={27} />
              </div>

              <h3 className="mt-4 font-semibold text-slate-800">
                No projects assigned yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your assigned projects will appear here when your agency links
                them to your client account.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {projectList.map((project) => (
                <Link
                  href={`/client/projects/${project.id}`}
                  key={project.id}
                  className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-100">
                        <BriefcaseBusiness size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-base font-bold text-slate-900 transition group-hover:text-violet-700">
                          {project.title}
                        </h3>

                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
                          {project.summary || "No project description available."}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                        project.status
                      )}`}
                    >
                      {getStatusLabel(project.status)}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <CalendarDays size={17} className="shrink-0 text-slate-400" />

                      <span>
                        <span className="text-xs text-slate-400">
                          Start date
                        </span>

                        <br />

                        <span className="font-medium text-slate-700">
                          {formatDate(project.start_date)}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <CalendarDays size={17} className="shrink-0 text-slate-400" />

                      <span>
                        <span className="text-xs text-slate-400">
                          Target date
                        </span>

                        <br />

                        <span className="font-medium text-slate-700">
                          {formatDate(project.target_date)}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-xs font-medium text-slate-400">
                      View project details
                    </span>

                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 transition group-hover:gap-3">
                      Open Project
                      <ArrowRight size={16} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-slate-200 py-6 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} BRIEFORA AI. All rights reserved.
          </p>

          <p className="font-medium">
            Client Workspace · Secure Project Access
          </p>
        </footer>
      </div>
    </ClientDashboardShell>
  );
}
