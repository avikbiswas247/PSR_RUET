"use client";

import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { CoverPhotoEditor } from "@/components/profile/cover-photo-editor";
import { EmptyState } from "@/components/ui/empty-state";
import { useApi } from "@/lib/hooks/use-api";

type AdminProfile = {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  cover_photo_url: string | null;
  roles: string[];
};

export default function AdminProfilePage() {
  const { data: profile, loading, error } = useApi<AdminProfile>("/api/users/me");

  if (loading) return <div className="mx-auto max-w-4xl space-y-5"><div className="skeleton h-9 w-52" /><div className="skeleton h-52 rounded-2xl" /><div className="skeleton h-32 rounded-2xl" /></div>;
  if (error || !profile) return <EmptyState title="Unable to load your profile" description={error || "Sign in with an administrator account to manage your profile."} />;

  const initials = profile.full_name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "A";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Administrator workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">My Profile</h1>
        <p className="mt-2 text-sm text-muted">Personalize the profile PSR members see when they discover you.</p>
      </header>

      <CoverPhotoEditor coverPhotoUrl={profile.cover_photo_url} />

      <section className="flex flex-wrap items-center gap-4 rounded-2xl border line-border bg-surface p-5 sm:p-7">
        {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="h-20 w-20 rounded-full border line-border object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-full border border-orange/20 bg-orange/10 text-2xl font-bold text-orange">{initials}</span>}
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-xl font-bold">{profile.full_name || "PSR Administrator"}</h2>
          <p className="mt-1 break-all text-sm text-muted">{profile.email}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-orange/20 bg-orange/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-orange"><ShieldCheck size={12} />Administrator</span>
        </div>
        <Link href={`/portfolios/profile/${profile.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-full border line-border px-4 py-2 text-xs font-semibold text-muted transition hover:border-orange/40 hover:text-orange">Public profile <ArrowUpRight size={14} /></Link>
      </section>
    </div>
  );
}
