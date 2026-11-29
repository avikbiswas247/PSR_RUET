import { handleApiError, jsonOk, readJson } from "@/lib/api/http";
import { getForm } from "@/lib/repositories/participation.repository";
import { createParticipationUploadSignature, type ParticipationMediaType } from "@/lib/services/media.service";

type Context = { params: Promise<{ type: string; targetId: string }> };

const mediaTypes = new Set<ParticipationMediaType>(["image", "video"]);

export async function POST(request: Request, { params }: Context) {
  try {
    const { type, targetId } = await params;
    if (type !== "event" && type !== "exhibition") return jsonOk({ message: "Invalid registration type." }, 404);

    const body = await readJson<{ mediaType?: ParticipationMediaType }>(request);
    if (!body.mediaType || !mediaTypes.has(body.mediaType)) return jsonOk({ message: "Choose an image or video upload." }, 422);

    const form = await getForm(type, targetId);
    const enabled = body.mediaType === "image" ? form?.image_submissions_enabled : form?.video_submissions_enabled;
    if (!form || !form.enabled || form.target_status !== "PUBLISHED" || !enabled) {
      return jsonOk({ message: "Uploads are not available for this registration form." }, 404);
    }

    return jsonOk(createParticipationUploadSignature(body.mediaType));
  } catch (error) {
    return handleApiError(error);
  }
}
