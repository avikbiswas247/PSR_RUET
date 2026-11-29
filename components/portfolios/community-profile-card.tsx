"use client";

import Link from "next/link";
import { useState } from "react";
import { Image as ImageIcon, MapPin, MoveUpRight } from "lucide-react";
import type { CommunityProfile } from "@/lib/types/public";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MEMBER: "Member",
  PHOTOGRAPHER: "Photographer",
  ALUMNI: "Alumni",
  COMMITTEE_MEMBER: "Committee",
};

export function CommunityProfileCard({ profile }: { profile: CommunityProfile }) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const name = profile.full_name?.trim() || "PSR community member";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Link
      href={`/portfolios/profile/${profile.id}`}
      aria-label={`View ${name}'s profile`}
      className="group block min-w-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      <article className="flex h-full min-h-[176px] flex-col rounded-2xl border line-border bg-surface p-4 shadow-sm transition duration-300 group-hover:-translate-y-0.5 group-hover:border-orange/35 group-hover:shadow-lg sm:p-5">
          <div className="flex min-w-0 items-center gap-3.5">
            {profile.avatar_url && !avatarFailed ? (
              <img
                src={profile.avatar_url}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() => setAvatarFailed(true)}
                className="h-[64px] w-[64px] shrink-0 rounded-full bg-surface-2 object-cover sm:h-[72px] sm:w-[72px]"
              />
            ) : (
              <span aria-hidden="true" className="flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full bg-orange/10 text-xl font-semibold text-orange sm:h-[72px] sm:w-[72px]">
                {initials || "P"}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-base font-semibold leading-snug text-text [overflow-wrap:anywhere] sm:text-lg">{name}</h2>
              {profile.title && <p className="mt-1 break-words text-sm text-orange [overflow-wrap:anywhere]">{profile.title}</p>}
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border line-border text-muted transition group-hover:border-orange group-hover:text-orange" aria-hidden="true">
              <MoveUpRight size={15} />
            </span>
          </div>

          {profile.roles.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">
            {profile.roles.map((role) => (
              <span key={role} className="rounded-full bg-orange/[0.08] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-orange">
                {ROLE_LABELS[role] ?? role}
              </span>
            ))}
          </div>}

          {profile.bio && <p className="mt-3 line-clamp-2 break-words text-sm leading-5 text-muted">{profile.bio}</p>}

          {(profile.location || profile.photo_count > 0 || profile.portfolio_count > 0) && (
            <div className="mt-auto flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-t line-border pt-3 text-xs text-muted">
              {profile.location && <span className="flex min-w-0 items-center gap-1.5">
              <MapPin size={13} className="shrink-0 text-orange" />
              <span className="break-words [overflow-wrap:anywhere]">{profile.location}</span>
              </span>}
              {profile.photo_count > 0 && <span className="inline-flex items-center gap-1.5"><ImageIcon size={13} className="text-orange" />{profile.photo_count} photos</span>}
              {profile.portfolio_count > 0 && <span>{profile.portfolio_count} portfolios</span>}
            </div>
          )}
      </article>
    </Link>
  );
}
