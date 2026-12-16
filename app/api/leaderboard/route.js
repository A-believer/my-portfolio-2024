import { NextResponse } from "next/server";
import {
  createLeaderboardEntry,
  listLeaderboard,
  StorageConfigError,
} from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { entries, storage } = await listLeaderboard(15);
    return NextResponse.json(
      { entries, storage },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error) {
    if (error instanceof StorageConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/leaderboard GET]", error);
    return NextResponse.json(
      { error: "Unable to load leaderboard right now." },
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

    const playerName = String(body?.playerName ?? "").trim();
    const score = Number(body?.score);
    const wave = body?.wave === undefined ? 1 : Number(body.wave);
    const elementsBlasted =
      body?.elementsBlasted === undefined ? 0 : Number(body.elementsBlasted);

    if (playerName.length < 1 || playerName.length > 24) {
      return NextResponse.json(
        { error: "Please enter a player name between 1 and 24 characters." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(score) || score < 1 || score > 99999999) {
      return NextResponse.json(
        { error: "Score must be an integer between 1 and 99999999." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(wave) || wave < 1 || wave > 999) {
      return NextResponse.json(
        { error: "Wave must be an integer between 1 and 999." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(elementsBlasted) ||
      elementsBlasted < 0 ||
      elementsBlasted > 9999
    ) {
      return NextResponse.json(
        { error: "Elements blasted must be an integer between 0 and 9999." },
        { status: 400 }
      );
    }

    const result = await createLeaderboardEntry({
      playerName,
      score,
      wave,
      elementsBlasted,
    });

    return NextResponse.json(
      {
        ok: true,
        entry: result.entry,
        rank: result.rank,
        entries: result.entries,
        storage: result.storage,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof StorageConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/leaderboard POST]", error);
    return NextResponse.json(
      { error: "Unable to save score right now." },
      { status: 500 }
    );
  }
}
