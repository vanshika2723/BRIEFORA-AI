
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";
import { createOrganization } from "@/features/auth/actions";

export default function OrganizationForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function handleSubmit(formData: FormData) {
    setMessage("");
    setSuccess(false);

    startTransition(async () => {
      const result = await createOrganization(formData);

      setMessage(result.message);
      setSuccess(result.success);

      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <Building2 size={28} />
      </div>

      <h2 className="mt-6 text-2xl font-bold text-slate-900">
        Create your organization
      </h2>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        Set up your organization to start managing client requests,
        projects and team collaboration in BRIEFORA AI.
      </p>

      <form action={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label
            htmlFor="organizationName"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Organization name
          </label>

          <input
            id="organizationName"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Vireleo Technologies"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
          />
        </div>

        {message && (
          <div
            role="alert"
            className={`rounded-xl border p-3 text-sm ${
              success
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Creating organization...
            </>
          ) : (
            <>
              Create organization
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-400">
        You will automatically become the Agency Admin.
      </p>
    </div>
  );
}
