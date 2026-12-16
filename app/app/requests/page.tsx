
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  FolderKanban,
  CalendarDays,
  Building2,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import { Suspense } from "react";

type Project = {
  id: string;
  title: string;
  summary: string | null;
  status: string;
  start_date: string | null;
  target_date: string | null;
  created_at: string;
};

function formatDate(date: string | null) {
  if (!date) return "Not scheduled";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function getStatusStyle(status: string) {
  const styles: Record<string, string> = {
    planning: "bg-blue-50 text-blue-700 border-blue-200",
    active: "bg-green-50 text-green-700 border-green-200",
    on_hold: "bg-amber-50 text-amber-700 border-amber-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    archived: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return styles[status] || "bg-slate-100 text-slate-700 border-slate-200";
}

async function ProjectsContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("memberships")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1);

  if (membershipError) {
    console.error("Projects membership error:", membershipError);
  }

  const membership = memberships?.[0];

  if (!membership) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-4xl rounded-xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="font-semibold text-amber-900">
            No active organization found
          </h2>

          <p className="mt-2 text-sm text-amber-800">
            Create or join an organization to view projects.
          </p>

          <Link
            href="/app/dashboard"
            className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:underline"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const { data: projects, error: projectsError } = await supabase
    .from("projects")
    .select(
      "id, title, summary, status, start_date, target_date, created_at"
    )
    .eq("organization_id", membership.organization_id)
    .order("created_at", { ascending: false });

  if (projectsError) {
    console.error("Projects fetch error:", projectsError);
  }

  const projectList = (projects || []) as Project[];

  const activeCount = projectList.filter(
    (project) => project.status === "active"
  ).length;

  const planningCount = projectList.filter(
    (project) => project.status === "planning"
  ).length;

  const completedCount = projectList.filter(
    (project) => project.status === "completed"
  ).length;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link
            href="/app/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Dashboard
          </Link>

          <span className="text-lg font-bold text-slate-900">
            BRIEFORA <span className="text-blue-600">AI</span>
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
            <FolderKanban size={18} />
            WORKSPACE MANAGEMENT
          </div>

          <h1 className="mt-3 text-3xl font-bold text-slate-900">
            Projects
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track and manage projects created from your approved project requests.
          </p>
        </div>

        <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Projects</p>
              <FolderKanban size={19} className="text-blue-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {projectList.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Active Projects</p>
              <CheckCircle2 size={19} className="text-green-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-green-600">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">In Planning</p>
              <Clock3 size={19} className="text-blue-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-600">
              {planningCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Completed</p>
              <CheckCircle2 size={19} className="text-emerald-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-emerald-600">
              {completedCount}
            </p>
          </div>
        </div>

        {projectsError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-red-800">
              <AlertCircle size={19} />
              Unable to load projects
            </div>

            <p className="mt-2 text-sm text-red-700">
              {projectsError.message}
            </p>

            <p className="mt-1 text-xs text-red-600">
              Error code: {projectsError.code}
            </p>
          </div>
        ) : projectList.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <FolderKanban size={27} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-slate-900">
              No projects yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Projects will appear here after approved project requests are converted into projects.
            </p>

            <Link
              href="/app/requests"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <FolderKanban size={17} />
              View Project Requests
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="font-bold text-slate-900">
                All Projects
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Recently created projects appear first.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {projectList.map((project) => (
                <Link
                  key={project.id}
                  href={`/app/projects/${project.id}`}
                  className="group flex flex-col gap-4 px-6 py-5 transition hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900 group-hover:text-blue-700">
                        {project.title}
                      </h3>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(project.status)}`}
                      >
                        {formatStatus(project.status)}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                      {project.summary || "No project summary available."}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        Start: {formatDate(project.start_date)}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        Target: {formatDate(project.target_date)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-400 sm:justify-end">
                    <span className="flex items-center gap-2">
                      <Building2 size={17} />
                      Project Workspace
                    </span>

                    <ArrowRight
                      size={18}
                      className="shrink-0 transition group-hover:translate-x-1 group-hover:text-blue-600"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm font-medium text-slate-600">
            Loading projects...
          </p>
        </main>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
