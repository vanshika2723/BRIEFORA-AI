
"use client";

import { useState } from "react";
import {
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
} from "lucide-react";
import {
  generateBriefAnalysisAction,
  reviewBriefAnalysisAction,
} from "@/features/auth/actions";

type Analysis = {
  project_summary: string;
  problem_understanding: string;
  proposed_scope: string[];
  suggested_features: string[];
  deliverables: string[];
  assumptions: string[];
  risks: string[];
  clarifying_questions: string[];
  recommendations: string[];
};

type Decision = "approved" | "rejected";

export default function AIAnalysisButton({
  requestId,
}: {
  requestId: string;
}) {
  const [loading, setLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);

  async function handleAnalysis() {
    setLoading(true);
    setMessage("");
    setError(false);
    setAnalysis(null);
    setRunId(null);
    setDecision(null);
    setFeedback("");

    try {
      const result = await generateBriefAnalysisAction(requestId);

      if (!result.success) {
        setError(true);
        setMessage(result.message);
        return;
      }

      if (!result.analysis || !result.runId) {
        setError(true);
        setMessage(
          "Analysis was saved, but its output or analysis ID was not returned."
        );
        return;
      }

      setAnalysis(result.analysis as Analysis);
      setRunId(result.runId);
      setMessage(result.message);
    } catch {
      setError(true);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReview(selectedDecision: Decision) {
    if (!runId) {
      setError(true);
      setMessage("Please generate an AI analysis before reviewing.");
      return;
    }

    const confirmation =
      selectedDecision === "approved"
        ? "Are you sure you want to approve this AI analysis?"
        : "Are you sure you want to reject this AI analysis?";

    if (!window.confirm(confirmation)) return;

    setReviewLoading(true);
    setError(false);
    setMessage("");

    try {
      const result = await reviewBriefAnalysisAction({
        requestId,
        runId,
        decision: selectedDecision,
        feedback,
      });

      if (!result.success) {
        setError(true);
        setMessage(result.message);
        return;
      }

      setDecision(selectedDecision);
      setMessage(result.message);
    } catch {
      setError(true);
      setMessage("Review could not be completed. Please try again.");
    } finally {
      setReviewLoading(false);
    }
  }

  const sections = [
    { title: "Proposed Scope", key: "proposed_scope" },
    { title: "Suggested Features", key: "suggested_features" },
    { title: "Deliverables", key: "deliverables" },
    { title: "Assumptions", key: "assumptions" },
    { title: "Risks", key: "risks" },
    { title: "Clarifying Questions", key: "clarifying_questions" },
    { title: "Recommendations", key: "recommendations" },
  ] as const;

  return (
    <section className="rounded-2xl border border-violet-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Sparkles className="text-violet-600" size={20} />
            AI Brief Analysis
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Generate an AI-powered project scope and recommendations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAnalysis}
          disabled={loading || reviewLoading || decision !== null}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles size={17} />
              Generate AI Analysis
            </>
          )}
        </button>
      </div>

      {message && (
        <div
          className={`mt-5 flex items-start gap-2 rounded-lg p-3 text-sm ${
            error
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {error ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{message}</span>
        </div>
      )}

      {analysis && (
        <div className="mt-7 space-y-5">
          <div className="rounded-xl bg-violet-50 p-5">
            <h3 className="font-bold text-violet-900">
              Project Summary
            </h3>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              {analysis.project_summary}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900">
              Problem Understanding
            </h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              {analysis.problem_understanding}
            </p>
          </div>

          {sections.map((section) => (
            <div
              key={section.key}
              className="rounded-xl border border-slate-200 p-5"
            >
              <h3 className="font-bold text-slate-900">
                {section.title}
              </h3>

              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
                {analysis[section.key].length ? (
                  analysis[section.key].map((item, index) => (
                    <li key={index}>{item}</li>
                  ))
                ) : (
                  <li>None provided.</li>
                )}
              </ul>
            </div>
          ))}

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            AI-generated analysis is a draft. It requires human review and
            approval before any project conversion.
          </div>

          {decision === null ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <MessageSquare size={18} />
                Human Review & Approval
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Review the generated scope and provide optional feedback
                before making a decision.
              </p>

              <label
                htmlFor="review-feedback"
                className="mt-5 block text-sm font-semibold text-slate-700"
              >
                Reviewer Feedback
              </label>

              <textarea
                id="review-feedback"
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                maxLength={5000}
                rows={4}
                placeholder="Add review comments, required changes, or approval notes..."
                disabled={reviewLoading}
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {feedback.length}/5000 characters
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleReview("approved")}
                  disabled={reviewLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reviewLoading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <ThumbsUp size={17} />
                  )}
                  Approve Analysis
                </button>

                <button
                  type="button"
                  onClick={() => handleReview("rejected")}
                  disabled={reviewLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ThumbsDown size={17} />
                  Reject Analysis
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-xl border p-5 ${
                decision === "approved"
                  ? "border-green-200 bg-green-50"
                  : "border-red-200 bg-red-50"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <CheckCircle2
                  size={20}
                  className={
                    decision === "approved"
                      ? "text-green-600"
                      : "text-red-600"
                  }
                />
                Analysis {decision === "approved" ? "Approved" : "Rejected"}
              </div>

              <p className="mt-2 text-sm text-slate-600">
                {decision === "approved"
                  ? "This AI analysis has been approved by the reviewer."
                  : "This AI analysis has been rejected by the reviewer."}
              </p>

              {feedback && (
                <div className="mt-3 rounded-lg bg-white/80 p-3 text-sm text-slate-700">
                  <strong>Reviewer Feedback:</strong>
                  <p className="mt-1 whitespace-pre-wrap">{feedback}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
