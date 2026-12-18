
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type FeedbackInput = {
  projectId: string;
  rating: number;
  feedback: string;
};

export async function submitProjectFeedbackAction(input: FeedbackInput) {
  if (
    !input.projectId ||
    !Number.isInteger(input.rating) ||
    input.rating < 1 ||
    input.rating > 5
  ) {
    return {
      success: false,
      message: "Please select a valid rating from 1 to 5.",
    };
  }

  const feedback = input.feedback?.trim();

  if (!feedback || feedback.length > 2000) {
    return {
      success: false,
      message: "Feedback must be between 1 and 2000 characters.",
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

  // Verify that this project belongs to the logged-in client.
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", input.projectId)
    .eq("client_user_id", user.id)
    .maybeSingle();

  if (projectError || !project) {
    return {
      success: false,
      message: "Project not found or access denied.",
    };
  }

  const { error } = await supabase
    .from("project_feedback")
    .upsert(
      {
        project_id: project.id,
        client_user_id: user.id,
        rating: input.rating,
        feedback,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "project_id,client_user_id",
      }
    );

  if (error) {
    console.error("Project feedback save error:", error);

    return {
      success: false,
      message: "Unable to save feedback. Please try again.",
    };
  }

  revalidatePath(`/client/projects/${project.id}`);
  revalidatePath(`/app/projects/${project.id}`);

  return {
    success: true,
    message: "Your project feedback has been saved successfully.",
  };
}
