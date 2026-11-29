export type HomepageImageFocus = "center" | "top" | "bottom" | "left" | "right";

export interface HomepageFeaturedPhoto {
  title: string;
  type: string;
  image: string;
  focus: HomepageImageFocus;
}

export interface HomepageHeroSlide {
  image: string;
  focus: HomepageImageFocus;
}

export interface HomepageSocietyPhoto {
  title: string;
  caption: string;
  image: string;
  focus: HomepageImageFocus;
  credit: string;
  creditUrl: string;
}

export interface HomepagePhotographyContent {
  heroCarousel: HomepageHeroSlide[];
  photos: HomepageFeaturedPhoto[];
  societyPhotos: HomepageSocietyPhoto[];
}

export const HOMEPAGE_FEATURED_PHOTOS_KEY = "homepage_featured_photos";

export const DEFAULT_HOMEPAGE_FEATURED_PHOTOS: HomepageFeaturedPhoto[] = [
  {
    title: "Between the frames",
    type: "STREET / DOCUMENTARY",
    image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85",
    focus: "center",
  },
  {
    title: "Quiet geometry",
    type: "ARCHITECTURE",
    image: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=900&q=85",
    focus: "center",
  },
  {
    title: "The human element",
    type: "PORTRAITURE",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85",
    focus: "center",
  },
  {
    title: "Earth in motion",
    type: "LANDSCAPE",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85",
    focus: "center",
  },
];

export const DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT: HomepagePhotographyContent = {
  heroCarousel: [
    { image: "/image/517438604_1145478680941351_5833980274943356032_n.jpg", focus: "center" },
    { image: "/image/529764866_1170689731753579_5583540740587798364_n.jpg", focus: "center" },
    { image: "/image/677582508_1380520850770465_1605536083457501123_n.jpg", focus: "center" },
    { image: "/image/678629934_1380521207437096_795673214490872316_n.jpg", focus: "center" },
  ],
  photos: DEFAULT_HOMEPAGE_FEATURED_PHOTOS,
  societyPhotos: [
    {
      title: "A shared point of view",
      caption: "The best frames often begin with a camera passed between friends.",
      image: "https://images.unsplash.com/photo-1741237039737-7381d9201a65?auto=format&fit=crop&w=1400&q=85",
      focus: "center",
      credit: "Justin Min · Unsplash",
      creditUrl: "https://unsplash.com/photos/friends-gather-around-a-camera-looking-at-photos-U_v2LK2V6aM",
    },
    {
      title: "Out in the city",
      caption: "A photo walk turns familiar streets into a new story.",
      image: "https://images.unsplash.com/photo-1708570319877-22e38510711c?auto=format&fit=crop&w=1400&q=85",
      focus: "center",
      credit: "Andy Bridge · Unsplash",
      creditUrl: "https://unsplash.com/photos/a-group-of-people-taking-pictures-of-a-city-at-night-802agbuhm3Y/",
    },
  ],
};

const IMAGE_FOCUSES: HomepageImageFocus[] = ["center", "top", "bottom", "left", "right"];

function normalizeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const candidate = value.trim();
  if (!candidate || candidate.length > 2048 || candidate.includes("\\")) return null;

  if (candidate.startsWith("/") && !candidate.startsWith("//")) return candidate;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function parseImageFocus(value: unknown): HomepageImageFocus {
  return typeof value === "string" && IMAGE_FOCUSES.includes(value as HomepageImageFocus)
    ? value as HomepageImageFocus
    : "center";
}

export function parseHomepageFeaturedPhotos(value: unknown): HomepageFeaturedPhoto[] | null {
  if (!Array.isArray(value) || value.length !== DEFAULT_HOMEPAGE_FEATURED_PHOTOS.length) {
    return null;
  }

  const photos: HomepageFeaturedPhoto[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const record = item as Record<string, unknown>;
    const title = typeof record.title === "string" ? record.title.trim() : "";
    const type = typeof record.type === "string" ? record.type.trim() : "";
    const image = normalizeImageUrl(record.image);

    if (!title || title.length > 100 || !type || type.length > 80 || !image) return null;
    photos.push({ title, type, image, focus: parseImageFocus(record.focus) });
  }

  return photos;
}

function parseHomepageSocietyPhotos(value: unknown): HomepageSocietyPhoto[] | null {
  const defaults = DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT.societyPhotos;
  if (!Array.isArray(value) || value.length !== defaults.length) return null;

  const photos: HomepageSocietyPhoto[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const record = item as Record<string, unknown>;
    const title = typeof record.title === "string" ? record.title.trim() : "";
    const caption = typeof record.caption === "string" ? record.caption.trim() : "";
    const image = normalizeImageUrl(record.image);
    const credit = typeof record.credit === "string" ? record.credit.trim() : "";
    const rawCreditUrl = typeof record.creditUrl === "string" ? record.creditUrl.trim() : "";
    const creditUrl = rawCreditUrl ? normalizeImageUrl(rawCreditUrl) : "";

    if (!title || title.length > 100 || !caption || caption.length > 180 || !image || credit.length > 120 || (rawCreditUrl && !creditUrl)) {
      return null;
    }
    photos.push({ title, caption, image, focus: parseImageFocus(record.focus), credit, creditUrl: creditUrl ?? "" });
  }

  return photos;
}

export function parseHomepagePhotographyContent(value: unknown): HomepagePhotographyContent | null {
  // Earlier versions stored only `photos` and one `heroImage`; use the four
  // bundled society photographs until an administrator saves carousel slides.
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const photos = parseHomepageFeaturedPhotos(record.photos);
  const societyPhotos = record.societyPhotos === undefined
    ? DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT.societyPhotos
    : parseHomepageSocietyPhotos(record.societyPhotos);
  if (!photos || !societyPhotos) return null;

  let heroCarousel = DEFAULT_HOMEPAGE_PHOTOGRAPHY_CONTENT.heroCarousel;
  if (record.heroCarousel !== undefined) {
    if (!Array.isArray(record.heroCarousel) || record.heroCarousel.length !== 4) return null;
    const parsedSlides: HomepageHeroSlide[] = [];
    for (const item of record.heroCarousel) {
      if (!item || typeof item !== "object") return null;
      const slide = item as Record<string, unknown>;
      const image = normalizeImageUrl(slide.image);
      if (!image) return null;
      parsedSlides.push({ image, focus: parseImageFocus(slide.focus) });
    }
    heroCarousel = parsedSlides;
  }

  return {
    heroCarousel,
    photos,
    societyPhotos,
  };
}
