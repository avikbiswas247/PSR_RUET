"use server";

import { sendTransactionalMail } from "@/lib/email/mailer";
import { escapeEmailHtml, renderBrandedEmail } from "@/lib/email/template";

export interface SendAdminOtpInput {
  to: string;
  userId: string;
  code: string;
  purpose: "email_verification" | "password_reset" | "login";
  expiresInMinutes: number;
  verificationUrl?: string;
}

export interface SendAdminInvitationInput {
  to: string;
  invitationUrl: string;
  invitedBy: string;
  expiresInHours: number;
}

export async function sendAdminOtpEmail(input: SendAdminOtpInput) {
  const purposeLabel = input.purpose === "email_verification"
    ? "Verify your email"
    : input.purpose === "login"
      ? "Verify your login"
      : "Reset your password";
  const code = escapeEmailHtml(input.code);
  const html = renderBrandedEmail({
    preheader: `${purposeLabel}. Your one-time code expires in ${input.expiresInMinutes} minutes.`,
    eyebrow: "Account security",
    title: purposeLabel,
    bodyHtml: `
      <p style="margin:0 0 18px;">Use this one-time code to continue:</p>
      <p style="display:inline-block;margin:0 0 20px;padding:12px 16px;border:1px solid #ebe6df;border-radius:6px;background:#f7f5f1;color:#211e1a;font-family:monospace;font-size:23px;font-weight:bold;letter-spacing:6px;">${code}</p>
      <p style="margin:0;">This code expires in <strong>${input.expiresInMinutes} minutes</strong> and can be used only once.</p>
    `,
    action: input.verificationUrl ? { label: "Continue securely", href: input.verificationUrl } : undefined,
    footerNote: "If you did not request this code, you can ignore this message. Your account remains secure.",
  });
  const text = [
    `PSR - ${purposeLabel}`,
    "",
    `Your one-time code is: ${input.code}`,
    `This code expires in ${input.expiresInMinutes} minutes and can be used only once.`,
    input.verificationUrl ? `Continue here: ${input.verificationUrl}` : "",
    "",
    "If you did not request this code, you can ignore this message.",
    "Photographic Society RUET - Rajshahi, Bangladesh",
  ].filter(Boolean).join("\n");

  return sendTransactionalMail({
    to: input.to,
    subject: `${purposeLabel} - PSR`,
    text,
    html,
  });
}

export async function sendAdminInvitationEmail(input: SendAdminInvitationInput) {
  const invitedBy = escapeEmailHtml(input.invitedBy);
  const html = renderBrandedEmail({
    preheader: "You have been invited to join the PSR administration team.",
    eyebrow: "Administrator invitation",
    title: "An invitation to join PSR",
    bodyHtml: `
      <p style="margin:0 0 16px;"><strong>${invitedBy}</strong> has invited you to become an administrator of the Photographic Society RUET.</p>
      <p style="margin:0;">This invitation expires in <strong>${input.expiresInHours} hours</strong> and can be used only once.</p>
    `,
    action: { label: "Accept invitation", href: input.invitationUrl },
  });
  const text = [
    "PSR - Administrator invitation",
    "",
    `${input.invitedBy} has invited you to become an administrator of the Photographic Society RUET.`,
    `Accept invitation: ${input.invitationUrl}`,
    `This invitation expires in ${input.expiresInHours} hours and can be used only once.`,
    "",
    "Photographic Society RUET - Rajshahi, Bangladesh",
  ].join("\n");

  return sendTransactionalMail({
    to: input.to,
    subject: "Administrator invitation - PSR",
    text,
    html,
  });
}
