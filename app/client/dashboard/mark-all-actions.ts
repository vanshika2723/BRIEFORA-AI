
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markAllNotificationsAsRead() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      message: "Please login to continue.",
    };
  }

  const { error } = await supabase
    .from("notifications")
    .update({
      read_at: new Date().toISOString(),
    })
    .eq("recipient_user_id", user.id)
    .is("read_at", null);

  if (error) {
    console.error("Mark all notifications as read error:", error);

    return {
      success: false,
      message: "Unable to mark notifications as read.",
    };
  }

  revalidatePath("/client/dashboard");

  return {
    success: true,
    message: "All notifications marked as read.",
  };
}
