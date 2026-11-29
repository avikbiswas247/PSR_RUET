"use server";

import { sendTransactionalMail } from "@/lib/email/mailer";
import { escapeEmailHtml, renderBrandedEmail } from "@/lib/email/template";

export async function sendParticipationDecisionEmail(input: {
  to: string;
  fullName: string;
  status: "ACCEPTED" | "DECLINED";
}) {
  const accepted = input.status === "ACCEPTED";
  const decision = accepted ? "accepted" : "not selected";
  const html = renderBrandedEmail({
    preheader: `Your PSR participation request has been ${decision}.`,
    eyebrow: "Participation request",
    title: accepted ? "Your request was accepted" : "An update on your request",
    bodyHtml: `<p style="margin:0;">Hello ${escapeEmailHtml(input.fullName)}, your participation request has been ${decision} by the PSR team.</p>`,
  });
  const text = [
    `Hello ${input.fullName},`,
    "",
    `Your participation request has been ${decision} by the PSR team.`,
    "",
    "Photographic Society RUET - Rajshahi, Bangladesh",
  ].join("\n");

  return sendTransactionalMail({
    to: input.to,
    subject: `PSR participation request update - ${accepted ? "accepted" : "not selected"}`,
    text,
    html,
  });
}
