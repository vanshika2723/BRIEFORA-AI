
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { markNotificationReadAction } from "./actions";
import {
  Bell,
  CheckCheck,
  Clock,
  FolderKanban,
  Inbox,
} from "lucide-react";

export const instant = false;

type Notification = {
  id: string;
  project_id: string | null;
  type: string;
  title: string;
  read_at: string | null;
  created_at: string;
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatType(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

export default async function NotificationsPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const {
    data: notifications,
    error,
  } = await supabase
    .from("notifications")
    .select("id, project_id, type, title, read_at, created_at")
    .eq("recipient_user_id", user.id)
    .order("created_at", { ascending: false });

  const items = (notifications ?? []) as Notification[];

  const unreadCount = items.filter(
    (item) => !item.read_at
  ).length;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">

        <div>
          <Link
            href="/app"
            className="text-sm font-medium text-slate-500 hover:text-violet-700"
          >
            ← Back to Dashboard
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-violet-100 p-3 text-violet-700">
                <Bell size={23} />
              </span>

              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Notifications
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Stay updated with your project activities.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-violet-100 bg-violet-50 px-4 py-3">
              <p className="text-xs font-medium text-violet-600">
                Unread Notifications
              </p>
              <p className="mt-1 text-2xl font-bold text-violet-800">
                {unreadCount}
              </p>
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">
              All Notifications
            </h2>

            <span className="text-sm text-slate-500">
              {items.length} total
            </span>
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Unable to load notifications. Please check database permissions.
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-14 text-center">
              <Inbox
                size={36}
                className="mx-auto mb-3 text-slate-300"
              />
              <h3 className="font-semibold text-slate-800">
                No notifications yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Your notifications will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((notification) => (
                <div
                  key={notification.id}
                  className={`rounded-xl border p-4 transition ${
                    notification.read_at
                      ? "border-slate-100 bg-white"
                      : "border-violet-200 bg-violet-50/40"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 gap-3">
                      <span className={`rounded-xl p-2.5 ${
                        notification.read_at
                          ? "bg-slate-100 text-slate-500"
                          : "bg-violet-100 text-violet-700"
                      }`}>
                        {notification.read_at ? (
                          <CheckCheck size={19} />
                        ) : (
                          <Bell size={19} />
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900">
                            {notification.title}
                          </h3>

                          {!notification.read_at && (
                            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700">
                              New
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {formatType(notification.type)}
                        </p>

                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                          <Clock size={13} />
                          {formatDate(notification.created_at)}
                        </p>

                        {notification.project_id && (
                          <Link
                            href={`/app/projects/${notification.project_id}`}
                            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700 hover:text-violet-900"
                          >
                            <FolderKanban size={15} />
                            View Project
                          </Link>
                        )}
                      </div>
                    </div>

                    {!notification.read_at && (
                      <form
                        action={async () => {
                          await markNotificationReadAction(notification.id);
                        }}
                      >
                        <button
                          type="submit"
                          className="shrink-0 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
                        >
                          Mark as Read
                        </button>
                      </form>
                    )}

                    {notification.read_at && (
                      <span className="shrink-0 text-xs font-medium text-emerald-600">
                        Read
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
