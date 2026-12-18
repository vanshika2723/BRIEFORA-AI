
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "project-files";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
];

type FileVisibility = "internal" | "client";

async function getAuthorizedProject(projectId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabase,
      user: null,
      project: null,
      error: "Please log in to continue.",
    };
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, organization_id, title, client_user_id")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) {
    return {
      supabase,
      user,
      project: null,
      error: "Project not found or access denied.",
    };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("memberships")
    .select("role")
    .eq("organization_id", project.organization_id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (
    membershipError ||
    !membership ||
    !["agency_admin", "project_manager"].includes(membership.role)
  ) {
    return {
      supabase,
      user,
      project: null,
      error: "You are not authorized to manage project files.",
    };
  }

  return {
    supabase,
    user,
    project,
    error: null,
  };
}

function validateVisibility(value: string): value is FileVisibility {
  return value === "internal" || value === "client";
}

function safeFileName(name: string) {
  return name
    .normalize("NFKC")
    .replace(/[/\\]/g, "_")
    .replace(/[^\p{L}\p{N}._ -]/gu, "_")
    .trim()
    .slice(0, 150);
}

// LIST PROJECT FILES
export async function getProjectFilesAction(projectId: string) {
  if (!projectId?.trim()) {
    return { success: false, error: "Project ID is required.", files: [] };
  }

  const auth = await getAuthorizedProject(projectId);

  if (auth.error || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
      files: [],
    };
  }

  const { data, error } = await auth.supabase
    .from("project_files")
    .select(
      "id, project_id, storage_path, original_name, mime_type, size_bytes, visibility, uploaded_by, created_at"
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Project files fetch error:", error);
    return {
      success: false,
      error: "Unable to load project files.",
      files: [],
    };
  }

  return { success: true, files: data ?? [] };
}

// UPLOAD PROJECT FILE
export async function uploadProjectFileAction(
  projectId: string,
  formData: FormData
) {
  if (!projectId?.trim()) {
    return { success: false, error: "Project ID is required." };
  }

  const auth = await getAuthorizedProject(projectId);

  if (auth.error || !auth.user || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
    };
  }

  const file = formData.get("file");
  const visibility = String(formData.get("visibility") || "internal");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, error: "Please select a file." };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { success: false, error: "File size cannot exceed 10 MB." };
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      success: false,
      error:
        "Only PDF, DOC, DOCX, XLS, XLSX, PNG and JPG files are allowed.",
    };
  }

  if (!validateVisibility(visibility)) {
    return { success: false, error: "Invalid file visibility." };
  }

  const originalName = safeFileName(file.name);

  if (!originalName) {
    return { success: false, error: "Invalid file name." };
  }

  const storagePath =
    `${projectId}/${crypto.randomUUID()}-${originalName}`;

  const { error: uploadError } = await auth.supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("Storage upload error:", uploadError);
    return {
      success: false,
      error: "Unable to upload file. Please check Storage permissions.",
    };
  }

  const { data: savedFile, error: insertError } = await auth.supabase
    .from("project_files")
    .insert({
      project_id: projectId,
      storage_path: storagePath,
      original_name: originalName,
      mime_type: file.type,
      size_bytes: file.size,
      visibility,
      uploaded_by: auth.user.id,
    })
    .select("id")
    .single();

  if (insertError || !savedFile) {
    console.error("File metadata insert error:", insertError);

    const { error: cleanupError } = await auth.supabase.storage
      .from(BUCKET)
      .remove([storagePath]);

    if (cleanupError) {
      console.error("Uploaded file cleanup error:", cleanupError);
    }

    return {
      success: false,
      error: "File uploaded but its record could not be saved.",
    };
  }

  const { error: activityError } = await auth.supabase
    .from("activity_events")
    .insert({
      organization_id: auth.project.organization_id,
      project_id: projectId,
      actor_user_id: auth.user.id,
      event_type: "project_file_uploaded",
      event_payload: {
        file_id: savedFile.id,
        file_name: originalName,
        visibility,
      },
    });

  if (activityError) {
    console.error("File upload activity log error:", activityError);
  }

  // Notify the assigned client only when a client-visible file is uploaded.
  if (visibility === "client" && auth.project.client_user_id) {
    const { error: notificationError } = await auth.supabase
      .from("notifications")
      .insert({
        recipient_user_id: auth.project.client_user_id,
        project_id: auth.project.id,
        type: "client_file_uploaded",
        title: `New file "${originalName}" uploaded to project "${auth.project.title}".`,
      });

    if (notificationError) {
      console.error(
        "Client file upload notification error:",
        notificationError
      );
    } else {
      revalidatePath("/client/dashboard");
      revalidatePath(`/client/projects/${projectId}`);
    }
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/files`);

  return { success: true, fileId: savedFile.id };
}

// CREATE SECURE DOWNLOAD URL
export async function getProjectFileDownloadAction(
  projectId: string,
  fileId: string
) {
  const auth = await getAuthorizedProject(projectId);

  if (auth.error || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
    };
  }

  const { data: file, error: fileError } = await auth.supabase
    .from("project_files")
    .select("storage_path, original_name")
    .eq("id", fileId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (fileError || !file) {
    return { success: false, error: "File not found or access denied." };
  }

  const { data, error } = await auth.supabase.storage
    .from(BUCKET)
    .createSignedUrl(file.storage_path, 60);

  if (error || !data?.signedUrl) {
    console.error("File download URL error:", error);
    return { success: false, error: "Unable to generate download link." };
  }

  return {
    success: true,
    url: data.signedUrl,
    fileName: file.original_name,
  };
}

// DELETE PROJECT FILE
export async function deleteProjectFileAction(
  projectId: string,
  fileId: string
) {
  const auth = await getAuthorizedProject(projectId);

  if (auth.error || !auth.user || !auth.project) {
    return {
      success: false,
      error: auth.error || "Authorization failed.",
    };
  }

  const { data: file, error: fetchError } = await auth.supabase
    .from("project_files")
    .select("id, storage_path, original_name")
    .eq("id", fileId)
    .eq("project_id", projectId)
    .maybeSingle();

  if (fetchError || !file) {
    return { success: false, error: "File not found or access denied." };
  }

  const { error: storageError } = await auth.supabase.storage
    .from(BUCKET)
    .remove([file.storage_path]);

  if (storageError) {
    console.error("File storage deletion error:", storageError);
    return { success: false, error: "Unable to delete the stored file." };
  }

  const { error: deleteError } = await auth.supabase
    .from("project_files")
    .delete()
    .eq("id", fileId)
    .eq("project_id", projectId);

  if (deleteError) {
    console.error("File metadata deletion error:", deleteError);
    return {
      success: false,
      error:
        "Stored file deleted, but its database record could not be removed.",
    };
  }

  const { error: activityError } = await auth.supabase
    .from("activity_events")
    .insert({
      organization_id: auth.project.organization_id,
      project_id: projectId,
      actor_user_id: auth.user.id,
      event_type: "project_file_deleted",
      event_payload: {
        file_id: fileId,
        file_name: file.original_name,
      },
    });

  if (activityError) {
    console.error("File deletion activity log error:", activityError);
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/app/projects/${projectId}/files`);

  return { success: true };
}
