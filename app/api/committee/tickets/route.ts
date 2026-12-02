import { requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonOk, readJson } from "@/lib/api/http";
import * as CommitteeTicketService from "@/lib/services/committee-ticket.service";

type CreateBody = { title?: string; description?: string; priority?: string; assignedTo?: string; dueDate?: string | null; eventId?: string | null };

export async function GET(request: Request) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const eventId = new URL(request.url).searchParams.get("eventId")?.trim() || null;
    return jsonOk(await CommitteeTicketService.listTickets({ userId: auth.id, roles: auth.roles, eventId }));
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: Request) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const body = await readJson<CreateBody>(request);
    if (!body.title || !body.assignedTo) return jsonOk({ message: "Ticket title and committee assignee are required." }, 422);
    const ticket = await CommitteeTicketService.createTicket({
      actorId: auth.id, roles: auth.roles, title: body.title, description: body.description,
      priority: body.priority, assignedTo: body.assignedTo, dueDate: body.dueDate, eventId: body.eventId,
    });
    return jsonOk(ticket, 201);
  } catch (error) { return handleApiError(error); }
}
