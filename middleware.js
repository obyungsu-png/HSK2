// Vercel Routing Middleware: runs before a file is served, so locked files cannot be read without a pass even by their address.
// Free: round 1 of every mock test (mock/<id>-1.json), the vocabulary, the level finder, every guide page and the book contents pages.
// Locked (a member with a pass, 수강권): the other mock rounds (and their study pages, which read the same files) and the
// lessons and workbooks of the books in materials/ (with their translation files). tools/ (book sources) is never served.
// The check: the signed session cookie from api/auth.js (AUTH_SECRET), then the member in Upstash Redis (pass end date, session version).
// Until AUTH_SECRET and the Redis address and token are set, nothing is locked. The rules for the page are in auth.js (HSKAuth.free).
export const config = { matcher: ['/mock/:path*', '/materials/:path*', '/tools/:path*'] };

const env = (...n) => { for (const k of n) { const v = (process.env[k] || '').trim(); if (v) return v; } return ''; };
const next = () => new Response(null, { headers: { 'x-middleware-next': '1' } });
export const locked = path => {
  const m = /^\/mock\/([\w-]+)\.json$/.exec(path);
  if (m) return !/-1$/.test(m[1]);
  return /^\/materials\/[\w-]+\/(?:i18n\/)?(?:lesson|workbook)\d+\.(?:html|json)$/.test(path);
};
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function member(req) {
  const m = /(?:^|;\s*)hsk_s=([\w-]+)\.([\w-]+)/.exec(req.headers.get('cookie') || '');
  if (!m) return null;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env('AUTH_SECRET')), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('HMAC', key, b64(m[2]), new TextEncoder().encode(m[1]))) return null;
  const t = JSON.parse(new TextDecoder().decode(b64(m[1])));
  if (!(t.x > Date.now())) return null;
  const r = await fetch(env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL').replace(/\/$/, ''), {
    method: 'POST', headers: { Authorization: 'Bearer ' + env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN'), 'Content-Type': 'application/json' },
    body: JSON.stringify(['GET', 'u:' + t.e]),
  });
  const u = r.ok && JSON.parse((await r.json()).result || 'null');
  return u && (u.sv || 0) === t.v ? u : null;
}

export default async function middleware(req) {
  const path = new URL(req.url).pathname;
  if (path.startsWith('/tools/')) return new Response('Not found', { status: 404 });
  if (!locked(path) || !(env('AUTH_SECRET') && env('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL') && env('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN'))) return next();
  let u = null;
  try { u = await member(req); } catch (e) { console.error(e); }
  if (u && u.until > Date.now()) return next();
  const why = u ? 'pass' : 'login';
  // A page opens the site with the login window; after logging in (and entering a pass) auth.js comes back here.
  if (path.endsWith('.html')) return Response.redirect(new URL('/#login=' + encodeURIComponent(path), req.url), 302);
  return new Response(JSON.stringify({ error: why }), { status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
