'use strict';
const test = require('node:test'), assert = require('node:assert'), { up, till, proof, init } = require('./who');

test('без ключа бота сайт работает, вход честно говорит, что бота нет', async () => {
  const w = await up({ bot: false }), g = w.guest();
  try {
    assert.deepEqual(await g.get('/api/me'), { code: 200, wallet: null, tg: null, admin: false, card: null, bot: '', tg_open: false, main: '' }); assert.equal(g.cookie(), '', 'просто посмотреть — без записи в базу');
    for (const [p, b] of [['/api/tg/begin'], ['/api/tg/webapp', { init: 'x' }]]) { const r = await g.post(p, b); assert.equal(r.code, 503); assert.equal(r.error, 'bot'); assert.match(r.ru, /не подключён/); }
    assert.equal((await g.get('/api/tg/poll?code=x')).state, 'late'); assert.equal((await g.get('/api/holding')).code, 401);
    w.share.set(await w.connect(g, 1, 0.7), 0.7); assert.equal((await g.get('/api/me')).wallet.enough, true, 'кошелёк подключается и без бота');
    assert.equal(await w.app.ctx.bot.tell(5, 'x'), false); assert.deepEqual(await w.app.ctx.bot.tellAdmins('x'), [false]);
  } finally { await w.stop(); }
});

test('кошелёк: доля, чего не хватает, выход; медленная сеть не держит страницу', async () => {
  const w = await up({ bot: false, over: { meWait: 60 } }), g = w.guest();
  try {
    const raw = await w.connect(g, 1, 0.05), me = await g.get('/api/me');
    assert.match(me.wallet.address, /^UQ/); assert.deepEqual({ ...me.wallet, address: 0 }, { address: 0, units: '500000', percent: 0.05, enough: false, need_card: 500_000, perks: false, need_perks: 4_500_000, gold: false, need_gold: 9_500_000 });
    const h = await g.get('/api/holding?fresh=1'); assert.deepEqual({ ...h, code: 0 }, { code: 0, units: 500_000, percent: 0.05, enough: false, need_card: 500_000, perks: false, need_perks: 4_500_000, gold: false, need_gold: 9_500_000, usd: null }); assert.deepEqual(w.asked.at(-1), [raw, true]);
    w.share.set(raw, 'молчит'); const t = Date.now(), slow = await g.get('/api/me'); assert.ok(Date.now() - t < 1000); assert.deepEqual({ ...slow.wallet, address: 0 }, { address: 0, units: null, percent: null, enough: null, need_card: null, perks: null, need_perks: null, gold: null, need_gold: null });
    w.share.set(raw, 'сбой'); assert.equal((await g.get('/api/holding')).error, 'net'); assert.equal((await g.get('/api/me')).wallet.units, null);
    assert.equal((await g.post('/api/wallet/leave')).wallet, null); assert.equal((await g.get('/api/me')).wallet, null);
  } finally { await w.stop(); }
});

test('пороги: карта и скидки считаются отдельно, граница точная', async () => {
  const w = await up({ bot: false }), g = w.guest(), M = 1_000_000n;
  try {
    const raw = await w.connect(g, 1, 0), at = async (units) => { w.share.set(raw, units); const h = await g.get('/api/holding'), m = (await g.get('/api/me')).wallet; for (const k of ['enough', 'need_card', 'perks', 'need_perks', 'gold', 'need_gold']) assert.equal(m[k], h[k], k); return [h.enough, h.need_card, h.perks, h.need_perks]; };
    assert.deepEqual(await at(0n), [false, 1_000_000, false, 5_000_000]);
    assert.deepEqual(await at(999_999n * M), [false, 1, false, 4_000_001], 'на монету меньше'); assert.deepEqual(await at(1_000_000n * M - 1n), [false, 1, false, 4_000_001], 'на мельчайшую долю меньше'); assert.deepEqual(await at(1_000_000n * M), [true, 0, false, 4_000_000], 'ровно миллион: карта есть, скидки нет');
    assert.deepEqual(await at(5_000_000n * M - 1n), [true, 0, false, 1], '0,5 % без мельчайшей доли'); assert.deepEqual(await at(5_000_000n * M), [true, 0, true, 0], 'ровно 0,5 %');
    w.app.ctx.settings.set({ card_tokens: 7_000_000 }); assert.deepEqual(await at(5_000_000n * M), [false, 2_000_000, true, 0], 'скидка есть, на карту не хватает'); w.app.ctx.settings.set({ card_tokens: 1, card_min: 1 }); assert.deepEqual(await at(5_000_000n * M), [true, 0, false, 5_000_000]);
    for (const v of [0, -1, 1.5, 1e9 + 1, '1000000', null]) assert.deepEqual(w.app.ctx.settings.set({ card_tokens: v }), { bad: 'card_tokens' }, String(v)); assert.equal(w.app.ctx.settings.get().card_tokens, 1);
  } finally { await w.stop(); }
});

test('кошелёк: поддельная, чужая, старая и повторная подпись не проходят', async () => {
  const w = await up({ bot: false }), g = w.guest(), evil = w.guest();
  try {
    const call = async (x = g) => (await x.post('/api/wallet/nonce')).payload, ts = w.clock.t, no = async (b, why, x = g) => { const r = await x.post('/api/wallet/proof', b); assert.equal(r.code, 403, why); assert.equal(r.error, 'proof'); };
    await no(proof({ payload: await call(), ts, key: 9 }).body, 'подписал чужой ключ'); await no(proof({ payload: await call(), ts, domain: 'evil.example' }).body, 'подпись для другого сайта');
    await no(proof({ payload: await call(), ts: ts - 3600 }).body, 'старая подпись'); await no(proof({ payload: 'придуман', ts }).body, 'не наш вызов'); await no({}, 'пусто'); await no({ proof: { payload: { a: 1 } }, network: '-239', address: '0:00' }, 'мусор');
    const two = proof({ seed: 2, ts, payload: 'x' }); await no({ ...proof({ payload: await call(), ts }).body, address: two.raw }, 'адрес жертвы'); await no(proof({ payload: await call(), ts, network: '-3' }).body, 'тестовая сеть');
    const good = proof({ payload: await call(), ts }).body; await call(evil); await no(good, 'подпись унесли в другую сессию', evil);
    assert.equal((await g.post('/api/wallet/proof', good)).code, 200); await no(good, 'повтор');
    const old = await call(); w.clock.t += 901; await no(proof({ payload: old, ts: w.clock.t }).body, 'вызов протух');
    assert.equal((await evil.get('/api/me')).wallet, null); assert.equal((await g.post('/api/wallet/nonce', {}, { 'x-mt': '0' })).error, 'origin'); assert.equal((await g.post('/api/wallet/leave', {}, { origin: 'https://evil.example' })).error, 'origin');
  } finally { await w.stop(); }
});

test('Mini App: свой initData узнаёт человека, поддельный и старый нет, админку он не открывает', async () => {
  const w = await up(), g = w.guest(), t = w.clock.t, u = { id: 1, first_name: 'Тим\u202e<b>', username: 'boss' };
  try {
    for (const [x, why] of [[init(u, t, '2:чужой'), 'ключ чужого бота'], [init({ id: 2, first_name: 'x' }, t).replace('%3A2%2C', '%3A1%2C'), 'подменили id'], [init(u, t - 90000), 'старый'], ['', 'пусто'], [undefined, 'нет'], ['hash=00', 'мусор']]) { const r = await g.post('/api/tg/webapp', { init: x }); assert.equal(r.code, 403, why); assert.equal(r.error, 'init'); }
    const r = await g.post('/api/tg/webapp', { init: init(u, t) }); assert.deepEqual(r.tg, { id: 1, name: 'Тим<b>', user: 'boss' }); assert.equal(r.admin, false); assert.equal(r.bot, 'mtonga_test_bot');
    assert.equal(w.app.ctx.isAdmin(w.store.one('SELECT * FROM sessions WHERE tg_id = 1')), false);
    assert.equal((await w.login(g, 1)).state, 'ok'); assert.equal((await g.get('/api/me')).admin, true); w.clock.t += 60;
    assert.equal((await g.post('/api/tg/webapp', { init: init(u, w.clock.t) })).admin, true, 'вход через бота Mini App не портит'); assert.equal(w.store.one('SELECT tg_at FROM sessions WHERE tg_id = 1').tg_at, t, 'и не продлевает');
  } finally { await w.stop(); }
});

test('вход в админку: список, 14 дней, снятый админ, выход', async () => {
  const w = await up({ admins: [1, 2] }), a = w.guest(), b = w.guest(), c = w.guest();
  try {
    assert.equal((await w.login(a, 1)).state, 'ok'); assert.equal((await w.login(b, 2)).state, 'ok'); assert.equal((await w.login(c, 3)).state, 'ok');
    assert.equal((await a.get('/api/me')).admin, true); const me = await c.get('/api/me'); assert.equal(me.admin, false, 'не из списка'); assert.equal(me.tg.id, 3);
    assert.deepEqual(w.store.all("SELECT tg_id FROM audit WHERE what = 'login' ORDER BY id").map((x) => x.tg_id), [1, 2]);
    w.app.ctx.settings.set({ admins: [1] }); assert.equal((await b.get('/api/me')).admin, false, 'сняли — сразу не админ');
    w.clock.t += 14 * 86400 - 1; assert.equal((await a.get('/api/me')).admin, true); w.clock.t += 1; assert.equal((await a.get('/api/me')).admin, false, '14 дней прошло');
    await w.login(a, 1); assert.equal((await a.get('/api/me')).admin, true); assert.equal((await a.post('/api/tg/leave')).admin, false); assert.equal((await a.get('/api/me')).tg, null);
  } finally { await w.stop(); }
});

test('Mini App другого человека: занятый браузер ему не достаётся, начинается чистая сессия', async () => {
  const w = await up(), g = w.guest(), t = w.clock.t, enter = (id) => g.post('/api/tg/webapp', { init: init({ id, first_name: `ч${id}` }, t) });
  try {
    const raw = await w.connect(g, 1, 1), me = await enter(777); assert.equal(me.tg.id, 777); assert.equal(me.wallet, null, 'кошелёк остался в прежней сессии');
    assert.equal(w.store.one('SELECT COUNT(*) AS n FROM sessions WHERE wallet = ? AND tg_id IS NOT NULL', raw).n, 0); assert.equal((await g.get('/api/me')).tg.id, 777);
    assert.equal((await enter(777)).tg.id, 777); await w.connect(g, 2, 1); assert.ok((await enter(777)).wallet, 'тот же человек свой кошелёк не теряет'); assert.equal((await enter(55)).wallet, null);
    const boss = w.guest(); assert.equal((await w.login(boss, 1)).state, 'ok'); await boss.post('/api/tg/webapp', { init: init({ id: 777, first_name: 'x' }, t) }); assert.equal((await boss.get('/api/me')).admin, false); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM sessions WHERE tg_id = 1 AND tg_app = 0').n, 1, 'сессия админа цела, её не подменили');
  } finally { await w.stop(); }
});
