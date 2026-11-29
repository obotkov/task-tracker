// Version info, update check (GitHub API) and self-update trigger.
//
// The app runs as an unprivileged user and cannot update itself. Instead it
// drops a request file into DATA_DIR; a root-owned systemd path unit
// (task-tracker-update.path, created by install.sh) notices it and runs
// `task-tracker update`, writing progress to update.state / update.log.

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const REPO = process.env.REPO || 'obotkov/task-tracker';
const BRANCH = process.env.BRANCH || 'main';
const SELF_UPDATE = process.env.SELF_UPDATE === '1';

const files = {
  request: path.join(config.dataDir, 'update-request'),
  state: path.join(config.dataDir, 'update.state'),
  log: path.join(config.dataDir, 'update.log'),
};

const read = (file) => {
  try { return fs.readFileSync(file, 'utf8'); } catch { return null; }
};

// Current version: .version written by install.sh, or the local git checkout in development.
function readVersion() {
  const stamp = read(path.join(config.root, '.version'));
  if (stamp) {
    try { return JSON.parse(stamp); } catch {}
  }
  const gitDir = path.join(config.root, '.git');
  const head = read(path.join(gitDir, 'HEAD'))?.trim();
  if (!head) return null;
  if (!head.startsWith('ref: ')) return { sha: head, date: null };
  const ref = head.slice(5);
  let sha = read(path.join(gitDir, ref))?.trim();
  if (!sha) {
    const packed = read(path.join(gitDir, 'packed-refs')) || '';
    sha = packed.split('\n').find((l) => l.endsWith(` ${ref}`))?.split(' ')[0];
  }
  return sha ? { sha, date: null } : null;
}

const version = readVersion();

async function github(urlPath) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${urlPath}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'task-tracker' },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 403 || res.status === 429) throw new Error('GitHub временно ограничил запросы, попробуйте позже');
  if (!res.ok) {
    const err = new Error(`GitHub ответил ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

const toCommit = (c) => ({
  sha: c.sha,
  message: String(c.commit?.message || '').split('\n')[0],
  date: c.commit?.committer?.date || c.commit?.author?.date || null,
});

let cache = null; // { at, result }

async function checkForUpdates() {
  if (cache && Date.now() - cache.at < 60_000) return cache.result;
  const latest = toCommit(await github(`/commits/${encodeURIComponent(BRANCH)}`));
  let result;
  if (!version?.sha) {
    result = { latest, behind: null, commits: [latest] };
  } else if (version.sha === latest.sha) {
    result = { latest, behind: 0, commits: [] };
  } else {
    try {
      const cmp = await github(`/compare/${version.sha}...${encodeURIComponent(BRANCH)}`);
      const commits = (cmp.commits || []).map(toCommit).reverse();
      result = { latest, behind: cmp.ahead_by ?? commits.length, commits: commits.slice(0, 30) };
    } catch (err) {
      // Local commit unknown to GitHub (e.g. unpublished dev build)
      if (err.status !== 404) throw err;
      result = { latest, behind: null, commits: [latest] };
    }
  }
  cache = { at: Date.now(), result };
  return result;
}

function updateStatus() {
  const requested = fs.existsSync(files.request);
  const state = read(files.state)?.trim() || 'idle';
  const log = (read(files.log) || '')
    .replace(/\x1b\[[0-9;]*m/g, '')
    .split('\n').slice(-40).join('\n').trim();
  return { state: requested && state !== 'running' ? 'pending' : state, log };
}

export const systemRouter = express.Router();

systemRouter.get('/version', (req, res) => {
  res.json({ version, repo: REPO, branch: BRANCH, selfUpdate: SELF_UPDATE });
});

systemRouter.get('/updates', async (req, res) => {
  try {
    res.json({ version, ...(await checkForUpdates()) });
  } catch (err) {
    res.status(502).json({ error: err.name === 'TimeoutError' ? 'GitHub не отвечает' : err.message });
  }
});

systemRouter.get('/update', (req, res) => res.json(updateStatus()));

systemRouter.post('/update', (req, res) => {
  if (!SELF_UPDATE) {
    return res.status(400).json({ error: 'Обновление из интерфейса доступно только на сервере, установленном через install.sh' });
  }
  if (['pending', 'running'].includes(updateStatus().state)) {
    return res.status(409).json({ error: 'Обновление уже идёт' });
  }
  // Clear the previous result so the UI can't mistake it for this run's outcome
  fs.rmSync(files.state, { force: true });
  fs.writeFileSync(files.request, `${new Date().toISOString()} ${req.user.username}\n`);
  cache = null;
  res.status(202).json({ ok: true });
});
