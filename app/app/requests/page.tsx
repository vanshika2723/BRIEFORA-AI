
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AlertCircle, ClipboardList } from "lucide-react";
import RequestsManagement from "./requests-management";

export type ProjectRequest = {
  id: string;
  reference_code: string | null;
  title: string | null;
  project_type: string | null;
  status: string | null;
  submitted_at: string | null;
};

function WorkspaceError() {
  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-red-700">
          <AlertCircle size={20} />
          <h1 className="font-bold">Unable to load workspace</h1>
        </div>

        <p className="mt-2 text-sm text-slate-500">
          Please refresh and try again.
        </p>

        <Link
          href="/app/dashboard"
          className="mt-4 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          Back to Dashboard
        </Link>
      </div>
    </main>
  );
}

async function ProjectRequestsContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error("Membership error:", membershipError);
    return <WorkspaceError />;
  }

  if (!membership) redirect("/app/dashboard");

  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .select("name")
    .eq("id", membership.organization_id)
    .maybeSingle();

  if (orgError || !organization) {
    console.error("Organization error:", orgError);
    return <WorkspaceError />;
  }

  const { data, error: requestsError } = await supabase
    .from("project_requests")
    .select(
      "id, reference_code, title, project_type, status, submitted_at"
    )
    .eq("organization_id", membership.organization_id)
    .order("submitted_at", { ascending: false });

  if (requestsError) {
    console.error("Project requests fetch error:", requestsError);
  }

  return (
    <RequestsManagement
      initialRequests={(data ?? []) as ProjectRequest[]}
      hasError={Boolean(requestsError)}
    />
  );
}

export default function ProjectRequestsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading project requests...
        </main>
      }
    >
      <ProjectRequestsContent />
    </Suspense>
  );
}
