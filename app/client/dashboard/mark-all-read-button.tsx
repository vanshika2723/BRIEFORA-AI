
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";
import { markAllNotificationsAsRead } from "./mark-all-actions";

export default function MarkAllReadButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleMarkAll() {
    setMessage("");

    startTransition(async () => {
      const result = await markAllNotificationsAsRead();

      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleMarkAll}
        disabled={isPending}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <CheckCheck size={16} />
        )}
        {isPending ? "Updating..." : "Mark All as Read"}
      </button>

      {message && (
        <p className="text-xs text-slate-500">{message}</p>
      )}
    </div>
  );
}
