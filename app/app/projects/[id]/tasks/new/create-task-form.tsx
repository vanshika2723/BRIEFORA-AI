
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  ListTodo,
  Save,
  UserRound,
} from "lucide-react";
import { createTaskAction } from "../actions";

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

type Props = {
  projectId: string;
  milestones: Milestone[];
  teamMembers: TeamMember[];
};

export default function CreateTaskForm({
  projectId,
  milestones,
  teamMembers,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    milestone_id: "",
    assignee_user_id: "",
    status: "todo",
    priority: "medium",
    due_date: "",
    visibility: "internal",
  });

  function updateField(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Task title is required.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createTaskAction({
          projectId,
          title: form.title.trim(),
          description: form.description.trim(),
          milestoneId: form.milestone_id || null,
          assigneeUserId: form.assignee_user_id || null,
          status: form.status,
          priority: form.priority,
          dueDate: form.due_date || null,
          visibility: form.visibility,
        });

        if (!result?.success) {
          setError(result?.error || "Unable to create task.");
          return;
        }

        router.push(`/app/projects/${projectId}/tasks`);
        router.refresh();
      } catch (err) {
        console.error("Create task error:", err);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Task Title *
        </label>
        <input
          type="text"
          required
          maxLength={200}
          value={form.title}
          onChange={(e) => updateField("title", e.target.value)}
          placeholder="Enter task title"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Description
        </label>
        <textarea
          rows={4}
          maxLength={10000}
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Describe the task and expected outcome..."
          className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Link Milestone
        </label>
        <select
          value={form.milestone_id}
          onChange={(e) => updateField("milestone_id", e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="">No milestone</option>
          {milestones.map((milestone) => (
            <option key={milestone.id} value={milestone.id}>
              {milestone.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <UserRound size={16} />
          Assign To
        </label>
        <select
          value={form.assignee_user_id}
          onChange={(e) =>
            updateField("assignee_user_id", e.target.value)
          }
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="">Unassigned</option>
          {teamMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name?.trim() || "Unnamed Member"} ({member.role.replaceAll("_", " ")})
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-slate-500">
          Only active members of this organization are available.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Status
          </label>
          <select
            value={form.status}
            onChange={(e) => updateField("status", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
          >
            <option value="backlog">Backlog</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Priority
          </label>
          <select
            value={form.priority}
            onChange={(e) => updateField("priority", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <CalendarDays size={16} />
          Due Date
        </label>
        <input
          type="date"
          value={form.due_date}
          onChange={(e) => updateField("due_date", e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Task Visibility
        </label>
        <select
          value={form.visibility}
          onChange={(e) => updateField("visibility", e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="internal">Internal Only</option>
          <option value="client">Visible to Client</option>
        </select>
        <p className="mt-2 text-xs text-slate-500">
          Client-visible tasks may be displayed in the client workspace.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-between">
        <Link
          href={`/app/projects/${projectId}/tasks`}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Cancel
        </Link>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}
          {isPending ? "Creating..." : "Create Task"}
        </button>
      </div>
    </form>
  );
}
