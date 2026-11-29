import { ProfileService } from "@/lib/services";
import { requireUser, requireAnyRole, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonOk } from "@/lib/api/http";

export async function GET() {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const denied = requireAnyRole(auth, ["PHOTOGRAPHER", "COMMITTEE_MEMBER"]); if (denied) return denied;
    if (auth.roles.includes("COMMITTEE_MEMBER") && !await ProfileService.findPhotographerProfileByUserId(auth.id)) {
      try {
        await ProfileService.createPhotographerProfile({ userId: auth.id, isAvailable: false });
      } catch (error) {
        // Dashboard and profile requests can race on first visit. Treat a
        // competing insert as success once the other request has created it.
        if (!await ProfileService.findPhotographerProfileByUserId(auth.id)) throw error;
      }
    }
    const profile = await ProfileService.getMyPhotographerProfile(auth.id);
    return jsonOk(profile ?? null);
  } catch (error) { return handleApiError(error); }
}
