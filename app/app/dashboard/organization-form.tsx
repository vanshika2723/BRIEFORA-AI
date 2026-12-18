
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  LoaderCircle,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Users,
  FolderKanban,
  ClipboardCheck,
  CheckCircle2,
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
    <section className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
      <div className="grid lg:grid-cols-[0.9fr_1.1fr]">

        {/* Left Information Panel */}
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-7 text-white sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-16 h-64 w-64 rounded-full border-[35px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl" />

          <div className="relative">

            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-indigo-50">
              <Sparkles size={14} />
              YOUR WORKSPACE STARTS HERE
            </div>

            <h2 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">
              Turn great ideas into
              <span className="block text-indigo-200">
                great projects.
              </span>
            </h2>

            <p className="mt-4 text-sm leading-7 text-indigo-100">
              Create your agency workspace and bring your
              clients, team and project delivery together
              in one organized place.
            </p>

            <div className="mt-10 space-y-5">
              {[
                {
                  icon: ClipboardCheck,
                  title: "Manage client briefs",
                  description: "Organize incoming project requests.",
                },
                {
                  icon: FolderKanban,
                  title: "Track project delivery",
                  description: "Keep projects and tasks on track.",
                },
                {
                  icon: Users,
                  title: "Work as a team",
                  description: "Bring your agency team together.",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="rounded-xl bg-white/15 p-2.5">
                      <Icon size={19} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-indigo-100">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-12 border-t border-white/20 pt-5">
              <div className="flex items-center gap-2 text-xs text-indigo-100">
                <ShieldCheck size={16} />
                Your workspace is protected by access controls.
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <div className="mb-7">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Building2 size={27} />
            </div>

            <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Sparkles size={14} />
              Workspace setup
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Create your organization
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Let's get your agency workspace ready.
              Enter your organization name to get started.
            </p>
          </div>

          <form action={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="organizationName"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Organization name
              </label>

              <div className="relative">
                <Building2
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="organizationName"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="e.g. Vanshika Digital Solutions"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50"
                />
              </div>

              <p className="mt-2 text-xs text-slate-400">
                You can manage your organization details later.
              </p>
            </div>

            {message && (
              <div
                role="alert"
                className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
                  success
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {success && <CheckCircle2 size={18} className="shrink-0" />}
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-indigo-600/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isPending ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Creating workspace...
                </>
              ) : (
                <>
                  Create Workspace
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-white p-2 text-indigo-600 shadow-sm">
                <ShieldCheck size={19} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Agency Admin access
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  You will automatically become the Agency Admin
                  of the organization you create.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-7 text-center text-xs text-slate-400">
            BRIEFORA AI · Intelligent Client Brief-to-Delivery Workspace
          </p>
        </div>
      </div>
    </section>
  );
}
