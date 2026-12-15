
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  BriefcaseBusiness,
  LogOut,
  Building2,
  Users,
  FolderKanban,
  Plus,
  ArrowRight,
  ClipboardList,
} from "lucide-react";
import { signOut } from "@/features/auth/actions";
import OrganizationForm from "./organization-form";

async function DashboardContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const fullName =
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "User";

  const {
    data: memberships,
    error: membershipError,
  } = await supabase
    .from("memberships")
    .select("organization_id, role, status")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1);

  if (membershipError) {
    console.error("Membership fetch error:", membershipError);

    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <h2 className="font-bold">
            Unable to load your workspace
          </h2>
          <p className="mt-2">{membershipError.message}</p>
          <p className="mt-2 text-xs">
            Code: {membershipError.code}
          </p>
        </div>
      </main>
    );
  }

  const membership = memberships?.[0];

  let organization: { name: string; slug: string } | null = null;

  if (membership) {
    const {
      data,
      error: organizationError,
    } = await supabase
      .from("organizations")
      .select("name, slug")
      .eq("id", membership.organization_id)
      .maybeSingle();

    if (organizationError) {
      console.error("Organization fetch error:", organizationError);

      return (
        <main className="min-h-screen bg-slate-50 p-6">
          <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <h2 className="font-bold">
              Unable to load organization details
            </h2>
            <p className="mt-2">{organizationError.message}</p>
            <p className="mt-2 text-xs">
              Code: {organizationError.code}
            </p>
          </div>
        </main>
      );
    }

    organization = data;
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <BriefcaseBusiness size={21} />
            </div>

            <span className="text-xl font-bold text-slate-900">
              BRIEFORA <span className="text-blue-600">AI</span>
            </span>
          </div>

          <form action={signOut}>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-red-600"
            >
              <LogOut size={17} />
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Your workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Welcome, {fullName}!
          </h1>

          <p className="mt-2 text-slate-500">
            Manage your clients, projects and team from one place.
          </p>
        </div>

        {!organization ? (
          <OrganizationForm />
        ) : (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
                    <Building2 size={18} />
                    YOUR ORGANIZATION
                  </div>

                  <h2 className="mt-3 text-2xl font-bold text-slate-900">
                    {organization.name}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    Organization slug: {organization.slug}
                  </p>
                </div>

                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
                  <p className="text-xs font-medium text-green-700">
                    Your role
                  </p>

                  <p className="mt-1 font-semibold text-green-800">
                    {membership?.role}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Workspace Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your project requests, projects and team activities.
                </p>
              </div>

              <Link
                href="/start-project"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Plus size={18} />
                Start New Project
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Link
                href="/app/requests"
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ClipboardList size={22} />
                  </div>

                  <ArrowRight
                    size={19}
                    className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
                  />
                </div>

                <h3 className="mt-4 font-semibold text-slate-900">
                  Project Requests
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  View submitted client briefs, review requirements and manage request statuses.
                </p>

                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-600">
                  View requests <ArrowRight size={15} />
                </span>
              </Link>

              <Link
                href="/start-project"
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <FolderKanban size={22} />
                  </div>

                  <ArrowRight
                    size={19}
                    className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600"
                  />
                </div>

                <h3 className="mt-4 font-semibold text-slate-900">
                  Projects
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Start a new project and submit your project brief.
                </p>

                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-600">
                  Create project <ArrowRight size={15} />
                </span>
              </Link>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Users size={22} />
                </div>

                <h3 className="mt-4 font-semibold text-slate-900">
                  Team Members
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Collaborate with your organization team.
                </p>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm font-medium text-slate-600">
            Loading your workspace...
          </p>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
