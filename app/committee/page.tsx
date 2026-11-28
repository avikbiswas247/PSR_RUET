import CommitteeDirectory from "./directory.client";

type PageProps = { searchParams: Promise<{ pending?: string }> };

export default async function CommitteePage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <CommitteeDirectory pending={params.pending === "1"} />;
}
