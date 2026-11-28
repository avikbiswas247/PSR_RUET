import { CommitteeTicketBoard } from "@/components/committee/ticket-board";

export default function CommitteeTicketsPage() {
  return <div className="space-y-5"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Committee workspace</p><h1 className="text-[32px] font-bold tracking-tight">Tickets</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-muted">Your assigned work, shared progress, and ticket updates. Only you and PSR administrators can see your tickets.</p></div><CommitteeTicketBoard mode="member" /></div>;
}
