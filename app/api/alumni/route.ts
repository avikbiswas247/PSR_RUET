import { getPagination, handleApiError, jsonOk } from "@/lib/api/http";
import { listAlumni } from "@/lib/repositories/community-sections.repository";

export async function GET(request: Request) {
  try {
    const { limit, offset } = getPagination(new URL(request.url), { limit: 100, offset: 0 });
    return jsonOk(await listAlumni(limit, offset));
  } catch (error) {
    return handleApiError(error);
  }
}
