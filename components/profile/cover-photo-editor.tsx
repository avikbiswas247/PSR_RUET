"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";

export function CoverPhotoEditor({
  coverPhotoUrl,
  onCoverPhotoChange,
}: {
  coverPhotoUrl?: string | null;
  onCoverPhotoChange?: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [currentUrl, setCurrentUrl] = useState(coverPhotoUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);

  useEffect(() => {
    setCurrentUrl(coverPhotoUrl ?? null);
  }, [coverPhotoUrl]);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setBusy(true);
    setNotice("");
    try {
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      const uploadResponse = await fetch("/api/media/upload", {
        method: "POST",
        body: uploadForm,
        credentials: "same-origin",
      });
      const uploadPayload = await uploadResponse.json().catch(() => ({}));
      const uploadedUrl = uploadPayload.data?.url;
      if (!uploadResponse.ok || typeof uploadedUrl !== "string") {
        throw new Error(uploadPayload.error?.message || "Unable to upload cover photo.");
      }

      const saveResponse = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ coverPhotoUrl: uploadedUrl }),
      });
      const savePayload = await saveResponse.json().catch(() => ({}));
      if (!saveResponse.ok) {
        throw new Error(savePayload.error?.message || "Image uploaded but could not be saved to your profile.");
      }

      setCurrentUrl(uploadedUrl);
      onCoverPhotoChange?.(uploadedUrl);
      setNoticeIsError(false);
      setNotice("Cover photo updated.");
    } catch (error) {
      setNoticeIsError(true);
      setNotice(error instanceof Error ? error.message : "Unable to update cover photo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Profile cover photo" className="relative isolate min-h-40 overflow-hidden rounded-2xl border line-border bg-surface-2 sm:min-h-52">
      {currentUrl ? (
        <img src={currentUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_75%_0%,rgba(255,116,23,0.3),transparent_45%),linear-gradient(125deg,var(--color-surface-2),var(--color-surface-3))]" />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/60 via-black/15 to-black/35" />
      <div className="flex min-h-40 flex-col justify-between gap-6 p-4 sm:min-h-52 sm:flex-row sm:items-end sm:p-6">
        <div className="max-w-xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Profile cover</p>
          <h2 className="mt-1 text-lg font-semibold text-white sm:text-xl">{currentUrl ? "Make this space yours" : "Add a cover photo"}</h2>
          <p className="mt-1 text-xs leading-5 text-white/75">A wide photograph gives your PSR profile its own character.</p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            disabled={busy}
            onChange={(event) => void handleFile(event)}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/30 bg-black/45 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:border-orange hover:text-orange disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? <LoaderCircle size={15} className="animate-spin" /> : <ImagePlus size={15} />}
            {busy ? "Uploading cover…" : currentUrl ? "Change cover photo" : "Add cover photo"}
          </button>
          {notice && <p role={noticeIsError ? "alert" : "status"} className={`max-w-64 text-right text-xs ${noticeIsError ? "text-red-200" : "text-white/85"}`}>{notice}</p>}
        </div>
      </div>
    </section>
  );
}
