
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
  RefreshCw,
} from "lucide-react";
import {
  signUp,
  resendVerificationEmail,
} from "@/features/auth/actions";

export default function SignupPage() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [isResending, startResendTransition] = useTransition();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [showResend, setShowResend] = useState(false);

  const [resendMessage, setResendMessage] = useState("");
  const [resendSuccess, setResendSuccess] = useState(false);

  function getAccountType() {
    if (typeof window === "undefined") {
      return "agency";
    }

    const params = new URLSearchParams(window.location.search);

    return params.get("intent") === "client"
      ? "client"
      : "agency";
  }

  function handleSubmit(formData: FormData) {
    setMessage("");
    setSuccess(false);
    setShowResend(false);
    setResendMessage("");

    const accountType = getAccountType();

    formData.set("accountType", accountType);

    startTransition(async () => {
      const result = await signUp(formData);

      setMessage(result.message);
      setSuccess(result.success);

      if (
        result.success &&
        result.message === "Account created successfully."
      ) {
        if (result.accountType === "client") {
          router.push("/start-project?resume=1");
        } else {
          router.push("/app/dashboard");
        }
      } else if (
        result.success &&
        result.message.includes("verify your account")
      ) {
        setShowResend(true);
      }
    });
  }

  function handleResend() {
    setResendMessage("");
    setResendSuccess(false);

    const formData = new FormData();
    formData.set("email", email);
    formData.set("accountType", getAccountType());

    startResendTransition(async () => {
      const result = await resendVerificationEmail(formData);

      setResendMessage(result.message);
      setResendSuccess(result.success);
    });
  }

  const isClientIntent = getAccountType() === "client";

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 md:grid md:grid-cols-2">

        <section className="hidden bg-blue-700 p-10 text-white md:flex md:flex-col md:justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <BriefcaseBusiness size={23} />
            </div>
            <span className="text-xl font-bold tracking-tight">
              BRIEFORA <span className="text-blue-200">AI</span>
            </span>
          </Link>

          <div className="py-12">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
              Your workspace starts here
            </p>

            <h1 className="max-w-md text-4xl font-bold leading-tight">
              Turn better briefs into better projects.
            </h1>

            <p className="mt-5 max-w-md text-base leading-7 text-blue-100">
              Bring your clients, team, project plans and delivery updates
              together in one organized workspace.
            </p>

            <div className="mt-9 space-y-4 text-sm text-blue-50">
              {[
                "Organize client project requests",
                "Generate structured AI brief analysis",
                "Collaborate with your project team",
                "Keep clients updated through a portal",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2 size={19} className="shrink-0 text-blue-200" />
                  {item}
                </div>
              ))}
            </div>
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
            <p className="text-sm font-semibold text-blue-600">
              {isClientIntent ? "CLIENT REGISTRATION" : "GET STARTED"}
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Create your account
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {isClientIntent
                ? "Create your client account to continue with your project brief."
                : "Sign up to start managing your projects with BRIEFORA AI."}
            </p>
          </div>

          <form action={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Full name
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </div>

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
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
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

              <p className="mt-2 text-xs text-slate-500">
                Use at least 8 characters.
              </p>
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
              disabled={isPending || isResending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {showResend && (
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <h3 className="text-sm font-semibold text-blue-900">
                Didn't receive the verification email?
              </h3>

              <p className="mt-1 text-xs leading-5 text-blue-700">
                Check your inbox and spam folder. You can request a fresh
                verification email below.
              </p>

              <button
                type="button"
                onClick={handleResend}
                disabled={isResending || isPending || !email.trim()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isResending ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Sending email...
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} />
                    Resend Verification Email
                  </>
                )}
              </button>

              {resendMessage && (
                <p
                  role="status"
                  className={`mt-3 text-sm ${
                    resendSuccess ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {resendMessage}
                </p>
              )}
            </div>
          )}

          <p className="mt-7 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            By creating an account, you agree to use BRIEFORA AI responsibly.
          </p>
        </section>
      </div>
    </main>
  );
}
