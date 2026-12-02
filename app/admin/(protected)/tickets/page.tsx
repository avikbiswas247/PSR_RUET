import { redirect } from "next/navigation";
import { requireAdminUser } from "@/lib/auth/admin-session";
import { CommitteeTicketBoard } from "@/components/committee/ticket-board";

export default async function AdminCommitteeTicketsPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/admin/login");
  return <div className="space-y-5"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Operations</p><h1 className="text-[32px] font-bold tracking-tight">Committee tickets</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-muted">Create work, assign it to approved committee members, and review completed work by month.</p></div><CommitteeTicketBoard mode="admin" monthlyViewDefault /></div>;
}
