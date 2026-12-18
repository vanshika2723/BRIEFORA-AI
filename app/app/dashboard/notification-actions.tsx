
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCheck,
  Loader2,
} from "lucide-react";

import {
  markAgencyNotificationAsRead,
  markAllAgencyNotificationsAsRead,
} from "./actions";

export function MarkNotificationReadButton({
  notificationId,
}: {
  notificationId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleMarkRead() {
    setMessage("");

    startTransition(async () => {
      const result =
        await markAgencyNotificationAsRead(notificationId);

      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleMarkRead}
        disabled={isPending}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Check size={14} />
        )}
        Mark as read
      </button>

      {message && (
        <p className="mt-1 text-xs text-slate-500" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

export function MarkAllNotificationsReadButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleMarkAllRead() {
    setMessage("");

    startTransition(async () => {
      const result =
        await markAllAgencyNotificationsAsRead();

      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleMarkAllRead}
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <CheckCheck size={15} />
        )}
        Mark all as read
      </button>

      {message && (
        <p className="text-xs text-slate-500" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
