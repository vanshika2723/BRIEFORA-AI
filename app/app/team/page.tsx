
import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TeamManagementClient from "./team-management-client";

export const metadata = {
  title: "Team Management | BRIEFORA AI",
};

export default function TeamPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <p className="text-sm text-slate-500">
            Loading team management...
          </p>
        </div>
      }
    >
      <TeamPageContent />
    </Suspense>
  );
}

async function TeamPageContent() {
  // Allow request-time operations before Supabase accesses the clock.
  await io();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: currentMembership, error: membershipError } =
    await supabase
      .from("memberships")
      .select("organization_id, role, status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

  if (membershipError || !currentMembership) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8">
        <h1 className="text-xl font-bold text-slate-900">
          Workspace Membership Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          An active workspace membership is required to access team management.
        </p>
      </div>
    );
  }

  if (currentMembership.role !== "agency_admin") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8">
        <h1 className="text-xl font-bold text-slate-900">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Only Agency Admins can manage workspace team members.
        </p>
      </div>
    );
  }

  const { data: membershipRows, error: teamError } = await supabase
    .from("memberships")
    .select("id, user_id, role, status, created_at")
    .eq("organization_id", currentMembership.organization_id)
    .order("created_at", { ascending: false });

  if (teamError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-800">
          Unable to load team members
        </h2>
        <p className="mt-2 text-sm text-red-700">
          {teamError.message}
        </p>
      </div>
    );
  }

  const userIds = [
    ...new Set((membershipRows || []).map((member) => member.user_id)),
  ];

  let profiles: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
  }[] = [];

  if (userIds.length > 0) {
    const { data: profileRows, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", userIds);

    if (profileError) {
      return (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <h2 className="font-semibold text-red-800">
            Unable to load team profiles
          </h2>
          <p className="mt-2 text-sm text-red-700">
            {profileError.message}
          </p>
        </div>
      );
    }

    profiles = profileRows || [];
  }

  const profileMap = new Map(
    profiles.map((profile) => [profile.id, profile])
  );

  const teamMembers = (membershipRows || []).map((member) => {
    const profile = profileMap.get(member.user_id);

    return {
      id: member.id,
      user_id: member.user_id,
      full_name: profile?.full_name || "Team Member",
      avatar_url: profile?.avatar_url || null,
      role: member.role,
      status: member.status,
      created_at: member.created_at,
      isCurrentUser: member.user_id === user.id,
    };
  });

  return (
    <TeamManagementClient
      initialMembers={teamMembers}
      currentUserId={user.id}
    />
  );
}
