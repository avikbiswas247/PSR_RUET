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
      return jsonError("Add a cover photo and a title, category, and valid image URL for each of the four homepage frames.", 422, "INVALID_FEATURED_PHOTOS");
    }

    const setting = await SiteSettingService.saveSettingByKey({
      key: HOMEPAGE_FEATURED_PHOTOS_KEY,
      value: {
        heroImage: content.heroImage,
        heroFocus: content.heroFocus,
        photos: content.photos,
      },
      description: "Cover photo, member photographs, and captions shown on the homepage.",
    });

    return jsonOk(setting.value);
  } catch (error) {
    return handleApiError(error);
  }
}
