'use strict';
const M = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CA = 'EQCy4NZTnQDbg6go2lX7tG8V-NSmcDjS83Wv3yjrllbKVYk2', FUNDS = { dex: 'UQBgBUe9scsSkEfep1wnF1AQvl1O9-qbGkDpGYbF06xp6yul', x: 'UQDIPaCfDZIygwSPV5s0CzDUno0-cLsBia6rMfYxzKh-3sVb' };
  const V = document.currentScript ? new URL(document.currentScript.src).search : '', gl = !!document.createElement('canvas').getContext('webgl2'), scenes = () => import(`./caps.js${V}`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const subs = {}, now = { subs: {}, tick: 0 }; const on = (ev, fn) => { (subs[ev] ||= []).push(fn); }, fire = (l, ev) => (l[ev] || []).forEach((f) => { try { f(); } catch (e) { console.error(e); } }), emit = (ev) => { if (ev === 'data') now.tick++; fire(subs, ev); fire(now.subs, ev); };

  const EN = {}, RU = {}, learn = (r) => $$('[data-t]', r).forEach((e) => { RU[e.dataset.t] = e.textContent; }); learn(document);
  let lang = 'ru'; try { lang = localStorage.getItem('lang') || (/^(ru|uk|be|kk)/i.test(navigator.language) ? 'ru' : 'en'); } catch (_) { }
  const isRu = () => lang === 'ru', pick = (ru, en) => (isRu() ? ru : en), loc = () => pick('ru-RU', 'en-US'), en = (o) => Object.assign(EN, o);
  const words = (r) => { const L = isRu() ? RU : EN; $$('[data-t]', r).forEach((e) => { const t = L[e.dataset.t]; if (t != null && e.textContent !== t) e.textContent = t; }); }, say = () => { document.documentElement.lang = lang; words(document); emit('lang'); emit('data'); };
  const setLang = (l) => { lang = l; try { localStorage.setItem('lang', l); } catch (_) { } say(); };

  const num = (v, d = 0) => Number(v).toLocaleString(loc(), { maximumFractionDigits: d });
  const usd = (v) => pick(`${num(v)} $`, `$${num(v)}`);
  const tiny = (v) => { const d = v >= 1 ? 2 : Math.min(14, 2 - Math.floor(Math.log10(v))), t = Number(v).toLocaleString(loc(), { minimumFractionDigits: 0, maximumFractionDigits: d }); return pick(`${t} $`, `$${t}`); };

  const data = {};
  const get = (u, ms = 9000) => fetch(u, { signal: AbortSignal.timeout(ms) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const KEEP = ['market', 'chart', 'funds', 'token', 'shop'], tabbed = 'tab' in document.body.dataset;
  if (tabbed) try { const o = JSON.parse(sessionStorage.getItem('live') || '{}'); for (const k of KEEP) if (o[k] && Date.now() - o[k][0] < 180_000) data[k] = o[k][1]; } catch (_) { }
  const old = { ...data }, draw = () => { if (tabbed) try { const o = JSON.parse(sessionStorage.getItem('live') || '{}'); for (const k of KEEP) if (data[k] && data[k] !== old[k]) { o[k] = [Date.now(), data[k]]; old[k] = data[k]; } sessionStorage.setItem('live', JSON.stringify(o)); } catch (_) { } emit('data'); };
  const POOL = 'https://api.geckoterminal.com/api/v2/networks/ton/pools/EQDolG5aUQYWrAsFvtP12gNOeYCk8CXFC1l-CxdQJmQMpxOb';
  const direct = () => get(POOL).then(({ data: { attributes: a } }) => ({ price_usd: +a.base_token_price_usd, price_gram: +a.base_token_price_native_currency, native_usd: +a.quote_token_price_usd, change_24h: +a.price_change_percentage.h24, volume_24h_usd: +a.volume_usd.h24, market_cap_usd: +(a.market_cap_usd || a.fdv_usd), liquidity_usd: +a.reserve_in_usd }));
  const market = () => get('/api/market').then((m) => { if (!(m.price_usd > 0)) throw new Error('пусто'); return m; }).catch(direct).then((m) => { data.market = m; data.marketBad = false; }).catch(() => { data.marketBad = !data.market; }).then(draw);
  const pool = (k) => get(`/api/${k}`).catch(() => get(`${POOL}/${{ trades: 'trades', chart: 'ohlcv/hour?aggregate=1&limit=500&currency=usd' }[k]}`));
  const candles = () => pool('chart').then((j) => { data.chart = j.data.attributes.ohlcv_list.map((x) => [x[0], x[4]]).reverse(); }).catch(() => {}).then(draw);
  const balance = async (a) => { for (const f of [() => get(`https://tonapi.io/v2/accounts/${a}`).then((j) => j.balance), () => get(`https://toncenter.com/api/v3/accountStates?include_boc=false&address=${a}`).then((j) => (j.accounts[0] ? j.accounts[0].balance : 0))]) { try { const v = Number(await f()) / 1e9; if (Number.isFinite(v)) return v; } catch (_) { } } return null; };
  const asked = {}, wants = (k, all) => { if (!all && !(document.body.dataset.need || '').split(' ').includes(k)) return false; if (Date.now() - (asked[k] || 0) < 50e3) return false; asked[k] = Date.now(); return true; };
  async function chain(all) {
    if (wants('funds', all)) for (const [k, a] of Object.entries(FUNDS)) { const v = await balance(a); data.funds = { ...data.funds, [k]: v === null && data.funds && data.funds[k] != null ? data.funds[k] : v }; draw(); await nap(1100); }
    if (wants('holders', all)) for (let i = 0, fresh = 0; i < 3 && !fresh; i++) { if (i) await nap(4000); await get(`https://tonapi.io/v2/jettons/${CA}`).then((j) => { fresh = 1; data.token = { holders: j.holders_count, supply: Number(j.total_supply) / 10 ** Number(j.metadata.decimals) }; }).catch(() => { data.tokenBad = !data.token; }).then(draw); }
  }
  const shop = () => get('/api/site').then(async (s) => { if (!(s.price > 0)) { const [p, g] = await Promise.all([get('/api/products'), get('/api/gram-rate').catch(() => null)]); data.shop = { rub: Number(p.products[0].amount), left: s.remaining, all: s.supply, rate: g && g.rub, off: s.discount, offShip: s.club && s.club.delivery_discount, max: s.max_qty, lands: s.countries, sales: false }; return; } data.shop = { rub: s.price, left: s.left, all: s.all, rate: s.rate, off: s.discount, offShip: s.ship_discount, ship: s.ship, max: s.max_qty, lands: s.countries, colors: s.colors, sales: s.sales, cardTokens: s.card_tokens || 1e6, cardMin: s.card_min, goldMin: s.gold_min, designs: s.designs, bot: s.bot }; }).catch(() => { if (!data.shop) setTimeout(shop, 4000); }).then(draw);
  let drawn = false; const pull = (all) => { if (wants('market', all)) market(); if (!drawn && wants('chart', all)) { drawn = true; candles(); } if (wants('shop', all)) shop(); chain(all); };
  const start = () => { say(); emit('ready'); pull(); setInterval(() => { if (!document.hidden) pull(); }, 60_000); };

  const api = async (p, body, ms = 15000) => {
    let r; try { r = await fetch(`/api/${p}`, { method: body === undefined ? 'GET' : 'POST', headers: body === undefined ? {} : { 'x-mt': '1', ...(body instanceof Blob ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body), signal: AbortSignal.timeout(ms) }); } catch (_) { throw Object.assign(new Error('net'), { code: 'net', text: pick('Нет связи. Попробуйте ещё раз.', 'No connection. Try again.') }); }
    const j = await r.json().catch(() => null); if (r.ok && j) return j; throw Object.assign(new Error((j && j.error) || r.status), { code: (j && j.error) || 'crash', status: r.status, field: j && j.field, text: (j && pick(j.ru, j.en)) || pick('Сервер не ответил. Попробуйте ещё раз.', 'The server did not answer. Try again.') });
  };

  let hide = 0; const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => e.classList.remove('on'), 1800); };
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); } catch (_) { const a = document.createElement('textarea'); a.value = t; ($('dialog[open]') || document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); } };
  document.addEventListener('click', async (e) => { const b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return; await copy(b.dataset.copy === 'ca' ? CA : FUNDS[b.dataset.copy]); const u = $('use', b); if (u) { u.setAttribute('href', '#i-ok'); setTimeout(() => u.setAttribute('href', '#i-copy'), 1800); } if (!$('dialog[open]')) toast(pick('Скопировано', 'Copied')); });

  const slide = (root) => { if (calm || innerWidth <= 820) return; const io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } }), { rootMargin: '0px 0px -6% 0px' }); $$('.card', root).forEach((e) => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); io.observe(e); } }); };
  return { $, $$, CA, FUNDS, V, gl, scenes, pool, calm, on, emit, en, pick, isRu, loc, setLang, num, usd, tiny, data, get, nap, toast, copy, api, start, pull, slide, now, fire, learn, words, page: document.body.dataset.page };
})();
