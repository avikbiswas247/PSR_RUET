import { getPagination, handleApiError, jsonOk } from "@/lib/api/http";
import { listGalleryPhotos } from "@/lib/repositories/community-sections.repository";
import { listAdminGalleryPhotos } from "@/lib/repositories/admin-gallery.repository";
import { SiteSettingService } from "@/lib/services";
import {
  DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT,
  HOMEPAGE_FEATURED_PHOTOS_KEY,
  parseHomepagePhotographyContent,
} from "@/lib/homepage-featured-photos";

export const dynamic = "force-dynamic";

type GalleryFeedItem = {
  id: string;
  photographer_id: string | null;
  title: string | null;
  description: string | null;
  image_url: string;
  thumbnail_url: string | null;
  created_at: string | Date;
  photographer_name: string;
  photographer_avatar_url: string | null;
  source: "ADMIN_DIRECT" | "PHOTOGRAPHER" | "HOMEPAGE";
  credit: string | null;
  credit_url: string | null;
};

function timeValue(value: string | Date) {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export async function GET(request: Request) {
  try {
    const { limit, offset } = getPagination(new URL(request.url), { limit: 60, offset: 0 });
    // The feed prioritizes every direct admin upload, so collect a bounded
    // candidate window from each source before applying the shared ordering.
    const candidateLimit = Math.min(5000, limit + offset);
    const [adminPhotos, photographerPhotos, setting] = await Promise.all([
      listAdminGalleryPhotos(candidateLimit, 0),
      listGalleryPhotos(candidateLimit, 0),
      SiteSettingService.getSettingByKey(HOMEPAGE_FEATURED_PHOTOS_KEY),
    ]);
    const homepage = parseHomepagePhotographyContent(setting?.value) ?? DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT;
    const homepageDate = setting?.updated_at ?? "2000-01-01T00:00:00.000Z";

    const directItems: GalleryFeedItem[] = adminPhotos.map((photo) => ({
      id: photo.id,
      photographer_id: null,
      title: photo.title,
      description: photo.description,
      image_url: photo.image_url,
      thumbnail_url: null,
      created_at: photo.created_at,
      photographer_name: photo.credit || "PSR Gallery",
      photographer_avatar_url: null,
      source: "ADMIN_DIRECT",
      credit: photo.credit,
      credit_url: photo.credit_url,
    }));
    const memberItems: GalleryFeedItem[] = photographerPhotos.map((photo) => ({
      ...photo,
      source: "PHOTOGRAPHER",
      credit: null,
      credit_url: null,
    }));
    const homepageItems: GalleryFeedItem[] = [
      ...homepage.heroCarousel.map((slide, index): GalleryFeedItem => ({
        id: `homepage:hero:${index}`,
        photographer_id: null,
        title: `Homepage feature ${String(index + 1).padStart(2, "0")}`,
        description: null,
        image_url: slide.image,
        thumbnail_url: null,
        created_at: homepageDate,
        photographer_name: "PSR Homepage",
        photographer_avatar_url: null,
        source: "HOMEPAGE",
        credit: null,
        credit_url: null,
      })),
      ...homepage.photos.map((photo, index): GalleryFeedItem => ({
        id: `homepage:frame:${index}`,
        photographer_id: null,
        title: photo.title,
        description: photo.type,
        image_url: photo.image,
        thumbnail_url: null,
        created_at: homepageDate,
        photographer_name: "PSR Homepage",
        photographer_avatar_url: null,
        source: "HOMEPAGE",
        credit: null,
        credit_url: null,
      })),
      ...homepage.societyPhotos.map((photo, index): GalleryFeedItem => ({
        id: `homepage:society:${index}`,
        photographer_id: null,
        title: photo.title,
        description: photo.caption,
        image_url: photo.image,
        thumbnail_url: null,
        created_at: homepageDate,
        photographer_name: photo.credit || "PSR Homepage",
        photographer_avatar_url: null,
        source: "HOMEPAGE",
        credit: photo.credit || null,
        credit_url: photo.creditUrl || null,
      })),
    ];
    const remainingItems = [...memberItems, ...homepageItems].sort((a, b) =>
      timeValue(b.created_at) - timeValue(a.created_at) || a.id.localeCompare(b.id),
    );
    const items = [...directItems, ...remainingItems].slice(offset, offset + limit);
    const response = jsonOk(items);
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
