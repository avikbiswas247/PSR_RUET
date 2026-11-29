import * as ApplicationRepo from "@/lib/repositories/membership-application.repository";
import * as MembershipRepo from "@/lib/repositories/membership.repository";
import * as SiteSettingService from "@/lib/services/site-setting.service";
import { createMailTransporter } from "@/lib/email/mailer";
import { transaction } from "@/lib/db";

const MEMBERSHIP_PAYMENT_SETTING = "membership_payment";

export class MembershipServiceError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "MembershipServiceError";
  }
}

export type MembershipPaymentSettings = { joiningFee: number; bkashNumber: string };

export async function getMembershipPaymentSettings(): Promise<MembershipPaymentSettings> {
  const setting = await SiteSettingService.getSettingByKey(MEMBERSHIP_PAYMENT_SETTING);
  const rawFee = Number(setting?.value?.joiningFee ?? 0);
  return {
    joiningFee: Number.isFinite(rawFee) && rawFee >= 0 ? rawFee : 0,
    bkashNumber: typeof setting?.value?.bkashNumber === "string" ? setting.value.bkashNumber : "",
  };
}

/** Route must verify ADMIN role before saving payment instructions. */
export async function saveMembershipPaymentSettings(input: MembershipPaymentSettings) {
  const joiningFee = Number(input.joiningFee);
  const bkashNumber = input.bkashNumber.trim();
  if (!Number.isFinite(joiningFee) || joiningFee < 0 || joiningFee > 10_000_000) {
    throw new MembershipServiceError("Enter a valid joining fee between ৳0 and ৳10,000,000.", "INVALID_PAYMENT_SETTINGS");
  }
  if (joiningFee > 0 && !bkashNumber) {
    throw new MembershipServiceError("Enter the bKash number applicants should pay.", "INVALID_PAYMENT_SETTINGS");
  }
  if (bkashNumber.length > 40) {
    throw new MembershipServiceError("The bKash number must be 40 characters or fewer.", "INVALID_PAYMENT_SETTINGS");
  }

  const normalized = { joiningFee: Number(joiningFee.toFixed(2)), bkashNumber };
  await SiteSettingService.saveSettingByKey({
    key: MEMBERSHIP_PAYMENT_SETTING,
    value: normalized,
    description: "Public membership application joining fee and bKash payment number.",
  });
  return normalized;
}

export async function submitMembershipApplication(input: {
  authenticatedUserId?: string | null;
  fullName: string;
  email: string;
  phone?: string | null;
  department?: string | null;
  academicYear?: string | null;
  motivation?: string | null;
  transactionNumber?: string | null;
}) {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const transactionNumber = input.transactionNumber?.trim() || null;
  if (fullName.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new MembershipServiceError("Valid name and email are required.", "INVALID_APPLICATION");
  }
  if (transactionNumber && transactionNumber.length > 100) {
    throw new MembershipServiceError("The bKash transaction number must be 100 characters or fewer.", "INVALID_APPLICATION");
  }

  const payment = await getMembershipPaymentSettings();
  if (payment.joiningFee > 0 && !transactionNumber) {
    throw new MembershipServiceError("Enter your bKash transaction number to submit the application.", "INVALID_TRANSACTION_NUMBER");
  }

  return ApplicationRepo.createMembershipApplication({
    user_id: input.authenticatedUserId ?? null,
    full_name: fullName,
    email,
    phone: input.phone?.trim() || null,
    department: input.department?.trim() || null,
    academic_year: input.academicYear?.trim() || null,
    motivation: input.motivation?.trim() || null,
    transaction_number: transactionNumber,
    status: "PENDING",
  });
}

function escapeHtml(value: string) {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

async function sendMembershipApprovalEmail(input: { to: string; fullName: string; memberCode: string }) {
  const { transporter, from } = createMailTransporter();
  const baseUrl = process.env.APP_BASE_URL || "https://psr-ruet.vercel.app";
  const safeName = escapeHtml(input.fullName);
  const safeCode = escapeHtml(input.memberCode);
  const html = `<!doctype html><html><body style="margin:0;padding:32px;background:#090909;color:#f4f1ed;font:16px Arial,sans-serif"><main style="max-width:600px;margin:0 auto;padding:32px;border:1px solid #333;border-radius:14px;background:#111110"><img src="${baseUrl}/psr-logo-dark.png" alt="PSR Photographic Society" style="width:220px;max-width:100%;height:auto"><h1 style="margin:28px 0 12px;color:#ff7417">Welcome to PSR</h1><p>Hello ${safeName},</p><p>Your membership application has been approved. We are glad to welcome you to the Photographic Society of RUET.</p><p>Your member code is <strong style="color:#ff7417">${safeCode}</strong>.</p><p style="color:#a29d97">Photographic Society RUET<br>Rajshahi · Bangladesh</p></main></body></html>`;
  await transporter.sendMail({
    from,
    to: input.to,
    subject: "Your PSR membership is approved",
    text: `Hello ${input.fullName},\n\nYour PSR membership application has been approved. Your member code is ${input.memberCode}.\n\nWelcome to the Photographic Society of RUET.`,
    html,
  });
}

/** Route must verify ADMIN role and pass the authenticated admin ID. */
export async function approveApplication(input: { applicationId: string; authenticatedAdminId: string; memberCode: string }) {
  const memberCode = input.memberCode.trim();
  if (!memberCode) throw new MembershipServiceError("Member code is required.", "INVALID_MEMBER_CODE");

  const approved = await transaction(async (client) => {
    const appResult = await client.query("SELECT * FROM membership_applications WHERE id = $1 FOR UPDATE", [input.applicationId]);
    const app = appResult.rows[0];
    if (!app) throw new MembershipServiceError("Application not found.", "NOT_FOUND");
    if (app.status !== "PENDING") throw new MembershipServiceError("Only pending applications can be approved.", "INVALID_STATUS");

    const userResult = app.user_id
      ? await client.query("SELECT id, is_active FROM users WHERE id = $1", [app.user_id])
      : await client.query("SELECT id, is_active FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1", [app.email]);
    const applicant = userResult.rows[0];
    if (!applicant) throw new MembershipServiceError("No account matches this applicant. Ask them to create an account with this email, then review the application again.", "USER_NOT_LINKED");
    if (!applicant.is_active) throw new MembershipServiceError("The applicant account is inactive. Reactivate it before approving membership.", "USER_INACTIVE");

    const roleResult = await client.query("SELECT id FROM roles WHERE name = 'MEMBER' LIMIT 1");
    const memberRole = roleResult.rows[0];
    if (!memberRole) throw new MembershipServiceError("The MEMBER role is not configured.", "ROLE_NOT_CONFIGURED");

    const membershipResult = await client.query(
      `INSERT INTO memberships (user_id, member_code, department, academic_year, status, joined_at)
       VALUES ($1, $2, $3, $4, 'ACTIVE', CURRENT_DATE) RETURNING *`,
      [applicant.id, memberCode, app.department, app.academic_year],
    );
    await client.query("INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT (user_id, role_id) DO NOTHING", [applicant.id, memberRole.id]);
    await client.query("UPDATE membership_applications SET user_id = $2, status = 'APPROVED', reviewed_by = $3, reviewed_at = NOW() WHERE id = $1", [app.id, applicant.id, input.authenticatedAdminId]);
    return { membership: membershipResult.rows[0], email: app.email, fullName: app.full_name };
  });

  let emailSent = false;
  try {
    await sendMembershipApprovalEmail({ to: approved.email, fullName: approved.fullName, memberCode });
    emailSent = true;
  } catch (error) {
    console.error("[Membership approval email] Could not notify applicant:", error);
  }
  return { ...approved.membership, emailSent };
}

export async function rejectApplication(input: { applicationId: string; authenticatedAdminId: string }) {
  const app = await ApplicationRepo.getMembershipApplicationById(input.applicationId);
  if (!app) throw new MembershipServiceError("Application not found.", "NOT_FOUND");
  if (app.status !== "PENDING") throw new MembershipServiceError("Only pending applications can be rejected.", "INVALID_STATUS");
  return ApplicationRepo.reviewMembershipApplication(app.id, input.authenticatedAdminId, "REJECTED");
}

export const getMembership = (id: string) => MembershipRepo.getMembershipById(id);
