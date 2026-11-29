"use client";

import Link from "next/link";
import { ArrowUpRight, Camera, Users } from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { useApi } from "@/lib/hooks/use-api";
import { useAuth } from "@/components/providers/auth-provider";

type Alumni = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  department: string | null;
  graduation_year: number | null;
  batch: string | null;
  workplace: string | null;
  former_committee_role: string | null;
  committee_year: number | null;
  current_role: string | null;
  location: string | null;
  bio: string | null;
  interests: string[];
  photo_count: number;
};

export default function AlumniPage() {
  const { user } = useAuth();
  const isAlumni = !!user?.roles?.includes("ALUMNI");
  const { data, loading, error } = useApi<Alumni[]>("/api/alumni?limit=100");
  const alumni = data ?? [];

  return (
    <PageContainer className="section-pad">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Alumni", href: "/alumni" }]} />
      <header className="mb-10 max-w-3xl">
        <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-orange"><Camera size={14} /> PSR community</p>
        <h1 className="text-[clamp(2.5rem,8vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.05em]">The alumni circle</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">Find old friends, meet the people who shaped PSR, and see where their paths have taken them.</p>
      </header>

      {isAlumni && (
        <section className="mb-12 flex flex-col gap-5 rounded-2xl border border-orange/20 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange/10 text-orange"><Users size={21} /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange">Your PSR alumni space</p>
              <h2 className="mt-1 text-xl font-bold">Welcome back, {user?.full_name?.split(" ")[0] || "alumnus"}</h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-muted">Update your alumni story, curate your portfolio, and share a new photograph with the community.</p>
            </div>
          </div>
          <Link href="/alumni/workspace" className="button button-primary inline-flex shrink-0 items-center justify-center gap-2">Open alumni workspace <ArrowUpRight size={16} /></Link>
        </section>
      )}

      {!isAlumni && user && (
        <div className="mb-8 flex flex-col gap-3 rounded-xl border line-border bg-surface p-5 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Want to add your own alumni profile and publish photographs?</p>
          <Link href="/register" className="font-semibold text-orange hover:underline">Create an alumni account <span aria-hidden="true">→</span></Link>
        </div>
      )}

      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b line-border pb-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">People of PSR</p><h2 className="mt-2 text-2xl font-bold">Find your alumni community</h2></div>
          <span className="text-sm text-muted">{alumni.length} {alumni.length === 1 ? "profile" : "profiles"}</span>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="skeleton h-48 rounded-2xl" />)}</div>
        ) : error ? (
          <div role="alert" className="rounded-xl border border-orange/20 bg-orange/5 p-5 text-sm text-orange">{error}</div>
        ) : alumni.length === 0 ? (
          <div className="rounded-2xl border border-dashed line-border bg-surface/50 p-10 text-center">
            <Users size={24} className="mx-auto text-orange" />
            <h3 className="mt-3 font-semibold">The alumni circle is growing</h3>
            <p className="mt-1 text-sm text-muted">Verified alumni profiles will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {alumni.map((member) => (
              <Link key={member.id} href={`/portfolios/profile/${member.id}`} className="group rounded-2xl border line-border bg-surface p-5 transition duration-300 hover:-translate-y-0.5 hover:border-orange/40 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange">
                <div className="flex min-w-0 items-center gap-3">
                  {member.avatar_url ? <img src={member.avatar_url} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full border border-line-border object-cover" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange/15 font-bold text-orange">{member.full_name.slice(0, 1)}</span>}
                  <div className="min-w-0"><h3 className="truncate font-bold group-hover:text-orange">{member.full_name}</h3><p className="text-xs text-muted">{member.batch ? `${member.batch} batch` : member.graduation_year ? `Class of ${member.graduation_year}` : "PSR Alumni"}</p></div>
                  <ArrowUpRight size={16} className="ml-auto shrink-0 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange" />
                </div>
                <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-text">{[member.current_role, member.workplace].filter(Boolean).join(" · ") || member.bio || "PSR community member"}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-muted">
                  {member.department && <span className="rounded-full border line-border px-2.5 py-1">{member.department}</span>}
                  {member.former_committee_role && <span className="rounded-full border border-orange/20 bg-orange/5 px-2.5 py-1 text-orange">Former {member.former_committee_role}{member.committee_year ? ` · ${member.committee_year}` : ""}</span>}
                  <span className="ml-auto self-center">{member.photo_count} {member.photo_count === 1 ? "photo" : "photos"}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
