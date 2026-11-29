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
      <h1 className="mb-3 break-words text-[clamp(2.25rem,5vw,3.25rem)] font-bold leading-tight tracking-tight">
        Portfolios
      </h1>
      <p className="mb-9 max-w-[640px] text-base text-muted sm:text-lg">
        Meet the photographers, members, alumni, and committee behind PSR.
      </p>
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
