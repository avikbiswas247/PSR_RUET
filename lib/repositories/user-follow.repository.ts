import { transaction } from "@/lib/db";
import { many, one, run } from "./_shared";

export type CommunityFollowStats = {
  follower_count: number;
  following_count: number;
  is_following: boolean;
  viewer_following_count: number;
};

export async function followUser(followerId: string, followedUserId: string) {
  return transaction(async (client) => {
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO user_follows (follower_id, followed_user_id)
       VALUES ($1, $2)
       ON CONFLICT (follower_id, followed_user_id) DO NOTHING
       RETURNING id`,
      [followerId, followedUserId],
    );
    if (!inserted.rows[0]) return false;

    await client.query(
      `INSERT INTO notifications
         (user_id, title, message, notification_type, is_read, read_at, link_url)
       SELECT $2,
         'New follower',
         COALESCE(NULLIF(f.full_name, ''), 'A PSR member') || ' started following you.',
         'new_follower',
         FALSE,
         NULL,
         CASE WHEN EXISTS (
           SELECT 1
           FROM user_roles ur
           INNER JOIN roles r ON r.id = ur.role_id
           WHERE ur.user_id = f.id
             AND r.name IN ('ADMIN', 'MEMBER', 'PHOTOGRAPHER', 'ALUMNI', 'COMMITTEE_MEMBER')
         ) THEN '/portfolios/profile/' || f.id::text ELSE NULL END
       FROM users f
       WHERE f.id = $1`,
      [followerId, followedUserId],
    );
    return true;
  });
}

export async function unfollowUser(followerId: string, followedUserId: string) {
  await run(
    "DELETE FROM user_follows WHERE follower_id = $1 AND followed_user_id = $2",
    [followerId, followedUserId],
  );
}

export async function getFollowStats(viewerId: string, profileId: string) {
  const row = await one<CommunityFollowStats>(
    `SELECT
       (SELECT COUNT(*)::int FROM user_follows WHERE followed_user_id = $2) AS follower_count,
       (SELECT COUNT(*)::int FROM user_follows WHERE follower_id = $2) AS following_count,
       (SELECT COUNT(*)::int FROM user_follows WHERE follower_id = $1) AS viewer_following_count,
       EXISTS (
         SELECT 1 FROM user_follows
         WHERE followed_user_id = $2 AND follower_id = $1
       ) AS is_following`,
    [viewerId, profileId],
  );

  return row ?? { follower_count: 0, following_count: 0, is_following: false, viewer_following_count: 0 };
}

export async function getFollowCounts(profileId: string) {
  const row = await one<Pick<CommunityFollowStats, "follower_count" | "following_count">>(
    `SELECT
       (SELECT COUNT(*)::int FROM user_follows WHERE followed_user_id = $1) AS follower_count,
       (SELECT COUNT(*)::int FROM user_follows WHERE follower_id = $1) AS following_count`,
    [profileId],
  );
  return row ?? { follower_count: 0, following_count: 0 };
}
