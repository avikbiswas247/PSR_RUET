import * as CommunityProfileRepo from "@/lib/repositories/community-profile.repository";
import * as UserFollowRepo from "@/lib/repositories/user-follow.repository";

export class CommunityFollowError extends Error {
  constructor(message: string, public code: "FORBIDDEN" | "NOT_FOUND") {
    super(message);
    this.name = "CommunityFollowError";
  }
}

async function requirePublicProfile(profileId: string) {
  if (!(await CommunityProfileRepo.isPublicCommunityProfile(profileId))) {
    throw new CommunityFollowError("This community profile is not available to follow.", "NOT_FOUND");
  }
}

export async function getFollowStats(viewerId: string, profileId: string) {
  await requirePublicProfile(profileId);
  return UserFollowRepo.getFollowStats(viewerId, profileId);
}

export async function followProfile(viewerId: string, profileId: string) {
  if (viewerId === profileId) {
    throw new CommunityFollowError("You cannot follow your own profile.", "FORBIDDEN");
  }
  await requirePublicProfile(profileId);
  await UserFollowRepo.followUser(viewerId, profileId);
  return UserFollowRepo.getFollowStats(viewerId, profileId);
}

export async function unfollowProfile(viewerId: string, profileId: string) {
  if (viewerId === profileId) {
    throw new CommunityFollowError("You cannot unfollow your own profile.", "FORBIDDEN");
  }
  await requirePublicProfile(profileId);
  await UserFollowRepo.unfollowUser(viewerId, profileId);
  return UserFollowRepo.getFollowStats(viewerId, profileId);
}
