import { PhotoService } from "@/lib/services";
import { requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonError, jsonOk, readJson } from "@/lib/api/http";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validatePhotoId(value: string | null | undefined) {
  if (!value) return jsonError("Photo ID is required.", 422);
  if (!UUID_REGEX.test(value)) return jsonError("Invalid photo ID.", 422);
  return null;
}

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const photoId = new URL(request.url).searchParams.get("photo_id");
    const invalid = validatePhotoId(photoId);
    if (invalid) return invalid;
    const status = await PhotoService.getPhotoLikeStatus(auth.id, photoId!);
    return jsonOk({ ...status, liked: status.is_liked });
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: Request) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const body = await readJson<{ photo_id: string }>(request);
    const invalid = validatePhotoId(body.photo_id);
    if (invalid) return invalid;
    return jsonOk(await PhotoService.likePhoto(auth.id, body.photo_id));
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    const body = await readJson<{ photo_id: string }>(request);
    const invalid = validatePhotoId(body.photo_id);
    if (invalid) return invalid;
    return jsonOk(await PhotoService.unlikePhoto(auth.id, body.photo_id));
  } catch (error) { return handleApiError(error); }
}
