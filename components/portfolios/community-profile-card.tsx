"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Image as ImageIcon, MapPin } from "lucide-react";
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
      className="group block min-w-0 overflow-hidden rounded-2xl border line-border bg-surface transition duration-300 hover:-translate-y-1 hover:border-orange/35 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      <article className="flex h-full flex-col">
        <div className="relative aspect-[1.06] overflow-hidden bg-surface-2">
          {profile.avatar_url && !avatarFailed ? (
            <img
              src={profile.avatar_url}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setAvatarFailed(true)}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-orange/20 via-surface-2 to-surface-3">
              <span className="flex h-20 w-20 items-center justify-center rounded-full border border-orange/25 bg-bg/70 text-2xl font-semibold text-orange sm:h-24 sm:w-24 sm:text-3xl">
                {initials || "P"}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/5" />
          <span aria-hidden="true" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-sm transition group-hover:border-orange group-hover:text-orange">
            <ArrowUpRight size={16} />
          </span>
          <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
            {profile.roles[0] && (
              <span className="mb-2 inline-flex rounded-full border border-white/25 bg-black/25 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-white/90 backdrop-blur-sm">
                {ROLE_LABELS[profile.roles[0]] ?? profile.roles[0]}
              </span>
            )}
            <h2 className="line-clamp-1 break-words text-base font-semibold leading-tight text-white [overflow-wrap:anywhere] sm:text-lg">{name}</h2>
            {profile.title && <p className="mt-1 line-clamp-1 text-xs text-white/75">{profile.title}</p>}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          {profile.bio ? (
            <p className="line-clamp-2 min-h-10 break-words text-xs leading-5 text-muted sm:text-sm">{profile.bio}</p>
          ) : (
            <p className="min-h-10 text-xs leading-5 text-muted">A member of the PSR photography community.</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t line-border pt-3 text-[10px] text-muted sm:text-xs">
            {profile.location && <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin size={12} className="shrink-0 text-orange" /><span className="line-clamp-1">{profile.location}</span></span>}
            {profile.photo_count > 0 && <span className="inline-flex items-center gap-1.5"><ImageIcon size={12} className="text-orange" />{profile.photo_count} {profile.photo_count === 1 ? "photo" : "photos"}</span>}
            {profile.portfolio_count > 0 && <span>{profile.portfolio_count} {profile.portfolio_count === 1 ? "portfolio" : "portfolios"}</span>}
          </div>
        </div>
      </article>
    </Link>
  );
}
