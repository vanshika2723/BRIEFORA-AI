
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markAgencyNotificationAsRead(
  notificationId: string
) {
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

  const { error } = await supabase
    .from("notifications")
    .update({
      read_at: new Date().toISOString(),
    })
    .eq("id", notificationId)
    .eq("recipient_user_id", user.id)
    .is("read_at", null);

  if (error) {
    console.error("Mark agency notification as read error:", error);

    return {
      success: false,
      message: "Unable to update notification.",
    };
  }

  revalidatePath("/app/dashboard");

  return {
    success: true,
    message: "Notification marked as read.",
  };
}

export async function markAllAgencyNotificationsAsRead() {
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
    console.error("Mark all agency notifications error:", error);

    return {
      success: false,
      message: "Unable to update notifications.",
    };
  }

  revalidatePath("/app/dashboard");

  return {
    success: true,
    message: "All notifications marked as read.",
  };
}
