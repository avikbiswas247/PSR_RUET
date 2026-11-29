import { CommunityFollowService } from "@/lib/services";
import { requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonError, jsonOk, readJson } from "@/lib/api/http";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateProfileId(value: string | null | undefined) {
  if (!value) return jsonError("Profile ID is required.", 422);
  if (!UUID_REGEX.test(value)) return jsonError("Invalid profile ID.", 422);
  return null;
}

export async function GET(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const profileId = new URL(request.url).searchParams.get("profile_id");
    const invalid = validateProfileId(profileId);
    if (invalid) return invalid;
    return jsonOk(await CommunityFollowService.getFollowStats(auth.id, profileId!));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const body = await readJson<{ profile_id?: string }>(request);
    const invalid = validateProfileId(body.profile_id);
    if (invalid) return invalid;
    return jsonOk(await CommunityFollowService.followProfile(auth.id, body.profile_id!));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireUser();
    if (isResponse(auth)) return auth;
    const body = await readJson<{ profile_id?: string }>(request);
    const invalid = validateProfileId(body.profile_id);
    if (invalid) return invalid;
    return jsonOk(await CommunityFollowService.unfollowProfile(auth.id, body.profile_id!));
  } catch (error) {
    return handleApiError(error);
  }
}
