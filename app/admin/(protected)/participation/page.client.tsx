"use client";

import * as React from "react";
import Image from "next/image";
import { Plus, Trash2, Download, Check, X, Image as ImageIcon } from "lucide-react";

type Target = { id: string; title: string | null; slug: string; cover_image_url?: string | null };
type Field = { id: string; label: string; type: "text" | "textarea" | "number" | "select" | "email" | "tel"; required: boolean; options?: string[] };
type Form = { id: string; fields: Field[]; is_paid: boolean; fee_amount: number | string; bkash_numbers: string[]; enabled: boolean; image_submissions_enabled: boolean; video_submissions_enabled: boolean; title: string };
type Request = { id: string; full_name: string; email: string; phone: string; department: string; answers: Record<string, string>; transaction_number: string | null; photo_urls: string[]; video_urls: string[]; selected_photo_urls: string[]; status: string; is_selected: boolean; submitted_at: string };

const input = "w-full rounded-md border border-line-border bg-[#171717] px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-orange focus:outline-none";

async function api(url: string, method = "GET", body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message || payload.message || payload.data?.message || "Request failed");
  return payload.data;
}

function escapeHtml(value: string) {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function downloadSelectedList(title: string, participants: Request[], eventLogo?: string | null) {
  const rows = participants.map((participant) => `<tr><td>${escapeHtml(participant.full_name)}</td><td>${escapeHtml(participant.email)}</td><td>${escapeHtml(participant.phone)}</td><td>${escapeHtml(participant.department)}</td><td>${(participant.selected_photo_urls || []).length}</td></tr>`).join("");
  const psrLogoUrl = new URL("/psr-logo-dark.png", window.location.origin).toString();
  const html = `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)} selected participants</title><style>body{font:15px Arial;background:#090909;color:#f4f1ed;padding:40px}header{border-bottom:3px solid #ff7417;padding-bottom:20px}.logos{display:flex;align-items:center;gap:24px}.logos img{max-width:240px;max-height:80px;object-fit:contain}h1{color:#ff7417}table{width:100%;border-collapse:collapse;margin-top:28px}th{background:#ff7417;color:#14110f;text-align:left}td,th{padding:12px;border:1px solid #333}tr:nth-child(even){background:#171717}</style><header><div class="logos"><img src="${escapeHtml(psrLogoUrl)}" alt="PSR Photographic Society">${eventLogo ? `<img src="${escapeHtml(eventLogo)}" alt="${escapeHtml(title)} event image">` : ""}</div><h1>${escapeHtml(title)} · Selected participants</h1><p>${participants.length} selected participants</p></header><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Department</th><th>Selected photos</th></tr></thead><tbody>${rows}</tbody></table>`;
  const link = document.createElement("a");
  const downloadUrl = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  link.href = downloadUrl;
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-selected.html`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

const id = () => crypto.randomUUID();

export default function ParticipationAdmin() {
  const [type, setType] = React.useState<"event" | "exhibition">("event");
  const [targets, setTargets] = React.useState<Target[]>([]);
  const [targetId, setTargetId] = React.useState("");
  const [form, setForm] = React.useState<Form | null>(null);
  const [requests, setRequests] = React.useState<Request[]>([]);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [numbersText, setNumbersText] = React.useState("");

  React.useEffect(() => {
    api(`/api/admin/${type}s`).then(setTargets).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load events."));
  }, [type]);

  const load = React.useCallback(async (selectedTargetId: string) => {
    if (!selectedTargetId) return;
    try {
      const [savedForm, savedRequests] = await Promise.all([
        api(`/api/admin/participation/forms?type=${type}&targetId=${selectedTargetId}`),
        api(`/api/admin/participation/requests?type=${type}&targetId=${selectedTargetId}`),
      ]);
      setForm(savedForm || {
        id: "",
        title: targets.find((target) => target.id === selectedTargetId)?.title || "Registration",
        fields: [],
        is_paid: false,
        fee_amount: 0,
        bkash_numbers: [],
        enabled: true,
        image_submissions_enabled: true,
        video_submissions_enabled: true,
      });
      setNumbersText((savedForm?.bkash_numbers || []).join(", "));
      setRequests(savedRequests || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load participation form.");
    }
  }, [targets, type]);

  function changeType(next: "event" | "exhibition") {
    setType(next);
    setTargetId("");
    setTargets([]);
    setForm(null);
    setRequests([]);
    setError("");
    setNotice("");
  }

  function updateField(fieldId: string, patch: Partial<Field>) {
    setForm((current) => current ? { ...current, fields: current.fields.map((field) => field.id === fieldId ? { ...field, ...patch } : field) } : current);
  }

  async function save() {
    if (!targetId || !form) return;
    if (form.is_paid && (!Number.isFinite(Number(form.fee_amount)) || Number(form.fee_amount) <= 0)) {
      setError("Enter a registration amount greater than zero.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const saved = await api("/api/admin/participation/forms", "POST", {
        type,
        targetId,
        fields: form.fields,
        isPaid: form.is_paid,
        feeAmount: form.is_paid ? Number(form.fee_amount) : 0,
        bkashNumbers: numbersText.split(",").map((value) => value.trim()).filter(Boolean),
        enabled: form.enabled,
        imageSubmissionsEnabled: form.image_submissions_enabled,
        videoSubmissionsEnabled: form.video_submissions_enabled,
      });
      setForm({ ...saved, title: targets.find((target) => target.id === targetId)?.title || "Registration" });
      setNotice("Registration form saved.");
      await load(targetId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save form.");
    } finally {
      setBusy(false);
    }
  }

  async function act(row: Request, action: string, selected?: boolean, photoUrl?: string) {
    setError("");
    try {
      await api("/api/admin/participation/requests", "PATCH", { id: row.id, action, selected, photoUrl });
      await load(targetId);
      if (action === "accept" || action === "decline") setNotice(`Participant ${action}ed and emailed.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Request failed.");
    }
  }

  const selected = requests.filter((request) => request.is_selected);

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-orange">Registration studio</p>
        <h1 className="text-3xl font-bold tracking-tight">Participation forms</h1>
        <p className="mt-2 text-sm text-muted">Build branded event and exhibition registration forms and review participant requests.</p>
      </div>

      {error && <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {notice && <p role="status" className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}

      <section className="space-y-4 rounded-xl border border-line-border bg-surface p-5">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`button ${type === "event" ? "button-primary" : "button-secondary"}`} onClick={() => changeType("event")}>Events</button>
          <button type="button" className={`button ${type === "exhibition" ? "button-primary" : "button-secondary"}`} onClick={() => changeType("exhibition")}>Exhibitions</button>
          <select className={`${input} max-w-lg`} value={targetId} onChange={(event) => {
            setTargetId(event.target.value);
            if (event.target.value) void load(event.target.value);
            else { setForm(null); setRequests([]); }
          }}>
            <option value="">Choose an event or exhibition</option>
            {targets.map((target) => <option key={target.id} value={target.id}>{target.title || target.slug}</option>)}
          </select>
        </div>

        {targetId && form && <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-border pt-4">
            <div><h2 className="text-xl font-semibold">{form.title} registration form</h2><p className="text-xs text-muted">Public form: /participate/{type}/{targetId}</p></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={(event) => setForm({ ...form, enabled: event.target.checked })} className="accent-orange" />Accepting responses</label>
          </div>

          <div className="grid gap-3">
            {form.fields.map((field) => <div key={field.id} className="grid gap-2 rounded-lg border border-line-border p-3 md:grid-cols-[1fr_160px_auto_auto]">
              <input className={input} value={field.label} aria-label="Field label" onChange={(event) => updateField(field.id, { label: event.target.value })} />
              <select className={input} value={field.type} onChange={(event) => updateField(field.id, { type: event.target.value as Field["type"] })}>
                <option value="text">Short answer</option><option value="textarea">Paragraph</option><option value="number">Number</option><option value="email">Email</option><option value="tel">Phone</option><option value="select">Dropdown</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={field.required} onChange={(event) => updateField(field.id, { required: event.target.checked })} className="accent-orange" />Required</label>
              <button type="button" onClick={() => setForm({ ...form, fields: form.fields.filter((current) => current.id !== field.id) })} className="text-muted hover:text-red-300" aria-label={`Remove ${field.label}`}><Trash2 size={17} /></button>
              {field.type === "select" && <input className={`${input} md:col-span-4`} placeholder="Options separated by commas" value={(field.options || []).join(", ")} onChange={(event) => updateField(field.id, { options: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} />}
            </div>)}
          </div>

          <button type="button" onClick={() => setForm({ ...form, fields: [...form.fields, { id: id(), label: "New question", type: "text", required: false }] })} className="button button-secondary inline-flex items-center gap-2"><Plus size={15} />Add question</button>

          <div className="grid gap-3 rounded-lg border border-line-border p-4 md:grid-cols-2">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.is_paid} onChange={(event) => setForm({ ...form, is_paid: event.target.checked })} className="accent-orange" />Paid registration</label>
            {form.is_paid && <>
              <label className="text-xs text-muted">Registration amount (BDT)<input type="number" min="0.01" step="0.01" className={`${input} mt-1`} placeholder="e.g. 500" value={form.fee_amount} onChange={(event) => setForm({ ...form, fee_amount: event.target.value })} /></label>
              <label className="text-xs text-muted">bKash payment numbers<input className={`${input} mt-1`} placeholder="01XXXXXXXXX, 01XXXXXXXXX" value={numbersText} onChange={(event) => setNumbersText(event.target.value)} /></label>
            </>}
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.image_submissions_enabled} onChange={(event) => setForm({ ...form, image_submissions_enabled: event.target.checked })} className="mt-1 accent-orange" /><span>Allow image submissions<span className="mt-1 block text-xs text-muted">Participants can upload images in their form.</span></span></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.video_submissions_enabled} onChange={(event) => setForm({ ...form, video_submissions_enabled: event.target.checked })} className="mt-1 accent-orange" /><span>Allow video submissions<span className="mt-1 block text-xs text-muted">Participants can upload videos in their form.</span></span></label>
          </div>

          <button type="button" disabled={busy} onClick={() => void save()} className="button button-primary disabled:opacity-50">{busy ? "Saving…" : "Save registration form"}</button>
        </>}
      </section>

      {targetId && <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-xl font-semibold">Participation requests</h2><p className="text-sm text-muted">{requests.filter((request) => request.status === "PENDING").length} waiting · {selected.length} selected</p></div>
          <button type="button" disabled={!selected.length} onClick={() => {
            const target = targets.find((item) => item.id === targetId);
            downloadSelectedList(target?.title || "PSR", selected, target?.cover_image_url);
          }} className="button button-secondary inline-flex items-center gap-2 disabled:opacity-40"><Download size={15} />Download selected list</button>
        </div>

        {!requests.length ? <div className="rounded-xl border border-line-border bg-surface p-8 text-center text-sm text-muted">No participation requests yet.</div> : <div className="grid gap-3">
          {requests.map((request) => <article key={request.id} className="space-y-3 rounded-xl border border-line-border bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{request.full_name}</h3><span className="text-xs text-muted">{request.status}</span></div>
                <p className="mt-1 text-sm text-muted">{request.email} · {request.phone} · {request.department}</p>
                {request.transaction_number && <p className="mt-1 text-xs text-orange">bKash transaction: {request.transaction_number}</p>}
                <p className="mt-1 text-xs text-muted">Submitted {new Date(request.submitted_at).toLocaleString()} · {request.photo_urls.length} photos · {request.video_urls.length} videos</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {request.status === "PENDING" && <><button type="button" onClick={() => void act(request, "accept")} className="button button-primary inline-flex items-center gap-1"><Check size={14} />Accept</button><button type="button" onClick={() => void act(request, "decline")} className="button button-secondary inline-flex items-center gap-1"><X size={14} />Decline</button></>}
                <label className="button button-secondary inline-flex cursor-pointer items-center gap-2"><input type="checkbox" checked={request.is_selected} onChange={(event) => void act(request, "select", event.target.checked)} className="accent-orange" /><ImageIcon size={15} />Select</label>
              </div>
            </div>

            {request.photo_urls.length > 0 && <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-orange">Submitted photos</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {request.photo_urls.map((url, index) => <div key={`${url}-${index}`} className="space-y-1">
                  <a href={url} target="_blank" rel="noreferrer"><Image src={url} alt={`${request.full_name} photo ${index + 1}`} width={180} height={180} unoptimized className="aspect-square w-full rounded-md object-cover" /></a>
                  <button type="button" onClick={() => void act(request, "select-photo", !(request.selected_photo_urls || []).includes(url), url)} className={`w-full rounded px-2 py-1 text-xs font-semibold ${(request.selected_photo_urls || []).includes(url) ? "bg-orange text-black" : "bg-surface-2 text-muted"}`}>{(request.selected_photo_urls || []).includes(url) ? "Selected" : "Select photo"}</button>
                  {url.startsWith("https://res.cloudinary.com/") && <a href={`/api/admin/participation/requests/${request.id}/download?type=photo&index=${index}`} className="inline-flex w-full items-center justify-center gap-1 rounded border border-line-border px-2 py-1.5 text-xs font-semibold text-muted hover:border-orange hover:text-orange"><Download size={13} />Download photo</a>}
                </div>)}
              </div>
            </div>}

            {request.video_urls.length > 0 && <div className="space-y-3 rounded-md border border-line-border p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-orange">Submitted videos</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {request.video_urls.map((url, index) => <div key={`${url}-${index}`} className="space-y-2">
                  {url.startsWith("https://res.cloudinary.com/") ? <video src={url} controls preload="metadata" className="aspect-video w-full rounded-md bg-black" /> : <a href={url} target="_blank" rel="noreferrer" className="block break-all text-sm text-orange underline">Open video {index + 1}</a>}
                  {url.startsWith("https://res.cloudinary.com/") && <a href={`/api/admin/participation/requests/${request.id}/download?type=video&index=${index}`} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-orange"><Download size={13} />Download video {index + 1}</a>}
                </div>)}
              </div>
            </div>}
          </article>)}
        </div>}
      </section>}
    </div>
  );
}
