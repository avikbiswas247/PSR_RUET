import { transaction, type DatabaseClient } from "@/lib/db";
import { many, one } from "./_shared";

export const TICKET_STATUSES = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"] as const;
export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type TicketStatus = typeof TICKET_STATUSES[number];
export type TicketPriority = typeof TICKET_PRIORITIES[number];

export type CommitteeTicket = {
  id: string;
  ticket_number: string | number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  progress_percent: number;
  assigned_to: string | null;
  assignee_name: string | null;
  created_by: string | null;
  creator_name: string | null;
  event_id: string | null;
  event_title: string | null;
  event_start_at: string | Date | null;
  due_date: string | Date | null;
  completed_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

export type TicketActivity = {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  actor_name: string | null;
  event_type: string;
  message: string | null;
  from_status: string | null;
  to_status: string | null;
  created_at: string | Date;
};

export type CommitteeAssignee = {
  user_id: string;
  full_name: string;
  email: string;
  committee_role: string;
};

const TICKET_SELECT = `
  SELECT t.id, t.ticket_number, t.title, t.description, t.status, t.priority, t.progress_percent,
         t.assigned_to, assignee.full_name AS assignee_name, t.created_by, creator.full_name AS creator_name,
         t.event_id, e.title AS event_title, e.start_at AS event_start_at,
         t.due_date, t.completed_at, t.created_at, t.updated_at
  FROM committee_tickets t
  LEFT JOIN users assignee ON assignee.id = t.assigned_to
  LEFT JOIN users creator ON creator.id = t.created_by
  LEFT JOIN events e ON e.id = t.event_id`;

export function listCommitteeTickets(assignedTo: string | null, limit = 100, eventId: string | null = null) {
  return many<CommitteeTicket>(
    `${TICKET_SELECT}
     WHERE ($1::uuid IS NULL OR t.assigned_to = $1)
       AND ($3::uuid IS NULL OR t.event_id = $3)
     ORDER BY CASE t.status WHEN 'BLOCKED' THEN 0 WHEN 'IN_PROGRESS' THEN 1 WHEN 'TODO' THEN 2 ELSE 3 END,
              CASE t.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END,
              t.updated_at DESC
     LIMIT $2`,
    [assignedTo, limit, eventId],
  );
}

export function getCommitteeTicket(ticketId: string) {
  return one<CommitteeTicket>(`${TICKET_SELECT} WHERE t.id = $1 LIMIT 1`, [ticketId]);
}

export function listCommitteeTicketActivity(ticketId: string, limit = 100) {
  return many<TicketActivity>(
    `SELECT a.id, a.ticket_id, a.actor_id, u.full_name AS actor_name, a.event_type,
            a.message, a.from_status, a.to_status, a.created_at
     FROM committee_ticket_activity a LEFT JOIN users u ON u.id = a.actor_id
     WHERE a.ticket_id = $1 ORDER BY a.created_at DESC, a.id DESC LIMIT $2`,
    [ticketId, limit],
  );
}

export function listCommitteeTicketAssignees() {
  return many<CommitteeAssignee>(
    `SELECT u.id AS user_id, u.full_name, u.email, ca.committee_role
     FROM users u
     INNER JOIN user_roles ur ON ur.user_id = u.id
     INNER JOIN roles r ON r.id = ur.role_id AND r.name = 'COMMITTEE_MEMBER'
     INNER JOIN committee_applications ca ON ca.user_id = u.id AND ca.status = 'APPROVED'
     WHERE u.is_active = TRUE AND u.deleted_at IS NULL AND u.email_verified_at IS NOT NULL
     ORDER BY u.full_name, u.id`,
  );
}

async function ensureAssignee(client: DatabaseClient, assigneeId: string | null) {
  if (!assigneeId) return;
  const eligible = await client.query(
    `SELECT 1
     FROM users u
     INNER JOIN user_roles ur ON ur.user_id = u.id
     INNER JOIN roles r ON r.id = ur.role_id AND r.name = 'COMMITTEE_MEMBER'
     INNER JOIN committee_applications ca ON ca.user_id = u.id AND ca.status = 'APPROVED'
     WHERE u.id = $1 AND u.is_active = TRUE AND u.deleted_at IS NULL AND u.email_verified_at IS NOT NULL`,
    [assigneeId],
  );
  if (!eligible.rows[0]) throw new Error("Tickets can only be assigned to verified, active committee members.");
}

export async function createCommitteeTicket(input: {
  title: string; description: string; priority: TicketPriority; assignedTo: string;
  dueDate: string | null; createdBy: string; eventId?: string | null;
}) {
  return transaction(async (client) => {
    await ensureAssignee(client, input.assignedTo);
    const result = await client.query<CommitteeTicket>(
      `INSERT INTO committee_tickets (title, description, priority, assigned_to, due_date, created_by, event_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [input.title, input.description, input.priority, input.assignedTo, input.dueDate, input.createdBy, input.eventId ?? null],
    );
    const ticket = result.rows[0];
    if (!ticket) throw new Error("Ticket creation failed.");
    await client.query(
      `INSERT INTO committee_ticket_activity (ticket_id, actor_id, event_type, message, to_status)
       VALUES ($1, $2, 'CREATED', $3, 'TODO')`,
      [ticket.id, input.createdBy, "Ticket created and assigned to a committee member."],
    );
    return ticket;
  });
}

export type TicketPatch = {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  progressPercent?: number;
  assignedTo?: string | null;
  dueDate?: string | null;
  comment?: string;
};

export async function updateCommitteeTicket(input: {
  ticketId: string; actorId: string; isAdmin: boolean; patch: TicketPatch;
}) {
  return transaction(async (client) => {
    const currentResult = await client.query<CommitteeTicket>(
      `${TICKET_SELECT} WHERE t.id = $1 FOR UPDATE OF t`, [input.ticketId],
    );
    const current = currentResult.rows[0];
    if (!current) throw new Error("Ticket not found.");
    if (!input.isAdmin && current.assigned_to !== input.actorId) throw new Error("You are not allowed to update tickets assigned to someone else.");
    if (input.patch.assignedTo !== undefined && !input.isAdmin) throw new Error("Only administrators can reassign tickets.");

    const changes: string[] = [];
    const params: unknown[] = [input.ticketId];
    const set = (column: string, value: unknown) => {
      params.push(value);
      changes.push(`${column} = $${params.length}`);
    };
    if (input.patch.title !== undefined) set("title", input.patch.title);
    if (input.patch.description !== undefined) set("description", input.patch.description);
    if (input.patch.status !== undefined) set("status", input.patch.status);
    if (input.patch.status === "DONE" && (current.status !== "DONE" || !current.completed_at)) {
      set("completed_at", new Date());
    } else if (input.patch.status !== undefined && input.patch.status !== "DONE" && current.status === "DONE") {
      set("completed_at", null);
    }
    if (input.patch.priority !== undefined) set("priority", input.patch.priority);
    if (input.patch.progressPercent !== undefined) set("progress_percent", input.patch.progressPercent);
    if (input.patch.assignedTo !== undefined) {
      await ensureAssignee(client, input.patch.assignedTo);
      set("assigned_to", input.patch.assignedTo);
    }
    if (input.patch.dueDate !== undefined) set("due_date", input.patch.dueDate);
    let updated = current;
    if (changes.length) {
      changes.push("updated_at = NOW()");
      const result = await client.query<CommitteeTicket>(
        `UPDATE committee_tickets SET ${changes.join(", ")} WHERE id = $1 RETURNING *`, params,
      );
      updated = result.rows[0] ?? current;
    } else if (input.patch.comment) {
      const result = await client.query<CommitteeTicket>(
        "UPDATE committee_tickets SET updated_at = NOW() WHERE id = $1 RETURNING *", [input.ticketId],
      );
      updated = result.rows[0] ?? current;
    }

    const addActivity = (eventType: string, message: string, fromStatus?: string | null, toStatus?: string | null) =>
      client.query(
        `INSERT INTO committee_ticket_activity (ticket_id, actor_id, event_type, message, from_status, to_status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [input.ticketId, input.actorId, eventType, message, fromStatus ?? null, toStatus ?? null],
      );
    if (input.patch.status !== undefined && input.patch.status !== current.status) {
      await addActivity("STATUS_CHANGED", `Status changed from ${current.status} to ${input.patch.status}.`, current.status, input.patch.status);
    }
    if (input.patch.progressPercent !== undefined && input.patch.progressPercent !== current.progress_percent) {
      await addActivity("PROGRESS_CHANGED", `Progress updated to ${input.patch.progressPercent}%.`);
    }
    if (input.patch.assignedTo !== undefined && input.patch.assignedTo !== current.assigned_to) {
      await addActivity("ASSIGNED", input.patch.assignedTo ? "Ticket assigned to a committee member." : "Ticket unassigned.");
    }
    const detailsChanged = [
      input.patch.title !== undefined && input.patch.title !== current.title ? "Title updated." : "",
      input.patch.description !== undefined && input.patch.description !== current.description ? "Description updated." : "",
      input.patch.priority !== undefined && input.patch.priority !== current.priority ? `Priority changed from ${current.priority} to ${input.patch.priority}.` : "",
      input.patch.dueDate !== undefined && String(input.patch.dueDate ?? "") !== String(current.due_date ?? "").slice(0, 10) ? "Due date updated." : "",
    ].filter(Boolean);
    if (detailsChanged.length) await addActivity("UPDATED", detailsChanged.join(" "));
    if (input.patch.comment) await addActivity("COMMENT", input.patch.comment);
    return updated;
  });
}
