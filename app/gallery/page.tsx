"use client";

import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { useApi } from "@/lib/hooks/use-api";

type GalleryPhoto = {
  id: string; photographer_id: string; title: string | null; description: string | null;
  image_url: string; thumbnail_url: string | null; created_at: string;
  photographer_name: string; photographer_avatar_url: string | null;
};

export default function GalleryPage() {
  const { data, loading, error } = useApi<GalleryPhoto[]>("/api/gallery?limit=100");
  const photos = data ?? [];
  return (
    <PageContainer className="section-pad">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Gallery", href: "/gallery" }]} />
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange">PSR photography</p>
      <h1 className="mb-4 text-[clamp(2.5rem,8vw,4rem)] font-bold leading-tight tracking-tight">Gallery</h1>
      <p className="mb-10 max-w-2xl text-base leading-7 text-muted">A shared gallery of public work published by verified PSR photographers.</p>
      {error && <div role="alert" className="mb-6 rounded-xl border border-orange/25 bg-orange/5 p-4 text-sm text-orange">{error}</div>}
      {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((n) => <div key={n} className="skeleton aspect-[4/3] rounded-xl" />)}</div> : photos.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => <article key={photo.id} className="overflow-hidden rounded-2xl border line-border bg-surface">
            <img src={photo.thumbnail_url || photo.image_url} alt={photo.title || "Photographer image"} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            <div className="p-4">
              <h2 className="truncate font-semibold text-text">{photo.title || "Untitled photograph"}</h2>
              {photo.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{photo.description}</p>}
              <Link href={`/portfolios/profile/${photo.photographer_id}`} className="mt-4 flex items-center gap-2 text-sm font-semibold text-orange hover:underline">
                {photo.photographer_avatar_url ? <img src={photo.photographer_avatar_url} alt="" className="h-7 w-7 rounded-full object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange/15 text-xs text-orange">{photo.photographer_name.slice(0, 1)}</span>}
                {photo.photographer_name}
              </Link>
            </div>
          </article>)}
        </div>
      ) : <div className="rounded-2xl border line-border bg-surface p-10 text-center"><h2 className="text-xl font-semibold">No public photos yet</h2><p className="mt-2 text-sm text-muted">Photographer photos will appear here after they publish them.</p></div>}
    </PageContainer>
  );
}
