import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { config } from './config.js';

export const db = new DatabaseSync(path.join(config.dataDir, 'tracker.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS passkeys (
    id           TEXT PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    public_key   BLOB NOT NULL,
    counter      INTEGER NOT NULL DEFAULT 0,
    transports   TEXT,
    name         TEXT NOT NULL,
    created_at   INTEGER NOT NULL DEFAULT (unixepoch()),
    last_used_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS boards (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS columns (
    id       INTEGER PRIMARY KEY,
    board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    title    TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS cards (
    id          INTEGER PRIMARY KEY,
    column_id   INTEGER NOT NULL REFERENCES columns(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    cover       TEXT,
    position    INTEGER NOT NULL DEFAULT 0,
    created_at  INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE INDEX IF NOT EXISTS idx_columns_board ON columns(board_id, position);
  CREATE INDEX IF NOT EXISTS idx_cards_column ON cards(column_id, position);

  CREATE TABLE IF NOT EXISTS labels (
    id       INTEGER PRIMARY KEY,
    board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    name     TEXT NOT NULL DEFAULT '',
    color    TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS card_labels (
    card_id  INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    label_id INTEGER NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
    PRIMARY KEY (card_id, label_id)
  );

  CREATE INDEX IF NOT EXISTS idx_labels_board ON labels(board_id, position);
  CREATE INDEX IF NOT EXISTS idx_card_labels_label ON card_labels(label_id);
`);

// Migrations for databases created by earlier versions
const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
const boardColumns = db.prepare('PRAGMA table_info(boards)').all().map((c) => c.name);
if (!boardColumns.includes('color')) db.exec('ALTER TABLE boards ADD COLUMN color INTEGER');
const cardColumns = db.prepare('PRAGMA table_info(cards)').all().map((c) => c.name);
if (!cardColumns.includes('archived_at')) db.exec('ALTER TABLE cards ADD COLUMN archived_at INTEGER');
if (!cardColumns.includes('start_date')) db.exec('ALTER TABLE cards ADD COLUMN start_date TEXT');
if (!cardColumns.includes('due_date')) db.exec('ALTER TABLE cards ADD COLUMN due_date TEXT');
if (!cardColumns.includes('done_at')) db.exec('ALTER TABLE cards ADD COLUMN done_at INTEGER');
if (!userColumns.includes('mode')) db.exec(`ALTER TABLE users ADD COLUMN mode TEXT NOT NULL DEFAULT 'system'`);
if (!userColumns.includes('theme')) db.exec(`ALTER TABLE users ADD COLUMN theme TEXT NOT NULL DEFAULT 'paper'`);

export const LABEL_COLORS = ['green', 'yellow', 'orange', 'red', 'purple', 'blue', 'sky', 'lime', 'pink', 'gray'];
const DEFAULT_LABELS = ['green', 'yellow', 'orange', 'red', 'purple', 'blue'];

// Every board starts with a set of unnamed colored labels (named later if needed)
export function seedLabels(boardId) {
  const insert = db.prepare('INSERT INTO labels (board_id, name, color, position) VALUES (?, \'\', ?, ?)');
  DEFAULT_LABELS.forEach((color, i) => insert.run(boardId, color, i));
}

for (const { id } of db.prepare('SELECT id FROM boards WHERE id NOT IN (SELECT DISTINCT board_id FROM labels)').all()) {
  seedLabels(id);
}

export function tx(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
