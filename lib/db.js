import { neon } from "@neondatabase/serverless";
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

let tablesReadyPromise = null;

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

async function ensureTables(sql) {
  if (!tablesReadyPromise) {
    tablesReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS guestbook_entries (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          comment TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS contact_messages (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          subject TEXT,
          message TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS idea_submissions (
          id SERIAL PRIMARY KEY,
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          idea TEXT NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          allow_contact BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS game_leaderboard (
          id SERIAL PRIMARY KEY,
          player_name TEXT NOT NULL,
          score INTEGER NOT NULL CHECK (score >= 0),
          wave INTEGER NOT NULL DEFAULT 1,
          elements_blasted INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_game_leaderboard_score
          ON game_leaderboard (score DESC, created_at ASC)
      `;
    })().catch((err) => {
      tablesReadyPromise = null;
      throw err;
    });
  }
  await tablesReadyPromise;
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
    await fs.writeFile(/*turbopackIgnore: true*/ FILES[key], JSON.stringify(items, null, 2), "utf8");
    return "local-json";
  } catch {
    return "memory";
  }
}

export async function listGuestbookEntries(limit = 50) {
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const rows = await sql`
      SELECT id, name, comment, created_at
      FROM guestbook_entries
      ORDER BY created_at DESC, id DESC
      LIMIT ${limit}
    `;
    return { entries: rows, storage: "neon" };
  }

  const items = await readLocalCollection("guestbook");
  const entries = items
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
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
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const rows = await sql`
      INSERT INTO guestbook_entries (name, email, comment)
      VALUES (${name}, ${email}, ${comment})
      RETURNING id, name, comment, created_at
    `;
    return { entry: rows[0], storage: "neon" };
  }

  const items = await readLocalCollection("guestbook");
  const nextId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const created_at = new Date().toISOString();
  const record = { id: nextId, name, email, comment, created_at };
  items.push(record);
  const storage = await writeLocalCollection("guestbook", items);

  return {
    entry: { id: record.id, name: record.name, comment: record.comment, created_at },
    storage,
  };
}

export async function createContactMessage({ name, email, subject, message }) {
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const rows = await sql`
      INSERT INTO contact_messages (name, email, subject, message)
      VALUES (${name}, ${email}, ${subject || null}, ${message})
      RETURNING id, created_at
    `;
    return { id: rows[0].id, created_at: rows[0].created_at, storage: "neon" };
  }

  const items = await readLocalCollection("contacts");
  const nextId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const created_at = new Date().toISOString();
  const record = { id: nextId, name, email, subject: subject || "", message, created_at };
  items.push(record);
  const storage = await writeLocalCollection("contacts", items);

  return { id: record.id, created_at, storage };
}

export async function getIdeaStats() {
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const rows = await sql`SELECT COUNT(*)::int AS count FROM idea_submissions`;
    return {
      totalSubmitted: rows[0]?.count ?? 0,
      storage: "neon",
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
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const rows = await sql`
      INSERT INTO idea_submissions (category, title, idea, name, email, phone, allow_contact)
      VALUES (${category}, ${title}, ${idea}, ${name}, ${email}, ${phone || null}, ${Boolean(allowContact)})
      RETURNING id, created_at
    `;
    const countRows = await sql`SELECT COUNT(*)::int AS count FROM idea_submissions`;
    return {
      id: rows[0].id,
      created_at: rows[0].created_at,
      totalSubmitted: countRows[0]?.count ?? 1,
      storage: "neon",
    };
  }

  const items = await readLocalCollection("ideas");
  const nextId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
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

export async function listLeaderboard(limit = 15) {
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const rows = await sql`
      SELECT id, player_name, score, wave, elements_blasted, created_at
      FROM game_leaderboard
      ORDER BY score DESC, created_at ASC, id ASC
      LIMIT ${limit}
    `;
    return { entries: rows, storage: "neon" };
  }

  const items = await readLocalCollection("leaderboard");
  const entries = items
    .slice()
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.created_at) - new Date(b.created_at);
    })
    .slice(0, limit);

  return { entries, storage: "local-json" };
}

export async function createLeaderboardEntry({
  playerName,
  score,
  wave,
  elementsBlasted,
}) {
  const sql = getSql();
  if (sql) {
    await ensureTables(sql);
    const inserted = await sql`
      INSERT INTO game_leaderboard (player_name, score, wave, elements_blasted)
      VALUES (${playerName}, ${score}, ${wave}, ${elementsBlasted})
      RETURNING id, player_name, score, wave, elements_blasted, created_at
    `;
    const entry = inserted[0];
    const rankRows = await sql`
      SELECT COUNT(*)::int AS above_count
      FROM game_leaderboard
      WHERE score > ${entry.score}
         OR (score = ${entry.score} AND created_at < ${entry.created_at})
         OR (score = ${entry.score} AND created_at = ${entry.created_at} AND id < ${entry.id})
    `;
    const rank = (rankRows[0]?.above_count ?? 0) + 1;
    const { entries } = await listLeaderboard(15);
    return { entry, rank, entries, storage: "neon" };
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

  const sorted = items.slice().sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const timeDiff = new Date(a.created_at) - new Date(b.created_at);
    if (timeDiff !== 0) return timeDiff;
    return a.id - b.id;
  });

  const rank = sorted.findIndex((item) => item.id === record.id) + 1;

  return {
    entry: record,
    rank,
    entries: sorted.slice(0, 15),
    storage,
  };
}
