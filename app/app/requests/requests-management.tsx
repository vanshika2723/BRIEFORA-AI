
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ClipboardList,
  FolderKanban,
  CalendarDays,
  Plus,
  AlertCircle,
  FileText,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import type { ProjectRequest } from "./page";

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "new", label: "New" },
  { value: "analysing", label: "Analysing" },
  { value: "needs_clarification", label: "Needs Clarification" },
  { value: "in_review", label: "In Review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "converted", label: "Converted" },
];

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function formatStatus(status: string | null) {
  if (!status) return "Unknown";

  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatusStyle(status: string | null) {
  const styles: Record<string, string> = {
    new: "bg-blue-50 text-blue-700 border-blue-100",
    analysing: "bg-violet-50 text-violet-700 border-violet-100",
    needs_clarification: "bg-amber-50 text-amber-700 border-amber-100",
    in_review: "bg-indigo-50 text-indigo-700 border-indigo-100",
    approved: "bg-green-50 text-green-700 border-green-100",
    rejected: "bg-red-50 text-red-700 border-red-100",
    converted: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };

  return (
    styles[status ?? ""] ??
    "bg-slate-100 text-slate-700 border-slate-200"
  );
}

type Props = {
  initialRequests: ProjectRequest[];
  hasError: boolean;
};

export default function RequestsManagement({
  initialRequests,
  hasError,
}: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return initialRequests.filter((request) => {
      const matchesSearch =
        !query ||
        (request.title ?? "").toLowerCase().includes(query) ||
        (request.reference_code ?? "").toLowerCase().includes(query) ||
        (request.project_type ?? "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || request.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [initialRequests, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedRequests = filteredRequests.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const stats = [
    {
      label: "Total Requests",
      value: initialRequests.length,
      description: "All submitted briefs",
      icon: ClipboardList,
      iconStyle: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "New Requests",
      value: initialRequests.filter((r) => r.status === "new").length,
      description: "Awaiting initial review",
      icon: FileText,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      label: "In Review",
      value: initialRequests.filter((r) => r.status === "in_review").length,
      description: "Currently being reviewed",
      icon: FolderKanban,
      iconStyle: "bg-violet-50 text-violet-600",
    },
  ];

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setCurrentPage(1);
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
            <ClipboardList size={15} />
            Workspace Management
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Project Requests
          </h1>

          <p className="mt-1.5 text-sm text-slate-500">
            Manage and track all your submitted project briefs.
          </p>
        </div>

        <Link
          href="/start-project"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus size={18} />
          New Request
        </Link>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, description, icon: Icon, iconStyle }) => (
          <div
            key={label}
            className="flex min-h-[132px] items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
          >
            <div>
              <p className="text-sm font-medium text-slate-500">{label}</p>

              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {hasError ? "—" : value}
              </p>

              <p className="mt-1 text-xs text-slate-400">{description}</p>
            </div>

            <div className={`rounded-xl p-3 ${iconStyle}`}>
              <Icon size={23} />
            </div>
          </div>
        ))}
      </section>

      {/* Requests Section */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All Requests
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Search, filter and manage submitted project briefs.
            </p>
          </div>

          <div className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {hasError ? "—" : filteredRequests.length} Requests
          </div>
        </div>

        {/* Search and Filters */}
        {!hasError && (
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/60 p-5 sm:grid-cols-[1fr_220px] sm:px-6">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search title, reference ID or project type..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <div className="relative">
              <Filter
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {(search || statusFilter !== "all") && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-left text-xs font-semibold text-indigo-600 hover:text-indigo-800 sm:col-span-2"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}

        {/* Error State */}
        {hasError ? (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="shrink-0" />
            Unable to load project requests. Please try again.
          </div>
        ) : initialRequests.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center sm:py-14">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <ClipboardList size={27} />
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-900">
              No project requests yet
            </h3>

            <p className="mt-1.5 max-w-sm text-sm text-slate-500">
              Your submitted project briefs will appear here. Create your
              first request to get started.
            </p>

            <Link
              href="/start-project"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus size={17} />
              Create Request
            </Link>
          </div>
        ) : filteredRequests.length === 0 ? (
          /* No Search Results */
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Search size={25} />
            </div>

            <h3 className="mt-4 text-base font-bold text-slate-900">
              No matching requests
            </h3>

            <p className="mt-1.5 text-sm text-slate-500">
              Try another search term or change the status filter.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* Request List */}
            <div className="divide-y divide-slate-100">
              {paginatedRequests.map((request) => (
                <Link
                  key={request.id}
                  href={`/app/requests/${request.id}`}
                  className="group block outline-none transition hover:bg-indigo-50/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                  aria-label={`Open request ${request.title || "Untitled Request"}`}
                >
                  <article className="flex flex-col gap-4 px-5 py-4 transition sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
                        <FileText size={20} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-bold text-slate-900 transition group-hover:text-indigo-700">
                          {request.title || "Untitled Request"}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          {request.reference_code && (
                            <span className="text-xs font-semibold text-indigo-600">
                              {request.reference_code}
                            </span>
                          )}

                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <FolderKanban size={13} />
                            {request.project_type || "Not specified"}
                          </span>
                        </div>

                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                          <CalendarDays size={13} />
                          Submitted {formatDate(request.submitted_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(request.status)}`}
                      >
                        {formatStatus(request.status)}
                      </span>

                      <ArrowUpRight
                        size={18}
                        className="shrink-0 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600"
                      />
                    </div>
                  </article>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredRequests.length)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {filteredRequests.length}
                </span>{" "}
                requests
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">
                  {safePage} / {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <Sparkles size={13} />
          BRIEFORA AI Workspace
        </span>

        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={13} />
          Project request management
        </span>
      </div>
    </div>
  );
}
