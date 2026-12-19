import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import fs from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data");
const FILES = {
  guestbook: path.join(DATA_DIR, "guestbook.json"),
  contacts: path.join(DATA_DIR, "contacts.json"),
  ideas: path.join(DATA_DIR, "ideas.json"),
  leaderboard: path.join(DATA_DIR, "leaderboard.json"),
};

const memoryStore = {
  guestbook: [],
  contacts: [],
  ideas: [],
  leaderboard: [],
};

let warnedDevFallback = false;

export class StorageConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "StorageConfigError";
    this.code = "STORAGE_CONFIG_MISSING";
  }
}

function isProductionEnv() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
}

function normalizePrivateKey(value) {
  let key = String(value ?? "").trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n");
}

function getFirebaseCredentials() {
  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (serviceAccountRaw) {
    let parsed;
    try {
      parsed = JSON.parse(serviceAccountRaw);
    } catch {
      throw new StorageConfigError(
        "FIREBASE_SERVICE_ACCOUNT_KEY is not valid JSON."
      );
    }

    if (
      !parsed?.project_id ||
      !parsed?.client_email ||
      !parsed?.private_key
    ) {
      throw new StorageConfigError(
        "FIREBASE_SERVICE_ACCOUNT_KEY must include project_id, client_email, and private_key."
      );
    }

    return {
      projectId: String(parsed.project_id).trim(),
      clientEmail: String(parsed.client_email).trim(),
      privateKey: normalizePrivateKey(parsed.private_key),
    };
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

function getFirestoreDb({ requiredInProduction = true } = {}) {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getFirestore(existingApps[0]);
  }

  const credentials = getFirebaseCredentials();
  if (!credentials) {
    if (isProductionEnv() && requiredInProduction) {
      throw new StorageConfigError(
        "Firebase Firestore is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_KEY)."
      );
    }

    if (!warnedDevFallback) {
      warnedDevFallback = true;
      console.warn(
        "[db] Firebase credentials not configured; using local .data/*.json fallback in development."
      );
    }
    return null;
  }

  const app = initializeApp({
    credential: cert(credentials),
  });
  return getFirestore(app);
}

function toIsoString(val) {
  if (!val) return "";
  if (typeof val.toDate === "function") {
    return val.toDate().toISOString();
  }
  if (val instanceof Date) {
    return val.toISOString();
  }
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? String(val) : parsed.toISOString();
}

async function readLocalCollection(key) {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ FILES[key], "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err?.code === "ENOENT") {
      return [...memoryStore[key]];
    }
    return [...memoryStore[key]];
  }
}

async function writeLocalCollection(key, items) {
  memoryStore[key] = items;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      /*turbopackIgnore: true*/ FILES[key],
      JSON.stringify(items, null, 2),
      "utf8"
    );
    return "local-json";
  } catch {
    return "memory";
  }
}

export async function listGuestbookEntries(limit = 100) {
  const db = getFirestoreDb();
  if (db) {
    const snap = await db
      .collection("guestbook_entries")
      .orderBy("created_at", "desc")
      .limit(limit)
      .get();

    const entries = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name ?? "",
        comment: data.comment ?? "",
        created_at: toIsoString(data.created_at),
      };
    });

    return { entries, storage: "firestore" };
  }

  const items = await readLocalCollection("guestbook");
  const entries = items
    .slice()
    .sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at) ||
        String(b.id).localeCompare(String(a.id))
    )
    .slice(0, limit)
    .map(({ id, name, comment, created_at }) => ({
      id,
      name,
      comment,
      created_at,
    }));

  return { entries, storage: "local-json" };
}

export async function createGuestbookEntry({ name, email, comment }) {
  const db = getFirestoreDb();
  if (db) {
    const now = Timestamp.now();
    const docRef = await db.collection("guestbook_entries").add({
      name,
      email,
      comment,
      created_at: now,
    });

    return {
      entry: {
        id: docRef.id,
        name,
        comment,
        created_at: now.toDate().toISOString(),
      },
      storage: "firestore",
    };
  }

  const items = await readLocalCollection("guestbook");
  const nextId =
    items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const created_at = new Date().toISOString();
  const record = { id: nextId, name, email, comment, created_at };
  items.push(record);
  const storage = await writeLocalCollection("guestbook", items);

  return {
    entry: {
      id: record.id,
      name: record.name,
      comment: record.comment,
      created_at,
    },
    storage,
  };
}

export async function createContactMessage({ name, email, subject, message }) {
  const db = getFirestoreDb();
  if (db) {
    const now = Timestamp.now();
    const docRef = await db.collection("contact_messages").add({
      name,
      email,
      subject: subject || "",
      message,
      created_at: now,
    });
    return {
      id: docRef.id,
      created_at: now.toDate().toISOString(),
      storage: "firestore",
    };
  }

  const items = await readLocalCollection("contacts");
  const nextId =
    items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const created_at = new Date().toISOString();
  const record = {
    id: nextId,
    name,
    email,
    subject: subject || "",
    message,
    created_at,
  };
  items.push(record);
  const storage = await writeLocalCollection("contacts", items);

  return { id: record.id, created_at, storage };
}

export async function getIdeaStats() {
  const db = getFirestoreDb();
  if (db) {
    const countSnap = await db.collection("idea_submissions").count().get();
    return {
      totalSubmitted: countSnap.data().count ?? 0,
      storage: "firestore",
    };
  }

  const items = await readLocalCollection("ideas");
  return {
    totalSubmitted: items.length,
    storage: "local-json",
  };
}

export async function createIdeaSubmission({
  category,
  title,
  idea,
  name,
  email,
  phone,
  allowContact,
}) {
  const db = getFirestoreDb();
  if (db) {
    const now = Timestamp.now();
    const docRef = await db.collection("idea_submissions").add({
      category,
      title,
      idea,
      name,
      email,
      phone: phone || "",
      allow_contact: Boolean(allowContact),
      created_at: now,
    });
    const countSnap = await db.collection("idea_submissions").count().get();
    return {
      id: docRef.id,
      created_at: now.toDate().toISOString(),
      totalSubmitted: countSnap.data().count ?? 1,
      storage: "firestore",
    };
  }

  const items = await readLocalCollection("ideas");
  const nextId =
    items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const created_at = new Date().toISOString();
  const record = {
    id: nextId,
    category,
    title,
    idea,
    name,
    email,
    phone: phone || "",
    allowContact: Boolean(allowContact),
    created_at,
  };
  items.push(record);
  const storage = await writeLocalCollection("ideas", items);

  return {
    id: record.id,
    created_at,
    totalSubmitted: items.length,
    storage,
  };
}

function sortLeaderboardItems(items) {
  return items.slice().sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const timeDiff = new Date(a.created_at) - new Date(b.created_at);
    if (timeDiff !== 0) return timeDiff;
    return String(a.id).localeCompare(String(b.id));
  });
}

function toPublicLeaderboardEntry(raw, idOverride = null) {
  return {
    id: idOverride ?? raw.id,
    player_name: raw.player_name ?? "",
    score: Number(raw.score) || 0,
    wave: Number(raw.wave) || 1,
    elements_blasted: Number(raw.elements_blasted) || 0,
    device_type: raw.device_type || raw.device_info?.deviceType || "",
    created_at: toIsoString(raw.created_at),
  };
}

async function computeFirestoreRank(db, docId, score, createdAtIso) {
  const [aboveCountSnap, sameScoreSnap] = await Promise.all([
    db.collection("game_leaderboard").where("score", ">", score).count().get(),
    db.collection("game_leaderboard").where("score", "==", score).get(),
  ]);

  const aboveCount = aboveCountSnap.data().count ?? 0;
  const myMs = new Date(createdAtIso).getTime();
  let earlierSameScore = 0;
  for (const doc of sameScoreSnap.docs) {
    if (doc.id === docId) continue;
    const otherMs = new Date(toIsoString(doc.data().created_at)).getTime();
    if (otherMs < myMs || (otherMs === myMs && doc.id < docId)) {
      earlierSameScore += 1;
    }
  }

  return aboveCount + earlierSameScore + 1;
}

export async function listLeaderboard(limit = 15) {
  const db = getFirestoreDb();
  if (db) {
    const snap = await db
      .collection("game_leaderboard")
      .orderBy("score", "desc")
      .limit(limit)
      .get();

    const raw = snap.docs.map((doc) => toPublicLeaderboardEntry(doc.data(), doc.id));
    const entries = sortLeaderboardItems(raw).slice(0, limit);
    return { entries, storage: "firestore" };
  }

  const items = await readLocalCollection("leaderboard");
  const entries = sortLeaderboardItems(items)
    .slice(0, limit)
    .map((item) => toPublicLeaderboardEntry(item));

  return { entries, storage: "local-json" };
}

export async function findDeviceLeaderboardEntry({
  deviceId = "",
  deviceFingerprint = "",
} = {}) {
  const cleanDeviceId = String(deviceId || "").trim();
  const cleanFingerprint = String(deviceFingerprint || "").trim();
  if (!cleanDeviceId && !cleanFingerprint) return null;

  const db = getFirestoreDb();
  if (db) {
    let matchedDoc = null;
    if (cleanDeviceId) {
      const snap = await db
        .collection("game_leaderboard")
        .where("device_id", "==", cleanDeviceId)
        .limit(1)
        .get();
      if (!snap.empty) {
        matchedDoc = snap.docs[0];
      }
    }

    if (!matchedDoc) return null;
    const entry = toPublicLeaderboardEntry(matchedDoc.data(), matchedDoc.id);
    const rank = await computeFirestoreRank(
      db,
      matchedDoc.id,
      entry.score,
      entry.created_at
    );
    return { entry, rank };
  }

  const items = await readLocalCollection("leaderboard");
  const sorted = sortLeaderboardItems(items);
  const idx = cleanDeviceId
    ? sorted.findIndex((item) => item.device_id === cleanDeviceId)
    : -1;
  if (idx === -1) return null;
  return {
    entry: toPublicLeaderboardEntry(sorted[idx]),
    rank: idx + 1,
  };
}

export async function upsertLeaderboardEntry({
  playerName,
  score,
  wave,
  elementsBlasted,
  deviceId = "",
  deviceFingerprint = "",
  deviceInfo = null,
}) {
  const cleanDeviceId = String(deviceId || "").trim();
  const cleanFingerprint = String(deviceFingerprint || "").trim();
  const playerNameLower = String(playerName || "").trim().toLowerCase();
  const deviceType = String(deviceInfo?.deviceType || "").trim();
  const safeDeviceInfo = deviceInfo
    ? {
        deviceType,
        os: String(deviceInfo.os || "").slice(0, 32),
        browser: String(deviceInfo.browser || "").slice(0, 32),
        screen: String(deviceInfo.screen || "").slice(0, 24),
        timezone: String(deviceInfo.timezone || "").slice(0, 64),
      }
    : null;

  const db = getFirestoreDb();
  if (db) {
    const col = db.collection("game_leaderboard");
    const now = Timestamp.now();
    const nowIso = now.toDate().toISOString();

    let existingDoc = null;
    let matchedByFingerprint = false;

    if (cleanDeviceId) {
      const byDeviceSnap = await col
        .where("device_id", "==", cleanDeviceId)
        .limit(1)
        .get();
      if (!byDeviceSnap.empty) {
        existingDoc = byDeviceSnap.docs[0];
      }
    }

    if (!existingDoc && cleanFingerprint) {
      const byFpSnap = await col
        .where("device_fingerprint", "==", cleanFingerprint)
        .limit(20)
        .get();
      for (const doc of byFpSnap.docs) {
        const data = doc.data();
        const storedLower = String(
          data.player_name_lower || data.player_name || ""
        )
          .trim()
          .toLowerCase();
        if (storedLower && storedLower === playerNameLower) {
          existingDoc = doc;
          matchedByFingerprint = true;
          break;
        }
      }
    }

    if (existingDoc) {
      const existingData = existingDoc.data();
      const previousBest = Number(existingData.score) || 0;

      if (score > previousBest) {
        const updatePayload = {
          player_name: playerName,
          player_name_lower: playerNameLower,
          score,
          wave,
          elements_blasted: elementsBlasted,
          device_id: cleanDeviceId || existingData.device_id || "",
          device_fingerprint:
            cleanFingerprint || existingData.device_fingerprint || "",
          device_type: deviceType || existingData.device_type || "",
          device_info: safeDeviceInfo || existingData.device_info || null,
          updated_at: now,
        };
        await existingDoc.ref.update(updatePayload);

        const entry = toPublicLeaderboardEntry(
          { ...existingData, ...updatePayload },
          existingDoc.id
        );
        const rank = await computeFirestoreRank(
          db,
          existingDoc.id,
          entry.score,
          entry.created_at
        );
        const { entries } = await listLeaderboard(15);
        return {
          entry,
          rank,
          entries,
          storage: "firestore",
          status: "updated",
          improved: true,
          previousBest,
        };
      }

      if (matchedByFingerprint && cleanDeviceId && !existingData.device_id) {
        await existingDoc.ref.update({
          device_id: cleanDeviceId,
          updated_at: now,
        });
      }

      const entry = toPublicLeaderboardEntry(existingData, existingDoc.id);
      const rank = await computeFirestoreRank(
        db,
        existingDoc.id,
        entry.score,
        entry.created_at
      );
      const { entries } = await listLeaderboard(15);
      return {
        entry,
        rank,
        entries,
        storage: "firestore",
        status: "kept_best",
        improved: false,
        previousBest,
      };
    }

    const docRef = await col.add({
      player_name: playerName,
      player_name_lower: playerNameLower,
      score,
      wave,
      elements_blasted: elementsBlasted,
      device_id: cleanDeviceId,
      device_fingerprint: cleanFingerprint,
      device_type: deviceType,
      device_info: safeDeviceInfo,
      created_at: now,
      updated_at: now,
    });

    const entry = toPublicLeaderboardEntry(
      {
        player_name: playerName,
        score,
        wave,
        elements_blasted: elementsBlasted,
        device_type: deviceType,
        created_at: nowIso,
      },
      docRef.id
    );
    const rank = await computeFirestoreRank(db, docRef.id, score, nowIso);
    const { entries } = await listLeaderboard(15);
    return {
      entry,
      rank,
      entries,
      storage: "firestore",
      status: "created",
      improved: true,
      previousBest: 0,
    };
  }

  const items = await readLocalCollection("leaderboard");
  const nowIso = new Date().toISOString();

  let existingIdx = cleanDeviceId
    ? items.findIndex((item) => item.device_id === cleanDeviceId)
    : -1;
  let matchedByFingerprint = false;

  if (existingIdx === -1 && cleanFingerprint) {
    existingIdx = items.findIndex((item) => {
      if (item.device_fingerprint !== cleanFingerprint) return false;
      const storedLower = String(
        item.player_name_lower || item.player_name || ""
      )
        .trim()
        .toLowerCase();
      return storedLower && storedLower === playerNameLower;
    });
    if (existingIdx !== -1) matchedByFingerprint = true;
  }

  if (existingIdx !== -1) {
    const existing = items[existingIdx];
    const previousBest = Number(existing.score) || 0;

    if (score > previousBest) {
      items[existingIdx] = {
        ...existing,
        player_name: playerName,
        player_name_lower: playerNameLower,
        score,
        wave,
        elements_blasted: elementsBlasted,
        device_id: cleanDeviceId || existing.device_id || "",
        device_fingerprint:
          cleanFingerprint || existing.device_fingerprint || "",
        device_type: deviceType || existing.device_type || "",
        device_info: safeDeviceInfo || existing.device_info || null,
        updated_at: nowIso,
      };
      const storage = await writeLocalCollection("leaderboard", items);
      const sorted = sortLeaderboardItems(items);
      const rank = sorted.findIndex((item) => item.id === existing.id) + 1;
      return {
        entry: toPublicLeaderboardEntry(items[existingIdx]),
        rank,
        entries: sorted.slice(0, 15).map((item) => toPublicLeaderboardEntry(item)),
        storage,
        status: "updated",
        improved: true,
        previousBest,
      };
    }

    let storage = "local-json";
    if (matchedByFingerprint && cleanDeviceId && !existing.device_id) {
      items[existingIdx] = {
        ...existing,
        device_id: cleanDeviceId,
        updated_at: nowIso,
      };
      storage = await writeLocalCollection("leaderboard", items);
    }

    const sorted = sortLeaderboardItems(items);
    const rank = sorted.findIndex((item) => item.id === existing.id) + 1;
    return {
      entry: toPublicLeaderboardEntry(items[existingIdx]),
      rank,
      entries: sorted.slice(0, 15).map((item) => toPublicLeaderboardEntry(item)),
      storage,
      status: "kept_best",
      improved: false,
      previousBest,
    };
  }

  const nextId =
    items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const record = {
    id: nextId,
    player_name: playerName,
    player_name_lower: playerNameLower,
    score,
    wave,
    elements_blasted: elementsBlasted,
    device_id: cleanDeviceId,
    device_fingerprint: cleanFingerprint,
    device_type: deviceType,
    device_info: safeDeviceInfo,
    created_at: nowIso,
    updated_at: nowIso,
  };
  items.push(record);
  const storage = await writeLocalCollection("leaderboard", items);

  const sorted = sortLeaderboardItems(items);
  const rank = sorted.findIndex((item) => item.id === record.id) + 1;

  return {
    entry: toPublicLeaderboardEntry(record),
    rank,
    entries: sorted.slice(0, 15).map((item) => toPublicLeaderboardEntry(item)),
    storage,
    status: "created",
    improved: true,
    previousBest: 0,
  };
}

export const createLeaderboardEntry = upsertLeaderboardEntry;
