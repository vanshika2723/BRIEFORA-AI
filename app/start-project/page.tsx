
"use client";

import { useState } from "react";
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
} from "lucide-react";
import { submitProjectRequest } from "@/features/auth/actions";

const projectTypes = [
  { name: "Website", icon: Globe },
  { name: "Web App / SaaS", icon: Code2 },
  { name: "Mobile App", icon: Smartphone },
  { name: "AI Automation", icon: Bot },
  { name: "E-commerce", icon: ShoppingBag },
  { name: "API / Integration", icon: Workflow },
  { name: "Other", icon: BriefcaseBusiness },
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

export default function StartProjectPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(initialData);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referenceCode, setReferenceCode] = useState("");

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
    if (isSubmitting || referenceCode) return;

    setError("");
    setIsSubmitting(true);

    try {
      const brief = {
        problem: form.problem.trim(),
        business: form.business.trim(),
        audience: form.audience.trim(),
        objectives: form.objectives.trim(),
        features: form.features.trim(),
        integrations: form.integrations.trim(),
        constraints: form.constraints.trim(),
        deadline: form.deadline || null,
        budget: form.budget || null,
        references: form.references.trim(),
      };

      const formData = new FormData();

      formData.set("title", form.title.trim());
      formData.set("projectType", form.projectType);
      formData.set("briefJson", JSON.stringify(brief));

      const result = await submitProjectRequest(formData);

      if (!result.success) {
        setError(result.message);
        return;
      }

      setReferenceCode(result.referenceCode);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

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
          className={`${inputClass} resize-none`}
          disabled={!!referenceCode || isSubmitting}
        />
      ) : (
        <input
          value={form[field]}
          onChange={(e) => update(field, e.target.value)}
          placeholder={placeholder}
          className={inputClass}
          disabled={!!referenceCode || isSubmitting}
        />
      )}
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/app/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-700"
        >
          <ArrowLeft size={17} /> Back to Dashboard
        </Link>

        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-violet-700">
            <BriefcaseBusiness size={18} />
            BRIEFORA AI
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Start a new project
          </h1>

          <p className="mt-2 text-slate-500">
            Tell us about your project. We&apos;ll help turn your idea into a
            clear project plan.
          </p>
        </div>

        {!referenceCode && (
          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Step {step + 1} of {steps.length}
              </span>

              <span className="text-sm text-slate-500">
                {Math.round(((step + 1) / steps.length) * 100)}% completed
              </span>
            </div>

            <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-violet-600 transition-all"
                style={{ width: `${((step + 1) / steps.length) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-5 gap-2">
              {steps.map((name, index) => (
                <div key={name} className="text-center">
                  <div
                    className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      index <= step
                        ? "bg-violet-600 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {index < step ? <Check size={15} /> : index + 1}
                  </div>

                  <p
                    className={`mt-2 hidden text-xs sm:block ${
                      index === step
                        ? "font-semibold text-violet-700"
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

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          {referenceCode ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600">
                <CircleCheck size={36} />
              </div>

              <h2 className="text-2xl font-bold text-slate-900">
                Project request submitted!
              </h2>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                Your project brief has been saved successfully. Keep your
                reference code safe for future tracking.
              </p>

              <div className="mx-auto mt-7 max-w-sm rounded-xl border border-violet-200 bg-violet-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                  Your reference code
                </p>

                <p className="mt-2 break-all text-xl font-bold tracking-wide text-violet-900">
                  {referenceCode}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(referenceCode);
                  }}
                  className="mt-4 text-sm font-semibold text-violet-700 hover:text-violet-900"
                >
                  Copy reference code
                </button>
              </div>

              <Link
                href="/app/dashboard"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700"
              >
                Back to Dashboard <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <>
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Project basics
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      First, tell us what you want to build.
                    </p>
                  </div>

                  {renderField(
                    "Project title",
                    "title",
                    "e.g. Business Website with Booking",
                    true
                  )}

                  <div>
                    <label className={labelClass}>
                      Project type <span className="text-red-500">*</span>
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {projectTypes.map(({ name, icon: Icon }) => (
                        <button
                          type="button"
                          key={name}
                          disabled={isSubmitting}
                          onClick={() => update("projectType", name)}
                          className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                            form.projectType === name
                              ? "border-violet-500 bg-violet-50 text-violet-800 ring-2 ring-violet-100"
                              : "border-slate-200 hover:border-violet-300"
                          }`}
                        >
                          <Icon size={20} />
                          <span className="text-sm font-semibold">{name}</span>

                          {form.projectType === name && (
                            <Check className="ml-auto" size={17} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Business & goals
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Help us understand your business and the problem.
                    </p>
                  </div>

                  {renderField(
                    "What problem are you trying to solve?",
                    "problem",
                    "Describe the problem your project should solve...",
                    true,
                    true
                  )}

                  {renderField(
                    "Business / Company",
                    "business",
                    "Your business or company name",
                    true
                  )}

                  {renderField(
                    "Target audience",
                    "audience",
                    "Who will use this product?"
                  )}

                  {renderField(
                    "Main objectives",
                    "objectives",
                    "What do you want to achieve?",
                    true,
                    true
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Project requirements
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      List the features and technical requirements.
                    </p>
                  </div>

                  {renderField(
                    "Required features",
                    "features",
                    "e.g. User login, booking system, admin dashboard, WhatsApp enquiry...",
                    true,
                    true
                  )}

                  {renderField(
                    "Integrations",
                    "integrations",
                    "e.g. WhatsApp, payment gateway, Google Maps..."
                  )}

                  {renderField(
                    "Constraints or special instructions",
                    "constraints",
                    "Any technical, design or business limitations?",
                    false,
                    true
                  )}

                  {renderField(
                    "Reference websites or inspiration",
                    "references",
                    "Paste URLs or describe your design inspiration..."
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Timeline & budget
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Optional details to help plan the project.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={16} /> Preferred deadline
                      </span>
                    </label>

                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={form.deadline}
                      onChange={(e) => update("deadline", e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      <span className="inline-flex items-center gap-2">
                        <IndianRupee size={16} /> Estimated budget
                      </span>
                    </label>

                    <select
                      value={form.budget}
                      onChange={(e) => update("budget", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select budget range</option>
                      <option value="Below ₹25,000">Below ₹25,000</option>
                      <option value="₹25,000 - ₹50,000">₹25,000 - ₹50,000</option>
                      <option value="₹50,000 - ₹1,00,000">
                        ₹50,000 - ₹1,00,000
                      </option>
                      <option value="₹1,00,000 - ₹3,00,000">
                        ₹1,00,000 - ₹3,00,000
                      </option>
                      <option value="Above ₹3,00,000">Above ₹3,00,000</option>
                      <option value="Not decided">Not decided</option>
                    </select>
                  </div>

                  <div className="rounded-xl bg-violet-50 p-4 text-sm text-violet-800">
                    Deadline and budget are optional. You can submit your brief
                    without them.
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Review your project brief
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Check your details before submitting.
                    </p>
                  </div>

                  <div className="space-y-4">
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
                    ).map(([label, value]) => (
                      <div
                        key={label}
                        className="grid gap-1 border-b border-slate-100 pb-3 sm:grid-cols-[170px_1fr]"
                      >
                        <span className="text-sm font-semibold text-slate-500">
                          {label}
                        </span>

                        <span className="whitespace-pre-wrap text-sm text-slate-800">
                          {value || "Not provided"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-800">
                    Your project brief is ready. Submit it to securely save
                    your request.
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </p>
              )}

              <div className="mt-8 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setStep((prev) => Math.max(prev - 1, 0));
                  }}
                  disabled={step === 0 || isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft size={16} /> Previous
                </button>

                {step < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700"
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Submitting...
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
            </>
          )}
        </section>

        <p className="mt-5 text-center text-xs text-slate-400">
          Your project information will be handled securely.
        </p>
      </div>
    </main>
  );
}
