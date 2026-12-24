'use strict';
const POOL = 'EQDolG5aUQYWrAsFvtP12gNOeYCk8CXFC1l-CxdQJmQMpxOb';
const GECKO = `https://api.geckoterminal.com/api/v2/networks/ton/pools/${POOL}`, DEX = `https://api.dexscreener.com/latest/dex/pairs/ton/${POOL}`;
const CBR = 'https://www.cbr-xml-daily.ru/daily_json.js', CLUB = 'https://mtonga.tonclub.club/api/gram-rate', TONAPI = 'https://tonapi.io/v2/rates?tokens=ton&currencies=rub', OKX = 'https://www.okx.com/api/v5/market/ticker?instId=GRAM-USDT';
const OLD = 900, APART = 1.07, JUMP = 1.1, FUSE = 1.25, HOUR = 3600, EVERY = 120, KEEP = 45, DAY = 86_400;
const pos = (v, what) => { const n = Number(v); if (!(Number.isFinite(n) && n > 0)) throw new Error(`${what}: пусто`); return n; };
const any = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };

function create(ctx) {
  const { store, now, log, over, Oops } = ctx;
  async function json(url, ms = 8000) {
    if (over.quiet && !over.fetch) throw new Error('проверка без сети');
    const r = await (over.fetch || fetch)(url, { signal: AbortSignal.timeout(ms), headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error(`${new URL(url).host}: ${r.status}`); return r.json();
  }
  const first = async (...ways) => { let err; for (const f of ways) try { return await f(); } catch (e) { err = e; } throw err; };

  const gecko = async () => { const a = (await json(GECKO)).data.attributes; return { price_usd: pos(a.base_token_price_usd, 'цена'), price_gram: pos(a.base_token_price_native_currency, 'цена'), native_usd: pos(a.quote_token_price_usd, 'GRAM'), change_24h: any(a.price_change_percentage.h24), volume_24h_usd: any(a.volume_usd.h24), market_cap_usd: any(a.market_cap_usd || a.fdv_usd), liquidity_usd: any(a.reserve_in_usd) }; };
  const dex = async () => { const p = (await json(DEX)).pair, usd = pos(p.priceUsd, 'цена'), g = pos(p.priceNative, 'цена'); return { price_usd: usd, price_gram: g, native_usd: usd / g, change_24h: any(p.priceChange && p.priceChange.h24), volume_24h_usd: any(p.volume && p.volume.h24), market_cap_usd: any(p.marketCap || p.fdv), liquidity_usd: any(p.liquidity && p.liquidity.usd) }; };
  let cur = null, old = false, tried = 0, asking = null;
  async function market() {
    const t = now();
    if (t - tried >= KEEP || t < tried) { tried = t; asking = first(gecko, dex).then((m) => { cur = { ...m, updated_at: now() }; old = false; }, (e) => { old = true; log(`цена не прочитана: ${e.message}`); }).finally(() => { asking = null; }); }
    if (asking) await asking;
    if (!cur) throw new Oops(503, 'market', 'Цена обновляется. Зайдите через минуту.', 'The price is updating. Try again in a minute.');
    return old ? { ...cur, old } : cur;
  }

  const load = (k) => { const r = store.one('SELECT v FROM kv WHERE k = ?', k); return r ? JSON.parse(r.v) : null; }, put = (k, v) => store.run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v));
  const far = (x, y, k) => Math.max(x, y) / Math.min(x, y) > k;
  let usd = load('rates:usd'), odd = null, last = load('rates:last'), a = null, b = null, job = null, askedAt = 0, asked = false;
  async function dollar() {
    const good = () => usd && now() - usd.day < 14 * DAY; if (good() && now() - usd.at < 3600) return usd.v;
    try { const j = await json(CBR), v = pos(j.Valute.USD.Value, 'доллар') / pos(j.Valute.USD.Nominal, 'доллар'), day = Date.parse(j.Date) / 1000; if (!(now() - day < 14 * DAY)) throw new Error('курс ЦБ старый');
      const jump = usd && far(v, usd.v, JUMP); if (jump && usd.sure && good()) { odd = { v, day }; usd.at = now(); log(`доллар ${v.toFixed(2)} против прежнего ${usd.v.toFixed(2)}: ждём подтверждения`); } else { odd = null; usd = { v, day, at: now(), sure: !!(usd && usd.sure && !jump) }; put('rates:usd', usd); }
    } catch (e) { if (!good()) throw e; }
    return usd.v;
  }
  const club = async () => { const j = await json(CLUB), at = Math.min(pos(j.updated_at, 'время курса'), now()); if (now() - at > OLD) throw new Error('курс TonAPI старый'); return { rub: pos(j.rub, 'курс'), at, free: true }; };
  const tonapi = async () => ({ rub: pos(Object.values((await json(TONAPI)).rates)[0].prices.RUB, 'курс'), at: now(), free: true });
  const okx = async () => { const d = await dollar(); if (!usd.sure) throw new Error('доллар ещё ни разу не сверен, цену биржи не берём'); const k = (await json(OKX)).data[0], at = Math.min(pos(k.ts, 'время биржи') / 1000, now()); if (now() - at > OLD) throw new Error('цена биржи старая'); return { rub: pos(k.last, 'цена биржи') * d, at: Math.floor(at) }; };
  const byDollar = async () => { const [m, d] = await Promise.all([market(), dollar()]); return { rub: m.native_usd * d, at: m.updated_at }; };
  function check() {
    if (!a || !b || !b.free || !usd || now() - b.at > OLD || !cur || a.at !== cur.updated_at) return; const fits = (v) => !far(cur.native_usd * v, b.rub, APART);
    if (odd && !fits(usd.v) && fits(odd.v)) { usd = { ...odd, at: now(), sure: true }; odd = null; a = { ...a, rub: cur.native_usd * usd.v }; put('rates:usd', usd); log(`доллар ${usd.v.toFixed(2)} подтверждён`); }
    else if (!usd.sure && fits(usd.v)) { usd.sure = true; put('rates:usd', usd); }
  }
  function refresh() {
    askedAt = now(); const bad = (e) => log(`курс: ${e.message}`);
    return (job ||= Promise.all([byDollar().then((x) => { a = x; }, bad), first(club, tonapi, okx).then((x) => { b = x; }, bad)]).then(() => { check(); if (sum() && last) put('rates:last', last); }).catch(bad).finally(() => { job = null; asked = true; }));
  }
  let was = '', rang = 0;
  function sum() {
    const t = now(), live = (x) => x && t - x.at <= OLD, why = !live(a) || !live(b) ? 'нет свежего' : Math.max(a.rub, b.rub) / Math.min(a.rub, b.rub) > APART ? `источники разошлись: ${a.rub.toFixed(2)} и ${b.rub.toFixed(2)}` : last && t - last.at < HOUR && far((a.rub + b.rub) / 2, last.rub, FUSE) ? `скачок: было ${last.rub.toFixed(2)}, стало ${((a.rub + b.rub) / 2).toFixed(2)}` : '';
    if (why !== was) { was = why; log(why ? `курса нет: ${why}` : `курс ${((a.rub + b.rub) / 2).toFixed(2)} ₽`); if (why.startsWith('скачок') && t - rang > HOUR) { rang = t; tell(`Курс GRAM резко изменился, ${why}. Новые заказы стоят, пока курс не вернётся или не продержится час.`); } }
    if (why) return null; last = { rub: Math.round((a.rub + b.rub) * 5000) / 10000, at: t }; return { rub: last.rub, at: Math.min(a.at, b.at) };
  }
  const tell = (x) => { try { const p = ctx.bot && ctx.bot.tellAdmins && ctx.bot.tellAdmins(x); if (p && p.catch) p.catch(() => {}); } catch (_) { } };
  async function rub() {
    let r = sum(); if (!r && !asked) { await refresh(); r = sum(); } else if (!r && now() - askedAt >= 10) refresh();
    return r;
  }
  let timer = null;
  return {
    json, market, rub, POOL, GECKO,
    routes: {
      'GET /api/market': market,
      'GET /api/gram-rate': async () => { const r = await rub(); if (!r) throw new Oops(503, 'rate', 'Курс обновляется. Попробуйте через минуту.', 'The rate is updating. Try again in a minute.'); return { rub: r.rub, updated_at: r.at }; },
    },
    start() { if (over.quiet && !over.fetch) return; refresh(); timer = setInterval(refresh, EVERY * 1000); timer.unref(); },
    stop() { clearInterval(timer); },
  };
}
module.exports = { create, POOL };
