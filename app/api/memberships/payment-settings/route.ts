import { MembershipService } from "@/lib/services";
import { handleApiError, jsonOk } from "@/lib/api/http";

export async function GET() {
  try {
    return jsonOk(await MembershipService.getMembershipPaymentSettings());
  } catch (error) {
    return handleApiError(error);
  }
}
