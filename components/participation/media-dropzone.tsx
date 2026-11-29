"use client";

import * as React from "react";
import { Film, Image as ImageIcon, Loader2, Upload, X } from "lucide-react";

type MediaType = "image" | "video";
type Signature = {
  cloudName: string;
  apiKey: string;
  timestamp: string;
  signature: string;
  folder: string;
  publicId: string;
  overwrite: string;
  allowedFormats: string;
};

const imageExtensions = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif"]);
const videoExtensions = new Set(["mp4", "mov", "webm", "m4v"]);
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;
const MAX_FILES = 10;

function errorMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") return "Upload failed. Please try again.";
  const result = payload as { message?: unknown; error?: { message?: unknown }; data?: { message?: unknown; error?: { message?: unknown } } };
  const message = [result.error?.message, result.data?.error?.message, result.data?.message, result.message]
    .find((value): value is string => typeof value === "string" && Boolean(value.trim()));
  return message ?? "Upload failed. Please try again.";
}

function extension(file: File) {
  return file.name.split(".").pop()?.toLowerCase() ?? "";
}

function isAcceptedFile(file: File, mediaType: MediaType) {
  return mediaType === "image" ? imageExtensions.has(extension(file)) : videoExtensions.has(extension(file));
}

export function MediaDropzone({
  type,
  targetType,
  targetId,
  urls,
  onUrlsChange,
  onUploadCountChange,
}: {
  type: MediaType;
  targetType: "event" | "exhibition";
  targetId: string;
  urls: string[];
  onUrlsChange: (urls: string[]) => void;
  onUploadCountChange: (difference: number) => void;
}) {
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState("");
  const [uploading, setUploading] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const isImage = type === "image";
  const LabelIcon = isImage ? ImageIcon : Film;

  async function uploadFile(file: File, nextUrls: string[]) {
    if (!isAcceptedFile(file, type)) {
      throw new Error(isImage ? `${file.name} is not a supported image. Use JPG, PNG, WebP, GIF, or AVIF.` : `${file.name} is not a supported video. Use MP4, MOV, WebM, or M4V.`);
    }
    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
    if (file.size <= 0 || file.size > maxSize) {
      throw new Error(`${file.name} must be smaller than ${isImage ? "10 MB" : "100 MB"}.`);
    }

    const signatureResponse = await fetch(`/api/participation/${targetType}/${targetId}/upload-signature`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaType: type }),
    });
    const signaturePayload: unknown = await signatureResponse.json().catch(() => null);
    if (!signatureResponse.ok) throw new Error(errorMessage(signaturePayload));

    const signature = (signaturePayload as { data?: Signature })?.data;
    if (!signature) throw new Error("Unable to prepare this upload. Please try again.");

    const uploadBody = new FormData();
    uploadBody.append("file", file);
    uploadBody.append("api_key", signature.apiKey);
    uploadBody.append("timestamp", signature.timestamp);
    uploadBody.append("signature", signature.signature);
    uploadBody.append("folder", signature.folder);
    uploadBody.append("public_id", signature.publicId);
    uploadBody.append("overwrite", signature.overwrite);
    uploadBody.append("allowed_formats", signature.allowedFormats);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/${type}/upload`, {
      method: "POST",
      body: uploadBody,
    });
    const payload: unknown = await response.json().catch(() => null);
    const result = payload && typeof payload === "object" ? payload as { secure_url?: unknown } : null;
    if (!response.ok || typeof result?.secure_url !== "string" || !result.secure_url.startsWith("https://res.cloudinary.com/")) {
      throw new Error(errorMessage(payload));
    }

    nextUrls.push(result.secure_url);
    onUrlsChange([...nextUrls]);
  }

  async function handleFiles(files: FileList | File[]) {
    const selectedFiles = Array.from(files);
    if (!selectedFiles.length) return;
    setError("");
    if (urls.length + selectedFiles.length > MAX_FILES) {
      setError(`You can submit up to ${MAX_FILES} ${isImage ? "photos" : "videos"}.`);
      return;
    }

    setUploading(selectedFiles.length);
    onUploadCountChange(selectedFiles.length);
    const nextUrls = [...urls];
    try {
      for (const file of selectedFiles) await uploadFile(file, nextUrls);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed. Please try again.");
    } finally {
      setUploading(0);
      onUploadCountChange(-selectedFiles.length);
    }
  }

  function removeUrl(url: string) {
    onUrlsChange(urls.filter((current) => current !== url));
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-text">{isImage ? "Photos" : "Videos"} <span className="font-normal text-muted">(optional, up to {MAX_FILES})</span></h2>
        <p className="mt-1 text-xs text-muted">Choose files from your device or drag them into the box.</p>
      </div>
      <div
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (uploading > 0) return;
          void handleFiles(event.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-5 text-center transition-colors sm:p-7 ${dragging ? "border-orange bg-orange/10" : "border-line-border bg-[#111110] hover:border-orange/60"}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={isImage ? "image/jpeg,image/png,image/webp,image/gif,image/avif,.jpg,.jpeg,.png,.webp,.gif,.avif" : "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v"}
          multiple
          disabled={uploading > 0}
          className="sr-only"
          aria-label={`Choose ${isImage ? "photo" : "video"} files`}
          onChange={(event) => {
            if (event.currentTarget.files) void handleFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
        <LabelIcon size={23} className="mx-auto text-orange" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-text">Drop {isImage ? "photos" : "videos"} here</p>
        <p className="mt-1 text-xs text-muted">or</p>
        <button type="button" disabled={uploading > 0} onClick={() => inputRef.current?.click()} className="mt-3 inline-flex items-center gap-2 rounded-md border border-line-border px-4 py-2 text-xs font-semibold text-text transition hover:border-orange hover:text-orange disabled:cursor-wait disabled:opacity-60">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          {uploading ? `Uploading ${uploading} file${uploading === 1 ? "" : "s"}…` : "Choose files"}
        </button>
        <p className="mt-3 text-[11px] text-muted">{isImage ? "JPG, PNG, WebP, GIF, or AVIF · 10 MB each" : "MP4, MOV, WebM, or M4V · 100 MB each"}</p>
      </div>
      {error && <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</p>}
      {urls.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {urls.map((url, index) => (
          <article key={`${url}-${index}`} className="group relative overflow-hidden rounded-lg border border-line-border bg-[#111110]">
            {isImage ? <img src={url} alt={`Uploaded photo ${index + 1}`} className="aspect-square w-full object-cover" /> : <video src={url} controls preload="metadata" className="aspect-video w-full bg-black" />}
            <button type="button" onClick={() => removeUrl(url)} aria-label={`Remove ${isImage ? "photo" : "video"} ${index + 1}`} className="absolute right-2 top-2 rounded-full bg-black/80 p-1.5 text-white transition hover:bg-red-600">
              <X size={14} />
            </button>
          </article>
        ))}
      </div>}
    </section>
  );
}
