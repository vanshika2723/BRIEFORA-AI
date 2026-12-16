
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Flag } from "lucide-react";
import CreateMilestoneForm from "./create-milestone-form";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function NewMilestonePage({ params }: Props) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: project, error } = await supabase
    .from("projects")
    .select("id, title")
    .eq("id", id)
    .maybeSingle();

  if (error) console.error("Project fetch error:", error);
  if (!project) notFound();

  const { data: membership } = await supabase
    .from("projects")
    .select("organization_id")
    .eq("id", id)
    .maybeSingle();

  if (!membership) notFound();

  const { data: role } = await supabase
    .from("memberships")
    .select("role")
    .eq("organization_id", membership.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .in("role", ["agency_admin", "project_manager"])
    .maybeSingle();

  if (!role) redirect(`/app/projects/${id}/milestones`);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">

        <Link
          href={`/app/projects/${id}/milestones`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back to Milestones
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="rounded-xl bg-violet-50 p-3 text-violet-700">
              <Flag size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Create Milestone
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Add a new deliverable to {project.title}.
              </p>
            </div>
          </div>

          <CreateMilestoneForm
                      projectId={project.id} onCancel={function (): void {
                          throw new Error("Function not implemented.");
                      } } onCreated={function (): void {
                          throw new Error("Function not implemented.");
                      } }          />
        </section>
      </div>
    </main>
  );
}
