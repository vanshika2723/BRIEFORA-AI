
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  ClipboardList,
  FolderKanban,
  CalendarDays,
  Building2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { Suspense } from "react";

type ProjectRequest = {
  id: string;
  reference_code: string;
  title: string;
  project_type: string | null;
  status: string;
  submitted_at: string;
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function getStatusStyle(status: string) {
  const styles: Record<string, string> = {
    new: "bg-blue-50 text-blue-700 border-blue-200",
    analysing: "bg-violet-50 text-violet-700 border-violet-200",
    needs_clarification: "bg-amber-50 text-amber-700 border-amber-200",
    in_review: "bg-indigo-50 text-indigo-700 border-indigo-200",
    approved: "bg-green-50 text-green-700 border-green-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };

  return (
    styles[status] ||
    "bg-slate-100 text-slate-700 border-slate-200"
  );
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

async function ProjectRequestsContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: memberships, error: membershipError } =
    await supabase
      .from("memberships")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1);

  if (membershipError) {
    console.error("Request membership error:", membershipError);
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
            Create or join an organization to view project requests.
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

  const { data: requests, error: requestsError } = await supabase
    .from("project_requests")
    .select(
      "id, reference_code, title, project_type, status, submitted_at"
    )
    .eq("organization_id", membership.organization_id)
    .order("submitted_at", { ascending: false });

  if (requestsError) {
    console.error("Project requests fetch error:", requestsError);
  }

  const projectRequests = (requests || []) as ProjectRequest[];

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
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
              <ClipboardList size={18} />
              WORKSPACE MANAGEMENT
            </div>

            <h1 className="mt-3 text-3xl font-bold text-slate-900">
              Project Requests
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              View and manage project briefs submitted to your organization.
            </p>
          </div>

          <Link
            href="/start-project"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <FolderKanban size={18} />
            New Request
          </Link>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              Total Requests
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {projectRequests.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">
              New Requests
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {projectRequests.filter((request) => request.status === "new").length}
            </p>
          </div>
        </div>

        {requestsError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-red-800">
              <AlertCircle size={19} />
              Unable to load project requests
            </div>
            <p className="mt-2 text-sm text-red-700">
              {requestsError.message}
            </p>
            <p className="mt-1 text-xs text-red-600">
              Error code: {requestsError.code}
            </p>
          </div>
        ) : projectRequests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <ClipboardList size={27} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-slate-900">
              No project requests yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Submitted project briefs will appear here when they are available to your organization.
            </p>

            <Link
              href="/start-project"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <FolderKanban size={17} />
              Create Request
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="font-bold text-slate-900">
                All Requests
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest submitted requests appear first.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {projectRequests.map((request) => (
                <Link
                  key={request.id}
                  href={`/app/requests/${request.id}`}
                  className="group flex flex-col gap-4 px-6 py-5 transition hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900 group-hover:text-blue-700">
                        {request.title}
                      </h3>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(request.status)}`}
                      >
                        {formatStatus(request.status)}
                      </span>
                    </div>

                    <p className="mt-2 break-all text-xs font-medium text-blue-600">
                      {request.reference_code}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <FolderKanban size={14} />
                        {request.project_type || "Not specified"}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        {formatDate(request.submitted_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-400 sm:justify-end">
                    <span className="flex items-center gap-2">
                      <Building2 size={17} />
                      Organization Request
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

export default function ProjectRequestsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm font-medium text-slate-600">
            Loading project requests...
          </p>
        </main>
      }
    >
      <ProjectRequestsContent />
    </Suspense>
  );
}
