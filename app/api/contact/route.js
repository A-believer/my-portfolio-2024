import { NextResponse } from "next/server";
import { createContactMessage } from "../../../lib/db";
import { escapeHtml, sendNotificationEmail } from "../../../lib/mailer";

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

    const { id, storage } = await createContactMessage({
      name,
      email,
      subject,
      message,
    });

    let emailSent = false;
    try {
      const mailResult = await sendNotificationEmail({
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
      emailSent = Boolean(mailResult?.sent);
    } catch (mailError) {
      console.error("[api/contact mail]", mailError);
    }

    return NextResponse.json(
      { ok: true, id, storage, emailSent },
      { status: 201 }
    );
  } catch (error) {
    console.error("[api/contact POST]", error);
    return NextResponse.json(
      { error: "Unable to send your message right now." },
      { status: 500 }
    );
  }
}
