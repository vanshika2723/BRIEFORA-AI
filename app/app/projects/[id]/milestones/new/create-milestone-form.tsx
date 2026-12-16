
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMilestoneAction } from "../actions";
import { Loader2, Save, X } from "lucide-react";

type Props = {
  projectId: string;
  onCancel: () => void;
  onCreated: () => void;
};

export default function InlineCreateMilestoneForm({
  projectId,
  onCancel,
  onCreated,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    target_date: "",
    status: "pending",
    is_client_visible: false,
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    startTransition(async () => {
      const result = await createMilestoneAction(projectId, form);

      if (result.success) {
        onCreated();
        router.refresh();
      } else {
        setMessage(result.message);
      }
    });
  }

  return (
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
            Initial Status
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

      {message && (
        <p className="text-sm text-red-600" role="alert">
          {message}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={isPending}
          onClick={onCancel}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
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
              Creating...
            </>
          ) : (
            <>
              <Save size={16} />
              Create Milestone
            </>
          )}
        </button>
      </div>
    </form>
  );
}
