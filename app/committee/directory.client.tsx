"use client";

import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { useApi } from "@/lib/hooks/use-api";
import { useAuth } from "@/components/providers/auth-provider";

type CommitteeMember = { user_id: string; full_name: string; avatar_url: string | null; committee_role: string };

export default function CommitteeDirectory({ pending }: { pending: boolean }) {
  const { user } = useAuth();
  const { data, loading, error } = useApi<CommitteeMember[]>("/api/committee?limit=100");
  return <PageContainer className="section-pad">
    <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "PSR Committee", href: "/committee" }]} />
    <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange">People serving PSR</p>
    <h1 className="mb-4 text-[clamp(2.5rem,8vw,4rem)] font-bold leading-tight tracking-tight">PSR Committee</h1>
    <p className="mb-10 max-w-2xl text-base leading-7 text-muted">Meet the volunteers and committee members who help shape the Photographic Society of RUET.</p>
    {user?.roles?.includes("COMMITTEE_MEMBER") && <Link href="/committee/dashboard" className="mb-8 inline-flex items-center gap-2 rounded-lg bg-orange px-4 py-2.5 text-sm font-bold text-[#14110f]">Open committee workspace <span aria-hidden="true">↗</span></Link>}
    {pending && <div role="status" className="mb-8 rounded-xl border border-orange/30 bg-orange/10 p-5 text-sm leading-6 text-orange">Your application is submitted and your email is verified. It will appear here after an administrator approves it.</div>}
    {error && <div role="alert" className="mb-6 rounded-xl border border-orange/25 bg-orange/5 p-4 text-sm text-orange">{error}</div>}
    {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="skeleton h-28 rounded-xl" />)}</div> : (data ?? []).length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data!.map((person) => <Link key={person.user_id} href={`/portfolios/profile/${person.user_id}`} className="flex items-center gap-4 rounded-xl border line-border bg-surface p-5 transition hover:border-orange/40">
      {person.avatar_url ? <img src={person.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" /> : <span className="flex h-14 w-14 items-center justify-center rounded-full bg-orange/15 text-lg font-bold text-orange">{person.full_name.slice(0,1)}</span>}
      <span><span className="block font-bold">{person.full_name}</span><span className="mt-1 block text-sm text-orange">{person.committee_role}</span></span>
    </Link>)}</div> : <div className="rounded-xl border line-border bg-surface p-8 text-center"><h2 className="text-xl font-semibold">Committee details coming soon</h2><p className="mt-2 text-sm text-muted">Approved and verified committee profiles will be shown here.</p><Link href="/register" className="mt-5 inline-flex font-semibold text-orange hover:underline">Apply to join the committee</Link></div>}
  </PageContainer>;
}
