import { many, run } from "./_shared";

export type CommunityFollowStats = {
  follower_count: number;
  following_count: number;
  is_following: boolean;
};

export async function followUser(followerId: string, followedUserId: string) {
  await run(
    `INSERT INTO user_follows (follower_id, followed_user_id)
     VALUES ($1, $2)
     ON CONFLICT (follower_id, followed_user_id) DO NOTHING`,
    [followerId, followedUserId],
  );
}

export async function unfollowUser(followerId: string, followedUserId: string) {
  await run(
    "DELETE FROM user_follows WHERE follower_id = $1 AND followed_user_id = $2",
    [followerId, followedUserId],
  );
}

export async function getFollowStats(viewerId: string, profileId: string) {
  const row = (await many<CommunityFollowStats>(
    `SELECT
       (SELECT COUNT(*)::int FROM user_follows WHERE followed_user_id = $2) AS follower_count,
       (SELECT COUNT(*)::int FROM user_follows WHERE follower_id = $2) AS following_count,
       EXISTS (
         SELECT 1 FROM user_follows
         WHERE followed_user_id = $2 AND follower_id = $1
       ) AS is_following`,
    [viewerId, profileId],
  ))[0];

  return row ?? { follower_count: 0, following_count: 0, is_following: false };
}
