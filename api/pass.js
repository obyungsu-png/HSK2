// Admin screen (cms.js → 수강권): pass codes and members. Only people who can write to this site's GitHub repository may use it:
// the admin screen sends the GitHub token it publishes with (Authorization: Bearer …), as api/voice-clone.js does.
//   GET                                           → {on, codes:[…], users:[…]}
//   POST {action:'make', count, months, max, memo} → new codes  (months 1 or 6, calendar months; days still works)
//        {action:'off', code|codes, off} · {action:'del', code|codes} · {action:'memo', code, memo}
//        {action:'grant', email, months|days}  (minus shortens)     · {action:'until', email, until}  (0 = no pass)
//        {action:'reset', email}  → a new temporary password, shown once · {action:'deluser', email}
const crypto = require('crypto');
const A = require('./_auth');

async function mayEdit(auth) {
  const token = /^Bearer\s+([\w-]{20,255})$/.exec(auth || '')?.[1];
  if (!token) return false;
  const r = await fetch('https://api.github.com/repos/' + (A.env('GITHUB_REPO') || 'obyungsu-png/HSK2'), {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'hsk-pass', 'X-GitHub-Api-Version': '2022-11-28' },
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r || !r.ok) return false;
  const p = (await r.json()).permissions || {};
  return !!(p.push || p.admin || p.maintain);
}
const many = async (keys) => keys.length ? (await A.db('MGET', ...keys)).map(v => v && JSON.parse(v)) : [];

module.exports = async (req, res) => {
  if (!await mayEdit(req.headers.authorization)) return A.send(res, 403, { error: 'GitHub 연결(쓰기 권한이 있는 토큰)이 필요합니다.' });
  if (!A.on()) return A.send(res, 200, { on: false, codes: [], users: [] });
  try {
    if (req.method === 'GET') {
      const codes = (await many((await A.db('SMEMBERS', 'codes')).map(c => 'c:' + c))).filter(Boolean).sort((a, b) => b.created - a.created);
      const users = (await many((await A.db('SMEMBERS', 'users')).map(e => 'u:' + e))).filter(Boolean)
        .map(u => ({ ...A.pub(u), codes: u.codes || [] })).sort((a, b) => b.created - a.created);
      return A.send(res, 200, { on: true, codes, users });
    }
    const b = await A.body(req), act = b.action;
    if (act === 'make') {
      const count = Math.min(Math.max(parseInt(b.count, 10) || 1, 1), 200), months = [1, 6].includes(+b.months) ? +b.months : 0;
      const days = months ? months * 30 : Math.min(Math.max(parseInt(b.days, 10) || 0, 1), 3650);
      const max = Math.min(Math.max(parseInt(b.max, 10) || 1, 1), 10000), memo = String(b.memo || '').slice(0, 80), made = [];
      while (made.length < count) {
        const code = A.newCode(), c = { code, days, max, memo, used: [], created: Date.now(), off: false };
        if (months) c.months = months;
        if ((await A.db('SET', 'c:' + code, JSON.stringify(c), 'NX')) === 'OK') { await A.db('SADD', 'codes', code); made.push(c); }
      }
      return A.send(res, 200, { ok: true, made });
    }
    if (act === 'off' || act === 'del' || act === 'memo') {
      const list = (Array.isArray(b.codes) ? b.codes : [b.code]).slice(0, 500).map(A.normCode).filter(Boolean);
      if (!list.length) return A.send(res, 404, { error: '없는 코드입니다.' });
      for (const code of list) {
        const c = await A.getJ('c:' + code);
        if (!c) { if (list.length === 1) return A.send(res, 404, { error: '없는 코드입니다.' }); continue; }
        if (act === 'del') { await A.db('DEL', 'c:' + code); await A.db('SREM', 'codes', code); }
        else { if (act === 'off') c.off = !!b.off; else c.memo = String(b.memo || '').slice(0, 80); await A.setJ('c:' + code, c); }
      }
      return A.send(res, 200, { ok: true });
    }
    const email = A.normEmail(b.email), u = email && await A.getJ('u:' + email);
    if (!u) return A.send(res, 404, { error: '없는 회원입니다.' });
    if (act === 'grant') {
      const months = parseInt(b.months, 10) || 0, days = parseInt(b.days, 10) || 0;
      if (months > 0 || days > 0) A.extend(u, days, months);
      else if (months < 0 && u.until) { const d = new Date(u.until); d.setMonth(d.getMonth() + months); u.until = Math.max(0, d.getTime()); }
      else u.until = Math.max(0, (u.until || 0) + days * 864e5);
      await A.setJ('u:' + email, u);
      return A.send(res, 200, { ok: true, user: A.pub(u) });
    }
    if (act === 'until') {
      u.until = Math.max(0, Number(b.until) || 0);
      await A.setJ('u:' + email, u);
      return A.send(res, 200, { ok: true, user: A.pub(u) });
    }
    if (act === 'reset') {
      const pw = crypto.randomBytes(6).toString('base64url');
      A.setPw(u, pw); u.sv = (u.sv || 0) + 1; // signs the member out everywhere
      await A.setJ('u:' + email, u);
      return A.send(res, 200, { ok: true, password: pw });
    }
    if (act === 'deluser') {
      await A.db('DEL', 'u:' + email); await A.db('SREM', 'users', email);
      return A.send(res, 200, { ok: true });
    }
    return A.send(res, 400, { error: 'action' });
  } catch (e) {
    console.error(e);
    return A.send(res, 500, { error: '서버 오류: ' + e.message });
  }
};
