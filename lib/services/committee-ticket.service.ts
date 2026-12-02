import * as TicketRepo from "@/lib/repositories/committee-ticket.repository";
import type { TicketPatch, TicketPriority, TicketStatus } from "@/lib/repositories/committee-ticket.repository";

export class CommitteeTicketError extends Error {
  constructor(message: string, public code: string) { super(message); this.name = "CommitteeTicketError"; }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isAdmin = (roles: readonly string[]) => roles.includes("ADMIN");

function ensureCanUseTickets(roles: readonly string[]) {
  if (!isAdmin(roles) && !roles.includes("COMMITTEE_MEMBER")) {
    throw new CommitteeTicketError("Committee member access is required.", "FORBIDDEN");
  }
}

function validateDueDate(value: string | null | undefined) {
  if (value == null || value === "") return null;
  const parsed = DATE.test(value) ? new Date(`${value}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new CommitteeTicketError("Due date must be a valid calendar date.", "INVALID_DUE_DATE");
  }
  return value;
}

export async function listTickets(input: { userId: string; roles: readonly string[]; eventId?: string | null }) {
  ensureCanUseTickets(input.roles);
  const admin = isAdmin(input.roles);
  if (input.eventId && (!admin || !UUID.test(input.eventId))) {
    throw new CommitteeTicketError("Only administrators can view tickets scoped to an event.", "FORBIDDEN");
  }
  const [tickets, members] = await Promise.all([
    TicketRepo.listCommitteeTickets(admin ? null : input.userId, 1000, input.eventId ?? null),
    admin ? TicketRepo.listCommitteeTicketAssignees() : Promise.resolve([]),
  ]);
  const summary = {
    total: tickets.length,
    todo: tickets.filter((ticket) => ticket.status === "TODO").length,
    inProgress: tickets.filter((ticket) => ticket.status === "IN_PROGRESS").length,
    blocked: tickets.filter((ticket) => ticket.status === "BLOCKED").length,
    done: tickets.filter((ticket) => ticket.status === "DONE").length,
  };
  return { tickets, members, summary };
}

export async function getTicket(input: { ticketId: string; userId: string; roles: readonly string[] }) {
  ensureCanUseTickets(input.roles);
  if (!UUID.test(input.ticketId)) throw new CommitteeTicketError("Invalid ticket ID.", "INVALID_TICKET_ID");
  const ticket = await TicketRepo.getCommitteeTicket(input.ticketId);
  if (!ticket) return null;
  if (!isAdmin(input.roles) && ticket.assigned_to !== input.userId) {
    throw new CommitteeTicketError("You can only view tickets assigned to you.", "FORBIDDEN");
  }
  const activity = await TicketRepo.listCommitteeTicketActivity(ticket.id);
  return { ...ticket, activity };
}

export async function createTicket(input: {
  actorId: string; roles: readonly string[]; title: string; description?: string;
  priority?: string; assignedTo: string; dueDate?: string | null; eventId?: string | null;
}) {
  if (!isAdmin(input.roles)) throw new CommitteeTicketError("Only administrators can create and assign tickets.", "FORBIDDEN");
  if (input.eventId && !UUID.test(input.eventId)) throw new CommitteeTicketError("Choose a valid event.", "INVALID_EVENT");
  const title = input.title.trim();
  const description = input.description?.trim() ?? "";
  const priority = input.priority ?? "MEDIUM";
  if (title.length < 3 || title.length > 180) throw new CommitteeTicketError("Ticket title must be between 3 and 180 characters.", "INVALID_TITLE");
  if (description.length > 5000) throw new CommitteeTicketError("Ticket description cannot exceed 5,000 characters.", "INVALID_DESCRIPTION");
  if (!TicketRepo.TICKET_PRIORITIES.includes(priority as TicketPriority)) throw new CommitteeTicketError("Choose a valid ticket priority.", "INVALID_PRIORITY");
  if (!UUID.test(input.assignedTo)) throw new CommitteeTicketError("Choose an approved committee member to assign this ticket.", "INVALID_ASSIGNEE");
  return TicketRepo.createCommitteeTicket({
    title, description, priority: priority as TicketPriority, assignedTo: input.assignedTo,
    dueDate: validateDueDate(input.dueDate), createdBy: input.actorId, eventId: input.eventId ?? null,
  });
}

export async function updateTicket(input: {
  ticketId: string; actorId: string; roles: readonly string[]; body: Record<string, unknown>;
}) {
  ensureCanUseTickets(input.roles);
  if (!UUID.test(input.ticketId)) throw new CommitteeTicketError("Invalid ticket ID.", "INVALID_TICKET_ID");
  const admin = isAdmin(input.roles);
  const allowed = admin
    ? new Set(["title", "description", "status", "priority", "progressPercent", "assignedTo", "dueDate", "comment"])
    : new Set(["status", "progressPercent", "comment"]);
  for (const key of Object.keys(input.body)) {
    if (!allowed.has(key)) throw new CommitteeTicketError(admin ? `Unsupported ticket field: ${key}.` : "This ticket field is not allowed for committee members.", "FORBIDDEN_FIELD");
  }

  const patch: TicketPatch = {};
  const body = input.body;
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim().length < 3 || body.title.trim().length > 180) throw new CommitteeTicketError("Ticket title must be between 3 and 180 characters.", "INVALID_TITLE");
    patch.title = body.title.trim();
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 5000) throw new CommitteeTicketError("Ticket description cannot exceed 5,000 characters.", "INVALID_DESCRIPTION");
    patch.description = body.description.trim();
  }
  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !TicketRepo.TICKET_STATUSES.includes(body.status as TicketStatus)) throw new CommitteeTicketError("Choose a valid ticket status.", "INVALID_STATUS");
    patch.status = body.status as TicketStatus;
  }
  if (body.priority !== undefined) {
    if (typeof body.priority !== "string" || !TicketRepo.TICKET_PRIORITIES.includes(body.priority as TicketPriority)) throw new CommitteeTicketError("Choose a valid ticket priority.", "INVALID_PRIORITY");
    patch.priority = body.priority as TicketPriority;
  }
  if (body.progressPercent !== undefined) {
    const progress = Number(body.progressPercent);
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) throw new CommitteeTicketError("Progress must be a whole number between 0 and 100.", "INVALID_PROGRESS");
    patch.progressPercent = progress;
  }
  if (body.assignedTo !== undefined) {
    if (body.assignedTo !== null && (typeof body.assignedTo !== "string" || !UUID.test(body.assignedTo))) throw new CommitteeTicketError("Choose an approved committee member or leave this ticket unassigned.", "INVALID_ASSIGNEE");
    patch.assignedTo = body.assignedTo as string | null;
  }
  if (body.dueDate !== undefined) {
    if (body.dueDate !== null && typeof body.dueDate !== "string") throw new CommitteeTicketError("Due date must be a valid calendar date.", "INVALID_DUE_DATE");
    patch.dueDate = validateDueDate(body.dueDate as string | null);
  }
  if (body.comment !== undefined) {
    if (typeof body.comment !== "string" || !body.comment.trim() || body.comment.trim().length > 2000) throw new CommitteeTicketError("Comment must be between 1 and 2,000 characters.", "INVALID_COMMENT");
    patch.comment = body.comment.trim();
  }
  if (!Object.keys(patch).length) throw new CommitteeTicketError("Provide at least one ticket change or comment.", "EMPTY_UPDATE");

  if (patch.status === "DONE") patch.progressPercent = 100;
  if (patch.status === "TODO") patch.progressPercent = 0;
  return TicketRepo.updateCommitteeTicket({ ticketId: input.ticketId, actorId: input.actorId, isAdmin: admin, patch });
}
