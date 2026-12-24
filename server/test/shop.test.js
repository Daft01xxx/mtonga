'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const { Cell } = require('@ton/core');
const Server = require('../server.js'), { phoneOf } = require('../shop.js');
const RAW = (n) => `0:${String(n).padStart(64, '0')}`, hex = () => crypto.randomBytes(32).toString('hex');
const code = (c, field) => (e) => { assert.equal(e.code, c, e.stack); if (field) assert.equal(e.more.field, field); return true; };
const ALL = 930_881_308_216_054n, HALF = 4_654_406_541_081n, MLN = 1_000_000_000_000n;
const ORDER = { color: 'blue', qty: 1, country: 'RU', name: 'Иванова Анна', address: '101000, Москва, ул. Примерная, 1', phone: '8 (900) 000-10-01' };

function world(set = {}) {
  let t = 1_800_000_000, ip = 1; const said = [], logs = [], share = new Map(), o = { rub: 150, said, logs, share };
  const cf = { port: 0, data: ':memory:', url: 'https://mtonga.test', botToken: '', tgApi: 'http://127.0.0.1:1', admins: [7], dev: false };
  const app = Server.create(cf, { now: () => t, quiet: true, log: (x) => logs.push(x), fetch: async () => { throw new Error('сети нет'); }, net: { last: async () => { throw new Error('сети нет'); }, close() {} } }), { ctx } = app;
  ctx.chain ||= {}; ctx.rates ||= {}; ctx.bot ||= {};
  ctx.chain.holding = async (w) => { if (share.get(w) === 'мимо') throw new Error('сеть'); const p = share.get(w) || 0, units = typeof p === 'bigint' ? p : (ALL * BigInt(Math.round(p * 1e6)) + 99_999_999n) / 100_000_000n; return { units, supply: ALL, percent: Number(units * 100_000_000n / ALL) / 1e6, at: t }; };
  ctx.chain.supply = async () => ALL; ctx.chain.whole ||= Number; ctx.chain.health = () => ({ ok: true }); ctx.chain.seen = () => (o.seen === undefined ? t : o.seen); ctx.chain.blind = () => !!o.blind;
  ctx.rates.rub = async () => (o.rub ? { rub: o.rub, at: t } : null);
  ctx.bot.tell = ctx.bot.mail = async (id, html) => { said.push({ id, html }); return true; }; ctx.bot.tellAdmins = async (html) => { said.push({ id: 'admins', html }); return []; };
  assert.deepEqual(ctx.settings.set({ sales: true, ...set }), { ok: true });
  const { store, shop } = ctx;
  Object.assign(o, { app, ctx, store, shop, now: () => t, pass: (s) => { t += s; },
    guest(f = {}) { const id = hex(); store.run('INSERT INTO sessions (id, wallet, tg_id, created_at, seen_at) VALUES (?, ?, ?, ?, ?)', id, f.wallet || null, f.tg || null, t, t); return { ...store.one('SELECT * FROM sessions WHERE id = ?', id) }; },
    call: async (s, name, body = {}, params = {}, at) => shop.routes[name]({ s, body, params, query: {}, ip: at || `10.0.${ip >> 8}.${ip++ & 255}` }),
    buy: (s, b = {}, at) => o.call(s, 'POST /api/orders', { idem: hex().slice(0, 16), ...ORDER, ...b }, {}, at),
    pay: (v, f = {}) => shop.incoming({ tx: hex(), nano: v.nano, sender: RAW(5), to: v.pay_to, memo: `MT-${v.code}`, at: t, ...f }),
    see: (s, v) => o.call(s, 'GET /api/orders/:code', {}, { code: v.code }), row: (v) => shop.byCode(v.code), left: () => shop.left(), nums: () => store.all('SELECT n FROM numbers').map((x) => x.n) });
  return o;
}

test('цена: доставка, скидка держателя, округление вверх до 0,01 GRAM', async () => {
  const w = world(), a = w.guest(), b = w.guest({ wallet: RAW(1) }), c = w.guest({ wallet: RAW(2) }); w.share.set(RAW(1), 0.5); w.share.set(RAW(2), 0.49);
  const q = (s, qty = 2) => w.call(s, 'POST /api/orders/quote', { color: 'blue', qty, country: 'RU' });
  assert.deepEqual(await q(a), { rub_caps: 8000, rub_ship: 500, discount: 0, rub_total: 8500, rate: 150, nano: 56_670_000_000, gram: 56.67, member: false, left: 555 });
  const m = await q(b); assert.equal(m.member, true); assert.equal(m.discount, 425); assert.equal(m.rub_total, 8075); assert.equal(m.nano, 53_840_000_000);
  assert.equal((await q(c)).member, false); w.rub = 100; assert.equal((await q(a, 1)).nano, 45_000_000_000, 'ровная сумма не растёт на копейку');
  w.rub = 0; await assert.rejects(q(a), code('rate')); w.rub = 150; w.share.set(RAW(1), 'мимо'); await assert.rejects(q(b), code('net'));
  assert.equal((await w.call(a, 'GET /api/site')).left, 555);
});
test('скидка строго от 0,5 % выпуска: карта за миллион монет её не даёт', async () => {
  assert.ok(HALF * 200n >= ALL && (HALF - 1n) * 200n < ALL, 'граница посчитана верно');
  const w = world(), s = w.guest({ wallet: RAW(1) }), q = () => w.call(s, 'POST /api/orders/quote', { color: 'blue', qty: 1, country: 'RU' }), at = async (units, b = {}) => { w.share.set(RAW(1), units); const x = await q(), v = await w.buy(s, b); await w.call(s, 'POST /api/orders/:code/cancel', {}, { code: v.code }); assert.equal(v.member, x.member); assert.equal(v.rub.discount, x.discount); assert.equal(v.nano, x.nano, 'в расчёте и в заказе одна сумма'); return [v.member, v.rub.discount, v.rub.total]; };
  assert.deepEqual(await at(0n), [false, 0, 4500]);
  w.store.run("INSERT INTO cards (id, wallet, nick, base, gem, created_at, updated_at) VALUES (12345678, ?, '', 'blue', 'blue', 1, 1)", RAW(1));
  for (const units of [MLN - 1n, MLN, 2n * MLN, HALF - 1n]) { assert.deepEqual(await at(units), [false, 0, 4500], `${units}: скидки нет`); await assert.rejects(w.buy(s, { stitch: '@proba' }), code('field', 'stitch')); await assert.rejects(w.buy(s, { plastic: true }), code('field', 'plastic')); }
  for (const units of [HALF, HALF + 1n, 6n * MLN]) assert.deepEqual(await at(units, { stitch: '@proba', plastic: true }), [true, 225, 4275], `${units}: скидка есть`);
  w.ctx.settings.set({ card_tokens: 1_000_000_000 }); assert.deepEqual(await at(HALF), [true, 225, 4275]); w.ctx.settings.set({ card_tokens: 1 }); assert.deepEqual(await at(HALF - 1n), [false, 0, 4500]);
  let fresh; const real = w.ctx.account.share; w.ctx.account.share = (x, o = {}) => { fresh = o.fresh; return real(x, o); }; await at(HALF); assert.equal(fresh, true); w.ctx.account.share = real;
  const site = await w.call(s, 'GET /api/site'); assert.deepEqual([site.card_tokens, site.card_min, site.gold_min], [1, 0.5, 1]);
});
test('поля: каждый отказ называет поле, вышивка и карта только держателям', async () => {
  const w = world(), s = w.guest(), h = w.guest({ wallet: RAW(1) }); w.share.set(RAW(1), 2);
  for (const [f, v] of [['color', 'red'], ['qty', 0], ['qty', 11], ['qty', 1.5], ['qty', '1'], ['country', 'US'], ['country', undefined], ['name', 'Анна'], ['name', 'Анна <b>'], ['address', 'Москва'], ['address', null], ['phone', '12345'], ['phone', '+0123456789012'], ['stitch', 'ник'], ['stitch', '@durov'], ['plastic', true]]) await assert.rejects(w.buy(s, { [f]: v }), code('field', f), `${f}=${v}`);
  await assert.rejects(w.buy(s, { idem: 'x' }), code('idem')); await assert.rejects(w.buy(h, { plastic: true }), code('field', 'plastic'), 'карты ещё нет');
  w.store.run("INSERT INTO cards (id, wallet, nick, base, gem, created_at, updated_at) VALUES (12345678, ?, 'proba', 'blue', 'gold', 1, 1)", RAW(1));
  const v = await w.buy(h, { plastic: true, stitch: '@proba' }), o = w.row(v); assert.equal(o.plastic, '12345678 blue/gold proba'); assert.equal(o.stitch, '@proba'); assert.equal(o.phone, '+79000001001'); assert.equal(v.member, true); assert.equal(v.rub.discount, 225);
  w.ctx.settings.set({ sales: false }); await assert.rejects(w.buy(s), code('closed'));
});
test('телефон приводится к виду с кодом страны', () => {
  for (const [a, c, b] of [['8 900 000-10-01', 'RU', '+79000001001'], ['9000001001', 'RU', '+79000001001'], ['+7 (900) 000 10 01', 'BY', '+79000001001'], ['80291234567', 'BY', '+375291234567'], ['+37411123456', 'AM', '+37411123456'], ['9000001001', 'AM', null], ['телефон', 'RU', null], [null, 'RU', null]]) assert.equal(phoneOf(a, c), b, `${a} ${c}`);
});
test('покупатель видит всё для оплаты и ни одной личной строки, чужой не видит ничего', async () => {
  const w = world(), s = w.guest(), v = await w.buy(s), t = JSON.stringify(v);
  assert.match(v.code, /^[2-9A-HJ-NP-Z]{10}$/); for (const x of ['Анна', 'Москва', '9000001001']) assert.ok(!t.includes(x)); for (const k of ['name', 'address', 'phone']) assert.ok(!(k in v));
  assert.equal(v.link, `ton://transfer/${v.pay_to}?amount=${v.nano}&text=MT-${v.code}`); const c = Cell.fromBase64(v.msg.payload).beginParse(); assert.equal(c.loadUint(32), 0); assert.equal(c.loadStringTail(), `MT-${v.code}`); assert.equal(v.numbers, null);
  const x = w.guest(); await assert.rejects(w.see(x, v), code('none')); await assert.rejects(w.call(x, 'POST /api/orders/:code/cancel', {}, { code: v.code }), code('none')); assert.deepEqual((await w.call(x, 'GET /api/orders')).orders, []); assert.equal((await w.call(s, 'GET /api/orders')).orders.length, 1);
  const a = w.guest({ wallet: RAW(3) }), b = w.guest({ wallet: RAW(3) }), y = await w.buy(a); assert.equal((await w.see(b, y)).code, y.code);
});
test('idem: повтор и двойное нажатие дают один заказ, другое тело — отказ', async () => {
  const w = world(), s = w.guest(), idem = 'povtor-00001', [a, b] = await Promise.all([w.buy(s, { idem }), w.buy(s, { idem })]); assert.equal(a.code, b.code); assert.equal(w.left(), 554);
  w.rub = 0; assert.equal((await w.buy(s, { idem })).code, a.code, 'повтор не зависит от курса'); await assert.rejects(w.buy(s, { idem, qty: 2 }), code('idem')); await assert.rejects(w.buy(s, { idem, address: 'другой адрес, дом 5' }), code('idem'));
});
test('больше трёх неоплаченных заказов нельзя, отмена освобождает место', async () => {
  const w = world(), s = w.guest(), l = []; for (let i = 0; i < 3; i++) l.push(await w.buy(s, { qty: 10 })); await assert.rejects(w.buy(s), code('open')); assert.equal(w.left(), 525);
  const cancel = () => w.call(s, 'POST /api/orders/:code/cancel', {}, { code: l[0].code }); assert.equal((await cancel()).state, 'cancelled'); assert.equal((await cancel()).link, null); assert.equal(w.left(), 535);
  w.pay(l[1]); await assert.rejects(w.call(s, 'POST /api/orders/:code/cancel', {}, { code: l[1].code }), code('state')); await w.buy(s);
  for (let i = 0; i < 30; i++) await w.buy(w.guest(), {}, '9.9.9.9'); await assert.rejects(w.buy(w.guest(), {}, '9.9.9.9'), code('open')); assert.equal(w.left(), 524, 'с одного адреса забронировано не больше десяти');
});
test('оплата выдаёт номера один раз, та же транзакция ничего не меняет', async () => {
  const w = world(), s = w.guest({ tg: 77 }), v = await w.buy(s, { qty: 3 }), tx = hex(), reveal = () => w.call(s, 'POST /api/orders/:code/reveal', {}, { code: v.code });
  await assert.rejects(reveal(), code('state')); assert.deepEqual(w.nums(), []);
  assert.equal(w.pay(v, { tx }).how, 'ok'); const a = await w.see(s, v); assert.equal(a.state, 'paid'); assert.equal(a.numbers.length, 3); assert.equal(new Set(a.numbers).size, 3); assert.equal(a.link, null); assert.equal(a.msg, null); assert.equal(a.tx, tx);
  for (let i = 0; i < 5; i++) assert.equal(w.pay(v, { tx }).how, 'again'); assert.deepEqual((await w.see(s, v)).numbers, a.numbers); assert.equal(w.left(), 552); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM payments').n, 1);
  assert.equal(a.revealed, false); assert.equal((await reveal()).revealed, true); const at = w.row(v).revealed_at; w.pass(50); await reveal(); assert.equal(w.row(v).revealed_at, at);
  const all = w.said.map((x) => x.html).join('\n') + w.logs.join('\n'); assert.match(all, /Новый заказ/); for (const x of ['Анна', 'Москва', '9000001001']) assert.ok(!all.includes(x), `${x} ушло наружу`);
  assert.deepEqual(w.said.map((x) => x.id), ['admins', 77]); for (const n of a.numbers) assert.ok(!w.said[1].html.replace(v.code, '').includes(String(n)), 'номер покупателю раньше времени не говорим');
});
test('второй перевод за оплаченный заказ — extra, номера те же', async () => {
  const w = world(), v = await w.buy(w.guest()); w.pay(v); const n = w.nums(); assert.equal(w.pay(v).how, 'extra'); assert.deepEqual(w.nums(), n); assert.equal(w.row(v).paid_nano, v.nano); assert.match(w.said.at(-1).html, /деньги нужно вернуть/); assert.equal(w.said.at(-1).id, 'admins');
});
test('недоплата ждёт решения, доплата закрывает заказ; переплата принята и видна админу', async () => {
  const w = world(), s = w.guest(), v = await w.buy(s); assert.equal(w.pay(v, { nano: v.nano - 2e7 }).how, 'short'); assert.equal(w.row(v).state, 'review'); assert.deepEqual(w.nums(), []); const u = await w.see(s, v); assert.equal(u.numbers, null); assert.equal(u.why, 'short');
  const r = w.pay(v, { nano: 2e7 }); assert.equal(r.how, 'ok'); assert.equal(r.state, 'paid'); assert.equal(w.nums().length, 1); assert.equal(w.row(v).paid_nano, v.nano);
  const x = await w.buy(s); assert.equal(w.pay(x, { nano: x.nano + 5e9 }).how, 'ok'); assert.match(w.said.at(-1).html, /Переплата 5 GRAM/); assert.equal(w.nums().length, 2);
});
test('комментарий: чужой, без кода, с пробелами и другим регистром', async () => {
  const w = world(), v = await w.buy(w.guest()), u = await w.buy(w.guest());
  for (const memo of ['', 'привет', 'MT-', `MT-${'2'.repeat(10)}`, `MT-${v.code.slice(0, 9)}`, `MT-${v.code.slice(0, 5)}!${v.code.slice(5)}`, null, "'; DROP TABLE orders; --"]) assert.equal(w.pay(v, { memo }).how, 'unknown', String(memo)); assert.equal(w.row(v).state, 'wait');
  assert.equal(w.pay(v, { memo: `  mt – ${v.code.toLowerCase()} ` }).how, 'ok'); assert.equal(w.row(u).state, 'wait'); assert.equal(w.pay(u, { nano: 0 }).how, 'none');
});
test('срок: 120 секунд запаса, позже — если номера есть, снятый и отменённый заказ тоже оплатят', async () => {
  const w = world(), s = w.guest(), a = await w.buy(s), b = await w.buy(s), c = await w.buy(s); await w.call(s, 'POST /api/orders/:code/cancel', {}, { code: c.code });
  assert.equal(w.pay(a, { at: a.until + 120 }).how, 'ok'); w.pass(a.until - w.now() + 180); assert.equal(w.shop.expire(), 0); w.pass(1); assert.equal(w.shop.expire(), 1); assert.equal(w.row(b).state, 'expired'); assert.equal(w.left(), 554);
  assert.equal(w.pay(b, { at: b.until + 3600 }).how, 'late'); assert.equal(w.row(b).state, 'paid'); assert.equal(w.pay(c).how, 'late'); assert.equal(w.row(c).state, 'paid'); assert.equal(w.nums().length, 3);
});
function sold(w, n) { const id = w.store.run("INSERT INTO orders (code, kind, state, session, idem, nano, pay_to, until, created_at, updated_at) VALUES ('SOLD', 'cap', 'done', 'x', 'x', 1, 'x', 1, 1, 1)").lastInsertRowid; w.store.tx(() => { for (let i = 1; i <= n; i++) w.store.run('INSERT INTO numbers (n, order_id, at) VALUES (?, ?, 1)', i, id); }); }
test('последний номер: одновременные заказы и два платежа, лишней кепки не бывает', async () => {
  const w = world(); sold(w, 554);
  const r = await Promise.allSettled(Array.from({ length: 20 }, () => w.buy(w.guest()))), ok = r.filter((x) => x.status === 'fulfilled'); assert.equal(ok.length, 1); r.filter((x) => x.status === 'rejected').forEach((x) => assert.equal(x.reason.code, 'left')); assert.equal(w.left(), 0);
  const a = ok[0].value; w.pass(1100); w.shop.expire(); const b = await w.buy(w.guest()); assert.equal(w.left(), 0);
  assert.deepEqual([w.pay(a), w.pay(b)].map((x) => x.state), ['review', 'paid']); assert.deepEqual(w.nums().length, 555); assert.ok(w.nums().includes(555)); assert.match(w.said.at(-2) ? w.said.map((x) => x.html).join() : '', /свободных номеров сейчас нет/);
  assert.equal(w.pay(a).how, 'extra'); await assert.rejects(w.buy(w.guest()), code('left')); assert.throws(() => w.store.run('INSERT INTO numbers (n, order_id, at) VALUES (555, 1, 1)'));
  const p = world(); sold(p, 554); const x = await p.buy(p.guest()); p.pass(1100); p.shop.expire(); const y = await p.buy(p.guest()); p.pass(1100); p.shop.expire(); assert.deepEqual([p.pay(x), p.pay(y)].map((z) => z.state), ['paid', 'review'], 'оба сняты: номер у того, кто заплатил первым');
});
test('весь тираж: 555 заказов подряд, ни одного повтора', async () => {
  const w = world(), order = []; for (let i = 0; i < 555; i++) { const s = w.guest(), v = await w.buy(s); w.pay(v); const n = (await w.see(s, v)).numbers; assert.equal(n.length, 1); order.push(n[0]); }
  assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: 555 }, (_, i) => i + 1)); assert.equal(w.left(), 0); assert.ok(order.some((n, i) => n !== i + 1)); await assert.rejects(w.buy(w.guest()), code('left'));
});
test('сбой посреди оплаты откатывает всё, повтор проходит', async () => {
  const w = world(), v = await w.buy(w.guest(), { qty: 5 }), tx = hex(), real = w.ctx.crypto.randomInt; let n = 0;
  w.ctx.crypto.randomInt = (...a) => { if (++n === 4) throw new Error('свет погас'); return real(...a); }; try { assert.throws(() => w.pay(v, { tx }), /свет погас/); } finally { w.ctx.crypto.randomInt = real; }
  assert.deepEqual(w.nums(), []); assert.equal(w.row(v).state, 'wait'); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM payments').n, 0); assert.equal(w.pay(v, { tx }).how, 'ok'); assert.equal(w.nums().length, 5);
});
test('фон карты: цена из настроек, открытый счёт один, второй раз не продаётся', async () => {
  const w = world({ designs: { pearl: 12.5, violet: null, black: null } }), s = w.guest({ wallet: RAW(1) }), q = { s, ip: '1.1.1.1' }, card = 12345678;
  w.store.run("INSERT INTO cards (id, wallet, base, gem, created_at, updated_at) VALUES (?, ?, 'blue', 'blue', 1, 1)", card, RAW(1));
  assert.throws(() => w.shop.design(q, { design: 'violet', card, idem: 'fon-00000001' }), code('closed')); assert.throws(() => w.shop.design(q, { design: 'constructor', card, idem: 'fon-00000001' }), code('closed'));
  const v = w.shop.design(q, { design: 'pearl', card, idem: 'fon-00000001' }); assert.equal(v.kind, 'design'); assert.equal(v.nano, 12.5e9); assert.equal(w.left(), 555); assert.equal(w.shop.design(q, { design: 'pearl', card, idem: 'fon-00000002' }).code, v.code); assert.equal(w.shop.design({ s: w.guest({ wallet: RAW(1) }), ip: '1.1.1.2' }, { design: 'pearl', card, idem: 'fon-00000009' }).code, v.code, 'с другого устройства — тот же счёт');
  assert.equal(w.pay(v).state, 'paid'); assert.equal(w.store.one('SELECT design FROM owned WHERE card = ?', card).design, 'pearl'); assert.deepEqual(w.nums(), []); assert.throws(() => w.shop.design(q, { design: 'pearl', card, idem: 'fon-00000003' }), code('have'));
});
test('смена кошелька получателя не трогает открытые счета', async () => {
  const w = world(), s = w.guest(), a = await w.buy(s); w.ctx.settings.set({ pay_to: RAW(9) }); const b = await w.buy(s); assert.equal((await w.see(s, a)).pay_to, a.pay_to); assert.notEqual(b.pay_to, a.pay_to); assert.equal(w.pay(a).how, 'ok');
});

test('старый счёт по старой цене: сам оживает только час, потом решает админ', async () => {
  const w = world(), s = w.guest(), a = await w.buy(s), b = await w.buy(s), c = await w.buy(s); await w.call(s, 'POST /api/orders/:code/cancel', {}, { code: a.code }); w.pay(b, { nano: 1e9 }); w.pass(60 * 86400); w.shop.expire(); assert.equal(w.left(), 555);
  const r = w.pay(a); assert.equal(r.state, 'review'); assert.equal((await w.see(s, a)).why, 'late'); assert.match(w.said.filter((x) => x.id === 'admins').at(-1).html, /позже срока больше чем на час/); assert.equal(w.pay(b, { nano: b.nano - 1e9 }).state, 'review', 'доплата через два месяца'); assert.equal((await w.see(s, b)).why, 'late'); assert.equal(w.pay(c, { at: c.until + 3601 }).state, 'review'); assert.deepEqual(w.nums(), []);
  w.store.tx(() => w.shop.accept(w.row(a))); assert.equal(w.row(a).state, 'paid'); assert.equal(w.nums().length, 1, 'админ может принять');
});
test('перевод на прежний кошелёк или неизвестно куда заказ не оплачивает', async () => {
  const w = world(), old = await w.buy(w.guest()); w.ctx.settings.set({ pay_to: RAW(9) }); const v = await w.buy(w.guest(), { qty: 10 }); assert.equal(w.pay(v, { to: old.pay_to }).how, 'unknown'); assert.equal(w.pay(v, { to: undefined }).how, 'unknown'); assert.equal(w.row(v).state, 'wait'); assert.deepEqual(w.nums(), []); assert.match(w.said.at(-1).html, new RegExp(`${v.code}.*другой кошелёк`)); assert.equal(w.pay(v).how, 'ok');
});
test('сеть не прочитана — заказ не снимаем и номер не отдаём; молчит больше 10 минут — новых не берём', async () => {
  const w = world(); sold(w, 554); const v = await w.buy(w.guest()); w.seen = v.until + 100; w.pass(3 * 3600); assert.equal(w.shop.expire(), 0); await assert.rejects(w.buy(w.guest()), (e) => e.code === 'left' && /оформляют другие/.test(e.ru)); w.blind = true; await assert.rejects(w.buy(w.guest()), code('net')); w.blind = false;
  assert.equal(w.pay(v, { at: v.at + 60 }).how, 'ok'); assert.equal(w.row(v).state, 'paid'); const x = world(), y = await x.buy(x.guest()); x.seen = 0; x.pass(1200); assert.equal(x.shop.expire(), 0, 'после запуска ещё не читали'); x.seen = y.until + 180; assert.equal(x.shop.expire(), 1); assert.equal(x.left(), 555);
});
test('бронь: чужие адреса держат не больше трети тиража, дом IPv6 — один адрес, остальные покупают', async () => {
  const w = world(); for (let i = 0; i < 20; i++) await w.buy(w.guest(), { qty: 10 }, `2001:db8:1:1::${(i + 1).toString(16)}`); assert.equal(w.left(), 545); for (let i = 0; i < 60; i++) await w.buy(w.guest(), { qty: 10 }, `9.9.${i}.1`); assert.ok(w.left() >= 555 * 0.7 - 1, `осталось ${w.left()}`); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM orders WHERE ip IS NULL').n, 0); assert.ok(!JSON.stringify(w.store.all('SELECT ip FROM orders')).includes('9.9.'), 'адрес в базе не открытый');
  const s = w.guest(), v = await w.buy(s, { qty: 10 }, '7.7.7.7'); assert.equal(v.hold, false, 'сверх меры — без брони'); assert.equal(w.pay(v).how, 'ok'); assert.equal((await w.see(s, v)).numbers.length, 10);
  const z = world(), held = []; for (let i = 0; i < 5; i++) { const o = await z.buy(z.guest(), { qty: 10 }, '5.5.5.5'); held.push(o.hold); z.pass(1100); z.shop.expire(); } assert.deepEqual(held, [true, true, true, false, false]); z.pass(86400); assert.equal((await z.buy(z.guest(), { qty: 10 }, '5.5.5.5')).hold, true);
});
test('заказ без брони, на который кепок не осталось, снимается сразу', async () => {
  const w = world(); sold(w, 540); const a = await w.buy(w.guest(), { qty: 4 }, '1.1.1.1'), b = await w.buy(w.guest(), { qty: 5 }, '1.1.1.1'); assert.deepEqual([a.hold, b.hold], [true, false]); w.pay(a); w.shop.expire(); assert.equal(w.row(b).state, 'wait'); const c = await w.buy(w.guest(), { qty: 7 }); w.pay(c); w.shop.expire(); assert.equal(w.row(b).state, 'expired'); assert.equal(w.pay(b).state, 'review');
});
test('недоплата: бронь держится до срока, копейка прощается, адрес возврата чужой пылинкой не подменить', async () => {
  const w = world(); sold(w, 554); const s = w.guest(), v = await w.buy(s); w.pay(v, { nano: v.nano - 1e9 }); assert.equal(w.left(), 0); await assert.rejects(w.buy(w.guest()), code('left')); w.pay(v, { nano: 1, sender: RAW(66) }); assert.equal(w.row(v).payer, RAW(5)); assert.equal(w.pay(v, { nano: 1e9 - 1 }).state, 'paid');
  const x = world(); sold(x, 554); const a = await x.buy(x.guest()); x.pay(a, { nano: a.nano - 1e9 }); x.pass(1100); x.shop.expire(); assert.equal(x.left(), 1, 'срок вышел — бронь снята'); const y = world(), b = await y.buy(y.guest()); assert.equal(y.pay(b, { nano: b.nano - 1e7 }).state, 'paid'); const c = await y.buy(y.guest()); assert.equal(y.pay(c, { nano: c.nano - 1e7 - 1 }).state, 'review');
  const z = world(); sold(z, 554); const d = await z.buy(z.guest()); z.pass(1100); z.shop.expire(); const e = await z.buy(z.guest()); z.pay(d, { nano: 2e8 }); assert.equal(z.pay(e).state, 'paid');
});
test('код в комментарии узнаётся, как бы его ни написали', async () => {
  const w = world(), forms = [(m) => m.slice(3), (m) => m + m, (m) => m.replace('MT', 'МТ'), (m) => `${m.slice(0, 8)} ${m.slice(8)}`, (m) => `${m.slice(0, 8)}\u200b${m.slice(8)}`, (m) => m.replace('-', '--'), (m) => `${m}thx`, (m) => `X${m}9`, (m) => `оплата заказа ${m.toLowerCase()}, спасибо`, (m) => m.replace(/[ABCEHKMPTXY]/g, (c) => 'АВСЕНКМРТХУ'['ABCEHKMPTXY'.indexOf(c)])];
  for (const [i, f] of forms.entries()) { const v = await w.buy(w.guest()); assert.equal(w.pay(v, { memo: f(v.memo) }).how, 'ok', `вид ${i}: ${f(v.memo)}`); }
  const s = w.guest(), a = await w.buy(s), b = await w.buy(s); w.pay(a, { memo: `${a.memo} ${b.memo}`, nano: a.nano + b.nano }); assert.equal(w.row(a).state, 'paid'); assert.match(w.said.filter((x) => x.id === 'admins').at(-1).html, new RegExp(`В том же переводе код заказа №${b.code}`)); assert.equal(w.pay(b, { memo: `${a.memo} ${b.memo}` }).code, b.code);
});
test('неузнанный перевод: админам сразу, поток — одной строкой, мелочь молча', async () => {
  const w = world(), v = await w.buy(w.guest()), n = () => w.said.length; w.pay(v, { memo: 'за кепку' }); assert.match(w.said[0].html, new RegExp(`не узнан[^]*ждёт заказ №${v.code}`)); assert.ok(!w.said[0].html.includes('за кепку'), 'чужой текст в Telegram не несём'); for (let i = 0; i < 30; i++) w.pay(v, { memo: '', nano: 2e9 }); w.pay(v, { memo: '', nano: 9e7 }); assert.equal(n(), 1); w.shop.gather(); assert.equal(n(), 1); w.pass(600); w.shop.gather(); assert.equal(n(), 2); assert.match(w.said[1].html, /переводы: 30[^]*60 GRAM/); w.pass(600); w.shop.gather(); w.pass(600); w.shop.gather(); assert.equal(n(), 2);
});
test('пыль с кодом оплаченного заказа админов не будит, настоящая двойная оплата видна', async () => {
  const w = world(), v = await w.buy(w.guest()); w.pay(v); const n = w.said.length; for (let i = 0; i < 40; i++) assert.equal(w.pay(v, { nano: 1 }).how, 'extra'); assert.equal(w.said.length, n); for (let i = 0; i < 5; i++) w.pay(v); assert.equal(w.said.length, n + 1); assert.match(w.said.at(-1).html, /деньги нужно вернуть/); w.pass(600); w.shop.gather(); assert.match(w.said.at(-1).html, /ещё переводы: 4/); assert.equal(w.nums().length, 1);
});
test('физическая карта одна на номер карты', async () => {
  const w = world(), h = w.guest({ wallet: RAW(1) }); w.share.set(RAW(1), 2); w.store.run("INSERT INTO cards (id, wallet, base, gem, created_at, updated_at) VALUES (12345678, ?, 'blue', 'blue', 1, 1)", RAW(1)); const a = await w.buy(h, { plastic: true }); await assert.rejects(w.buy(h, { plastic: true }), code('field', 'plastic')); await w.buy(h);
  w.pass(1100); w.shop.expire(); const b = await w.buy(h, { plastic: true }); assert.equal(w.pay(b).state, 'paid'); assert.equal(w.pay(a).state, 'paid', 'снятый заказ ожил'); assert.deepEqual([w.row(a).plastic, w.row(b).plastic], [null, '12345678 blue/blue']); w.pass(90 * 86400); await assert.rejects(w.buy(h, { plastic: true }), code('field', 'plastic'));
});
test('свой заказ находится и по кошельку, которым заплатили', async () => {
  const w = world(), v = await w.buy(w.guest()); w.pay(v, { sender: RAW(8) }); const s = w.guest({ wallet: RAW(8) }); assert.equal((await w.see(s, v)).state, 'paid'); assert.deepEqual((await w.call(s, 'GET /api/orders')).orders.map((x) => x.code), [v.code]); await assert.rejects(w.see(w.guest({ wallet: RAW(7) }), v), code('none')); assert.deepEqual((await w.call(w.guest(), 'GET /api/orders')).orders, []);
});
test('последние кепки бесплатной бронью не закрыть: один неоплаченный заказ их не держит', async () => {
  const w = world(); sold(w, 545); const a = await w.buy(w.guest(), { qty: 10 }); assert.equal(a.hold, false); assert.equal(w.left(), 10); const s = w.guest(), b = await w.buy(s); assert.equal(b.hold, true); assert.equal(w.pay(b).state, 'paid'); assert.equal((await w.see(s, b)).numbers.length, 1);
  const c = await w.buy(w.guest(), { qty: 2 }); assert.equal(c.hold, true); assert.equal((await w.buy(w.guest(), { qty: 2 })).hold, false, 'вместе не больше трёх');
});
test('пылинка с кодом заказа до оплаты не делает чужого хозяином заказа', async () => {
  const w = world(), s = w.guest(), v = await w.buy(s), thief = w.guest({ wallet: RAW(66) }), payer = w.guest({ wallet: RAW(5) }); w.pay(v, { nano: 1, sender: RAW(66) }); assert.equal(w.pay(v).state, 'paid'); assert.equal(w.row(v).payer, RAW(5));
  await assert.rejects(w.see(thief, v), code('none')); assert.equal((await w.see(payer, v)).numbers.length, 1); assert.equal((await w.see(s, v)).state, 'paid');
});
test('физическую карту печатают такой, какой её видно на сайте: золото без доли — синее', async () => {
  const w = world(), s = w.guest({ wallet: RAW(1) }); w.store.run("INSERT INTO cards (id, wallet, base, gem, created_at, updated_at) VALUES (12345678, ?, 'gold', 'gold', 1, 1)", RAW(1));
  w.share.set(RAW(1), 0.5); const a = await w.buy(s, { plastic: true }); assert.equal(w.row(a).plastic, '12345678 blue/blue'); w.pass(1100); w.shop.expire(); w.share.set(RAW(1), 1); assert.equal(w.row(await w.buy(s, { plastic: true })).plastic, '12345678 gold/gold');
});
