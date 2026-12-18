
"use server";

import { createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type AcceptInvitationResult = {
  success: boolean;
  message: string;
};

export async function acceptTeamInvitationAction(
  token: string
): Promise<AcceptInvitationResult> {
  if (
    !token ||
    !/^[a-f0-9]{64}$/i.test(token)
  ) {
    return {
      success: false,
      message: "Invalid invitation link.",
    };
  }

  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        message: "Please sign in using your invitation email first.",
      };
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const { data, error } = await supabase.rpc(
      "accept_team_invitation",
      {
        p_token_hash: tokenHash,
      }
    );

    if (error) {
      console.error("Invitation acceptance error:", error);

      return {
        success: false,
        message: error.message || "Could not accept this invitation.",
      };
    }

    if (!data || data.success !== true) {
      return {
        success: false,
        message: "Invitation could not be accepted.",
      };
    }

    revalidatePath("/app/team");
    revalidatePath("/app/dashboard");

    return {
      success: true,
      message: "Invitation accepted successfully!",
    };
  } catch (error) {
    console.error("Accept invitation failed:", error);

    return {
      success: false,
      message: "Something went wrong. Please try again.",
    };
  }
}
