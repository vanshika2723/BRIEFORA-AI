
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import {
  BriefcaseBusiness,
  Building2,
  LayoutDashboard,
  ClipboardList,
  Users,
  Plus,
  ArrowUpRight,
  FolderKanban,
  Sparkles,
  Clock3,
  Bell,
  Star,
  MessageSquareText,
  CheckCircle2,
  CircleAlert,
  Activity,
} from "lucide-react";

import OrganizationForm from "./organization-form";
import {
  MarkNotificationReadButton,
  MarkAllNotificationsReadButton,
} from "./notification-actions";

type ProjectRequest = {
  id: string;
  title: string | null;
  status: string | null;
  submitted_at: string | null;
};

type AgencyNotification = {
  id: string;
  project_id: string | null;
  type: string;
  title: string;
  read_at: string | null;
  created_at: string;
};

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function statusStyle(status: string | null) {
  switch (status?.toLowerCase()) {
    case "approved":
    case "completed":
    case "converted":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";

    case "pending":
    case "submitted":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";

    case "rejected":
    case "cancelled":
      return "bg-red-50 text-red-700 ring-1 ring-red-100";

    case "new":
      return "bg-blue-50 text-blue-700 ring-1 ring-blue-100";

    case "analysing":
      return "bg-violet-50 text-violet-700 ring-1 ring-violet-100";

    case "in_review":
      return "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100";

    case "needs_clarification":
      return "bg-orange-50 text-orange-700 ring-1 ring-orange-100";

    default:
      return "bg-slate-100 text-slate-700 ring-1 ring-slate-200";
  }
}

function formatStatus(status: string | null) {
  if (!status) return "Unknown";

  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

async function DashboardContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const fullName =
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "User";

  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("memberships")
    .select("organization_id, role, status")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error("Membership error:", membershipError);
    return <ErrorMessage message="Unable to load your workspace." />;
  }

  // Organization Setup
  if (!membership) {
    return (
      <main className="min-h-screen bg-slate-50 px-5 py-10 sm:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-200">
                <BriefcaseBusiness size={25} />
              </div>

              <span className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                BRIEFORA AI
              </span>
            </div>

            <div className="hidden h-9 w-px bg-slate-300 sm:block" />

            <h1 className="text-xl font-bold tracking-tight text-slate-800 sm:text-2xl">
              Set up your workspace
            </h1>
          </div>

          <OrganizationForm />
        </div>
      </main>
    );
  }

  // Organization Details
  const {
    data: organization,
    error: organizationError,
  } = await supabase
    .from("organizations")
    .select("name, slug")
    .eq("id", membership.organization_id)
    .maybeSingle();

  if (organizationError || !organization) {
    console.error("Organization error:", organizationError);

    return (
      <ErrorMessage message="Unable to load organization details." />
    );
  }

  const organizationId = membership.organization_id;

  // Dashboard Data
  const [
    requestsResult,
    reviewRequestsResult,
    membersResult,
    notificationsResult,
    projectsResult,
  ] = await Promise.all([
    supabase
      .from("project_requests")
      .select("id, title, status, submitted_at", {
        count: "exact",
      })
      .eq("organization_id", organizationId)
      .order("submitted_at", { ascending: false })
      .limit(5),

    supabase
      .from("project_requests")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .in("status", ["new", "analysing", "in_review"]),

    supabase
      .from("memberships")
      .select("user_id", {
        count: "exact",
        head: true,
      })
      .eq("organization_id", organizationId)
      .eq("status", "active"),

    supabase
      .from("notifications")
      .select(
        "id, project_id, type, title, read_at, created_at"
      )
      .eq("recipient_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),

    supabase
      .from("projects")
      .select("id, status")
      .eq("organization_id", organizationId),
  ]);

  if (requestsResult.error) {
    console.error("Requests error:", requestsResult.error);
  }

  if (reviewRequestsResult.error) {
    console.error("Requests needing review error:", reviewRequestsResult.error);
  }

  if (membersResult.error) {
    console.error("Members error:", membersResult.error);
  }

  if (projectsResult.error) {
    console.error("Projects error:", projectsResult.error);
  }

  if (notificationsResult.error) {
    console.error(
      "Agency notifications error:",
      notificationsResult.error
    );
  }

  const requests = (requestsResult.data ?? []) as ProjectRequest[];

  const notifications = (
    notificationsResult.data ?? []
  ) as AgencyNotification[];

  const projects = projectsResult.data ?? [];
  const projectIds = projects.map((project) => project.id);
  const activeProjectsCount = projects.filter(
    (project) => project.status === "active"
  ).length;

  // Use the organization's project IDs to scope task and milestone metrics.
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const sevenDaysLaterDate = new Date(`${today}T00:00:00.000Z`);
  sevenDaysLaterDate.setUTCDate(sevenDaysLaterDate.getUTCDate() + 7);
  const sevenDaysLater = sevenDaysLaterDate.toISOString().slice(0, 10);

  let overdueTasksCount: number | null = 0;
  let milestonesDueSoonCount: number | null = 0;

  if (projectIds.length > 0) {
    const [overdueTasksResult, milestonesDueSoonResult] = await Promise.all([
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .in("project_id", projectIds)
        .lt("due_date", today)
        .neq("status", "done"),

      supabase
        .from("milestones")
        .select("id", { count: "exact", head: true })
        .in("project_id", projectIds)
        .gte("target_date", today)
        .lte("target_date", sevenDaysLater)
        .neq("status", "completed"),
    ]);

    if (overdueTasksResult.error) {
      console.error("Overdue tasks error:", overdueTasksResult.error);
      overdueTasksCount = null;
    } else {
      overdueTasksCount = overdueTasksResult.count ?? 0;
    }

    if (milestonesDueSoonResult.error) {
      console.error("Milestones due soon error:", milestonesDueSoonResult.error);
      milestonesDueSoonCount = null;
    } else {
      milestonesDueSoonCount = milestonesDueSoonResult.count ?? 0;
    }
  }

  const unreadNotifications = notifications.filter(
    (notification) => !notification.read_at
  ).length;

  const stats = [
    {
      label: "Project Requests",
      value: requestsResult.error ? "—" : requestsResult.count ?? 0,
      description: "Total submitted briefs",
      icon: ClipboardList,
      style: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Active Team Members",
      value: membersResult.error ? "—" : membersResult.count ?? 0,
      description: "Members in your workspace",
      icon: Users,
      style: "bg-violet-50 text-violet-600",
    },
    {
      label: "Active Projects",
      value: projectsResult.error ? "—" : activeProjectsCount,
      description: "Projects currently in progress",
      icon: FolderKanban,
      style: "bg-sky-50 text-sky-600",
    },
    {
      label: "Overdue Tasks",
      value: overdueTasksCount === null ? "—" : overdueTasksCount,
      description: "Unfinished tasks past their due date",
      icon: CircleAlert,
      style: "bg-rose-50 text-rose-600",
    },
    {
      label: "Milestones Due Soon",
      value: milestonesDueSoonCount === null ? "—" : milestonesDueSoonCount,
      description: "Milestones due within the next 7 days",
      icon: Clock3,
      style: "bg-amber-50 text-amber-600",
    },
    {
      label: "Requests Needing Review",
      value: reviewRequestsResult.error ? "—" : reviewRequestsResult.count ?? 0,
      description: "New, analysing or in-review requests",
      icon: ClipboardList,
      style: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <LayoutDashboard size={16} />
            Workspace Overview
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {fullName}!
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Here’s what’s happening in your workspace today.
          </p>
        </div>

        <Link
          href="/start-project"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} />
          New Project
        </Link>
      </section>

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-100 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border-[35px] border-white/10" />

        <div className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-50">
            <Sparkles size={14} />
            BRIEFORA AI Workspace
          </div>

          <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
            Bring your next project to life.
          </h2>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-indigo-100 sm:text-base">
            Submit a project brief, share your requirements and
            track your requests from one organized workspace.
          </p>

          <Link
            href="/start-project"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            <Plus size={18} />
            Start New Project
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Workspace Statistics
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            A quick overview of your workspace activity.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map(({ label, value, description, icon: Icon, style }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {label}
                  </p>

                  <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    {value}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {description}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${style}`}>
                  <Icon size={23} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Bell size={20} className="text-indigo-600" />
              Notifications

              {unreadNotifications > 0 && (
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
                  {unreadNotifications} new
                </span>
              )}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Updates and feedback received from your clients.
            </p>
          </div>

          {unreadNotifications > 0 && (
            <MarkAllNotificationsReadButton />
          )}
        </div>

        {notificationsResult.error ? (
          <div className="flex items-center gap-2 p-6 text-sm text-red-600">
            <CircleAlert size={18} />
            Unable to load notifications. Please try again.
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="rounded-2xl bg-indigo-50 p-4 text-indigo-600">
              <Bell size={27} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              No notifications yet
            </h3>

            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Client feedback and project updates will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((notification) => {
              const isFeedback =
                notification.type === "client_feedback_submitted" ||
                notification.type === "client_feedback_updated";

              return (
                <div
                  key={notification.id}
                  className={`flex flex-wrap items-start justify-between gap-4 px-5 py-4 transition sm:px-6 ${
                    !notification.read_at
                      ? "bg-indigo-50/40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div
                      className={`mt-0.5 rounded-xl p-3 ${
                        isFeedback
                          ? "bg-amber-50 text-amber-600"
                          : "bg-indigo-50 text-indigo-600"
                      }`}
                    >
                      {isFeedback ? (
                        <Star size={20} />
                      ) : (
                        <MessageSquareText size={20} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </p>

                        {!notification.read_at && (
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            NEW
                          </span>
                        )}
                      </div>

                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Clock3 size={13} />
                        {formatDate(notification.created_at)}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        {notification.project_id && (
                          <Link
                            href={`/app/projects/${notification.project_id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            View Project
                            <ArrowUpRight size={14} />
                          </Link>
                        )}

                        {!notification.read_at && (
                          <MarkNotificationReadButton
                            notificationId={notification.id}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Project Requests */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <FolderKanban size={20} className="text-indigo-600" />
              Recent Project Requests
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your latest submitted briefs and their status.
            </p>
          </div>

          <Link
            href="/app/requests"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View all
            <ArrowUpRight size={16} />
          </Link>
        </div>

        {requestsResult.error ? (
          <div className="flex items-center gap-2 p-6 text-sm text-red-600">
            <CircleAlert size={18} />
            Unable to load project requests. Please try again.
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="rounded-2xl bg-indigo-50 p-4 text-indigo-600">
              <ClipboardList size={28} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              No project requests yet
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Submit your first brief to get started.
            </p>

            <Link
              href="/start-project"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Plus size={16} />
              Create project brief
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((request) => (
              <div
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 transition hover:bg-slate-50/70 sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                    <ClipboardList size={19} />
                  </div>

                  <div className="min-w-0">
                    <p className="break-words font-semibold text-slate-900">
                      {request.title || "Untitled request"}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <Clock3 size={13} />
                      {formatDate(request.submitted_at)}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(request.status)}`}
                >
                  {formatStatus(request.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Organization Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <Building2 size={22} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Current organization
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {organization.name}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {organization.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={15} />
            Workspace Active
          </div>
        </div>
      </section>

      {/* Workspace Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400">
        <p>BRIEFORA AI · Intelligent Project Workspace</p>

        <p className="flex items-center gap-1.5">
          <Activity size={14} />
          Workspace Overview
        </p>
      </div>
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
        <p className="font-semibold">{message}</p>

        <Link
          href="/login"
          className="mt-3 inline-block text-sm font-semibold underline"
        >
          Back to Login
        </Link>
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
          Loading workspace...
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
