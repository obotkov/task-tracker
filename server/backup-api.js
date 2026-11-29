import express from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import {
  backupsDir, tmpDir, listBackups, backupSettings, setSetting, isBusy, isValidName,
  createBackup, importBackup, restoreBackup, deleteBackup, applyRetention,
} from './backup.js';

const MAX_BACKUP_MB = Number(process.env.MAX_BACKUP_MB || 4096);

const upload = multer({
  storage: multer.diskStorage({
    destination: tmpDir,
    filename: (req, file, cb) => cb(null, `upload-${crypto.randomBytes(8).toString('hex')}.tar.gz`),
  }),
  limits: { fileSize: MAX_BACKUP_MB * 1024 * 1024, files: 1 },
});

const fail = (res, err) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Не удалось выполнить операцию с резервной копией' });
};

export const backupRouter = express.Router();

backupRouter.get('/', (req, res) => {
  res.json({ backups: listBackups(), settings: backupSettings(), busy: isBusy(), maxUploadMb: MAX_BACKUP_MB });
});

backupRouter.post('/', async (req, res) => {
  try { res.status(201).json(await createBackup('manual')); } catch (err) { fail(res, err); }
});

backupRouter.put('/settings', (req, res) => {
  const { auto, keep } = req.body;
  if (auto !== undefined) setSetting('backup_auto', Boolean(auto));
  if (keep !== undefined) {
    const n = Number(keep);
    if (!Number.isInteger(n) || n < 1 || n > 90) return res.status(400).json({ error: 'Хранить можно от 1 до 90 копий' });
    setSetting('backup_keep', n);
    applyRetention();
  }
  res.json(backupSettings());
});

backupRouter.post('/upload', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? `Файл больше ${MAX_BACKUP_MB} МБ` : err.message });
    }
    if (!req.file) return res.status(400).json({ error: 'Выберите файл резервной копии' });
    try { res.status(201).json(await importBackup(req.file.path)); } catch (e) { fail(res, e); }
  });
});

backupRouter.post('/:name/restore', async (req, res) => {
  try { res.json(await restoreBackup(req.params.name)); } catch (err) { fail(res, err); }
});

backupRouter.get('/:name/download', (req, res) => {
  if (!isValidName(req.params.name)) return res.status(404).json({ error: 'Не найдено' });
  res.download(path.join(backupsDir, req.params.name), req.params.name, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Не найдено' });
  });
});

backupRouter.delete('/:name', (req, res) => {
  deleteBackup(req.params.name) ? res.json({ ok: true }) : res.status(404).json({ error: 'Не найдено' });
});
