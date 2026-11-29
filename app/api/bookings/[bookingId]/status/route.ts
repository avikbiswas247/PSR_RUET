import { BookingService } from "@/lib/services";
import { requireUser, isResponse } from "@/lib/api/guards";
import { jsonError, jsonOk } from "@/lib/api/http";
import { BOOKING_UUID_REGEX, handleBookingApiError, readBookingJson } from "@/lib/api/booking-http";

type Context = { params: Promise<{ bookingId: string }> };
type Body = { status?: "ACCEPTED" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED" };

export async function PATCH(request: Request, context: Context) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const { bookingId } = await context.params;
    if (!BOOKING_UUID_REGEX.test(bookingId)) return jsonError("Invalid booking ID.", 400, "INVALID_BOOKING_ID");
    const body = await readBookingJson<Body>(request);
    const allowed = ["ACCEPTED", "CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"] as const;
    if (!body.status || !allowed.includes(body.status)) return jsonError("Choose a valid booking status.", 422, "INVALID_STATUS");
    if (!auth.roles.some((role) => ["CLIENT", "PHOTOGRAPHER", "COMMITTEE_MEMBER", "ADMIN"].includes(role))) {
      return jsonError("This account cannot update bookings.", 403, "FORBIDDEN");
    }
    return jsonOk(await BookingService.setBookingStatus({ bookingId, actorUserId: auth.id, actorRoles: auth.roles, status: body.status }));
  } catch (error) { return handleBookingApiError(error); }
}
