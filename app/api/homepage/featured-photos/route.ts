import { jsonOk, handleApiError } from "@/lib/api/http";
import { SiteSettingService } from "@/lib/services";
import {
  DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT,
  HOMEPAGE_FEATURED_PHOTOS_KEY,
  parseHomepagePhotographyContent,
} from "@/lib/homepage-featured-photos";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const setting = await SiteSettingService.getSettingByKey(HOMEPAGE_FEATURED_PHOTOS_KEY);
    const content = parseHomepagePhotographyContent(setting?.value) ?? DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT;
    const response = jsonOk(content);
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
