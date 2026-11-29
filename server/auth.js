import crypto from 'node:crypto';
import { db } from './db.js';
import { config } from './config.js';

const SESSION_COOKIE = 'tt_session';
const SESSION_TTL = 60 * 60 * 24 * 30; // 30 days

// ---------- passwords (scrypt, built into Node) ----------

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password, stored) {
  const [scheme, saltB64, hashB64] = String(stored).split('$');
  if (scheme !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, actual);
}

export function generatePassword(length = 20) {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (const byte of crypto.randomBytes(length)) out += alphabet[byte % alphabet.length];
  return out;
}

// ---------- sessions ----------

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookie(name, value, maxAge) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    config.secureCookies ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

export function startSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(sha256(token), userId, Math.floor(Date.now() / 1000) + SESSION_TTL);
  res.append('Set-Cookie', cookie(SESSION_COOKIE, token, SESSION_TTL));
}

export function endSession(req, res) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  res.append('Set-Cookie', cookie(SESSION_COOKIE, '', 0));
}

export function currentUser(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  return db.prepare(`
    SELECT u.id, u.username, u.theme, u.mode FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > unixepoch()
  `).get(sha256(token)) || null;
}

export function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Требуется вход' });
  req.user = user;
  next();
}

// Purge expired sessions hourly
setInterval(() => db.prepare('DELETE FROM sessions WHERE expires_at <= unixepoch()').run(), 3600_000).unref();

// ---------- WebAuthn challenges (short-lived, in memory) ----------

const challenges = new Map();
const CHALLENGE_COOKIE = 'tt_wa';

export function storeChallenge(res, challenge, userId = null) {
  const id = crypto.randomBytes(16).toString('base64url');
  challenges.set(id, { challenge, userId, expires: Date.now() + 5 * 60_000 });
  res.append('Set-Cookie', cookie(CHALLENGE_COOKIE, id, 300));
}

export function takeChallenge(req, res) {
  const id = parseCookies(req)[CHALLENGE_COOKIE];
  const entry = id && challenges.get(id);
  if (id) challenges.delete(id);
  res.append('Set-Cookie', cookie(CHALLENGE_COOKIE, '', 0));
  if (!entry || entry.expires < Date.now()) return null;
  return entry;
}

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of challenges) if (v.expires < now) challenges.delete(k);
}, 60_000).unref();

// ---------- naive login rate limiting ----------

const attempts = new Map();

export function loginAllowed(ip) {
  const a = attempts.get(ip);
  if (!a || a.reset < Date.now()) return true;
  return a.count < 10;
}

export function loginFailed(ip) {
  const a = attempts.get(ip);
  if (!a || a.reset < Date.now()) attempts.set(ip, { count: 1, reset: Date.now() + 15 * 60_000 });
  else a.count++;
}

export function loginSucceeded(ip) {
  attempts.delete(ip);
}
