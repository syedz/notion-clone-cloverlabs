// backend/db.ts
import { Database } from "bun:sqlite";

const db = new Database("notion.db");

db.run(`
  CREATE TABLE IF NOT EXISTS pages (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL DEFAULT 'Untitled',
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS blocks (
    id         TEXT PRIMARY KEY,
    page_id    TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    parent_id  TEXT REFERENCES blocks(id) ON DELETE CASCADE,
    type       TEXT NOT NULL DEFAULT 'paragraph',
    content    TEXT NOT NULL DEFAULT '',
    position   REAL NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
  )
`);

db.run(`CREATE INDEX IF NOT EXISTS idx_blocks_page ON blocks(page_id, position)`);

const existing = db.query("SELECT id FROM pages LIMIT 1").get();
if (!existing) {
  db.run("INSERT INTO pages (id, title) VALUES (?, ?)", ["page_1", "Untitled"]);
}

export default db;