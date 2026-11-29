"use client";

import Link from "next/link";
import { Image as ImageIcon, MoveUpRight } from "lucide-react";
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
    <div className="columns-1 gap-3 min-[420px]:columns-2 sm:gap-4 md:columns-3 xl:columns-4 xl:gap-5">
      {["h-48", "h-64", "h-36", "h-72", "h-44", "h-56", "h-40", "h-64"].map((height, index) => (
        <div key={index} className={`skeleton mb-3 break-inside-avoid rounded-xl sm:mb-4 xl:mb-5 ${height}`} />
      ))}
    </div>
  );
}

export default function GalleryPage() {
  const { data, loading, error } = useApi<GalleryPhoto[]>("/api/gallery?limit=100");
  const photos = data ?? [];

  return (
    <PageContainer className="section-pad">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gallery", href: "/gallery" }]} />

      <section className="mb-7 flex flex-col justify-between gap-5 border-b line-border pb-6 sm:mb-9 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-orange">
            <span className="h-1.5 w-1.5 rounded-full bg-orange" /> The PSR photo wall
          </p>
          <h1 className="text-[clamp(2.4rem,7vw,4rem)] font-bold leading-[0.98] tracking-[-0.05em]">A little corner<br className="sm:hidden" /> for looking.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base">
            Slow down and see what the PSR photography community sees.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start rounded-full border line-border bg-surface px-3.5 py-2 text-xs text-muted sm:self-auto">
          <ImageIcon size={14} className="text-orange" />
          <span>{loading ? "Loading photos" : `${photos.length} shared ${photos.length === 1 ? "photo" : "photos"}`}</span>
        </div>
      </section>

      {error && <div role="alert" className="mb-6 rounded-xl border border-orange/25 bg-orange/5 p-4 text-sm text-orange">{error}</div>}

      {loading ? <PhotoWallSkeleton /> : photos.length ? (
        <div className="columns-1 gap-3 min-[420px]:columns-2 sm:gap-4 md:columns-3 xl:columns-4 xl:gap-5">
          {photos.map((photo) => {
            const card = (
              <>
                <img
                  src={photo.image_url}
                  alt={photo.title || `Photo by ${photo.photographer_name}`}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full transition duration-700 ease-out group-hover:scale-[1.025]"
                />
                <div className="gallery-photo-overlay absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-3 pt-12 transition-opacity duration-300 sm:px-4 sm:pb-4 sm:pt-16">
                  <div className="flex min-w-0 items-end justify-between gap-3 text-white">
                    <div className="min-w-0">
                      {photo.source !== "PHOTOGRAPHER" && (
                        <span className="mb-1 inline-flex rounded-full border border-white/25 bg-black/30 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-white/80">
                          {photo.source === "ADMIN_DIRECT" ? "PSR direct" : "Homepage"}
                        </span>
                      )}
                      <p className="truncate text-xs font-semibold sm:text-sm">{photo.title || "Untitled photograph"}</p>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-[10px] text-white/75 sm:text-xs">
                        {photo.source === "PHOTOGRAPHER" && photo.photographer_avatar_url ? <img src={photo.photographer_avatar_url} alt="" className="h-4 w-4 shrink-0 rounded-full object-cover sm:h-5 sm:w-5" /> : <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/20 text-[9px] sm:h-5 sm:w-5">{photo.photographer_name.slice(0, 1)}</span>}
                        {photo.photographer_name}
                      </p>
                      {photo.description && <p className="mt-1 line-clamp-2 text-[10px] text-white/65 sm:text-xs">{photo.description}</p>}
                    </div>
                    {photo.photographer_id && <MoveUpRight size={15} className="mb-0.5 shrink-0 text-white/75 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
                  </div>
                </div>
              </>
            );
            const className = "group relative mb-3 block break-inside-avoid overflow-hidden rounded-xl bg-surface-2 outline-none ring-orange/80 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-20px_rgba(0,0,0,.85)] focus-visible:ring-2 sm:mb-4 sm:rounded-2xl xl:mb-5";

            return photo.photographer_id ? (
              <Link
                key={photo.id}
                href={`/portfolios/profile/${photo.photographer_id}`}
                aria-label={`${photo.title || "Photograph"} by ${photo.photographer_name}. View photographer profile.`}
                className={className}
              >
                {card}
              </Link>
            ) : (
              <article key={photo.id} className={className} aria-label={`${photo.title || "Photograph"} by ${photo.photographer_name}`}>
                {card}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed line-border bg-surface/50 px-6 py-16 text-center">
          <ImageIcon size={26} className="mx-auto text-orange" />
          <h2 className="mt-4 text-xl font-semibold">The wall is waiting for its first photos</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">When PSR photographers share their work, it will be collected here for everyone to enjoy.</p>
        </div>
      )}
    </PageContainer>
  );
}
