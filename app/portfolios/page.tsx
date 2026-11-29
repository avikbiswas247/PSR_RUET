"use client";

import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { CommunityProfileGrid } from "@/components/portfolios/community-profile-grid";
import { CommunityProfile } from "@/lib/types/public";
import { useApi } from "@/lib/hooks/use-api";

export default function PortfoliosPage() {
  const {
    data: profiles,
    loading: profilesLoading,
    error: profilesError,
  } = useApi<CommunityProfile[]>("/api/portfolios/profiles?limit=100");

  return (
    <PageContainer className="section-pad">
      <SkipToContent />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Portfolios", href: "/portfolios" },
        ]}
      />
      <header className="mb-8 mt-6 sm:mb-10">
        <h1 className="text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-tight tracking-tight text-text">
          Find your people.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
          Explore PSR photographers, alumni, and members. Discover their work and follow the perspectives you love.
        </p>
      </header>
      <section>
        {profilesError && (
          <div role="alert" className="mb-6 rounded-xl border border-orange/25 bg-orange/5 p-4 text-sm text-orange-deep">
            {profilesError}
          </div>
        )}
        <CommunityProfileGrid profiles={profilesLoading ? [] : (profiles ?? [])} loading={profilesLoading} />
      </section>

    </PageContainer>
  );
}
