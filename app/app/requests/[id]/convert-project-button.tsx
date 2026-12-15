
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, FolderKanban } from "lucide-react";
import { convertProjectRequestAction } from "@/features/auth/actions";

export default function ConvertProjectButton({
  requestId,
}: {
  requestId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleConversion() {
    const confirmed = window.confirm(
      "Are you sure you want to convert this approved request into a project? This action cannot be undone."
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");

    try {
      const result = await convertProjectRequestAction(requestId);

      if (!result.success || !result.projectId) {
        setError(result.message || "Project conversion failed.");
        return;
      }

      setSuccess(true);

      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-5">
        <p className="font-semibold text-green-800">
          Project created successfully!
        </p>
        <p className="mt-1 text-sm text-green-700">
          Your approved request has been converted into a project.
        </p>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleConversion}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <FolderKanban size={18} />
        )}

        {loading ? "Converting..." : "Convert to Project"}

        {!loading && <ArrowRight size={17} />}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
