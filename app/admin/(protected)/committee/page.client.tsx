"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";

type Application = { user_id: string; full_name: string; email: string; avatar_url: string | null; committee_role: string; status: "PENDING" | "APPROVED" | "REJECTED"; created_at: string; reviewed_at: string | null };

export default function AdminCommitteePage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edits, setEdits] = useState<Record<string,string>>({});
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/admin/committee?limit=100", { credentials: "same-origin" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error?.message || payload.message || "Unable to load committee applications.");
        if (active) setApplications(payload.data ?? []);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load committee applications."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const run = async (userId: string, method: "POST" | "PATCH" | "DELETE", body: Record<string,string>) => {
    setBusy((prev) => new Set(prev).add(userId)); setNotice("");
    try {
      const response = await fetch("/api/admin/committee", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, ...body }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || payload.message || "Unable to update committee application.");
      if (method === "POST") setApplications((rows) => rows.map((row) => row.user_id === userId ? { ...row, status: body.decision as Application["status"] } : row));
      if (method === "PATCH") setApplications((rows) => rows.map((row) => row.user_id === userId ? { ...row, committee_role: body.committeeRole } : row));
      if (method === "DELETE") setApplications((rows) => rows.map((row) => row.user_id === userId ? { ...row, status: "REJECTED" } : row));
      setNotice(method === "PATCH" ? "Committee role updated." : method === "DELETE" ? "Committee access revoked." : `Application ${body.decision!.toLowerCase()}.`);
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Please try again."); }
    finally { setBusy((prev) => { const next = new Set(prev); next.delete(userId); return next; }); }
  };
  if (loading) return <div className="space-y-4"><h1 className="text-3xl font-bold">Committee applications</h1><div className="skeleton h-28 rounded" /><div className="skeleton h-28 rounded" /></div>;
  if (error) return <EmptyState title="Unable to load committee applications" description={error} />;
  const pending = applications.filter((row) => row.status === "PENDING").length;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">People</p><h1 className="mt-2 text-3xl font-bold">Committee applications</h1></div><p className="text-sm text-muted">{pending} pending · {applications.filter((row) => row.status === "APPROVED").length} approved</p></div>
    <p className="max-w-3xl text-sm leading-6 text-muted">Review applications, approve verified accounts for the public committee directory, and update the role shown for each approved member.</p>
    {notice && <div role="status" className="form-notice">{notice}</div>}
    {!applications.length ? <EmptyState title="No committee applications" description="New committee applications will appear here for review." /> : <div className="space-y-4">{applications.map((row) => <article key={row.user_id} className="rounded-xl border line-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-3">{row.avatar_url ? <img src={row.avatar_url} alt="" className="h-11 w-11 rounded-full object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-orange/15 font-bold text-orange">{row.full_name.slice(0,1)}</span>}<div><h2 className="font-bold">{row.full_name}</h2><p className="text-xs text-muted">{row.email}</p><p className="mt-1 text-xs text-muted">Applied role: <span className="text-text">{row.committee_role}</span></p></div></div><span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${row.status === "APPROVED" ? "border-green-500/30 bg-green-500/10 text-green-400" : row.status === "PENDING" ? "border-orange/30 bg-orange/10 text-orange" : "border-line-border text-muted"}`}>{row.status}</span></div>
      {row.status === "PENDING" ? <div className="mt-5 flex flex-wrap gap-2"><button disabled={busy.has(row.user_id)} onClick={() => run(row.user_id,"POST",{decision:"APPROVED"})} className="button button-primary">Approve request</button><button disabled={busy.has(row.user_id)} onClick={() => run(row.user_id,"POST",{decision:"REJECTED"})} className="button button-outline">Reject request</button></div> : row.status === "APPROVED" ? <div className="mt-5 flex flex-wrap items-end gap-2"><label className="min-w-[240px] flex-1 text-xs font-semibold text-muted">Committee position<input value={edits[row.user_id] ?? row.committee_role} onChange={(e) => setEdits((old) => ({ ...old, [row.user_id]: e.target.value }))} maxLength={120} className="mt-2 w-full rounded border line-border bg-surface-2 px-3 py-2 text-sm text-text" /></label><button disabled={busy.has(row.user_id)} onClick={() => run(row.user_id,"PATCH",{committeeRole:(edits[row.user_id] ?? row.committee_role).trim()})} className="button button-outline">Save role</button><button disabled={busy.has(row.user_id)} onClick={() => run(row.user_id,"DELETE",{})} className="rounded border border-red-500/30 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10">Revoke</button></div> : <div className="mt-4 text-xs text-muted">This request was declined. The applicant can submit a new request by contacting PSR.</div>}
    </article>)}</div>}
  </div>;
}
