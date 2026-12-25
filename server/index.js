import express from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';

import { config } from './config.js';
import { db, tx, seedLabels, LABEL_COLORS } from './db.js';
import { systemRouter } from './system.js';
import { backupRouter } from './backup-api.js';
import { startScheduler } from './backup.js';
import {
  hashPassword, verifyPassword, startSession, endSession, currentUser, requireAuth,
  storeChallenge, takeChallenge, loginAllowed, loginFailed, loginSucceeded,
} from './auth.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback');
app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'same-origin');
  res.set('X-Frame-Options', 'DENY');
  next();
});

// CSRF guard: every state-changing API call must carry a custom header,
// which cross-site forms cannot set. Cookies are also SameSite=Lax.
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.get('X-Requested-With') !== 'tracker') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
});

const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const bad = (res, msg) => res.status(400).json({ error: msg });
const notFound = (res) => res.status(404).json({ error: 'Не найдено' });

// ---------- uploads ----------

const IMAGE_TYPES = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
  'image/gif': '.gif', 'image/avif': '.avif',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadsDir,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + IMAGE_TYPES[file.mimetype]),
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (IMAGE_TYPES[file.mimetype]) cb(null, true);
    else cb(new Error('Можно загрузить только изображение (JPG, PNG, WebP, GIF, AVIF)'));
  },
});

const uploadCover = (req, res, next) => upload.single('cover')(req, res, (err) => {
  if (!err) return next();
  if (err.code === 'LIMIT_FILE_SIZE') return bad(res, `Файл больше ${config.maxUploadMb} МБ`);
  bad(res, err.message);
});

function removeFile(name) {
  if (!name) return;
  fs.rm(path.join(config.uploadsDir, path.basename(name)), { force: true }, () => {});
}

// ---------- auth ----------

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/login', (req, res) => {
  if (!loginAllowed(req.ip)) return res.status(429).json({ error: 'Слишком много попыток. Попробуйте через 15 минут.' });
  const username = text(req.body.username, 100);
  const password = String(req.body.password ?? '');
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !verifyPassword(password, user.password_hash)) {
    loginFailed(req.ip);
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }
  loginSucceeded(req.ip);
  startSession(res, user.id);
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  endSession(req, res);
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req, res) => {
  const passkeys = db.prepare(
    'SELECT id, name, created_at, last_used_at FROM passkeys WHERE user_id = ? ORDER BY created_at'
  ).all(req.user.id);
  res.json({ user: req.user, passkeys });
});

const THEMES = ['paper', 'classic'];

const MODES = ['system', 'light', 'dark'];

// Appearance: theme (design) and/or mode (light / dark / follow the system)
app.put('/api/me/theme', requireAuth, (req, res) => {
  const theme = req.body.theme ?? req.user.theme;
  const mode = req.body.mode ?? req.user.mode;
  if (!THEMES.includes(theme)) return bad(res, 'Неизвестная тема');
  if (!MODES.includes(mode)) return bad(res, 'Неизвестный режим');
  db.prepare('UPDATE users SET theme = ?, mode = ? WHERE id = ?').run(theme, mode, req.user.id);
  res.json({ ok: true, theme, mode });
});

app.post('/api/password', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(String(req.body.current ?? ''), user.password_hash)) return bad(res, 'Текущий пароль неверный');
  const next = String(req.body.next ?? '');
  if (next.length < 8) return bad(res, 'Новый пароль должен быть не короче 8 символов');
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), user.id);
  res.json({ ok: true });
});

// ---------- passkeys ----------

app.post('/api/passkeys/register/options', requireAuth, async (req, res) => {
  const existing = db.prepare('SELECT id, transports FROM passkeys WHERE user_id = ?').all(req.user.id);
  const options = await generateRegistrationOptions({
    rpName: config.rpName,
    rpID: config.rpID,
    userName: req.user.username,
    userID: new TextEncoder().encode(`user-${req.user.id}`),
    attestationType: 'none',
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: p.transports ? JSON.parse(p.transports) : undefined })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
  });
  storeChallenge(res, options.challenge, req.user.id);
  res.json(options);
});

app.post('/api/passkeys/register/verify', requireAuth, async (req, res) => {
  const pending = takeChallenge(req, res);
  if (!pending || pending.userId !== req.user.id) return bad(res, 'Сессия регистрации истекла, попробуйте ещё раз');
  try {
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response: req.body.response,
      expectedChallenge: pending.challenge,
      expectedOrigin: config.origin,
      expectedRPID: config.rpID,
      requireUserVerification: false,
    });
    if (!verified) return bad(res, 'Не удалось проверить passkey');
    const { credential } = registrationInfo;
    db.prepare(`INSERT INTO passkeys (id, user_id, public_key, counter, transports, name) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(
        credential.id, req.user.id, Buffer.from(credential.publicKey), credential.counter,
        JSON.stringify(credential.transports || []), text(req.body.name, 60) || 'Passkey',
      );
    res.json({ ok: true });
  } catch (err) {
    bad(res, err.message);
  }
});

app.delete('/api/passkeys/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM passkeys WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

app.post('/api/passkeys/login/options', async (req, res) => {
  const options = await generateAuthenticationOptions({ rpID: config.rpID, userVerification: 'preferred' });
  storeChallenge(res, options.challenge);
  res.json(options);
});

app.post('/api/passkeys/login/verify', async (req, res) => {
  const pending = takeChallenge(req, res);
  if (!pending) return bad(res, 'Сессия входа истекла, попробуйте ещё раз');
  const response = req.body.response;
  const passkey = response?.id && db.prepare('SELECT * FROM passkeys WHERE id = ?').get(response.id);
  if (!passkey) return res.status(401).json({ error: 'Этот passkey не зарегистрирован' });
  try {
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response,
      expectedChallenge: pending.challenge,
      expectedOrigin: config.origin,
      expectedRPID: config.rpID,
      requireUserVerification: false,
      credential: {
        id: passkey.id,
        publicKey: new Uint8Array(passkey.public_key),
        counter: passkey.counter,
        transports: passkey.transports ? JSON.parse(passkey.transports) : undefined,
      },
    });
    if (!verified) return res.status(401).json({ error: 'Не удалось проверить passkey' });
    db.prepare('UPDATE passkeys SET counter = ?, last_used_at = unixepoch() WHERE id = ?')
      .run(authenticationInfo.newCounter, passkey.id);
    startSession(res, passkey.user_id);
    res.json({ ok: true });
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

// ---------- boards ----------

const api = express.Router();
api.use(requireAuth);

api.get('/boards', (req, res) => {
  const boards = db.prepare(`
    SELECT b.id, b.name, b.color, b.created_at,
      (SELECT COUNT(*) FROM columns c WHERE c.board_id = b.id) AS column_count,
      (SELECT COUNT(*) FROM cards k JOIN columns c ON c.id = k.column_id
         WHERE c.board_id = b.id AND k.archived_at IS NULL) AS card_count,
      (SELECT k.cover FROM cards k JOIN columns c ON c.id = k.column_id
         WHERE c.board_id = b.id AND k.archived_at IS NULL AND k.cover IS NOT NULL ORDER BY k.created_at DESC LIMIT 1) AS cover
    FROM boards b ORDER BY b.created_at DESC, b.id DESC
  `).all();
  res.json(boards);
});

api.post('/boards', (req, res) => {
  const name = text(req.body.name, 100);
  if (!name) return bad(res, 'Укажите название доски');
  const id = tx(() => {
    const { lastInsertRowid } = db.prepare('INSERT INTO boards (name) VALUES (?)').run(name);
    db.prepare('INSERT INTO columns (board_id, title, position) VALUES (?, ?, 0)').run(lastInsertRowid, 'Задачи');
    seedLabels(lastInsertRowid);
    return Number(lastInsertRowid);
  });
  res.status(201).json({ id, name });
});

function boardPayload(id) {
  const board = db.prepare('SELECT id, name, color, created_at FROM boards WHERE id = ?').get(id);
  if (!board) return null;
  const columns = db.prepare('SELECT id, title, position FROM columns WHERE board_id = ? ORDER BY position, id').all(id);
  const cards = db.prepare(`
    SELECT k.id, k.column_id, k.title, k.description, k.cover, k.position, k.created_at, k.start_date, k.due_date, k.done_at
    FROM cards k JOIN columns c ON c.id = k.column_id
    WHERE c.board_id = ? AND k.archived_at IS NULL ORDER BY k.position, k.id
  `).all(id);
  const labels = db.prepare('SELECT id, name, color, position FROM labels WHERE board_id = ? ORDER BY position, id').all(id);
  const links = db.prepare(`
    SELECT cl.card_id, cl.label_id FROM card_labels cl JOIN labels l ON l.id = cl.label_id
    WHERE l.board_id = ? ORDER BY l.position, l.id
  `).all(id);
  for (const card of cards) card.label_ids = links.filter((l) => l.card_id === card.id).map((l) => l.label_id);
  for (const col of columns) col.cards = cards.filter((k) => k.column_id === col.id);
  return { ...board, labels, columns };
}

api.get('/boards/:id', (req, res) => {
  const board = boardPayload(req.params.id);
  board ? res.json(board) : notFound(res);
});

const BOARD_COLORS = 8; // preset 1..8, a custom '#rrggbb', or null = automatic

api.patch('/boards/:id', (req, res) => {
  const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(req.params.id);
  if (!board) return notFound(res);
  let { name, color } = board;
  if (req.body.name !== undefined) {
    name = text(req.body.name, 100);
    if (!name) return bad(res, 'Укажите название доски');
  }
  if (req.body.color !== undefined) {
    const raw = req.body.color;
    if (raw === null) color = null;
    else if (typeof raw === 'string' && /^#[0-9a-f]{6}$/i.test(raw)) color = raw.toLowerCase();
    else if (Number.isInteger(Number(raw)) && Number(raw) >= 1 && Number(raw) <= BOARD_COLORS) color = Number(raw);
    else return bad(res, 'Неизвестный цвет');
  }
  db.prepare('UPDATE boards SET name = ?, color = ? WHERE id = ?').run(name, color, board.id);
  res.json({ ok: true, name, color });
});

api.delete('/boards/:id', (req, res) => {
  const covers = db.prepare(`
    SELECT k.cover FROM cards k JOIN columns c ON c.id = k.column_id WHERE c.board_id = ? AND k.cover IS NOT NULL
  `).all(req.params.id);
  const r = db.prepare('DELETE FROM boards WHERE id = ?').run(req.params.id);
  covers.forEach((c) => removeFile(c.cover));
  r.changes ? res.json({ ok: true }) : notFound(res);
});

// ---------- columns ----------

api.post('/boards/:id/columns', (req, res) => {
  const title = text(req.body.title, 100);
  if (!title) return bad(res, 'Укажите заголовок столбца');
  if (!db.prepare('SELECT 1 FROM boards WHERE id = ?').get(req.params.id)) return notFound(res);
  const { pos } = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM columns WHERE board_id = ?').get(req.params.id);
  const { lastInsertRowid } = db.prepare('INSERT INTO columns (board_id, title, position) VALUES (?, ?, ?)')
    .run(req.params.id, title, pos);
  res.status(201).json({ id: Number(lastInsertRowid), title, position: pos, cards: [] });
});

api.patch('/columns/:id', (req, res) => {
  const title = text(req.body.title, 100);
  if (!title) return bad(res, 'Укажите заголовок столбца');
  const r = db.prepare('UPDATE columns SET title = ? WHERE id = ?').run(title, req.params.id);
  r.changes ? res.json({ ok: true }) : notFound(res);
});

api.post('/columns/:id/move', (req, res) => {
  const col = db.prepare('SELECT * FROM columns WHERE id = ?').get(req.params.id);
  if (!col) return notFound(res);
  tx(() => {
    const ids = db.prepare('SELECT id FROM columns WHERE board_id = ? AND id != ? ORDER BY position, id')
      .all(col.board_id, col.id).map((r) => r.id);
    const index = Math.max(0, Math.min(ids.length, Number(req.body.index) || 0));
    ids.splice(index, 0, col.id);
    const upd = db.prepare('UPDATE columns SET position = ? WHERE id = ?');
    ids.forEach((id, i) => upd.run(i, id));
  });
  res.json({ ok: true });
});

api.delete('/columns/:id', (req, res) => {
  const covers = db.prepare('SELECT cover FROM cards WHERE column_id = ? AND cover IS NOT NULL').all(req.params.id);
  const r = db.prepare('DELETE FROM columns WHERE id = ?').run(req.params.id);
  covers.forEach((c) => removeFile(c.cover));
  r.changes ? res.json({ ok: true }) : notFound(res);
});

// ---------- cards ----------

api.post('/columns/:id/cards', uploadCover, (req, res) => {
  const title = text(req.body.title, 300);
  if (!title) {
    if (req.file) removeFile(req.file.filename);
    return bad(res, 'Укажите заголовок карточки');
  }
  if (!db.prepare('SELECT 1 FROM columns WHERE id = ?').get(req.params.id)) {
    if (req.file) removeFile(req.file.filename);
    return notFound(res);
  }
  const { pos } = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM cards WHERE column_id = ?').get(req.params.id);
  const cover = req.file?.filename || null;
  const { lastInsertRowid } = db.prepare('INSERT INTO cards (column_id, title, cover, position) VALUES (?, ?, ?, ?)')
    .run(req.params.id, title, cover, pos);
  res.status(201).json({ ...db.prepare('SELECT * FROM cards WHERE id = ?').get(lastInsertRowid), label_ids: [] });
});

api.patch('/cards/:id', (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) return notFound(res);
  const title = req.body.title !== undefined ? text(req.body.title, 300) : card.title;
  const description = req.body.description !== undefined ? text(req.body.description, 10000) : card.description;
  if (!title) return bad(res, 'Заголовок не может быть пустым');
  // Dates are 'YYYY-MM-DD' (calendar days, no time zone) or null
  const date = (key) => {
    const v = req.body[key];
    if (v === undefined) return card[key];
    if (v === null || v === '') return null;
    const ok = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
      && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
    return ok ? v : undefined;
  };
  const start = date('start_date');
  const due = date('due_date');
  if (start === undefined || due === undefined) return bad(res, 'Неверная дата');
  if (start && due && start > due) return bad(res, 'Дата начала позже срока');
  let doneAt = card.done_at;
  if (req.body.done !== undefined) {
    if (typeof req.body.done !== 'boolean') return bad(res, 'Неверный статус');
    doneAt = req.body.done ? card.done_at ?? Math.floor(Date.now() / 1000) : null;
  }
  db.prepare('UPDATE cards SET title = ?, description = ?, start_date = ?, due_date = ?, done_at = ? WHERE id = ?')
    .run(title, description, start, due, doneAt, card.id);
  res.json(db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id));
});

api.post('/cards/:id/move', (req, res) => {
  const card = db.prepare('SELECT k.*, c.board_id FROM cards k JOIN columns c ON c.id = k.column_id WHERE k.id = ?').get(req.params.id);
  if (!card) return notFound(res);
  const target = db.prepare('SELECT * FROM columns WHERE id = ?').get(req.body.column_id);
  if (!target || target.board_id !== card.board_id) return bad(res, 'Неверный столбец');
  tx(() => {
    const ids = db.prepare('SELECT id FROM cards WHERE column_id = ? AND id != ? AND archived_at IS NULL ORDER BY position, id')
      .all(target.id, card.id).map((r) => r.id);
    const index = Math.max(0, Math.min(ids.length, Number(req.body.index) || 0));
    ids.splice(index, 0, card.id);
    const upd = db.prepare('UPDATE cards SET column_id = ?, position = ? WHERE id = ?');
    ids.forEach((id, i) => upd.run(target.id, i, id));
  });
  res.json({ ok: true });
});

api.post('/cards/:id/cover', uploadCover, (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) {
    if (req.file) removeFile(req.file.filename);
    return notFound(res);
  }
  if (!req.file) return bad(res, 'Выберите изображение');
  db.prepare('UPDATE cards SET cover = ? WHERE id = ?').run(req.file.filename, card.id);
  removeFile(card.cover);
  res.json(db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id));
});

api.delete('/cards/:id/cover', (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) return notFound(res);
  db.prepare('UPDATE cards SET cover = NULL WHERE id = ?').run(card.id);
  removeFile(card.cover);
  res.json(db.prepare('SELECT * FROM cards WHERE id = ?').get(card.id));
});

api.delete('/cards/:id', (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ?').get(req.params.id);
  if (!card) return notFound(res);
  db.prepare('DELETE FROM cards WHERE id = ?').run(card.id);
  removeFile(card.cover);
  res.json({ ok: true });
});

// ---------- archive ----------

const removeCovers = (rows) => rows.forEach((r) => removeFile(r.cover));

// Bulk actions on the active cards of a column; { only_done: true } takes completed ones only
api.post('/columns/:id/archive-cards', (req, res) => {
  if (!db.prepare('SELECT 1 FROM columns WHERE id = ?').get(req.params.id)) return notFound(res);
  const onlyDone = req.body?.only_done === true ? ' AND done_at IS NOT NULL' : '';
  const r = db.prepare(`UPDATE cards SET archived_at = unixepoch() WHERE column_id = ? AND archived_at IS NULL${onlyDone}`).run(req.params.id);
  res.json({ count: Number(r.changes) });
});

// All completed cards of a board
api.post('/boards/:id/archive-done', (req, res) => {
  if (!db.prepare('SELECT 1 FROM boards WHERE id = ?').get(req.params.id)) return notFound(res);
  const r = db.prepare(`
    UPDATE cards SET archived_at = unixepoch()
    WHERE column_id IN (SELECT id FROM columns WHERE board_id = ?) AND archived_at IS NULL AND done_at IS NOT NULL
  `).run(req.params.id);
  res.json({ count: Number(r.changes) });
});

api.delete('/columns/:id/cards', (req, res) => {
  if (!db.prepare('SELECT 1 FROM columns WHERE id = ?').get(req.params.id)) return notFound(res);
  const covers = db.prepare('SELECT cover FROM cards WHERE column_id = ? AND archived_at IS NULL AND cover IS NOT NULL').all(req.params.id);
  const r = db.prepare('DELETE FROM cards WHERE column_id = ? AND archived_at IS NULL').run(req.params.id);
  removeCovers(covers);
  res.json({ count: Number(r.changes) });
});

api.post('/cards/:id/archive', (req, res) => {
  const r = db.prepare('UPDATE cards SET archived_at = unixepoch() WHERE id = ? AND archived_at IS NULL').run(req.params.id);
  r.changes ? res.json({ ok: true }) : notFound(res);
});

// Back to the end of its original column
api.post('/cards/:id/unarchive', (req, res) => {
  const card = db.prepare('SELECT * FROM cards WHERE id = ? AND archived_at IS NOT NULL').get(req.params.id);
  if (!card) return notFound(res);
  const { pos } = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM cards WHERE column_id = ? AND archived_at IS NULL').get(card.column_id);
  db.prepare('UPDATE cards SET archived_at = NULL, position = ? WHERE id = ?').run(pos, card.id);
  res.json({ ok: true, column_id: card.column_id });
});

api.get('/boards/:id/archive', (req, res) => {
  if (!db.prepare('SELECT 1 FROM boards WHERE id = ?').get(req.params.id)) return notFound(res);
  res.json(db.prepare(`
    SELECT k.id, k.title, k.cover, k.archived_at, k.column_id, c.title AS column_title
    FROM cards k JOIN columns c ON c.id = k.column_id
    WHERE c.board_id = ? AND k.archived_at IS NOT NULL
    ORDER BY k.archived_at DESC, k.id DESC
  `).all(req.params.id));
});

api.delete('/boards/:id/archive', (req, res) => {
  const where = 'column_id IN (SELECT id FROM columns WHERE board_id = ?) AND archived_at IS NOT NULL';
  const covers = db.prepare(`SELECT cover FROM cards WHERE ${where} AND cover IS NOT NULL`).all(req.params.id);
  const r = db.prepare(`DELETE FROM cards WHERE ${where}`).run(req.params.id);
  removeCovers(covers);
  res.json({ count: Number(r.changes) });
});

api.use('/system', systemRouter);
api.use('/backups', backupRouter);

// ---------- labels ----------

const labelColor = (v) => (LABEL_COLORS.includes(v) ? v : null);

api.post('/boards/:id/labels', (req, res) => {
  if (!db.prepare('SELECT 1 FROM boards WHERE id = ?').get(req.params.id)) return notFound(res);
  const color = labelColor(req.body.color);
  if (!color) return bad(res, 'Выберите цвет метки');
  const name = text(req.body.name, 50);
  const { pos } = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM labels WHERE board_id = ?').get(req.params.id);
  const { lastInsertRowid } = db.prepare('INSERT INTO labels (board_id, name, color, position) VALUES (?, ?, ?, ?)')
    .run(req.params.id, name, color, pos);
  res.status(201).json(db.prepare('SELECT id, name, color, position FROM labels WHERE id = ?').get(lastInsertRowid));
});

api.patch('/labels/:id', (req, res) => {
  const label = db.prepare('SELECT * FROM labels WHERE id = ?').get(req.params.id);
  if (!label) return notFound(res);
  const name = req.body.name !== undefined ? text(req.body.name, 50) : label.name;
  const color = req.body.color !== undefined ? labelColor(req.body.color) : label.color;
  if (!color) return bad(res, 'Неизвестный цвет метки');
  db.prepare('UPDATE labels SET name = ?, color = ? WHERE id = ?').run(name, color, label.id);
  res.json({ id: label.id, name, color, position: label.position });
});

api.delete('/labels/:id', (req, res) => {
  const r = db.prepare('DELETE FROM labels WHERE id = ?').run(req.params.id);
  r.changes ? res.json({ ok: true }) : notFound(res);
});

function cardAndLabel(req) {
  const card = db.prepare('SELECT k.id, c.board_id FROM cards k JOIN columns c ON c.id = k.column_id WHERE k.id = ?').get(req.params.id);
  const label = db.prepare('SELECT * FROM labels WHERE id = ?').get(req.params.labelId);
  return card && label && card.board_id === label.board_id ? { card, label } : null;
}

api.put('/cards/:id/labels/:labelId', (req, res) => {
  const found = cardAndLabel(req);
  if (!found) return notFound(res);
  db.prepare('INSERT OR IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)').run(found.card.id, found.label.id);
  res.json({ ok: true });
});

api.delete('/cards/:id/labels/:labelId', (req, res) => {
  const found = cardAndLabel(req);
  if (!found) return notFound(res);
  db.prepare('DELETE FROM card_labels WHERE card_id = ? AND label_id = ?').run(found.card.id, found.label.id);
  res.json({ ok: true });
});

app.use('/api', api);
app.use('/api', (req, res) => notFound(res));

// ---------- static ----------

app.use('/uploads', requireAuth, express.static(config.uploadsDir, { maxAge: '30d', immutable: true, fallthrough: false }));
app.get('/vendor/webauthn.js', (req, res) =>
  res.sendFile(path.join(config.root, 'node_modules/@simplewebauthn/browser/dist/bundle/index.umd.min.js')));
app.get('/vendor/marked.js', (req, res) =>
  res.sendFile(path.join(config.root, 'node_modules/marked/lib/marked.umd.js')));
app.get('/vendor/purify.js', (req, res) =>
  res.sendFile(path.join(config.root, 'node_modules/dompurify/dist/purify.min.js')));
app.use(express.static(path.join(config.root, 'public'), { index: 'index.html' }));
app.get('/{*splat}', (req, res) => res.sendFile(path.join(config.root, 'public/index.html')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status === 404 ? 'Не найдено' : 'Внутренняя ошибка сервера' });
});

const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
startScheduler();
app.listen(config.port, config.host, () => {
  console.log(`Task Tracker listening on http://${config.host}:${config.port} (public origin: ${config.origin})`);
  if (!userCount) console.log('No users yet — run: npm run create-admin');
});

export { currentUser };
