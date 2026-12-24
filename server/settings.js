'use strict';
const { Address } = require('@ton/core');
const DIRECT = ['RU', 'BY', 'KZ', 'AM', 'AZ', 'KG', 'MD', 'TJ', 'TM', 'UZ'];
const DESIGNS = ['blue', 'pearl', 'violet', 'gold', 'black'];
const SUPPLY = 555;
const BASE = {
  sales: false,
  price: 4000,
  colors: { blue: true, black: true },
  discount: 5, ship: 500, ship_discount: 5, max_qty: 10, minutes: 15,
  countries: DIRECT,
  pay_to: 'UQDIPaCfDZIygwSPV5s0CzDUno0-cLsBia6rMfYxzKh-3sVb',
  card_tokens: 1_000_000,
  card_min: 0.5,
  gold_min: 1,
  designs: { pearl: 0, violet: 0, black: 0 },
  buy_min: 100,
  event: null,
  admins: [],
};
const int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : undefined);
const dec = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b ? Math.round(v * 1e6) / 1e6 : undefined);
const CHECK = {
  sales: (v) => (typeof v === 'boolean' ? v : undefined),
  price: (v) => int(v, 100, 1_000_000), discount: (v) => int(v, 0, 90), ship: (v) => int(v, 0, 50_000), ship_discount: (v) => int(v, 0, 100), max_qty: (v) => int(v, 1, 20), minutes: (v) => int(v, 5, 60),
  colors: (v) => (v && typeof v.blue === 'boolean' && typeof v.black === 'boolean' ? { blue: v.blue, black: v.black } : undefined),
  countries: (v) => (Array.isArray(v) && v.length <= 60 && v.every((c) => /^[A-Z]{2}$/.test(c)) ? [...new Set(v)] : undefined),
  pay_to: (v) => { try { return Address.parse(v).workChain === 0 ? Address.parse(v).toString({ urlSafe: true, bounceable: false }) : undefined; } catch (_) { return undefined; } },
  card_tokens: (v) => int(v, 1, 1_000_000_000), card_min: (v) => dec(v, 0.01, 50), gold_min: (v) => dec(v, 0.01, 50),
  designs: (v) => { if (!v || typeof v !== 'object') return undefined; const o = {}; for (const k of ['pearl', 'violet', 'black']) { const p = v[k]; if (p === null || p === undefined) { o[k] = null; continue; } o[k] = p === 0 ? 0 : dec(p, 0.1, 100_000); if (o[k] === undefined) return undefined; } return o; },
  buy_min: (v) => dec(v, 1, 1_000_000),
  event: (v) => (v === null ? null : v && typeof v.name === 'string' && v.name.trim().length >= 2 && v.name.trim().length <= 60 && Number.isInteger(v.until) ? { name: v.name.trim(), until: v.until } : undefined),
  admins: (v) => (Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every((x) => Number.isSafeInteger(x) && x > 0) ? [...new Set(v)] : undefined),
};
function create({ store, admins = [], only = false }) {
  const row = store.one("SELECT v FROM kv WHERE k = 'settings'"); let own = row ? JSON.parse(row.v) : {}, cur;
  const mix = () => { cur = { ...BASE, ...own }; if (only || !cur.admins.length) cur.admins = admins; }; mix();
  return {
    get: () => cur,
    check(part) { const o = {}; for (const [k, v] of Object.entries(part || {})) { const x = Object.hasOwn(CHECK, k) ? CHECK[k](v) : undefined; if (x === undefined) return { bad: k }; o[k] = x; } return { part: o }; },
    set(part) {
      const c = this.check(part); if (c.bad) return c; if (only && c.part.admins) return { bad: 'admins' }; const next = { ...own, ...c.part };
      store.run("INSERT INTO kv (k, v) VALUES ('settings', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify(next)); own = next; mix(); return { ok: true };
    },
  };
}
module.exports = { create, BASE, DIRECT, DESIGNS, SUPPLY };
