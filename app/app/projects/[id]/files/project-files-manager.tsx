
"use client";

import { useEffect, useState, useTransition } from "react";
import {
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Download,
  Trash2,
  Upload,
  Loader2,
  FolderOpen,
  RefreshCw,
} from "lucide-react";

import {
  getProjectFilesAction,
  uploadProjectFileAction,
  getProjectFileDownloadAction,
  deleteProjectFileAction,
} from "./actions";

type ProjectFile = {
  id: string;
  project_id: string;
  storage_path: string;
  original_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  visibility: string;
  uploaded_by: string | null;
  created_at: string;
};

type Props = {
  projectId: string;
};

function formatFileSize(bytes: number | null) {
  if (!bytes) return "0 Bytes";

  if (bytes < 1024) return `${bytes} Bytes`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getFileIcon(mimeType: string | null) {
  if (mimeType?.startsWith("image/")) {
    return ImageIcon;
  }

  if (
    mimeType?.includes("spreadsheet") ||
    mimeType?.includes("excel")
  ) {
    return FileSpreadsheet;
  }

  return FileText;
}

export default function ProjectFilesManager({
  projectId,
}: Props) {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [visibility, setVisibility] = useState("internal");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  async function loadFiles() {
    setLoading(true);
    setError("");

    const result = await getProjectFilesAction(projectId);

    if (result.success) {
      setFiles(result.files as ProjectFile[]);
    } else {
      setError(result.error || "Unable to load files.");
    }

    setLoading(false);
  }

  useEffect(() => {
    let mounted = true;

    async function fetchFiles() {
      const result = await getProjectFilesAction(projectId);

      if (!mounted) return;

      if (result.success) {
        setFiles(result.files as ProjectFile[]);
      } else {
        setError(result.error || "Unable to load files.");
      }

      setLoading(false);
    }

    fetchFiles();

    return () => {
      mounted = false;
    };
  }, [projectId]);

  function handleUpload() {
    if (!selectedFile) {
      setError("Please select a file first.");
      return;
    }

    setError("");
    setMessage("");

    startTransition(async () => {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("visibility", visibility);

      const result = await uploadProjectFileAction(
        projectId,
        formData
      );

      if (!result.success) {
        setError(result.error || "Upload failed.");
        return;
      }

      setMessage("File uploaded successfully.");
      setSelectedFile(null);

      const input = document.getElementById(
        "project-file-input"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      await loadFiles();
    });
  }

  function handleDownload(fileId: string) {
    setError("");
    setMessage("");

    startTransition(async () => {
      const result = await getProjectFileDownloadAction(
        projectId,
        fileId
      );

      if (!result.success || !result.url) {
        setError(result.error || "Download failed.");
        return;
      }

      window.open(result.url, "_blank", "noopener,noreferrer");
      setMessage("Secure download link generated.");
    });
  }

  function handleDelete(file: ProjectFile) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${file.original_name}"?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    startTransition(async () => {
      const result = await deleteProjectFileAction(
        projectId,
        file.id
      );

      if (!result.success) {
        setError(result.error || "Delete failed.");
        return;
      }

      setMessage("File deleted successfully.");
      await loadFiles();
    });
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Project Files & Documents
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Upload, manage and download project documents.
          </p>
        </div>

        <button
          type="button"
          onClick={loadFiles}
          disabled={loading || isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <Upload size={20} />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">
              Upload New File
            </h3>
            <p className="text-xs text-slate-500">
              Maximum size 10 MB
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="project-file-input"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Select File
            </label>

            <input
              id="project-file-input"
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
              onChange={(event) =>
                setSelectedFile(
                  event.target.files?.[0] || null
                )
              }
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="file-visibility"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              File Visibility
            </label>

            <select
              id="file-visibility"
              value={visibility}
              onChange={(event) =>
                setVisibility(event.target.value)
              }
              className={inputClass}
            >
              <option value="internal">
                Internal – Team Only
              </option>
              <option value="client">
                Client – Client Visible
              </option>
            </select>
          </div>
        </div>

        {selectedFile && (
          <p className="mt-3 text-sm text-slate-600">
            Selected: {selectedFile.name} (
            {formatFileSize(selectedFile.size)})
          </p>
        )}

        <button
          type="button"
          onClick={handleUpload}
          disabled={!selectedFile || isPending}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Upload size={17} />
          )}
          Upload File
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderOpen size={19} className="text-violet-600" />
            <h3 className="font-semibold text-slate-900">
              Uploaded Files
            </h3>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {files.length} Files
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin" />
            Loading files...
          </div>
        ) : files.length === 0 ? (
          <div className="p-10 text-center">
            <FolderOpen
              size={34}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="font-medium text-slate-700">
              No files uploaded yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Upload your first project document above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {files.map((file) => {
              const Icon = getFileIcon(file.mime_type);

              return (
                <div
                  key={file.id}
                  className="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0">
                      <p className="break-all font-semibold text-slate-800">
                        {file.original_name}
                      </p>

                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>
                          {formatFileSize(file.size_bytes)}
                        </span>
                        <span>
                          {file.mime_type || "Unknown type"}
                        </span>
                        <span>
                          {formatDate(file.created_at)}
                        </span>
                      </div>

                      <span
                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          file.visibility === "client"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {file.visibility === "client"
                          ? "Client Visible"
                          : "Internal"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(file.id)}
                      disabled={isPending}
                      title="Download file"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                    >
                      <Download size={16} />
                      Download
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(file)}
                      disabled={isPending}
                      title="Delete file"
                      className="rounded-lg border border-red-100 bg-white p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
