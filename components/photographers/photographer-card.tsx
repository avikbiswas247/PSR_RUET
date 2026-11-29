"use client";

import Link from "next/link";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";

interface PhotographerCardProps {
  id: string;
  full_name: string | null;
  title: string | null;
  location: string | null;
  is_available: boolean;
  roles: string[];
  avatar_url?: string | null;
  device?: string | null;
  photography_genre?: string | null;
  bio?: string | null;
  showBookButton?: boolean;
}

export function PhotographerCard({
  id,
  full_name,
  title,
  location,
  is_available,
  avatar_url,
  device,
  photography_genre,
  bio,
  showBookButton = true,
}: PhotographerCardProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const { user } = useAuth();
  const displayName = full_name || "Photographer";
  const isClient = !!user?.roles?.includes("CLIENT");

  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border line-border bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange/35 hover:shadow-xl">
      <Link href={`/photographers/${id}`} aria-label={`View ${displayName}'s profile`} className="relative block aspect-[1.08] overflow-hidden bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange">
        {avatar_url && !avatarFailed ? (
          <img
            src={avatar_url}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setAvatarFailed(true)}
            className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-orange/20 via-surface-2 to-surface-3">
            <span className="flex h-20 w-20 items-center justify-center rounded-full border border-orange/25 bg-bg/70 text-2xl font-semibold text-orange">
              {displayName.trim().slice(0, 1).toUpperCase()}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <span className={`absolute left-3 top-3 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] backdrop-blur-sm ${is_available ? "border-orange/35 bg-black/45 text-orange" : "border-white/25 bg-black/40 text-white/75"}`}>
          {is_available ? "Available" : "Unavailable"}
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4">
          {photography_genre && <span className="mb-2 block line-clamp-1 text-[9px] font-bold uppercase tracking-[0.14em] text-orange">{photography_genre}</span>}
          <h2 className="line-clamp-1 break-words text-lg font-semibold text-white [overflow-wrap:anywhere] sm:text-xl">{displayName}</h2>
          {title && <p className="mt-1 line-clamp-1 text-xs text-white/75">{title}</p>}
        </div>
      </Link>

      <div className="p-3.5 sm:p-4">
        {bio ? <p className="line-clamp-2 min-h-10 break-words text-xs leading-5 text-muted sm:text-sm">{bio}</p> : <p className="min-h-10 text-xs leading-5 text-muted">Photographer and member of the PSR community.</p>}
        {(location || device) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t line-border pt-3 text-[10px] text-muted sm:text-xs">
            {location && <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin size={12} className="shrink-0 text-orange" /><span className="line-clamp-1">{location}</span></span>}
            {device && <span className="line-clamp-1">{device}</span>}
          </div>
        )}
        {showBookButton && is_available && (isClient || !user) && (
          <Link
            href={isClient ? `/book/${id}` : "/sign-in"}
            className="mt-4 flex min-h-10 w-full items-center justify-center rounded-full bg-orange px-4 py-2 text-xs font-bold text-[#14110f] transition hover:bg-orange-deep"
          >
            {isClient ? "Book a session" : "Sign in to book"}
          </Link>
        )}
      </div>
    </article>
  );
}
