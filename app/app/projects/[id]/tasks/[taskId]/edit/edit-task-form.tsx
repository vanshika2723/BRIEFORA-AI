
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Save, X, UserRound } from "lucide-react";
import { updateTaskAction } from "../../actions";

type Task = {
  id: string;
  project_id: string;
  milestone_id: string | null;
  assignee_user_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  visibility: string;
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

type Props = {
  projectId: string;
  task: Task;
  milestones: Milestone[];
  teamMembers: TeamMember[];
};

export default function EditTaskForm({
  projectId,
  task,
  milestones,
  teamMembers,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [milestoneId, setMilestoneId] = useState(task.milestone_id || "");
  const [assigneeUserId, setAssigneeUserId] = useState(
    task.assignee_user_id || ""
  );
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [dueDate, setDueDate] = useState(task.due_date || "");
  const [visibility, setVisibility] = useState(task.visibility);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      try {
        const result = await updateTaskAction({
          projectId,
          taskId: task.id,
          title,
          description,
          milestoneId: milestoneId || null,
          assigneeUserId: assigneeUserId || null,
          status,
          priority,
          dueDate: dueDate || null,
          visibility,
        });

        if (!result.success) {
          setError(result.error || "Unable to update task.");
          return;
        }

        router.push(`/app/projects/${projectId}/tasks`);
        router.refresh();
      } catch (err) {
        console.error("Update task error:", err);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100";

  const labelClass = "text-sm font-semibold text-slate-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="title" className={labelClass}>
          Task Title *
        </label>
        <input
          id="title"
          type="text"
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter task title"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Description
        </label>
        <textarea
          id="description"
          rows={4}
          maxLength={10000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the task..."
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="milestone" className={labelClass}>
          Milestone
        </label>
        <select
          id="milestone"
          value={milestoneId}
          onChange={(e) => setMilestoneId(e.target.value)}
          className={inputClass}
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
        <label
          htmlFor="assignee"
          className={`${labelClass} flex items-center gap-2`}
        >
          <UserRound size={16} />
          Assign Team Member
        </label>

        <select
          id="assignee"
          value={assigneeUserId}
          onChange={(e) => setAssigneeUserId(e.target.value)}
          className={inputClass}
        >
          <option value="">Unassigned</option>

          {teamMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name?.trim() || "Unnamed Member"} (
              {member.role.replaceAll("_", " ")})
            </option>
          ))}
        </select>

        <p className="mt-2 text-xs text-slate-500">
          Only active members of this organization can be assigned.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={inputClass}
          >
            <option value="backlog">Backlog</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div>
          <label htmlFor="priority" className={labelClass}>
            Priority
          </label>
          <select
            id="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className={inputClass}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="dueDate" className={labelClass}>
          Due Date
        </label>
        <input
          id="dueDate"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="visibility" className={labelClass}>
          Visibility
        </label>
        <select
          id="visibility"
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
          className={inputClass}
        >
          <option value="internal">Internal Only</option>
          <option value="client">Client Visible</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <Link
          href={`/app/projects/${projectId}/tasks`}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <X size={16} />
          Cancel
        </Link>

        <button
          type="submit"
          disabled={isPending || !title.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}
          {isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
