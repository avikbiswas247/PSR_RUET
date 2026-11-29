"use client";

import * as React from "react";
import Image from "next/image";
import { MediaDropzone } from "@/components/participation/media-dropzone";

type Field = {
  id: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "email" | "tel";
  required: boolean;
  options?: string[];
};

type Form = {
  title: string;
  fields: Field[];
  is_paid: boolean;
  fee_amount: number | string;
  bkash_numbers: string[];
  enabled: boolean;
  image_submissions_enabled: boolean;
  video_submissions_enabled: boolean;
};

const input = "w-full rounded-md border border-line-border bg-[#171717] px-3 py-3 text-sm text-text placeholder:text-muted focus:border-orange focus:outline-none";

function getResponseMessage(payload: unknown, status: number, statusText: string) {
  const data = payload && typeof payload === "object" ? payload as {
    message?: unknown;
    error?: { message?: unknown };
    data?: { message?: unknown; error?: { message?: unknown } };
  } : null;
  const candidates = [data?.error?.message, data?.data?.error?.message, data?.data?.message, data?.message];
  const message = candidates.find((value): value is string => typeof value === "string" && value.trim().length > 0);
  return message || `Request failed (${status}${statusText ? ` ${statusText}` : ""}).`;
}

export default function ParticipationForm({ type, targetId }: { type: string; targetId: string }) {
  const [form, setForm] = React.useState<Form | null>(null);
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [photos, setPhotos] = React.useState<string[]>([]);
  const [videos, setVideos] = React.useState<string[]>([]);
  const [activeUploads, setActiveUploads] = React.useState(0);
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/participation/${type}/${targetId}`)
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error?.message || payload.message || "Registration is closed.");
        if (active) setForm(payload.data);
      })
      .catch((error: unknown) => {
        if (active) setMessage(error instanceof Error ? error.message : "Registration is closed.");
      });
    return () => { active = false; };
  }, [type, targetId]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setMessage("");
    const data = new FormData(formElement);
    try {
      const response = await fetch(`/api/participation/${type}/${targetId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: data.get("fullName"),
          email: data.get("email"),
          phone: data.get("phone"),
          department: data.get("department"),
          transactionNumber: data.get("transactionNumber"),
          answers: values,
          photoUrls: photos,
          videoUrls: videos,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(getResponseMessage(payload, response.status, response.statusText));
      setMessage("Your participation request was submitted. The team will email you after review.");
      formElement.reset();
      setValues({});
      setPhotos([]);
      setVideos([]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The request failed. Please try again.";
      setMessage(detail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#090909] px-4 py-10 text-text sm:py-16">
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-line-border bg-surface">
        <div className="border-b-4 border-orange p-6 sm:p-9">
          <Image src="/psr-logo-dark.png" alt="PSR Photographic Society" width={250} height={75} className="mb-8 h-auto w-48" />
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-orange">Photographic Society RUET</p>
          <h1 className="text-3xl font-bold">{form?.title || "Participation registration"}</h1>
          <p className="mt-2 text-sm text-muted">Complete the form to request your place.</p>
        </div>

        {message && <p role="status" className="mx-6 mt-6 rounded-md border border-orange/30 bg-orange/10 p-3 text-sm text-text sm:mx-9">{message}</p>}

        {form && <form onSubmit={submit} className="space-y-5 p-6 sm:p-9">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-muted">Full name<input required name="fullName" autoComplete="name" className={`${input} mt-1`} /></label>
            <label className="text-xs text-muted">Email<input required name="email" type="email" autoComplete="email" className={`${input} mt-1`} /></label>
            <label className="text-xs text-muted">Phone number<input required name="phone" type="tel" autoComplete="tel" className={`${input} mt-1`} /></label>
            <label className="text-xs text-muted">Department<input required name="department" className={`${input} mt-1`} /></label>
          </div>

          {form.fields.map((field) => <label key={field.id} className="block text-xs text-muted">
            {field.label}{field.required && " *"}
            {field.type === "textarea" ? <textarea required={field.required} rows={4} className={`${input} mt-1`} value={values[field.id] || ""} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} />
              : field.type === "select" ? <select required={field.required} className={`${input} mt-1`} value={values[field.id] || ""} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}><option value="">Choose an option</option>{field.options?.map((option) => <option key={option}>{option}</option>)}</select>
                : <input required={field.required} type={field.type} className={`${input} mt-1`} value={values[field.id] || ""} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} />}
          </label>)}

          {form.image_submissions_enabled && <MediaDropzone type="image" targetType={type as "event" | "exhibition"} targetId={targetId} urls={photos} onUrlsChange={setPhotos} onUploadCountChange={(difference) => setActiveUploads((count) => Math.max(0, count + difference))} />}
          {form.video_submissions_enabled && <MediaDropzone type="video" targetType={type as "event" | "exhibition"} targetId={targetId} urls={videos} onUrlsChange={setVideos} onUploadCountChange={(difference) => setActiveUploads((count) => Math.max(0, count + difference))} />}

          {form.is_paid && <div className="space-y-3 rounded-lg border border-orange/30 bg-orange/5 p-4">
            <h2 className="font-semibold">Registration payment</h2>
            <p className="text-sm text-muted">Registration fee: <strong className="text-orange">৳{Number(form.fee_amount || 0).toLocaleString("en-BD", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</strong></p>
            <p className="text-sm text-muted">Send payment using bKash to: <strong className="text-text">{form.bkash_numbers.join(" · ") || "Contact the organizers"}</strong></p>
            <label className="block text-xs text-muted">bKash transaction number<input required name="transactionNumber" className={`${input} mt-1`} placeholder="Enter transaction ID" /></label>
          </div>}

          <button disabled={busy || activeUploads > 0} className="button button-primary w-full disabled:opacity-50">
            {activeUploads > 0 ? "Wait for uploads to finish…" : busy ? "Submitting…" : "Submit participation request"}
          </button>
          <p className="text-center text-xs text-muted">Submitting this form sends a request for review, not a confirmed place.</p>
        </form>}
      </div>
    </main>
  );
}
