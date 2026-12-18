
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  LoaderCircle,
  Mail,
  LockKeyhole,
  CheckCircle2,
} from "lucide-react";
import { requestPasswordReset } from "@/features/auth/actions";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setMessage("");
    setIsSuccess(false);

    try {
      const result = await requestPasswordReset(email);

      setMessage(result.message);
      setIsSuccess(result.success);
    } catch {
      setMessage("Something went wrong. Please try again.");
      setIsSuccess(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 md:grid-cols-2">

        {/* Left Section */}
        <section className="hidden flex-col justify-between bg-blue-700 p-10 text-white md:flex">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <BriefcaseBusiness size={23} />
            </div>

            <span className="text-xl font-bold tracking-tight">
              BRIEFORA <span className="text-blue-200">AI</span>
            </span>
          </Link>

          <div className="py-12">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <LockKeyhole size={28} />
            </div>

            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
              Account Recovery
            </p>

            <h1 className="max-w-md text-4xl font-bold leading-tight">
              Let's get you back to your workspace.
            </h1>

            <p className="mt-5 max-w-md text-base leading-7 text-blue-100">
              Forgot your password? No worries. Request a secure password
              reset link and regain access to your projects, team and clients.
            </p>
          </div>

          <p className="text-sm text-blue-200">
            © 2026 BRIEFORA AI. All rights reserved.
          </p>
        </section>

        {/* Right Section */}
        <section className="p-6 sm:p-10 lg:p-12">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-lg font-bold text-slate-900 md:hidden"
          >
            <BriefcaseBusiness className="text-blue-600" size={25} />
            BRIEFORA AI
          </Link>

          <div className="mb-8">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Mail size={27} />
            </div>

            <p className="text-sm font-semibold text-blue-600">
              ACCOUNT RECOVERY
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Forgot password?
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Enter your registered email address and we'll send you
              instructions to reset your password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </div>

            {message && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
                  isSuccess
                    ? "border-green-200 bg-green-50 text-green-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {isSuccess && (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                )}
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={pending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Sending reset link...
                </>
              ) : (
                <>
                  Send reset link
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-6">
            <Link
             href="/login"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
            >
              <ArrowLeft size={17} />
              Back to login
            </Link>
          </div>

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Secure account recovery for your BRIEFORA AI workspace.
          </p>
        </section>
      </div>
    </main>
  );
}
