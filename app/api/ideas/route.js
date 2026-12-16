import { NextResponse } from "next/server";
import {
  createIdeaSubmission,
  getIdeaStats,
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
const VALID_CATEGORIES = new Set(["game", "software", "tool", "app", "other"]);

export async function GET() {
  try {
    const stats = await getIdeaStats();
    return NextResponse.json(stats, {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    if (error instanceof StorageConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/ideas GET]", error);
    return NextResponse.json(
      { error: "Unable to load idea stats." },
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

    const category = String(body?.category ?? "").trim().toLowerCase();
    const customCategory = String(body?.customCategory ?? "").trim();
    const title = String(body?.title ?? "").trim();
    const idea = String(body?.idea ?? "").trim();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim();
    const phone = String(body?.phone ?? "").trim();
    const allowContact = Boolean(body?.allowContact);

    if (!VALID_CATEGORIES.has(category)) {
      return NextResponse.json(
        { error: "Please choose an idea type: app, software, tool, game, or other." },
        { status: 400 }
      );
    }

    if (category === "other" && (customCategory.length < 2 || customCategory.length > 60)) {
      return NextResponse.json(
        { error: "Please specify what kind of idea it is (2–60 characters)." },
        { status: 400 }
      );
    }

    const resolvedCategory =
      category === "other" ? `Other: ${customCategory}` : category;

    if (title.length < 2 || title.length > 120) {
      return NextResponse.json(
        { error: "Idea title must be between 2 and 120 characters." },
        { status: 400 }
      );
    }

    if (idea.length < 10 || idea.length > 3000) {
      return NextResponse.json(
        { error: "Please describe your idea (10–3000 characters)." },
        { status: 400 }
      );
    }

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

    if (phone.length > 40) {
      return NextResponse.json(
        { error: "Phone number must be 40 characters or fewer." },
        { status: 400 }
      );
    }

    assertMailConfigured();

    let result = { id: null, totalSubmitted: null, storage: "none" };
    try {
      result = await createIdeaSubmission({
        category: resolvedCategory,
        title,
        idea,
        name,
        email,
        phone,
        allowContact,
      });
    } catch (storageError) {
      if (storageError instanceof StorageConfigError) {
        console.warn("[api/ideas storage]", storageError.message);
      } else {
        throw storageError;
      }
    }

    const headingSuffix = result.id ? ` (#${result.id})` : "";

    let emailSent = true;
    try {
      await sendNotificationEmail({
        subject: `[Portfolio Ideas] (${resolvedCategory}) ${title} — by ${name}`,
        replyTo: email,
        text: [
          "New idea submitted on your portfolio:",
          "",
          `Type: ${resolvedCategory}`,
          `Title: ${title}`,
          `Submitted By: ${name}`,
          `Email: ${email}`,
          `Phone: ${phone || "Not provided"}`,
          `Open to follow-up contact: ${allowContact ? "Yes" : "No"}`,
          "",
          "Idea Details:",
          idea,
        ].join("\n"),
        html: `
          <div style="font-family: sans-serif; line-height: 1.6; color: #18181b;">
            <h2 style="margin: 0 0 12px;">New Idea Submission${escapeHtml(headingSuffix)}</h2>
            <p><strong>Type:</strong> ${escapeHtml(resolvedCategory)}</p>
            <p><strong>Title:</strong> ${escapeHtml(title)}</p>
            <p><strong>Submitted By:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Phone:</strong> ${phone ? escapeHtml(phone) : "Not provided"}</p>
            <p><strong>Contact for further info:</strong> ${allowContact ? "Yes" : "No"}</p>
            <p><strong>Idea Description:</strong></p>
            <div style="margin: 8px 0; padding: 12px 14px; border: 1px solid #e4e4e7; border-radius: 6px; white-space: pre-wrap;">
              ${escapeHtml(idea)}
            </div>
          </div>
        `,
      });
    } catch (mailError) {
      if (mailError instanceof MailConfigError) {
        return NextResponse.json({ error: mailError.message }, { status: 503 });
      }
      emailSent = false;
      console.error("[api/ideas mail]", mailError);
      if (!result.id) {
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
      {
        ok: true,
        id: result.id,
        totalSubmitted: result.totalSubmitted,
        storage: result.storage,
        emailSent,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof MailConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/ideas POST]", error);
    return NextResponse.json(
      { error: "Unable to submit your idea right now." },
      { status: 500 }
    );
  }
}
