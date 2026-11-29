import { CommunityProfileService } from "@/lib/services";
import { handleApiError, jsonOk } from "@/lib/api/http";
import { getCurrentUser } from "@/lib/auth/session";

type Context = { params: Promise<{ userId: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { userId } = await context.params;
    const viewer = await getCurrentUser();
    const profile = await CommunityProfileService.getCommunityProfile(userId, viewer?.id ?? null);
    return profile
      ? jsonOk(profile)
      : jsonOk({ message: "Profile not found." }, 404);
  } catch (error) {
    return handleApiError(error);
  }
}
