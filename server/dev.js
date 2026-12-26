'use strict';
const { Address } = require('@ton/core');
const RATE = 60, WAIT = 4000;

function create(ctx) {
  const { cf, store, settings, now, log, Oops, auth, crypto } = ctx;
  if (!cf.dev || process.env.NODE_ENV === 'production') throw new Error('проба на сервере запрещена');
  const chain = ctx.chain || (ctx.chain = {}), rates = ctx.rates || (ctx.rates = {}), bot = ctx.bot, real = chain.holding && chain.holding.bind(chain), UNIT = chain.UNIT || 10n ** 6n, SUPPLY = 930_881_308n * UNIT;
  const kv = () => JSON.parse((store.one("SELECT v FROM kv WHERE k = 'dev.units'") || { v: '{}' }).v), raw = (w) => { try { return Address.parse(w).toRawString(); } catch (_) { throw new Oops(400, 'field', 'Не адрес TON.', 'Not a TON address.', { field: 'wallet' }); } };
  const hold = (units) => ({ units, supply: SUPPLY, percent: Number(units * 100_000_000n / SUPPLY) / 1e6, at: now() });
  chain.holding = async (w, o) => { const u = kv()[w]; if (u !== undefined) return hold(BigInt(u)); if (!real) return hold(0n); return real(w, o); };
  chain.supply = async () => SUPPLY; chain.start = () => {}; chain.seen = () => now(); chain.blind = () => false; rates.rub = async () => ({ rub: RATE, at: now() }); rates.start = () => {};
  if (bot && !cf.botToken) {
    const ask = (hash, kind, session, tg, data, until) => { const num = crypto.randomInt(10, 100); store.run('INSERT INTO confirms (hash, kind, session, tg_id, data, num, state, until, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', hash, kind, session, tg, JSON.stringify(data), num, 'asked', until, now()); setTimeout(() => { try { store.run("UPDATE confirms SET state = 'ok' WHERE hash = ? AND state = 'asked'", hash); } catch (_) { } }, WAIT).unref(); return num; };
    Object.defineProperty(bot, 'name', { value: 'proba' }); Object.defineProperty(bot, 'open', { value: true }); bot.need = () => 'proba'; bot.photo = async (tg) => { const f = require('node:path').join(__dirname, 'test', 'face.jpg'); return require('node:fs').existsSync(f) ? { id: `f${tg}`, jpg: require('node:fs').readFileSync(f) } : null; }; bot.tell = async () => true;
    bot.login = (session) => { const code = auth.newToken(), until = now() + 300; return { code, num: ask(auth.tokenHash(code).slice(0, 32), 'login', session, cf.admins[0] || 1, { name: 'Проба', user: 'proba', strong: true }, until), url: `${cf.url}/#bot`, until }; };
    bot.confirm = async (s, kind, data) => { const hash = crypto.randomBytes(16).toString('hex'), until = now() + 300; return { num: ask(hash, kind, s.id, s.tg_id, data, until), until, hash }; };
  }
  const own = (q) => (q.s.id === null ? q.s.make() : q.s), hex = () => crypto.randomBytes(32).toString('hex');
  const put = (s, f) => { const k = Object.keys(f); store.run(`UPDATE sessions SET ${k.map((x) => `${x} = ?`).join(', ')} WHERE id = ?`, ...Object.values(f), s.id); Object.assign(s, f); };
  const pay = (o, { short, late } = {}) => ctx.shop.incoming({ tx: hex(), nano: short ? Math.floor(o.nano / 2) : o.nano - (o.state === 'review' ? o.paid_nano || 0 : 0), sender: o.wallet || `0:${hex()}`, to: o.pay_to, memo: `MT-${o.code}`, at: late ? o.until + (late === 'old' ? 7200 : 600) : now() });

  function login(q) {
    const b = q.body, s = own(q), f = {};
    if (b.wallet === null) Object.assign(f, { wallet: null, wallet_at: null });
    else if (b.wallet !== undefined || b.units !== undefined) {
      const w = b.wallet ? raw(b.wallet) : s.wallet || `0:${s.id}`; Object.assign(f, { wallet: w, wallet_at: now() });
      if (b.units !== undefined) { if (!Number.isSafeInteger(Number(b.units)) || Number(b.units) < 0) throw new Oops(400, 'field', 'units — целое число.', 'units is an integer.', { field: 'units' }); store.run("INSERT INTO kv (k, v) VALUES ('dev.units', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify({ ...kv(), [w]: String(BigInt(b.units) * UNIT) })); }
    }
    if (b.tg === null) Object.assign(f, { tg_id: null, tg_name: null, tg_user: null, tg_at: null, tg_app: 0 }); else if (b.tg !== undefined) Object.assign(f, { tg_id: Number(b.tg), tg_name: 'Проба', tg_user: 'proba', tg_at: now(), tg_app: 0 });
    if (Object.keys(f).length) put(s, f); if (typeof b.sales === 'boolean') settings.set({ sales: b.sales });
    return ctx.account ? ctx.account.me(s) : { ok: true };
  }
  function reset() {
    store.tx(() => { for (const t of ['numbers', 'taken', 'payments', 'orders', 'fusions', 'invites', 'owned', 'cards', 'posts', 'messages', 'threads', 'confirms', 'audit', 'outbox']) store.run(`DELETE FROM ${t}`); store.run("DELETE FROM kv WHERE k = 'dev.units' OR k LIKE 'track.%'"); });
    return { ok: true };
  }
  function seed() {
    const t = now(), P = [['Иванова Анна Петровна', 'RU', '101000, Москва, ул. Примерная, 1, кв. 2'], ['Ким Алексей', 'KZ', '050000, Алматы, пр. Пробный, 15'], ['Петров Илья Сергеевич', 'BY', '220000, Минск, ул. Тестовая, 8'], ['Саркисян Мария', 'AM', '0010, Ереван, ул. Образцовая, 3']];
    ['paid', 'paid', 'packing', 'sent', 'done', 'short', 'late', 'wait', 'expired', 'old', 'twice'].forEach((want, i) => {
      const [name, country, address] = P[i % P.length], qty = 1 + i % 3, total = settings.get().price * qty + settings.get().ship, code = `PR${Array.from({ length: 8 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[crypto.randomInt(32)]).join('')}`;
      const id = store.run('INSERT INTO orders (code, kind, state, session, idem, color, qty, country, address, name, phone, rub_caps, rub_ship, rub_total, rate, nano, pay_to, until, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', code, 'cap', 'wait', 'seed', hex(), i % 2 ? 'black' : 'blue', qty, country, address, name, `+7900000${String(1000 + i)}`, total - settings.get().ship, settings.get().ship, total, RATE, Math.ceil(total / RATE * 100) * 1e7, settings.get().pay_to, t + 900, t - i * 7200, t - i * 7200).lastInsertRowid;
      const o = ctx.shop.byCode(code); if (want === 'expired') store.run("UPDATE orders SET state = 'expired' WHERE id = ?", id); else if (want !== 'wait') pay(o, { short: want === 'short', late: want === 'late' || want === 'old' && want }); if (want === 'twice') pay(o);
      if (['packing', 'sent', 'done'].includes(want)) store.run('UPDATE orders SET state = ?, tracking = ? WHERE id = ?', want, want === 'packing' ? '' : `RP00000000${i}RU`, id);
    });
    ctx.shop.incoming({ tx: hex(), nano: 30e9, sender: `0:${hex()}`, to: settings.get().pay_to, memo: 'за кепку', at: t });
    store.run("INSERT OR IGNORE INTO threads (tg_id, name, user, state, updated_at) VALUES (1001, 'Анна', 'proba_anna', 'new', ?)", t); store.run("INSERT INTO messages (tg_id, side, text, at) VALUES (1001, 'user', 'Когда отправите кепку?', ?)", t);
    store.run("INSERT INTO posts (title, text, title_en, text_en, at, updated_at) VALUES ('Проба ленты', 'Текст для просмотра.', 'Feed sample', 'Text for preview.', ?, ?)", t, t); return { ok: true };
  }
  log('проба: вход /api/dev/login, оплата /api/dev/pay, примеры /api/dev/seed, сброс /api/dev/reset');
  return { routes: {
    'POST /api/dev/login': login, 'POST /api/dev/reset': reset, 'POST /api/dev/seed': seed,
    'POST /api/dev/pay': (q) => { const o = ctx.shop.byCode(q.body.code); if (!o) throw new Oops(404, 'none', 'Заказ не найден.', 'Order not found.'); return { ...pay(o, q.body), order: ctx.shop.view(ctx.shop.byCode(o.code)) }; },
  } };
}
module.exports = { create };
