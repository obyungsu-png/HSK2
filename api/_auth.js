// Members and course passes (수강권), shared by api/auth.js (students), api/pass.js (admin screen) and the same rules in middleware.js.
// Storage: Upstash Redis over REST (Vercel Marketplace → Upstash for Redis gives KV_REST_API_URL / KV_REST_API_TOKEN,
// a store made at upstash.com gives UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). Sessions are signed with AUTH_SECRET.
// Until both are set the site stays open: nothing is locked and the login button is hidden.
// Keys: u:<email> member · users (set of emails) · c:<CODE> pass code · codes (set) · f:<email> failed logins (10 min)
const crypto = require('crypto');

const env = (...names) => { for (const n of names) { const v = (process.env[n] || '').trim(); if (v) return v; } return ''; };
const DB_URL = () => env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL').replace(/\/$/, '');
const DB_TOKEN = () => env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
const SECRET = () => env('AUTH_SECRET');
const on = () => !!(DB_URL() && DB_TOKEN() && SECRET());

async function db(...cmd) {
  const r = await fetch(DB_URL(), { method: 'POST', headers: { Authorization: 'Bearer ' + DB_TOKEN(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('store: ' + (j.error || r.status));
  return j.result;
}
const getJ = async key => { const v = await db('GET', key); return v ? JSON.parse(v) : null; };
const setJ = (key, v) => db('SET', key, JSON.stringify(v));

// Session cookie: base64url({e:email, v:session version, x:expiry}).HMAC-SHA256. middleware.js checks it the same way.
const COOKIE = 'hsk_s', DAYS = 30;
const b64 = s => Buffer.from(s).toString('base64url');
const sign = s => crypto.createHmac('sha256', SECRET()).update(s).digest('base64url');
function token(u) { const p = b64(JSON.stringify({ e: u.email, v: u.sv || 0, x: Date.now() + DAYS * 864e5 })); return p + '.' + sign(p); }
function readToken(req) {
  const m = /(?:^|;\s*)hsk_s=([\w-]+\.[\w-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const [p, s] = m[1].split('.');
  const want = Buffer.from(sign(p)), got = Buffer.from(s);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try { const t = JSON.parse(Buffer.from(p, 'base64url').toString()); return t.x > Date.now() ? t : null; } catch { return null; }
}
const cookie = (res, value, age) => res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`);
const signIn = (res, u) => cookie(res, token(u), DAYS * 86400);
const signOut = res => cookie(res, '', 0);
async function member(req) {
  const t = readToken(req);
  if (!t) return null;
  const u = await getJ('u:' + t.e);
  return u && (u.sv || 0) === t.v ? u : null;
}

// Passwords: scrypt with a random salt per member.
const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
function setPw(u, pw) { u.salt = crypto.randomBytes(16).toString('hex'); u.hash = hashPw(pw, u.salt); }
function pwOk(u, pw) { const a = Buffer.from(hashPw(pw, u.salt)), b = Buffer.from(u.hash || ''); return a.length === b.length && crypto.timingSafeEqual(a, b); }

const normEmail = e => String(e || '').trim().toLowerCase();
const emailOk = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);
// What a student sees about themself; never the hash.
const pub = u => u && { email: u.email, name: u.name || '', until: u.until || 0, created: u.created };

// Pass codes: 4 groups of 4 letters/digits without look-alikes (0/O, 1/I/L).
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => Array.from(crypto.randomBytes(4), b => ABC[b % ABC.length]).join('')).join('-');
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
// A pass adds its time after the current end date (or from now, if the old pass has run out).
// months: calendar months (1·6, from the admin screen); older codes have only days.
const extend = (u, days, months) => {
  const d = new Date(Math.max(Date.now(), u.until || 0));
  if (months) d.setMonth(d.getMonth() + months); else d.setTime(d.getTime() + days * 864e5);
  u.until = d.getTime();
};

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = typeof req.body === 'string' ? req.body : '';
  if (!raw) for await (const c of req) { raw += c; if (raw.length > 1e5) throw new Error('too big'); }
  return JSON.parse(raw || '{}');
}
const send = (res, code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)); };

module.exports = { env, on, db, getJ, setJ, signIn, signOut, member, setPw, pwOk, normEmail, emailOk, pub, newCode, normCode, extend, body, send };
