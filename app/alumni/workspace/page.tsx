"use client";

import Link from "next/link";
import { ArrowUpRight, Camera, Images, UserRound } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useApi } from "@/lib/hooks/use-api";
import type { PublicPhoto, PublicPortfolio } from "@/lib/types/public";

type AlumniProfile = {
  graduation_year: number | null;
  department: string | null;
  current_role: string | null;
  location: string | null;
  bio: string | null;
  interests: string[];
  batch: string | null;
  workplace: string | null;
  former_committee_role: string | null;
  committee_year: number | null;
};

export default function AlumniDashboardPage() {
  const { data: profile, loading: profileLoading, error: profileError } = useApi<AlumniProfile | null>("/api/alumni/me");
  const { data: portfolios, loading: portfoliosLoading } = useApi<PublicPortfolio[] | null>("/api/portfolios");
  const { data: photos, loading: photosLoading } = useApi<PublicPhoto[] | null>("/api/photos");
  const { data: notificationData } = useApi<{ unreadCount: number }>("/api/notifications?unreadCount=true");
  const { data: userData } = useApi<{ full_name?: string }>("/api/users/me");
  const loading = profileLoading || portfoliosLoading || photosLoading;

  if (loading) return <div className="space-y-6"><div className="skeleton h-9 w-56" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="skeleton h-28 rounded-2xl" />)}</div><div className="skeleton h-72 rounded-2xl" /></div>;
  if (profileError) return <EmptyState title="Unable to load your alumni dashboard" description={profileError} />;

  const portfolioList = portfolios ?? [];
  const photoList = photos ?? [];
  const profileComplete = !!(profile?.workplace && profile.batch && profile.former_committee_role && profile.committee_year);
  const firstName = userData?.full_name?.trim().split(/\s+/)[0] || "";

  return <div className="space-y-8">
    <section className="overflow-hidden rounded-3xl border line-border bg-surface">
      <div className="relative px-5 py-7 sm:px-8 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border border-orange/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-16 h-48 w-48 rounded-full border border-orange/15" />
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange">PSR Alumni • Your workspace</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Welcome back{firstName ? `, ${firstName}` : ""}.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Keep your PSR story current, share the photographs you care about, and stay close to the community you helped build.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/alumni/workspace/profile" className="button button-primary inline-flex items-center gap-2">{profileComplete ? "View my profile" : "Complete my profile"}<ArrowUpRight size={15} /></Link>
          <Link href="/alumni/workspace/photos" className="button button-outline inline-flex items-center gap-2"><Camera size={15} /> Share a photograph</Link>
        </div>
        {!profileComplete && <p className="mt-4 text-xs text-muted">Add your workplace, batch, and PSR committee history to complete your public alumni profile.</p>}
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workspace overview">
      {[
        { label: "Portfolio collections", value: portfolioList.length, icon: <Images size={18} />, href: "/alumni/workspace/portfolio" },
        { label: "Shared photographs", value: photoList.length, icon: <Camera size={18} />, href: "/alumni/workspace/photos" },
        { label: "Profile status", value: profileComplete ? "Ready" : "In progress", icon: <UserRound size={18} />, href: "/alumni/workspace/profile" },
        { label: "Unread notifications", value: notificationData?.unreadCount ?? 0, icon: <span aria-hidden="true">◎</span>, href: "/alumni/workspace/notifications" },
      ].map((stat) => <Link key={stat.label} href={stat.href} className="rounded-2xl border line-border bg-surface p-5 transition hover:border-orange/35"><div className="flex items-center justify-between text-orange">{stat.icon}<ArrowUpRight size={15} className="text-muted" /></div><p className="mt-5 text-2xl font-bold">{stat.value}</p><p className="mt-1 text-xs text-muted">{stat.label}</p></Link>)}
    </section>

    <section className="rounded-2xl border line-border bg-surface p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Your recent work</p><h2 className="mt-1 text-xl font-bold">A growing photo story</h2></div><Link href="/alumni/workspace/photos" className="text-xs font-bold text-orange hover:underline">Manage photos →</Link></div>
      {photoList.length === 0 ? <EmptyState compact title="Your gallery is ready" description="Publish a photo and it will appear in the PSR gallery and on your public alumni profile." action={{ label: "Upload a photo", href: "/alumni/workspace/photos" }} /> : <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{photoList.slice(0, 8).map((photo) => <Link key={photo.id} href="/alumni/workspace/photos" className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-2"><img src={photo.thumbnail_url || photo.image_url} alt={photo.title || "Alumni photograph"} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-8 text-xs font-medium text-white">{photo.title || "Untitled photograph"}</span></Link>)}</div>}
    </section>
  </div>;
}
