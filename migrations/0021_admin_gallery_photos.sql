BEGIN;

CREATE TABLE IF NOT EXISTS admin_gallery_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(140) NOT NULL,
  description VARCHAR(500),
  image_url TEXT NOT NULL,
  credit VARCHAR(140),
  credit_url TEXT,
  media_asset_id UUID UNIQUE REFERENCES media_assets(id) ON DELETE CASCADE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_gallery_photos_created
  ON admin_gallery_photos (created_at DESC, id DESC);

COMMIT;
