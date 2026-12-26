'use strict';
const crypto = require('node:crypto');
const Pass = require('./pass.js');
const CALL = 900, KNOWN = 180;
const { who } = require('./bot.js'), { UNIT: ONE } = require('./chain.js');
const WAIT = 3000;

function create(ctx) {
  const { cf, store, settings, now, Oops, auth, over } = ctx, domain = new URL(cf.url).host;

  function weigh(h) {
    const lack = (want) => { const d = want - h.units; return d > 0n ? Number((d + ONE - 1n) / ONE) : 0; }, part = (pct) => (h.supply <= 0n ? 1 : lack((h.supply * BigInt(Math.round(pct * 1e6)) + 99_999_999n) / 100_000_000n));
    const { card_tokens, card_min, gold_min } = settings.get(), need_card = lack(BigInt(card_tokens) * ONE), need_perks = part(card_min), need_gold = part(gold_min);
    return { units: h.units, supply: h.supply, percent: h.percent, enough: !need_card, need_card, perks: !need_perks, need_perks, gold: !need_gold, need_gold };
  }
  async function share(raw, o = {}) {
    try { return weigh(await ctx.chain.holding(raw, o)); } catch (e) { if (e instanceof Oops) throw e; throw new Oops(503, 'net', 'Сеть TON не отвечает. Попробуйте ещё раз.', 'The TON network is not responding. Try again.'); }
  }
  async function quick(raw) { let t; try { return await Promise.race([share(raw), new Promise((ok) => { t = setTimeout(ok, over.meWait || WAIT, null); })]); } catch (_) { return null; } finally { clearTimeout(t); } }

  async function me(s) {
    const h = s.wallet ? await quick(s.wallet) : null, of = (k) => (h ? h[k] : null);
    return {
      wallet: s.wallet ? { address: auth.nice(s.wallet), units: h ? String(h.units / ONE) : null, percent: of('percent'), enough: of('enough'), need_card: of('need_card'), perks: of('perks'), need_perks: of('need_perks'), gold: of('gold'), need_gold: of('need_gold') } : null,
      tg: s.tg_id ? { id: s.tg_id, name: s.tg_name, user: s.tg_user } : null, admin: ctx.isAdmin(s),
      card: s.wallet && ctx.cards ? ctx.cards.mine(s.wallet, h, s) : null, bot: ctx.bot ? ctx.bot.name : '', tg_open: !!(ctx.bot && ctx.bot.open),
      main: ctx.bot && ctx.bot.open ? '' : cf.main || '',
    };
  }
  async function holding(q) {
    if (!q.s.wallet) throw new Oops(401, 'wallet', 'Подключите кошелёк.', 'Connect a wallet.');
    const h = await share(q.s.wallet, { fresh: q.query.fresh === '1' }), units = Number(h.units / ONE);
    let usd = null; try { const m = await ctx.rates.market(), v = units * m.price_usd; if (m.price_usd > 0) usd = Math.round(v * 100) / 100; } catch (_) { }
    return { units, percent: h.percent, enough: h.enough, need_card: h.need_card, perks: h.perks, need_perks: h.need_perks, gold: h.gold, need_gold: h.need_gold, usd };
  }

  const save = (s, f) => { const k = Object.keys(f); store.run(`UPDATE sessions SET ${k.map((x) => `${x} = ?`).join(', ')} WHERE id = ?`, ...Object.values(f), s.id); Object.assign(s, f); };
  const own = (q) => (q.s.id ? q.s : q.s.make());

  const used = new Map(), sign = (n, id) => ctx.seal(`call:${n}:${id}`);
  function nonce(q) { const s = own(q), n = now().toString(16).padStart(8, '0') + crypto.randomBytes(12).toString('hex'); return { payload: `${n}.${sign(n, s.id)}` }; }
  function once(p, id) {
    const g = /^(([0-9a-f]{8})[0-9a-f]{24})\.([0-9a-f]{32})$/.exec(typeof p === 'string' ? p : ''), t = now(); if (!g || !id || g[3] !== sign(g[1], id)) return false;
    const at = parseInt(g[2], 16); if (t - at > CALL || at > t + 60 || used.has(g[1])) return false;
    if (used.size > 5000) for (const [k, to] of used) if (to < t) used.delete(k); used.set(g[1], at + CALL); return true;
  }
  nonce.limit = [20, 60];
  async function proof(q) {
    const raw = auth.walletOf(q.body, { domain, now: now(), nonceOk: (p) => once(p, q.s.id) }); if (!raw) throw new Oops(403, 'proof', 'Подпись кошелька не подошла. Подключите его ещё раз.', 'The wallet signature did not match. Connect it again.');
    store.tx(() => { save(q.s, { wallet: raw, wallet_at: now() }); store.run('UPDATE orders SET wallet = ? WHERE session = ? AND wallet IS NULL', raw, q.s.id); }); q.turn(); return me(q.s);
  }
  proof.limit = [15, 60];

  const enter = (s, u, app) => { save(s, { tg_id: u.id, tg_name: u.name, tg_user: u.user, tg_at: now(), tg_app: app ? 1 : 0 }); if (u.user) same(u); };
  const same = (u) => store.run('UPDATE sessions SET tg_name = ?, tg_user = ? WHERE tg_id = ?', u.name, u.user, u.id);
  const mark = (id, to) => `${id}.${to}.${ctx.seal(`known:${id}:${to}`)}`;
  function known(q) { const v = q.cookie('mtk'), g = /^(\d{1,16})\.(\d{10})\./.exec(v); return g && Number(g[2]) > now() && v === mark(g[1], g[2]) && settings.get().admins.includes(Number(g[1])) ? Number(g[1]) : 0; }
  const begin = (q) => { ctx.bot.need(); return ctx.bot.login(own(q).id, { admin: q.body.admin === true, ip: q.ip, ua: q.req.headers['user-agent'], known: known(q) }); };
  begin.limit = [10, 60];
  function poll(q) {
    const r = ctx.bot.entered(q.query.code, q.s.id);
    if (r.state === 'ok') { enter(q.s, r, !r.strong); q.turn(); if (ctx.isAdmin(q.s)) { ctx.audit(q.s, 'login'); q.setCookie('mtk', mark(r.id, now() + KNOWN * 86400), KNOWN); } }
    return { state: r.state === 'used' ? (q.s.tg_id === r.id && !q.s.tg_app === r.strong ? 'ok' : 'late') : r.state };
  }
  function webapp(q) {
    if (!cf.botToken) throw new Oops(503, 'bot', 'Бот ещё не подключён.', 'The bot is not connected yet.');
    const id = auth.telegramUser(q.body.init, cf.botToken, now()); if (!id) throw new Oops(403, 'init', 'Telegram не подтвердил вход. Откройте приложение заново.', 'Telegram did not confirm the sign-in. Reopen the app.');
    const was = own(q), other = was.tg_id !== id, busy = other && (was.tg_id || was.wallet || store.one('SELECT 1 AS x FROM orders WHERE session = ?', was.id)), s = busy ? q.clean() : was; const u = { id, ...who(JSON.parse(new URLSearchParams(q.body.init).get('user'))) }; if (other || s.tg_app) enter(s, u, true); else { same(u); s.tg_name = u.name; s.tg_user = u.user; } if (other) q.turn();
    return me(s);
  }
  webapp.limit = [120, 60];

  const lock = (id) => { const r = store.one('SELECT v FROM kv WHERE k = ?', `pass.${id}`); return r ? JSON.parse(r.v) : null; };
  const human = (id) => { const r = store.one('SELECT tg_name, tg_user FROM sessions WHERE tg_id = ? AND tg_name IS NOT NULL ORDER BY tg_at DESC LIMIT 1', id); return { id, name: (r && r.tg_name) || 'Администратор', user: (r && r.tg_user) || null }; };
  const wait = () => new Oops(429, 'often', 'Слишком много попыток. Подождите десять минут или войдите через Telegram.', 'Too many attempts. Wait ten minutes or sign in with Telegram.');
  async function pass(q) {
    const p = q.body.password; if (typeof p !== 'string' || !p.trim() || p.length > Pass.MAX) throw new Oops(400, 'field', 'Введите пароль.', 'Enter the password.', { field: 'password' });
    const k = known(q); if (k ? ctx.often(`pass|k${k}`, [12, 600]) : ctx.often(`pass|${ctx.near(q.ip)}`, [6, 600]) || ctx.often('pass', [60, 600])) throw wait();
    let id = 0; for (const a of settings.get().admins) { const r = lock(a); if (r && await Pass.check(p.trim(), r)) { id = a; break; } }
    if (!id) throw new Oops(403, 'pass', 'Пароль не подошёл.', 'Wrong password.');
    const s = own(q); enter(s, human(id), false); q.turn(); ctx.audit(s, 'login', { by: 'pass' }); q.setCookie('mtk', mark(id, now() + KNOWN * 86400), KNOWN);
    if (k !== id && ctx.bot && ctx.bot.mail) ctx.bot.mail(id, `<b>Вход в управление MTONGA по паролю</b>\n${ctx.bot.esc(ctx.bot.place({ ip: q.ip, ua: q.req.headers['user-agent'] }))}\n\nЕсли это не вы, смените пароль в разделе «Доступ».`, [{ text: 'Открыть «Доступ»', url: '/admin#access' }], true).catch(() => {});
    return me(s);
  }
  async function repass(q) {
    const id = q.s.tg_id, { old, password: p } = q.body, r = lock(id); if (ctx.often(`pass|c${id}`, [10, 600])) throw wait();
    if (!Pass.good(p) || p !== p.trim()) throw new Oops(400, 'field', `Пароль не короче ${Pass.MIN} знаков, без пробелов по краям.`, `At least ${Pass.MIN} characters, no spaces at the ends.`, { field: 'password' });
    if (r && !(typeof old === 'string' && old && old.length <= Pass.MAX && await Pass.check(old.trim(), r))) throw new Oops(403, 'old', 'Прежний пароль не подошёл.', 'The current password is wrong.', { field: 'old' });
    const next = await Pass.make(p, now());
    store.tx(() => { store.run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', `pass.${id}`, JSON.stringify(next)); store.run('UPDATE sessions SET tg_at = 0 WHERE tg_id = ? AND id != ? AND tg_app = 0', id, q.s.id); ctx.audit(q.s, 'pass'); });
    return { ok: true };
  }

  const leave = (f, kinds) => (q) => { if (q.s.id) { save(q.s, f); if (kinds) store.run("UPDATE confirms SET state = 'no' WHERE session = ? AND state IN ('wait', 'asked', 'ok')", q.s.id); q.turn(); } return me(q.s); };
  return {
    share, me, locked: (id) => !!lock(id),
    routes: {
      'GET /api/me': (q) => me(q.s), 'GET /api/holding': holding,
      'POST /api/wallet/nonce': nonce, 'POST /api/wallet/proof': proof, 'POST /api/wallet/leave': leave({ wallet: null, wallet_at: null }),
      'POST /api/tg/begin': begin, 'GET /api/tg/poll': poll, 'POST /api/tg/webapp': webapp, 'POST /api/admin-enter': pass, 'POST /api/admin/password': repass, 'POST /api/tg/leave': leave({ tg_id: null, tg_name: null, tg_user: null, tg_at: null, tg_app: 0 }, true),
    },
  };
}
module.exports = { create };
