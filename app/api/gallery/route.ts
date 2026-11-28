import { getPagination, handleApiError, jsonOk } from "@/lib/api/http";
import { listGalleryPhotos } from "@/lib/repositories/community-sections.repository";

export async function GET(request: Request) {
  try {
    const { limit, offset } = getPagination(new URL(request.url), { limit: 60, offset: 0 });
    return jsonOk(await listGalleryPhotos(limit, offset));
  } catch (error) {
    return handleApiError(error);
  }
}
