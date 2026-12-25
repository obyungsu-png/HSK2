// Students: sign up, log in, log out, and enter a pass code (수강권). Shared helpers and storage: api/_auth.js.
//   GET                                          → {on, user:{email,name,until}|null}
//   POST {action:'signup', email, password, name} · {action:'login', email, password} · {action:'logout'} · {action:'redeem', code}
// Errors come back as {error:'<word>'}; auth.js (the page) turns the word into a message.
const A = require('./_auth');

module.exports = async (req, res) => {
  if (!A.on()) return A.send(res, 200, { on: false, user: null });
  try {
    if (req.method === 'GET') {
      const u = await A.member(req);
      if (u) A.signIn(res, u); // keeps the 30 days counting from the last visit
      return A.send(res, 200, { on: true, user: A.pub(u) });
    }
    if (req.method !== 'POST') return A.send(res, 405, { error: 'method' });
    const b = await A.body(req), act = b.action;

    if (act === 'logout') { A.signOut(res); return A.send(res, 200, { ok: true, user: null }); }

    if (act === 'signup' || act === 'login') {
      const email = A.normEmail(b.email), pw = String(b.password || '');
      if (!A.emailOk(email)) return A.send(res, 400, { error: 'email' });
      if (act === 'signup') {
        if (pw.length < 8 || pw.length > 200) return A.send(res, 400, { error: 'short' });
        const u = { email, name: String(b.name || '').trim().slice(0, 40), created: Date.now(), until: 0, sv: 0, codes: [] };
        A.setPw(u, pw);
        // SET … NX: only one sign-up per address, even when two arrive at once.
        if ((await A.db('SET', 'u:' + email, JSON.stringify(u), 'NX')) !== 'OK') return A.send(res, 409, { error: 'taken' });
        await A.db('SADD', 'users', email);
        A.signIn(res, u);
        return A.send(res, 200, { ok: true, user: A.pub(u) });
      }
      const fails = Number(await A.db('GET', 'f:' + email)) || 0;
      if (fails >= 8) return A.send(res, 429, { error: 'wait' });
      const u = await A.getJ('u:' + email);
      if (!u || !A.pwOk(u, pw)) {
        await A.db('SET', 'f:' + email, String(fails + 1), 'EX', '600');
        return A.send(res, 401, { error: 'wrong' });
      }
      await A.db('DEL', 'f:' + email);
      A.signIn(res, u);
      return A.send(res, 200, { ok: true, user: A.pub(u) });
    }

    if (act === 'redeem') {
      const u = await A.member(req);
      if (!u) return A.send(res, 401, { error: 'login' });
      const code = A.normCode(b.code);
      // One redemption at a time per code, so a one-use code cannot be spent twice.
      if ((await A.db('SET', 'lock:' + code, '1', 'NX', 'EX', '10')) !== 'OK') return A.send(res, 409, { error: 'busy' });
      try {
        const c = code && await A.getJ('c:' + code);
        if (!c || c.off) return A.send(res, 404, { error: 'code' });
        if (c.used.some(x => x.email === u.email)) return A.send(res, 409, { error: 'mine' });
        if (c.used.length >= (c.max || 1)) return A.send(res, 409, { error: 'used' });
        A.extend(u, c.days, c.months);
        u.codes = [...(u.codes || []), { code, days: c.days, months: c.months, at: Date.now() }];
        c.used.push({ email: u.email, at: Date.now() });
        await A.setJ('c:' + code, c);
        await A.setJ('u:' + u.email, u);
        return A.send(res, 200, { ok: true, days: c.days, months: c.months, user: A.pub(u) });
      } finally { await A.db('DEL', 'lock:' + code); }
    }
    return A.send(res, 400, { error: 'action' });
  } catch (e) {
    console.error(e);
    return A.send(res, 500, { error: 'server' });
  }
};
