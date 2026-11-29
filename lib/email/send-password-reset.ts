"use server";

import { sendTransactionalMail } from "@/lib/email/mailer";
import { renderBrandedEmail } from "@/lib/email/template";

export interface SendPasswordResetEmailInput {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export async function sendPasswordResetEmail(input: SendPasswordResetEmailInput) {
  const html = renderBrandedEmail({
    preheader: "Use the secure link to reset your PSR account password.",
    eyebrow: "Account security",
    title: "Reset your password",
    bodyHtml: `
      <p style="margin:0 0 14px;">A password reset was requested for your PSR account.</p>
      <p style="margin:0;">This link expires in <strong>${input.expiresInMinutes} minutes</strong> and can be used only once. If you did not request it, you can ignore this email.</p>
    `,
    action: { label: "Reset password", href: input.resetUrl },
    footerNote: "For your security, never share this link with anyone.",
  });
  const text = [
    "PSR - Reset your password",
    "",
    "A password reset was requested for your PSR account.",
    `Reset your password: ${input.resetUrl}`,
    `This link expires in ${input.expiresInMinutes} minutes and can be used only once.`,
    "If you did not request it, you can ignore this email.",
    "",
    "For your security, never share this link with anyone.",
    "Photographic Society RUET - Rajshahi, Bangladesh",
  ].join("\n");

  return sendTransactionalMail({
    to: input.to,
    subject: "Reset your PSR password",
    text,
    html,
  });
}
