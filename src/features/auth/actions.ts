
"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { generateBriefAnalysis } from "../../lib/ai/gemini";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const resendSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});


export async function signUp(formData: FormData) {
  const validation = signupSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const { fullName, email, password } = validation.data;

  const accountTypeValue = formData.get("accountType");
  const accountType =
    accountTypeValue === "client" ? "client" : "agency";

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

  if (!siteUrl) {
    return {
      success: false,
      message: "Application URL is not configured.",
    };
  }

  const callbackUrl =
    accountType === "client"
      ? `${siteUrl}/auth/callback?next=/start-project`
      : `${siteUrl}/auth/callback`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        account_type: accountType,
      },
      emailRedirectTo: callbackUrl,
    },
  });

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  if (!data.user) {
    return {
      success: false,
      message: "Unable to create your account. Please try again.",
    };
  }

  if (data.session && accountType === "client") {
    const { error: accountError } = await supabase.rpc(
      "ensure_brief_client_account"
    );

    if (accountError) {
      console.error("Client account creation error:", accountError);

      return {
        success: false,
        message:
          "Account created, but client setup failed. Please sign in again.",
      };
    }
  }

  return {
    success: true,
    message: data.session
      ? "Account created successfully."
      : "Account created! Please check your email and verify your account.",
    accountType,
  };
}

export async function signIn(formData: FormData) {
  const validation = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: validation.data.email,
    password: validation.data.password,
  });

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  return {
    success: true,
    message: "Login successful.",
  };
}


export async function resendVerificationEmail(formData: FormData) {
  const validation = resendSchema.safeParse({
    email: formData.get("email"),
  });

  if (!validation.success) {
    return {
      success: false,
      message:
        validation.error.issues[0]?.message ??
        "Enter a valid email address.",
    };
  }

  const accountType =
    formData.get("accountType") === "client" ? "client" : "agency";

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

  if (!siteUrl) {
    return {
      success: false,
      message: "Application URL is not configured.",
    };
  }

  try {
    const supabase = await createClient();

    const emailRedirectTo =
      accountType === "client"
        ? `${siteUrl}/auth/callback?next=/start-project`
        : `${siteUrl}/auth/callback`;

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: validation.data.email,
      options: {
        emailRedirectTo,
      },
    });

    if (error) {
      return {
        success: false,
        message: error.message,
      };
    }

    return {
      success: true,
      message:
        "Verification email sent! Please check your inbox and spam folder.",
    };
  } catch {
    return {
      success: false,
      message:
        "Unable to resend verification email. Please try again later.",
    };
  }
}


export async function signOut() {
  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/login");
}

const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters.")
    .max(100, "Organization name cannot exceed 100 characters."),
});

export async function createOrganization(formData: FormData) {
  const validation = organizationSchema.safeParse({
    name: formData.get("name"),
  });

  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid organization name.",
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
        message: "Please login before creating an organization.",
      };
    }

    const { data, error } = await supabase.rpc(
      "create_organization",
      {
        p_name: validation.data.name,
      }
    );

    if (error) {
      return {
        success: false,
        message: error.message,
      };
    }

    if (!data) {
      return {
        success: false,
        message: "Organization could not be created.",
      };
    }

    return {
      success: true,
      message: "Organization created successfully!",
      organizationId: data,
    };
  } catch {
    return {
      success: false,
      message: "Something went wrong. Please try again.",
    };
  }
}

// Secure project request submission

const projectRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Project title must be at least 3 characters.")
    .max(200, "Project title cannot exceed 200 characters."),
  projectType: z
    .string()
    .trim()
    .min(1, "Please select a project type.")
    .max(100, "Invalid project type."),
  briefJson: z
    .string()
    .min(2, "Project brief is required.")
    .max(100000, "Project brief is too large."),
});

export async function submitProjectRequest(formData: FormData) {
  const validation = projectRequestSchema.safeParse({
    title: formData.get("title"),
    projectType: formData.get("projectType"),
    briefJson: formData.get("briefJson"),
  });

  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid project details.",
    };
  }

  let brief: Record<string, unknown>;

  try {
    const parsed: unknown = JSON.parse(validation.data.briefJson);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {
        success: false,
        message: "Invalid project brief format.",
      };
    }

    brief = parsed as Record<string, unknown>;
  } catch {
    return {
      success: false,
      message: "Project brief contains invalid JSON.",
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
        message: "Please login before submitting a project request.",
      };
    }

    const { data, error } = await supabase.rpc(
      "submit_project_request",
      {
        p_title: validation.data.title,
        p_project_type: validation.data.projectType,
        p_brief_json: brief,
      }
    );

    if (error) {
      console.error("Project request submission error:", error);

      return {
        success: false,
        message: "Unable to submit your project request. Please try again.",
      };
    }

    if (!data) {
      return {
        success: false,
        message: "Request reference could not be generated.",
      };
    }

    return {
      success: true,
      message: "Project request submitted successfully!",
      referenceCode: data,
    };
  } catch (error) {
    console.error("Project request error:", error);

    return {
      success: false,
      message: "Something went wrong. Please try again.",
    };
  }
}

// AI Brief Analysis

const generateBriefAnalysisSchema = z.object({
  requestId: z.string().uuid("Invalid project request ID."),
});

export async function generateBriefAnalysisAction(requestId: string) {
  const validation = generateBriefAnalysisSchema.safeParse({
    requestId,
  });

  if (!validation.success) {
    return {
      success: false,
      message: "Invalid project request.",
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
        message: "Please login to analyze this project brief.",
      };
    }

    const { data: membership, error: membershipError } = await supabase
      .from("memberships")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle();

    if (membershipError || !membership) {
      console.error("AI analysis membership error:", membershipError);

      return {
        success: false,
        message: "Active organization membership is required.",
      };
    }

    const { data: request, error: requestError } = await supabase
      .from("project_requests")
      .select("id, title, project_type, brief_json")
      .eq("id", validation.data.requestId)
      .eq("organization_id", membership.organization_id)
      .maybeSingle();

    if (requestError || !request) {
      console.error("AI analysis request lookup error:", requestError);

      return {
        success: false,
        message: "Project request not found or access denied.",
      };
    }

    const brief = {
      title: request.title,
      project_type: request.project_type,
      ...(
        request.brief_json &&
        typeof request.brief_json === "object" &&
        !Array.isArray(request.brief_json)
          ? request.brief_json
          : {}
      ),
    };

    const analysis = await generateBriefAnalysis(brief);

    const { data: runId, error: saveError } = await supabase.rpc(
      "save_brief_ai_draft",
      {
        p_request_id: request.id,
        p_provider: "Google Gemini",
        p_model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
        p_output_json: analysis,
      }
    );

    if (saveError || !runId) {
      console.error("AI analysis save error:", saveError);

      return {
        success: false,
        message: "AI analysis was generated but could not be saved.",
      };
    }

    return {
      success: true,
      message: "AI brief analysis generated and saved as a draft.",
      runId,
      analysis,
    };
  } catch (error) {
    console.error("AI brief analysis error:", error);

    return {
      success: false,
      message: "Unable to generate AI analysis. Please try again.",
    };
  }
}

// Human Review & Approval

const reviewBriefAnalysisSchema = z.object({
  requestId: z.string().uuid("Invalid project request ID."),
  runId: z.string().uuid("Invalid AI analysis ID."),
  decision: z.enum(["approved", "rejected"]),
  feedback: z
    .string()
    .trim()
    .max(5000, "Review feedback cannot exceed 5000 characters.")
    .optional()
    .default(""),
});

export async function reviewBriefAnalysisAction(input: {
  requestId: string;
  runId: string;
  decision: "approved" | "rejected";
  feedback?: string;
}) {
  const validation = reviewBriefAnalysisSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid review details.",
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
        message: "Please login before reviewing an AI analysis.",
      };
    }

    // The database RPC must independently verify:
    // - Active membership in the request organization
    // - agency_admin or project_manager role
    // - AI run belongs to the supplied request
    // - AI run is still a draft
    // - Request is eligible for review
    const { data, error } = await supabase.rpc(
      "review_brief_ai_draft",
      {
        p_request_id: validation.data.requestId,
        p_run_id: validation.data.runId,
        p_decision: validation.data.decision,
        p_feedback: validation.data.feedback,
      }
    );

    if (error || data !== true) {
      console.error("AI review action error:", error);

      return {
        success: false,
        message:
          error?.message ||
          "Review could not be completed. Please verify your permissions and try again.",
      };
    }

    return {
      success: true,
      message:
        validation.data.decision === "approved"
          ? "AI analysis approved successfully."
          : "AI analysis rejected successfully.",
    };
  } catch (error) {
    console.error("AI review action failed:", error);

    return {
      success: false,
      message: "Unable to complete the review. Please try again.",
    };
  }
}

// Approved Project Request → Project Conversion

const convertProjectRequestSchema = z.object({
  requestId: z.string().uuid("Invalid project request ID."),
});

export async function convertProjectRequestAction(requestId: string) {
  const validation = convertProjectRequestSchema.safeParse({
    requestId,
  });

  if (!validation.success) {
    return {
      success: false,
      message: "Invalid project request.",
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
        message: "Please login before converting this project request.",
      };
    }

    const { data: projectId, error } = await supabase.rpc(
      "convert_approved_request_to_project",
      {
        p_request_id: validation.data.requestId,
      }
    );

    if (error || !projectId) {
      console.error("Project conversion error:", error);

      return {
        success: false,
        message:
          error?.message ||
          "Unable to convert this request into a project.",
      };
    }

    return {
      success: true,
      message: "Approved request successfully converted into a project!",
      projectId,
    };
  } catch (error) {
    console.error("Project conversion action failed:", error);

    return {
      success: false,
      message: "Something went wrong while converting the project request.",
    };
  }
}

export async function requestPasswordReset(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { success: false, message: "Enter a valid email address." };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

  if (!siteUrl) {
    return { success: false, message: "Site URL is not configured." };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(
    normalizedEmail,
    {
      redirectTo: `${siteUrl}/auth/callback?next=/app/reset-password`,
    }
  );

  if (error) {
    console.error("Password reset request:", error.message);
    return {
      success: false,
      message: "Unable to send reset email. Please try again later.",
    };
  }

  return {
    success: true,
    message: "If an account exists for this email, a reset link has been sent.",
  };
}

export async function resetPassword(newPassword: string) {
  if (newPassword.length < 8) {
    return {
      success: false,
      message: "Password must contain at least 8 characters.",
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
      message: "Reset session expired. Please request a new link.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return {
      success: false,
      message: "Unable to update password. Please try again.",
    };
  }

  await supabase.auth.signOut({ scope: "global" });

  return {
    success: true,
    message: "Password updated. Please log in again.",
  };
}