"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Camera, Pencil, Save, X } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { useApi } from "@/lib/hooks/use-api";
import { CoverPhotoEditor } from "@/components/profile/cover-photo-editor";

type Profile = {
  user_id: string;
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
type User = { id: string; full_name: string; avatar_url: string | null; cover_photo_url: string | null };

const textFieldClass = "mt-2 w-full rounded-xl border line-border bg-bg px-3.5 py-3 text-sm text-text outline-none transition placeholder:text-muted/60 focus:border-orange/60 focus:ring-2 focus:ring-orange/10";

export default function AlumniProfilePage() {
  const { data: profile, loading, error } = useApi<Profile | null>("/api/alumni/me");
  const { data: user, loading: userLoading } = useApi<User>("/api/users/me");
  const [profileOverride, setProfileOverride] = useState<Profile | null>(null);
  const [userOverride, setUserOverride] = useState<User | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const avatarInput = useRef<HTMLInputElement>(null);
  const visibleProfile = profileOverride ?? profile;
  const visibleUser = userOverride ?? user;

  if (loading || userLoading) return <div className="mx-auto max-w-4xl space-y-5"><div className="skeleton h-9 w-52" /><div className="skeleton h-64 rounded-3xl" /><div className="skeleton h-56 rounded-3xl" /></div>;
  if (error) return <EmptyState title="Unable to load your profile" description={error} />;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") || "").trim();
    const committeeYear = String(form.get("committeeYear") || "").trim();
    try {
      if (!fullName) throw new Error("Your name is required.");
      const userResponse = await fetch("/api/users/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName }) });
      const userPayload = await userResponse.json().catch(() => ({}));
      if (!userResponse.ok) throw new Error(userPayload.error?.message || userPayload.message || "Could not update your name.");

      const response = await fetch("/api/alumni/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          graduationYear: form.get("graduationYear") || null,
          department: form.get("department"),
          currentRole: form.get("currentRole"),
          location: form.get("location"),
          bio: form.get("bio"),
          interests: String(form.get("interests") || "").split(",").map((item) => item.trim()).filter(Boolean),
          batch: form.get("batch"),
          workplace: form.get("workplace"),
          formerCommitteeRole: form.get("formerCommitteeRole"),
          committeeYear: committeeYear || null,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message || payload.message || "Could not save your alumni history.");
      setProfileOverride(payload.data ?? payload);
      setUserOverride((userPayload.data ?? userPayload) as User);
      setNotice("Your alumni profile is saved and visible in the alumni directory.");
      setEditing(false);
    } catch (saveError) {
      setNotice(saveError instanceof Error ? saveError.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    setNotice("");
    try {
      const uploadData = new FormData();
      uploadData.append("file", file);
      const uploadResponse = await fetch("/api/media/upload", { method: "POST", body: uploadData });
      const uploadPayload = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok || !uploadPayload.data?.url) throw new Error(uploadPayload.error?.message || "Profile photo upload failed.");
      const response = await fetch("/api/users/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ avatarUrl: uploadPayload.data.url }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message || payload.message || "Could not update your profile photo.");
      setNotice("Profile photo updated.");
      setUserOverride((payload.data ?? payload) as User);
    } catch (avatarError) {
      setNotice(avatarError instanceof Error ? avatarError.message : "Profile photo upload failed.");
    } finally {
      setAvatarBusy(false);
      event.target.value = "";
    }
  };

  const detailRows = [
    ["Workplace", visibleProfile?.workplace],
    ["Current position", visibleProfile?.current_role],
    ["Batch", visibleProfile?.batch],
    ["Department", visibleProfile?.department],
    ["Graduation year", visibleProfile?.graduation_year?.toString()],
    ["Former PSR committee role", visibleProfile?.former_committee_role],
    ["PSR committee year", visibleProfile?.committee_year?.toString()],
    ["Location", visibleProfile?.location],
  ];

  return <div className="mx-auto max-w-4xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Your PSR story</p><h1 className="mt-2 text-3xl font-bold tracking-tight">My Profile</h1><p className="mt-2 text-sm text-muted">Keep your career and alumni history current for the PSR community.</p></div>
      {!editing && <div className="flex flex-wrap gap-2">{visibleUser?.id && <Link href={`/portfolios/profile/${visibleUser.id}`} className="button button-quiet inline-flex items-center gap-2">Public profile <ArrowUpRight size={15} /></Link>}<button type="button" onClick={() => setEditing(true)} className="button button-outline inline-flex items-center gap-2"><Pencil size={15} /> Edit profile</button></div>}
    </header>
    {notice && <div role="status" className="rounded-xl border border-orange/20 bg-orange/5 p-4 text-sm text-orange">{notice}</div>}

    <CoverPhotoEditor
      coverPhotoUrl={visibleUser?.cover_photo_url}
      onCoverPhotoChange={(url) => setUserOverride((current) => current ? { ...current, cover_photo_url: url } : user ? { ...user, cover_photo_url: url } : current)}
    />

    <section className="overflow-hidden rounded-3xl border line-border bg-surface">
      <div className="h-28 bg-gradient-to-r from-orange/15 via-surface-2 to-surface-3 sm:h-36" />
      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 sm:-mt-14">
          <div className="flex items-end gap-4">
            {visibleUser?.avatar_url ? <img src={visibleUser.avatar_url} alt="" className="h-24 w-24 rounded-2xl border-4 border-surface bg-surface-2 object-cover sm:h-28 sm:w-28" /> : <span className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-surface bg-orange/15 text-3xl font-bold text-orange sm:h-28 sm:w-28">{visibleUser?.full_name?.slice(0, 1) || "A"}</span>}
            <div className="pb-1"><p className="text-2xl font-bold">{visibleUser?.full_name || "PSR Alumni"}</p><p className="text-xs font-semibold uppercase tracking-[0.14em] text-orange">PSR Alumni</p></div>
          </div>
          <div>
            <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={handleAvatar} />
            <button type="button" onClick={() => avatarInput.current?.click()} disabled={avatarBusy} className="inline-flex min-h-10 items-center gap-2 rounded-xl border line-border px-3 py-2 text-xs font-semibold text-muted transition hover:border-orange/40 hover:text-orange disabled:opacity-60"><Camera size={14} />{avatarBusy ? "Updating…" : "Change portrait"}</button>
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="mt-8 border-t line-border pt-6">
            <div className="mb-5"><h2 className="text-lg font-bold">Edit alumni profile</h2><p className="mt-1 text-sm text-muted">Workplace, batch, and your former PSR committee service are required for your public alumni profile.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-muted sm:col-span-2">Full name *<input name="fullName" defaultValue={visibleUser?.full_name || ""} maxLength={120} required className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Where do you work? *<input name="workplace" defaultValue={visibleProfile?.workplace || ""} maxLength={160} required placeholder="Organization or studio" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Your batch *<input name="batch" defaultValue={visibleProfile?.batch || ""} maxLength={80} required placeholder="e.g. 2018–19" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Current position<input name="currentRole" defaultValue={visibleProfile?.current_role || ""} maxLength={160} placeholder="Your role or profession" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Department<input name="department" defaultValue={visibleProfile?.department || ""} maxLength={160} placeholder="Your department" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Graduation year<input name="graduationYear" type="number" min="1900" max={new Date().getFullYear() + 10} defaultValue={visibleProfile?.graduation_year ?? ""} className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Location<input name="location" defaultValue={visibleProfile?.location || ""} maxLength={160} placeholder="City, country" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Former role in the PSR committee *<input name="formerCommitteeRole" defaultValue={visibleProfile?.former_committee_role || ""} maxLength={120} required placeholder="e.g. President, Treasurer, Member" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted">Year you served on the PSR committee *<input name="committeeYear" type="number" min="1900" max={new Date().getFullYear() + 1} defaultValue={visibleProfile?.committee_year ?? ""} required className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted sm:col-span-2">About you<textarea name="bio" rows={4} maxLength={2000} defaultValue={visibleProfile?.bio || ""} placeholder="Share a little about your work and your connection to PSR" className={textFieldClass} /></label>
              <label className="text-xs font-semibold text-muted sm:col-span-2">Interests, separated by commas<input name="interests" defaultValue={visibleProfile?.interests?.join(", ") || ""} placeholder="Photography, mentoring, travel" className={textFieldClass} /></label>
            </div>
            <div className="mt-5 flex flex-wrap gap-3"><button type="submit" disabled={saving} className="button button-primary inline-flex items-center gap-2"><Save size={15} />{saving ? "Saving…" : "Save profile"}</button><button type="button" onClick={() => setEditing(false)} disabled={saving} className="button button-outline inline-flex items-center gap-2"><X size={15} />Cancel</button></div>
          </form>
        ) : (
          <div className="mt-7 border-t line-border pt-6">
            {visibleProfile?.bio && <p className="mb-6 max-w-3xl whitespace-pre-line text-sm leading-7 text-muted">{visibleProfile.bio}</p>}
            <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange">Career and PSR history</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{detailRows.map(([label, value]) => <div key={label} className="rounded-xl border line-border bg-bg p-4"><dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{label}</dt><dd className="mt-1 break-words text-sm font-semibold">{value || <span className="font-normal text-muted">Add this to your profile</span>}</dd></div>)}</dl>
            {!!visibleProfile?.interests?.length && <div className="mt-5"><h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Interests</h3><div className="mt-2 flex flex-wrap gap-2">{visibleProfile.interests.map((interest) => <span key={interest} className="rounded-full border border-orange/20 bg-orange/5 px-3 py-1.5 text-xs text-orange">{interest}</span>)}</div></div>}
          </div>
        )}
      </div>
    </section>
  </div>;
}
