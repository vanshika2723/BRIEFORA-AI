
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markNotificationReadAction(
  notificationId: string
) {
  const id = notificationId?.trim();

  if (!id) {
    return { success: false, error: "Invalid notification." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Please log in to continue." };
  }

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("recipient_user_id", user.id)
    .is("read_at", null);

  if (error) {
    console.error("Mark notification read error:", error);
    return {
      success: false,
      error: "Unable to update notification.",
    };
  }

  revalidatePath("/app/notifications");

  return { success: true };
}
