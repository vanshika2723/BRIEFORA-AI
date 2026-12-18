
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markNotificationAsRead(notificationId: string) {
  if (!notificationId) {
    return {
      success: false,
      message: "Invalid notification.",
    };
  }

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

  const { data, error } = await supabase
    .from("notifications")
    .update({
      read_at: new Date().toISOString(),
    })
    .eq("id", notificationId)
    .eq("recipient_user_id", user.id)
    .is("read_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Mark notification as read error:", error);

    return {
      success: false,
      message: "Unable to update notification.",
    };
  }

  if (!data) {
    return {
      success: false,
      message: "Notification was already read or not found.",
    };
  }

  revalidatePath("/client/dashboard");

  return {
    success: true,
    message: "Notification marked as read.",
  };
}
