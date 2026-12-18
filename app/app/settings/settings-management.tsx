
"use client";

import { useState, useTransition } from "react";
import {
  UserRound,
  Building2,
  ShieldCheck,
  Save,
  Loader2,
  Mail,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  updateProfileAction,
  updateOrganizationAction,
} from "./actions";
import { requestPasswordReset } from "@/features/auth/actions";

type SettingsManagementProps = {
  initialProfile: {
    fullName: string;
    email: string;
  };
  initialOrganization: {
    name: string;
    role: string;
  };
};

type Feedback = {
  type: "success" | "error";
  message: string;
} | null;

export default function SettingsManagement({
  initialProfile,
  initialOrganization,
}: SettingsManagementProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [organizationName, setOrganizationName] = useState(
    initialOrganization.name
  );

  const [profileFeedback, setProfileFeedback] = useState<Feedback>(null);
  const [organizationFeedback, setOrganizationFeedback] =
    useState<Feedback>(null);
  const [securityFeedback, setSecurityFeedback] = useState<Feedback>(null);

  const [isProfilePending, startProfileTransition] = useTransition();
  const [isOrganizationPending, startOrganizationTransition] =
    useTransition();
  const [isSecurityPending, startSecurityTransition] = useTransition();

  const isAdmin = initialOrganization.role === "agency_admin";

  function handleProfileSave() {
    setProfileFeedback(null);

    startProfileTransition(async () => {
      const result = await updateProfileAction({ fullName });

      setProfileFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
    });
  }

  function handleOrganizationSave() {
    setOrganizationFeedback(null);

    startOrganizationTransition(async () => {
      const result = await updateOrganizationAction({
        name: organizationName,
      });

      setOrganizationFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
    });
  }

  function handlePasswordReset() {
    setSecurityFeedback(null);

    startSecurityTransition(async () => {
      const result = await requestPasswordReset(initialProfile.email);

      setSecurityFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
    });
  }

  function FeedbackMessage({ feedback }: { feedback: Feedback }) {
    if (!feedback) return null;

    return (
      <div
        role="status"
        className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
          feedback.type === "success"
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-red-200 bg-red-50 text-red-700"
        }`}
      >
        {feedback.type === "success" ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <span>{feedback.message}</span>
      </div>
    );
  }

  return (
   <div className="w-full max-w-none space-y-7 pb-10">
      <div>
        <p className="text-sm font-medium text-violet-600">
          Workspace preferences
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage your profile, organization and account security.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Preferences
          </p>

          <a
            href="#profile"
            className="flex items-center gap-3 rounded-xl bg-violet-50 px-3 py-3 text-sm font-semibold text-violet-700"
          >
            <UserRound className="h-4 w-4" />
            My Profile
          </a>

          <a
            href="#organization"
            className="mt-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <Building2 className="h-4 w-4" />
            Organization
          </a>

          <a
            href="#security"
            className="mt-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <ShieldCheck className="h-4 w-4" />
            Security
          </a>
        </aside>

        <div className="space-y-6">
          <section
            id="profile"
            className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                <UserRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  My Profile
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update your personal account information.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    value={initialProfile.email}
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-500 outline-none"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Email address is managed through account authentication.
                </p>
              </div>
            </div>

            <FeedbackMessage feedback={profileFeedback} />

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={handleProfileSave}
                disabled={isProfilePending || fullName.trim().length < 2}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isProfilePending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Profile
              </button>
            </div>
          </section>

          <section
            id="organization"
            className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Organization
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage your agency workspace information.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="organizationName"
                  className="text-sm font-semibold text-slate-700"
                >
                  Organization name
                </label>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  {initialOrganization.role.replaceAll("_", " ")}
                </span>
              </div>

              <input
                id="organizationName"
                type="text"
                value={organizationName}
                onChange={(event) =>
                  setOrganizationName(event.target.value)
                }
                disabled={!isAdmin}
                maxLength={100}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                placeholder="Enter organization name"
              />

              {!isAdmin && (
                <p className="mt-2 text-xs text-slate-500">
                  Only an Agency Admin can change organization settings.
                </p>
              )}
            </div>

            <FeedbackMessage feedback={organizationFeedback} />

            {isAdmin && (
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={handleOrganizationSave}
                  disabled={
                    isOrganizationPending ||
                    organizationName.trim().length < 2
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isOrganizationPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Organization
                </button>
              </div>
            )}
          </section>

          <section
            id="security"
            className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Security
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Protect your account and manage password access.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-white p-2 text-slate-600 shadow-sm">
                  <LockKeyhole className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Password
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Receive a secure email link to reset your password.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={isSecurityPending || !initialProfile.email}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSecurityPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Send Reset Link
              </button>
            </div>

            <FeedbackMessage feedback={securityFeedback} />

            <p className="mt-4 text-xs leading-5 text-slate-400">
              For your security, password changes are completed through the
              verified email reset process.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
