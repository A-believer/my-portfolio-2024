import { NextResponse } from "next/server";
import { createContactMessage, StorageConfigError } from "../../../lib/db";
import {
  assertMailConfigured,
  escapeHtml,
  MailConfigError,
  sendNotificationEmail,
} from "../../../lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request) {
  try {
    const body = await request.json();
    const website = String(body?.website ?? "").trim();
    if (website) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim();
    const subject = String(body?.subject ?? "").trim();
    const message = String(body?.message ?? "").trim();

    if (name.length < 1 || name.length > 100) {
      return NextResponse.json(
        { error: "Please enter your name (1–100 characters)." },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (subject.length > 150) {
      return NextResponse.json(
        { error: "Subject must be 150 characters or fewer." },
        { status: 400 }
      );
    }

    if (message.length < 5 || message.length > 3000) {
      return NextResponse.json(
        { error: "Message must be between 5 and 3000 characters." },
        { status: 400 }
      );
    }

    assertMailConfigured();

    let id = null;
    let storage = "none";
    try {
      const saved = await createContactMessage({
        name,
        email,
        subject,
        message,
      });
      id = saved.id;
      storage = saved.storage;
    } catch (storageError) {
      if (storageError instanceof StorageConfigError) {
        console.warn("[api/contact storage]", storageError.message);
      } else {
        console.error("[api/contact storage]", storageError);
      }
    }

    let emailSent = true;
    try {
      await sendNotificationEmail({
        subject: subject
          ? `[Portfolio Contact] ${subject} — ${name}`
          : `[Portfolio Contact] New message from ${name}`,
        replyTo: email,
        text: [
          "New contact message from your portfolio:",
          "",
          `Name: ${name}`,
          `Email: ${email}`,
          subject ? `Subject: ${subject}` : null,
          "",
          "Message:",
          message,
        ]
          .filter((line) => line !== null)
          .join("\n"),
        html: `
          <div style="font-family: sans-serif; line-height: 1.6; color: #18181b;">
            <h2 style="margin: 0 0 12px;">New Portfolio Contact Message</h2>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            ${subject ? `<p><strong>Subject:</strong> ${escapeHtml(subject)}</p>` : ""}
            <p><strong>Message:</strong></p>
            <div style="margin: 8px 0; padding: 12px 14px; border: 1px solid #e4e4e7; border-radius: 6px; white-space: pre-wrap;">
              ${escapeHtml(message)}
            </div>
          </div>
        `,
      });
    } catch (mailError) {
      if (mailError instanceof MailConfigError) {
        return NextResponse.json({ error: mailError.message }, { status: 503 });
      }
      emailSent = false;
      console.error("[api/contact mail]", mailError);
      if (id === null) {
        return NextResponse.json(
          {
            error:
              "Failed to send email via Gmail SMTP. Please check SMTP configuration or try again later.",
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json(
      { ok: true, id, storage, emailSent },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MailConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/contact POST]", error);
    return NextResponse.json(
      { error: "Unable to send your message right now." },
      { status: 500 }
    );
  }
}
