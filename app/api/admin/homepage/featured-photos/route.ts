import { requireRole, requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  HOMEPAGE_FEATURED_PHOTOS_KEY,
  parseHomepagePhotographyContent,
} from "@/lib/homepage-featured-photos";
import { SiteSettingService } from "@/lib/services";

export async function PUT(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const denied = requireRole(auth, "ADMIN");
    if (denied) return denied;

    const body = await readJson<{ content?: unknown; photos?: unknown }>(request);
    const content = parseHomepagePhotographyContent(body.content ?? { photos: body.photos });
    if (!content) {
      return jsonError("Add valid image URLs for all four carousel slides and complete all four homepage photo frames.", 422, "INVALID_FEATURED_PHOTOS");
    }

    const setting = await SiteSettingService.saveSettingByKey({
      key: HOMEPAGE_FEATURED_PHOTOS_KEY,
      value: {
        heroCarousel: content.heroCarousel,
        photos: content.photos,
        societyPhotos: content.societyPhotos,
      },
      description: "Four homepage carousel photographs, society photographs, member photographs, and captions.",
    });

    return jsonOk(setting.value);
  } catch (error) {
    return handleApiError(error);
  }
}
