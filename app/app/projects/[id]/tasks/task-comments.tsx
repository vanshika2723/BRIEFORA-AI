
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  MessageCircle,
  Send,
  Loader2,
  UserRound,
} from "lucide-react";
import { addTaskCommentAction } from "./actions";

type Comment = {
  id: string;
  body: string;
  visibility: string;
  author_user_id: string;
  created_at: string;
  author_name: string;
};

type Props = {
  projectId: string;
  taskId: string;
  comments: Comment[];
  canComment: boolean;
};

export default function TaskComments({
  projectId,
  taskId,
  comments,
  canComment,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"internal" | "client">(
    "internal"
  );
  const [error, setError] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!body.trim()) {
      setError("Please enter a comment.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await addTaskCommentAction({
          projectId,
          taskId,
          body,
          visibility,
        });

        if (!result.success) {
          setError(result.error || "Unable to add comment.");
          return;
        }

        setBody("");
        router.refresh();
      } catch (err) {
        console.error("Add task comment error:", err);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-4 flex items-center gap-2">
        <MessageCircle size={17} className="text-violet-700" />
        <h4 className="text-sm font-semibold text-slate-800">
          Comments & Discussion
        </h4>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">
          {comments.length}
        </span>
      </div>

      {comments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
          No comments yet. Start the discussion.
        </p>
      ) : (
        <div className="mb-4 space-y-3">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="rounded-lg border border-slate-200 bg-white p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-violet-50 p-1.5 text-violet-700">
                    <UserRound size={14} />
                  </span>
                  <span className="text-sm font-semibold text-slate-800">
                    {comment.author_name}
                  </span>
                </div>

                <span className="text-xs text-slate-400">
                  {new Date(comment.created_at).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                {comment.body}
              </p>

              <span
                className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                  comment.visibility === "client"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {comment.visibility === "client"
                  ? "Client visible"
                  : "Internal"}
              </span>
            </div>
          ))}
        </div>
      )}

      {canComment && (
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            maxLength={10000}
            placeholder="Write a comment..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <select
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value as "internal" | "client")
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-violet-400"
            >
              <option value="internal">Internal comment</option>
              <option value="client">Visible to client</option>
            </select>

            <button
              type="submit"
              disabled={isPending || !body.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              {isPending ? "Posting..." : "Add Comment"}
            </button>
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}
        </form>
      )}
    </div>
  );
}
