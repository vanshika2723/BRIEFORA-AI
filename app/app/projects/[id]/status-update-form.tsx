
"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();

  const [status, setStatus] = useState(currentStatus);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Sync status when server component sends updated props
  useEffect(() => {
    setStatus(currentStatus);
  }, [currentStatus]);

  function handleUpdate() {
    if (isPending || status === currentStatus) return;

    setMessage("");
    setSuccess(false);

    startTransition(async () => {
      try {
        const result = await updateProjectStatusAction(
          projectId,
          status
        );

        setMessage(result.message);
        setSuccess(result.success);

        if (result.success) {
          router.refresh();
        } else {
          setStatus(currentStatus);
        }
      } catch (error) {
        console.error("Project status update error:", error);

        setMessage("Something went wrong. Please try again.");
        setSuccess(false);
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
          setSuccess(false);
        }}
        disabled={isPending}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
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
          aria-live="polite"
          className={`text-sm ${
            success ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
