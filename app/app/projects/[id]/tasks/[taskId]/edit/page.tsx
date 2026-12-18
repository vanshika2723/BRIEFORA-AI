
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft } from "lucide-react";
import EditTaskForm from "./edit-task-form";

export const instant = false;

type Props = {
  params: Promise<{ id: string; taskId: string }>;
};

type TeamMember = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
};

export default async function EditTaskPage({ params }: Props) {
  await connection();

  const { id, taskId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: project } = await supabase
    .from("projects")
    .select("id, title, organization_id")
    .eq("id", id)
    .maybeSingle();

  if (!project) notFound();

  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (
    !membership ||
    !["agency_admin", "project_manager"].includes(membership.role)
  ) {
    redirect(`/app/projects/${id}/tasks`);
  }

  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select(
      "id, project_id, milestone_id, assignee_user_id, title, description, status, priority, due_date, visibility"
    )
    .eq("id", taskId)
    .eq("project_id", id)
    .maybeSingle();

  if (taskError || !task) notFound();

  const { data: milestones, error: milestoneError } = await supabase
    .from("milestones")
    .select("id, title")
    .eq("project_id", id)
    .order("sort_order", { ascending: true });

  if (milestoneError) {
    console.error("Edit task milestones fetch error:", milestoneError);
  }

  // Fetch active organization members
  const { data: activeMemberships, error: teamError } = await supabase
    .from("memberships")
    .select("user_id, role")
    .eq("organization_id", project.organization_id)
    .eq("status", "active");

  if (teamError) {
    console.error("Edit task active members fetch error:", teamError);
  }

  const activeMembers = activeMemberships ?? [];
  const memberIds = [
    ...new Set(activeMembers.map((member) => member.user_id)),
  ];

  let teamMembers: TeamMember[] = [];

  if (memberIds.length > 0) {
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", memberIds)
      .order("full_name", { ascending: true });

    if (profilesError) {
      console.error("Edit task profiles fetch error:", profilesError);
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
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href={`/app/projects/${id}/tasks`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-700"
        >
          <ArrowLeft size={17} />
          Back to Tasks
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Edit Task</h1>
          <p className="mt-1 text-sm text-slate-500">
            Update task details for {project.title}.
          </p>

          <div className="mt-7">
            <EditTaskForm
              projectId={id}
              task={task}
              milestones={milestones ?? []}
              teamMembers={teamMembers}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
