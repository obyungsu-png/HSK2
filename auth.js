/* Members and passes (수강권) on the page: the login button in the header, the login / sign-up / account window, and HSKAuth for
   mock.js. The server side is api/auth.js; middleware.js keeps the locked files away from anyone without a pass, and HSKAuth.free
   below must say the same thing as its `locked`. When the server has no member storage (or runs locally), nothing is locked.
   A page of the books that needs a pass sends the reader to #login=<page>; after logging in this file opens that page again. */
(function () {
  'use strict';
  const L = (ko, en, zh) => ({ en, zh }[(document.documentElement.lang || 'ko').slice(0, 2)] || ko);
  const ERR = {
    email: () => L('이메일 주소를 확인해 주세요.', 'Please check the email address.', '请检查邮箱地址。'),
    short: () => L('비밀번호는 8자 이상으로 정해 주세요.', 'Use at least 8 characters for the password.', '密码至少需要8个字符。'),
    taken: () => L('이미 가입한 이메일입니다. 로그인해 주세요.', 'This email is already registered. Please log in.', '该邮箱已注册，请登录。'),
    wrong: () => L('이메일이나 비밀번호가 맞지 않습니다.', 'The email or password is not correct.', '邮箱或密码不正确。'),
    wait: () => L('로그인을 여러 번 실패했습니다. 10분 뒤 다시 해 주세요.', 'Too many failed attempts. Try again in 10 minutes.', '登录失败次数过多，请10分钟后再试。'),
    code: () => L('없거나 쓸 수 없는 수강권 코드입니다.', 'This pass code does not exist or cannot be used.', '该课程券码不存在或无法使用。'),
    used: () => L('이미 다 쓴 수강권 코드입니다.', 'This pass code has already been used.', '该课程券码已被使用。'),
    mine: () => L('이미 등록한 수강권 코드입니다.', 'You have already added this pass code.', '您已登记过该课程券码。'),
    busy: () => L('잠시 뒤 다시 눌러 주세요.', 'Please try again in a moment.', '请稍后再试。'),
    login: () => L('먼저 로그인해 주세요.', 'Please log in first.', '请先登录。'),
  };
  const err = e => (ERR[e] || (() => L('서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.', 'Could not reach the server. Please try again later.', '无法连接服务器，请稍后再试。')))();

  const st = { on: false, user: null };
  const can = () => !st.on || !!(st.user && st.user.until > Date.now());
  const free = id => /-1$/.test(id); // round 1 of each mock test; the same rule as middleware.js
  const day = t => new Date(t).toLocaleDateString(L('ko-KR', 'en-GB', 'zh-CN'));
  function changed() {
    document.body.classList.toggle('hsk-locked', !can());
    drawButton();
    dispatchEvent(new CustomEvent('hsk-auth', { detail: { ...st } }));
  }
  async function call(data) {
    const r = await fetch('/api/auth', data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(data) } : { cache: 'no-store', credentials: 'same-origin' });
    const j = await r.json().catch(() => ({ error: 'server' }));
    if (j.error) throw new Error(j.error);
    if ('user' in j) st.user = j.user;
    if ('on' in j) st.on = j.on;
    return j;
  }
  const ready = call().catch(() => { st.on = false; }).then(changed);

  /* ---------- header button ---------- */
  let btn = null;
  function drawButton() {
    if (!btn) {
      const bar = document.querySelector('.header-inner');
      if (!bar) return;
      btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'auth-btn';
      btn.addEventListener('click', () => open(st.user ? 'account' : 'login'));
      bar.insertBefore(btn, bar.querySelector('.menu-toggle'));
    }
    btn.hidden = !st.on;
    btn.textContent = st.user ? (st.user.name || st.user.email.split('@')[0]) : L('로그인', 'Log in', '登录');
    btn.classList.toggle('in', !!st.user);
  }
  addEventListener('hsk-lang', drawButton);
  new MutationObserver(drawButton).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  /* ---------- window ---------- */
  let box = null, waiting = null; // waiting: the resolve of HSKAuth.gate(), called with true once the reader may open it
  const h = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
    n.append(...kids.flat().filter(k => k != null && k !== false));
    return n;
  };
  function close(ok) {
    if (box) { box.remove(); box = null; }
    document.removeEventListener('keydown', esc);
    if (waiting) { const w = waiting; waiting = null; w(!!ok); }
  }
  const esc = e => { if (e.key === 'Escape') close(false); };
  function open(view, note) {
    if (box) box.remove();
    const body = h('div', { class: 'auth-body' });
    box = h('div', { class: 'auth-back', onclick: e => { if (e.target === box) close(false); } },
      h('div', { class: 'auth-dlg', role: 'dialog', 'aria-modal': 'true' },
        h('div', { class: 'auth-top', 'aria-hidden': 'true' }, h('span', { class: 'auth-panda' }), h('span', { class: 'auth-say', lang: 'zh-CN' })),
        h('button', { class: 'auth-x', type: 'button', 'aria-label': L('닫기', 'Close', '关闭'), onclick: () => close(false) }, '×'), body));
    document.body.append(box);
    document.addEventListener('keydown', esc);
    draw(body, view, note);
  }
  function form(fields, label, run) {
    const msg = h('p', { class: 'auth-msg', role: 'alert' });
    const go = h('button', { class: 'auth-go', type: 'submit' }, label);
    const f = h('form', { class: 'auth-form', onsubmit: async e => {
      e.preventDefault();
      go.disabled = true; msg.textContent = '';
      try { await run(Object.fromEntries(new FormData(f))); }
      catch (x) { msg.textContent = err(x.message); }
      finally { go.disabled = false; }
    } }, fields, msg, go);
    return f;
  }
  const field = (name, label, type, extra) => h('label', { class: 'auth-field' }, h('span', {}, label), h('input', { name, type, required: true, ...extra }));
  // After logging in: done if the reader may now open what they asked for, otherwise ask for a pass code.
  const after = () => { changed(); if (can()) close(true); else draw(box.querySelector('.auth-body'), 'account', waiting ? 'need' : ''); };

  function draw(body, view, note) {
    body.replaceChildren();
    // The panda from the front page greets the reader in Chinese, a different line for each window.
    const say = box && box.querySelector('.auth-say');
    if (say) say.textContent = { login: '欢迎回来！', signup: '一起学中文吧！' }[view] || '加油！';
    const put = (...n) => body.append(...n.filter(Boolean));
    const tabs = view === 'account' ? null : h('div', { class: 'auth-tabs' },
      ['login', 'signup'].map(v => h('button', { type: 'button', class: v === view ? 'on' : '', onclick: () => draw(body, v, note) },
        v === 'login' ? L('로그인', 'Log in', '登录') : L('회원가입', 'Sign up', '注册'))));
    const lead = note === 'need' ? h('p', { class: 'auth-lead' }, L('각 급수 모의고사 1회를 뺀 모의고사와 교재·연습책은 로그인한 뒤 수강권을 넣으면 열립니다.',
      'Apart from Test 1 of each level, mock tests and the books open after you log in and add a pass.',
      '除各级第1套模拟考试外，其他模拟考试和教材、练习册需登录并登记课程券后使用。')) : null;
    if (view === 'login') put(h('h2', {}, L('로그인', 'Log in', '登录')), lead, tabs,
      form([field('email', L('이메일', 'Email', '邮箱'), 'email', { autocomplete: 'username' }), field('password', L('비밀번호', 'Password', '密码'), 'password', { autocomplete: 'current-password' })],
        L('로그인', 'Log in', '登录'), async d => { await call({ action: 'login', ...d }); after(); }),
      h('p', { class: 'auth-small' }, L('비밀번호를 잊었으면 선생님(사이트 관리자)께 새 비밀번호를 받으세요.', 'Forgot your password? Ask your teacher (the site admin) for a new one.', '忘记密码请向老师（网站管理员）索取新密码。')));
    else if (view === 'signup') put(h('h2', {}, L('회원가입', 'Sign up', '注册')), lead, tabs,
      form([field('name', L('이름', 'Name', '姓名'), 'text', { autocomplete: 'name', maxlength: 40 }), field('email', L('이메일', 'Email', '邮箱'), 'email', { autocomplete: 'username' }),
        field('password', L('비밀번호 (8자 이상)', 'Password (8+ characters)', '密码（至少8位）'), 'password', { autocomplete: 'new-password', minlength: 8 })],
        L('가입하기', 'Sign up', '注册'), async d => { await call({ action: 'signup', ...d }); after(); }));
    else {
      const u = st.user, has = u && u.until > Date.now();
      put(h('h2', {}, L('내 수강권', 'My pass', '我的课程券')),
        note === 'need' ? h('p', { class: 'auth-lead' }, L('이 자료는 수강권이 있어야 열립니다. 받은 수강권 코드를 넣어 주세요.', 'You need a pass to open this. Enter the pass code you received.', '该内容需要课程券。请输入您收到的课程券码。')) : null,
        h('dl', { class: 'auth-info' },
          h('dt', {}, L('계정', 'Account', '账号')), h('dd', {}, (u.name ? u.name + ' · ' : '') + u.email),
          h('dt', {}, L('수강 기한', 'Pass valid until', '有效期至')), h('dd', { class: has ? 'ok' : '' }, has ? day(u.until) : u.until ? L(`${day(u.until)}에 끝남`, `Ended ${day(u.until)}`, `已于${day(u.until)}到期`) : L('수강권 없음', 'No pass', '无课程券'))),
        form([field('code', L('수강권 코드', 'Pass code', '课程券码'), 'text', { placeholder: 'XXXX-XXXX-XXXX-XXXX', autocomplete: 'off', spellcheck: 'false' })],
          L('수강권 등록', 'Add pass', '登记课程券'), async d => { await call({ action: 'redeem', ...d }); after(); }),
        h('button', { class: 'auth-out', type: 'button', onclick: async () => { await call({ action: 'logout' }).catch(() => {}); st.user = null; changed(); close(false); } }, L('로그아웃', 'Log out', '退出登录')));
    }
    body.querySelector('input')?.focus();
  }

  // Resolves true when the reader may open locked content (now, or after logging in and adding a pass in the window).
  async function gate() {
    await ready;
    if (can()) return true;
    if (waiting) close(false);
    return new Promise(res => { waiting = res; open(st.user ? 'account' : 'login', 'need'); });
  }

  // #login=/materials/… : a book page that needs a pass sent the reader here.
  const m = /^#login=(.*)$/.exec(location.hash);
  if (m) {
    const back = decodeURIComponent(m[1]);
    history.replaceState(null, '', '#home');
    ready.then(() => gate()).then(ok => { if (ok && /^\/materials\/[\w/-]+\.html$/.test(back)) location.href = back; });
  }

  window.HSKAuth = { ready, free, can, gate, open: () => ready.then(() => open(st.user ? 'account' : 'login')), get user() { return st.user; }, get on() { return st.on; } };
})();
