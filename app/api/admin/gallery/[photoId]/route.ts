import { requireRole, requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonError, jsonOk } from "@/lib/api/http";
import { deleteAdminGalleryPhoto } from "@/lib/repositories/admin-gallery.repository";

export async function DELETE(_request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const denied = requireRole(auth, "ADMIN");
    if (denied) return denied;
    const { photoId } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(photoId)) return jsonError("Gallery photo not found.", 404, "NOT_FOUND");
    const deleted = await deleteAdminGalleryPhoto(photoId);
    if (!deleted) return jsonError("Gallery photo not found.", 404, "NOT_FOUND");
    return jsonOk({ id: photoId, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
