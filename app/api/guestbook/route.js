import { NextResponse } from "next/server";
import {
  createGuestbookEntry,
  listGuestbookEntries,
  StorageConfigError,
} from "../../../lib/db";
import {
  assertMailConfigured,
  escapeHtml,
  MailConfigError,
  sendNotificationEmail,
} from "../../../lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  try {
    const { entries, storage } = await listGuestbookEntries(100);
    return NextResponse.json(
      { entries, count: entries.length, storage },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    if (error instanceof StorageConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/guestbook GET]", error);
    return NextResponse.json(
      { error: "Unable to load guestbook entries right now." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const website = String(body?.website ?? "").trim();
    if (website) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim();
    const comment = String(body?.comment ?? "").trim();

    if (name.length < 1 || name.length > 80) {
      return NextResponse.json(
        { error: "Please enter a name between 1 and 80 characters." },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (comment.length < 2 || comment.length > 400) {
      return NextResponse.json(
        { error: "Comment must be between 2 and 400 characters." },
        { status: 400 }
      );
    }

    assertMailConfigured();

    const { entry, storage } = await createGuestbookEntry({
      name,
      email,
      comment,
    });

    try {
      await sendNotificationEmail({
        subject: `[Portfolio Guestbook] New signature from ${name}`,
        replyTo: email,
        text: [
          "New guestbook signature on your portfolio:",
          "",
          `Name: ${name}`,
          `Email: ${email}`,
          `Comment: ${comment}`,
          `Time: ${new Date().toISOString()}`,
        ].join("\n"),
        html: `
          <div style="font-family: sans-serif; line-height: 1.6; color: #18181b;">
            <h2 style="margin: 0 0 12px;">New Guestbook Signature</h2>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Comment:</strong></p>
            <blockquote style="margin: 8px 0; padding: 10px 14px; border-left: 3px solid #d4d4d8; background: #f4f4f5;">
              ${escapeHtml(comment)}
            </blockquote>
          </div>
        `,
      });
    } catch (mailError) {
      if (mailError instanceof MailConfigError) {
        return NextResponse.json({ error: mailError.message }, { status: 503 });
      }
      console.error("[api/guestbook mail]", mailError);
      return NextResponse.json(
        {
          error:
            "Failed to send email via Gmail SMTP. Please check SMTP configuration or try again later.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { entry, storage, emailSent: true },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MailConfigError || error instanceof StorageConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/guestbook POST]", error);
    return NextResponse.json(
      { error: "Unable to sign the guestbook right now." },
      { status: 500 }
    );
  }
}
