export function escapeEmailHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export interface BrandedEmailOptions {
  preheader: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  action?: { label: string; href: string };
  footerNote?: string;
}

/** A table-based, inline-styled frame that renders consistently across email clients. */
export function renderBrandedEmail(options: BrandedEmailOptions) {
  const preheader = escapeEmailHtml(options.preheader);
  const eyebrow = escapeEmailHtml(options.eyebrow);
  const title = escapeEmailHtml(options.title);
  const action = options.action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 22px;"><tr><td bgcolor="#e95d08" style="border-radius:6px;"><a href="${escapeEmailHtml(options.action.href)}" style="display:inline-block;padding:13px 20px;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;line-height:20px;text-decoration:none;">${escapeEmailHtml(options.action.label)}</a></td></tr></table>`
    : "";
  const footerNote = options.footerNote
    ? `<p style="margin:18px 0 0;color:#756e67;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;">${escapeEmailHtml(options.footerNote)}</p>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;padding:0;background-color:#f2f0ec;color:#211e1a;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:none!important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden;mso-hide:all;">${preheader}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f2f0ec" style="width:100%;background-color:#f2f0ec;">
      <tr><td align="center" style="padding:28px 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fffdfa" style="width:100%;max-width:600px;background-color:#fffdfa;border:1px solid #e6e1da;border-radius:10px;">
          <tr><td style="padding:25px 30px 20px;border-bottom:1px solid #ebe6df;">
            <p style="margin:0;color:#e95d08;font-size:11px;font-weight:bold;letter-spacing:2px;line-height:16px;text-transform:uppercase;">PSR</p>
            <p style="margin:4px 0 0;color:#756e67;font-size:11px;letter-spacing:1.2px;line-height:16px;text-transform:uppercase;">Photographic Society RUET</p>
          </td></tr>
          <tr><td style="padding:30px;">
            <p style="margin:0 0 9px;color:#e95d08;font-size:11px;font-weight:bold;letter-spacing:1.6px;line-height:16px;text-transform:uppercase;">${eyebrow}</p>
            <h1 style="margin:0 0 18px;color:#211e1a;font-size:25px;font-weight:700;letter-spacing:-0.4px;line-height:32px;">${title}</h1>
            <div style="color:#49443e;font-size:15px;line-height:24px;">${options.bodyHtml}</div>
            ${action}
            ${footerNote}
          </td></tr>
          <tr><td style="padding:17px 30px;border-top:1px solid #ebe6df;">
            <p style="margin:0;color:#8b847c;font-size:11px;line-height:17px;">Photographic Society RUET &middot; Rajshahi, Bangladesh</p>
            <p style="margin:5px 0 0;color:#a39c94;font-size:10px;line-height:15px;">This is an automated account or service message.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}
