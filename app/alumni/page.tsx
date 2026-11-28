"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { useApi } from "@/lib/hooks/use-api";
import { useAuth } from "@/components/providers/auth-provider";

type Alumni = { id: string; full_name: string; avatar_url: string | null; department: string | null; graduation_year: number | null; current_role: string | null; location: string | null; bio: string | null; interests: string[]; photo_count: number };
type Profile = { graduation_year: number | null; department: string | null; current_role: string | null; location: string | null; bio: string | null; interests: string[] };
type AlumniPhoto = { id: string; title: string | null; image_url: string; thumbnail_url: string | null; created_at: string };
const EMPTY: Profile = { graduation_year: null, department: "", current_role: "", location: "", bio: "", interests: [] };

async function responseData<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message || payload.message || "Request failed.");
  return payload.data ?? payload;
}

export default function AlumniPage() {
  const { user } = useAuth();
  const isAlumni = !!user?.roles?.includes("ALUMNI");
  const { data: alumniData, loading } = useApi<Alumni[]>("/api/alumni?limit=100");
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const [photos, setPhotos] = useState<AlumniPhoto[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const refreshPhotos = useCallback(async () => {
    const response = await fetch("/api/photos?limit=30", { credentials: "same-origin" });
    const list = await responseData<AlumniPhoto[]>(response);
    setPhotos(list);
  }, []);

  useEffect(() => {
    if (!isAlumni) return;
    let cancelled = false;
    void Promise.all([
      fetch("/api/alumni/me", { credentials: "same-origin" }).then(responseData<Profile>),
      fetch("/api/photos?limit=30", { credentials: "same-origin" }).then(responseData<AlumniPhoto[]>),
    ]).then(([nextProfile, nextPhotos]) => {
      if (!cancelled) { setProfile({ ...EMPTY, ...nextProfile }); setPhotos(nextPhotos); }
    }).catch((error: unknown) => { if (!cancelled) setNotice(error instanceof Error ? error.message : "Could not load your alumni workspace."); });
    return () => { cancelled = true; };
  }, [isAlumni]);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      const next = await responseData<Profile>(await fetch("/api/alumni/me", {
        method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ graduationYear: form.get("graduationYear") || null, department: form.get("department"), currentRole: form.get("currentRole"), location: form.get("location"), bio: form.get("bio"), interests: String(form.get("interests") || "").split(",").map((item) => item.trim()).filter(Boolean) }),
      }));
      setProfile({ ...EMPTY, ...next }); setNotice("Your alumni profile is saved.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save your profile."); }
    finally { setBusy(false); }
  };

  const uploadPhoto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setNotice("");
    const form = new FormData(event.currentTarget);
    const file = form.get("photo");
    if (!(file instanceof File) || file.size === 0) { setBusy(false); setNotice("Choose a photo to upload."); return; }
    try {
      const uploadForm = new FormData(); uploadForm.append("file", file);
      const asset = await responseData<{ url: string }>(await fetch("/api/media/upload", { method: "POST", credentials: "same-origin", body: uploadForm }));
      await responseData(await fetch("/api/photos", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: String(form.get("title") || "Alumni photo"), description: String(form.get("description") || ""), imageUrl: asset.url }) }));
      event.currentTarget.reset(); await refreshPhotos(); setNotice("Your photo is now published in the PSR gallery.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Photo upload failed."); }
    finally { setBusy(false); }
  };

  return <PageContainer className="section-pad">
    <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Alumni", href: "/alumni" }]} />
    <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange">PSR community</p>
    <h1 className="mb-4 text-[clamp(2.5rem,8vw,4rem)] font-bold leading-tight tracking-tight">Alumni</h1>
    <p className="mb-10 max-w-2xl text-base leading-7 text-muted">Reconnect with the PSR community, share what you are making, and keep the relationships formed through photography alive.</p>

    {isAlumni && <section className="mb-12 grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
      <div className="rounded-2xl border border-orange/20 bg-gradient-to-br from-orange/10 via-surface to-surface p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">Your PSR alumni space</p><h2 className="mt-2 text-2xl font-bold">Stay connected, {user?.full_name?.split(" ")[0] || "alumnus"}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Complete your alumni card so former classmates can find you, then publish a photo for the community gallery.</p>
        {notice && <p role="status" className="mt-4 rounded-lg border border-orange/20 bg-orange/10 p-3 text-sm text-orange">{notice}</p>}
        <form onSubmit={saveProfile} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-muted">Graduation year<input name="graduationYear" type="number" min="1900" max={new Date().getFullYear() + 10} value={profile.graduation_year ?? ""} onChange={(e) => setProfile((p) => ({ ...p, graduation_year: e.target.value ? Number(e.target.value) : null }))} className="mt-2 w-full rounded-lg border line-border bg-surface px-3 py-2.5 text-sm text-text" /></label>
          <label className="text-xs font-semibold text-muted">Department<input name="department" value={profile.department || ""} onChange={(e) => setProfile((p) => ({ ...p, department: e.target.value }))} placeholder="Your department" className="mt-2 w-full rounded-lg border line-border bg-surface px-3 py-2.5 text-sm text-text" /></label>
          <label className="text-xs font-semibold text-muted">Current role<input name="currentRole" value={profile.current_role || ""} onChange={(e) => setProfile((p) => ({ ...p, current_role: e.target.value }))} placeholder="What are you doing now?" className="mt-2 w-full rounded-lg border line-border bg-surface px-3 py-2.5 text-sm text-text" /></label>
          <label className="text-xs font-semibold text-muted">Location<input name="location" value={profile.location || ""} onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))} placeholder="City, country" className="mt-2 w-full rounded-lg border line-border bg-surface px-3 py-2.5 text-sm text-text" /></label>
          <label className="text-xs font-semibold text-muted sm:col-span-2">A little about you<textarea name="bio" rows={3} value={profile.bio || ""} onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))} placeholder="Share a few words with the PSR community" className="mt-2 w-full rounded-lg border line-border bg-surface px-3 py-2.5 text-sm text-text" /></label>
          <label className="text-xs font-semibold text-muted sm:col-span-2">Interests, separated by commas<input name="interests" value={profile.interests.join(", ")} onChange={(e) => setProfile((p) => ({ ...p, interests: e.target.value.split(",").map((item) => item.trim()) }))} placeholder="Street photography, mentoring, travel" className="mt-2 w-full rounded-lg border line-border bg-surface px-3 py-2.5 text-sm text-text" /></label>
          <button type="submit" disabled={busy} className="button button-primary sm:col-span-2">{busy ? "Saving…" : "Save alumni profile"}</button>
        </form>
      </div>
      <div className="rounded-2xl border line-border bg-surface p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">Share your photography</p><h2 className="mt-2 text-2xl font-bold">Publish a photo</h2>
        <form onSubmit={uploadPhoto} className="mt-6 space-y-4">
          <label className="block text-xs font-semibold text-muted">Photo title<input name="title" maxLength={180} required placeholder="A moment worth sharing" className="mt-2 w-full rounded-lg border line-border bg-surface-2 px-3 py-2.5 text-sm text-text" /></label>
          <label className="block text-xs font-semibold text-muted">Photo file<input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" required className="mt-2 block w-full cursor-pointer rounded-lg border line-border bg-surface-2 p-3 text-sm text-text file:mr-3 file:rounded file:border-0 file:bg-orange file:px-3 file:py-2 file:font-bold file:text-black" /></label>
          <label className="block text-xs font-semibold text-muted">Caption (optional)<textarea name="description" rows={3} placeholder="Add a short caption" className="mt-2 w-full rounded-lg border line-border bg-surface-2 px-3 py-2.5 text-sm text-text" /></label>
          <button type="submit" disabled={busy} className="button button-outline w-full">{busy ? "Publishing…" : "Upload and publish photo"}</button>
        </form>
        {photos.length > 0 && <div className="mt-7"><h3 className="mb-3 text-sm font-bold">Your published photos</h3><div className="grid grid-cols-3 gap-2">{photos.slice(0, 6).map((photo) => <img key={photo.id} src={photo.thumbnail_url || photo.image_url} alt={photo.title || "Your published photo"} className="aspect-square w-full rounded-lg object-cover" />)}</div></div>}
      </div>
    </section>}
    {!isAlumni && user && <div className="mb-8 rounded-xl border line-border bg-surface p-5 text-sm text-muted">Want to add your own alumni profile and publish photos? <Link href="/register" className="font-semibold text-orange hover:underline">Create an alumni account</Link>.</div>}

    <section><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange">People of PSR</p><h2 className="mt-2 text-2xl font-bold">Find your alumni community</h2></div><span className="text-sm text-muted">{(alumniData ?? []).length} profiles</span></div>
      {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="skeleton h-44 rounded-xl" />)}</div> : (alumniData ?? []).length === 0 ? <div className="rounded-xl border line-border bg-surface p-8 text-center text-sm text-muted">Verified alumni profiles will be listed here.</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{alumniData!.map((alumni) => <Link key={alumni.id} href={`/portfolios/profile/${alumni.id}`} className="rounded-xl border line-border bg-surface p-5 transition hover:border-orange/40">
        <div className="flex items-center gap-3">{alumni.avatar_url ? <img src={alumni.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange/15 font-bold text-orange">{alumni.full_name.slice(0,1)}</span>}<div><h3 className="font-bold">{alumni.full_name}</h3><p className="text-xs text-orange">Alumni{alumni.graduation_year ? ` · Class of ${alumni.graduation_year}` : ""}</p></div></div>
        <p className="mt-4 text-sm text-muted">{[alumni.current_role, alumni.department, alumni.location].filter(Boolean).join(" · ") || alumni.bio || "PSR alumni"}</p><p className="mt-4 text-xs text-muted">{alumni.photo_count} public photos{alumni.interests?.length ? ` · ${alumni.interests.slice(0,3).join(" · ")}` : ""}</p>
      </Link>)}</div>}
    </section>
  </PageContainer>;
}
