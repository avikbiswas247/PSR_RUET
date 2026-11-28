"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { ClipboardList, Clock3, CircleCheck, CircleDashed, ArrowUpRight } from "lucide-react";

type Ticket = { id: string; ticket_number: string | number; title: string; status: string; priority: string; progress_percent: number; due_date: string | null; updated_at: string };
type TicketResponse = { tickets: Ticket[]; summary: { total: number; todo: number; inProgress: number; blocked: number; done: number } };

export default function CommitteeDashboardPage() {
  const { user } = useAuth();
  const [result, setResult] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/committee/tickets?limit=100", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error?.message || payload.message || "Could not load your ticket dashboard.");
        if (active) setResult(payload.data ?? null);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load your ticket dashboard."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const summary = result?.summary ?? { total: 0, todo: 0, inProgress: 0, blocked: 0, done: 0 };
  const recent = result?.tickets.slice(0, 5) ?? [];
  const statCards = [
    { label: "My tickets", value: summary.total, icon: ClipboardList, tone: "text-text" },
    { label: "To do", value: summary.todo, icon: CircleDashed, tone: "text-muted" },
    { label: "In progress", value: summary.inProgress, icon: Clock3, tone: "text-orange" },
    { label: "Completed", value: summary.done, icon: CircleCheck, tone: "text-green" },
  ];

  return <div className="space-y-8">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-orange">PSR Committee workspace</p><h1 className="text-[32px] font-bold tracking-tight">Welcome back, {user?.full_name?.split(" ")[0] || "there"}</h1><p className="mt-1 text-sm text-muted">Your committee work, updates, and next steps in one place.</p></div><Link href="/committee/tickets" className="button button-primary inline-flex items-center gap-2">Open my tickets <ArrowUpRight size={15} /></Link></div>
    {error && <div role="alert" className="rounded border border-orange/20 bg-orange/5 p-4 text-sm text-orange">{error}</div>}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{statCards.map((stat) => <article key={stat.label} className="rounded-sm border line-border bg-surface p-5"><div className="mb-4 flex h-9 w-9 items-center justify-center rounded-sm bg-orange/10 text-orange"><stat.icon size={17} /></div><p className={`text-3xl font-bold ${stat.tone}`}>{loading ? "—" : stat.value}</p><p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted">{stat.label}</p></article>)}</div>
    <section className="overflow-hidden rounded-sm border line-border bg-surface"><div className="flex flex-wrap items-center justify-between gap-3 border-b line-border bg-surface-2 p-5"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Your queue</p><h2 className="mt-1 text-lg font-bold">Recent tickets</h2></div><Link href="/committee/tickets" className="text-xs font-bold text-orange hover:underline">View ticket board →</Link></div>
      {loading ? <div className="space-y-3 p-5">{[1,2,3].map((n) => <div key={n} className="skeleton h-14 rounded" />)}</div> : recent.length ? <div className="divide-y divide-line-border">{recent.map((ticket) => <Link key={ticket.id} href="/committee/tickets" className="flex flex-wrap items-center justify-between gap-3 p-4 transition hover:bg-surface-2 sm:px-5"><div className="flex min-w-0 items-center gap-3"><span className="shrink-0 font-mono text-[10px] font-bold text-orange">PSR-{String(ticket.ticket_number).padStart(4,"0")}</span><span className="truncate text-sm font-semibold">{ticket.title}</span></div><div className="flex shrink-0 items-center gap-3 text-[10px] font-bold uppercase tracking-wide text-muted"><span className={ticket.status === "BLOCKED" ? "text-red-400" : ticket.status === "IN_PROGRESS" ? "text-orange" : ticket.status === "DONE" ? "text-green" : ""}>{ticket.status.replaceAll("_"," ")}</span><span>{ticket.progress_percent}%</span></div></Link>)}</div> : <div className="p-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange/10 text-orange"><ClipboardList size={21} /></div><h3 className="mt-4 font-semibold">Your queue is clear</h3><p className="mt-1 text-sm text-muted">Tickets assigned by PSR administrators will show up here.</p></div>}
    </section>
    <div className="grid gap-4 md:grid-cols-2"><Link href="/committee/tickets" className="rounded-sm border line-border bg-surface p-5 transition hover:border-orange/40"><p className="text-xs font-bold uppercase tracking-wider text-orange">Work together</p><h2 className="mt-2 text-lg font-bold">Tickets and updates</h2><p className="mt-1 text-sm text-muted">Move work across the board, post progress, and keep every update attached to its ticket.</p></Link><Link href="/committee" className="rounded-sm border line-border bg-surface p-5 transition hover:border-orange/40"><p className="text-xs font-bold uppercase tracking-wider text-orange">Stay connected</p><h2 className="mt-2 text-lg font-bold">Meet the committee</h2><p className="mt-1 text-sm text-muted">Visit the public PSR committee directory and member profiles.</p></Link></div>
  </div>;
}
