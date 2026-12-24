'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto');
const Server = require('../server.js'), Dev = require('../dev.js'), Auth = require('../auth.js');
const hex = () => crypto.randomBytes(32).toString('hex'), RAW = (n) => `0:${String(n).padStart(64, '0')}`, BOSS = 7, sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(64, 1)]);

async function telegram() {
  const sent = [], queue = []; let id = 0, deaf = new Set();
  const srv = http.createServer(async (q, r) => {
    let b = ''; for await (const c of q) b += c; const m = q.url.split('/').pop(), p = JSON.parse(b || '{}'), ok = (result) => r.end(JSON.stringify({ ok: true, result }));
    if (m === 'getMe') return ok({ username: 'mtonga_test_bot' });
    if (m === 'getUpdates') { for (let i = 0; i < 20 && !queue.length; i++) await sleep(10); return ok(queue.splice(0)); }
    if (m === 'sendMessage') { if (deaf.has(p.chat_id)) { r.statusCode = 403; return r.end(JSON.stringify({ ok: false, error_code: 403, description: 'blocked' })); } sent.push(p); }
    ok(true);
  }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { sent, deaf, url: `http://127.0.0.1:${srv.address().port}`, press: (from, data) => queue.push({ update_id: ++id, callback_query: { id: String(id), from: { id: from }, data, message: { message_id: 1, chat: { id: from } } } }), say: (from, name, text) => queue.push({ update_id: ++id, message: { message_id: id, from: { id: from, first_name: name }, chat: { id: from, type: 'private' }, text } }), close: () => { srv.closeAllConnections(); srv.close(); } };
}
async function world({ dev = false, bot = true } = {}) {
  const tg = await telegram(), logs = [], data = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-')); let t = 1_800_000_000, ip = 1;
  const app = Server.create({ port: 0, data, url: 'https://mtonga.test', botToken: bot ? '1:test' : '', tgApi: tg.url, admins: [BOSS], dev }, { now: () => t, quiet: true, log: (x) => logs.push(x), fetch: async () => { throw new Error('сети нет'); } }), { ctx } = app, o = { app, ctx, tg, logs, rub: 150, data };
  if (!dev) { ctx.rates ||= {}; ctx.rates.rub = async () => (o.rub ? { rub: o.rub, at: t } : null); ctx.chain.health = () => ({ ok: true }); }
  const port = await app.start(); if (bot) for (let i = 0; i < 100 && !ctx.bot.name; i++) await sleep(10);
  o.guest = (f = {}) => { const token = Auth.newToken(), id = Auth.tokenHash(token); ctx.store.run('INSERT INTO sessions (id, wallet, tg_id, tg_name, tg_at, tg_app, created_at, seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, f.wallet || null, f.tg || null, f.name || null, f.at ?? t, f.app ? 1 : 0, t, t); return { cookie: `__Host-mt=${token}`, id }; };
  o.api = async (who, method, url, body) => { const raw = Buffer.isBuffer(body), r = await fetch(`http://127.0.0.1:${port}/api/${url}`, { method, headers: { 'x-mt': '1', 'x-real-ip': `10.1.${ip >> 8}.${ip++ & 255}`, ...(who && who.cookie ? { cookie: who.cookie } : {}) }, body: method === 'GET' ? undefined : raw ? body : JSON.stringify(body || {}) }); const mt = r.headers.getSetCookie().find((x) => /^(__Host-)?mt=/.test(x)); if (who && mt) who.cookie = mt.split(';')[0]; const b = Buffer.from(await r.arrayBuffer()); return { code: r.status, h: r.headers, b, ...(/json/.test(r.headers.get('content-type')) ? { j: JSON.parse(b.toString()) } : {}) }; };
  o.get = (who, url) => o.api(who, 'GET', url); o.post = (who, url, body) => o.api(who, 'POST', url, body);
  o.boss = o.guest({ tg: BOSS, name: 'Хозяин' }); if (!dev) ctx.settings.set({ sales: true });
  let n = 0; o.buy = async (f = {}, who = o.guest()) => { const r = await o.post(who, 'orders', { idem: `zakaz-${String(++n).padStart(6, '0')}`, color: 'blue', qty: 1, country: 'RU', name: 'Ёлкина Анна', address: '101000, Москва, ул. Примерная, 1', phone: '+79000001001', ...f }); assert.equal(r.code, 200, JSON.stringify(r.j)); return r.j; };
  o.pay = (v, f = {}) => ctx.shop.incoming({ tx: hex(), nano: v.nano, sender: RAW(5), to: v.pay_to, memo: `MT-${v.code}`, at: t, ...f });
  o.set = (v, body) => o.post(o.boss, `admin/orders/${v.code}`, body); o.find = async (q) => (await o.get(o.boss, `admin/orders?${new URLSearchParams(q)}`)).j; o.now = () => t; o.pass = (s) => { t += s; };
  o.stop = async () => { await app.stop(); tg.close(); fs.rmSync(data, { recursive: true, force: true }); }; return o;
}
const run = (name, opt, fn) => test(name, async () => { const w = await world(opt); try { await fn(w); } finally { await w.stop(); } });

run('чужим закрыт каждый адрес админки', {}, async (w) => {
  const who = [[null, 401], [w.guest(), 401], [w.guest({ tg: 8 }), 403], [w.guest({ tg: BOSS, app: true }), 403], [w.guest({ tg: BOSS, at: w.now() - 15 * 86400 }), 403]], all = Object.keys(w.ctx.admin.routes).filter((k) => k.includes('/api/admin/')); assert.ok(all.length >= 18);
  for (const k of all) { const [m, p] = k.split(' '), url = p.slice(5).replace(/:\w+/g, '1'); for (const [s, code] of who) { const r = await w.api(s, m, url); assert.equal(r.code, code, `${k} ${code}`); assert.deepEqual(Object.keys(r.j).sort(), ['en', 'error', 'ru']); } }
  assert.equal((await w.get(w.boss, 'admin/home')).code, 200); w.ctx.settings.set({ admins: [8] }); assert.equal((await w.get(w.boss, 'admin/home')).code, 403, 'убрали из списка — закрыто сразу');
});
run('поиск: код, ФИО с ё и любым регистром, телефон, номер кепки, трек; страницы по 30', {}, async (w) => {
  const a = await w.buy(), b = await w.buy({ name: 'Ким Алексей', phone: '+77010002030', country: 'KZ', qty: 2 }); w.pay(a); w.pay(b); await w.set(a, { state: 'packing' }); await w.set(a, { state: 'sent', tracking: 'RP 1234 5678' });
  const n = w.ctx.shop.numbersOf(w.ctx.shop.byCode(b.code).id), codes = async (q) => (await w.find({ q })).orders.map((x) => x.code);
  for (const q of [a.code, a.code.toLowerCase(), `MT-${a.code}`, `№${a.code}`, 'елкина', 'ЁЛКИНА анна', '8 (900) 000-10-01', '0001001', 'rp12345678', 'RP 1234']) assert.deepEqual(await codes(q), [a.code], q);
  assert.deepEqual(await codes(String(n[0])), [b.code]); assert.deepEqual(await codes(`№ ${n[1]}`), [b.code]); assert.deepEqual(await codes('%'), []); assert.deepEqual(await codes("' OR 1=1 --"), []);
  assert.deepEqual((await w.find({ state: 'sent' })).orders.map((x) => x.code), [a.code]); assert.equal((await w.find({ state: 'paid,sent' })).orders.length, 2); assert.equal((await w.get(w.boss, 'admin/orders?state=zzz')).code, 400);
  for (let i = 0; i < 40; i++) await w.buy(); const p = await w.find({}), q = await w.find({ before: p.next }); assert.equal(p.orders.length, 30); assert.equal(q.orders.length, 12); assert.equal(q.next, null); assert.equal(new Set([...p.orders, ...q.orders].map((x) => x.code)).size, 42);
});
run('путь заказа: шаг вперёд и назад, прыжок нельзя, повтор безопасен, о треке пишем один раз', {}, async (w) => {
  const s = w.guest({ tg: 77 }), v = await w.buy({ stitch: '' }, s); assert.equal((await w.set(v, { state: 'paid' })).code, 409, 'без денег не оплатить'); w.pay(v);
  const full = (await w.get(w.boss, `admin/orders/${v.code}`)).j; assert.equal(full.name, 'Ёлкина Анна'); assert.equal(full.address, '101000, Москва, ул. Примерная, 1'); assert.equal(full.phone, '+79000001001'); assert.equal(full.payments.length, 1); assert.deepEqual(full.next, ['packing', 'cancelled']); assert.equal(full.tg.id, 77);
  const bad = await w.set(v, { state: 'sent' }); assert.equal(bad.code, 409); assert.equal(bad.j.state, 'paid'); assert.equal((await w.set(v, { state: 'packing' })).j.state, 'packing'); assert.equal((await w.set(v, { state: 'packing' })).code, 200); assert.equal((await w.set(v, { state: 'paid' })).j.state, 'paid');
  await w.set(v, { state: 'packing' }); assert.equal((await w.set(v, { state: 'sent', tracking: '<b>' })).code, 400); assert.equal((await w.get(w.boss, `admin/orders/${v.code}`)).j.state, 'packing', 'отказ не меняет ничего');
  await w.set(v, { state: 'sent', tracking: 'RP123', note: 'звонить <вечером>' }); await w.set(v, { state: 'packing' }); await w.set(v, { state: 'sent' }); await w.set(v, { tracking: 'RP124' }); assert.equal((await w.set(v, { state: 'done' })).j.state, 'done'); for (let i = 0; i < 200 && w.tg.sent.filter((x) => x.chat_id === 77 && /Трек/.test(x.text)).length < 2; i++) await sleep(10); await sleep(50);
  assert.deepEqual(w.tg.sent.filter((x) => x.chat_id === 77 && /Трек/.test(x.text)).map((x) => /RP\d+/.exec(x.text)[0]), ['RP123', 'RP124']); assert.equal((await w.get(s, `orders/${v.code}`)).j.tracking, 'RP124');
  const log = JSON.stringify((await w.get(w.boss, 'admin/log')).j), out = log + w.logs.join() + JSON.stringify(w.tg.sent); assert.match(log, /packing/); for (const x of ['лкина', 'Примерная', '9000001001', 'вечером']) assert.ok(!out.includes(x), `${x} ушло наружу`);
  assert.equal((await w.set({ code: 'NNNNNNNNNN' }, { state: 'paid' })).code, 404);
});
run('review: принять с выдачей номера, отклонить; номеров нет — не принять; перевод без кода привязывается', {}, async (w) => {
  const a = await w.buy(), b = await w.buy(), c = await w.buy(), d = await w.buy(); for (const v of [a, b, c]) w.pay(v, { nano: v.nano - 1e9 });
  let h = (await w.get(w.boss, 'admin/home')).j; assert.equal(h.review, 3); assert.equal(h.issued, 0); assert.equal((await w.find({ state: 'review' })).orders[0].why, 'short');
  const [x, y] = await Promise.all([w.set(a, { state: 'paid' }), w.set(a, { state: 'paid' })]); assert.equal(x.j.numbers.length, 1); assert.deepEqual(y.j.numbers, x.j.numbers); assert.equal((await w.set(b, { state: 'cancelled' })).j.state, 'cancelled'); assert.equal((await w.set(b, { state: 'paid' })).code, 409); assert.equal(w.pay(b).how, 'extra', 'отклонённый заказ сам не оживает');
  const tx = hex(); w.pay(d, { tx, memo: 'за кепку' }); const l = (await w.get(w.boss, 'admin/payments')).j.payments; assert.equal(l.length, 1); assert.equal((await w.post(w.boss, `admin/payments/${tx}`, { code: a.code })).code, 409); assert.equal((await w.post(w.boss, `admin/payments/${tx}`, { code: d.code })).j.state, 'paid'); assert.equal((await w.post(w.boss, `admin/payments/${tx}`, { code: d.code })).code, 404);
  const id = w.ctx.shop.byCode(a.code).id; w.ctx.store.tx(() => { for (let n = 1; n <= 555; n++) w.ctx.store.run('INSERT OR IGNORE INTO numbers (n, order_id, at) VALUES (?, ?, 1)', n, id); });
  const no = await w.set(c, { state: 'paid' }); assert.equal(no.code, 409); assert.equal(no.j.error, 'left'); assert.equal((await w.find({ state: 'review' })).orders.length, 1);
  h = (await w.get(w.boss, 'admin/home')).j; assert.equal(h.left, 0); assert.equal(h.sum.all.orders, 2); assert.equal(h.sum.all.rub, 9000); w.pass(90000); h = (await w.get(w.boss, 'admin/home')).j; assert.equal(h.sum.day.orders, 0); assert.equal((await w.get(w.boss, 'admin/numbers')).j.numbers.length, 555);
});
run('настройки: поле с ошибкой не сохраняет ничего, продажи без курса не включить', {}, async (w) => {
  const set = (b) => w.post(w.boss, 'admin/settings', b); assert.equal((await set({ price: 4500, ship: -1 })).j.field, 'ship'); assert.equal(w.ctx.settings.get().price, 4000); assert.equal((await set({ price: 4500 })).j.settings.price, 4500); assert.equal((await set({ constructor: 1 })).code, 400);
  await set({ sales: false }); w.rub = 0; assert.equal((await set({ sales: true })).j.error, 'rate'); w.rub = 150; assert.equal((await set({ sales: true })).j.settings.sales, true);
});
run('кошелёк получателя и список админов меняются только после числа в Telegram, один раз', {}, async (w) => {
  const old = w.ctx.settings.get().pay_to, press = async (body, right) => {
    const r = await w.post(w.boss, 'admin/settings', body); assert.equal(r.code, 200, JSON.stringify(r.j)); const { hash, num } = r.j.confirm, token = w.tg.sent.at(-1).reply_markup.inline_keyboard[0][0].url.split('.').pop(); assert.equal((await w.post(w.boss, 'admin/confirm', { hash })).j.state, 'wait');
    await w.post(w.guest(), 'tg/answer', { hash, token, num: right ? num : num === 99 ? 98 : num + 1 }); let s; for (let i = 0; i < 100; i++) { s = (await w.post(w.boss, 'admin/confirm', { hash })).j; if (s.state !== 'wait') break; await sleep(10); } return { ...s, hash };
  };
  assert.equal((await press({ pay_to: RAW(9), price: 4100 }, false)).state, 'no'); assert.equal(w.ctx.settings.get().pay_to, old); assert.equal(w.ctx.settings.get().price, 4100);
  const s = await press({ pay_to: RAW(9) }, true); assert.equal(s.state, 'ok'); assert.equal(s.settings.pay_to, Auth.nice(RAW(9))); assert.ok(w.tg.sent.some((x) => x.text.includes(Auth.nice(RAW(9)))), 'новый адрес показан в Telegram');
  w.ctx.settings.set({ pay_to: old }); assert.equal((await w.post(w.boss, 'admin/confirm', { hash: s.hash })).j.state, 'ok'); assert.equal(w.ctx.settings.get().pay_to, old, 'второй раз не применяется');
  assert.equal((await w.post(w.boss, 'admin/settings', { admins: [8] })).j.field, 'admins'); assert.equal((await press({ admins: [BOSS, 8] }, true)).state, 'ok'); assert.deepEqual(w.ctx.settings.get().admins, [BOSS, 8]);
  const r = await w.post(w.boss, 'admin/settings', { pay_to: RAW(9) }); assert.equal((await w.post(w.guest({ tg: 8 }), 'tg/answer', { hash: r.j.confirm.hash, token: 'A'.repeat(32), num: r.j.confirm.num })).j.state, 'late', 'без ссылки из письма'); assert.notEqual((await w.post(w.guest({ tg: 8 }), 'admin/confirm', { hash: r.j.confirm.hash })).j.state, 'ok', 'чужой админ чужое не подтвердит'); assert.equal(w.ctx.settings.get().pay_to, old);
  w.tg.deaf.add(BOSS); assert.equal((await w.post(w.boss, 'admin/settings', { pay_to: RAW(3), price: 9000 })).code, 503); assert.equal(w.ctx.settings.get().price, 4100, 'бот молчит — не сохранено ничего');
});
run('поддержка: ответ уходит экранированным, недошедшее не записывается', {}, async (w) => {
  w.tg.say(1001, 'Анна', 'Где моя <кепка>?'); for (let i = 0; i < 100 && !(await w.get(w.boss, 'admin/home')).j.support; i++) await sleep(10);
  const l = (await w.get(w.boss, 'admin/support')).j.threads; assert.equal(l.length, 1); assert.equal(l[0].state, 'new'); assert.equal(l[0].last, 'Где моя <кепка>?');
  const r = await w.post(w.boss, 'admin/support/1001', { text: 'Уже <едет> & скоро' }); assert.equal(r.j.state, 'open'); assert.equal(r.j.messages.length, 2); assert.equal(r.j.messages[1].admin, BOSS); assert.equal(w.tg.sent.at(-1).text, 'Уже &lt;едет&gt; &amp; скоро');
  w.tg.deaf.add(1001); assert.equal((await w.post(w.boss, 'admin/support/1001', { text: 'ау' })).code, 502); assert.equal((await w.get(w.boss, 'admin/support/1001')).j.messages.length, 2); assert.equal((await w.post(w.boss, 'admin/support/1001/close')).j.state, 'closed'); assert.equal((await w.post(w.boss, 'admin/support/1001', { text: ' ' })).code, 400); assert.equal((await w.get(w.boss, 'admin/support/5')).code, 404);
});
run('лента и картинки: только настоящие изображения, из папки не выйти', {}, async (w) => {
  for (const b of [Buffer.from('<svg onload=alert(1)>'.padEnd(80)), Buffer.from('GIF89a'.padEnd(80)), Buffer.alloc(0)]) assert.equal((await w.post(w.boss, 'admin/photo', b)).code, 400); const f = (await w.post(w.boss, 'admin/photo', PNG)).j; assert.match(f.file, /^[0-9a-f]{32}-png$/, 'без точки: nginx не примет за картинку сайта');
  const g = await w.get(null, `media/${f.file}`); assert.deepEqual(g.b, PNG); assert.equal(g.h.get('content-type'), 'image/png'); assert.equal(g.h.get('x-content-type-options'), 'nosniff'); assert.match(g.h.get('cache-control'), /31536000/); for (const x of ['..%2fmtonga.db', '%2e%2e%2fmtonga.db', 'mtonga.db', `${'0'.repeat(32)}.png`]) assert.equal((await w.get(null, `media/${x}`)).code, 404, x);
  assert.equal((await w.post(w.boss, 'admin/posts', { title: 'Я' })).j.field, 'title'); assert.equal((await w.post(w.boss, 'admin/posts', { title: 'Новость', text: 'Текст', photo: '../x.png' })).j.field, 'photo');
  const p = (await w.post(w.boss, 'admin/posts', { title: 'Новость', text: 'Текст', photo: f.file })).j; assert.equal(p.shown, true); const e = (await w.post(w.boss, `admin/posts/${p.id}`, { shown: false })).j; assert.equal(e.shown, false); assert.equal(e.title, 'Новость'); assert.equal((await w.post(w.boss, `admin/posts/${p.id}/delete`)).j.ok, true); assert.equal((await w.post(w.boss, `admin/posts/${p.id}/delete`)).code, 404); assert.deepEqual((await w.get(w.boss, 'admin/posts')).j.posts, []);
});
run('проба: вход, оплата, примеры и сброс без сети и Telegram', { dev: true, bot: false }, async (w) => {
  const me = {}, l = await w.post(me, 'dev/login', { units: 5_000_000, tg: BOSS, sales: true }); assert.equal(l.code, 200, JSON.stringify(l.j)); assert.equal(l.j.admin, true); assert.equal(l.j.wallet.enough, true); assert.equal(l.j.wallet.units, '5000000');
  const v = await w.buy({ qty: 2 }, me); assert.equal(v.member, true); const p = (await w.post(me, 'dev/pay', { code: v.code })).j; assert.equal(p.how, 'ok'); assert.equal(p.order.numbers.length, 2); const x = await w.buy({}, me); assert.equal((await w.post(me, 'dev/pay', { code: x.code, short: true })).j.order.state, 'review'); assert.equal((await w.post(me, 'dev/pay', { code: x.code })).j.order.state, 'paid');
  assert.equal((await w.post(me, 'dev/seed')).code, 200); const o = (await w.get(me, 'admin/orders')).j.orders; assert.equal(new Set(o.map((z) => z.state)).size, 7); assert.equal((await w.post(me, 'admin/settings', { pay_to: RAW(9) })).j.confirm.num > 9, true);
  assert.equal((await w.post(me, 'dev/reset')).j.ok, true); assert.equal((await w.get(me, 'site')).j.left, 555); assert.equal((await w.post(me, 'dev/login', { tg: null, wallet: null })).j.tg, null);
});
test('на сервере пробы нет', async () => {
  const w = await world({ bot: false }); try { for (const k of ['login', 'pay', 'seed', 'reset']) assert.equal((await w.post(w.boss, `dev/${k}`)).code, 404); assert.throws(() => Dev.create(w.ctx), /запрещена/); assert.equal(Server.conf({ MT_DEV: '1', NODE_ENV: 'production' }).dev, false); const r = await w.post(w.boss, 'admin/settings', { pay_to: RAW(9) }); assert.equal(r.code, 503); assert.equal(r.j.error, 'bot'); } finally { await w.stop(); }
});

run('порядок сборки: старые первыми, что делать дальше, дверь', {}, async (w) => {
  const g = async (who, url) => (await w.get(who, url)).j, a = await w.buy(), b = await w.buy(), c = await w.buy(); assert.ok(a && b && c);
  const code = (x) => x.code || x.j.code, codes = [a, b, c].map(code);
  assert.equal((await g(w.boss, 'admin/home')).todo, null);
  for (const k of codes.slice(0, 2)) { const o = w.ctx.shop.byCode(k); w.ctx.shop.incoming({ tx: hex(), nano: o.nano, sender: RAW(5), to: o.pay_to, memo: `MT-${k}`, at: w.ctx.now() }); }
  const h = await g(w.boss, 'admin/home'); assert.equal(h.todo.code, codes[0]); assert.equal(h.todo.state, 'paid'); assert.equal(h.todo.numbers.length, 1);
  assert.deepEqual((await g(w.boss, 'admin/orders?old=1')).orders.map((x) => x.code), codes); assert.deepEqual((await g(w.boss, 'admin/orders?n=150')).orders.map((x) => x.code), [...codes].reverse());
  const first = (await g(w.boss, 'admin/orders?old=1')).orders[0]; assert.deepEqual((await g(w.boss, `admin/orders?old=1&before=${first.id}`)).orders.map((x) => x.code), codes.slice(1));
  w.ctx.shop.incoming({ tx: hex(), nano: w.ctx.shop.byCode(codes[2]).nano, sender: RAW(6), to: w.ctx.settings.get().pay_to, memo: '', at: w.ctx.now() }); assert.deepEqual((await g(w.boss, 'admin/payments')).payments[0].like.map((x) => x.code), [codes[2]]);
  for (const [who, want] of [[w.boss, 'in'], [w.guest(), 'guest'], [w.guest({ tg: 8 }), 'no'], [w.guest({ tg: BOSS, app: true }), 'again'], [w.guest({ tg: BOSS, at: w.ctx.now() - 15 * 86400 }), 'again']]) assert.equal((await g(who, 'admin-door')).state, want);
});

run('лишние и неузнанные деньги: видны на главной, вернули — отметили, мелочь не мешает', {}, async (w) => {
  const v = await w.buy(), old = w.ctx.settings.get().pay_to, tx = hex(), un = hex(); w.pay(v); w.pay(v, { tx }); for (let i = 0; i < 300; i++) w.pay(v, { nano: 1, memo: i % 2 ? '' : v.memo }); w.pay(v, { tx: un, memo: '', nano: 7e9 });
  let h = (await w.get(w.boss, 'admin/home')).j, l = (await w.get(w.boss, 'admin/payments')).j; assert.deepEqual([h.extra, h.unknown], [1, 1]); assert.deepEqual(l.extra.map((x) => [x.tx, x.code, x.state, x.nano]), [[tx, v.code, 'paid', v.nano]]); assert.deepEqual(l.payments.map((x) => [x.tx, x.foreign, x.to]), [[un, false, old]]);
  const back = (t, b) => w.post(w.boss, `admin/payments/${t}`, b); assert.equal((await back(tx, { returned: 'да' })).code, 400); assert.equal((await back(hex(), { returned: true })).code, 404); assert.equal((await back(w.ctx.shop.byCode(v.code).tx, { returned: true })).code, 404, 'оплату заказа так не вернуть'); assert.equal((await back(tx, { returned: true })).j.returned, true); await back(un, { returned: true });
  h = (await w.get(w.boss, 'admin/home')).j; assert.deepEqual([h.extra, h.unknown], [0, 0]); assert.equal((await back(un, { code: v.code })).code, 404, 'возвращённое к заказу не привязать'); assert.ok((await w.get(w.boss, `admin/orders/${v.code}`)).j.payments.find((p) => p.tx === tx).returned_at); assert.equal((await back(tx, { returned: false })).code, 200); assert.equal((await w.get(w.boss, 'admin/home')).j.extra, 1); assert.match(JSON.stringify((await w.get(w.boss, 'admin/log')).j), /order\.returned/);
  w.ctx.settings.set({ pay_to: RAW(9) }); const n = await w.buy(); w.pay(n, { to: old }); l = (await w.get(w.boss, 'admin/payments')).j; assert.equal(l.payments[0].foreign, true); assert.equal(l.payments[0].to, old);
});
run('возврат оплаченного заказа: номера остаются за ним или, по решению админа, снова в продаже', {}, async (w) => {
  const a = await w.buy({ qty: 2 }), b = await w.buy(); w.pay(a); w.pay(b); await w.set(b, { state: 'packing' }); assert.equal((await w.get(w.boss, 'admin/home')).j.held, 0); assert.equal((await w.set(a, { state: 'cancelled', free: 'да' })).code, 400); let r = await w.set(a, { state: 'cancelled' }); assert.equal(r.j.state, 'cancelled'); assert.equal(r.j.numbers.length, 2); assert.deepEqual(r.j.next, []);
  r = await w.set(b, { state: 'cancelled', free: true }); assert.deepEqual(r.j.numbers, []); const h = (await w.get(w.boss, 'admin/home')).j; assert.equal(h.left, 553); assert.equal(h.sum.all.orders, 0); assert.equal(w.pay(b).how, 'extra', 'возвращённый заказ не оживает'); assert.match(JSON.stringify((await w.get(w.boss, 'admin/log')).j), /freed/);
  const c = await w.buy(); w.pay(c); await w.set(c, { state: 'packing' }); await w.set(c, { state: 'sent' }); assert.equal((await w.set(c, { state: 'cancelled' })).code, 409, 'посылка уехала');
});
run('заказ держателя: админ видит, есть ли у него токены сейчас', {}, async (w) => {
  let has = true; w.ctx.account.share = async () => ({ percent: has ? 0.7 : 0.2, enough: true, perks: has }); const s = w.guest({ wallet: RAW(3) }), v = await w.buy({}, s); w.pay(v); assert.deepEqual((await w.get(w.boss, `admin/orders/${v.code}`)).j.holds, { percent: 0.7, enough: true, perks: true }); has = false; assert.deepEqual((await w.get(w.boss, `admin/orders/${v.code}`)).j.holds, { percent: 0.2, enough: true, perks: false }, 'карта ещё есть, а на скидку уже не хватает');
  w.ctx.account.share = () => new Promise(() => {}); const at = Date.now(); assert.equal((await w.get(w.boss, `admin/orders/${v.code}`)).j.holds, null); assert.ok(Date.now() - at < 2000, 'сеть молчит — заказ всё равно открывается'); const u = await w.buy(); w.pay(u); assert.equal((await w.get(w.boss, `admin/orders/${u.code}`)).j.holds, null);
});
run('порог карты меняется в админке отдельно от доли для скидок', {}, async (w) => {
  const put = (b) => w.post(w.boss, 'admin/settings', b); let r = await put({ card_tokens: 2_000_000 }); assert.equal(r.code, 200, JSON.stringify(r.j)); assert.deepEqual([r.j.settings.card_tokens, r.j.settings.card_min], [2_000_000, 0.5]);
  const s = (await w.get(null, 'site')).j; assert.deepEqual([s.card_tokens, s.card_min], [2_000_000, 0.5]); r = await put({ card_tokens: 1.5 }); assert.equal(r.code, 400); assert.equal(r.j.field, 'card_tokens'); assert.match(r.j.ru, /монет для карты/); assert.match((await put({ card_min: 0 })).j.ru, /доля для скидок/);
  assert.match(JSON.stringify((await w.get(w.boss, 'admin/log')).j), /"was":\{"card_tokens":1000000\},"now":\{"card_tokens":2000000\}/); assert.equal((await w.post(w.guest(), 'admin/settings', { card_tokens: 1 })).code, 401);
});
run('картинка: большая доходит целиком и сразу многим, прежние имена открываются, cookie в ответе нет', {}, async (w) => {
  const big = Buffer.concat([PNG, crypto.randomBytes(5 * 1024 * 1024 - PNG.length)]), f = (await w.post(w.boss, 'admin/photo', big)).j; for (const r of await Promise.all(Array.from({ length: 12 }, () => w.get(null, `media/${f.file}`)))) assert.ok(r.b.equals(big));
  const old = `${'a'.repeat(32)}.png`; fs.writeFileSync(path.join(w.data, 'media', old), PNG); w.pass(700); const r = await w.get(w.boss, `media/${old}`); assert.equal(r.code, 200); assert.equal(r.h.get('set-cookie'), null, 'ответ общий для всех');
  const no = await w.post(w.boss, 'admin/photo', Buffer.concat([big, Buffer.alloc(1024 * 1024)])); assert.equal(no.code, 413); assert.equal(no.j.error, 'big');
});
run('номера прежнего магазина: внесены — никому не выдаются, возвращаются в продажу по одному', {}, async (w) => {
  const put = (b, who = w.boss) => w.post(who, 'admin/numbers', b), left = async () => (await w.get(w.boss, 'admin/home')).j.left;
  let r = await put({ add: '№1, 5; 10 – 12,\n 555 5' }); assert.equal(r.code, 200, JSON.stringify(r.j)); assert.equal(r.j.added, 6); assert.deepEqual(r.j.taken.map((x) => x.n), [1, 5, 10, 11, 12, 555]); assert.equal(r.j.left, 549); assert.equal((await w.get(null, 'site')).j.left, 549);
  r = await put({ add: '5, 13' }); assert.equal(r.j.added, 1, 'повтор не ошибка'); assert.equal(await left(), 548);
  for (const add of ['', ' , ', '0', '556', '20-10', '1-600', 'пять', '1.5e2', '-3', '1--4', 7, null, ['1'], '1,'.repeat(2500)]) { r = await put({ add }); assert.equal(r.code, 400, JSON.stringify(add)); assert.equal(r.j.field, 'add'); }
  for (const b of [{}, { add: '7', free: 7 }, { free: '5' }, { free: 1.5 }]) assert.equal((await put(b)).code, 400); assert.equal(await left(), 548, 'отказ ничего не вносит');
  const v = await w.buy(); w.pay(v); const n = w.ctx.shop.numbersOf(w.ctx.shop.byCode(v.code).id)[0], was = await left(), free = [...Array(555)].map((_, i) => i + 1).find((x) => x !== n && ![1, 5, 10, 11, 12, 13, 555].includes(x));
  r = await put({ add: `${free}, ${n}` }); assert.equal(r.code, 409); assert.deepEqual(r.j.clash, [{ n, code: v.code }]); assert.equal(await left(), was);
  r = await put({ free: 5 }); assert.ok(!r.j.taken.some((x) => x.n === 5)); assert.equal(await left(), was + 1); assert.equal((await put({ free: 5 })).code, 200, 'второй раз ничего не меняет'); assert.equal(await left(), was + 1); assert.equal((await put({ free: n })).code, 200); assert.equal(w.ctx.shop.numbersOf(w.ctx.shop.byCode(v.code).id)[0], n, 'номер заказа так не освободить');
  const log = (await w.get(w.boss, 'admin/log')).j.log.filter((x) => x.what.startsWith('numbers.')); assert.deepEqual(log.map((x) => x.what), ['numbers.free', 'numbers.add', 'numbers.add']); assert.equal(log[2].data.list, '1, 5, 10-12, 555');
});
run('весь остаток выдаётся только из свободных номеров, лишний заказ не продаётся', {}, async (w) => {
  const r = await w.post(w.boss, 'admin/numbers', { add: '1-300, 304-555' }); assert.equal(r.j.left, 3); const got = [];
  for (let i = 0; i < 3; i++) { const v = await w.buy(); assert.equal(w.pay(v).how, 'ok'); got.push(...w.ctx.shop.numbersOf(w.ctx.shop.byCode(v.code).id)); } assert.deepEqual(got.sort(), [301, 302, 303]);
  const x = await w.post(w.guest(), 'orders', { idem: 'zakaz-lishniy', color: 'blue', qty: 1, country: 'RU', name: 'Ёлкина Анна', address: '101000, Москва, ул. Примерная, 1', phone: '+79000001001' }); assert.equal(x.code, 409); assert.equal(x.j.error, 'left');
});
run('заказ открывается из того же Telegram в другом браузере, чужому нет', {}, async (w) => {
  const v = await w.buy({}, w.guest({ tg: 50 })), other = w.guest({ tg: 50 }); assert.equal((await w.get(other, `orders/${v.code}`)).code, 200); assert.equal((await w.get(other, 'orders')).j.orders.length, 1);
  for (const who of [w.guest(), w.guest({ tg: 51 }), null]) { assert.equal((await w.get(who, `orders/${v.code}`)).code, 404); assert.equal((await w.get(who, 'orders')).j.orders.length, 0); }
  const no = await w.buy(); assert.equal((await w.get(w.guest(), `orders/${no.code}`)).code, 404, 'без Telegram с обеих сторон — тоже чужой');
});

run('перевод без кода: чужие заказы на ту же сумму, оформленные позже, не подсказываются и сами не привязываются', {}, async (w) => {
  const v = await w.buy(), nano = w.ctx.shop.byCode(v.code).nano, tx = hex(); w.pass(400); w.ctx.shop.incoming({ tx, nano, sender: RAW(6), to: w.ctx.settings.get().pay_to, memo: '', at: w.ctx.now() }); w.pass(30);
  const late = []; for (let i = 0; i < 3; i++) late.push(await w.buy()); assert.ok(late.every((x) => w.ctx.shop.byCode(x.code).nano === nano));
  assert.deepEqual((await w.get(w.boss, 'admin/payments')).j.payments[0].like.map((x) => x.code), [v.code]);
  const tie = (b) => w.post(w.boss, `admin/payments/${tx}`, b), r = await tie({ code: late[0].code }); assert.equal(r.code, 409); assert.equal(r.j.error, 'later'); assert.equal(w.ctx.shop.byCode(late[0].code).state, 'wait'); assert.equal((await tie({ code: late[0].code, sure: 'да' })).code, 409);
  assert.equal((await tie({ code: v.code })).j.state, 'paid');
  const tx2 = hex(); w.ctx.shop.incoming({ tx: tx2, nano, sender: RAW(6), to: w.ctx.settings.get().pay_to, memo: '', at: w.ctx.now() - 60 }); assert.equal((await w.post(w.boss, `admin/payments/${tx2}`, { code: late[1].code, sure: true })).j.state, 'paid', 'админ проверил и подтвердил');
});
