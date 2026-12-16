
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarDays,
  Flag,
  Plus,
  CheckCircle2,
  ListChecks,
  X,
  Loader2,
  Save,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  createMilestoneAction,
  updateMilestoneAction,
  deleteMilestoneAction,
} from "./actions";

type Milestone = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  status: string;
  is_client_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type Props = {
  projectId: string;
  milestones: Milestone[];
  error: string | null;
};

type MilestoneForm = {
  title: string;
  description: string;
  target_date: string;
  status: string;
  is_client_visible: boolean;
};

const initialForm: MilestoneForm = {
  title: "",
  description: "",
  target_date: "",
  status: "pending",
  is_client_visible: false,
};

function formatDate(date: string | null) {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function statusStyle(status: string) {
  switch (status) {
    case "active":
    case "in_progress":
      return "bg-emerald-50 text-emerald-700";
    case "completed":
      return "bg-blue-50 text-blue-700";
    case "on_hold":
    case "delayed":
      return "bg-amber-50 text-amber-700";
    case "archived":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-violet-50 text-violet-700";
  }
}

export default function MilestonesSection({
  projectId,
  milestones,
  error,
}: Props) {
  const router = useRouter();

  const [showForm, setShowForm] = useState(false);
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(
    null
  );

  const [isPending, startTransition] = useTransition();

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "error"
  );

  const [form, setForm] = useState<MilestoneForm>(initialForm);

  const totalMilestones = milestones.length;

  const completedMilestones = milestones.filter(
    (milestone) => milestone.status === "completed"
  ).length;

  const pendingMilestones = milestones.filter(
    (milestone) => milestone.status === "pending"
  ).length;

  const milestoneProgress =
    totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0;

  function closeForm() {
    setShowForm(false);
    setEditingMilestoneId(null);
    setForm(initialForm);
    setMessage("");
  }

  function openCreateForm() {
    setEditingMilestoneId(null);
    setForm(initialForm);
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(milestone: Milestone) {
    setEditingMilestoneId(milestone.id);

    setForm({
      title: milestone.title,
      description: milestone.description || "",
      target_date: milestone.target_date || "",
      status: milestone.status,
      is_client_visible: milestone.is_client_visible,
    });

    setMessage("");
    setShowForm(true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    startTransition(async () => {
      const result = editingMilestoneId
        ? await updateMilestoneAction(
            projectId,
            editingMilestoneId,
            form
          )
        : await createMilestoneAction(projectId, form);

      if (result.success) {
        setMessageType("success");
        setMessage(result.message);
        setForm(initialForm);
        setShowForm(false);
        setEditingMilestoneId(null);
        router.refresh();
      } else {
        setMessageType("error");
        setMessage(result.message);
      }
    });
  }

  function handleDelete(milestone: Milestone) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${milestone.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setMessage("");

    startTransition(async () => {
      const result = await deleteMilestoneAction(
        projectId,
        milestone.id
      );

      if (result.success) {
        setMessageType("success");
        setMessage(result.message);

        if (editingMilestoneId === milestone.id) {
          setShowForm(false);
          setEditingMilestoneId(null);
          setForm(initialForm);
        }

        router.refresh();
      } else {
        setMessageType("error");
        setMessage(result.message);
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
            <Flag size={20} />
          </span>

          <div>
            <h2 className="font-semibold text-slate-900">
              Project Milestones
            </h2>
            <p className="text-xs text-slate-500">
              Track important project goals and deliverables
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/app/projects/${projectId}/milestones`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            View All
          </Link>

          <button
            type="button"
            onClick={() => {
              if (showForm) {
                closeForm();
              } else {
                openCreateForm();
              }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? "Close Form" : "Add Milestone"}
          </button>
        </div>
      </div>

      {message && (
        <div
          role="alert"
          className={`mt-5 rounded-xl p-3 text-sm ${
            messageType === "success"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {showForm && (
        <div className="mt-6 rounded-xl border border-violet-100 bg-violet-50/30 p-4 sm:p-6">
          <div className="mb-5">
            <h3 className="font-semibold text-slate-900">
              {editingMilestoneId
                ? "Edit Milestone"
                : "Create New Milestone"}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {editingMilestoneId
                ? "Update milestone details and save your changes."
                : "Add a deliverable or important project deadline."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Milestone Title *
              </label>

              <input
                required
                maxLength={200}
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="e.g. UI Design Completion"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe the milestone deliverables..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Target Date
                </label>

                <input
                  type="date"
                  value={form.target_date}
                  onChange={(e) =>
                    setForm({ ...form, target_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Status
                </label>

                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="delayed">Delayed</option>
                </select>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
              <input
                type="checkbox"
                checked={form.is_client_visible}
                onChange={(e) =>
                  setForm({
                    ...form,
                    is_client_visible: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 accent-violet-600"
              />

              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  Visible to Client
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  Allow clients to see this milestone.
                </span>
              </span>
            </label>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isPending}
                onClick={closeForm}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
              >
                {isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    {editingMilestoneId
                      ? "Save Changes"
                      : "Create Milestone"}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Unable to load milestones: {error}
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Total Milestones
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {totalMilestones}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-700">
                Completed
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {completedMilestones}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 p-4">
              <p className="text-xs font-medium text-amber-700">
                Pending
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-700">
                {pendingMilestones}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                Overall Milestone Progress
              </span>
              <span className="text-sm font-bold text-violet-700">
                {milestoneProgress}%
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-violet-600 transition-all"
                style={{ width: `${milestoneProgress}%` }}
              />
            </div>
          </div>

          {milestones.length > 0 ? (
            <div className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {milestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 gap-3">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        milestone.status === "completed"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-violet-50 text-violet-600"
                      }`}
                    >
                      {milestone.status === "completed" ? (
                        <CheckCircle2 size={19} />
                      ) : (
                        <ListChecks size={19} />
                      )}
                    </span>

                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-800">
                        {milestone.title}
                      </h3>

                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">
                        {milestone.description || "No description provided."}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={13} />
                          Due: {formatDate(milestone.target_date)}
                        </span>

                        <span>
                          {milestone.is_client_visible
                            ? "Client visible"
                            : "Internal"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span
                      className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                        milestone.status
                      )}`}
                    >
                      {formatStatus(milestone.status)}
                    </span>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEditForm(milestone)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(milestone)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center">
              <Flag size={30} className="mx-auto mb-3 text-slate-300" />
              <h3 className="font-semibold text-slate-700">
                No milestones added yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Add your first milestone to start tracking project progress.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
