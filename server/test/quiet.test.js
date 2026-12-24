'use strict';
const test = require('node:test'), assert = require('node:assert'), { up, till } = require('./who');
const links = (m) => m.reply_markup.inline_keyboard.map((r) => r[0].url), parts = (u) => { const [hash, token] = u.split('#')[1].split('.'); return { hash, token }; };

test('тихий режим: меню, команды и обновления бота не трогаем', async () => {
  const w = await up({ hush: true }); try { await new Promise((ok) => setTimeout(ok, 300)); assert.deepEqual([...new Set(w.tg.seen.map((x) => x[0]))], ['getMe']); const g = w.guest(); assert.equal((await g.get('/api/me')).tg_open, false); assert.equal((await g.post('/api/tg/begin')).code, 503, 'покупателю вход закрыт'); assert.equal(w.tg.to(1).length, 0); } finally { await w.stop(); }
});

test('тихий режим: вход админа числом с экрана, одна попытка, ссылка личная', async () => {
  const w = await up({ hush: true, admins: [1, 2] }), g = w.guest(), phone = w.guest(), evil = w.guest(), poll = (b, x = g) => x.get(`/api/tg/poll?code=${b.code}`);
  try {
    const b = await g.post('/api/tg/begin', { admin: true }); assert.equal(b.url, 'https://t.me/mtonga_test_bot'); const m = w.tg.to(1)[0], p = parts(links(m)[0]); assert.equal(w.tg.to(2).length, 1); assert.ok(!m.text.replace(/^.*МСК.*$/m, '').includes(String(b.num)) && !JSON.stringify(m.reply_markup).includes(`.${b.num}"`), 'числа в письме нет');
    assert.ok(!JSON.stringify(w.store.all('SELECT * FROM confirms')).includes(p.token), 'в базе только хеш ключа'); assert.equal((await poll(b)).state, 'wait');
    assert.equal((await evil.post('/api/tg/answer', { hash: p.hash, token: 'A'.repeat(32), num: b.num })).state, 'late', 'без ключа из письма'); assert.equal((await poll(b)).state, 'wait');
    assert.equal((await phone.post('/api/tg/answer', { ...p, num: String(b.num) })).state, 'ok'); assert.equal((await poll(b, evil)).state, 'late'); assert.equal((await phone.get('/api/me')).admin, false, 'входит тот, кто просил, а не тот, кто ответил'); assert.equal((await poll(b)).state, 'ok'); const me = await g.get('/api/me'); assert.equal(me.admin, true); assert.equal(me.tg.id, 1);
    assert.equal((await phone.post('/api/tg/answer', { ...p, num: b.num })).state, 'late', 'второй раз не работает');
  } finally { await w.stop(); }
});

test('тихий режим: неверное число, «Это не я», срок, снятый админ и поток писем', async () => {
  const w = await up({ hush: true, admins: [1, 2] }), poll = (b) => g.get(`/api/tg/poll?code=${b.code}`); let n = 0, g; const ask = async () => { w.clock.t += 700; g = w.guest(); const b = await g.post('/api/tg/begin', { admin: true }); return { b, p: parts(links(w.tg.to(1)[n++])[0]) }; };
  try {
    let x = await ask(); assert.equal((await g.post('/api/tg/answer', { ...x.p, num: x.b.num === 99 ? 98 : x.b.num + 1 })).state, 'no'); assert.equal((await g.post('/api/tg/answer', { ...x.p, num: x.b.num })).state, 'late', 'попытка одна'); assert.equal((await poll(x.b)).state, 'no');
    x = await ask(); assert.equal((await g.post('/api/tg/answer', { ...x.p, num: 0 })).state, 'no'); assert.equal((await poll(x.b)).state, 'no');
    x = await ask(); w.clock.t += 301; assert.equal((await g.post('/api/tg/answer', { ...x.p, num: x.b.num })).state, 'late'); assert.notEqual((await poll(x.b)).state, 'ok');
    x = await ask(); w.app.ctx.settings.set({ admins: [2] }); assert.equal((await g.post('/api/tg/answer', { ...x.p, num: x.b.num })).state, 'no'); w.app.ctx.settings.set({ admins: [1, 2] });
    for (const bad of [{}, { hash: 1, token: 2, num: 'x' }, { ...x.p, num: 1.5 }]) assert.equal((await g.post('/api/tg/answer', bad)).code, 400);
    w.tg.bad.set(1, [{ error_code: 403, description: 'x' }]); w.tg.bad.set(2, [{ error_code: 403, description: 'x' }]); w.clock.t++; assert.equal((await g.post('/api/tg/begin', { admin: true })).code, 503);
    w.clock.t += 601; let last; for (let i = 0; i < 13; i++) { last = await w.guest().post('/api/tg/begin', { admin: true }); } assert.equal(last.code, 429); assert.equal(w.tg.to(1).length, n + 1 + 12);
  } finally { await w.stop(); }
});

test('тихий режим: смена кошелька подтверждается той же страницей, данные не теряются', async () => {
  const w = await up({ hush: true }), g = w.guest();
  try {
    const b = await g.post('/api/tg/begin', { admin: true }); await g.post('/api/tg/answer', { ...parts(links(w.tg.to(1)[0])[0]), num: b.num }); await g.get(`/api/tg/poll?code=${b.code}`); w.clock.t++;
    const s = w.store.one('SELECT * FROM sessions WHERE tg_id = 1'), B = w.app.ctx.bot, r = await B.confirm(s, 'payto', { pay_to: 'UQx' }, '<b>Новый кошелёк</b>'), m = w.tg.to(1)[1]; assert.match(m.text, /Новый кошелёк/); assert.equal(B.confirmed(r.hash, s).state, 'wait');
    assert.equal((await w.guest().post('/api/tg/answer', { ...parts(links(m)[0]), num: r.num })).state, 'ok'); assert.deepEqual(B.confirmed(r.hash, s), { state: 'ok', kind: 'payto', data: { pay_to: 'UQx' } }); assert.equal(B.confirmed(r.hash, s).state, 'used');
  } finally { await w.stop(); }
});

test('чужой поток входов: своим браузером админ входит всё равно, «Это не я» закрывает адрес на час', async () => {
  const w = await up({ hush: true }), boss = w.guest(), begin = (g) => g.post('/api/tg/begin', { admin: true });
  try {
    const b = await begin(boss); await boss.post('/api/tg/answer', { ...w.link(w.tg.to(1)[0]), num: b.num }); assert.equal((await boss.get(`/api/tg/poll?code=${b.code}`)).state, 'ok'); assert.ok(boss.jar.has('__Host-mtk')); await boss.post('/api/tg/leave'); assert.equal((await boss.get('/api/me')).admin, false);
    let sent = 0; for (let i = 1; i <= 20; i++) sent += (await begin(w.guest(`2001:db8:1:1::${i.toString(16)}`))).code !== 429; assert.equal(sent, 3); for (let i = 1; i <= 40; i++) await begin(w.guest(`9.9.9.${i}`)); assert.equal(w.tg.to(1).length, 12, 'админу не больше 12 писем за 10 минут'); assert.equal((await begin(w.guest())).code, 429);
    const c = await begin(boss); assert.equal(c.code.length, 32); assert.match(w.tg.to(1).at(-1).text, /МСК.*адрес 10\.0\.0\.1/); assert.equal((await boss.post('/api/tg/answer', { ...w.link(w.tg.to(1).at(-1)), num: c.num })).state, 'ok'); assert.equal((await boss.get(`/api/tg/poll?code=${c.code}`)).state, 'ok');
    const fake = w.guest('9.9.9.99'); fake.jar.set('__Host-mtk', `1.${w.clock.t + 999}.${'0'.repeat(32)}`); assert.equal((await begin(fake)).code, 429, 'метку не подделать');
    w.clock.t += 601; const evil = w.guest('8.8.8.8'); await begin(evil); await boss.post('/api/tg/answer', { ...w.link(w.tg.to(1).at(-1)), num: 0 }); w.clock.t += 3000; assert.match((await begin(evil)).ru, /на час/); assert.equal((await begin(w.guest('8.8.4.4'))).code.length, 32); w.clock.t += 700; assert.equal((await begin(evil)).code.length, 32);
  } finally { await w.stop(); }
});

test('отдельный бот админов: письма о входе и заказах идут через него, общий их не видит', async () => {
  const w = await up({ hush: true, boss: '2:ДРУГОЙ' }), g = w.guest(), by = []; const real = globalThis.fetch; globalThis.fetch = (u, o) => { if (String(u).includes('sendMessage')) by.push(decodeURIComponent(String(u)).includes('2:ДРУГОЙ')); return real(u, o); };
  try { await till(() => w.logs.some((x) => /бот админов/.test(x))); const b = await g.post('/api/tg/begin', { admin: true }); assert.equal((await g.post('/api/tg/answer', { ...w.link(w.tg.to(1)[0]), num: b.num })).state, 'ok'); await w.app.ctx.bot.tellAdmins('заказ'); await w.app.ctx.bot.tell(5, 'покупателю'); assert.deepEqual(by, [true, true, false]); } finally { globalThis.fetch = real; await w.stop(); }
});
