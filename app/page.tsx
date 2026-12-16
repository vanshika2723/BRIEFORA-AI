"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  FolderKanban,
  Layers3,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

const features = [
  {
    icon: ClipboardList,
    title: "Smart Client Intake",
    description:
      "Collect project requirements through a structured brief instead of endless email conversations.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Bot,
    title: "AI Brief Analysis",
    description:
      "Turn unstructured ideas into organized requirements, assumptions, risks, and delivery phases.",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: FolderKanban,
    title: "Project Workspace",
    description:
      "Manage milestones, tasks, priorities, assignments, and project progress in one place.",
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description:
      "Bring agency administrators, project managers, and team members together.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: MessageSquare,
    title: "Client Portal",
    description:
      "Keep clients informed with published milestones, project updates, and clarifications.",
    color: "bg-orange-50 text-orange-600",
  },
  {
    icon: ShieldCheck,
    title: "Secure Access",
    description:
      "Keep client information and internal agency discussions protected with role-based access.",
    color: "bg-indigo-50 text-indigo-600",
  },
];

const steps = [
  {
    number: "01",
    title: "Submit a project brief",
    description:
      "Clients share their business goals, requirements, budget, timeline, and project details.",
  },
  {
    number: "02",
    title: "Let AI organize the brief",
    description:
      "AI prepares a structured analysis with requirements, risks, assumptions, and suggested phases.",
  },
  {
    number: "03",
    title: "Review and approve",
    description:
      "Agency managers review the AI draft, make changes, and approve the project scope.",
  },
  {
    number: "04",
    title: "Deliver with confidence",
    description:
      "Teams manage tasks and milestones while clients track published project updates.",
  },
];

const faqs = [
  {
    question: "What is BRIEFORA AI?",
    answer:
      "BRIEFORA AI is an intelligent agency workspace that helps organize client briefs, plan projects, collaborate with teams, and track delivery.",
  },
  {
    question: "How does AI analyze project briefs?",
    answer:
      "AI organizes the submitted information into requirements, assumptions, potential risks, and suggested delivery phases.",
  },
  {
    question: "Are AI-generated project plans automatically approved?",
    answer:
      "No. AI-generated results are drafts. A project manager reviews and approves the scope before it becomes an approved project plan.",
  },
  {
    question: "Can clients track project progress?",
    answer:
      "Yes. Clients can follow published milestones, project updates, and clarifications through their client portal.",
  },
  {
    question: "Who can use BRIEFORA?",
    answer:
      "Agency administrators, project managers, delivery teams, and clients can use the platform according to their assigned roles.",
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="min-h-screen w-full overflow-hidden bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-100 bg-white/95 backdrop-blur">
        <nav className="flex min-h-20 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" onClick={closeMenu} className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200">
              <Layers3 size={22} />
            </div>
            <div>
              <span className="block text-xl font-extrabold tracking-tight">
                BRIEFORA<span className="text-blue-600">.</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Intelligent Workspace
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-7 lg:flex">
            <a href="#about" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">About</a>
            <a href="#features" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">How it works</a>
            <a href="#workflow" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">Workflow</a>
            <a href="#security" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">Security</a>
            <a href="#faqs" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">FAQs</a>
          </div>

          <div className="hidden items-center gap-3 sm:flex">
            <Link href="/login" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              Log in
            </Link>
            <Link href="/start-project" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700">
              Start a Project <ArrowUpRight size={16} />
            </Link>
          </div>

          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 sm:hidden"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </nav>

        {menuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg sm:hidden">
            <div className="flex flex-col gap-1">
              {[
                ["About", "#about"],
                ["Features", "#features"],
                ["How it works", "#how-it-works"],
                ["Workflow", "#workflow"],
                ["Security & Privacy", "#security"],
                ["FAQs", "#faqs"],
              ].map(([label, href]) => (
                <a key={href} href={href} onClick={closeMenu} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  {label}
                </a>
              ))}
              <Link href="/login" onClick={closeMenu} className="rounded-lg px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Log in</Link>
              <Link href="/start-project" onClick={closeMenu} className="mt-2 rounded-lg bg-blue-600 px-4 py-3 text-center text-sm font-bold text-white">Start a Project</Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative w-full px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pb-28">
        <div className="pointer-events-none absolute -right-40 -top-32 h-[500px] w-[500px] rounded-full bg-blue-50 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 top-40 h-[350px] w-[350px] rounded-full bg-cyan-50 blur-3xl" />

        <div className="relative grid w-full items-center gap-14 lg:grid-cols-2 lg:gap-10">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
              <Sparkles size={14} /> AI-POWERED PROJECT DELIVERY
            </div>

            <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.1] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
              From client brief to{" "}
              <span className="text-blue-600">project delivery.</span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Transform scattered client ideas into structured project plans.
              Analyze requirements with AI, collaborate with your team, and
              deliver projects with complete clarity.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Link href="/start-project" className="inline-flex items-center justify-center gap-3 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700">
                Submit Your Project Brief <ArrowRight size={18} />
              </Link>
              <a href="#how-it-works" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-4 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50">
                Explore How It Works <ChevronRight size={17} />
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-emerald-500" /> Structured requirements</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-emerald-500" /> Human-approved scope</span>
            </div>
          </div>

          {/* Workspace Preview */}
          <div className="relative mx-auto w-full max-w-2xl lg:ml-auto">
            <div className="absolute -inset-5 rounded-[32px] bg-gradient-to-br from-blue-100 via-white to-cyan-100 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/80">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white"><FolderKanban size={19} /></div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Project Workspace</p>
                    <p className="text-[11px] text-slate-400">Agency overview</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">Preview</span>
              </div>

              <div className="grid grid-cols-3 gap-3 p-5">
                {[
                  { label: "Requests", value: "24", icon: FileText },
                  { label: "Projects", value: "12", icon: FolderKanban },
                  { label: "Team", value: "08", icon: Users },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <item.icon size={17} className="mb-3 text-blue-600" />
                    <p className="text-xl font-extrabold text-slate-900">{item.value}</p>
                    <p className="mt-1 text-[10px] font-medium text-slate-500">{item.label}</p>
                  </div>
                ))}
              </div>

              <div className="px-5 pb-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-800">Recent project brief</p>
                  <Link href="/start-project" className="text-xs font-semibold text-blue-600 hover:text-blue-700">Start new</Link>
                </div>
                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800">E-commerce Platform</p>
                      <p className="mt-1 text-xs text-slate-400">Sample project · Website Development</p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">In Review</span>
                  </div>
                  <div className="mt-5 rounded-lg bg-blue-50/80 p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <Sparkles size={15} className="text-blue-600" />
                      <span className="text-xs font-bold text-blue-800">AI Brief Analysis</span>
                    </div>
                    <p className="text-xs leading-6 text-slate-600">
                      Requirements organized into business goals, features,
                      integrations, and delivery phases.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Requirements", "Delivery phases", "Risk review"].map((tag) => (
                        <span key={tag} className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-slate-600">{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600"><Zap size={16} /></div>
                    <div>
                      <p className="text-xs font-bold text-slate-700">AI-assisted planning</p>
                      <p className="text-[10px] text-slate-400">Human approval required</p>
                    </div>
                  </div>
                  <CheckCircle2 size={18} className="text-emerald-500" />
                </div>
              </div>
            </div>
            <div className="absolute -bottom-7 -left-5 hidden items-center gap-3 rounded-xl border border-slate-100 bg-white p-4 shadow-xl sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><ShieldCheck size={21} /></div>
              <div>
                <p className="text-xs font-bold text-slate-800">Access controls</p>
                <p className="text-[10px] text-slate-400">Role-based visibility</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="w-full bg-white px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto w-full text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-600">About BRIEFORA</span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Bringing clarity to every project.</h2>
          <p className="mx-auto mt-6 max-w-4xl text-base leading-8 text-slate-600">
            BRIEFORA AI is an intelligent agency workspace that transforms scattered client ideas into structured project plans. It combines AI-powered brief analysis, human review, team collaboration, and transparent project tracking in one connected platform.
          </p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="w-full border-y border-slate-100 bg-slate-50/70 px-4 py-20 sm:px-6 lg:px-8">
        <div className="w-full">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-600">Everything in one workspace</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Everything your agency needs to deliver better.</h2>
            <p className="mx-auto mt-5 max-w-3xl leading-7 text-slate-600">One connected workspace for client onboarding, AI analysis, team collaboration, and transparent project delivery.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/60">
                <div className={`mb-6 flex h-12 w-12 items-center justify-center rounded-xl ${feature.color}`}><feature.icon size={23} /></div>
                <h3 className="text-lg font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-500">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="w-full px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid w-full gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-600">Simple process</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">From first conversation to final delivery.</h2>
            <p className="mt-5 max-w-xl leading-8 text-slate-600">BRIEFORA AI connects every stage of the agency workflow so nothing gets lost between the client, manager, and delivery team.</p>
            <Link href="/start-project" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700">Start your project <ArrowRight size={17} /></Link>
          </div>
          <div className="space-y-5">
            {steps.map((step) => (
              <div key={step.number} className="flex gap-5 rounded-2xl border border-slate-100 bg-white p-6 transition hover:border-blue-100 hover:shadow-lg hover:shadow-slate-100">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-600">{step.number}</div>
                <div>
                  <h3 className="font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-500">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="w-full bg-slate-950 px-4 py-20 text-white sm:px-6 lg:px-8">
        <div className="w-full">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-300">Built for clarity</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">A better way to manage every project.</h2>
            <p className="mx-auto mt-5 max-w-3xl leading-7 text-slate-400">AI helps organize the work. Your people make the decisions. Clients stay informed at every stage.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { title: "For Agency Admins", description: "Manage your organization, team access, and project pipeline.", icon: ShieldCheck },
              { title: "For Project Managers", description: "Review AI analysis, approve scopes, and coordinate delivery.", icon: ClipboardList },
              { title: "For Clients", description: "Submit briefs and securely follow project progress.", icon: Users },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-7">
                <item.icon size={25} className="text-blue-300" />
                <h3 className="mt-6 text-lg font-bold">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-300">
            {["Client submits brief", "AI organizes details", "Manager reviews", "Team delivers", "Client tracks progress"].map((label, index) => (
              <div key={label} className="flex items-center gap-3">
                <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2">{label}</span>
                {index !== 4 && <ArrowRight size={14} className="text-blue-300" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Privacy */}
      <section id="security" className="w-full bg-slate-50 px-4 py-20 sm:px-6 lg:px-8">
        <div className="w-full text-center">
          <ShieldCheck size={42} className="mx-auto text-blue-600" />
          <span className="mt-5 block text-xs font-extrabold uppercase tracking-[0.2em] text-blue-600">Security & Privacy</span>
          <h2 className="mt-4 text-3xl font-extrabold text-slate-950 sm:text-4xl">Your projects. Your data. Your control.</h2>
          <p className="mx-auto mt-5 max-w-3xl leading-8 text-slate-600">BRIEFORA is designed around role-based access and controlled project visibility to help protect client information and internal agency discussions.</p>
          <div className="mt-10 grid gap-5 text-left sm:grid-cols-3">
            {[
              ["Role-Based Access", "Access is organized around user roles and permissions."],
              ["Human Review", "AI-generated project scopes are reviewed before approval."],
              ["Privacy Awareness", "Collect only the information needed to manage projects."],
            ].map(([title, description]) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <ShieldCheck className="text-blue-600" size={23} />
                <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="w-full px-4 py-20 sm:px-6 lg:px-8">
        <div className="w-full">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-600">FAQs</span>
            <h2 className="mt-4 text-3xl font-extrabold text-slate-950 sm:text-4xl">Frequently asked questions</h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600">Quick answers to help you understand how BRIEFORA works.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-xl border border-slate-200 bg-white p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-800">
                  {faq.question}
                  <span className="shrink-0 text-xl text-blue-600 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 text-sm leading-7 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="w-full px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full rounded-3xl bg-blue-600 px-6 py-16 text-center shadow-2xl shadow-blue-200 sm:px-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-white"><Sparkles size={27} /></div>
          <h2 className="mx-auto mt-7 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Ready to turn your next idea into a structured project?</h2>
          <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">Start with a project brief. Let BRIEFORA AI help organize the requirements and bring your delivery team together.</p>
          <Link href="/start-project" className="mt-9 inline-flex items-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-bold text-blue-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50">
            Submit Your Project Brief <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full border-t border-slate-100 bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex w-full flex-col justify-between gap-7 sm:flex-row sm:items-center">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white"><Layers3 size={19} /></div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">BRIEFORA<span className="text-blue-600">.</span></span>
          </Link>
          <p className="text-sm text-slate-500">
  © 2026 BRIEFORA AI. All rights reserved.
</p>
          <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-500">
            <Link href="/login" className="transition hover:text-blue-600">Log in</Link>
            <a href="#security" className="transition hover:text-blue-600">Privacy & Security</a>
            <Link href="/start-project" className="transition hover:text-blue-600">Start a Project</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
