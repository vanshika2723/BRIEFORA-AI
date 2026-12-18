
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  Smartphone,
  Bot,
  ShoppingBag,
  Code2,
  Workflow,
  BriefcaseBusiness,
  CalendarDays,
  IndianRupee,
  FileText,
  Loader2,
  CircleCheck,
  Sparkles,
  ShieldCheck,
  ClipboardList,
  Lightbulb,
  Rocket,
  Layers3,
  LogIn,
  UserPlus,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { submitProjectRequest } from "@/features/auth/actions";
import { createClient } from "@/lib/supabase/client";

const DRAFT_KEY = "briefora_project_brief_draft";
const DRAFT_EXPIRY = 24 * 60 * 60 * 1000;

const projectTypes = [
  { name: "Website", icon: Globe, description: "Business websites and landing pages" },
  { name: "Web App / SaaS", icon: Code2, description: "Custom web applications and platforms" },
  { name: "Mobile App", icon: Smartphone, description: "Android and iOS applications" },
  { name: "AI Automation", icon: Bot, description: "AI-powered tools and automation" },
  { name: "E-commerce", icon: ShoppingBag, description: "Online stores and marketplaces" },
  { name: "API / Integration", icon: Workflow, description: "APIs and connected systems" },
  { name: "Other", icon: BriefcaseBusiness, description: "Something unique and different" },
];

const steps = [
  "Project Details",
  "Business & Goals",
  "Requirements",
  "Timeline & Budget",
  "Review",
];

type FormData = {
  title: string;
  projectType: string;
  problem: string;
  business: string;
  audience: string;
  objectives: string;
  features: string;
  integrations: string;
  constraints: string;
  deadline: string;
  budget: string;
  references: string;
};

const initialData: FormData = {
  title: "",
  projectType: "",
  problem: "",
  business: "",
  audience: "",
  objectives: "",
  features: "",
  integrations: "",
  constraints: "",
  deadline: "",
  budget: "",
  references: "",
};

type SavedDraft = {
  form: FormData;
  savedAt: number;
};

function isValidDraft(value: unknown): value is SavedDraft {
  if (!value || typeof value !== "object") return false;

  const draft = value as SavedDraft;

  if (
    !draft.form ||
    typeof draft.form !== "object" ||
    typeof draft.savedAt !== "number"
  ) {
    return false;
  }

  return (
    typeof draft.form.title === "string" &&
    typeof draft.form.projectType === "string" &&
    typeof draft.form.problem === "string" &&
    typeof draft.form.business === "string" &&
    typeof draft.form.audience === "string" &&
    typeof draft.form.objectives === "string" &&
    typeof draft.form.features === "string" &&
    typeof draft.form.integrations === "string" &&
    typeof draft.form.constraints === "string" &&
    typeof draft.form.deadline === "string" &&
    typeof draft.form.budget === "string" &&
    typeof draft.form.references === "string"
  );
}

export default function StartProjectPage() {
  const searchParams = useSearchParams();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(initialData);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referenceCode, setReferenceCode] = useState("");
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  const autoSubmitStarted = useRef(false);
  const mounted = useRef(false);

  const [currentYear, setCurrentYear] = useState(2026);
  const [today, setToday] = useState("");

  useEffect(() => {
    const now = new Date();

    setCurrentYear(now.getFullYear());

    const localDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    setToday(localDate);
  }, []);

  const saveDraft = useCallback((data: FormData) => {
    try {
      const draft: SavedDraft = {
        form: data,
        savedAt: Date.now(),
      };

      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      return true;
    } catch {
      return false;
    }
  }, []);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore browser storage errors.
    }
  }, []);

  const submitBrief = useCallback(
    async (data: FormData) => {
      if (autoSubmitStarted.current || mounted.current === false) return;

      autoSubmitStarted.current = true;
      setIsSubmitting(true);
      setError("");
      setShowAuthPrompt(false);

      try {
        const brief = {
          problem: data.problem.trim(),
          business: data.business.trim(),
          audience: data.audience.trim(),
          objectives: data.objectives.trim(),
          features: data.features.trim(),
          integrations: data.integrations.trim(),
          constraints: data.constraints.trim(),
          deadline: data.deadline || null,
          budget: data.budget || null,
          references: data.references.trim(),
        };

        const formData = new FormData();

        formData.set("title", data.title.trim());
        formData.set("projectType", data.projectType);
        formData.set("briefJson", JSON.stringify(brief));

        const result = await submitProjectRequest(formData);

        if (!result.success) {
          autoSubmitStarted.current = false;
          setError(result.message);
          return;
        }

        clearDraft();
        setReferenceCode(result.referenceCode);
      } catch {
        autoSubmitStarted.current = false;
        setError("Something went wrong. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearDraft]
  );

  // Restore a saved brief after login or email verification.
  useEffect(() => {
    mounted.current = true;

    async function restoreDraft() {
      if (searchParams.get("resume") !== "1") return;

      setIsRestoring(true);

      try {
        const rawDraft = localStorage.getItem(DRAFT_KEY);

        if (!rawDraft) {
          setError("No saved project brief was found. Please start a new brief.");
          setIsRestoring(false);
          return;
        }

        const parsed: unknown = JSON.parse(rawDraft);

        if (!isValidDraft(parsed)) {
          clearDraft();
          setError("Your saved brief could not be restored. Please start again.");
          setIsRestoring(false);
          return;
        }

        if (Date.now() - parsed.savedAt > DRAFT_EXPIRY) {
          clearDraft();
          setError("Your saved brief has expired. Please create a new brief.");
          setIsRestoring(false);
          return;
        }

        setForm(parsed.form);
        setStep(4);
        setDraftRestored(true);

        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          setShowAuthPrompt(true);
          setError("Your brief is saved. Please sign in or create your client account to submit it.");
          setIsRestoring(false);
          return;
        }

        const { data: clientAccounts, error: clientError } =
          await supabase
            .from("client_accounts")
            .select("id")
            .eq("user_id", user.id)
            .limit(1);

        if (clientError) {
          setError("Unable to verify your client account. Please try again.");
          setIsRestoring(false);
          return;
        }

        if (!clientAccounts || clientAccounts.length === 0) {
          setError(
            "This account is not registered as a client. Please sign in with your client account."
          );
          setIsRestoring(false);
          return;
        }

        await submitBrief(parsed.form);
      } catch {
        setError("Unable to restore your saved brief. Please try again.");
      } finally {
        setIsRestoring(false);
      }
    }

    void restoreDraft();

    return () => {
      mounted.current = false;
    };
  }, [searchParams, clearDraft, submitBrief]);

  const update = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const next = () => {
    if (step === 0 && (!form.title.trim() || !form.projectType)) {
      setError("Please enter project title and select project type.");
      return;
    }

    if (
      step === 1 &&
      (!form.problem.trim() ||
        !form.business.trim() ||
        !form.objectives.trim())
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (step === 2 && !form.features.trim()) {
      setError("Please describe your required features.");
      return;
    }

    setError("");
    setStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handleSubmit = async () => {
    if (isSubmitting || referenceCode || isRestoring) return;

    setError("");

    if (
      !form.title.trim() ||
      !form.projectType ||
      !form.problem.trim() ||
      !form.business.trim() ||
      !form.objectives.trim() ||
      !form.features.trim()
    ) {
      setError("Please complete all required fields before submitting.");
      return;
    }

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        const saved = saveDraft(form);

        if (!saved) {
          setError("Unable to save your brief in this browser. Please check your browser storage settings.");
          return;
        }

        setShowAuthPrompt(true);
        setError("Your project brief has been saved. Sign in or create an account to submit it.");
        return;
      }

      const { data: clientAccounts, error: clientError } =
        await supabase
          .from("client_accounts")
          .select("id")
          .eq("user_id", user.id)
          .limit(1);

      if (clientError) {
        setError("Unable to verify your account. Please try again.");
        return;
      }

      if (!clientAccounts || clientAccounts.length === 0) {
        setError(
          "You are signed in with an agency account. Please use a separate client account to submit a project brief."
        );
        return;
      }

      saveDraft(form);
      await submitBrief(form);
    } catch {
      setError("Something went wrong. Please try again.");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition duration-200 placeholder:text-slate-400 hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50";

  const labelClass =
    "mb-2.5 block text-sm font-semibold text-slate-700";

  const renderField = (
    label: string,
    field: keyof FormData,
    placeholder: string,
    required = false,
    multiline = false
  ) => (
    <div>
      <label className={labelClass}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {multiline ? (
        <textarea
          rows={4}
          value={form[field]}
          onChange={(e) => update(field, e.target.value)}
          placeholder={placeholder}
          className={`${inputClass} resize-y`}
          disabled={!!referenceCode || isSubmitting || isRestoring}
        />
      ) : (
        <input
          value={form[field]}
          onChange={(e) => update(field, e.target.value)}
          placeholder={placeholder}
          className={inputClass}
          disabled={!!referenceCode || isSubmitting || isRestoring}
        />
      )}
    </div>
  );

  const clientLoginUrl =
    "/login?intent=client&next=%2Fstart-project%3Fresume%3D1";

  const clientSignupUrl =
    "/signup?intent=client&next=%2Fstart-project%3Fresume%3D1";

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-white px-0 py-5 text-slate-900 sm:py-7">
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-50 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 top-80 h-96 w-96 rounded-full bg-cyan-50 blur-3xl" />

      <div className="relative mx-auto w-full max-w-none px-3 sm:px-5 lg:px-8 xl:px-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="group inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200">
              <Layers3 size={22} />
            </div>

            <div>
              <span className="block text-xl font-extrabold tracking-tight text-slate-900">
                BRIEFORA<span className="text-blue-600">.</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Intelligent Workspace
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </header>

        <section className="mb-8 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            <Sparkles size={15} />
            LET&apos;S BUILD SOMETHING GREAT
          </div>

          <h1 className="mx-auto max-w-4xl text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
            Turn your idea into{" "}
            <span className="text-blue-600">a real project.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            Tell us what you have in mind. We&apos;ll help transform your
            vision into a clear, structured project plan.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-blue-600" />
              Secure submission
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClipboardList size={15} className="text-blue-600" />
              5 simple steps
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb size={15} className="text-blue-600" />
              AI-assisted planning
            </span>
          </div>
        </section>

        {!referenceCode && (
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Your progress
                </p>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  Step {step + 1} of {steps.length} · {steps[step]}
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                {Math.round(((step + 1) / steps.length) * 100)}%
              </span>
            </div>

            <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${((step + 1) / steps.length) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-5 gap-2">
              {steps.map((name, index) => (
                <div key={name} className="text-center">
                  <div
                    className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                      index < step
                        ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                        : index === step
                          ? "bg-blue-600 text-white ring-4 ring-blue-100 shadow-md shadow-blue-200"
                          : "border border-slate-200 bg-slate-50 text-slate-400"
                    }`}
                  >
                    {index < step ? <Check size={16} /> : index + 1}
                  </div>

                  <p
                    className={`mt-2 hidden text-[11px] sm:block ${
                      index === step
                        ? "font-bold text-blue-700"
                        : index < step
                          ? "font-semibold text-slate-600"
                          : "text-slate-400"
                    }`}
                  >
                    {name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 sm:rounded-3xl">
          {referenceCode ? (
            <div className="px-5 py-14 text-center sm:px-10">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600">
                <CircleCheck size={43} />
              </div>

              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
                <Check size={14} />
                SUCCESSFULLY SUBMITTED
              </div>

              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Your project request is in!
              </h2>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                Your project brief has been saved successfully. Keep your
                reference code safe for future tracking.
              </p>

              <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-blue-200 bg-blue-50 p-6">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-blue-600">
                  Your reference code
                </p>

                <p className="mt-3 break-all text-2xl font-extrabold tracking-wide text-slate-950">
                  {referenceCode}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(referenceCode);
                  }}
                  className="mt-5 rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                >
                  Copy reference code
                </button>
              </div>

              <Link
                href="/"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl"
              >
                Back to Home <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 px-4 py-5 sm:px-8 sm:py-7 lg:px-10">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    {step === 0 && <Rocket size={21} />}
                    {step === 1 && <Lightbulb size={21} />}
                    {step === 2 && <ClipboardList size={21} />}
                    {step === 3 && <CalendarDays size={21} />}
                    {step === 4 && <FileText size={21} />}
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {[
                        "Project basics",
                        "Business & goals",
                        "Project requirements",
                        "Timeline & budget",
                        "Review your project brief",
                      ][step]}
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {[
                        "First, tell us what you want to build.",
                        "Help us understand your business and the problem.",
                        "Share the features and technical requirements.",
                        "Help us understand your preferred project timeline.",
                        "Check all your details before submitting.",
                      ][step]}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-4 py-7 sm:px-8 sm:py-9 lg:px-10">
                {isRestoring && (
                  <div className="mb-6 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm font-medium text-blue-700">
                    <Loader2 size={18} className="animate-spin" />
                    Restoring your saved project brief...
                  </div>
                )}

                {draftRestored && !isRestoring && (
                  <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                    <CircleCheck size={18} />
                    Your saved project brief has been restored.
                  </div>
                )}

                {step === 0 && (
                  <div className="space-y-7">
                    {renderField(
                      "Project title",
                      "title",
                      "e.g. Business Website with Booking",
                      true
                    )}

                    <div>
                      <label className={labelClass}>
                        What type of project do you need?{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {projectTypes.map(({ name, icon: Icon, description }) => (
                          <button
                            type="button"
                            key={name}
                            disabled={isSubmitting || isRestoring}
                            onClick={() => update("projectType", name)}
                            className={`group flex items-center gap-3 rounded-2xl border p-4 text-left transition-all duration-200 ${
                              form.projectType === name
                                ? "border-blue-400 bg-blue-50 ring-2 ring-blue-100 shadow-sm"
                                : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/50"
                            }`}
                          >
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                                form.projectType === name
                                  ? "bg-blue-600 text-white"
                                  : "bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-700"
                              }`}
                            >
                              <Icon size={21} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <span className="block text-sm font-bold text-slate-800">
                                {name}
                              </span>
                              <span className="mt-1 block text-xs leading-5 text-slate-500">
                                {description}
                              </span>
                            </div>

                            {form.projectType === name && (
                              <Check className="shrink-0 text-blue-600" size={19} />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-6">
                    {renderField("What problem are you trying to solve?", "problem", "Describe the problem your project should solve...", true, true)}
                    {renderField("Business / Company", "business", "Your business or company name", true)}
                    {renderField("Target audience", "audience", "Who will use this product?")}
                    {renderField("Main objectives", "objectives", "What do you want to achieve?", true, true)}
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    {renderField("Required features", "features", "e.g. User login, booking system, admin dashboard, WhatsApp enquiry...", true, true)}
                    {renderField("Integrations", "integrations", "e.g. WhatsApp, payment gateway, Google Maps...")}
                    {renderField("Constraints or special instructions", "constraints", "Any technical, design or business limitations?", false, true)}
                    {renderField("Reference websites or inspiration", "references", "Paste URLs or describe your design inspiration...")}
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div>
                      <label className={labelClass}>
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays size={16} className="text-blue-600" />
                          Preferred deadline
                        </span>
                      </label>

                      <input
                        type="date"
                        min={today || undefined}
                        value={form.deadline}
                        onChange={(e) => update("deadline", e.target.value)}
                        className={inputClass}
                        disabled={isSubmitting || isRestoring}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="inline-flex items-center gap-2">
                          <IndianRupee size={16} className="text-blue-600" />
                          Estimated budget
                        </span>
                      </label>

                      <select
                        value={form.budget}
                        onChange={(e) => update("budget", e.target.value)}
                        className={inputClass}
                        disabled={isSubmitting || isRestoring}
                      >
                        <option value="">Select budget range</option>
                        <option value="Below ₹25,000">Below ₹25,000</option>
                        <option value="₹25,000 - ₹50,000">₹25,000 - ₹50,000</option>
                        <option value="₹50,000 - ₹1,00,000">₹50,000 - ₹1,00,000</option>
                        <option value="₹1,00,000 - ₹3,00,000">₹1,00,000 - ₹3,00,000</option>
                        <option value="Above ₹3,00,000">Above ₹3,00,000</option>
                        <option value="Not decided">Not decided</option>
                      </select>
                    </div>

                    <div className="flex gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                      <Lightbulb className="mt-0.5 shrink-0 text-blue-600" size={20} />
                      <p className="text-sm leading-6 text-blue-800">
                        Deadline and budget are optional. You can submit your brief without them.
                      </p>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                      <p className="text-sm font-bold text-blue-900">Almost there!</p>
                      <p className="mt-1 text-xs leading-5 text-blue-700">
                        Review your information carefully before submitting your project request.
                      </p>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-slate-200">
                      {(
                        [
                          ["Project title", form.title],
                          ["Project type", form.projectType],
                          ["Problem", form.problem],
                          ["Business", form.business],
                          ["Target audience", form.audience],
                          ["Objectives", form.objectives],
                          ["Required features", form.features],
                          ["Integrations", form.integrations],
                          ["Constraints", form.constraints],
                          ["Deadline", form.deadline],
                          ["Budget", form.budget],
                          ["References", form.references],
                        ] as const
                      ).map(([label, value], index) => (
                        <div
                          key={label}
                          className={`grid gap-1 px-4 py-4 sm:grid-cols-[175px_1fr] ${
                            index % 2 === 0 ? "bg-slate-50" : "bg-white"
                          }`}
                        >
                          <span className="text-xs font-bold text-slate-500">{label}</span>
                          <span className="whitespace-pre-wrap break-words text-sm font-medium text-slate-800">
                            {value || "Not provided"}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                      <ShieldCheck className="mt-0.5 shrink-0 text-emerald-600" size={20} />
                      <p className="text-sm leading-6 text-emerald-800">
                        Your project brief is ready. Submit it to securely save your request.
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-6 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700"
                  >
                    <span className="mt-0.5">!</span>
                    {error}
                  </div>
                )}

                {showAuthPrompt && (
                  <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 shrink-0 text-blue-600" size={22} />
                      <div>
                        <h3 className="font-bold text-slate-900">
                          Your brief is saved!
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-slate-600">
                          Sign in to your client account or create a new one.
                          We&apos;ll restore this brief and submit it after authentication.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Link
                        href={clientLoginUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                      >
                        <LogIn size={17} />
                        Sign in
                      </Link>

                      <Link
                        href={clientSignupUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                      >
                        <UserPlus size={17} />
                        Create client account
                      </Link>
                    </div>
                  </div>
                )}

                <div className="mt-9 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setShowAuthPrompt(false);
                      setStep((prev) => Math.max(prev - 1, 0));
                    }}
                    disabled={step === 0 || isSubmitting || isRestoring}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft size={16} />
                    Previous
                  </button>

                  {step < steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={next}
                      disabled={isSubmitting || isRestoring}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Continue
                      <ArrowRight size={17} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting || isRestoring}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting || isRestoring ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          {isRestoring ? "Restoring..." : "Submitting..."}
                        </>
                      ) : (
                        <>
                          <FileText size={17} />
                          Submit Project Request
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        <footer className="mt-7 flex flex-col items-center justify-center gap-2 pb-5 text-center">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck size={15} className="text-blue-600" />
            Your project information will be handled securely.
          </div>

          <p className="text-[11px] text-slate-400">
            © {currentYear} BRIEFORA AI. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}
