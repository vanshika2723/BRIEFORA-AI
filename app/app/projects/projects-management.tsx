
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  FolderKanban,
  CalendarDays,
  Building2,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  ListTodo,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

export type Project = {
  id: string;
  title: string;
  summary: string | null;
  status: string;
  start_date: string | null;
  target_date: string | null;
  created_at: string;
};

export type TaskStats = {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
  progress: number;
};

type ProjectsManagementProps = {
  initialProjects: Project[];
  taskStatsMap: Record<string, TaskStats>;
  projectsError: {
    message: string;
    code: string;
  } | null;
  tasksError: string | null;
};

const PAGE_SIZE = 8;

const statusOptions = [
  { value: "all", label: "All Statuses" },
  { value: "planning", label: "Planning" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

function formatDate(date: string | null) {
  if (!date) return "Not scheduled";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not scheduled";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function getStatusStyle(status: string) {
  const styles: Record<string, string> = {
    planning: "bg-blue-50 text-blue-700 border-blue-200",
    active: "bg-green-50 text-green-700 border-green-200",
    on_hold: "bg-amber-50 text-amber-700 border-amber-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    archived: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return styles[status] || "bg-slate-100 text-slate-700 border-slate-200";
}

export default function ProjectsManagement({
  initialProjects,
  taskStatsMap,
  projectsError,
  tasksError,
}: ProjectsManagementProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const activeCount = initialProjects.filter(
    (project) => project.status === "active"
  ).length;

  const planningCount = initialProjects.filter(
    (project) => project.status === "planning"
  ).length;

  const completedCount = initialProjects.filter(
    (project) => project.status === "completed"
  ).length;

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return initialProjects.filter((project) => {
      const matchesSearch =
        !query ||
        project.title.toLowerCase().includes(query) ||
        (project.summary ?? "").toLowerCase().includes(query) ||
        project.status.toLowerCase().replaceAll("_", " ").includes(query);

      const matchesStatus =
        statusFilter === "all" || project.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [initialProjects, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedProjects = filteredProjects.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setCurrentPage(1);
  }

  return (
    <main className="min-h-screen w-full min-w-0 bg-slate-50">
      <section className="w-full min-w-0 px-5 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
            <FolderKanban size={18} />
            WORKSPACE MANAGEMENT
          </div>

          <h1 className="mt-3 text-3xl font-bold text-slate-900">
            Projects
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track and manage projects created from your approved project requests.
          </p>
        </div>

        <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Projects</p>
              <FolderKanban size={19} className="text-blue-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {initialProjects.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Active Projects</p>
              <CheckCircle2 size={19} className="text-green-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-green-600">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">In Planning</p>
              <Clock3 size={19} className="text-blue-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-600">
              {planningCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Completed</p>
              <CheckCircle2 size={19} className="text-emerald-600" />
            </div>
            <p className="mt-3 text-3xl font-bold text-emerald-600">
              {completedCount}
            </p>
          </div>
        </div>

        {projectsError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-red-800">
              <AlertCircle size={19} />
              Unable to load projects
            </div>
            <p className="mt-2 text-sm text-red-700">
              {projectsError.message}
            </p>
            <p className="mt-1 text-xs text-red-600">
              Error code: {projectsError.code}
            </p>
          </div>
        ) : initialProjects.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <FolderKanban size={27} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-slate-900">
              No projects yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Projects will appear here after approved project requests are converted into projects.
            </p>

            <Link
              href="/app/requests"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <FolderKanban size={17} />
              View Project Requests
            </Link>
          </div>
        ) : (
          <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="font-bold text-slate-900">All Projects</h2>
              <p className="mt-1 text-sm text-slate-500">
                Recently created projects appear first.
              </p>
            </div>

            <div className="border-b border-slate-200 bg-slate-50/70 p-5">
              <div className="grid gap-3 md:grid-cols-[1fr_220px_auto]">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search project title or summary..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={resetFilters}
                  disabled={!search && statusFilter === "all"}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X size={16} />
                  Clear
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Showing {filteredProjects.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}
                  {"–"}
                  {Math.min(safePage * PAGE_SIZE, filteredProjects.length)}
                  {" "}of {filteredProjects.length} projects
                </span>
                {(search || statusFilter !== "all") && (
                  <span className="font-medium text-blue-700">
                    Filters applied
                  </span>
                )}
              </div>
            </div>

            {tasksError && (
              <div className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-sm text-amber-800">
                Task statistics could not be loaded: {tasksError}
              </div>
            )}

            {filteredProjects.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Search size={30} className="mx-auto text-slate-300" />
                <h3 className="mt-4 font-semibold text-slate-800">
                  No matching projects found
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try another search term or change the status filter.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 text-sm font-semibold text-blue-600 hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-100">
                  {paginatedProjects.map((project) => {
                    const stats = taskStatsMap[project.id] ?? {
                      total: 0,
                      completed: 0,
                      pending: 0,
                      inProgress: 0,
                      progress: 0,
                    };

                    return (
                      <Link
                        key={project.id}
                        href={`/app/projects/${project.id}`}
                        className="group block px-6 py-5 transition hover:bg-blue-50/40"
                      >
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-slate-900 group-hover:text-blue-700">
                                {project.title}
                              </h3>

                              <span
                                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(project.status)}`}
                              >
                                {formatStatus(project.status)}
                              </span>
                            </div>

                            <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                              {project.summary || "No project summary available."}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                              <span className="flex items-center gap-1.5">
                                <CalendarDays size={14} />
                                Start: {formatDate(project.start_date)}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <CalendarDays size={14} />
                                Target: {formatDate(project.target_date)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-400 sm:justify-end">
                            <span className="flex items-center gap-2">
                              <Building2 size={17} />
                              Project Workspace
                            </span>
                            <ArrowRight
                              size={18}
                              className="shrink-0 transition group-hover:translate-x-1 group-hover:text-blue-600"
                            />
                          </div>
                        </div>

                        <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                              <ListTodo size={17} className="text-blue-600" />
                              Task Progress
                            </div>
                            <span className="text-sm font-bold text-blue-700">
                              {tasksError ? "Unavailable" : `${stats.progress}%`}
                            </span>
                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all"
                              style={{
                                width: `${tasksError ? 0 : stats.progress}%`,
                              }}
                            />
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div>
                              <p className="text-xs text-slate-500">Total Tasks</p>
                              <p className="mt-1 text-lg font-bold text-slate-900">
                                {tasksError ? "—" : stats.total}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Completed</p>
                              <p className="mt-1 text-lg font-bold text-emerald-600">
                                {tasksError ? "—" : stats.completed}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">In Progress</p>
                              <p className="mt-1 text-lg font-bold text-blue-600">
                                {tasksError ? "—" : stats.inProgress}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Pending</p>
                              <p className="mt-1 text-lg font-bold text-amber-600">
                                {tasksError ? "—" : stats.pending}
                              </p>
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-col gap-3 border-t border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500">
                      Page {safePage} of {totalPages}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
                        disabled={safePage === 1}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={16} />
                        Previous
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((page) =>
                            Math.min(totalPages, page + 1)
                          )
                        }
                        disabled={safePage === totalPages}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
