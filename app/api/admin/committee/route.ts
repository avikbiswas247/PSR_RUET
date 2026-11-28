import { requireUser, requireRole, isResponse } from "@/lib/api/guards";
import { getPagination, handleApiError, jsonOk, readJson } from "@/lib/api/http";
import { AdminService } from "@/lib/services";
import { listCommitteeApplications, reviewCommitteeApplication, revokeCommitteeMember, updateCommitteeRole } from "@/lib/repositories/community-sections.repository";

type Body = { userId?: string; decision?: "APPROVED" | "REJECTED"; committeeRole?: string };

async function requireAdmin() {
  const auth = await requireUser();
  if (isResponse(auth)) return auth;
  const denied = requireRole(auth, "ADMIN");
  return denied ?? auth;
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(); if (isResponse(auth)) return auth;
    const { limit, offset } = getPagination(new URL(request.url), { limit: 100, offset: 0 });
    return jsonOk(await listCommitteeApplications(limit, offset));
  } catch (error) { return handleApiError(error); }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(); if (isResponse(auth)) return auth;
    const body = await readJson<Body>(request);
    if (!body.userId || !["APPROVED", "REJECTED"].includes(body.decision ?? "")) return jsonOk({ message: "userId and an APPROVED or REJECTED decision are required." }, 422);
    const result = await reviewCommitteeApplication({ adminId: auth.id, userId: body.userId, decision: body.decision! });
    await AdminService.recordAdminAction({ authenticatedAdminId: auth.id, action: `committee_application_${body.decision!.toLowerCase()}`, targetType: "user", targetId: body.userId, metadata: { decision: body.decision } });
    return jsonOk(result);
  } catch (error) { return handleApiError(error); }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin(); if (isResponse(auth)) return auth;
    const body = await readJson<Body>(request);
    const role = body.committeeRole?.trim();
    if (!body.userId || !role || role.length > 120) return jsonOk({ message: "userId and a committee role of at most 120 characters are required." }, 422);
    const result = await updateCommitteeRole(body.userId, role);
    await AdminService.recordAdminAction({ authenticatedAdminId: auth.id, action: "committee_role_updated", targetType: "user", targetId: body.userId, metadata: { committeeRole: role } });
    return jsonOk(result);
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(); if (isResponse(auth)) return auth;
    const body = await readJson<Body>(request);
    if (!body.userId) return jsonOk({ message: "userId is required." }, 422);
    const result = await revokeCommitteeMember({ adminId: auth.id, userId: body.userId });
    await AdminService.recordAdminAction({ authenticatedAdminId: auth.id, action: "committee_member_revoked", targetType: "user", targetId: body.userId });
    return jsonOk(result);
  } catch (error) { return handleApiError(error); }
}
