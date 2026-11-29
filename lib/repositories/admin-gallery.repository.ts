import { deleteById, insertRow, many, one } from "./_shared";

export interface AdminGalleryPhoto {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  credit: string | null;
  credit_url: string | null;
  media_asset_id: string | null;
  created_by: string | null;
  created_at: string | Date;
}

const TABLE = "admin_gallery_photos";
const CREATE_COLUMNS = [
  "title", "description", "image_url", "credit", "credit_url", "media_asset_id", "created_by",
] as const;

export function listAdminGalleryPhotos(limit = 100, offset = 0) {
  return many<AdminGalleryPhoto>(
    `SELECT * FROM ${TABLE} ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
}

export function countAdminGalleryPhotos() {
  return one<{ count: number }>(`SELECT COUNT(*)::int AS count FROM ${TABLE}`);
}

export function createAdminGalleryPhoto(input: Omit<AdminGalleryPhoto, "id" | "created_at">) {
  return insertRow<AdminGalleryPhoto>(TABLE, input as Record<string, unknown>, CREATE_COLUMNS);
}

export function deleteAdminGalleryPhoto(id: string) {
  return deleteById(TABLE, id);
}
