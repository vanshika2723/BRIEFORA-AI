
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Users,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { acceptTeamInvitationAction } from "./actions";

type Props = {
  token: string;
};

export default function AcceptInvitationClient({
  token,
}: Props) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function handleAccept() {
    setMessage("");

    startTransition(async () => {
      const result = await acceptTeamInvitationAction(token);

      setMessage(result.message);
      setSuccess(result.success);

      if (result.success) {
        setTimeout(() => {
          router.push("/app/dashboard");
          router.refresh();
        }, 1200);
      }
    });
  }

  const invalidToken =
    !token || !/^[a-f0-9]{64}$/i.test(token);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 mb-4">
            <Users size={28} />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            BRIEFORA AI
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Team Invitation
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          {success ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 size={30} />
              </div>

              <h2 className="text-xl font-bold text-slate-900">
                Invitation Accepted!
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                You are now a member of the workspace.
                Redirecting to your dashboard...
              </p>

              <Loader2 className="mx-auto mt-5 animate-spin text-violet-600" />
            </div>
          ) : (
            <>
              <div className="text-center">
                <h2 className="text-xl font-bold text-slate-900">
                  You're Invited!
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  You have received an invitation to join a
                  workspace on BRIEFORA AI.
                  Accept the invitation to become a team member.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={20}
                    className="mt-0.5 text-violet-600"
                  />

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Secure invitation
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Your account email will be verified before
                      workspace access is granted.
                    </p>
                  </div>
                </div>
              </div>

              {message && (
                <div className="mt-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle
                    size={18}
                    className="shrink-0"
                  />
                  <p>{message}</p>
                </div>
              )}

              {invalidToken ? (
                <div className="mt-6 rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">
                  This invitation link is invalid or incomplete.
                  Please ask your Agency Admin for a new invitation.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={isPending}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPending ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Accepting Invitation...
                    </>
                  ) : (
                    <>
                      Accept Invitation
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              )}

              <p className="mt-5 text-center text-xs text-slate-500">
                By accepting, you agree to join the invited workspace.
              </p>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            href="/app/login"
            className="font-semibold text-violet-700 hover:text-violet-800"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
