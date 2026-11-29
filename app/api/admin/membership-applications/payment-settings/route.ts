import { MembershipService } from "@/lib/services";
import { requireUser, requireRole, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonOk, readJson } from "@/lib/api/http";

async function requireAdmin() {
  const user = await requireUser();
  if (isResponse(user)) return user;
  return requireRole(user, "ADMIN");
}

export async function GET() {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    return jsonOk(await MembershipService.getMembershipPaymentSettings());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    const body = await readJson<{ joiningFee?: number; bkashNumber?: string }>(request);
    if (typeof body.joiningFee !== "number" || typeof body.bkashNumber !== "string") {
      return jsonOk({ message: "Joining fee and bKash payment number are required." }, 422);
    }
    return jsonOk(await MembershipService.saveMembershipPaymentSettings(body as { joiningFee: number; bkashNumber: string }));
  } catch (error) {
    return handleApiError(error);
  }
}
