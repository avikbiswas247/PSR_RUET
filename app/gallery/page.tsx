"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Image as ImageIcon, MoveUpRight, X } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { useApi } from "@/lib/hooks/use-api";

type GalleryPhoto = {
  id: string;
  photographer_id: string | null;
  title: string | null;
  description: string | null;
  image_url: string;
  thumbnail_url: string | null;
  created_at: string;
  photographer_name: string;
  photographer_avatar_url: string | null;
  source: "ADMIN_DIRECT" | "PHOTOGRAPHER" | "HOMEPAGE";
  credit: string | null;
  credit_url: string | null;
};

function PhotoWallSkeleton() {
  return (
    <div className="columns-2 gap-2 sm:gap-4 md:columns-3 xl:columns-4 xl:gap-5">
      {["h-48", "h-64", "h-36", "h-72", "h-44", "h-56", "h-40", "h-64"].map((height, index) => (
        <div key={index} className={`skeleton mb-3 break-inside-avoid rounded-xl sm:mb-4 xl:mb-5 ${height}`} />
      ))}
    </div>
  );
}

export default function GalleryPage() {
  const { data, loading, error } = useApi<GalleryPhoto[]>("/api/gallery?limit=100");
  const photos = data ?? [];
  const [activePhoto, setActivePhoto] = useState<GalleryPhoto | null>(null);

  useEffect(() => {
    if (!activePhoto) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActivePhoto(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePhoto]);

  return (
    <PageContainer className="section-pad !pt-8 !pb-12 sm:!pt-[120px] sm:!pb-[120px]">
      <div className="hidden sm:block"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gallery", href: "/gallery" }]} /></div>

      <section className="mb-4 flex flex-col justify-between gap-3 border-b line-border pb-4 sm:mb-9 sm:gap-5 sm:pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-orange sm:mb-2 sm:text-[10px] sm:tracking-[0.2em]">
            <span className="h-1.5 w-1.5 rounded-full bg-orange" /> The PSR photo wall
          </p>
          <h1 className="text-[clamp(2.1rem,7vw,4rem)] font-bold leading-[0.98] tracking-[-0.05em]"><span className="sm:hidden">Photo wall</span><span className="hidden sm:inline">A little corner for looking.</span></h1>
          <p className="mt-3 hidden max-w-xl text-sm leading-6 text-muted sm:block sm:text-base">
            Slow down and see what the PSR photography community sees.
          </p>
        </div>
        <div aria-label={`${photos.length} shared ${photos.length === 1 ? "photo" : "photos"}`} className="flex shrink-0 items-center gap-2 self-start rounded-full border line-border bg-surface px-2.5 py-1.5 text-[10px] text-muted sm:px-3.5 sm:py-2 sm:text-xs sm:self-auto">
          <ImageIcon size={14} className="text-orange" />
          <span>{loading ? <span className="sm:hidden">…</span> : <><span className="sm:hidden">{photos.length}</span><span className="hidden sm:inline">{photos.length} shared {photos.length === 1 ? "photo" : "photos"}</span></>}</span>
        </div>
      </section>

      {error && <div role="alert" className="mb-6 rounded-xl border border-orange/25 bg-orange/5 p-4 text-sm text-orange">{error}</div>}

      {loading ? <PhotoWallSkeleton /> : photos.length ? (
        <div className="columns-2 gap-1.5 sm:gap-4 md:columns-3 xl:columns-4 xl:gap-5">
          {photos.map((photo) => {
            return <button
              key={photo.id}
              type="button"
              onClick={() => setActivePhoto(photo)}
              aria-label={`Open ${photo.title || "photograph"} by ${photo.photographer_name} full screen`}
              aria-haspopup="dialog"
              className="group relative mb-1.5 block w-full break-inside-avoid overflow-hidden rounded-md bg-surface-2 p-0 text-left outline-none ring-orange/80 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-20px_rgba(0,0,0,.85)] focus-visible:ring-2 sm:mb-4 sm:rounded-2xl xl:mb-5"
            >
              <img src={photo.image_url} alt={photo.title || `Photo by ${photo.photographer_name}`} loading="lazy" decoding="async" className="block h-auto w-full transition duration-700 ease-out group-hover:scale-[1.025]" />
              <span className="gallery-photo-overlay absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-3 pt-12 transition-opacity duration-300 sm:px-4 sm:pb-4 sm:pt-16">
                <span className="flex min-w-0 items-end justify-between gap-3 text-white">
                  <span className="min-w-0">
                    {photo.source !== "PHOTOGRAPHER" && <span className="mb-1 inline-flex rounded-full border border-white/25 bg-black/30 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-white/80">{photo.source === "ADMIN_DIRECT" ? "PSR direct" : "Homepage"}</span>}
                    <span className="block truncate text-xs font-semibold sm:text-sm">{photo.title || "Untitled photograph"}</span>
                    <span className="mt-1 flex items-center gap-1.5 truncate text-[10px] text-white/75 sm:text-xs">{photo.source === "PHOTOGRAPHER" && photo.photographer_avatar_url ? <img src={photo.photographer_avatar_url} alt="" className="h-4 w-4 shrink-0 rounded-full object-cover sm:h-5 sm:w-5" /> : <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/20 text-[9px] sm:h-5 sm:w-5">{photo.photographer_name.slice(0, 1)}</span>}{photo.photographer_name}</span>
                    {photo.description && <span className="mt-1 line-clamp-2 text-[10px] text-white/65 sm:text-xs">{photo.description}</span>}
                  </span>
                  <MoveUpRight size={15} className="mb-0.5 shrink-0 text-white/75 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </span>
            </button>;
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed line-border bg-surface/50 px-6 py-16 text-center">
          <ImageIcon size={26} className="mx-auto text-orange" />
          <h2 className="mt-4 text-xl font-semibold">The wall is waiting for its first photos</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">When PSR photographers share their work, it will be collected here for everyone to enjoy.</p>
        </div>
      )}

      {activePhoto && (
        <div role="dialog" aria-modal="true" aria-label={activePhoto.title || "Photograph"} onClick={() => setActivePhoto(null)} className="fixed inset-0 z-[100] h-[100dvh] w-screen overflow-hidden bg-black">
          <button type="button" onClick={() => setActivePhoto(null)} aria-label="Close full-screen photo" className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white shadow-lg backdrop-blur transition hover:border-orange hover:text-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange"><X size={22} /></button>
          <div className="absolute inset-0" onClick={(event) => event.stopPropagation()}>
            <img src={activePhoto.image_url} alt={activePhoto.title || `Photo by ${activePhoto.photographer_name}`} className="h-full w-full object-contain" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent px-5 pb-5 pt-16 text-white sm:px-8 sm:pb-8 sm:pt-24">
              <div className="mx-auto flex max-w-4xl flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold sm:text-lg">{activePhoto.title || "Untitled photograph"}</p>
                  <p className="mt-1 truncate text-xs text-white/65 sm:text-sm">{activePhoto.photographer_name}{activePhoto.source !== "PHOTOGRAPHER" ? ` · ${activePhoto.source === "ADMIN_DIRECT" ? "PSR direct gallery" : "Homepage selection"}` : ""}</p>
                  {activePhoto.description && <p className="mt-2 hidden line-clamp-2 max-w-2xl text-sm leading-5 text-white/65 sm:block">{activePhoto.description}</p>}
                </div>
                {activePhoto.photographer_id && <Link href={`/portfolios/profile/${activePhoto.photographer_id}`} onClick={(event) => event.stopPropagation()} className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border border-white/25 bg-black/30 px-3.5 py-2 text-[11px] font-semibold text-white transition hover:border-orange hover:text-orange sm:min-h-10 sm:px-4 sm:text-xs">Photographer profile <MoveUpRight size={14} /></Link>}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
