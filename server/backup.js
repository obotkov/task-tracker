// Backups: a .tar.gz with manifest.json, a consistent copy of the SQLite
// database (VACUUM INTO) and the uploads folder.
//
// Restore is done live, without restarting: the archive's database is
// ATTACHed and its rows are copied into the running database in one
// transaction (only columns both sides know, so older backups still work),
// then the uploads folder is swapped.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as tar from 'tar';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { db } from './db.js';

export const backupsDir = path.join(config.dataDir, 'backups');
export const tmpDir = path.join(config.dataDir, 'tmp');
fs.mkdirSync(backupsDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

// Tables restored from a backup. `settings` stays as is: it's server configuration.
const DATA_TABLES = ['users', 'sessions', 'passkeys', 'boards', 'columns', 'cards', 'labels', 'card_labels'];
const TYPES = ['auto', 'manual', 'pre-restore', 'upload'];
const NAME_RE = /^task-tracker-\d{4}-\d{2}-\d{2}_\d{6}-(auto|manual|pre-restore|upload)\.tar\.gz$/;

db.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');

export function getSetting(key, fallback) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? JSON.parse(row.value) : fallback;
}

export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
}

export const backupSettings = () => ({
  auto: getSetting('backup_auto', true),
  keep: getSetting('backup_keep', 7),
});

export const isValidName = (name) => NAME_RE.test(String(name));

const q = (id) => `"${id.replace(/"/g, '""')}"`;

function readVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(config.root, '.version'), 'utf8')).sha; } catch { return null; }
}

function makeName(type) {
  const p = (n) => String(n).padStart(2, '0');
  const d = new Date();
  for (;;) {
    const stamp = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}_${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
    const name = `task-tracker-${stamp}-${type}.tar.gz`;
    if (!fs.existsSync(path.join(backupsDir, name))) return name;
    d.setUTCSeconds(d.getUTCSeconds() + 1); // two backups within one second
  }
}

function describe(name) {
  const stat = fs.statSync(path.join(backupsDir, name));
  return { name, type: name.match(NAME_RE)[1], size: stat.size, createdAt: Math.floor(stat.mtimeMs / 1000) };
}

export function listBackups() {
  return fs.readdirSync(backupsDir)
    .filter(isValidName)
    .map(describe)
    .sort((a, b) => b.createdAt - a.createdAt || b.name.localeCompare(a.name));
}

function stats(database) {
  const count = (t) => database.prepare(`SELECT COUNT(*) AS n FROM ${q(t)}`).get().n;
  const has = (t) => database.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(t);
  return {
    boards: has('boards') ? count('boards') : 0,
    cards: has('cards') ? count('cards') : 0,
    users: has('users') ? count('users') : 0,
  };
}

let busy = false;
export const isBusy = () => busy;

async function exclusive(fn) {
  if (busy) {
    const err = new Error('Уже выполняется другая операция с резервными копиями');
    err.status = 409;
    throw err;
  }
  busy = true;
  try { return await fn(); } finally { busy = false; }
}

const workDir = () => {
  const dir = path.join(tmpDir, crypto.randomBytes(6).toString('hex'));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

// ---------- create ----------

async function createUnlocked(type) {
  if (!TYPES.includes(type)) throw new Error('Unknown backup type');
  const stage = workDir();
  try {
    db.prepare('VACUUM INTO ?').run(path.join(stage, 'tracker.db'));

    // Hard-link uploads into the staging folder (same filesystem, no copying)
    const stageUploads = path.join(stage, 'uploads');
    fs.mkdirSync(stageUploads);
    let images = 0;
    for (const file of fs.readdirSync(config.uploadsDir)) {
      const src = path.join(config.uploadsDir, file);
      if (!fs.statSync(src).isFile()) continue;
      try { fs.linkSync(src, path.join(stageUploads, file)); } catch { fs.copyFileSync(src, path.join(stageUploads, file)); }
      images++;
    }

    const manifest = {
      app: 'task-tracker',
      format: 1,
      createdAt: new Date().toISOString(),
      version: readVersion(),
      stats: { ...stats(db), images },
    };
    fs.writeFileSync(path.join(stage, 'manifest.json'), JSON.stringify(manifest, null, 2));

    const name = makeName(type);
    const tmpOut = path.join(tmpDir, `${name}.part`);
    await tar.create({ gzip: true, file: tmpOut, cwd: stage, portable: true }, ['manifest.json', 'tracker.db', 'uploads']);
    fs.renameSync(tmpOut, path.join(backupsDir, name));
    return describe(name);
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

export const createBackup = (type = 'manual') => exclusive(() => createUnlocked(type));

// ---------- inspect / extract ----------

const ALLOWED = /^(manifest\.json|tracker\.db|uploads\/?|uploads\/[A-Za-z0-9._-]+)$/;

async function extract(file, dest) {
  let rejected = null;
  await tar.extract({
    file,
    cwd: dest,
    strict: true,
    filter: (p, entry) => {
      const clean = p.replace(/^\.\//, '');
      const ok = ALLOWED.test(clean) && ['File', 'Directory', 'OldFile'].includes(entry.type);
      if (!ok && !rejected) rejected = clean;
      return ok;
    },
  });
  if (rejected) throw new Error(`В архиве есть посторонний файл: ${rejected}`);
}

function badArchive(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

// Extracts and validates an archive. Returns { dir, manifest, stats }; caller removes dir.
async function open(file) {
  const dir = workDir();
  try {
    try {
      await extract(file, dir);
    } catch (err) {
      throw badArchive(err.message.startsWith('В архиве') ? err.message : 'Файл не похож на резервную копию трекера (ожидается .tar.gz)');
    }
    let manifest;
    try {
      manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    } catch {
      throw badArchive('В архиве нет manifest.json — это не резервная копия трекера');
    }
    if (manifest.app !== 'task-tracker') throw badArchive('Это резервная копия другого приложения');
    const dbFile = path.join(dir, 'tracker.db');
    if (!fs.existsSync(dbFile)) throw badArchive('В архиве нет базы данных');
    let snapshot;
    try {
      snapshot = new DatabaseSync(dbFile, { readOnly: true });
      const check = snapshot.prepare('PRAGMA integrity_check').get();
      if (Object.values(check)[0] !== 'ok') throw new Error('integrity');
      for (const t of ['users', 'boards', 'columns', 'cards']) {
        if (!snapshot.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(t)) throw new Error(t);
      }
      const s = stats(snapshot);
      if (!s.users) throw badArchive('В резервной копии нет ни одного пользователя — после восстановления нельзя будет войти');
      return { dir, manifest, stats: { ...s, images: fs.existsSync(path.join(dir, 'uploads')) ? fs.readdirSync(path.join(dir, 'uploads')).length : 0 } };
    } catch (err) {
      if (err.status) throw err;
      throw badArchive('База данных в архиве повреждена или несовместима');
    } finally {
      snapshot?.close();
    }
  } catch (err) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw err;
  }
}

export async function inspectBackup(file) {
  const { dir, manifest, stats: s } = await open(file);
  fs.rmSync(dir, { recursive: true, force: true });
  return { createdAt: manifest.createdAt, version: manifest.version, stats: s };
}

// Validates an uploaded file and stores it in the backups list
export const importBackup = (uploadedPath) => exclusive(async () => {
  try {
    const info = await inspectBackup(uploadedPath);
    const name = makeName('upload');
    fs.renameSync(uploadedPath, path.join(backupsDir, name));
    return { ...describe(name), stats: info.stats, backupCreatedAt: info.createdAt };
  } finally {
    fs.rmSync(uploadedPath, { force: true });
  }
});

// ---------- restore ----------

function copyData(snapshotFile) {
  db.exec('PRAGMA foreign_keys = OFF');
  db.prepare('ATTACH DATABASE ? AS snap').run(snapshotFile);
  try {
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const table of DATA_TABLES) {
        db.exec(`DELETE FROM main.${q(table)}`);
        const exists = db.prepare(`SELECT 1 FROM snap.sqlite_master WHERE type = 'table' AND name = ?`).get(table);
        if (!exists) continue;
        const mainCols = db.prepare(`PRAGMA main.table_info(${q(table)})`).all().map((c) => c.name);
        const snapCols = new Set(db.prepare(`PRAGMA snap.table_info(${q(table)})`).all().map((c) => c.name));
        const cols = mainCols.filter((c) => snapCols.has(c)).map(q).join(', ');
        db.exec(`INSERT INTO main.${q(table)} (${cols}) SELECT ${cols} FROM snap.${q(table)}`);
      }
      const broken = db.prepare('PRAGMA main.foreign_key_check').all();
      if (broken.length) throw badArchive('В резервной копии нарушены связи между данными');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } finally {
    db.exec('DETACH DATABASE snap');
    db.exec('PRAGMA foreign_keys = ON');
  }
}

function swapUploads(fromDir) {
  const old = `${config.uploadsDir}.old-${Date.now()}`;
  fs.renameSync(config.uploadsDir, old);
  try {
    if (fs.existsSync(fromDir)) fs.renameSync(fromDir, config.uploadsDir);
    else fs.mkdirSync(config.uploadsDir);
  } catch (err) {
    fs.renameSync(old, config.uploadsDir);
    throw err;
  }
  fs.rmSync(old, { recursive: true, force: true });
}

// Restores from a file path; a safety copy of the current state is made first.
export const restoreFromFile = (file) => exclusive(async () => {
  const { dir, stats: s } = await open(file);
  try {
    const safety = await createUnlocked('pre-restore');
    copyData(path.join(dir, 'tracker.db'));
    swapUploads(path.join(dir, 'uploads'));
    return { stats: s, safety: safety.name };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

export function restoreBackup(name) {
  if (!isValidName(name) || !fs.existsSync(path.join(backupsDir, name))) {
    const err = new Error('Резервная копия не найдена');
    err.status = 404;
    return Promise.reject(err);
  }
  return restoreFromFile(path.join(backupsDir, name));
}

export function deleteBackup(name) {
  if (!isValidName(name)) return false;
  const file = path.join(backupsDir, name);
  if (!fs.existsSync(file)) return false;
  fs.rmSync(file);
  return true;
}

// ---------- automatic daily backups ----------

function pruneAuto(keep) {
  listBackups().filter((b) => b.type === 'auto').slice(keep).forEach((b) => deleteBackup(b.name));
}

export async function runAutoBackup() {
  const { auto, keep } = backupSettings();
  if (!auto || busy) return null;
  const last = listBackups().find((b) => b.type === 'auto');
  if (last && Date.now() / 1000 - last.createdAt < 23.5 * 3600) return null;
  const item = await createBackup('auto');
  pruneAuto(keep);
  return item;
}

export function applyRetention() {
  pruneAuto(backupSettings().keep);
}

// Called by the web server only (the CLI must not touch files of a running server)
export function startScheduler() {
  // Leftovers from interrupted operations
  for (const f of fs.readdirSync(tmpDir)) fs.rmSync(path.join(tmpDir, f), { recursive: true, force: true });
  for (const f of fs.readdirSync(config.dataDir)) {
    if (f.startsWith('uploads.old-')) fs.rmSync(path.join(config.dataDir, f), { recursive: true, force: true });
  }
  const tick = () => runAutoBackup().catch((err) => console.error('Auto backup failed:', err));
  setTimeout(tick, 60_000).unref();
  setInterval(tick, 3600_000).unref();
}
