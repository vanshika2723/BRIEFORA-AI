
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProjectsManagement, {
  type Project,
  type TaskStats,
} from "./projects-management";

type Task = {
  id: string;
  project_id: string;
  status: string;
};

function getTaskStats(tasks: Task[]): TaskStats {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === "done").length;
  const inProgress = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;
  const pending = tasks.filter((task) =>
    ["backlog", "todo"].includes(task.status)
  ).length;

  return {
    total,
    completed,
    pending,
    inProgress,
    progress: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

async function ProjectsContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: memberships, error: membershipError } = await supabase
    .from("memberships")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("status", "active");

  if (membershipError) {
    console.error("Projects membership error:", membershipError);

    return (
      <main className="min-h-screen w-full bg-slate-50 p-6">
        <div className="w-full rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
          Unable to verify organization membership. Please try again.
        </div>
      </main>
    );
  }

  const organizationIds = [
    ...new Set((memberships ?? []).map((item) => item.organization_id)),
  ];

  if (organizationIds.length === 0) {
    return (
      <main className="min-h-screen w-full bg-slate-50 p-6">
        <div className="w-full rounded-xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="font-semibold text-amber-900">
            No active organization found
          </h2>
          <p className="mt-2 text-sm text-amber-800">
            Create or join an organization to view projects.
          </p>
          <a
            href="/app/dashboard"
            className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:underline"
          >
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  const { data: projects, error: projectsError } = await supabase
    .from("projects")
    .select(
      "id, title, summary, status, start_date, target_date, created_at"
    )
    .in("organization_id", organizationIds)
    .order("created_at", { ascending: false });

  if (projectsError) {
    console.error("Projects fetch error:", projectsError);
  }

  const projectList = (projects ?? []) as Project[];

  let taskList: Task[] = [];
  let tasksError: string | null = null;

  if (!projectsError && projectList.length > 0) {
    const projectIds = projectList.map((project) => project.id);

    const { data: tasks, error } = await supabase
      .from("tasks")
      .select("id, project_id, status")
      .in("project_id", projectIds);

    if (error) {
      console.error("Project task statistics error:", error);
      tasksError = error.message;
    } else {
      taskList = (tasks ?? []) as Task[];
    }
  }

  const taskStatsMap: Record<string, TaskStats> = {};

  for (const project of projectList) {
    const projectTasks = taskList.filter(
      (task) => task.project_id === project.id
    );

    taskStatsMap[project.id] = getTaskStats(projectTasks);
  }

  return (
    <ProjectsManagement
      initialProjects={projectList}
      taskStatsMap={taskStatsMap}
      projectsError={
        projectsError
          ? {
              message: projectsError.message,
              code: projectsError.code,
            }
          : null
      }
      tasksError={tasksError}
    />
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen w-full items-center justify-center bg-slate-50">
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
