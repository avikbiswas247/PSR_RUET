"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Check, ChevronDown, MessageSquareText, Plus, RefreshCw } from "lucide-react";

type Status = "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
type Ticket = {
  id: string; ticket_number: string | number; title: string; description: string; status: Status;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"; progress_percent: number;
  assigned_to: string | null; assignee_name: string | null; creator_name: string | null;
  event_id: string | null; event_title: string | null; event_start_at: string | null;
  due_date: string | null; completed_at: string | null; created_at: string; updated_at: string;
};
type Member = { user_id: string; full_name: string; email: string; committee_role: string };
type Activity = { id: string; actor_name: string | null; event_type: string; message: string | null; created_at: string };
type TicketDetail = Ticket & { activity: Activity[] };
type ApiResult = { tickets: Ticket[]; members?: Member[]; summary: { total: number; todo: number; inProgress: number; blocked: number; done: number } };

const columns: { status: Status; title: string; tint: string }[] = [
  { status: "TODO", title: "To do", tint: "text-muted" },
  { status: "IN_PROGRESS", title: "In progress", tint: "text-orange" },
  { status: "BLOCKED", title: "Blocked", tint: "text-red-400" },
  { status: "DONE", title: "Done", tint: "text-green" },
];

const priorityStyle: Record<Ticket["priority"], string> = {
  LOW: "border-line-border text-muted",
  MEDIUM: "border-sky-500/20 bg-sky-500/5 text-sky-300",
  HIGH: "border-orange/25 bg-orange/10 text-orange",
  URGENT: "border-red-500/25 bg-red-500/10 text-red-400",
};

async function readPayload<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message || payload.message || "Unable to complete the ticket request.");
  return payload.data as T;
}

function ticketKey(ticket: Ticket) { return `PSR-${String(ticket.ticket_number).padStart(4, "0")}`; }
function dateLabel(value: string | null) {
  if (!value) return "No due date";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? "No due date" : parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function monthDate(ticket: Ticket) {
  return ticket.status === "DONE" ? ticket.completed_at || ticket.updated_at : ticket.due_date || ticket.event_start_at || ticket.created_at;
}

function monthKey(ticket: Ticket) {
  const value = monthDate(ticket);
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  if (Number.isNaN(parsed.getTime())) return "undated";
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}`;
}

function monthTitle(key: string) {
  if (key === "undated") return "Date not set";
  return new Date(`${key}-01T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function CommitteeTicketBoard({ mode, eventId, eventTitle, monthlyViewDefault = false }: { mode: "admin" | "member"; eventId?: string; eventTitle?: string; monthlyViewDefault?: boolean }) {
  const isAdmin = mode === "admin";
  const ticketsUrl = eventId ? `/api/committee/tickets?eventId=${encodeURIComponent(eventId)}` : "/api/committee/tickets";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeTicket, setActiveTicket] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, TicketDetail>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [view, setView] = useState<"month" | "board">(monthlyViewDefault ? "month" : "board");

  const loadTickets = useCallback(async () => {
    setError("");
    try {
      const result = await readPayload<ApiResult>(await fetch(ticketsUrl, { credentials: "same-origin", cache: "no-store" }));
      setTickets(result.tickets ?? []);
      setMembers(result.members ?? []);
      setProgress(Object.fromEntries((result.tickets ?? []).map((ticket) => [ticket.id, ticket.progress_percent])));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load tickets."); }
    finally { setLoading(false); }
  }, [ticketsUrl]);

  useEffect(() => { setLoading(true); void loadTickets(); }, [loadTickets]);

  const request = async (ticketId: string, body: Record<string, unknown>) => {
    setBusy(true); setError(""); setNotice("");
    try {
      await readPayload<Ticket>(await fetch(`/api/committee/tickets/${ticketId}`, {
        method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      }));
      await loadTickets();
      if (activeTicket === ticketId) {
        const detail = await readPayload<TicketDetail>(await fetch(`/api/committee/tickets/${ticketId}`, { credentials: "same-origin", cache: "no-store" }));
        setDetails((old) => ({ ...old, [ticketId]: detail }));
      }
      setNotice("Ticket updated.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update ticket."); }
    finally { setBusy(false); }
  };

  const createTicket = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await readPayload<Ticket>(await fetch("/api/committee/tickets", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.get("title"), description: form.get("description"), priority: form.get("priority"), assignedTo: form.get("assignedTo"), dueDate: form.get("dueDate") || null, eventId: eventId ?? null }),
      }));
      formElement.reset(); await loadTickets(); setNotice(eventId ? "Event task created and assigned." : "Ticket created and assigned.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to create ticket."); }
    finally { setBusy(false); }
  };

  const showDetails = async (ticketId: string) => {
    const next = activeTicket === ticketId ? null : ticketId;
    setActiveTicket(next);
    if (!next || details[next]) return;
    try {
      const detail = await readPayload<TicketDetail>(await fetch(`/api/committee/tickets/${next}`, { credentials: "same-origin", cache: "no-store" }));
      setDetails((old) => ({ ...old, [next]: detail }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load ticket activity."); }
  };

  const postComment = async (event: FormEvent<HTMLFormElement>, ticketId: string) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const comment = String(form.get("comment") ?? "").trim();
    if (!comment) return;
    await request(ticketId, { comment });
    formElement.reset();
  };

  const summary = {
    total: tickets.length,
    todo: tickets.filter((ticket) => ticket.status === "TODO").length,
    inProgress: tickets.filter((ticket) => ticket.status === "IN_PROGRESS").length,
    blocked: tickets.filter((ticket) => ticket.status === "BLOCKED").length,
    done: tickets.filter((ticket) => ticket.status === "DONE").length,
  };

  const byMonth = tickets.reduce<Record<string, Ticket[]>>((groups, ticket) => {
    const key = monthKey(ticket);
    (groups[key] ??= []).push(ticket);
    return groups;
  }, {});
  const sortedMonths = Object.keys(byMonth).sort((a, b) => b.localeCompare(a));
  for (const group of Object.values(byMonth)) {
    group.sort((a, b) => new Date(monthDate(b)).getTime() - new Date(monthDate(a)).getTime());
  }
  const renderTicketCard = (ticket: Ticket, groupedByMonth = false) => <article key={ticket.id} className="rounded-sm border line-border bg-surface p-4 shadow-sm">
    <div className="flex items-start justify-between gap-2"><span className="font-mono text-[10px] font-bold text-orange">{ticketKey(ticket)}</span><span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${priorityStyle[ticket.priority]}`}>{ticket.priority}</span></div>
    <h3 className="mt-2 break-words text-sm font-bold leading-5 text-text">{ticket.title}</h3>
    {ticket.event_title && <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-orange">Event · {ticket.event_title}</p>}
    {ticket.description && <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-xs leading-5 text-muted">{ticket.description}</p>}
    <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-muted"><span className="min-w-0 truncate">{ticket.assignee_name || "Unassigned"}</span><span className="inline-flex shrink-0 items-center gap-1"><CalendarDays size={11} />{dateLabel(ticket.due_date)}</span></div>
    {groupedByMonth && <p className="mt-2 text-[9px] font-semibold uppercase tracking-wide text-muted">{ticket.status === "DONE" ? "Completed" : ticket.due_date ? "Due" : ticket.event_start_at ? "Event date" : "Opened"}: {dateLabel(monthDate(ticket))}</p>}
    {isAdmin && <label className="mt-3 block text-[9px] font-bold uppercase tracking-wide text-muted">Assignee<select aria-label={`Reassign ${ticketKey(ticket)}`} value={ticket.assigned_to || ""} disabled={busy} onChange={(event) => void request(ticket.id, { assignedTo: event.target.value || null })} className="mt-1 w-full rounded-sm border line-border bg-bg px-2 py-1.5 text-xs font-normal normal-case tracking-normal text-text"><option value="">Unassigned</option>{members.map((member) => <option key={member.user_id} value={member.user_id}>{member.full_name}</option>)}</select></label>}
    <div className="mt-3 flex items-center justify-between gap-3"><label className="text-[9px] font-bold uppercase tracking-wide text-muted">Status<select aria-label={`Status for ${ticketKey(ticket)}`} value={ticket.status} disabled={busy} onChange={(event) => void request(ticket.id, { status: event.target.value })} className="mt-1 block w-full rounded-sm border line-border bg-bg px-2 py-1.5 text-[10px] font-normal normal-case tracking-normal text-text"><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="BLOCKED">Blocked</option><option value="DONE">Done</option></select></label><button type="button" onClick={() => void showDetails(ticket.id)} className="inline-flex items-center gap-1 self-end pb-2 text-[10px] font-semibold text-muted hover:text-orange" aria-expanded={activeTicket === ticket.id}>{activeTicket === ticket.id ? "Hide" : "Activity"}<ChevronDown size={12} className={activeTicket === ticket.id ? "rotate-180" : ""} /></button></div>
    <div className="mt-3"><div className="mb-1 flex justify-between text-[10px] text-muted"><span>Progress</span><span>{progress[ticket.id] ?? ticket.progress_percent}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-orange transition-[width]" style={{ width: `${progress[ticket.id] ?? ticket.progress_percent}%` }} /></div><div className="mt-2 flex items-center gap-2"><input aria-label={`Progress for ${ticketKey(ticket)}`} type="range" min="0" max="100" step="5" value={progress[ticket.id] ?? ticket.progress_percent} onChange={(event) => setProgress((old) => ({ ...old, [ticket.id]: Number(event.target.value) }))} className="min-w-0 flex-1 accent-orange" /><button type="button" disabled={busy || (progress[ticket.id] ?? ticket.progress_percent) === ticket.progress_percent} onClick={() => void request(ticket.id, { progressPercent: progress[ticket.id] ?? ticket.progress_percent })} className="inline-flex items-center gap-1 rounded border line-border px-2 py-1 text-[9px] font-bold text-muted hover:text-orange disabled:opacity-40"><Check size={11} />Save</button></div></div>
    {activeTicket === ticket.id && <TicketActivity ticket={ticket} detail={details[ticket.id]} busy={busy} onComment={(event) => void postComment(event, ticket.id)} />}
  </article>;

  return <div className="space-y-6">
    {eventId && <div className="rounded-sm border border-orange/20 bg-orange/5 px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Event task board</p><p className="mt-1 text-sm font-semibold text-text">{eventTitle || "Selected event"}</p><p className="mt-1 text-xs text-muted">Tasks created here stay linked to this event and are assigned to approved committee members.</p></div>}
    {isAdmin && <section className="rounded-sm border line-border bg-surface p-5 sm:p-6"><div className="mb-5 flex items-start gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-sm bg-orange/10 text-orange"><Plus size={19} /></span><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange">Create and assign</p><h2 className="mt-1 text-lg font-bold">{eventId ? "New event task" : "New committee ticket"}</h2></div></div>
      {members.length === 0 ? <p className="rounded border border-line-border bg-surface-2 p-4 text-sm text-muted">Only verified, active, approved committee members can be assigned tickets. No eligible members are available yet.</p> : <form onSubmit={createTicket} className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <label className="text-[10px] font-bold uppercase tracking-wide text-muted md:col-span-2 xl:col-span-2">Task title<input name="title" required minLength={3} maxLength={180} placeholder="What needs to get done?" className="mt-1.5 w-full rounded-sm border line-border bg-bg px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-text" /></label>
        <label className="text-[10px] font-bold uppercase tracking-wide text-muted">Assign to<select name="assignedTo" required defaultValue="" className="mt-1.5 w-full rounded-sm border line-border bg-bg px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-text"><option value="" disabled>Select member</option>{members.map((member) => <option key={member.user_id} value={member.user_id}>{member.full_name} · {member.committee_role}</option>)}</select></label>
        <label className="text-[10px] font-bold uppercase tracking-wide text-muted">Priority<select name="priority" defaultValue="MEDIUM" className="mt-1.5 w-full rounded-sm border line-border bg-bg px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-text"><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option></select></label>
        <label className="text-[10px] font-bold uppercase tracking-wide text-muted">Due date<input name="dueDate" type="date" className="mt-1.5 w-full rounded-sm border line-border bg-bg px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-text" /></label>
        <button disabled={busy || !members.length} className="button button-primary inline-flex items-center justify-center gap-2 self-end xl:col-span-1"><Plus size={15} /> Create</button>
        <label className="text-[10px] font-bold uppercase tracking-wide text-muted md:col-span-2 xl:col-span-6">Description<textarea name="description" maxLength={5000} rows={2} placeholder="Add context, requirements, or helpful links" className="mt-1.5 w-full resize-y rounded-sm border line-border bg-bg px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-text" /></label>
      </form>}</section>}

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[
      ["All tickets", summary.total, "text-text"], ["To do", summary.todo, "text-muted"], ["In progress", summary.inProgress, "text-orange"], ["Blocked", summary.blocked, "text-red-400"], ["Done", summary.done, "text-green"],
    ].map(([label, value, tone]) => <div key={String(label)} className="rounded-sm border line-border bg-surface px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</p><p className={`mt-1 text-2xl font-bold ${tone}`}>{loading ? "—" : value}</p></div>)}</div>

    {error && <div role="alert" className="rounded border border-red-500/25 bg-red-500/5 p-4 text-sm text-red-300">{error}</div>}
    {notice && <div role="status" className="rounded border border-green-500/20 bg-green-500/5 p-3 text-sm text-green-300">{notice}</div>}

    {!eventId && <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted">Completed work uses its completion month; open tasks use their due month, event month, or created month.</p><div className="inline-flex rounded-sm border line-border bg-surface p-1" aria-label="Ticket layout"><button type="button" onClick={() => setView("month")} aria-pressed={view === "month"} className={`rounded-sm px-3 py-1.5 text-xs font-semibold ${view === "month" ? "bg-orange text-black" : "text-muted hover:text-text"}`}>By month</button><button type="button" onClick={() => setView("board")} aria-pressed={view === "board"} className={`rounded-sm px-3 py-1.5 text-xs font-semibold ${view === "board" ? "bg-orange text-black" : "text-muted hover:text-text"}`}>Status board</button></div></div>}

    {loading ? <div className="grid gap-4 xl:grid-cols-4">{columns.map((column) => <div key={column.status} className="rounded-sm border line-border bg-surface p-4"><div className="skeleton mb-4 h-5 w-1/2" /><div className="skeleton mb-3 h-32 rounded" /><div className="skeleton h-32 rounded" /></div>)}</div> : view === "month" && !eventId ? (
      <div className="space-y-5">{sortedMonths.length ? sortedMonths.map((month) => <section key={month} className="rounded-sm border line-border bg-surface-2/50 p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b line-border pb-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange">Monthly work log</p><h2 className="mt-1 text-lg font-bold">{monthTitle(month)}</h2></div><span className="text-xs text-muted">{byMonth[month].length} {byMonth[month].length === 1 ? "task" : "tasks"}</span></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{byMonth[month].map((ticket) => renderTicketCard(ticket, true))}</div></section>) : <div className="rounded-sm border border-dashed line-border bg-surface p-8 text-center text-sm text-muted">No committee tasks have been created yet.</div>}</div>
    ) : (
      <div className="grid items-start gap-4 xl:grid-cols-4">
        {columns.map((column) => {
          const grouped = tickets.filter((ticket) => ticket.status === column.status);
          return <section key={column.status} className="min-w-0 rounded-sm border line-border bg-surface-2/60 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between px-1"><h2 className={`text-xs font-bold uppercase tracking-[0.15em] ${column.tint}`}>{column.title}</h2><span className="rounded-full border line-border px-2 py-0.5 text-[10px] text-muted">{grouped.length}</span></div>
            <div className="space-y-3">{grouped.map((ticket) => renderTicketCard(ticket))}</div>
            {!grouped.length && <p className="rounded-sm border border-dashed line-border bg-surface/70 px-3 py-6 text-center text-xs text-muted">No tickets here</p>}
          </section>;
        })}
      </div>
    )}
  </div>;
}

function TicketActivity({ ticket, detail, busy, onComment }: { ticket: Ticket; detail?: TicketDetail; busy: boolean; onComment: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="mt-4 border-t line-border pt-3"><h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted"><MessageSquareText size={12} /> Activity</h4>
    {!detail ? <div className="mt-3 flex items-center gap-2 text-xs text-muted"><RefreshCw size={12} className="animate-spin" /> Loading activity</div> : <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">{detail.activity.length ? detail.activity.map((item) => <div key={item.id} className="border-l border-line-border pl-2.5"><p className="text-[10px] font-semibold text-text">{item.actor_name || "PSR"}<span className="ml-1 font-normal text-muted">{item.event_type.replaceAll("_", " ").toLowerCase()}</span></p><p className="mt-0.5 break-words text-[10px] leading-4 text-muted">{item.message}</p></div>) : <p className="text-[10px] text-muted">No activity yet.</p>}</div>}
    <form onSubmit={onComment} className="mt-3 flex gap-2"><input name="comment" required maxLength={2000} placeholder="Add an update or comment" className="min-w-0 flex-1 rounded-sm border line-border bg-bg px-2.5 py-2 text-xs text-text" /><button disabled={busy} aria-label={`Comment on ${ticketKey(ticket)}`} className="rounded-sm border border-orange/30 px-2.5 text-orange transition hover:bg-orange/10 disabled:opacity-50"><ArrowUpRight size={14} /></button></form>
  </div>;
}
