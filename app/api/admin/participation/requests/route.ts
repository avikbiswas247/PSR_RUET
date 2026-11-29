import { isResponse, requireRole, requireUser } from "@/lib/api/guards";
import { handleApiError, jsonOk } from "@/lib/api/http";
import {
  getForm,
  getRequest,
  listRequests,
  reviewRequest,
  selectPhoto,
  selectRequest,
} from "@/lib/repositories/participation.repository";
import { sendParticipationDecisionEmail } from "@/lib/email/send-participation-decision";

async function admin() {
  const user = await requireUser();
  if (isResponse(user)) return user;
  const denied = requireRole(user, "ADMIN");
  return denied ?? user;
}

export async function GET(request: Request) {
  try {
    const auth = await admin();
    if (isResponse(auth)) return auth;
    const url = new URL(request.url);
    const form = await getForm(url.searchParams.get("type") || "", url.searchParams.get("targetId") || "");
    return form ? jsonOk(await listRequests(form.id)) : jsonOk([]);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await admin();
    if (isResponse(auth)) return auth;
    const body = await request.json() as {
      id?: string;
      action?: string;
      selected?: boolean;
      photoUrl?: string;
    };

    if (!body.id) return jsonOk({ message: "Request id is required." }, 422);

    if (body.action === "select") {
      const updated = await selectRequest(body.id, Boolean(body.selected));
      return updated ? jsonOk(updated) : jsonOk({ message: "Request not found." }, 404);
    }

    if (body.action === "select-photo") {
      if (!body.photoUrl || !/^https:\/\//.test(body.photoUrl)) {
        return jsonOk({ message: "Valid photo URL is required." }, 422);
      }
      const updated = await selectPhoto(body.id, body.photoUrl, Boolean(body.selected));
      return updated ? jsonOk(updated) : jsonOk({ message: "Request not found." }, 404);
    }

    if (body.action !== "accept" && body.action !== "decline") {
      return jsonOk({ message: "Invalid action." }, 422);
    }

    const record = await getRequest(body.id);
    if (!record) return jsonOk({ message: "Request not found." }, 404);

    const status = body.action === "accept" ? "ACCEPTED" : "DECLINED";
    const updated = await reviewRequest(body.id, status);
    await sendParticipationDecisionEmail({
      to: record.email,
      fullName: record.full_name,
      status,
    });
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
