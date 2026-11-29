"use server";

import { sendTransactionalMail } from "@/lib/email/mailer";
import { escapeEmailHtml, renderBrandedEmail } from "@/lib/email/template";

export interface SendBookingRequestEmailInput {
  to: string;
  photographerName: string;
  photographerTitle: string | null;
  clientName: string;
  clientEmail: string | null;
  bookingId: string;
  workspacePath?: "/photographer" | "/committee";
  bookingNumber: string;
  title: string;
  message: string;
  photographyType: string | null;
  location: string | null;
  date: string;
  startTime: string;
  endTime: string;
  budget: number | null;
}

function appBaseUrl() {
  const configuredUrl = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
  const vercelHost = process.env.VERCEL_URL;
  const value = configuredUrl || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Booking email application URL must use HTTP or HTTPS.");
  }
  return url;
}

function formattedDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-BD", {
    timeZone: "UTC",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export async function sendBookingRequestEmail(input: SendBookingRequestEmailInput) {
  const bookingUrl = new URL(
    `${input.workspacePath || "/photographer"}/bookings/${encodeURIComponent(input.bookingId)}`,
    appBaseUrl(),
  ).toString();
  const safe = {
    photographerName: escapeEmailHtml(input.photographerName),
    photographerTitle: input.photographerTitle ? escapeEmailHtml(input.photographerTitle) : "",
    clientName: escapeEmailHtml(input.clientName),
    clientEmail: input.clientEmail ? escapeEmailHtml(input.clientEmail) : "",
    bookingNumber: escapeEmailHtml(input.bookingNumber),
    title: escapeEmailHtml(input.title),
    message: escapeEmailHtml(input.message),
    photographyType: input.photographyType ? escapeEmailHtml(input.photographyType) : "Not specified",
    location: input.location ? escapeEmailHtml(input.location) : "To be arranged",
    date: escapeEmailHtml(formattedDate(input.date)),
    startTime: escapeEmailHtml(input.startTime),
    endTime: escapeEmailHtml(input.endTime),
    budget: input.budget == null ? "Not specified" : `BDT ${input.budget.toLocaleString("en-BD")}`,
  };

  const text = [
    `Hi ${input.photographerName},`,
    "",
    `${input.clientName} sent you a new photography booking request. It is pending your response.`,
    `Booking: ${input.bookingNumber}`,
    `Session: ${input.title}`,
    `Service: ${input.photographyType || "Not specified"}`,
    `Date: ${formattedDate(input.date)}`,
    `Time: ${input.startTime} - ${input.endTime}`,
    `Location: ${input.location || "To be arranged"}`,
    `Proposed budget: ${input.budget == null ? "Not specified" : `BDT ${input.budget.toLocaleString("en-BD")}`}`,
    `Client: ${input.clientName}${input.clientEmail ? ` (${input.clientEmail})` : ""}`,
    "",
    "Message from the client:",
    input.message,
    "",
    `Review this request and accept or decline it: ${bookingUrl}`,
  ].join("\n");

  const html = renderBrandedEmail({
    preheader: `${input.clientName} sent booking request ${input.bookingNumber}.`,
    eyebrow: "Booking request",
    title: `A new session request for ${input.photographerName}`,
    bodyHtml: `
      <p style="margin:0 0 20px;"><strong>${safe.clientName}</strong>${safe.clientEmail ? ` (${safe.clientEmail})` : ""} sent a booking request. It is waiting for your response.</p>
      ${safe.photographerTitle ? `<p style="margin:-10px 0 20px;color:#756e67;font-size:13px;">${safe.photographerTitle}</p>` : ""}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px;font-size:14px;">
        <tr><td style="padding:9px 0;border-bottom:1px solid #ebe6df;color:#756e67;">Booking</td><td style="padding:9px 0;border-bottom:1px solid #ebe6df;text-align:right;color:#211e1a;">${safe.bookingNumber}</td></tr>
        <tr><td style="padding:9px 0;border-bottom:1px solid #ebe6df;color:#756e67;">Session</td><td style="padding:9px 0;border-bottom:1px solid #ebe6df;text-align:right;color:#211e1a;">${safe.title}</td></tr>
        <tr><td style="padding:9px 0;border-bottom:1px solid #ebe6df;color:#756e67;">Service</td><td style="padding:9px 0;border-bottom:1px solid #ebe6df;text-align:right;color:#211e1a;">${safe.photographyType}</td></tr>
        <tr><td style="padding:9px 0;border-bottom:1px solid #ebe6df;color:#756e67;">Date and time</td><td style="padding:9px 0;border-bottom:1px solid #ebe6df;text-align:right;color:#211e1a;">${safe.date}<br>${safe.startTime} - ${safe.endTime}</td></tr>
        <tr><td style="padding:9px 0;border-bottom:1px solid #ebe6df;color:#756e67;">Location</td><td style="padding:9px 0;border-bottom:1px solid #ebe6df;text-align:right;color:#211e1a;">${safe.location}</td></tr>
        <tr><td style="padding:9px 0;color:#756e67;">Proposed budget</td><td style="padding:9px 0;text-align:right;color:#211e1a;">${safe.budget}</td></tr>
      </table>
      <div style="padding:15px;border:1px solid #ebe6df;border-radius:6px;background:#f7f5f1;white-space:pre-wrap;"><strong style="color:#211e1a;">Message from the client</strong><br>${safe.message}</div>
    `,
    action: { label: "Review booking request", href: bookingUrl },
    footerNote: "Open the request to view the client profile and accept or decline the booking.",
  });

  return sendTransactionalMail({
    to: input.to,
    subject: `New booking request ${input.bookingNumber} - PSR`,
    text,
    html,
  });
}
