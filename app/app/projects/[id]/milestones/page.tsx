
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  CalendarDays,
  Flag,
  Plus,
  CircleCheck,
  Clock,
  ListTodo,
} from "lucide-react";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

function formatDate(date: string | null) {
  if (!date) return "No target date";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "completed":
      return "bg-emerald-50 text-emerald-700";
    case "in_progress":
      return "bg-blue-50 text-blue-700";
    case "delayed":
      return "bg-red-50 text-red-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

export default async function ProjectMilestonesPage({ params }: Props) {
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
    console.error("Project fetch error:", projectError);
  }

  if (!project) notFound();

  const { data: milestones, error } = await supabase
    .from("milestones")
    .select(
      "id, project_id, title, description, target_date, status, is_client_visible, sort_order, created_at, updated_at"
    )
    .eq("project_id", id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Milestones fetch error:", error);
  }

  const items = milestones ?? [];
  const completed = items.filter(
    (item) => item.status.toLowerCase() === "completed"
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
                <Flag size={17} />
                Project Milestones
              </div>

              <h1 className="text-2xl font-bold text-slate-900">
                {project.title}
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Track project deliverables and important deadlines.
              </p>
            </div>

            <Link
              href={`/app/projects/${id}/milestones/new`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <Plus size={17} />
              Add Milestone
            </Link>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Total Milestones</p>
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

            <div className="rounded-xl bg-violet-50 p-4">
              <p className="text-sm text-violet-700">Overall Progress</p>
              <p className="mt-1 text-2xl font-bold text-violet-800">
                {progress}%
              </p>
            </div>
          </div>

          <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-2">
            <ListTodo size={20} className="text-violet-700" />
            <h2 className="font-semibold text-slate-900">
              All Milestones
            </h2>
          </div>

          {error ? (
            <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700">
              Unable to load milestones. Please check database permissions.
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
              <Flag className="mx-auto mb-3 text-slate-300" size={34} />
              <h3 className="font-semibold text-slate-800">
                No milestones yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Start by adding your first project milestone.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((milestone) => (
                <div
                  key={milestone.id}
                  className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 gap-4">
                    <span className="mt-1 h-fit rounded-xl bg-violet-50 p-2.5 text-violet-700">
                      {milestone.status.toLowerCase() === "completed" ? (
                        <CircleCheck size={20} />
                      ) : (
                        <Flag size={20} />
                      )}
                    </span>

                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900">
                        {milestone.title}
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        {milestone.description || "No description provided."}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={14} />
                          {formatDate(milestone.target_date)}
                        </span>

                        <span className="inline-flex items-center gap-1">
                          <Clock size={14} />
                          Updated {formatDate(milestone.updated_at)}
                        </span>

                        {milestone.is_client_visible && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
                            Client Visible
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
                      milestone.status
                    )}`}
                  >
                    {milestone.status.replace(/_/g, " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
