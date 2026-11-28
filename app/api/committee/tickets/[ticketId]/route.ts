import { requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonOk, readJson } from "@/lib/api/http";
import * as CommitteeTicketService from "@/lib/services/committee-ticket.service";

type Context = { params: Promise<{ ticketId: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const { ticketId } = await context.params;
    const ticket = await CommitteeTicketService.getTicket({ ticketId, userId: auth.id, roles: auth.roles });
    return ticket ? jsonOk(ticket) : jsonOk({ message: "Ticket not found." }, 404);
  } catch (error) { return handleApiError(error); }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const { ticketId } = await context.params;
    const body = await readJson<Record<string, unknown>>(request);
    return jsonOk(await CommitteeTicketService.updateTicket({ ticketId, actorId: auth.id, roles: auth.roles, body }));
  } catch (error) { return handleApiError(error); }
}
