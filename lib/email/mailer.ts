import nodemailer, { type SendMailOptions } from "nodemailer";

type TransactionalMail = Omit<SendMailOptions, "from">;

export function createMailTransporter() {
  const host = process.env.SMTP_HOST || process.env.MAIL_HOST;
  const port = Number(process.env.SMTP_PORT || process.env.MAIL_PORT || 587);
  const secureSetting = process.env.SMTP_SECURE || process.env.MAIL_SECURE;
  const secure = secureSetting ? secureSetting === "true" : port === 465;
  const user = process.env.SMTP_USER || process.env.MAIL_USER;
  const pass = process.env.SMTP_PASSWORD || process.env.MAIL_APP_PASSWORD;

  if (!host || !user || !pass) {
    throw new Error("Mail provider is not configured. Set SMTP_* or MAIL_* credentials.");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Mail provider port is invalid.");
  }

  const from = process.env.SMTP_FROM || process.env.MAIL_FROM || `Photographic Society RUET <${user}>`;
  return {
    transporter: nodemailer.createTransport({
      host,
      port,
      secure,
      requireTLS: !secure,
      auth: { user, pass },
      tls: { minVersion: "TLSv1.2" },
    }),
    from,
  };
}

/** Send transactional mail with consistent sender identity and auto-response headers. */
export async function sendTransactionalMail(message: TransactionalMail) {
  const { transporter, from } = createMailTransporter();
  const replyTo = process.env.MAIL_REPLY_TO || undefined;
  const info = await transporter.sendMail({
    ...message,
    from,
    ...(replyTo ? { replyTo } : {}),
    headers: {
      "Auto-Submitted": "auto-generated",
      "X-Auto-Response-Suppress": "All",
      ...(message.headers && !Array.isArray(message.headers) ? message.headers : {}),
    },
  });
  return { messageId: info.messageId };
}
