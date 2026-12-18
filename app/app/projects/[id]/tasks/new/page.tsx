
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

type TeamMember = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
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

  // Fetch project milestones
  const { data: milestones, error: milestonesError } = await supabase
    .from("milestones")
    .select("id, title")
    .eq("project_id", id)
    .order("sort_order", { ascending: true });

  if (milestonesError) {
    console.error("Task milestones fetch error:", milestonesError);
  }

  const milestoneOptions = (milestones ?? []) as Milestone[];

  // Fetch active organization memberships
  const { data: activeMemberships, error: teamError } = await supabase
    .from("memberships")
    .select("user_id, role")
    .eq("organization_id", project.organization_id)
    .eq("status", "active");

  if (teamError) {
    console.error("Active team members fetch error:", teamError);
  }

  const activeMembers = activeMemberships ?? [];
  const memberIds = [
    ...new Set(activeMembers.map((member) => member.user_id)),
  ];

  let teamMembers: TeamMember[] = [];

  // Fetch corresponding profile details
  if (memberIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", memberIds)
      .order("full_name", { ascending: true });

    if (profilesError) {
      console.error("Team profiles fetch error:", profilesError);
    }

    const roleMap = new Map(
      activeMembers.map((member) => [member.user_id, member.role])
    );

    teamMembers = (profiles ?? []).map((profile) => ({
      id: profile.id,
      full_name: profile.full_name,
      avatar_url: profile.avatar_url,
      role: roleMap.get(profile.id) ?? "team_member",
    }));
  }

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
            teamMembers={teamMembers}
          />
        </section>
      </div>
    </main>
  );
}
