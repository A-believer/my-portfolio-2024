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

export async function listLeaderboard(limit = 15) {
  const db = getFirestoreDb();
  if (db) {
    const snap = await db
      .collection("game_leaderboard")
      .orderBy("score", "desc")
      .limit(limit)
      .get();

    const raw = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        player_name: data.player_name ?? "",
        score: Number(data.score) || 0,
        wave: Number(data.wave) || 1,
        elements_blasted: Number(data.elements_blasted) || 0,
        created_at: toIsoString(data.created_at),
      };
    });

    const entries = sortLeaderboardItems(raw).slice(0, limit);
    return { entries, storage: "firestore" };
  }

  const items = await readLocalCollection("leaderboard");
  const entries = sortLeaderboardItems(items).slice(0, limit);

  return { entries, storage: "local-json" };
}

export async function createLeaderboardEntry({
  playerName,
  score,
  wave,
  elementsBlasted,
}) {
  const db = getFirestoreDb();
  if (db) {
    const now = Timestamp.now();
    const docRef = await db.collection("game_leaderboard").add({
      player_name: playerName,
      score,
      wave,
      elements_blasted: elementsBlasted,
      created_at: now,
    });

    const entry = {
      id: docRef.id,
      player_name: playerName,
      score,
      wave,
      elements_blasted: elementsBlasted,
      created_at: now.toDate().toISOString(),
    };

    const [aboveCountSnap, sameScoreSnap] = await Promise.all([
      db.collection("game_leaderboard").where("score", ">", score).count().get(),
      db.collection("game_leaderboard").where("score", "==", score).get(),
    ]);

    const aboveCount = aboveCountSnap.data().count ?? 0;
    const myMs = now.toDate().getTime();
    let earlierSameScore = 0;
    for (const doc of sameScoreSnap.docs) {
      if (doc.id === docRef.id) continue;
      const otherMs = new Date(toIsoString(doc.data().created_at)).getTime();
      if (otherMs < myMs || (otherMs === myMs && doc.id < docRef.id)) {
        earlierSameScore += 1;
      }
    }

    const rank = aboveCount + earlierSameScore + 1;
    const { entries } = await listLeaderboard(15);
    return { entry, rank, entries, storage: "firestore" };
  }

  const items = await readLocalCollection("leaderboard");
  const nextId =
    items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const created_at = new Date().toISOString();
  const record = {
    id: nextId,
    player_name: playerName,
    score,
    wave,
    elements_blasted: elementsBlasted,
    created_at,
  };
  items.push(record);
  const storage = await writeLocalCollection("leaderboard", items);

  const sorted = sortLeaderboardItems(items);
  const rank = sorted.findIndex((item) => item.id === record.id) + 1;

  return {
    entry: record,
    rank,
    entries: sorted.slice(0, 15),
    storage,
  };
}
