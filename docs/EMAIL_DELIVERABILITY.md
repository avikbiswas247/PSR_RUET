# Transactional email delivery

All application-generated mail uses the same PSR sender, reusable HTML frame, plain-text alternative, and automatic-message headers. Mail is sent over authenticated SMTP with TLS.

Inbox placement cannot be guaranteed by application code. The SMTP account and sender domain also need a good reputation and valid authentication.

## Production setup

1. Set `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, and `MAIL_APP_PASSWORD` in the production environment. Use the credentials supplied by the mail provider.
2. Set `MAIL_FROM` to the authenticated mailbox or a sender alias verified with that provider. For a custom domain, use an address on that domain.
3. Set `APP_BASE_URL` to the canonical production HTTPS origin so security and booking links use the correct host.
4. Publish the provider's SPF and DKIM DNS records for the sending domain. Do not publish multiple SPF records; merge authorized senders into one record as the provider documents.
5. Publish a DMARC TXT record at `_dmarc.<sending-domain>`. Start with the provider's recommended monitoring policy and reporting mailbox, review alignment reports, then strengthen the policy when all legitimate senders pass.
6. Send test messages to major mailbox providers and inspect the original message headers for SPF, DKIM, and DMARC passes. Monitor provider bounce and complaint reports and remove invalid or opted-out addresses.

The app now supplies both HTML and plain-text bodies, consistent transactional subjects and sender identity, and a verified-sender-friendly `From` default. These measures reduce common delivery problems, but only the mail provider and domain owner can complete sender verification and DNS authentication.
