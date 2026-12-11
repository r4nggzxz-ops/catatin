'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

/* ============================================================================
   1. Environment Configuration (reads optional .env without external deps)
   ============================================================================ */
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT || 4173);
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const RECALL_API_KEY = (process.env.RECALL_API_KEY || '').trim();
const RECALL_REGION = (process.env.RECALL_REGION || 'us-west-2').trim();
const RECALL_WEBHOOK_SECRET = (process.env.RECALL_WEBHOOK_SECRET || '').trim();
const BOT_DISPLAY_NAME = (process.env.BOT_DISPLAY_NAME || 'Catatin (Pencatat Rapat)').trim();
const SESSION_COOKIE = 'catatin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MIN_PASSWORD_LENGTH = 8;

/* ============================================================================
   2. SQLite Database Initialization & Safe Migrations
   ============================================================================ */
const db = new DatabaseSync(path.join(DATA_DIR, 'catatin.db'));
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL DEFAULT '',
    platform TEXT NOT NULL DEFAULT 'Google Meet',
    distribution TEXT NOT NULL DEFAULT 'Hanya pengundang',
    audio_policy TEXT NOT NULL DEFAULT 'Hapus otomatis setelah ringkasan jadi',
    team_size INTEGER NOT NULL DEFAULT 5,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL DEFAULT (datetime('now', '+30 days')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS meetings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    platform TEXT NOT NULL DEFAULT 'Google Meet',
    meeting_url TEXT NOT NULL DEFAULT '',
    summary_overview TEXT NOT NULL,
    decisions_json TEXT NOT NULL,
    transcript_json TEXT NOT NULL,
    summary_source TEXT NOT NULL DEFAULT 'local',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS action_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    meeting_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT 'Belum ditentukan',
    done INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS bot_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    provider TEXT NOT NULL DEFAULT 'local_sim',
    external_bot_id TEXT NOT NULL DEFAULT '',
    meeting_title TEXT NOT NULL,
    platform TEXT NOT NULL,
    meeting_url TEXT NOT NULL,
    bot_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'joining',
    status_detail TEXT NOT NULL DEFAULT '',
    meeting_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE SET NULL
  );
`);

/* Safe column migration for existing local databases created before password auth */
function ensureColumn(tableName, colName, alterSql) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (!cols.some((c) => c.name === colName)) {
    db.exec(alterSql);
  }
}

ensureColumn('users', 'password_hash', "ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';");
ensureColumn('sessions', 'expires_at', "ALTER TABLE sessions ADD COLUMN expires_at TEXT NOT NULL DEFAULT '';");
db.exec("UPDATE sessions SET expires_at = datetime('now', '+30 days') WHERE expires_at = '';");

/* ============================================================================
   3. Password Hashing (scrypt + random salt) & In-Memory Auth Rate Limiting
   ============================================================================ */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_MAX = 20;
const authAttempts = new Map();

function checkAuthRateLimit(req) {
  const ip = req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_RATE_WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= AUTH_RATE_MAX;
}

function buildSessionCookie(req, token, maxAge = SESSION_TTL_SECONDS) {
  const isHttps =
    process.env.NODE_ENV === 'production' ||
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(req.socket?.encrypted);
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))"
  ).run(token, userId);
  return token;
}

/* ============================================================================
   4. Summarization Engine (Gemini API if configured, else deterministic local)
   ============================================================================ */
function parseTranscriptLines(rawText) {
  const lines = String(rawText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const colonIdx = line.indexOf(':');
    let speaker = 'Peserta';
    let text = line;
    if (colonIdx > 0 && colonIdx < 32) {
      speaker = line.slice(0, colonIdx).trim();
      text = line.slice(colonIdx + 1).trim();
    }
    const mins = String(idx * 2).padStart(2, '0');
    return { time: `00:${mins}`, speaker, text };
  });
}

function summarizeLocally(rawText, fallbackTitle) {
  const transcript = parseTranscriptLines(rawText);
  const decisions = [];
  const actions = [];

  const decisionPattern =
    /(sepakat|putuskan|disetujui|setuju|prioritas|fokus|tetap|ditunda|dihapus|dibuka|resmi|final|fix|deal)/i;
  const actionPattern =
    /(tolong|perlu|siapkan|rapikan|kirim|uji|buat|cek|konfirmasi|sebelum|target|kerjakan|follow up|review|update)/i;

  for (const entry of transcript) {
    if (decisionPattern.test(entry.text)) {
      decisions.push(entry.text);
    }
    if (actionPattern.test(entry.text)) {
      actions.push({
        title: entry.text,
        owner: `${entry.speaker} · Terdeteksi dari catatan`
      });
    }
  }

  if (decisions.length === 0 && transcript.length > 0) {
    decisions.push(transcript[0].text);
  }
  if (actions.length === 0 && transcript.length > 0) {
    const last = transcript[transcript.length - 1];
    actions.push({
      title: last.text,
      owner: `${last.speaker} · Tindak lanjut`
    });
  }

  const speakers = Array.from(new Set(transcript.map((t) => t.speaker)));
  const overview =
    transcript.length > 0
      ? `Ringkasan otomatis lokal dari ${transcript.length} baris percakapan (${speakers.join(', ')}): ditemukan ${decisions.length} keputusan rapat dan ${actions.length} butir tindak lanjut.`
      : 'Belum ada transkrip yang dimasukkan.';

  return {
    title: fallbackTitle || 'Ringkasan rapat',
    overview,
    decisions,
    actions,
    transcript,
    source: 'local'
  };
}

async function summarizeWithGemini(rawText, fallbackTitle) {
  const transcript = parseTranscriptLines(rawText);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const prompt = [
    'Kamu adalah asisten pencatat rapat bernama Catatin.',
    'Ringkas transkrip rapat berikut dalam bahasa Indonesia yang natural, konkret, dan tanpa karakter em dash.',
    'Kembalikan HANYA JSON valid dengan struktur persis berikut:',
    '{"title":"string","overview":"string","decisions":["string"],"actions":[{"title":"string","owner":"string"}]}',
    '',
    'Transkrip:',
    rawText
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const payload = await response.json();
  const rawJson = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) throw new Error('Empty Gemini response');

  const parsed = JSON.parse(rawJson);
  return {
    title: fallbackTitle || parsed.title || 'Ringkasan rapat',
    overview: String(parsed.overview || '').replace(/\u2014/g, ', '),
    decisions: Array.isArray(parsed.decisions)
      ? parsed.decisions.map((d) => String(d).replace(/\u2014/g, ', ')).filter(Boolean)
      : [],
    actions: Array.isArray(parsed.actions)
      ? parsed.actions
          .map((a) => ({
            title: String(a.title || '').replace(/\u2014/g, ', '),
            owner: String(a.owner || 'Belum ditentukan').replace(/\u2014/g, ', ')
          }))
          .filter((a) => a.title)
      : [],
    transcript,
    source: 'gemini'
  };
}

async function summarizeTranscript(rawText, fallbackTitle) {
  if (GEMINI_API_KEY) {
    try {
      return await summarizeWithGemini(rawText, fallbackTitle);
    } catch {
      return summarizeLocally(rawText, fallbackTitle);
    }
  }
  return summarizeLocally(rawText, fallbackTitle);
}

/* ============================================================================
   4b. Meeting Bot Integration (Recall.ai API + Honest Local Webhook Simulator)
   ============================================================================ */
function detectMeetingPlatform(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  if (host === 'meet.google.com') return 'Google Meet';
  if (host === 'zoom.us' || host.endsWith('.zoom.us')) return 'Zoom';
  if (host === 'teams.microsoft.com' || host === 'teams.live.com') return 'Microsoft Teams';
  return null;
}

function recallBaseUrl() {
  return `https://${RECALL_REGION}.recall.ai/api/v1`;
}

async function recallRequest(apiPath, options = {}) {
  const res = await fetch(`${recallBaseUrl()}${apiPath}`, {
    ...options,
    headers: {
      Authorization: `Token ${RECALL_API_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.detail || data.error || JSON.stringify(data) || `HTTP ${res.status}`;
    throw new Error(`Recall.ai gagal: ${detail}`);
  }
  return data;
}

function mapRecallStatus(code) {
  const c = String(code || '').toLowerCase();
  if (c.includes('fatal') || c.includes('error') || c.includes('failed')) return 'failed';
  if (c.includes('done') || c.includes('completed')) return 'done';
  if (c.includes('processing') || c.includes('call_ended')) return 'processing';
  if (c.includes('in_call') || c.includes('recording')) return 'in_call';
  if (c.includes('left')) return 'left';
  return 'joining';
}

function flattenRecallTranscript(entries) {
  if (!Array.isArray(entries)) return '';
  return entries
    .map((segment) => {
      const speaker = segment.speaker || segment.participant?.name || 'Peserta';
      const words = Array.isArray(segment.words)
        ? segment.words.map((w) => w.text || '').join(' ').trim()
        : String(segment.text || '').trim();
      return words ? `${speaker}: ${words}` : '';
    })
    .filter(Boolean)
    .join('\n');
}

async function processCompletedBotTranscript(botRow, rawTranscriptText) {
  if (botRow.meeting_id) {
    const existing = db.prepare('SELECT * FROM meetings WHERE id = ?').get(botRow.meeting_id);
    if (existing) return formatMeetingRow(existing);
  }

  const summarized = await summarizeTranscript(rawTranscriptText, botRow.meeting_title);
  const info = db
    .prepare(`
      INSERT INTO meetings (user_id, title, platform, meeting_url, summary_overview, decisions_json, transcript_json, summary_source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      botRow.user_id,
      botRow.meeting_title,
      botRow.platform,
      botRow.meeting_url,
      summarized.overview,
      JSON.stringify(summarized.decisions),
      JSON.stringify(summarized.transcript),
      summarized.source
    );

  const meetingId = Number(info.lastInsertRowid);
  const insertAction = db.prepare(
    'INSERT INTO action_items (meeting_id, title, owner, done) VALUES (?, ?, ?, 0)'
  );
  for (const act of summarized.actions) {
    insertAction.run(meetingId, act.title, act.owner || 'Belum ditentukan');
  }

  db.prepare(
    "UPDATE bot_sessions SET status = 'done', status_detail = 'Ringkasan selesai disusun dan tersimpan di Daftar Rapat.', meeting_id = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(meetingId, botRow.id);

  const createdRow = db.prepare('SELECT * FROM meetings WHERE id = ?').get(meetingId);
  return formatMeetingRow(createdRow);
}

function formatBotRow(row) {
  return {
    id: row.id,
    provider: row.provider,
    externalBotId: row.external_bot_id,
    title: row.meeting_title,
    platform: row.platform,
    meetingUrl: row.meeting_url,
    botName: row.bot_name,
    status: row.status,
    statusDetail: row.status_detail,
    meetingId: row.meeting_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/* ============================================================================
   5. HTTP & Security Helpers
   ============================================================================ */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin'
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload terlalu besar'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Format JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function getAuthenticatedSession(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const row = db
    .prepare(`
      SELECT s.token, u.id, u.email, u.platform, u.distribution, u.audio_policy, u.team_size, u.created_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > datetime('now')
    `)
    .get(token);

  if (!row) return null;
  const { token: sessionToken, ...user } = row;
  return { token: sessionToken, user };
}

function formatMeetingRow(row) {
  const actions = db
    .prepare('SELECT id, title, owner, done, created_at FROM action_items WHERE meeting_id = ? ORDER BY id ASC')
    .all(row.id)
    .map((a) => ({ ...a, done: Boolean(a.done) }));

  return {
    id: row.id,
    title: row.title,
    platform: row.platform,
    meetingUrl: row.meeting_url,
    overview: row.summary_overview,
    decisions: JSON.parse(row.decisions_json || '[]'),
    transcript: JSON.parse(row.transcript_json || '[]'),
    summarySource: row.summary_source,
    createdAt: row.created_at,
    actions
  };
}

function serveStatic(req, res, pathname) {
  const target = pathname === '/' ? '/index.html' : pathname === '/app' ? '/app.html' : pathname;
  const safePath = path.normalize(target).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(ROOT_DIR, safePath);

  if (
    !fullPath.startsWith(ROOT_DIR) ||
    fullPath.startsWith(DATA_DIR) ||
    path.basename(fullPath) === '.env' ||
    path.basename(fullPath) === 'server.js'
  ) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Akses ditolak');
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Halaman tidak ditemukan');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

/* ============================================================================
   6. API Route Handler
   ============================================================================ */
async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  try {
    /* Public: Health check */
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        aiMode: GEMINI_API_KEY ? 'gemini' : 'local',
        botMode: RECALL_API_KEY ? 'recall' : 'local_sim'
      });
    }

    /* Public Webhook Receiver: Recall.ai status & completion events */
    if (method === 'POST' && pathname === '/api/webhooks/recall') {
      if (RECALL_WEBHOOK_SECRET) {
        const provided = String(
          req.headers['x-catatin-webhook-secret'] || urlObj.searchParams.get('token') || ''
        );
        const a = Buffer.from(provided);
        const b = Buffer.from(RECALL_WEBHOOK_SECRET);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          return sendJson(res, 401, { error: 'Token webhook tidak valid.' });
        }
      }

      const body = await readJsonBody(req);
      const externalBotId = String(body?.data?.bot_id || body?.bot_id || '').trim();
      const eventCode = String(body?.data?.status?.code || body?.event || '').trim();
      if (!externalBotId) {
        return sendJson(res, 400, { error: 'Payload webhook tidak memuat bot_id.' });
      }

      const botRow = db.prepare('SELECT * FROM bot_sessions WHERE external_bot_id = ?').get(externalBotId);
      if (!botRow) {
        return sendJson(res, 404, { error: 'Sesi bot tidak ditemukan.' });
      }

      const nextStatus = mapRecallStatus(eventCode);
      db.prepare(
        "UPDATE bot_sessions SET status = ?, status_detail = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(nextStatus, `Event webhook: ${eventCode || nextStatus}`, botRow.id);

      if (nextStatus === 'done' && !botRow.meeting_id) {
        let transcriptText = String(body?.transcript || '').trim();
        if (!transcriptText && RECALL_API_KEY && botRow.provider === 'recall') {
          try {
            const segments = await recallRequest(`/bot/${encodeURIComponent(externalBotId)}/transcript/`);
            transcriptText = flattenRecallTranscript(segments);
          } catch (err) {
            db.prepare(
              "UPDATE bot_sessions SET status = 'failed', status_detail = ?, updated_at = datetime('now') WHERE id = ?"
            ).run(`Gagal mengambil transkrip dari Recall.ai: ${err.message}`, botRow.id);
            return sendJson(res, 200, { ok: true, status: 'failed' });
          }
        }
        if (transcriptText) {
          await processCompletedBotTranscript(botRow, transcriptText);
        }
      }

      return sendJson(res, 200, { ok: true, status: nextStatus });
    }

    /* Public: Preview summarizer for landing page */
    if (method === 'POST' && pathname === '/api/summarize-preview') {
      const body = await readJsonBody(req);
      const rawText = String(body.rawText || '').trim();
      if (!rawText) {
        return sendJson(res, 400, { error: 'Masukkan teks percakapan rapat terlebih dahulu.' });
      }
      const result = await summarizeTranscript(rawText, 'Ringkasan percakapan kustom');
      return sendJson(res, 200, { ok: true, summary: result });
    }

    /* Register new account with scrypt password hash */
    if (method === 'POST' && pathname === '/api/auth/register') {
      if (!checkAuthRateLimit(req)) {
        return sendJson(res, 429, { error: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.' });
      }
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { error: 'Format email belum sesuai. Gunakan format seperti nama@perusahaan.com.' });
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        return sendJson(res, 400, {
          error: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`
        });
      }

      const existing = db
        .prepare('SELECT id, password_hash, platform, distribution, audio_policy, team_size FROM users WHERE email = ?')
        .get(email);

      if (existing && existing.password_hash) {
        return sendJson(res, 409, {
          error: 'Email ini sudah terdaftar. Silakan masuk menggunakan kata sandi Anda.'
        });
      }

      const passwordHash = hashPassword(password);
      const platform = String(body.platform || existing?.platform || 'Google Meet').trim();
      const distribution = String(body.distribution || existing?.distribution || 'Hanya pengundang').trim();
      const audioPolicy = String(
        body.audioPolicy || existing?.audio_policy || 'Hapus otomatis setelah ringkasan jadi'
      ).trim();
      const teamSize = Math.max(1, Math.min(50, Number(body.teamSize) || existing?.team_size || 5));

      let userId;
      if (existing) {
        /* Upgrade legacy pre-password local row once */
        userId = existing.id;
        db.prepare(
          'UPDATE users SET password_hash = ?, platform = ?, distribution = ?, audio_policy = ?, team_size = ? WHERE id = ?'
        ).run(passwordHash, platform, distribution, audioPolicy, teamSize, userId);
      } else {
        const info = db
          .prepare(
            'INSERT INTO users (email, password_hash, platform, distribution, audio_policy, team_size) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .run(email, passwordHash, platform, distribution, audioPolicy, teamSize);
        userId = Number(info.lastInsertRowid);
      }

      const token = createSession(userId);
      const user = db
        .prepare('SELECT id, email, platform, distribution, audio_policy, team_size, created_at FROM users WHERE id = ?')
        .get(userId);

      return sendJson(
        res,
        201,
        {
          ok: true,
          user,
          redirectUrl: '/app.html',
          aiMode: GEMINI_API_KEY ? 'gemini' : 'local'
        },
        { 'Set-Cookie': buildSessionCookie(req, token) }
      );
    }

    /* Login existing account with scrypt password verification */
    if (method === 'POST' && pathname === '/api/auth/login') {
      if (!checkAuthRateLimit(req)) {
        return sendJson(res, 429, { error: 'Terlalu banyak percobaan login. Tunggu beberapa menit lalu coba lagi.' });
      }
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return sendJson(res, 400, { error: 'Isi alamat email dan kata sandi terlebih dahulu.' });
      }

      const row = db
        .prepare(
          'SELECT id, email, password_hash, platform, distribution, audio_policy, team_size, created_at FROM users WHERE email = ?'
        )
        .get(email);

      if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
        return sendJson(res, 401, { error: 'Email atau kata sandi tidak sesuai.' });
      }

      const token = createSession(row.id);
      const { password_hash: _ignored, ...safeUser } = row;
      return sendJson(
        res,
        200,
        {
          ok: true,
          user: safeUser,
          redirectUrl: '/app.html',
          aiMode: GEMINI_API_KEY ? 'gemini' : 'local'
        },
        { 'Set-Cookie': buildSessionCookie(req, token) }
      );
    }

    /* Current user session */
    if (method === 'GET' && pathname === '/api/me') {
      const auth = getAuthenticatedSession(req);
      if (!auth) {
        return sendJson(res, 200, { authenticated: false, aiMode: GEMINI_API_KEY ? 'gemini' : 'local' });
      }
      return sendJson(res, 200, {
        authenticated: true,
        user: auth.user,
        aiMode: GEMINI_API_KEY ? 'gemini' : 'local'
      });
    }

    /* Logout */
    if (method === 'POST' && pathname === '/api/logout') {
      const cookies = parseCookies(req);
      if (cookies[SESSION_COOKIE]) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(cookies[SESSION_COOKIE]);
      }
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildSessionCookie(req, '', 0) });
    }

    /* Authenticated routes below */
    const auth = getAuthenticatedSession(req);
    if (!auth) {
      return sendJson(res, 401, { error: 'Sesi belum aktif atau sudah berakhir. Silakan masuk terlebih dahulu.' });
    }
    const { user, token: currentToken } = auth;

    /* Change password (verifies current password & revokes other sessions) */
    if (method === 'POST' && pathname === '/api/auth/change-password') {
      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');

      if (!currentPassword || !newPassword) {
        return sendJson(res, 400, { error: 'Isi kata sandi saat ini dan kata sandi baru.' });
      }
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return sendJson(res, 400, {
          error: `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter.`
        });
      }

      const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        return sendJson(res, 401, { error: 'Kata sandi saat ini tidak sesuai.' });
      }

      const nextHash = hashPassword(newPassword);
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, user.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(user.id, currentToken);

      return sendJson(res, 200, { ok: true, message: 'Kata sandi berhasil diperbarui dan sesi lain telah keluar.' });
    }

    /* Authenticated: Integration status */
    if (method === 'GET' && pathname === '/api/integrations/status') {
      return sendJson(res, 200, {
        ok: true,
        recallConfigured: Boolean(RECALL_API_KEY),
        recallRegion: RECALL_REGION,
        webhookSecretConfigured: Boolean(RECALL_WEBHOOK_SECRET),
        webhookPath: '/api/webhooks/recall',
        defaultBotName: BOT_DISPLAY_NAME,
        geminiConfigured: Boolean(GEMINI_API_KEY)
      });
    }

    /* Authenticated: List bot sessions */
    if (method === 'GET' && pathname === '/api/bots') {
      const rows = db.prepare('SELECT * FROM bot_sessions WHERE user_id = ? ORDER BY id DESC').all(user.id);
      return sendJson(res, 200, { ok: true, bots: rows.map(formatBotRow) });
    }

    /* Authenticated: Dispatch bot to Zoom / Google Meet / Teams */
    if (method === 'POST' && pathname === '/api/bots/join') {
      const body = await readJsonBody(req);
      const meetingUrl = String(body.meetingUrl || '').trim();
      const platform = detectMeetingPlatform(meetingUrl);

      if (!platform) {
        return sendJson(res, 400, {
          error: 'Tautan rapat belum dikenali. Gunakan tautan valid dari Google Meet (meet.google.com), Zoom (zoom.us), atau Microsoft Teams.'
        });
      }

      const meetingTitle = String(body.title || '').trim() || `Rapat ${platform}`;
      const botName = String(body.botName || BOT_DISPLAY_NAME).trim().slice(0, 60);

      let provider = 'local_sim';
      let externalBotId = `sim-${crypto.randomBytes(8).toString('hex')}`;
      let status = 'joining';
      let statusDetail =
        'Mode simulasi lokal aktif (RECALL_API_KEY belum diisi di .env). Gunakan tombol "Simulasikan selesai" untuk menguji alur webhook hingga ringkasan tersimpan.';

      if (RECALL_API_KEY) {
        provider = 'recall';
        const created = await recallRequest('/bot/', {
          method: 'POST',
          body: JSON.stringify({
            meeting_url: meetingUrl,
            bot_name: botName,
            recording_config: {
              transcript: {
                provider: {
                  meeting_captions: {}
                }
              }
            }
          })
        });
        externalBotId = String(created.id || '');
        status = 'joining';
        statusDetail = 'Bot Recall.ai dikirim ke ruang rapat dan menunggu izin masuk dari tuan rumah.';
      }

      const info = db
        .prepare(`
          INSERT INTO bot_sessions (user_id, provider, external_bot_id, meeting_title, platform, meeting_url, bot_name, status, status_detail)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(user.id, provider, externalBotId, meetingTitle, platform, meetingUrl, botName, status, statusDetail);

      const saved = db.prepare('SELECT * FROM bot_sessions WHERE id = ?').get(info.lastInsertRowid);
      return sendJson(res, 201, { ok: true, bot: formatBotRow(saved) });
    }

    /* Authenticated: Leave call */
    const botLeaveMatch = pathname.match(/^\/api\/bots\/(\d+)\/leave$/);
    if (method === 'POST' && botLeaveMatch) {
      const botId = Number(botLeaveMatch[1]);
      const botRow = db.prepare('SELECT * FROM bot_sessions WHERE id = ? AND user_id = ?').get(botId, user.id);
      if (!botRow) return sendJson(res, 404, { error: 'Sesi bot tidak ditemukan.' });

      if (botRow.provider === 'recall' && RECALL_API_KEY && botRow.external_bot_id) {
        await recallRequest(`/bot/${encodeURIComponent(botRow.external_bot_id)}/leave_call/`, {
          method: 'POST'
        });
      }

      db.prepare(
        "UPDATE bot_sessions SET status = 'left', status_detail = 'Bot dikeluarkan dari ruang rapat atas permintaan pengguna.', updated_at = datetime('now') WHERE id = ?"
      ).run(botId);

      const updated = db.prepare('SELECT * FROM bot_sessions WHERE id = ?').get(botId);
      return sendJson(res, 200, { ok: true, bot: formatBotRow(updated) });
    }

    /* Authenticated: Sync live Recall.ai bot OR simulate webhook completion locally */
    const botSyncMatch = pathname.match(/^\/api\/bots\/(\d+)\/(sync|simulate-complete)$/);
    if (method === 'POST' && botSyncMatch) {
      const botId = Number(botSyncMatch[1]);
      const actionType = botSyncMatch[2];
      const botRow = db.prepare('SELECT * FROM bot_sessions WHERE id = ? AND user_id = ?').get(botId, user.id);
      if (!botRow) return sendJson(res, 404, { error: 'Sesi bot tidak ditemukan.' });

      if (actionType === 'simulate-complete' || botRow.provider === 'local_sim') {
        const body = await readJsonBody(req);
        const sampleTranscript =
          String(body.rawTranscript || '').trim() ||
          [
            `Tuan Rumah: Terima kasih sudah bergabung di ${botRow.meeting_title} lewat ${botRow.platform}.`,
            'Tim Produk: Kita sepakat merilis pembaruan integrasi rapat pada pekan depan setelah pengujian selesai.',
            'Tim Desain: Tolong pastikan label status bot terlihat jelas agar semua peserta tahu rapat sedang dicatat.',
            'Tim Teknis: Perlu verifikasi ulang token webhook dan penyimpanan ringkasan ke database sebelum hari Kamis.'
          ].join('\n');

        const meeting = await processCompletedBotTranscript(botRow, sampleTranscript);
        const updated = db.prepare('SELECT * FROM bot_sessions WHERE id = ?').get(botId);
        return sendJson(res, 200, { ok: true, bot: formatBotRow(updated), meeting });
      }

      if (!RECALL_API_KEY) {
        return sendJson(res, 400, { error: 'RECALL_API_KEY belum dikonfigurasi di .env.' });
      }

      const remote = await recallRequest(`/bot/${encodeURIComponent(botRow.external_bot_id)}/`);
      const latestChange = Array.isArray(remote.status_changes)
        ? remote.status_changes[remote.status_changes.length - 1]
        : null;
      const nextStatus = mapRecallStatus(latestChange?.code || remote.status);
      db.prepare(
        "UPDATE bot_sessions SET status = ?, status_detail = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(nextStatus, `Status Recall.ai: ${latestChange?.code || nextStatus}`, botId);

      let meeting = null;
      if (nextStatus === 'done' && !botRow.meeting_id) {
        const segments = await recallRequest(`/bot/${encodeURIComponent(botRow.external_bot_id)}/transcript/`);
        const transcriptText = flattenRecallTranscript(segments);
        if (transcriptText) {
          meeting = await processCompletedBotTranscript(botRow, transcriptText);
        }
      }

      const updated = db.prepare('SELECT * FROM bot_sessions WHERE id = ?').get(botId);
      return sendJson(res, 200, { ok: true, bot: formatBotRow(updated), meeting });
    }

    /* Update preferences */
    if (method === 'PUT' && pathname === '/api/preferences') {
      const body = await readJsonBody(req);
      const platform = String(body.platform || user.platform).trim();
      const distribution = String(body.distribution || user.distribution).trim();
      const audioPolicy = String(body.audioPolicy || user.audio_policy).trim();
      const teamSize = Math.max(1, Math.min(50, Number(body.teamSize) || user.team_size));

      db.prepare(
        'UPDATE users SET platform = ?, distribution = ?, audio_policy = ?, team_size = ? WHERE id = ?'
      ).run(platform, distribution, audioPolicy, teamSize, user.id);

      const updated = db
        .prepare('SELECT id, email, platform, distribution, audio_policy, team_size, created_at FROM users WHERE id = ?')
        .get(user.id);
      return sendJson(res, 200, { ok: true, user: updated });
    }

    /* List meetings */
    if (method === 'GET' && pathname === '/api/meetings') {
      const rows = db.prepare('SELECT * FROM meetings WHERE user_id = ? ORDER BY id DESC').all(user.id);
      return sendJson(res, 200, { ok: true, meetings: rows.map(formatMeetingRow) });
    }

    /* Create meeting */
    if (method === 'POST' && pathname === '/api/meetings') {
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      const platform = String(body.platform || user.platform).trim();
      const meetingUrl = String(body.meetingUrl || '').trim();
      const rawTranscript = String(body.rawTranscript || '').trim();

      if (!title) {
        return sendJson(res, 400, { error: 'Judul rapat wajib diisi.' });
      }
      if (!rawTranscript) {
        return sendJson(res, 400, { error: 'Isi transkrip atau hasil rekaman percakapan terlebih dahulu.' });
      }

      const summarized = await summarizeTranscript(rawTranscript, title);
      const info = db
        .prepare(`
          INSERT INTO meetings (user_id, title, platform, meeting_url, summary_overview, decisions_json, transcript_json, summary_source)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          user.id,
          title,
          platform,
          meetingUrl,
          summarized.overview,
          JSON.stringify(summarized.decisions),
          JSON.stringify(summarized.transcript),
          summarized.source
        );

      const meetingId = Number(info.lastInsertRowid);
      const insertAction = db.prepare(
        'INSERT INTO action_items (meeting_id, title, owner, done) VALUES (?, ?, ?, 0)'
      );
      for (const act of summarized.actions) {
        insertAction.run(meetingId, act.title, act.owner || 'Belum ditentukan');
      }

      const createdRow = db.prepare('SELECT * FROM meetings WHERE id = ?').get(meetingId);
      return sendJson(res, 201, { ok: true, meeting: formatMeetingRow(createdRow) });
    }

    /* Single meeting routes */
    const meetingMatch = pathname.match(/^\/api\/meetings\/(\d+)$/);
    if (meetingMatch) {
      const meetingId = Number(meetingMatch[1]);
      const row = db.prepare('SELECT * FROM meetings WHERE id = ? AND user_id = ?').get(meetingId, user.id);
      if (!row) {
        return sendJson(res, 404, { error: 'Rapat tidak ditemukan.' });
      }

      if (method === 'GET') {
        return sendJson(res, 200, { ok: true, meeting: formatMeetingRow(row) });
      }

      if (method === 'DELETE') {
        db.prepare('DELETE FROM meetings WHERE id = ? AND user_id = ?').run(meetingId, user.id);
        return sendJson(res, 200, { ok: true, deletedId: meetingId });
      }
    }

    /* Add action item */
    const addActionMatch = pathname.match(/^\/api\/meetings\/(\d+)\/actions$/);
    if (method === 'POST' && addActionMatch) {
      const meetingId = Number(addActionMatch[1]);
      const row = db.prepare('SELECT id FROM meetings WHERE id = ? AND user_id = ?').get(meetingId, user.id);
      if (!row) {
        return sendJson(res, 404, { error: 'Rapat tidak ditemukan.' });
      }
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      const owner = String(body.owner || 'Ditambahkan manual').trim();
      if (!title) {
        return sendJson(res, 400, { error: 'Isi tindak lanjut tidak boleh kosong.' });
      }
      const info = db
        .prepare('INSERT INTO action_items (meeting_id, title, owner, done) VALUES (?, ?, ?, 0)')
        .run(meetingId, title, owner);
      const action = db
        .prepare('SELECT id, title, owner, done, created_at FROM action_items WHERE id = ?')
        .get(info.lastInsertRowid);
      return sendJson(res, 201, { ok: true, action: { ...action, done: Boolean(action.done) } });
    }

    /* Update or delete action item */
    const actionMatch = pathname.match(/^\/api\/actions\/(\d+)$/);
    if (actionMatch) {
      const actionId = Number(actionMatch[1]);
      const owned = db
        .prepare(`
          SELECT a.id, a.done, a.title, a.owner
          FROM action_items a
          JOIN meetings m ON m.id = a.meeting_id
          WHERE a.id = ? AND m.user_id = ?
        `)
        .get(actionId, user.id);
      if (!owned) {
        return sendJson(res, 404, { error: 'Tindak lanjut tidak ditemukan.' });
      }

      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const done = typeof body.done === 'boolean' ? (body.done ? 1 : 0) : owned.done;
        const title = body.title ? String(body.title).trim() : owned.title;
        const owner = body.owner ? String(body.owner).trim() : owned.owner;
        db.prepare('UPDATE action_items SET done = ?, title = ?, owner = ? WHERE id = ?').run(done, title, owner, actionId);
        return sendJson(res, 200, { ok: true, action: { id: actionId, title, owner, done: Boolean(done) } });
      }

      if (method === 'DELETE') {
        db.prepare('DELETE FROM action_items WHERE id = ?').run(actionId);
        return sendJson(res, 200, { ok: true, deletedId: actionId });
      }
    }

    return sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Terjadi kesalahan pada server.' });
  }
}

/* ============================================================================
   7. Start Server
   ============================================================================ */
const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    handleApi(req, res, urlObj);
    return;
  }
  serveStatic(req, res, urlObj.pathname);
});

server.listen(PORT, () => {
  console.log(`Catatin server berjalan di http://localhost:${PORT} (mode ringkasan: ${GEMINI_API_KEY ? 'gemini' : 'local'})`);
});
