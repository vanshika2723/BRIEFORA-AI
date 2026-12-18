
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";
import { resetPassword } from "@/features/auth/actions";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (password !== confirm) {
      setMessage("Passwords do not match.");
      setSuccess(false);
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      setSuccess(false);
      return;
    }

    setPending(true);
    setMessage("");

    try {
      const result = await resetPassword(password);
      setMessage(result.message);
      setSuccess(result.success);

      if (result.success) {
        setPassword("");
        setConfirm("");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
      setSuccess(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 md:grid-cols-2">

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
              <KeyRound size={28} />
            </div>

            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
              Secure Your Account
            </p>

            <h1 className="max-w-md text-4xl font-bold leading-tight">
              A fresh start begins with a new password.
            </h1>

            <p className="mt-5 max-w-md text-base leading-7 text-blue-100">
              Create a strong password to protect your workspace,
              projects, team and important business information.
            </p>
          </div>

          <p className="text-sm text-blue-200">
            © 2026 BRIEFORA AI. All rights reserved.
          </p>
        </section>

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
              <LockKeyhole size={27} />
            </div>

            <p className="text-sm font-semibold text-blue-600">
              PASSWORD RECOVERY
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Reset password
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Create a new password for your BRIEFORA AI account.
              Use at least 8 characters.
            </p>
          </div>

          {!success && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  New password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Confirm password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="confirm"
                    type={showConfirm ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirm((value) => !value)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {message && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {message}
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
                    Updating password...
                  </>
                ) : (
                  <>
                    Update password
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          )}

          {success && (
            <div
              role="status"
              className="rounded-xl border border-green-200 bg-green-50 p-5"
            >
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 size={22} />
                <p className="font-semibold">Password updated successfully!</p>
              </div>

              <p className="mt-2 text-sm leading-6 text-green-700">
                Your new password has been saved. You can now sign in
                using your updated credentials.
              </p>
            </div>
          )}

          <div className="mt-7 border-t border-slate-100 pt-6">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
            >
              <ArrowLeft size={17} />
              Go to login
            </Link>

            {!success && (
              <Link
                href="/app/forgot-password"
                className="mt-4 block text-sm text-slate-500 transition hover:text-blue-600"
              >
                Request a new reset link
              </Link>
            )}
          </div>

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Secure account recovery for your BRIEFORA AI workspace.
          </p>
        </section>
      </div>
    </main>
  );
}
