import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  findDeviceLeaderboardEntry,
  listLeaderboard,
  StorageConfigError,
  upsertLeaderboardEntry,
} from "../../../lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEVICE_COOKIE_NAME = "asteroids_device_id";
const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 * 2; // 2 years

function sanitizeDeviceId(raw) {
  const value = String(raw ?? "").trim();
  if (!value || value.length < 8 || value.length > 128) return "";
  if (!/^[a-zA-Z0-9_-]+$/.test(value)) return "";
  return value;
}

function sanitizeDeviceInfo(raw) {
  if (!raw || typeof raw !== "object") return null;
  const allowedTypes = new Set(["mobile", "tablet", "desktop"]);
  const rawType = String(raw.deviceType ?? "").trim().toLowerCase();
  return {
    deviceType: allowedTypes.has(rawType) ? rawType : "desktop",
    os: String(raw.os ?? "").trim().slice(0, 32),
    browser: String(raw.browser ?? "").trim().slice(0, 32),
    screen: String(raw.screen ?? "").trim().slice(0, 24),
    timezone: String(raw.timezone ?? "").trim().slice(0, 64),
    fingerprint: String(raw.fingerprint ?? "").trim().slice(0, 64),
  };
}

function computeDeviceFingerprint(clientFingerprint, userAgent) {
  const seed = `${clientFingerprint || ""}|${userAgent || ""}`;
  if (seed === "|") return "";
  return crypto.createHash("sha256").update(seed).digest("hex").slice(0, 32);
}

function attachDeviceCookie(response, deviceId) {
  if (!deviceId) return response;
  response.cookies.set(DEVICE_COOKIE_NAME, deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEVICE_COOKIE_MAX_AGE,
  });
  return response;
}

export async function GET(request) {
  try {
    const cookieDeviceId = sanitizeDeviceId(
      request.cookies?.get(DEVICE_COOKIE_NAME)?.value
    );
    const [{ entries, storage }, deviceMatch] = await Promise.all([
      listLeaderboard(15),
      cookieDeviceId
        ? findDeviceLeaderboardEntry({ deviceId: cookieDeviceId })
        : Promise.resolve(null),
    ]);

    return NextResponse.json(
      {
        entries,
        storage,
        deviceEntry: deviceMatch
          ? { ...deviceMatch.entry, rank: deviceMatch.rank }
          : null,
      },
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

    const cookieDeviceId = sanitizeDeviceId(
      request.cookies?.get(DEVICE_COOKIE_NAME)?.value
    );
    const bodyDeviceId = sanitizeDeviceId(body?.deviceId);
    const deviceId = cookieDeviceId || bodyDeviceId || crypto.randomUUID();

    const deviceInfo = sanitizeDeviceInfo(body?.deviceInfo);
    const userAgent = String(request.headers.get("user-agent") ?? "").slice(
      0,
      300
    );
    const deviceFingerprint = computeDeviceFingerprint(
      deviceInfo?.fingerprint || "",
      userAgent
    );

    const result = await upsertLeaderboardEntry({
      playerName,
      score,
      wave,
      elementsBlasted,
      deviceId,
      deviceFingerprint,
      deviceInfo,
    });

    const httpStatus = result.status === "created" ? 201 : 200;
    const response = NextResponse.json(
      {
        ok: true,
        entry: result.entry,
        rank: result.rank,
        entries: result.entries,
        storage: result.storage,
        status: result.status,
        improved: result.improved,
        previousBest: result.previousBest,
      },
      { status: httpStatus }
    );

    return attachDeviceCookie(response, deviceId);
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
