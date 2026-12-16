
"use client";

import { useState, useTransition } from "react";
import { updateProjectStatusAction } from "./actions";
import { Loader2, Save } from "lucide-react";

const statuses = [
  { value: "planning", label: "Planning" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

type Props = {
  projectId: string;
  currentStatus: string;
};

export default function StatusUpdateForm({
  projectId,
  currentStatus,
}: Props) {
  const [status, setStatus] = useState(currentStatus);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleUpdate() {
    setMessage("");

    startTransition(async () => {
      const result = await updateProjectStatusAction(
        projectId,
        status
      );

      setMessage(result.message);

      if (!result.success) {
        setStatus(currentStatus);
      }
    });
  }

  return (
    <div className="space-y-3">
      <label
        htmlFor="project-status"
        className="block text-xs font-medium uppercase tracking-wide text-slate-400"
      >
        Update Project Status
      </label>

      <select
        id="project-status"
        value={status}
        onChange={(event) => {
          setStatus(event.target.value);
          setMessage("");
        }}
        disabled={isPending}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
      >
        {statuses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleUpdate}
        disabled={isPending || status === currentStatus}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Updating...
          </>
        ) : (
          <>
            <Save size={16} />
            Save Status
          </>
        )}
      </button>

      {message && (
        <p
          role="status"
          className={`text-sm ${
            message.includes("successfully")
              ? "text-emerald-600"
              : "text-red-600"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
