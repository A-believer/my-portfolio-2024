import nodemailer from "nodemailer";

const DEFAULT_RECIPIENT = "a.believer001@gmail.com";

export class MailConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "MailConfigError";
    this.code = "MAIL_CONFIG_MISSING";
  }
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function assertMailConfigured() {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  const missing = [];
  if (!smtpUser) missing.push("SMTP_USER");
  if (!smtpPass) missing.push("SMTP_PASS");

  if (missing.length > 0) {
    throw new MailConfigError(
      `Gmail SMTP is not configured. Missing required environment variables: ${missing.join(", ")}.`
    );
  }

  return { smtpUser, smtpPass };
}

export async function sendNotificationEmail({ subject, text, html, replyTo }) {
  const { smtpUser, smtpPass } = assertMailConfigured();
  const recipient = process.env.NOTIFICATION_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from:
      process.env.EMAIL_FROM?.trim() ||
      `"David Abolade Portfolio" <${smtpUser}>`,
    to: recipient,
    replyTo: replyTo || undefined,
    subject,
    text,
    html,
  });

  return { sent: true, provider: "gmail-smtp", recipient };
}
