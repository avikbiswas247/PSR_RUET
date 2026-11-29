import { query, transaction } from "@/lib/db";
import { many, one } from "./_shared";

export type GalleryItem = {
  id: string; photographer_id: string; title: string | null; description: string | null;
  image_url: string; thumbnail_url: string | null; created_at: string | Date;
  photographer_name: string; photographer_avatar_url: string | null;
};

export type AlumniRecord = {
  id: string; full_name: string; avatar_url: string | null; department: string | null;
  graduation_year: number | null; batch: string | null; workplace: string | null;
  former_committee_role: string | null; committee_year: number | null;
  current_role: string | null; location: string | null;
  bio: string | null; interests: string[]; photo_count: number;
};

export type AlumniProfile = Omit<AlumniRecord, "id" | "full_name" | "avatar_url" | "photo_count"> & { user_id: string };

export type CommitteeRecord = {
  user_id: string; full_name: string; email: string; avatar_url: string | null;
  committee_role: string; status: "PENDING" | "APPROVED" | "REJECTED";
  created_at: string | Date; reviewed_at: string | Date | null;
};

export function listGalleryPhotos(limit = 60, offset = 0) {
  return many<GalleryItem>(
    `SELECT p.id, p.photographer_id, p.title, p.description, p.image_url, p.thumbnail_url, p.created_at,
            u.full_name AS photographer_name, u.avatar_url AS photographer_avatar_url
     FROM photos p
     INNER JOIN users u ON u.id = p.photographer_id
     WHERE p.visibility = 'PUBLIC' AND u.is_active = TRUE AND u.deleted_at IS NULL AND u.email_verified_at IS NOT NULL
       AND EXISTS (SELECT 1 FROM user_roles ur INNER JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND r.name IN ('PHOTOGRAPHER', 'ALUMNI', 'COMMITTEE_MEMBER'))
     ORDER BY p.created_at DESC, p.id LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
}

export function listAlumni(limit = 100, offset = 0) {
  return many<AlumniRecord>(
    `SELECT u.id, u.full_name, u.avatar_url, ap.department, ap.graduation_year, ap.batch, ap.workplace,
            ap.former_committee_role, ap.committee_year, ap.current_position AS current_role, ap.location, ap.bio, ap.interests,
            (SELECT COUNT(*)::int FROM photos p WHERE p.photographer_id = u.id AND p.visibility = 'PUBLIC') AS photo_count
     FROM users u INNER JOIN alumni_profiles ap ON ap.user_id = u.id
     WHERE u.is_active = TRUE AND u.deleted_at IS NULL AND u.email_verified_at IS NOT NULL
       AND EXISTS (SELECT 1 FROM user_roles ur INNER JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND r.name = 'ALUMNI')
     ORDER BY ap.graduation_year DESC NULLS LAST, u.full_name, u.id LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
}

export function getAlumniProfile(userId: string) {
  return one<AlumniProfile>(
    `SELECT user_id, graduation_year, department, current_position AS current_role, location, bio, interests,
            batch, workplace, former_committee_role, committee_year
     FROM alumni_profiles WHERE user_id = $1`, [userId],
  );
}

export async function updateAlumniProfile(userId: string, input: Omit<AlumniProfile, "user_id">) {
  const result = await query<AlumniProfile>(
    `INSERT INTO alumni_profiles (user_id, graduation_year, department, current_position, location, bio, interests,
                                  batch, workplace, former_committee_role, committee_year, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
     ON CONFLICT (user_id) DO UPDATE SET graduation_year = EXCLUDED.graduation_year, department = EXCLUDED.department,
       current_position = EXCLUDED.current_position, location = EXCLUDED.location, bio = EXCLUDED.bio,
       interests = EXCLUDED.interests, batch = EXCLUDED.batch, workplace = EXCLUDED.workplace,
       former_committee_role = EXCLUDED.former_committee_role, committee_year = EXCLUDED.committee_year, updated_at = NOW()
     RETURNING user_id, graduation_year, department, current_position AS current_role, location, bio, interests,
       batch, workplace, former_committee_role, committee_year`,
    [userId, input.graduation_year, input.department, input.current_role, input.location, input.bio, input.interests,
      input.batch, input.workplace, input.former_committee_role, input.committee_year],
  );
  return result.rows[0] ?? null;
}

export function listCommitteeMembers(limit = 100, offset = 0) {
  return many<CommitteeRecord>(
    `SELECT u.id AS user_id, u.full_name, u.email, u.avatar_url, ca.committee_role, ca.status, ca.created_at, ca.reviewed_at
     FROM committee_applications ca INNER JOIN users u ON u.id = ca.user_id
     WHERE ca.status = 'APPROVED' AND u.is_active = TRUE AND u.deleted_at IS NULL AND u.email_verified_at IS NOT NULL
       AND EXISTS (SELECT 1 FROM user_roles ur INNER JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = u.id AND r.name = 'COMMITTEE_MEMBER')
     ORDER BY ca.committee_role, u.full_name LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
}

export function listCommitteeApplications(limit = 100, offset = 0) {
  return many<CommitteeRecord>(
    `SELECT u.id AS user_id, u.full_name, u.email, u.avatar_url, ca.committee_role, ca.status, ca.created_at, ca.reviewed_at
     FROM committee_applications ca INNER JOIN users u ON u.id = ca.user_id
     WHERE u.deleted_at IS NULL ORDER BY CASE ca.status WHEN 'PENDING' THEN 0 WHEN 'APPROVED' THEN 1 ELSE 2 END, ca.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
}

export async function reviewCommitteeApplication(input: { adminId: string; userId: string; decision: "APPROVED" | "REJECTED" }) {
  return transaction(async (client) => {
    const application = await client.query<{ status: string }>(
      "SELECT status FROM committee_applications WHERE user_id = $1 FOR UPDATE", [input.userId],
    );
    if (!application.rows[0]) throw new Error("Committee application not found.");
    const user = await client.query<{ is_active: boolean; deleted_at: string | null }>(
      "SELECT is_active, deleted_at FROM users WHERE id = $1", [input.userId],
    );
    if (!user.rows[0] || !user.rows[0].is_active || user.rows[0].deleted_at) throw new Error("This account is inactive or unavailable.");
    const role = await client.query<{ id: string }>("SELECT id FROM roles WHERE name = $1", ["COMMITTEE_MEMBER"]);
    const pending = await client.query<{ id: string }>("SELECT id FROM roles WHERE name = $1", ["COMMITTEE_PENDING"]);
    if (!role.rows[0] || !pending.rows[0]) throw new Error("Committee roles are not installed. Apply migration 0019 first.");
    if (input.decision === "APPROVED") {
      await client.query("INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [input.userId, role.rows[0].id]);
    } else {
      await client.query("DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2", [input.userId, role.rows[0].id]);
      const unassigned = await client.query<{ id: string }>(
        "UPDATE committee_tickets SET assigned_to = NULL, updated_at = NOW() WHERE assigned_to = $1 RETURNING id",
        [input.userId],
      );
      for (const ticket of unassigned.rows) {
        await client.query(
          `INSERT INTO committee_ticket_activity (ticket_id, actor_id, event_type, message)
           VALUES ($1, $2, 'ASSIGNED', 'Ticket unassigned because committee access was rejected.')`,
          [ticket.id, input.adminId],
        );
      }
    }
    await client.query("DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2", [input.userId, pending.rows[0].id]);
    await client.query(
      "UPDATE committee_applications SET status = $2, reviewed_by = $3, reviewed_at = NOW(), updated_at = NOW() WHERE user_id = $1",
      [input.userId, input.decision, input.adminId],
    );
    return { user_id: input.userId, status: input.decision };
  });
}

export async function updateCommitteeRole(userId: string, committeeRole: string) {
  const result = await query<CommitteeRecord>(
    `UPDATE committee_applications SET committee_role = $2, updated_at = NOW()
     WHERE user_id = $1 AND status = 'APPROVED' RETURNING user_id, committee_role, status, created_at, reviewed_at`,
    [userId, committeeRole],
  );
  if (!result.rows[0]) throw new Error("Approved committee member not found.");
  return result.rows[0];
}

export async function revokeCommitteeMember(input: { adminId: string; userId: string }) {
  return transaction(async (client) => {
    const role = await client.query<{ id: string }>("SELECT id FROM roles WHERE name = $1", ["COMMITTEE_MEMBER"]);
    const pending = await client.query<{ id: string }>("SELECT id FROM roles WHERE name = $1", ["COMMITTEE_PENDING"]);
    if (role.rows[0]) await client.query("DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2", [input.userId, role.rows[0].id]);
    if (pending.rows[0]) await client.query("DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2", [input.userId, pending.rows[0].id]);
    const unassigned = await client.query<{ id: string }>(
      "UPDATE committee_tickets SET assigned_to = NULL, updated_at = NOW() WHERE assigned_to = $1 RETURNING id",
      [input.userId],
    );
    for (const ticket of unassigned.rows) {
      await client.query(
        `INSERT INTO committee_ticket_activity (ticket_id, actor_id, event_type, message)
         VALUES ($1, $2, 'ASSIGNED', 'Ticket unassigned because committee access was revoked.')`,
        [ticket.id, input.adminId],
      );
    }
    const result = await client.query(
      `UPDATE committee_applications SET status = 'REJECTED', reviewed_by = $2, reviewed_at = NOW(), updated_at = NOW()
       WHERE user_id = $1 AND status = 'APPROVED'`, [input.userId, input.adminId],
    );
    if (!result.rowCount) throw new Error("Approved committee member not found.");
    return { user_id: input.userId, status: "REJECTED" };
  });
}
