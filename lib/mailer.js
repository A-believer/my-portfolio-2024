import nodemailer from "nodemailer";

const DEFAULT_RECIPIENT = "a.believer001@gmail.com";
const TRANSIENT_NETWORK_CODES = new Set([
  "ESOCKET",
  "ETIMEDOUT",
  "ENETUNREACH",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "EAI_AGAIN",
]);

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

function isTransientNetworkError(err) {
  if (!err) return false;
  if (TRANSIENT_NETWORK_CODES.has(err.code) || TRANSIENT_NETWORK_CODES.has(err.originalCode)) {
    return true;
  }
  if (err.name === "AggregateError" && Array.isArray(err.errors)) {
    return err.errors.some((inner) => isTransientNetworkError(inner));
  }
  return false;
}

export async function sendNotificationEmail({ subject, text, html, replyTo }) {
  const { smtpUser, smtpPass } = assertMailConfigured();
  const recipient = process.env.NOTIFICATION_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const primaryPort = Number(process.env.SMTP_PORT || 465);

  const attempts = [
    {
      port: primaryPort,
      secure: primaryPort === 465,
      requireTLS: primaryPort === 587,
    },
  ];

  if (host.toLowerCase() === "smtp.gmail.com") {
    if (primaryPort === 465) {
      attempts.push({ port: 587, secure: false, requireTLS: true });
    } else if (primaryPort === 587) {
      attempts.push({ port: 465, secure: true, requireTLS: false });
    }
  }

  const from =
    process.env.EMAIL_FROM?.trim() ||
    `"David Abolade Portfolio" <${smtpUser}>`;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    const transporter = nodemailer.createTransport({
      host,
      port: attempt.port,
      secure: attempt.secure,
      requireTLS: attempt.requireTLS,
      family: 4,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    try {
      await transporter.sendMail({
        from,
        to: recipient,
        replyTo: replyTo || undefined,
        subject,
        text,
        html,
      });

      return { sent: true, provider: "gmail-smtp", recipient, port: attempt.port };
    } catch (err) {
      const nextAttempt = attempts[i + 1];
      if (nextAttempt && isTransientNetworkError(err)) {
        console.warn(
          `[mailer] SMTP port ${attempt.port} failed (${err.code || err.message}), retrying on port ${nextAttempt.port}...`
        );
        continue;
      }
      throw err;
    }
  }
}
