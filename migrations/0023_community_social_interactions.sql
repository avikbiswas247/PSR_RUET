BEGIN;

CREATE TABLE IF NOT EXISTS user_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_follows_not_self CHECK (follower_id <> followed_user_id),
  CONSTRAINT user_follows_unique_pair UNIQUE (follower_id, followed_user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_follows_follower_id ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_followed_user_id ON user_follows(followed_user_id);

-- Preserve existing photographer follows while moving community profiles to a user-based relation.
INSERT INTO user_follows (follower_id, followed_user_id, created_at)
SELECT pf.follower_id, pp.user_id, pf.created_at
FROM photographer_follows pf
INNER JOIN photographer_profiles pp ON pp.id = pf.photographer_id
WHERE pp.user_id IS NOT NULL AND pp.user_id <> pf.follower_id
ON CONFLICT (follower_id, followed_user_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS photo_likes (
  photo_id uuid NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT photo_likes_unique_pair PRIMARY KEY (photo_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_photo_likes_user_id ON photo_likes(user_id);

COMMIT;
