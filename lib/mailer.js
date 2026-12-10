import nodemailer from "nodemailer";

const DEFAULT_RECIPIENT = "a.believer001@gmail.com";

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendNotificationEmail({ subject, text, html, replyTo }) {
  const recipient = process.env.NOTIFICATION_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (resendApiKey) {
    const from =
      process.env.EMAIL_FROM?.trim() ||
      "David Abolade Portfolio <onboarding@resend.dev>";

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: replyTo || undefined,
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Resend API error (${response.status}): ${detail}`);
    }

    return { sent: true, provider: "resend" };
  }

  if (smtpUser && smtpPass) {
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
      from: process.env.EMAIL_FROM?.trim() || `"Portfolio Bot" <${smtpUser}>`,
      to: recipient,
      replyTo: replyTo || undefined,
      subject,
      text,
      html,
    });

    return { sent: true, provider: "smtp" };
  }

  console.info("[mailer] Email credentials not configured; skipped notification.");
  return { sent: false, reason: "Email credentials not configured" };
}
