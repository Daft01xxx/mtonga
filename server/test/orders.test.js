'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto');
const Server = require('../server.js'), hex = () => crypto.randomBytes(32).toString('hex'), RAW = (n) => `0:${String(n).padStart(64, '0')}`;
const ORDER = { color: 'blue', qty: 1, country: 'RU', name: 'Иванова Анна', address: '101000, Москва, ул. Примерная, 1', phone: '8 (900) 000-10-01' };
const no = (c) => (e) => { assert.equal(e.code, c, e.stack); return true; };

function world({ data = ':memory:', old = null } = {}) {
  let t = 1_800_000_000, ip = 1; const said = [], o = { said, old };
  const app = Server.create({ port: 0, data, url: 'https://mtonga.test', botToken: '', tgApi: 'http://127.0.0.1:1', admins: [7], dev: false }, { now: () => t, quiet: true, log: () => {}, fetch: async () => { throw new Error('сети нет'); }, net: { last: async () => { throw new Error('сети нет'); }, close() {} } }), { ctx } = app;
  ctx.chain.holding = async () => ({ units: 0n, supply: 10n ** 15n, percent: 0, at: t }); ctx.chain.supply = async () => 10n ** 15n; ctx.chain.seen = () => t; ctx.chain.blind = () => false; ctx.rates.rub = async () => ({ rub: 150, at: t });
  ctx.rates.json = async () => { if (!o.old) throw new Error('молчит'); return o.old; };
  ctx.bot.tell = ctx.bot.mail = async (id, html, keys) => { said.push({ id, html, keys }); return true; }; ctx.bot.tellAdmins = async (html, keys) => { said.push({ id: 'admins', html, keys }); return []; };
  ctx.settings.set({ sales: true }); const { store, shop } = ctx, admin = app.ctx.admin || null;
  const boss = { id: 'boss', tg_id: 7, tg_name: 'Админ' };
  return Object.assign(o, { app, ctx, store, shop, now: () => t, pass: (s) => { t += s; },
    guest(f = {}) { const id = hex(); store.run('INSERT INTO sessions (id, wallet, tg_id, created_at, seen_at) VALUES (?, ?, ?, ?, ?)', id, f.wallet || null, f.tg || null, t, t); return { ...store.one('SELECT * FROM sessions WHERE id = ?', id) }; },
    call: async (s, name, body = {}, params = {}) => shop.routes[name]({ s, body, params, query: {}, ip: `10.0.${ip >> 8}.${ip++ & 255}` }),
    admin: async (name, body = {}, params = {}, query = {}) => admin.routes[name]({ s: boss, body, params, query }),
    buy: (s, b = {}) => o.call(s, 'POST /api/orders', { idem: hex().slice(0, 16), ...ORDER, ...b }),
    pay: (v, f = {}) => shop.incoming({ tx: hex(), nano: v.nano, sender: RAW(5), to: v.pay_to, memo: `MT-${v.code}`, at: t, ...f }), row: (v) => shop.byCode(v.code), nums: (v) => shop.numbersOf(shop.byCode(v.code).id) });
}
const leave = (w, n) => { const id = w.store.run("INSERT INTO orders (code, kind, state, session, idem, nano, pay_to, until, created_at, updated_at) VALUES ('SOLD', 'cap', 'done', 'x', 'x', 1, 'x', 1, 1, 1)").lastInsertRowid; w.store.tx(() => { for (let i = 1; i <= 555 - n; i++) w.store.run('INSERT INTO numbers (n, order_id, at) VALUES (?, ?, 1)', i, id); }); };

test('заплатил вовремя, номеров не было: сгорела чужая бронь — номер его, а не нового покупателя', async () => {
  const w = world(); leave(w, 15); const a = await w.buy(w.guest(), { qty: 10 }); w.store.run('UPDATE orders SET hold = 1 WHERE code = ?', a.code); const b = await w.buy(w.guest(), { qty: 5 }), c = await w.buy(w.guest(), { qty: 5 }).catch((e) => e);
  assert.equal(b.hold, false); assert.equal(typeof b.left, 'number', 'страница узнаёт, что брони нет и сколько осталось');
  if (c instanceof Error) assert.equal(c.code, 'left'); assert.equal(w.pay(b).state, 'paid');
  if (!(c instanceof Error)) { assert.equal(w.pay(c).state, 'review'); w.pass(1100); w.shop.expire(); assert.equal(w.row(c).state, 'paid'); assert.equal(w.nums(c).length, 5); await assert.rejects(w.buy(w.guest(), { qty: 10 }), no('left')); }
  assert.ok(w.store.one('SELECT COUNT(*) AS n FROM numbers').n <= 555);
});

test('номера старого магазина внесли во время продажи: своя бронь остаётся за тем, кто платит первым', async () => {
  const w = world(); leave(w, 15); const a = await w.buy(w.guest(), { qty: 5 }), b = await w.buy(w.guest(), { qty: 5 }); w.store.run("UPDATE orders SET hold = 1 WHERE code IN (?, ?)", a.code, b.code);
  for (let n = 541; n <= 547; n++) w.store.run('INSERT INTO taken (n, at) VALUES (?, 1)', n); assert.equal(w.pay(a).state, 'paid'); assert.equal(w.nums(a).length, 5); assert.equal(w.pay(b).state, 'review');
});

test('ответ на первый заказ потерялся: повтор отдаёт тот же заказ, чужому с тем же ключом — нет', async () => {
  const w = world(), idem = hex().slice(0, 24), none = () => ({ id: null, wallet: null, tg_id: null, make() { const s = w.guest(); Object.assign(this, s); return this; } }), a = await w.buy(none(), { idem }), again = none(), b = await w.buy(again, { idem });
  assert.equal(b.code, a.code); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM orders').n, 1); assert.equal((await w.call(again, 'GET /api/orders/:code', {}, { code: a.code })).code, a.code);
  const c = await w.buy(none(), { idem, name: 'Петров Пётр' }); assert.notEqual(c.code, a.code);
});

test('админ видел старое: оплаченный за это время заказ не отменить, вдвоём одну посылку не собрать', async () => {
  const w = world(); const v = await w.buy(w.guest({ tg: 50 })); w.pay(v, { nano: v.nano / 2 }); const seen = w.row(v); assert.equal(seen.state, 'review'); w.pay(v, { nano: v.nano / 2 }); assert.equal(w.row(v).state, 'paid');
  await assert.rejects(w.admin('POST /api/admin/orders/:code', { state: 'cancelled', from: 'review', paid: seen.paid_nano }, { code: v.code }), no('state')); assert.equal(w.row(v).state, 'paid');
  await w.admin('POST /api/admin/orders/:code', { state: 'packing', from: 'paid', paid: v.nano }, { code: v.code }); await assert.rejects(w.admin('POST /api/admin/orders/:code', { state: 'packing', from: 'paid', paid: v.nano }, { code: v.code }), no('state'));
  const s = await w.buy(w.guest()); w.pay(s, { nano: s.nano / 3 | 0 }); const was = w.row(s).paid_nano; w.pay(s, { nano: 2e8 }); await assert.rejects(w.admin('POST /api/admin/orders/:code', { state: 'cancelled', from: 'review', paid: was }, { code: s.code }), no('state'), 'сумма к возврату уже другая');
});

test('отменённый заказ с деньгами: долг виден, покупателю написали, возврат отмечается один раз', async () => {
  const w = world(), v = await w.buy(w.guest({ tg: 50 })); w.pay(v); w.said.length = 0; await w.admin('POST /api/admin/orders/:code', { state: 'cancelled', free: true }, { code: v.code });
  assert.match(w.said.find((x) => x.id === 50).html, /отменён\. Получили 30 GRAM, вернём/); assert.equal((await w.admin('GET /api/admin/home')).refund, 1); const l = (await w.admin('GET /api/admin/payments')).refund; assert.equal(l.length, 1); assert.equal(l[0].code, v.code); assert.equal(w.shop.view(w.row(v)).back, false);
  await w.admin('POST /api/admin/payments/:tx', { returned: true }, { tx: l[0].tx }); assert.equal((await w.admin('GET /api/admin/home')).refund, 0); assert.equal(w.shop.view(w.row(v)).back, true); await assert.rejects(w.admin('POST /api/admin/payments/:tx', { code: v.code }, { tx: l[0].tx }), no('none'), 'возвращённое не привязать');
});

test('перевод привязали не к тому: отменили и привязали заново, деньги не числятся за двумя', async () => {
  const w = world(), a = await w.buy(w.guest()), b = await w.buy(w.guest()), tx = hex(); w.pay(a, { tx, memo: '' }); await w.admin('POST /api/admin/payments/:tx', { code: b.code }, { tx }); assert.equal(w.row(b).state, 'paid');
  await assert.rejects(w.admin('POST /api/admin/payments/:tx', { code: a.code }, { tx }), no('none'), 'у живого заказа деньги не отнять'); await w.admin('POST /api/admin/orders/:code', { state: 'cancelled', free: true }, { code: b.code });
  await w.admin('POST /api/admin/payments/:tx', { code: a.code }, { tx }); assert.equal(w.row(a).state, 'paid'); assert.equal(w.nums(a).length, 1); assert.deepEqual([w.row(b).paid_nano, w.row(b).tx, w.row(b).payer], [null, null, null]); assert.equal((await w.admin('GET /api/admin/home')).refund, 0); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM payments').n, 1);
});

test('перевод не за заказ уходит из списка без записи о возврате, и его можно вернуть в список', async () => {
  const w = world(), tx = hex(), v = await w.buy(w.guest()); w.pay(v, { tx, memo: 'спасибо' }); assert.equal((await w.admin('GET /api/admin/home')).unknown, 1); await w.admin('POST /api/admin/payments/:tx', { other: true }, { tx }); assert.equal((await w.admin('GET /api/admin/home')).unknown, 0); assert.equal(w.store.one('SELECT returned_at FROM payments').returned_at, null);
  await assert.rejects(w.admin('POST /api/admin/payments/:tx', { code: v.code }, { tx }), no('none')); await w.admin('POST /api/admin/payments/:tx', { other: false }, { tx }); assert.equal((await w.admin('GET /api/admin/home')).unknown, 1);
});

test('старый магазин: выдал номер — приём закрылся, внесли — открылся; молчит — продажи идут', async () => {
  const w = world({ old: { sales: true, issued: 0 } }); await w.ctx.old.guard(); assert.equal(w.ctx.settings.get().sales, true); w.old = null; await w.ctx.old.guard(); assert.equal(w.ctx.settings.get().sales, true);
  w.old = { sales: true, issued: 2 }; await w.ctx.old.guard(); assert.equal(w.ctx.settings.get().sales, false); assert.match(w.said.at(-1).html, /Приём заказов остановлен/); await assert.rejects(w.admin('POST /api/admin/settings', { sales: true }), no('old'));
  await w.admin('POST /api/admin/numbers', { add: '7, 8' }); await w.admin('POST /api/admin/settings', { sales: true }); assert.equal(w.ctx.settings.get().sales, true); await w.ctx.old.guard(); assert.equal(w.ctx.settings.get().sales, true); assert.equal((await w.admin('GET /api/admin/settings')).old.entered, 2);
});

test('поиск: имя и фамилия в любом порядке; письма ведут в приложение', async () => {
  const w = world(), v = await w.buy(w.guest({ tg: 50 })); w.pay(v); assert.equal((await w.admin('GET /api/admin/orders', {}, {}, { q: 'анна иванова' })).orders.length, 1); assert.equal((await w.admin('GET /api/admin/orders', {}, {}, { q: 'анна петрова' })).orders.length, 0); assert.equal(w.said.find((x) => x.id === 50).keys[0][0].app, `/order?n=${v.code}`);
});

test('копия базы снимается раз в час, недописанная не считается готовой', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-copy-')), t0 = 1_800_000_000; let t = t0;
  const up = () => Server.create({ port: 0, data: dir, url: 'https://mtonga.test', botToken: '', tgApi: 'http://127.0.0.1:1', admins: [7], dev: false }, { now: () => t, quiet: false, log: () => {}, fetch: async () => { throw new Error('сети нет'); }, net: { last: async () => { throw new Error('сети нет'); }, account: async () => { throw new Error('сети нет'); }, txs: async () => { throw new Error('сети нет'); }, run: async () => { throw new Error('сети нет'); }, send: async () => {}, close() {} } });
  const copies = () => fs.readdirSync(path.join(dir, 'copies')).sort(); for (let i = 0; i < 2; i++) { const a = up(); await a.start(); await a.stop(); t += 60; }
  assert.equal(copies().length, 1, 'в тот же час вторую не снимаем'); t += 3600; const a = up(); await a.start(); await a.stop(); assert.equal(copies().length, 2); assert.ok(copies().every((x) => /T\d\d\.db$/.test(x))); fs.rmSync(dir, { recursive: true });
});
