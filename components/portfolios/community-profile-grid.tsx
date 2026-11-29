"use client";

import { EmptyState } from "@/components/ui/empty-state";
import type { CommunityProfile } from "@/lib/types/public";
import { CommunityProfileCard } from "./community-profile-card";

export function CommunityProfileGrid({
  profiles,
  loading = false,
}: {
  profiles: CommunityProfile[];
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="overflow-hidden rounded-2xl border line-border bg-surface">
            <div className="skeleton aspect-[1.06] w-full" />
            <div className="space-y-3 p-3.5 sm:p-4">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <EmptyState
        title="No community profiles yet"
        description="Active PSR member, photographer, and admin profiles will appear here. Client-only accounts stay private."
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
      {profiles.map((profile) => <CommunityProfileCard key={profile.id} profile={profile} />)}
    </div>
  );
}
