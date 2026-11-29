import { requireUser, isResponse } from "@/lib/api/guards";
import { handleApiError, jsonOk, readJson } from "@/lib/api/http";
import { getAlumniProfile, updateAlumniProfile } from "@/lib/repositories/community-sections.repository";

type ProfileBody = {
  graduationYear?: number | null; department?: string | null; currentRole?: string | null;
  location?: string | null; bio?: string | null; interests?: string[];
  batch?: string | null; workplace?: string | null; formerCommitteeRole?: string | null;
  committeeYear?: number | null;
};

export async function GET() {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    if (!auth.roles.includes("ALUMNI")) return jsonOk({ message: "Alumni access is required." }, 403);
    return jsonOk(await getAlumniProfile(auth.id));
  } catch (error) { return handleApiError(error); }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireUser(); if (isResponse(auth)) return auth;
    if (!auth.roles.includes("ALUMNI")) return jsonOk({ message: "Alumni access is required." }, 403);
    const body = await readJson<ProfileBody>(request);
    const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) || null : null;
    const year = body.graduationYear == null || body.graduationYear === ("" as unknown as number) ? null : Number(body.graduationYear);
    if (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear() + 10)) return jsonOk({ message: "Enter a valid graduation year." }, 422);
    const batch = text(body.batch, 80);
    const workplace = text(body.workplace, 160);
    const formerCommitteeRole = text(body.formerCommitteeRole, 120);
    const committeeYear = body.committeeYear == null || body.committeeYear === ("" as unknown as number) ? null : Number(body.committeeYear);
    if (!batch || !workplace || !formerCommitteeRole || committeeYear === null) {
      return jsonOk({ message: "Batch, workplace, former PSR committee role, and committee year are required." }, 422);
    }
    if (!Number.isInteger(committeeYear) || committeeYear < 1900 || committeeYear > new Date().getFullYear() + 1) {
      return jsonOk({ message: "Enter a valid PSR committee year." }, 422);
    }
    if (body.interests !== undefined && (!Array.isArray(body.interests) || body.interests.some((item) => typeof item !== "string"))) return jsonOk({ message: "Interests must be a list of text values." }, 422);
    const interests = (body.interests ?? []).map((item) => item.trim().slice(0, 50)).filter(Boolean).slice(0, 12);
    return jsonOk(await updateAlumniProfile(auth.id, {
      graduation_year: year, department: text(body.department, 160), current_role: text(body.currentRole, 160),
      location: text(body.location, 160), bio: text(body.bio, 2000), interests,
      batch, workplace, former_committee_role: formerCommitteeRole, committee_year: committeeYear,
    }));
  } catch (error) { return handleApiError(error); }
}
