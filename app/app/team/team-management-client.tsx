
"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserCheck,
  UserX,
  Clock3,
  Search,
  ShieldCheck,
  MoreHorizontal,
  RefreshCw,
  Mail,
  X,
  UserPlus,
  Loader2,
} from "lucide-react";

import {
  updateMemberRoleAction,
  updateMemberStatusAction,
  createTeamInvitationAction,
} from "./actions";

type TeamMember = {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  status: string;
  created_at: string;
  isCurrentUser: boolean;
};

type Props = {
  initialMembers: TeamMember[];
  currentUserId: string;
};

const roleLabels: Record<string, string> = {
  agency_admin: "Agency Admin",
  project_manager: "Project Manager",
  team_member: "Team Member",
};

const statusStyles: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-slate-100 text-slate-600 border-slate-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};

export default function TeamManagementClient({
  initialMembers,
  currentUserId,
}: Props) {
  const router = useRouter();

  const [members, setMembers] = useState(initialMembers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success"
  );

  const [isPending, startTransition] = useTransition();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Invitation state
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("team_member");
  const [isInviting, setIsInviting] = useState(false);

  const stats = useMemo(() => {
    return {
      total: members.length,
      active: members.filter((m) => m.status === "active").length,
      inactive: members.filter((m) => m.status === "inactive").length,
      pending: members.filter((m) => m.status === "pending").length,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const matchesSearch =
        member.full_name.toLowerCase().includes(search.toLowerCase()) ||
        member.user_id.toLowerCase().includes(search.toLowerCase());

      const matchesRole =
        roleFilter === "all" || member.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" || member.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [members, search, roleFilter, statusFilter]);

  function showMessage(
    text: string,
    type: "success" | "error"
  ) {
    setMessage(text);
    setMessageType(type);
  }

  function handleRoleChange(member: TeamMember, newRole: string) {
    if (member.isCurrentUser || newRole === member.role) return;

    const confirmed = window.confirm(
      `Change ${member.full_name}'s role to ${roleLabels[newRole]}?`
    );

    if (!confirmed) return;

    setMessage("");
    setUpdatingId(member.id);

    startTransition(async () => {
      try {
        const result = await updateMemberRoleAction(
          member.id,
          newRole
        );

        showMessage(
          result.message,
          result.success ? "success" : "error"
        );

        if (result.success) {
          setMembers((previous) =>
            previous.map((item) =>
              item.id === member.id
                ? { ...item, role: newRole }
                : item
            )
          );

          router.refresh();
        }
      } catch {
        showMessage("Something went wrong while updating the role.", "error");
      } finally {
        setUpdatingId(null);
      }
    });
  }

  function handleStatusChange(member: TeamMember, newStatus: string) {
    if (member.isCurrentUser || newStatus === member.status) return;

    const action =
      newStatus === "active" ? "activate" : "change the status of";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${member.full_name}?`
    );

    if (!confirmed) return;

    setMessage("");
    setUpdatingId(member.id);

    startTransition(async () => {
      try {
        const result = await updateMemberStatusAction(
          member.id,
          newStatus
        );

        showMessage(
          result.message,
          result.success ? "success" : "error"
        );

        if (result.success) {
          setMembers((previous) =>
            previous.map((item) =>
              item.id === member.id
                ? { ...item, status: newStatus }
                : item
            )
          );

          router.refresh();
        }
      } catch {
        showMessage("Something went wrong while updating status.", "error");
      } finally {
        setUpdatingId(null);
      }
    });
  }

  function handleInviteSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!inviteEmail.trim()) {
      showMessage("Please enter an email address.", "error");
      return;
    }

    setMessage("");
    setIsInviting(true);

    startTransition(async () => {
      try {
        const result = await createTeamInvitationAction(
          inviteEmail,
          inviteRole
        );

        showMessage(
          result.message,
          result.success ? "success" : "error"
        );

        if (result.success) {
          setInviteEmail("");
          setInviteRole("team_member");
          setShowInvite(false);
          router.refresh();
        }
      } catch {
        showMessage("Something went wrong while sending the invitation.", "error");
      } finally {
        setIsInviting(false);
      }
    });
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
            <Users size={16} />
            Workspace Administration
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Team Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your workspace members, roles and access status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInvite(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <UserPlus size={16} />
            Invite Member
          </button>

          <button
            type="button"
            onClick={() => router.refresh()}
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Members"
          value={stats.total}
          icon={<Users size={20} />}
          color="blue"
        />

        <StatCard
          label="Active Members"
          value={stats.active}
          icon={<UserCheck size={20} />}
          color="emerald"
        />

        <StatCard
          label="Inactive Members"
          value={stats.inactive}
          icon={<UserX size={20} />}
          color="slate"
        />

        <StatCard
          label="Pending Members"
          value={stats.pending}
          icon={<Clock3 size={20} />}
          color="amber"
        />
      </div>

      {/* Feedback */}
      {message && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            messageType === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
          >
            <option value="all">All Roles</option>
            <option value="agency_admin">Agency Admin</option>
            <option value="project_manager">Project Manager</option>
            <option value="team_member">Team Member</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Team members */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Workspace Members</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredMembers.length} of {members.length} members
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} className="text-emerald-600" />
            Admin access controls
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Users size={22} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              No team members found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Member</th>
                    <th className="px-5 py-3 font-semibold">Role</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Joined</th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.map((member) => (
                    <MemberRow
                      key={member.id}
                      member={member}
                      isUpdating={isPending && updatingId === member.id}
                      onRoleChange={handleRoleChange}
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredMembers.map((member) => (
                <div key={member.id} className="space-y-4 p-4">
                  <div className="flex items-center gap-3">
                    <Avatar member={member} />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {member.full_name}
                        {member.isCurrentUser && (
                          <span className="ml-2 text-xs font-medium text-blue-600">
                            You
                          </span>
                        )}
                      </p>

                      <p className="truncate text-xs text-slate-500">
                        {member.user_id}
                      </p>
                    </div>

                    <StatusBadge status={member.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-500">
                        Role
                      </label>

                      <select
                        value={member.role}
                        disabled={member.isCurrentUser || isPending}
                        onChange={(e) =>
                          handleRoleChange(member, e.target.value)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        {Object.entries(roleLabels).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-slate-500">
                        Status
                      </label>

                      <select
                        value={member.status}
                        disabled={member.isCurrentUser || isPending}
                        onChange={(e) =>
                          handleStatusChange(member, e.target.value)
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="pending">Pending</option>
                      </select>
                    </div>
                  </div>

                  {member.isCurrentUser && (
                    <p className="text-xs text-blue-600">
                      Your own admin role and status are protected.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Access information */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <ShieldCheck
          size={20}
          className="mt-0.5 shrink-0 text-blue-600"
        />

        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Workspace access protection
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            Only Agency Admins can manage team roles and statuses.
            Your own active admin membership cannot be changed from this page.
          </p>
        </div>
      </div>

      {/* Invite Member Modal */}
      {showInvite && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isInviting) {
              setShowInvite(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Mail size={21} />
                </div>

                <h2 className="mt-4 text-xl font-bold text-slate-900">
                  Invite Team Member
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Send an invitation to join your workspace.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowInvite(false)}
                disabled={isInviting}
                aria-label="Close invitation form"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="invite-email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>

                <input
                  id="invite-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="member@example.com"
                  disabled={isInviting}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-role"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Assign Role
                </label>

                <select
                  id="invite-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  disabled={isInviting}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 disabled:opacity-60"
                >
                  <option value="team_member">Team Member</option>
                  <option value="project_manager">Project Manager</option>
                </select>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                <p className="text-xs leading-5 text-blue-700">
                  The invitation will be sent to this email address.
                  Invitations are valid for 7 days.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  disabled={isInviting}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isInviting || isPending}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isInviting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail size={16} />
                      Send Invitation
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "emerald" | "slate" | "amber";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-100 text-slate-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles[color]}`}
        >
          {icon}
        </div>
        <MoreHorizontal size={20} className="text-slate-300" />
      </div>

      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

function Avatar({ member }: { member: TeamMember }) {
  if (member.avatar_url) {
    return (
      <img
        src={member.avatar_url}
        alt={member.full_name}
        className="h-10 w-10 rounded-full border border-slate-200 object-cover"
      />
    );
  }

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
      {member.full_name.charAt(0).toUpperCase()}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
        statusStyles[status] || statusStyles.inactive
      }`}
    >
      {status}
    </span>
  );
}

function MemberRow({
  member,
  isUpdating,
  onRoleChange,
  onStatusChange,
}: {
  member: TeamMember;
  isUpdating: boolean;
  onRoleChange: (member: TeamMember, role: string) => void;
  onStatusChange: (member: TeamMember, status: string) => void;
}) {
  return (
    <tr className="transition hover:bg-slate-50/70">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar member={member} />

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {member.full_name}
              {member.isCurrentUser && (
                <span className="ml-2 text-xs font-medium text-blue-600">
                  You
                </span>
              )}
            </p>

            <p className="max-w-48 truncate text-xs text-slate-500">
              {member.user_id}
            </p>
          </div>
        </div>
      </td>

      <td className="px-5 py-4">
        <select
          value={member.role}
          disabled={member.isCurrentUser || isUpdating}
          onChange={(e) => onRoleChange(member, e.target.value)}
          className="max-w-44 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
        >
          {Object.entries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </td>

      <td className="px-5 py-4">
        <select
          value={member.status}
          disabled={member.isCurrentUser || isUpdating}
          onChange={(e) => onStatusChange(member, e.target.value)}
          className={`rounded-lg border px-3 py-2 text-xs font-semibold outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
            statusStyles[member.status] || statusStyles.inactive
          }`}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="pending">Pending</option>
        </select>
      </td>

     <td className="px-5 py-4 text-sm text-slate-500">
  {formatJoinedDate(member.created_at)}
</td>

      <td className="px-5 py-4 text-right">
        {isUpdating ? (
          <span className="inline-flex items-center gap-2 text-xs text-blue-600">
            <RefreshCw size={14} className="animate-spin" />
            Saving
          </span>
        ) : member.isCurrentUser ? (
          <span className="text-xs font-medium text-slate-400">
            Admin
          </span>
        ) : (
          <span className="text-xs text-slate-400">Manage above</span>
        )}
      </td>
    </tr>
  );
}
function formatJoinedDate(dateString: string) {
  const datePart = dateString.slice(0, 10);
  const [year, month, day] = datePart.split("-");

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const monthIndex = Number(month) - 1;

  if (
    !year ||
    !day ||
    !months[monthIndex]
  ) {
    return "—";
  }

  return `${day} ${months[monthIndex]} ${year}`;
}