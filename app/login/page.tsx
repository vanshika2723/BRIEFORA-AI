
"use client";

import { useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { signIn } from "@/features/auth/actions";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [signupHref, setSignupHref] = useState("/signup");

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());

    const params = new URLSearchParams(window.location.search);
    const intent = params.get("intent");
    const next = params.get("next");

    if (intent === "client") {
      const signupParams = new URLSearchParams();
      signupParams.set("intent", "client");

      if (
        next &&
        next.startsWith("/") &&
        !next.startsWith("//") &&
        !next.includes("\\")
      ) {
        signupParams.set("next", next);
      }

      setSignupHref(`/signup?${signupParams.toString()}`);
    }
  }, []);

  function getSafeNextPath() {
    if (typeof window === "undefined") {
      return null;
    }

    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");

    if (
      !next ||
      !next.startsWith("/") ||
      next.startsWith("//") ||
      next.includes("\\")
    ) {
      return null;
    }

    try {
      const requestedUrl = new URL(next, window.location.origin);

      if (requestedUrl.origin !== window.location.origin) {
        return null;
      }

      return (
        requestedUrl.pathname +
        requestedUrl.search +
        requestedUrl.hash
      );
    } catch {
      return null;
    }
  }

  function handleSubmit(formData: FormData) {
    setMessage("");

    startTransition(async () => {
      const result = await signIn(formData);

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      try {
        const supabase = createClient();

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          setMessage("Unable to verify your account. Please sign in again.");
          return;
        }

        const { data: clientAccounts, error: clientError } =
          await supabase
            .from("client_accounts")
            .select("id")
            .eq("user_id", user.id)
            .limit(1);

        if (clientError) {
          setMessage(
            "Unable to determine your account type. Please try again."
          );
          return;
        }

        const nextPath = getSafeNextPath();

        if (nextPath) {
          router.push(nextPath);
        } else if (clientAccounts && clientAccounts.length > 0) {
          router.push("/client/dashboard");
        } else {
          router.push("/app/dashboard");
        }

        router.refresh();
      } catch {
        setMessage("Something went wrong. Please try again.");
      }
    });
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
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
              Welcome back
            </p>
            <h1 className="max-w-md text-4xl font-bold leading-tight">
              Your projects, team and clients in one place.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-blue-100">
              Sign in to continue reviewing briefs, organizing delivery
              workflows and keeping your projects moving.
            </p>
          </div>

          <p className="text-sm text-blue-200">
            © {currentYear ?? "2026"} BRIEFORA AI. All rights reserved.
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
              ACCOUNT ACCESS
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Welcome back
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter your account details to access your workspace.
            </p>
          </div>

          <form action={handleSubmit} className="space-y-5">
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
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <Link
                  href="/app/forgot-password"
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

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
                  autoComplete="current-password"
                  placeholder="Enter your password"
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
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link
              href={signupHref}
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Create account
            </Link>
          </p>

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Secure access to your BRIEFORA AI workspace.
          </p>
        </section>
      </div>
    </main>
  );
}
