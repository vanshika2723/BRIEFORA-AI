
"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BriefcaseBusiness,
  LayoutDashboard,
  ClipboardList,
  Plus,
  Building2,
  LogOut,
  Menu,
  X,
  Bell,
  FolderKanban,
  Users,
  Settings,
} from "lucide-react";

type Props = {
  children: ReactNode;
  organizationName: string;
  role: string;
  fullName: string;
  signOutAction: (formData: FormData) => void | Promise<void>;
};

const navigation = [
  {
    label: "Dashboard",
    href: "/app/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Project Requests",
    href: "/app/requests",
    icon: ClipboardList,
  },
  {
    label: "Projects",
    href: "/app/projects",
    icon: FolderKanban,
  },
  {
    label: "Team Management",
    href: "/app/team",
    icon: Users,
    adminOnly: true,
  },
  {
    label: "Notifications",
    href: "/app/notifications",
    icon: Bell,
  },
  {
    label: "Settings",
    href: "/app/settings",
    icon: Settings,
  },
  {
    label: "New Project",
    href: "/start-project",
    icon: Plus,
  },
];

export default function DashboardShell({
  children,
  organizationName,
  role,
  fullName,
  signOutAction,
}: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = role === "agency_admin";

  const visibleNavigation = navigation.filter(
    (item) => !item.adminOnly || isAdmin
  );

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const pageTitle = pathname.startsWith("/app/settings")
    ? "Settings"
    : pathname.startsWith("/app/team")
      ? "Team Management"
      : pathname.startsWith("/app/requests")
        ? "Project Requests"
        : pathname.startsWith("/app/notifications")
          ? "Notifications"
          : pathname.startsWith("/app/projects")
            ? "Project Tasks"
            : pathname.startsWith("/start-project")
              ? "New Project"
              : "Dashboard";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <Link
            href="/app/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 p-2.5 text-white shadow-sm">
              <BriefcaseBusiness size={22} />
            </div>

            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">
                BRIEFORA <span className="text-indigo-600">AI</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Workspace Portal
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Organization */}
        <div className="px-4 pt-5">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="rounded-xl bg-indigo-100 p-2.5 text-indigo-600">
              <Building2 size={20} />
            </div>

            <div className="min-w-0">
              <p className="text-xs text-slate-500">Workspace</p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {organizationName}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 pt-7">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Main menu
          </p>

          {visibleNavigation.map(({ label, href, icon: Icon }) => {
            const active =
              pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={19} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User Profile and Sign Out */}
        <div className="shrink-0 border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              {initials}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {fullName}
              </p>

              <p className="text-xs capitalize text-slate-500">
                {role.replaceAll("_", " ")}
              </p>
            </div>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={18} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="min-h-screen min-w-0 lg:ml-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <span className="truncate text-sm font-semibold text-slate-600">
              Workspace / {pageTitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              {initials}
            </div>

            <span className="hidden text-sm font-medium text-slate-700 sm:inline">
              {fullName}
            </span>
          </div>
        </header>

        {/* Main Content */}
        <main className="w-full min-w-0 px-3 py-5 sm:px-5 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
