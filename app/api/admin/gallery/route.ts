import { requireRole, requireUser, isResponse } from "@/lib/api/guards";
import { getPagination, handleApiError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { createAdminGalleryPhoto, listAdminGalleryPhotos } from "@/lib/repositories/admin-gallery.repository";
import { MediaService } from "@/lib/services";

function allowedImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (!candidate || candidate.length > 2048 || candidate.includes("\\")) return false;
  if (candidate.startsWith("/") && !candidate.startsWith("//")) return true;
  try {
    return new URL(candidate).protocol === "https:";
  } catch {
    return false;
  }
}

function allowedCreditUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.trim().length > 2048) return false;
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

function optionalText(value: unknown, maxLength: number): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text.length <= maxLength ? text || null : undefined;
}

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const denied = requireRole(auth, "ADMIN");
    if (denied) return denied;
    const { limit, offset } = getPagination(new URL(request.url), { limit: 100, offset: 0 });
    return jsonOk(await listAdminGalleryPhotos(limit, offset));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const denied = requireRole(auth, "ADMIN");
    if (denied) return denied;

    const body = await readJson<{
      title?: unknown;
      description?: unknown;
      image_url?: unknown;
      credit?: unknown;
      credit_url?: unknown;
      media_asset_id?: unknown;
    }>(request);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = optionalText(body.description, 500);
    const credit = optionalText(body.credit, 140);
    const creditUrl = body.credit_url === undefined || body.credit_url === null || body.credit_url === ""
      ? null
      : body.credit_url;
    const assetId = body.media_asset_id === undefined || body.media_asset_id === null || body.media_asset_id === ""
      ? null
      : body.media_asset_id;

    if (!title || title.length > 140) return jsonError("Add a title between 1 and 140 characters.", 422, "INVALID_TITLE");
    if (description === undefined) return jsonError("Caption must be 500 characters or fewer.", 422, "INVALID_DESCRIPTION");
    if (credit === undefined) return jsonError("Photo credit must be 140 characters or fewer.", 422, "INVALID_CREDIT");
    if (!allowedImageUrl(body.image_url)) return jsonError("Choose an uploaded image or provide a valid HTTPS image URL.", 422, "INVALID_IMAGE_URL");
    if (creditUrl !== null && !allowedCreditUrl(creditUrl)) return jsonError("Credit link must be a valid HTTPS URL.", 422, "INVALID_CREDIT_URL");
    if (assetId !== null && (typeof assetId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assetId))) {
      return jsonError("The uploaded media record is invalid.", 422, "INVALID_MEDIA_ASSET");
    }

    if (typeof assetId === "string") {
      const asset = await MediaService.getMediaAsset(assetId);
      if (!asset || asset.url !== body.image_url) return jsonError("The uploaded image could not be verified.", 422, "INVALID_MEDIA_ASSET");
    }

    const photo = await createAdminGalleryPhoto({
      title,
      description: description ?? null,
      image_url: body.image_url.trim(),
      credit: credit ?? null,
      credit_url: typeof creditUrl === "string" ? creditUrl.trim() : null,
      media_asset_id: typeof assetId === "string" ? assetId : null,
      created_by: auth.id,
    });
    return jsonOk(photo, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
