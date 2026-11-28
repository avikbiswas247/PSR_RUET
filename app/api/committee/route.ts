import { getPagination, handleApiError, jsonOk } from "@/lib/api/http";
import { listCommitteeMembers } from "@/lib/repositories/community-sections.repository";

export async function GET(request: Request) {
  try {
    const { limit, offset } = getPagination(new URL(request.url), { limit: 100, offset: 0 });
    return jsonOk(await listCommitteeMembers(limit, offset));
  } catch (error) { return handleApiError(error); }
}
