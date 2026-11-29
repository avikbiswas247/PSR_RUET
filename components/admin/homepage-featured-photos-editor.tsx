"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/hooks/use-api";
import {
  DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT,
  parseHomepagePhotographyContent,
  type HomepageFeaturedPhoto,
  type HomepageHeroSlide,
  type HomepageImageFocus,
  type HomepagePhotographyContent,
  type HomepageSocietyPhoto,
} from "@/lib/homepage-featured-photos";

const inputClass = "w-full rounded-md border border-line-border bg-bg px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-orange focus:outline-none";
const focusOptions: { value: HomepageImageFocus; label: string }[] = [
  { value: "center", label: "Center" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

export function HomepageFeaturedPhotosEditor() {
  const { data, loading, error } = useApi<HomepagePhotographyContent | null>("/api/homepage/featured-photos");
  const [content, setContent] = useState<HomepagePhotographyContent>(DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const editingDisabled = loading || busy || uploadingTarget !== null;

  useEffect(() => {
    if (data) setContent(data);
  }, [data]);

  const updatePhoto = (index: number, patch: Partial<HomepageFeaturedPhoto>) => {
    setContent((current) => ({
      ...current,
      photos: current.photos.map((photo, photoIndex) => photoIndex === index ? { ...photo, ...patch } : photo),
    }));
  };

  const updateHeroSlide = (index: number, patch: Partial<HomepageHeroSlide>) => {
    setContent((current) => ({
      ...current,
      heroCarousel: current.heroCarousel.map((slide, slideIndex) => slideIndex === index ? { ...slide, ...patch } : slide),
    }));
  };

  const updateSocietyPhoto = (index: number, patch: Partial<HomepageSocietyPhoto>) => {
    setContent((current) => ({
      ...current,
      societyPhotos: current.societyPhotos.map((photo, photoIndex) => photoIndex === index ? { ...photo, ...patch } : photo),
    }));
  };

  const uploadImage = async (area: "hero" | "photo" | "society", index: number, file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      setNotice("Choose an image smaller than 10 MB.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setNotice("Choose an image file.");
      return;
    }

    const targetKey = `${area}-${index}`;
    setUploadingTarget(targetKey);
    setNotice("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/media/upload", { method: "POST", body: formData });
      const payload = await response.json();
      const url = payload?.data?.url;
      if (!response.ok || typeof url !== "string") {
        throw new Error(payload?.error?.message || payload?.message || "Image upload failed.");
      }

      if (area === "hero") updateHeroSlide(index, { image: url });
      else if (area === "photo") updatePhoto(index, { image: url });
      else updateSocietyPhoto(index, { image: url, credit: "", creditUrl: "" });
      const label = area === "hero" ? `Carousel slide ${index + 1}` : area === "photo" ? `Gallery frame ${index + 1}` : `Society photo ${index + 1}`;
      setNotice(`${label} uploaded. Save to publish it on the homepage.`);
    } catch (uploadError) {
      setNotice(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setUploadingTarget(null);
    }
  };

  const saveContent = async () => {
    const validated = parseHomepagePhotographyContent(content);
    if (!validated) {
      setNotice("Add four carousel images, two society photographs, and complete all four member-photo frames before saving.");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/homepage/featured-photos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: validated }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message || payload?.message || "Unable to save homepage photography.");
      }
      setContent(validated);
      setNotice("Homepage photographs saved and published.");
    } catch (saveError) {
      setNotice(saveError instanceof Error ? saveError.message : "Unable to save homepage photography.");
    } finally {
      setBusy(false);
    }
  };

  const uploadControl = (area: "hero" | "photo" | "society", index: number, label: string) => {
    const targetKey = `${area}-${index}`;
    const inputId = `homepage-photo-upload-${targetKey}`;
    return (
      <label htmlFor={inputId} className="inline-flex cursor-pointer items-center rounded-md border border-line-border px-3 py-2 text-xs font-semibold text-text transition hover:border-orange hover:text-orange has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
        {uploadingTarget === targetKey ? "Uploading…" : label}
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="sr-only"
          disabled={editingDisabled}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void uploadImage(area, index, file);
          }}
        />
      </label>
    );
  };

  const focusControl = (label: string, value: HomepageImageFocus, onChange: (focus: HomepageImageFocus) => void) => (
    <label className="grid gap-1.5 text-xs font-semibold text-muted">
      Keep subject in view
      <select aria-label={`${label} image focus`} className={inputClass} value={value} disabled={editingDisabled} onChange={(event) => onChange(event.currentTarget.value as HomepageImageFocus)}>
        {focusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );

  return (
    <section className="space-y-5 rounded-xl border border-line-border bg-surface p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Homepage photography</p>
          <h2 className="text-xl font-bold tracking-tight">Set the society’s visual tone</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">Manage four hero slides, two society photographs, and all four member frames. Fixed crops preserve the page composition; use image focus to keep each subject in frame.</p>
        </div>
        <Button type="button" variant="primary" onClick={() => void saveContent()} disabled={editingDisabled}>
          {busy ? "Saving…" : "Publish homepage photos"}
        </Button>
      </div>

      {notice && <p className="rounded-lg border border-line-border bg-surface-2 px-4 py-3 text-sm text-text" role="status">{notice}</p>}
      {error && <p className="rounded-lg border border-orange/20 bg-orange/5 px-4 py-3 text-sm text-orange">Could not load saved homepage photos: {error}</p>}

      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold">Hero carousel</h3>
          <p className="mt-1 text-xs text-muted">Exactly four photographs rotate across the homepage cover.</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {content.heroCarousel.map((slide, index) => (
            <article key={index} className="grid min-w-0 gap-4 rounded-lg border border-line-border bg-bg p-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold">Slide {String(index + 1).padStart(2, "0")}</h4>
                  <span className="text-[10px] uppercase tracking-wider text-muted">Wide cover crop</span>
                </div>
                <div className="relative aspect-[16/7] overflow-hidden rounded-md border border-line-border bg-surface-2">
                  <img src={slide.image} alt={`Homepage carousel slide ${index + 1} preview`} className="h-full w-full object-cover" style={{ objectPosition: slide.focus }} />
                  <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-1 text-[10px] font-bold text-white">Carousel preview</span>
                </div>
                <div className="mt-3">{uploadControl("hero", index, "Upload slide photo")}</div>
              </div>
              <div className="grid content-start gap-3">
                <label className="grid gap-1.5 text-xs font-semibold text-muted">
                  Slide image URL
                  <input className={inputClass} value={slide.image} disabled={editingDisabled} onChange={(event) => updateHeroSlide(index, { image: event.currentTarget.value })} placeholder="HTTPS image URL or /image/photo.jpg" />
                </label>
                {focusControl(`Carousel slide ${index + 1}`, slide.focus, (focus) => updateHeroSlide(index, { focus }))}
                <p className="text-xs leading-5 text-muted">The full-width image is cropped consistently and darkened behind the headline.</p>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold">In the field</h3>
          <p className="mt-1 text-xs text-muted">Two supporting photographs bring the photo-walk and shared-camera parts of the society to life.</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {content.societyPhotos.map((photo, index) => (
            <article key={index} className="grid min-w-0 gap-4 rounded-lg border border-line-border bg-bg p-4 sm:grid-cols-[minmax(180px,0.9fr)_minmax(0,1.1fr)]">
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold">Society photo {String(index + 1).padStart(2, "0")}</h4>
                  <span className="text-[10px] uppercase tracking-wider text-muted">Editorial crop</span>
                </div>
                <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-line-border bg-surface-2">
                  <img src={photo.image} alt={`${photo.title} homepage preview`} className="h-full w-full object-cover" style={{ objectPosition: photo.focus }} />
                  <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-1 text-[10px] font-bold text-white">Homepage preview</span>
                </div>
                <div className="mt-3">{uploadControl("society", index, "Upload photo")}</div>
              </div>
              <div className="grid content-start gap-3">
                <label className="grid gap-1.5 text-xs font-semibold text-muted">
                  Title
                  <input className={inputClass} value={photo.title} maxLength={100} disabled={editingDisabled} onChange={(event) => updateSocietyPhoto(index, { title: event.currentTarget.value })} />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-muted">
                  Caption
                  <input className={inputClass} value={photo.caption} maxLength={180} disabled={editingDisabled} onChange={(event) => updateSocietyPhoto(index, { caption: event.currentTarget.value })} />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-muted">
                  Image URL
                  <input className={inputClass} value={photo.image} disabled={editingDisabled} onChange={(event) => updateSocietyPhoto(index, { image: event.currentTarget.value, credit: "", creditUrl: "" })} placeholder="HTTPS image URL or /image/photo.jpg" />
                </label>
                {focusControl(`Society photo ${index + 1}`, photo.focus, (focus) => updateSocietyPhoto(index, { focus }))}
                <label className="grid gap-1.5 text-xs font-semibold text-muted">
                  Photo credit (optional)
                  <input className={inputClass} value={photo.credit} maxLength={120} disabled={editingDisabled} onChange={(event) => updateSocietyPhoto(index, { credit: event.currentTarget.value })} placeholder="Photographer · Source" />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-muted">
                  Credit link (optional)
                  <input className={inputClass} value={photo.creditUrl} disabled={editingDisabled} onChange={(event) => updateSocietyPhoto(index, { creditUrl: event.currentTarget.value })} placeholder="HTTPS source page" />
                </label>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold">Member photo mosaic</h3>

      <div className="grid gap-4 xl:grid-cols-2">
        {content.photos.map((photo, index) => (
          <article key={index} className="grid min-w-0 gap-4 rounded-lg border border-line-border bg-bg p-4 sm:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.2fr)]">
            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Frame {String(index + 1).padStart(2, "0")}</h3>
                <span className="text-[10px] uppercase tracking-wider text-muted">{index === 0 ? "Tall" : index === 3 ? "Wide" : "Landscape"} position</span>
              </div>
              <div className={`relative overflow-hidden rounded-md border border-line-border bg-surface-2 ${index === 0 ? "aspect-[4/5]" : index === 3 ? "aspect-[2/1]" : "aspect-[4/3]"}`}>
                <img src={photo.image} alt={`${photo.title} homepage preview`} className="h-full w-full object-cover" style={{ objectPosition: photo.focus }} />
                <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-1 text-[10px] font-bold text-white">Homepage crop</span>
              </div>
              <div className="mt-3">{uploadControl("photo", index, "Upload photo")}</div>
            </div>

            <div className="grid content-start gap-3">
              <label className="grid gap-1.5 text-xs font-semibold text-muted">
                Photo title
                <input className={inputClass} value={photo.title} maxLength={100} disabled={editingDisabled} onChange={(event) => updatePhoto(index, { title: event.currentTarget.value })} />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-muted">
                Category / caption
                <input className={inputClass} value={photo.type} maxLength={80} disabled={editingDisabled} onChange={(event) => updatePhoto(index, { type: event.currentTarget.value })} />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-muted">
                Image URL
                <input className={inputClass} value={photo.image} disabled={editingDisabled} onChange={(event) => updatePhoto(index, { image: event.currentTarget.value })} placeholder="HTTPS image URL or /images/photo.jpg" />
              </label>
              {focusControl(`Frame ${index + 1}`, photo.focus, (focus) => updatePhoto(index, { focus }))}
            </div>
          </article>
        ))}
      </div>
      </div>
    </section>
  );
}
