
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, ListTodo } from "lucide-react";
import CreateTaskForm from "./create-task-form";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

type Milestone = {
  id: string;
  title: string;
};

export default async function NewTaskPage({ params }: Props) {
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
    console.error("New task project fetch error:", projectError);
  }

  if (!project) notFound();

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("role, status")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (membershipError) {
    console.error("Task membership fetch error:", membershipError);
  }

  if (
    !membership ||
    !["agency_admin", "project_manager"].includes(membership.role)
  ) {
    redirect(`/app/projects/${id}/tasks`);
  }

  const { data: milestones, error: milestonesError } = await supabase
    .from("milestones")
    .select("id, title")
    .eq("project_id", id)
    .order("sort_order", { ascending: true });

  if (milestonesError) {
    console.error("Task milestones fetch error:", milestonesError);
  }

  const milestoneOptions = (milestones ?? []) as Milestone[];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href={`/app/projects/${id}/tasks`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back to Tasks
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-7">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-violet-700">
              <ListTodo size={19} />
              Project Task Management
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Create New Task
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Add a task to{" "}
              <span className="font-semibold text-slate-700">
                {project.title}
              </span>
              .
            </p>
          </div>

          <CreateTaskForm
            projectId={project.id}
            milestones={milestoneOptions}
          />
        </section>
      </div>
    </main>
  );
}
