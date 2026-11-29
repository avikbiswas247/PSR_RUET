"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ImagePlus, LoaderCircle, Trash2, Upload } from "lucide-react";

type AdminGalleryPhoto = {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  credit: string | null;
  credit_url: string | null;
  created_at: string | Date;
};

type ApiEnvelope<T> = { success?: boolean; data?: T; error?: { message?: string } };

async function responseData<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => null) as ApiEnvelope<T> | null;
  if (!response.ok || !result?.success || result.data === undefined) {
    throw new Error(result?.error?.message || "The request could not be completed.");
  }
  return result.data;
}

export default function AdminGalleryPage() {
  const [photos, setPhotos] = useState<AdminGalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [credit, setCredit] = useState("");
  const [creditUrl, setCreditUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState("");

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/gallery?limit=100", { cache: "no-store" });
      setPhotos(await responseData<AdminGalleryPhoto[]>(response));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load direct gallery photos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPhotos(); }, [loadPhotos]);

  useEffect(() => {
    if (!file) {
      setFilePreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setFilePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      let selectedImageUrl = imageUrl.trim();
      let mediaAssetId: string | null = null;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploadResponse = await fetch("/api/media/upload", { method: "POST", body: formData });
        const uploaded = await responseData<{ id: string; url: string }>(uploadResponse);
        selectedImageUrl = uploaded.url;
        mediaAssetId = uploaded.id;
      }

      const response = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          credit,
          credit_url: creditUrl,
          image_url: selectedImageUrl,
          media_asset_id: mediaAssetId,
        }),
      });
      await responseData<AdminGalleryPhoto>(response);
      setTitle("");
      setDescription("");
      setCredit("");
      setCreditUrl("");
      setImageUrl("");
      setFile(null);
      const picker = document.getElementById("gallery-photo-file") as HTMLInputElement | null;
      if (picker) picker.value = "";
      setNotice("Photo added to the top of the public gallery.");
      await loadPhotos();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to add this photo.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (photo: AdminGalleryPhoto) => {
    if (!window.confirm(`Remove “${photo.title}” from the public gallery?`)) return;
    setDeleting(photo.id);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/gallery/${photo.id}`, { method: "DELETE" });
      await responseData<{ deleted: boolean }>(response);
      setPhotos((current) => current.filter((item) => item.id !== photo.id));
      setNotice("Photo removed from the public gallery.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to remove this photo.");
    } finally {
      setDeleting(null);
    }
  };

  const previewUrl = filePreview || imageUrl;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="border-b line-border pb-6">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-orange">Photography · Community wall</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[32px] font-bold tracking-tight">Direct gallery upload</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Share moments from PSR events and photo walks. Direct admin uploads appear first in the public gallery, with the newest entry at the top.</p>
          </div>
          <a href="/gallery" target="_blank" rel="noreferrer" className="text-sm font-semibold text-orange hover:underline">View public gallery ↗</a>
        </div>
      </header>

      {notice && <div role="status" className="rounded-sm border border-orange/30 bg-orange/5 p-3 text-sm text-orange">{notice}</div>}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(250px,0.7fr)]">
        <form onSubmit={handleSubmit} className="space-y-5 rounded-sm border line-border bg-surface p-5 sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-bold"><ImagePlus size={18} className="text-orange" /> Add a gallery photo</h2>
          <label className="block space-y-2 text-sm">
            <span className="font-semibold">Photo title <span className="text-orange">*</span></span>
            <input required maxLength={140} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-sm border line-border bg-[#090909] px-3 py-2.5 text-text outline-none focus:border-orange" placeholder="A moment from the spring photo walk" />
          </label>
          <label className="block space-y-2 text-sm">
            <span className="font-semibold">Caption <span className="font-normal text-muted">(optional)</span></span>
            <textarea maxLength={500} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full resize-y rounded-sm border line-border bg-[#090909] px-3 py-2.5 text-text outline-none focus:border-orange" placeholder="Add a little context for this moment." />
          </label>
          <div className="space-y-2 text-sm">
            <label htmlFor="gallery-photo-file" className="font-semibold">Upload image</label>
            <label htmlFor="gallery-photo-file" className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border border-dashed line-border bg-[#090909] px-4 py-5 text-center transition hover:border-orange/70">
              <Upload size={20} className="text-orange" />
              <span className="font-semibold">{file ? file.name : "Choose a photo from this device"}</span>
              <span className="text-xs text-muted">JPEG, PNG, WebP, GIF, or AVIF · up to 10 MB</span>
              <input id="gallery-photo-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={(event) => { setFile(event.target.files?.[0] ?? null); if (event.target.files?.[0]) setImageUrl(""); }} />
            </label>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted"><span className="h-px flex-1 bg-line-border" />or add an image URL<span className="h-px flex-1 bg-line-border" /></div>
          <label className="block space-y-2 text-sm">
            <span className="font-semibold">Image URL <span className="font-normal text-muted">(use this if you are not uploading a file)</span></span>
            <input type="url" value={imageUrl} onChange={(event) => { setImageUrl(event.target.value); if (event.target.value) setFile(null); }} className="w-full rounded-sm border line-border bg-[#090909] px-3 py-2.5 text-text outline-none focus:border-orange" placeholder="https://…" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm">
              <span className="font-semibold">Photo credit <span className="font-normal text-muted">(optional)</span></span>
              <input maxLength={140} value={credit} onChange={(event) => setCredit(event.target.value)} className="w-full rounded-sm border line-border bg-[#090909] px-3 py-2.5 text-text outline-none focus:border-orange" placeholder="Photographer or source" />
            </label>
            <label className="block space-y-2 text-sm">
              <span className="font-semibold">Credit link <span className="font-normal text-muted">(optional)</span></span>
              <input type="url" value={creditUrl} onChange={(event) => setCreditUrl(event.target.value)} className="w-full rounded-sm border line-border bg-[#090909] px-3 py-2.5 text-text outline-none focus:border-orange" placeholder="https://…" />
            </label>
          </div>
          <button type="submit" disabled={saving || (!file && !imageUrl.trim())} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-orange px-5 text-sm font-bold text-[#14110f] transition hover:bg-orange/90 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <><LoaderCircle size={16} className="animate-spin" /> Publishing…</> : <><ImagePlus size={16} /> Publish to gallery</>}
          </button>
        </form>

        <aside className="rounded-sm border line-border bg-surface p-5 sm:p-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Preview</p>
          {previewUrl ? (
            <div className="mt-4 overflow-hidden rounded-sm bg-[#090909]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt={title || "Gallery photo preview"} className="max-h-[430px] w-full object-contain" />
            </div>
          ) : (
            <div className="mt-4 flex aspect-[4/5] items-center justify-center rounded-sm border border-dashed line-border bg-[#090909] text-center text-sm text-muted">
              <div><ImagePlus size={24} className="mx-auto mb-3 text-orange" />Your image preview will appear here</div>
            </div>
          )}
          {title && <h3 className="mt-4 text-lg font-bold">{title}</h3>}
          {description && <p className="mt-1 text-sm leading-6 text-muted">{description}</p>}
        </aside>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b line-border pb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Newest direct uploads first</p>
            <h2 className="mt-1 text-xl font-bold">Admin gallery photos</h2>
          </div>
          <span className="text-sm text-muted">{photos.length} photo{photos.length === 1 ? "" : "s"}</span>
        </div>
        {loading ? <p className="py-8 text-sm text-muted">Loading direct gallery photos…</p> : photos.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <article key={photo.id} className="overflow-hidden rounded-sm border line-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.image_url} alt={photo.title} className="aspect-[4/3] w-full object-cover" />
                <div className="flex items-start gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold">{photo.title}</h3>
                    <p className="mt-1 text-xs text-muted">{new Date(photo.created_at).toLocaleString()}</p>
                    {photo.credit && <p className="mt-2 truncate text-xs text-muted">Credit: {photo.credit}</p>}
                  </div>
                  <button type="button" onClick={() => void handleDelete(photo)} disabled={deleting === photo.id} aria-label={`Remove ${photo.title}`} className="rounded-sm p-2 text-muted transition hover:bg-orange/10 hover:text-orange disabled:opacity-50">
                    {deleting === photo.id ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="rounded-sm border border-dashed line-border p-8 text-center text-sm text-muted">No admin photos have been posted directly to the gallery yet.</p>}
      </section>
    </div>
  );
}
