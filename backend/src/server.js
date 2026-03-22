import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import db from './db.js';
import { sign, authRequired } from './auth.js';
import { runQueue } from './queue.js';

const app = express();
app.use(cors());
app.use(express.json());

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-this-admin-token';
const baseStorage = process.env.STORAGE_BASE || 'E:/customers';
fs.mkdirSync(baseStorage, { recursive: true });

function adminRequired(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (!token || token !== ADMIN_TOKEN) return res.status(401).json({ error: 'admin unauthorized' });
  next();
}

function localAdminRequired(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || '';
  const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' || ip.endsWith('localhost');
  if (!isLocal) return res.status(403).json({ error: 'admin panel is localhost only' });
  return adminRequired(req, res, next);
}

function requireActiveSubscription(req, res, next) {
  db.get(
    `SELECT s.*, p.name as plan_name FROM subscriptions s
     LEFT JOIN plans p ON p.id = s.plan_id
     WHERE s.user_id=? AND s.status='active' AND datetime(s.expires_at) > datetime('now')`,
    [req.user.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'db' });
      if (!row) return res.status(402).json({ error: 'subscription required' });
      req.subscription = row;
      next();
    }
  );
}

app.get('/health', (_, res) => res.json({ ok: true }));

app.get('/plans', (_, res) => {
  db.all('SELECT id, code, name, price_krw, duration_days FROM plans ORDER BY price_krw ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'db' });
    res.json(rows);
  });
});

app.post('/auth/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'missing' });
  const hash = await bcrypt.hash(password, 10);
  db.run('INSERT INTO users(username,password_hash) VALUES(?,?)', [username, hash], function (err) {
    if (err) return res.status(400).json({ error: 'exists' });
    const userDir = path.join(baseStorage, username);
    fs.mkdirSync(userDir, { recursive: true });
    res.json({ ok: true, id: this.lastID });
  });
});

app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  db.get('SELECT * FROM users WHERE username=?', [username], async (err, row) => {
    if (err || !row) return res.status(401).json({ error: 'invalid' });
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid' });
    res.json({ token: sign(row) });
  });
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(baseStorage, req.user.username);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });

app.post('/files/upload', authRequired, requireActiveSubscription, upload.single('file'), (req, res) => {
  const ext = path.extname(req.file.originalname).toLowerCase();
  if (!['.js', '.py'].includes(ext)) return res.status(400).json({ error: 'only .js/.py' });
  db.run('INSERT INTO files(user_id,filename,stored_path) VALUES(?,?,?)', [req.user.id, req.file.originalname, req.file.path]);
  res.json({ ok: true, file: req.file.originalname });
});

app.get('/files', authRequired, (req, res) => {
  db.all('SELECT id, filename, created_at FROM files WHERE user_id=? ORDER BY id DESC', [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'db' });
    res.json(rows);
  });
});

app.get('/subscription/me', authRequired, (req, res) => {
  db.get(
    `SELECT s.*, p.name as plan_name, p.price_krw, p.duration_days
     FROM subscriptions s LEFT JOIN plans p ON p.id = s.plan_id
     WHERE s.user_id=?`,
    [req.user.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'db' });
      res.json(row || null);
    }
  );
});

app.post('/payments/request', authRequired, (req, res) => {
  const { planId, depositorName, amountKrw, note } = req.body;
  if (!planId || !depositorName || !amountKrw) return res.status(400).json({ error: 'missing fields' });

  db.get('SELECT * FROM plans WHERE id=?', [planId], (err, plan) => {
    if (err || !plan) return res.status(404).json({ error: 'plan not found' });

    db.run(
      'INSERT INTO payment_requests(user_id,plan_id,depositor_name,amount_krw,note,status) VALUES(?,?,?,?,?,?)',
      [req.user.id, planId, depositorName, amountKrw, note || '', 'pending'],
      function (e) {
        if (e) return res.status(500).json({ error: 'db' });
        res.json({ ok: true, requestId: this.lastID, message: '입금 확인 대기중' });
      }
    );
  });
});

app.get('/admin/payments/pending', localAdminRequired, (_, res) => {
  db.all(
    `SELECT pr.id, pr.user_id, u.username, pr.plan_id, p.name as plan_name, p.duration_days,
            pr.depositor_name, pr.amount_krw, pr.note, pr.status, pr.created_at
     FROM payment_requests pr
     LEFT JOIN users u ON u.id = pr.user_id
     LEFT JOIN plans p ON p.id = pr.plan_id
     WHERE pr.status='pending'
     ORDER BY pr.id ASC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'db' });
      res.json(rows);
    }
  );
});

app.post('/admin/payments/:id/approve', localAdminRequired, (req, res) => {
  const requestId = Number(req.params.id);

  db.get(
    `SELECT pr.*, p.duration_days
     FROM payment_requests pr
     LEFT JOIN plans p ON p.id = pr.plan_id
     WHERE pr.id=? AND pr.status='pending'`,
    [requestId],
    (err, pr) => {
      if (err || !pr) return res.status(404).json({ error: 'pending request not found' });

      const duration = Number(pr.duration_days || 30);

      db.run('UPDATE payment_requests SET status=?, approved_at=CURRENT_TIMESTAMP WHERE id=?', ['approved', requestId]);

      db.get('SELECT * FROM subscriptions WHERE user_id=?', [pr.user_id], (e2, sub) => {
        if (e2) return res.status(500).json({ error: 'db' });

        if (!sub) {
          db.run(
            `INSERT INTO subscriptions(user_id, plan_id, status, starts_at, expires_at)
             VALUES(?, ?, 'active', datetime('now'), datetime('now', ?))`,
            [pr.user_id, pr.plan_id, `+${duration} days`],
            function (e3) {
              if (e3) return res.status(500).json({ error: 'db' });
              return res.json({ ok: true, mode: 'created', subscriptionId: this.lastID });
            }
          );
        } else {
          db.run(
            `UPDATE subscriptions
             SET plan_id=?, status='active',
                 expires_at = CASE
                   WHEN datetime(expires_at) > datetime('now') THEN datetime(expires_at, ?)
                   ELSE datetime('now', ?)
                 END,
                 updated_at=CURRENT_TIMESTAMP
             WHERE user_id=?`,
            [pr.plan_id, `+${duration} days`, `+${duration} days`, pr.user_id],
            function (e4) {
              if (e4) return res.status(500).json({ error: 'db' });
              return res.json({ ok: true, mode: 'extended', changed: this.changes });
            }
          );
        }
      });
    }
  );
});

app.post('/admin/payments/:id/reject', localAdminRequired, (req, res) => {
  const requestId = Number(req.params.id);
  db.run("UPDATE payment_requests SET status='rejected' WHERE id=? AND status='pending'", [requestId], function (err) {
    if (err) return res.status(500).json({ error: 'db' });
    if (!this.changes) return res.status(404).json({ error: 'pending request not found' });
    res.json({ ok: true });
  });
});

app.post('/run', authRequired, requireActiveSubscription, async (req, res) => {
  const { filename } = req.body;
  db.get('SELECT * FROM files WHERE user_id=? AND filename=? ORDER BY id DESC LIMIT 1', [req.user.id, filename], async (err, row) => {
    if (err || !row) return res.status(404).json({ error: 'file not found' });
    const job = await runQueue.add('run-script', {
      userId: req.user.id,
      username: req.user.username,
      filename: row.filename,
      path: row.stored_path
    });
    res.json({ ok: true, jobId: job.id });
  });
});

app.get('/run/:jobId', authRequired, async (req, res) => {
  const job = await runQueue.getJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'job not found' });

  const state = await job.getState();
  const data = job.data || {};
  if (data.userId !== req.user.id) return res.status(403).json({ error: 'forbidden' });

  res.json({
    id: job.id,
    state,
    progress: job.progress,
    result: job.returnvalue || null,
    failedReason: job.failedReason || null,
    finishedOn: job.finishedOn || null,
    processedOn: job.processedOn || null
  });
});

app.listen(4000, () => console.log('backend on :4000'));
