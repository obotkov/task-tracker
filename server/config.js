import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load .env from project root (simple KEY=VALUE parser, no dependency needed)
const envFile = path.join(root, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

const port = Number(process.env.PORT || 3000);
const origin = (process.env.ORIGIN || `http://localhost:${port}`).replace(/\/$/, '');

export const config = {
  root,
  port,
  host: process.env.HOST || '0.0.0.0',
  origin,
  rpID: new URL(origin).hostname,
  rpName: process.env.RP_NAME || 'Task Tracker',
  secureCookies: origin.startsWith('https://'),
  dataDir: path.resolve(root, process.env.DATA_DIR || 'data'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 10),
};

config.uploadsDir = path.join(config.dataDir, 'uploads');
fs.mkdirSync(config.uploadsDir, { recursive: true });
