
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Send, Loader2, MessageSquareText } from "lucide-react";
import { submitProjectFeedbackAction } from "./feedback-actions";

type FeedbackFormProps = {
  projectId: string;
  initialRating?: number | null;
  initialFeedback?: string | null;
};

export default function FeedbackForm({
  projectId,
  initialRating = null,
  initialFeedback = "",
}: FeedbackFormProps) {
  const router = useRouter();

  const [rating, setRating] = useState(initialRating ?? 0);
  const [feedback, setFeedback] = useState(initialFeedback ?? "");
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isEditing = Boolean(initialRating);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setIsSuccess(false);

    if (rating < 1 || rating > 5) {
      setMessage("Please select a star rating.");
      return;
    }

    if (!feedback.trim()) {
      setMessage("Please write your project feedback.");
      return;
    }

    startTransition(async () => {
      const result = await submitProjectFeedbackAction({
        projectId,
        rating,
        feedback,
      });

      setMessage(result.message);
      setIsSuccess(result.success);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
          <MessageSquareText size={21} />
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Project Feedback
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Share your experience and help us improve our services.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <p className="mb-3 text-sm font-semibold text-slate-700">
            How would you rate this project?
          </p>

          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                disabled={isPending}
                onClick={() => setRating(value)}
                onMouseEnter={() => setHoverRating(value)}
                onMouseLeave={() => setHoverRating(0)}
                aria-label={`Rate ${value} out of 5`}
                aria-pressed={rating === value}
                className="rounded-lg p-1 transition hover:scale-110 disabled:opacity-50"
              >
                <Star
                  size={30}
                  className={
                    value <= (hoverRating || rating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300"
                  }
                />
              </button>
            ))}

            <span className="ml-2 text-sm font-medium text-slate-600">
              {rating > 0 ? `${rating}/5` : "Select rating"}
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="project-feedback"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Your feedback
          </label>

          <textarea
            id="project-feedback"
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Tell us about your experience with this project..."
            rows={5}
            maxLength={2000}
            disabled={isPending}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
          />

          <p className="mt-1 text-right text-xs text-slate-400">
            {feedback.length}/2000 characters
          </p>
        </div>

        {message && (
          <p
            role="status"
            className={`rounded-lg px-3 py-2 text-sm ${
              isSuccess
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-600"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Send size={17} />
          )}

          {isPending
            ? "Saving..."
            : isEditing
              ? "Update Feedback"
              : "Submit Feedback"}
        </button>
      </form>
    </section>
  );
}
