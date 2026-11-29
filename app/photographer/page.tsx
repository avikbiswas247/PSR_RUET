"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { useApi } from "@/lib/hooks/use-api";
import { PhotographerProfileMe, PublicBooking, PublicPhoto, PublicPortfolio } from "@/lib/types/public";
import { dhakaDateString, formatDhakaDate, formatDhakaTime } from "@/lib/utils/dhaka-time";
import { useWorkspaceBasePath } from "@/lib/hooks/use-workspace-base";

interface AvailabilitySlot {
  id: string;
  available_date: string | Date;
  start_time: string | Date;
  end_time: string | Date;
  is_available: boolean;
}

function localDateString(date: Date) {
  return dhakaDateString(date);
}
export default function PhotographerDashboardPage() {
  const workspaceBase = useWorkspaceBasePath();
  const { data: profile, loading: profileLoading, error: profileError } =
    useApi<PhotographerProfileMe | null>("/api/photographers/me");
  const { data: portfolios, loading: portfoliosLoading } = useApi<
    PublicPortfolio[] | null
  >("/api/portfolios");
  const { data: photos, loading: photosLoading } = useApi<PublicPhoto[] | null>(
    "/api/photos"
  );
  const { data: bookings, loading: bookingsLoading } = useApi<
    PublicBooking[] | null
  >("/api/bookings?scope=photographer");
  const availabilityUrl = profile?.user_id
    ? `/api/availability?photographerId=${profile.user_id}&from=${localDateString(new Date())}&to=9999-12-31&limit=1000`
    : "/api/availability?photographerId=00000000-0000-0000-0000-000000000000&from=2026-01-01&to=2026-01-02";
  const { data: availability } = useApi<AvailabilitySlot[] | null>(availabilityUrl);

  const loading =
    profileLoading || portfoliosLoading || photosLoading || bookingsLoading;
  const pList = portfoliosLoading ? [] : (portfolios ?? []);
  const photoList = photosLoading ? [] : (photos ?? []);
  const bookingList = bookingsLoading ? [] : (bookings ?? []);
  const pendingCount = bookingList.filter(
    (b) => b.status === "PENDING"
  ).length;
  const isCommitteeWorkspace = workspaceBase === "/committee";

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-[32px] tracking-tight font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-sm border line-border bg-surface">
              <div className="skeleton h2 mb-4" />
              <div className="skeleton line w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (profileError) {
    return (
      <EmptyState
        title="Unable to load dashboard"
        description={profileError}
      />
    );
  }

  const photographer = profile;
  const hasProfile = !!photographer;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[32px] tracking-tight font-bold">Dashboard</h1>
        <p className="text-muted">
          Manage your portfolio, availability, and booking requests.
        </p>
      </div>

      {!hasProfile && (
        <div className="p-6 rounded-sm border line-border bg-surface mb-6">
          <h2 className="text-lg font-bold mb-2">Complete your {isCommitteeWorkspace ? "workspace" : "photographer"} profile</h2>
          <p className="text-muted text-sm mb-4">
            Add your title, bio, and contact details so people can learn about your work.
          </p>
          <Link href={`${workspaceBase}/profile`} className="button button-primary">
            Set up my profile
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 rounded-sm border line-border bg-surface">
          <p className="text-xs font-bold tracking-wider text-muted uppercase mb-2">Portfolios</p>
          <p className="text-[32px] font-bold">{pList.length}</p>
        </div>
        <div className="p-6 rounded-sm border line-border bg-surface">
          <p className="text-xs font-bold tracking-wider text-muted uppercase mb-2">Photos</p>
          <p className="text-[32px] font-bold">{photoList.length}</p>
        </div>
        <div className="p-6 rounded-sm border line-border bg-surface">
          <p className="text-xs font-bold tracking-wider text-muted uppercase mb-2">Incoming bookings</p>
          <p className="text-[32px] font-bold">{bookingList.length}</p>
        </div>
        <div className="p-6 rounded-sm border line-border bg-surface">
          <p className="text-xs font-bold tracking-wider text-muted uppercase mb-2">Pending responses</p>
          <p className="text-[32px] font-bold text-orange">{pendingCount}</p>
        </div>
      </div>

      <section className="rounded-sm border line-border bg-surface p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Upcoming availability</h2>
            <p className="mt-1 text-xs text-muted">Available times clients can request in the future.</p>
          </div>
          <Link href={`${workspaceBase}/availability`} className="text-xs font-bold text-orange hover:underline">Manage slots</Link>
        </div>
        {(availability ?? []).filter((slot) => slot.is_available).length === 0 ? (
          <p className="text-sm text-muted">No upcoming slots are open for booking.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(availability ?? []).filter((slot) => slot.is_available).slice(0, 6).map((slot) => (
              <div key={slot.id} className="rounded-sm border line-border bg-bg p-3">
                <p className="text-sm font-semibold">{formatDhakaDate(slot.available_date, { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</p>
                <p className="mt-1 text-xs text-muted">{formatDhakaTime(slot.start_time)} – {formatDhakaTime(slot.end_time)} · Dhaka time</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[20px] font-bold">Recent booking requests</h2>
            <Link
              href={`${workspaceBase}/bookings`}
              className="text-xs font-bold text-orange hover:underline"
            >
              View all &rarr;
            </Link>
          </div>
          {bookingList.length === 0 ? (
            <EmptyState
              title="No booking requests yet"
              description="Clients will send booking requests here once you're available."
            />
          ) : (
            <div className="space-y-4">
              {bookingList.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-sm border line-border bg-surface flex items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-sm bg-surface-2 flex items-center justify-center">
                    <span className="text-muted">{b.booking_number}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-bold">{b.title || "Untitled booking"}</h3>
                    {b.client_profile?.full_name && <p className="text-xs text-muted">From {b.client_profile.full_name}</p>}
                    <p className="text-xs text-muted">{String(b.booking_date)} &bull; {String(b.start_time)} &ndash; {String(b.end_time)}</p>
                    <span
                      className={`text-[10px] uppercase tracking-wider font-bold border rounded px-2 py-0.5 ${
                        b.status === "PENDING"
                          ? "text-orange bg-orange/10 border border-orange/20"
                          : "text-muted bg-transparent border border-line-border"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="lg:col-span-1">
          <div className="space-y-4">
            <Link href={`${workspaceBase}/profile`} className="button button-primary w-full">
              Edit my profile
            </Link>
            <Link href={`${workspaceBase}/portfolio`} className="button button-outline w-full">
              Manage portfolio
            </Link>
            <Link href={`${workspaceBase}/availability`} className="button button-outline w-full">
              Set availability
            </Link>
            {pendingCount > 0 && (
              <Link href={`${workspaceBase}/bookings`} className="button button-quiet w-full">
                Respond to {pendingCount} requests
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
