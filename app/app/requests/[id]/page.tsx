import ConvertProjectButton from "./convert-project-button";
import AIAnalysisButton from "./ai-analysis-button";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Building2,
  Wallet,
  Globe,
  CheckCircle2,
  FileText,
  AlertCircle,
  Clock,
  UserRound,
  MessageSquare,
} from "lucide-react";

export const instant = false;

type ProjectRequest = {
  id: string;
  reference_code: string;
  title: string;
  project_type: string | null;
  status: string;
  brief_json: Record<string, unknown>;
  submitted_at: string;
};

type Review = {
  id: string;
  run_id: string;
  reviewer_id: string;
  reviewer_name: string;
  reviewer_avatar_url: string | null;
  decision: "approved" | "rejected";
  feedback: string;
  reviewed_at: string;
};

function formatStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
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

  return styles[status] || "bg-slate-100 text-slate-700 border-slate-200";
}

function getText(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  if (Array.isArray(value)) {
    return value.length ? value.map(String).join(", ") : "Not provided";
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function DetailCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: unknown;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className="text-blue-600">{icon}</span>
        {title}
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
        {getText(value)}
      </p>
    </div>
  );
}

function ReviewerAvatar({
  name,
  avatarUrl,
}: {
  name: string;
  avatarUrl: string | null;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-blue-50 text-sm font-bold text-blue-700">
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={`${name} profile`}
          className="h-full w-full object-cover"
        />
      ) : (
        initials || <UserRound size={19} />
      )}
    </div>
  );
}

export default async function ProjectRequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error("Membership lookup error:", membershipError);

    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          Unable to verify your organization membership.
        </div>
      </main>
    );
  }

  if (!membership) {
    redirect("/app/dashboard");
  }

  const { data: request, error: requestError } = await supabase
    .from("project_requests")
    .select(
      "id, reference_code, title, project_type, status, brief_json, submitted_at"
    )
    .eq("id", id)
    .eq("organization_id", membership.organization_id)
    .maybeSingle();

  if (requestError) {
    console.error("Request details fetch error:", requestError);

    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-center gap-2 font-semibold text-red-800">
            <AlertCircle size={19} />
            Unable to load request details
          </div>

          <p className="mt-2 text-sm text-red-700">
            {requestError.message}
          </p>
        </div>
      </main>
    );
  }

  if (!request) {
    notFound();
  }

  const projectRequest = request as ProjectRequest;
  const brief = projectRequest.brief_json || {};

  // Fetch reviewer details through the secure database function.
  const { data: reviewData, error: reviewError } = await supabase.rpc(
    "get_brief_ai_review_history",
    {
      p_request_id: projectRequest.id,
    }
  );

  if (reviewError) {
    console.error("Review history fetch error:", reviewError);
  }

  const reviews = (reviewData || []) as Review[];
  const submittedDate = formatDate(projectRequest.submitted_at);

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link
            href="/app/requests"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Back to Requests
          </Link>

          <span className="text-lg font-bold text-slate-900">
            BRIEFORA <span className="text-blue-600">AI</span>
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
            <ClipboardList size={18} />
            PROJECT REQUEST DETAILS
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                {projectRequest.title}
              </h1>

              <p className="mt-2 break-all text-sm font-medium text-blue-600">
                {projectRequest.reference_code}
              </p>
            </div>

            <span
              className={`w-fit rounded-full border px-4 py-2 text-sm font-semibold ${getStatusStyle(projectRequest.status)}`}
            >
              {formatStatus(projectRequest.status)}
            </span>
          </div>
        </div>

        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Building2 size={17} />
              Project Type
            </div>

            <p className="mt-2 font-semibold text-slate-900">
              {projectRequest.project_type || "Not specified"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays size={17} />
              Submitted On
            </div>

            <p className="mt-2 font-semibold text-slate-900">
              {submittedDate}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <CheckCircle2 size={17} />
              Current Status
            </div>

            <p className="mt-2 font-semibold text-slate-900">
              {formatStatus(projectRequest.status)}
            </p>
          </div>
        </div>

        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Submitted Project Brief
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Complete requirements and information provided in the intake form.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <DetailCard
            title="Problem Statement"
            value={brief.problem}
            icon={<FileText size={18} />}
          />

          <DetailCard
            title="Business / Company"
            value={brief.business}
            icon={<Building2 size={18} />}
          />

          <DetailCard
            title="Target Audience"
            value={brief.audience}
            icon={<Globe size={18} />}
          />

          <DetailCard
            title="Project Objectives"
            value={brief.objectives}
            icon={<CheckCircle2 size={18} />}
          />

          <DetailCard
            title="Required Features"
            value={brief.features}
            icon={<ClipboardList size={18} />}
          />

          <DetailCard
            title="Integrations"
            value={brief.integrations}
            icon={<Globe size={18} />}
          />

          <DetailCard
            title="Technical Constraints"
            value={brief.constraints}
            icon={<AlertCircle size={18} />}
          />

          <DetailCard
            title="Preferred Deadline"
            value={brief.deadline}
            icon={<CalendarDays size={18} />}
          />

          <DetailCard
            title="Budget Range"
            value={brief.budget}
            icon={<Wallet size={18} />}
          />

          <DetailCard
            title="Reference Websites"
            value={brief.references}
            icon={<Globe size={18} />}
          />
        </div>

        {/* AI Brief Analysis */}
        <div className="mt-8">
          <AIAnalysisButton requestId={projectRequest.id} />
        </div>
{/* Project Conversion */}
{projectRequest.status === "approved" && (
  <section className="mt-8 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Ready to Start This Project?
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Convert this approved request into a project workspace.
        </p>
      </div>

      <ConvertProjectButton requestId={projectRequest.id} />
    </div>
  </section>
)}
        {/* Human Review History */}
        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Clock size={21} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Human Review History
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Saved approval and rejection decisions for this request.
              </p>
            </div>
          </div>

          {reviewError ? (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Unable to load review history. Please check your database
              function permissions and try again.
            </div>
          ) : reviews.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
              <MessageSquare size={27} className="mx-auto text-slate-400" />

              <p className="mt-3 font-semibold text-slate-700">
                No review history yet
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Approved or rejected AI analyses will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <span
                      className={`w-fit rounded-full border px-3 py-1.5 text-xs font-bold ${
                        review.decision === "approved"
                          ? "border-green-200 bg-green-50 text-green-700"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                    >
                      {formatStatus(review.decision)}
                    </span>

                    <span className="flex items-center gap-2 text-xs text-slate-500">
                      <Clock size={14} />
                      {formatDate(review.reviewed_at)}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-3">
                    <ReviewerAvatar
                      name={review.reviewer_name || "Unknown Reviewer"}
                      avatarUrl={review.reviewer_avatar_url}
                    />

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {review.reviewer_name || "Unknown Reviewer"}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        Project reviewer
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      AI Analysis ID
                    </p>

                    <p className="mt-1 break-all text-xs text-slate-500">
                      {review.run_id}
                    </p>
                  </div>

                  {review.feedback ? (
                    <div className="mt-4 rounded-lg bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <MessageSquare size={16} />
                        Reviewer Feedback
                      </div>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {review.feedback}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm italic text-slate-400">
                      No feedback provided.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/app/requests"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft size={17} />
            All Requests
          </Link>
        </div>
      </section>
    </main>
  );
}
