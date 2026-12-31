import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';

const { DATABASE_URL, JWT_SECRET, PORT = 3000, CORS_ORIGIN } = process.env;
if (!DATABASE_URL || !JWT_SECRET) {
  console.error('Thiếu DATABASE_URL hoặc JWT_SECRET');
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
  max: 5,
});

const app = express();
app.set('trust proxy', 1); // Render đứng sau proxy
app.use(helmet({ contentSecurityPolicy: false })); // Phaser/Vite dùng inline script, bật CSP riêng sau nếu cần
app.use(express.json({ limit: '100kb' }));
if (CORS_ORIGIN) app.use(cors({ origin: CORS_ORIGIN.split(',') })); // chỉ cần khi frontend ở domain khác (vd Capacitor)

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const sign = (user) => jwt.sign({ uid: user.id }, JWT_SECRET, { expiresIn: '30d' });

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  try {
    req.uid = jwt.verify(h.replace(/^Bearer /, ''), JWT_SECRET).uid;
    next();
  } catch {
    res.status(401).json({ error: 'Chưa đăng nhập hoặc phiên hết hạn' });
  }
}

const validCreds = (u, p) =>
  typeof u === 'string' && /^[A-Za-z0-9_]{3,32}$/.test(u) && typeof p === 'string' && p.length >= 8 && p.length <= 72;

// ---------- Health (Render dùng để kiểm tra) ----------
app.get('/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true }); }
  catch { res.status(503).json({ ok: false }); }
});

// ---------- Auth ----------
app.post('/api/auth/register', authLimiter, async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!validCreds(username, password))
    return res.status(400).json({ error: 'Tên 3-32 ký tự (chữ, số, _), mật khẩu 8-72 ký tự' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username',
      [username, hash]
    );
    await pool.query('INSERT INTO profiles (user_id) VALUES ($1)', [rows[0].id]);
    res.status(201).json({ token: sign(rows[0]), username: rows[0].username });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Tên đã được dùng' });
    console.error(e); res.status(500).json({ error: 'Lỗi server' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string')
    return res.status(400).json({ error: 'Thiếu thông tin' });
  const { rows } = await pool.query(
    'SELECT id, username, password_hash FROM users WHERE lower(username) = lower($1)', [username]);
  const ok = rows[0] && await bcrypt.compare(password, rows[0].password_hash);
  if (!ok) return res.status(401).json({ error: 'Sai tên hoặc mật khẩu' });
  await pool.query('UPDATE users SET last_login_at = now() WHERE id = $1', [rows[0].id]);
  res.json({ token: sign(rows[0]), username: rows[0].username });
});

// ---------- Save game ----------
app.get('/api/save', auth, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT chapter, checkpoint, route, data, game_version, updated_at FROM saves WHERE user_id = $1', [req.uid]);
  res.json({ save: rows[0] ?? null });
});

app.put('/api/save', auth, async (req, res) => {
  const { chapter, checkpoint, route = null, data, gameVersion = '0.1.0' } = req.body ?? {};
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 5 ||
      typeof checkpoint !== 'string' || checkpoint.length > 64 ||
      !['walk', 'train', null].includes(route) ||
      typeof data !== 'object' || data === null || Array.isArray(data))
    return res.status(400).json({ error: 'Dữ liệu lưu không hợp lệ' });
  await pool.query(
    `INSERT INTO saves (user_id, chapter, checkpoint, route, data, game_version, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6, now())
     ON CONFLICT (user_id) DO UPDATE SET chapter=$2, checkpoint=$3, route=$4, data=$5, game_version=$6, updated_at=now()`,
    [req.uid, chapter, checkpoint, route, data, String(gameVersion).slice(0, 16)]);
  res.json({ ok: true });
});

app.delete('/api/save', auth, async (req, res) => { // "Chơi lại từ đầu"
  await pool.query('DELETE FROM saves WHERE user_id = $1', [req.uid]);
  res.json({ ok: true });
});

// ---------- Profile (cài đặt, kết thúc đã xem) ----------
app.get('/api/profile', auth, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT settings, endings_seen, best_ch5_hp, total_play_sec FROM profiles WHERE user_id = $1', [req.uid]);
  res.json({ profile: rows[0] ?? null });
});

app.put('/api/profile', auth, async (req, res) => {
  const { settings, endingsSeen, playSecAdd = 0 } = req.body ?? {};
  if ((settings && typeof settings !== 'object') || (endingsSeen && !Array.isArray(endingsSeen)))
    return res.status(400).json({ error: 'Dữ liệu không hợp lệ' });
  await pool.query(
    `UPDATE profiles SET
       settings = COALESCE($2, settings),
       endings_seen = COALESCE($3, endings_seen),
       total_play_sec = total_play_sec + $4,
       updated_at = now()
     WHERE user_id = $1`,
    [req.uid, settings ?? null, endingsSeen ?? null, Math.max(0, Math.min(86400, Number(playSecAdd) || 0))]);
  res.json({ ok: true });
});

// ---------- Feedback khi playtest ----------
app.post('/api/feedback', auth, rateLimit({ windowMs: 60_000, limit: 5 }), async (req, res) => {
  const { chapter = null, kind = 'general', message } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim() || message.length > 2000)
    return res.status(400).json({ error: 'Nội dung không hợp lệ' });
  await pool.query('INSERT INTO feedback (user_id, chapter, kind, message) VALUES ($1,$2,$3,$4)',
    [req.uid, chapter, ['general', 'bug', 'balance'].includes(kind) ? kind : 'general', message.trim()]);
  res.status(201).json({ ok: true });
});

// ---------- Phục vụ game (Vite build) ----------
const dist = path.resolve(process.env.STATIC_DIR || '../dist');
app.use(express.static(dist));
app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Lỗi server' }); });
app.listen(PORT, () => console.log('Server chạy ở cổng', PORT));
