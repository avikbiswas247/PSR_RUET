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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="min-h-[176px] rounded-2xl border line-border bg-surface p-4 sm:p-5">
            <div className="flex items-center gap-3.5">
              <div className="skeleton h-16 w-16 shrink-0 rounded-full sm:h-[72px] sm:w-[72px]" />
              <div className="flex-1">
                <div className="skeleton mb-3 h-5 w-2/3" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <div className="skeleton h-5 w-20 rounded-full" />
              <div className="skeleton h-5 w-24 rounded-full" />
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {profiles.map((profile) => <CommunityProfileCard key={profile.id} profile={profile} />)}
    </div>
  );
}
