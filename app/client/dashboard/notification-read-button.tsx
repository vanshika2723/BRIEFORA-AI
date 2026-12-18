
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { markNotificationAsRead } from "./actions";

type Props = {
  notificationId: string;
};

export default function NotificationReadButton({
  notificationId,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleMarkAsRead() {
    setMessage("");

    startTransition(async () => {
      const result = await markNotificationAsRead(notificationId);

      if (result.success) {
        router.refresh();
      } else {
        setMessage(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleMarkAsRead}
        disabled={isPending}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Check size={14} />
        )}

        {isPending ? "Updating..." : "Mark as Read"}
      </button>

      {message && (
        <p className="text-xs text-red-600">{message}</p>
      )}
    </div>
  );
}
