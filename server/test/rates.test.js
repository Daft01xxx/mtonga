'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const Store = require('../store.js'), Rates = require('../rates.js'), Live = require('../live.js'), { Oops } = require('../server.js');
const T0 = 1_800_000_000, iso = (t) => new Date(t * 1000).toISOString();
function world({ store = Store.open(':memory:') } = {}) {
  const w = { t: T0, usd: 80, gram: 0.75, club: 60, tonapi: 60.4, cbrAt: T0 - 7200, down: new Set(), asked: [], logs: [], trades: [], candles: [], store };
  const pages = {
    trades: () => ({ data: w.trades.map((attributes) => ({ attributes })) }), candles: () => ({ data: { attributes: { ohlcv_list: w.candles } } }),
    gecko: () => ({ data: { attributes: { base_token_price_usd: '0.0000075', base_token_price_native_currency: '0.00001', quote_token_price_usd: String(w.gram), price_change_percentage: { h24: '77.6' }, volume_usd: { h24: '6206.2' }, market_cap_usd: null, fdv_usd: '7090.3', reserve_in_usd: '3182.4' } } }),
    dex: () => ({ pair: { priceNative: '0.00001', priceUsd: String(w.gram * 1e-5), priceChange: { h24: 70 }, volume: { h24: 6000 }, liquidity: { usd: 3000 }, fdv: 7000, marketCap: 7000 } }),
    cbr: () => ({ Date: iso(w.cbrAt), Valute: { USD: { Nominal: 1, Value: w.usd } } }), club: () => ({ rub: w.club, updated_at: w.clubAt || w.t - 100 }), tonapi: () => ({ rates: { TON: { prices: { RUB: w.tonapi } } } }), okx: () => ({ code: '0', data: [{ last: String(w.okx ?? w.gram), ts: String((w.okxAt || w.t - 2) * 1000) }] }),
  };
  const name = (u) => (u.includes('/trades') ? 'trades' : u.includes('/ohlcv/') ? 'candles' : u.includes('geckoterminal') ? 'gecko' : u.includes('dexscreener') ? 'dex' : u.includes('cbr') ? 'cbr' : u.includes('tonclub') ? 'club' : u.includes('okx') ? 'okx' : 'tonapi');
  const fetch = async (u) => { const k = name(u); w.asked.push(k); if (w.down.has(k)) return { ok: false, status: 429 }; return { ok: true, status: 200, json: async () => pages[k]() }; };
  const ctx = w.ctx = { store, now: () => w.t, log: (t) => w.logs.push(t), Oops, over: { fetch }, settings: { get: () => ({ event: w.event || null, buy_min: 100 }) } };
  w.boot = () => { w.rates = ctx.rates = Rates.create(ctx); w.live = Live.create(ctx); }; w.boot(); w.count = (k) => w.asked.filter((x) => x === k).length;
  w.later = async (s) => { w.t += s; await w.rates.rub(); await new Promise((r) => setTimeout(r, 5)); return w.rates.rub(); }; w.glow = async () => (await w.live.routes['GET /api/card-live']({})).glow; return w;
}

test('курс: среднее двух источников, время — по старшему', async () => { const w = world(); assert.deepEqual(await w.rates.rub(), { rub: 60, at: T0 - 100 }); w.club = 62; assert.deepEqual(await w.later(901), { rub: 61, at: T0 + 801 }); assert.deepEqual(await w.rates.routes['GET /api/gram-rate'](), { rub: 61, updated_at: T0 + 801 }); });
test('разошлись больше чем на 7 % — курса нет, меньше — есть', async () => {
  const w = world(); w.club = 64.3; assert.equal(await w.rates.rub(), null); await assert.rejects(w.rates.routes['GET /api/gram-rate'](), (e) => e instanceof Oops && e.status === 503 && e.code === 'rate'); w.club = 64.1; w.boot(); assert.equal((await w.rates.rub()).rub, 62.05);
});
test('один источник молчит — запасной; молчат оба запасных — курс живёт 15 минут и пропадает', async () => {
  const w = world(); w.down.add('gecko').add('club'); assert.equal((await w.rates.rub()).rub, 60.2); w.down.add('dex').add('okx'); assert.ok(await w.later(890)); assert.equal(await w.later(20), null); const n = w.asked.length; await w.rates.rub(); assert.equal(w.asked.length, n, 'не чаще раза в 10 с'); w.down.clear(); assert.equal((await w.later(50)).rub, 60);
});
test('готовый курс со старым временем не годится, берём TonAPI напрямую', async () => { const w = world(); w.clubAt = T0 - 1000; assert.equal((await w.rates.rub()).rub, 60.2); assert.equal(w.count('tonapi'), 1); });
test('TonAPI и старый сайт молчат — цена биржи OKX; старая или чужая цена биржи не годится', async () => {
  const w = world(); await w.rates.rub(); w.down.add('club').add('tonapi'); w.boot(); assert.equal((await w.rates.rub()).rub, 60); assert.equal(w.count('okx'), 1); w.boot(); w.okx = 0.9; assert.equal(await w.rates.rub(), null, 'расходится с пулом'); w.boot(); w.okx = 0.75; w.okxAt = T0 - 1000; assert.equal(await w.rates.rub(), null, 'старая'); w.boot(); w.okxAt = 0; w.okx = 'мусор'; assert.equal(await w.rates.rub(), null);
});
test('доллар ЦБ: раз в час, переживает перезапуск и каникулы, но не больше двух недель', async () => {
  const w = world(); await w.rates.rub(); await w.later(600); assert.equal(w.count('cbr'), 1); w.down.add('cbr'); w.boot(); assert.ok(await w.later(4000)); w.boot(); w.t += 12 * 86400; assert.ok(await w.rates.rub()); w.boot(); w.t += 3 * 86400; assert.equal(await w.rates.rub(), null);
  const o = world(); o.cbrAt = T0 - 15 * 86400; assert.equal(await o.rates.rub(), null);
});
test('мусор в ответах — не курс', async () => { for (const [k, v] of [['gram', 0], ['gram', 'NaN'], ['usd', -5]]) { const w = world(); w[k] = v; assert.equal(await w.rates.rub(), null, `${k}=${v}`); } const w = world(); w.club = 0; assert.equal((await w.rates.rub()).rub, 60.2, 'пустой готовый курс — берём TonAPI'); });
test('цена: память 45 с, одновременные вопросы — один запрос, запасной источник, прошлое с пометкой old', async () => {
  const w = world(), g = w.rates.routes['GET /api/market'], [m, m2] = await Promise.all([g(), g()]); assert.equal(m, m2); assert.deepEqual({ ...m, updated_at: 0 }, { price_usd: 0.0000075, price_gram: 0.00001, native_usd: 0.75, change_24h: 77.6, volume_24h_usd: 6206.2, market_cap_usd: 7090.3, liquidity_usd: 3182.4, updated_at: 0 }); assert.equal(w.count('gecko'), 1);
  w.t += 44; await g(); assert.equal(w.count('gecko'), 1); w.t += 1; w.down.add('gecko'); assert.equal((await g()).liquidity_usd, 3000); w.down.add('dex'); w.t += 50; assert.equal((await g()).old, true); w.down.clear(); w.t += 50; assert.equal((await g()).old, undefined);
  const z = world(); z.down.add('gecko').add('dex'); await assert.rejects(z.rates.routes['GET /api/market'](), (e) => e.status === 503);
});

test('живые карты: событие важнее максимума, максимум важнее покупки', async () => {
  const w = world(), H = Math.floor(T0 / 3600) * 3600, c = (h, p) => [H - h * 3600, p, p * 9, p, p, 1], buy = (ago, gram, o) => ({ kind: 'buy', from_token_amount: String(gram), block_timestamp: iso(T0 - ago), ...o });
  w.candles = [c(0, 99), c(3, 5), c(30, 7), c(40, 6)]; assert.equal(await w.glow(), null, 'открытый час и уколы не считаются, максимум был давно');
  w.trades = [buy(100, 99.9), buy(100, 500, { kind: 'sell' }), buy(100, 500, { is_anomalous: true }), buy(3700, 500)]; w.t += 180; await w.glow(); await new Promise((r) => setTimeout(r, 5)); assert.equal(await w.glow(), null);
  w.trades = [buy(-100, 150)]; w.t += 180; await w.glow(); await new Promise((r) => setTimeout(r, 5)); assert.deepEqual(await w.glow(), { why: 'buy', until: T0 + 100 + 3600 });
  w.candles = [c(2, 7.1), c(30, 7), c(1, 7.1)]; w.t += 180; await w.glow(); await new Promise((r) => setTimeout(r, 5)); assert.deepEqual(await w.glow(), { why: 'high', until: H - 3600 + 86400 });
  w.event = { name: 'День MTONGA', until: w.t + 10 }; assert.deepEqual(await w.glow(), { why: 'event', name: 'День MTONGA', until: w.t + 10 }); w.t += 11; assert.equal((await w.glow()).why, 'high');
  const n = w.count('trades'); await w.glow(); await w.glow(); assert.equal(w.count('trades'), n, 'не чаще раза в 3 минуты'); w.down.add('trades').add('candles'); w.t += 86400; await w.glow(); assert.equal(await w.glow(), null, 'источник молчит — старое гаснет само');
});

test('сбой доллара: скачок не принимается без подтверждения, цена биржи на несверенном долларе не берётся', async () => {
  const w = world(); w.usd = 800; w.down.add('club').add('tonapi'); assert.equal(await w.rates.rub(), null, 'первый запуск, сверить не с чем'); assert.equal(w.count('okx'), 0);
  const v = world(); await v.rates.rub(); v.usd = 800; v.down.add('club').add('tonapi'); assert.equal((await v.later(3700)).rub, 60, 'прежний доллар, а не 800'); v.boot(); assert.equal((await v.rates.rub()).rub, 60);
  const y = world(); await y.rates.rub(); y.usd = 96; y.club = 72; assert.equal((await y.later(3700)).rub, 72); assert.ok(y.logs.some((x) => /подтверждён/.test(x))); y.down.add('club').add('tonapi'); y.boot(); assert.equal((await y.rates.rub()).rub, 72);
});
test('предохранитель: курс ушёл за час больше чем на 25 % — заказы стоят, админам одно письмо; продержался час — принят', async () => {
  const w = world(), said = []; w.ctx.bot = { tellAdmins: async (x) => said.push(x) }; await w.rates.rub(); w.gram = 0.3; w.club = 24; assert.equal(await w.later(950), null); assert.equal(await w.later(950), null); assert.equal(said.length, 1); assert.match(said[0], /было 60\.00, стало 24\.00/); w.boot(); assert.equal(await w.rates.rub(), null, 'переживает перезапуск'); assert.equal((await w.later(2000)).rub, 24);
  const z = world(); await z.rates.rub(); z.gram = 0.9; z.club = 72; assert.equal((await z.later(950)).rub, 72, '20 % — обычный день');
});
