'use strict';
const { Address, beginCell } = require('@ton/core');
const TOKEN = 'EQCy4NZTnQDbg6go2lX7tG8V-NSmcDjS83Wv3yjrllbKVYk2';
const DECIMALS = 6, UNIT = 10n ** 6n;
const EVERY = 6, IDLE = 600, DAY = 86_400;
const EARLY = 120;
const PAGE = 16, BLIND = 600, MEMO = 512;
const rawOf = (a) => Address.parse(String(a)).toRawString();
const hex = (n) => n.toString(16).padStart(64, '0');

function memoOf(body) {
  try {
    let s = body.beginParse(); if (s.remainingBits < 32 || s.loadUint(32) !== 0) return '';
    const parts = []; let n = 0;
    for (;;) {
      if (s.remainingBits % 8) return ''; const b = s.loadBuffer(s.remainingBits / 8); parts.push(b); n += b.length;
      if (n >= MEMO || !s.remainingRefs) break; s = s.loadRef().beginParse();
    }
    return Buffer.concat(parts).subarray(0, MEMO).toString('utf8').replace(/\0/g, '').trim();
  } catch (_) { return ''; }
}
function income(t) {
  const m = t.inMessage; if (!m || m.info.type !== 'internal' || m.info.bounced || m.info.value.coins <= 0n) return null;
  const d = t.description; if (d.type !== 'generic' || (d.bouncePhase && d.bouncePhase.type === 'ok')) return null;
  const v = m.info.value.coins, max = BigInt(Number.MAX_SAFE_INTEGER);
  return { tx: t.id, lt: String(t.lt), nano: Number(v < max ? v : max), sender: m.info.src.toRawString(), memo: memoOf(m.body), at: t.now };
}

function create(ctx) {
  const { store, now, log, over } = ctx, master = rawOf(TOKEN), fakeNet = !!over.net;
  let lite = null, closed = false; const net = () => { if (over.quiet && !fakeNet) throw new Error('проверка без сети'); return (lite ||= over.net || require('./lite.js').create({ now, log })); };

  let top = null, topAt = 0;
  async function block(fresh) {
    if (top && !fresh && Date.now() - topAt < 1500) return top;
    const b = await net().last(); if (!top || b.id.seqno > top.id.seqno) top = b; topAt = Date.now(); return top;
  }

  let all = null; const mem = new Map(), going = new Map(), wallets = new Map();
  const keep = (m, k, v, n) => { m.delete(k); m.set(k, v); if (m.size > n) m.delete(m.keys().next().value); return v; };
  async function supply() {
    if (all && now() - all.at < 600) return all.v;
    try { const v = (await net().run(await block(), master, 'get_jetton_data'))[0].value; if (!(v > 0n)) throw new Error('выпуск не прочитан'); all = { v, at: now() }; } catch (e) { if (!all) throw e; }
    return all.v;
  }
  async function read(owner) {
    const b = await block(), sum = await supply(); let units = 0n;
    const w = wallets.get(owner) || keep(wallets, owner, (await net().run(b, master, 'get_wallet_address', [{ type: 'slice', cell: beginCell().storeAddress(Address.parse(owner)).endCell() }]))[0].cell.beginParse().loadAddress().toRawString(), 5000);
    if ((await net().account(b, w)).active) {
      const d = await net().run(b, w, 'get_wallet_data');
      if (d[1].cell.beginParse().loadAddress().toRawString() !== owner || d[2].cell.beginParse().loadAddress().toRawString() !== master) throw new Error('кошелёк токена чужой');
      units = d[0].value;
    }
    return { units, supply: sum, percent: Number((units * 100_000_000n) / sum) / 1e6, at: now() };
  }
  async function holding(raw, { fresh = false } = {}) {
    const owner = rawOf(raw), m = mem.get(owner); if (m && now() - m.at < (fresh ? 5 : 30)) return m;
    if (going.has(owner)) return going.get(owner);
    const p = read(owner).then((h) => keep(mem, owner, h, 5000)).finally(() => going.delete(owner)); going.set(owner, p); return p;
  }

  const KEY = 'chain:cur:', STUCK = 'chain:stuck:', put = (k, v) => store.run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v));
  const mark = (a) => { const r = store.one('SELECT v FROM kv WHERE k = ?', KEY + a); return r ? JSON.parse(r.v) : null; };
  const known = (tx) => !!store.one('SELECT 1 AS x FROM payments WHERE tx = ?', tx);
  const tell = (t) => { t = t.replace(/[<>&]/g, ' '); log(t); try { const p = ctx.bot && ctx.bot.tellAdmins && ctx.bot.tellAdmins(t); if (p && p.catch) p.catch(() => {}); } catch (_) { } };
  const walks = new Map(), readAt = new Map(), bad = new Map(), full = new Map();

  async function give(x) {
    if (known(x.tx)) return; const { lt: _, ...p } = x;
    try { await ctx.shop.incoming(p); } catch (e) { if (known(x.tx)) return log(`перевод ${x.tx} записан, но дальше сбой: ${e.message}`); put(STUCK + x.tx, p); tell(`Перевод ${p.nano / 1e9} GRAM, транзакция ${p.tx}: не записался (${e.message}). Пробую снова каждые ${EVERY} с.`); }
  }
  async function again() {
    for (const r of store.all('SELECT k, v FROM kv WHERE k >= ? AND k < ?', STUCK, 'chain:stuck;')) {
      const p = JSON.parse(r.v); try { if (!known(p.tx)) await ctx.shop.incoming(p); } catch (_) { continue; }
      if (closed) return; store.run('DELETE FROM kv WHERE k = ?', r.k); log(`отложенный перевод ${p.tx} записан`);
    }
  }
  async function look(a, { until, made }) {
    let w = walks.get(a); if (!w && until + DAY <= now() && now() - (readAt.get(a) || 0) < IDLE) return;
    if (!w) {
      const b = await block(true), at = Math.min(now(), Number(b.utime) || now()), s = await net().account(b, a); if (closed) return; const c = mark(a);
      if (c && BigInt(s.lt) <= BigInt(c.lt)) { readAt.set(a, now()); full.set(a, at); return; }
      w = { at, to: { lt: String(s.lt), hash: s.hash }, lt: String(s.lt), hash: s.hash, end: c ? BigInt(c.lt) : -1n, from: c ? 0 : made - EARLY, found: [] }; walks.set(a, w);
    }
    for (let more = true; more && w.hash && BigInt(w.lt) > 0n;) {
      const list = await net().txs(a, w.lt, w.hash, PAGE); if (closed) return; if (!list.length) throw new Error('пустая история');
      for (const t of list) { if (t.lt <= w.end || t.now < w.from) { more = false; break; } const x = income(t); if (x && x.sender !== a) w.found.push({ ...x, to: a }); }
      const z = list[list.length - 1]; w.lt = String(z.prevTransactionLt); w.hash = hex(z.prevTransactionHash);
    }
    walks.delete(a);
    for (const x of w.found.reverse()) { await give(x); if (closed) return; put(KEY + a, { lt: x.lt, hash: x.tx }); }
    put(KEY + a, w.to); readAt.set(a, now()); full.set(a, w.at);
  }
  async function tick() {
    if (closed || !ctx.shop) return; await again(); if (closed) return;
    const by = new Map();
    for (const r of store.all('SELECT pay_to, MAX(until) AS until, MIN(created_at) AS made FROM orders GROUP BY pay_to')) { const a = rawOf(r.pay_to), x = by.get(a); by.set(a, x ? { until: Math.max(x.until, r.until), made: Math.min(x.made, r.made) } : r); }
    const home = ctx.settings && rawOf(ctx.settings.get().pay_to); if (home && !by.has(home)) by.set(home, null); for (const a of bad.keys()) if (!by.has(a)) bad.delete(a);
    await Promise.all([...by].map(async ([a, r]) => {
      try { if (r) await look(a, r); else if (bad.has(a) || now() - (readAt.get(a) || 0) >= 60) { await net().account(await block(true), a); readAt.set(a, now()); } if (bad.has(a)) { if (bad.get(a).told) tell('Сеть TON снова читается, оплаты засчитываются.'); bad.delete(a); } }
      catch (e) {
        if (closed) return; const b = bad.get(a) || { at: now() }; if (!bad.has(a)) { bad.set(a, b); log(`переводы не прочитаны: ${e.message}`); }
        if (!b.told && now() - b.at > BLIND) { b.told = true; tell('Сеть TON не читается больше 10 минут. Оплаты не потеряются: засчитаются, когда связь вернётся.'); }
      }
    }));
  }
  let timer = null, busy = null;
  const watch = () => (busy ||= tick().catch((e) => { if (!closed) log(`наблюдение за оплатой: ${e.message}`); }).finally(() => { busy = null; }));
  const loop = () => { timer = setTimeout(() => watch().then(() => { if (!closed) loop(); }), EVERY * 1000); timer.unref(); };

  return {
    TOKEN: master, DECIMALS, UNIT, supply, holding, watch,
    whole: (units) => Number(units / UNIT),
    seen: (a) => full.get(rawOf(a)) || 0,
    blind: (a) => { const b = bad.get(rawOf(a)); return !!b && now() - b.at > BLIND; },
    health: () => ({ ok: !bad.size, bad_since: bad.size ? Math.min(...[...bad.values()].map((x) => x.at)) : null, stuck: store.one('SELECT COUNT(*) AS n FROM kv WHERE k >= ? AND k < ?', STUCK, 'chain:stuck;').n }),
    start() { if (over.quiet && !fakeNet) return; watch(); loop(); },
    stop() { closed = true; clearTimeout(timer); if (lite && lite.close) lite.close(); },
  };
}
module.exports = { create, memoOf, income, TOKEN, DECIMALS, UNIT };
