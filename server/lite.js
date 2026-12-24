'use strict';
const fs = require('node:fs'), path = require('node:path');
const { Address, Cell, loadTransaction, serializeTuple, parseTuple } = require('@ton/core');
const { LiteClient, LiteSingleEngine } = require('ton-lite-client');
const LAG_S = 60, TIMEOUT = 6000, TRIES = 5;
const host = (n) => { const u = n >>> 0; return [u >>> 24, (u >> 16) & 255, (u >> 8) & 255, u & 255].join('.'); };
const small = () => { const m = new Map(); return { get: (k) => m.get(k), set: (k, v) => { if (m.size >= 24 && !m.has(k)) m.delete(m.keys().next().value); m.set(k, v); }, delete: (k) => m.delete(k), clear: () => m.clear() }; };

function create({ file = path.join(__dirname, 'liteservers.json'), now = () => Math.floor(Date.now() / 1000), log = () => {} } = {}) {
  const servers = JSON.parse(fs.readFileSync(file, 'utf8')).liteservers.map((s) => ({ s, bad: 0 })); let k = Math.floor(Math.random() * servers.length), closed = false;
  async function open(x) {
    if (!x.c) { x.e = new LiteSingleEngine({ host: `tcp://${host(x.s.ip)}:${x.s.port}`, publicKey: Buffer.from(x.s.id.key, 'base64') }); x.e.on('error', () => {}); x.c = new LiteClient({ engine: x.e, cacheMap: small }); }
    if (!x.e.isReady()) { const e = x.e; await new Promise((ok, no) => { e.once('ready', ok); e.once('close', () => no(new Error('лайт-сервер закрыл связь'))); }); }
    return x.c;
  }
  const drop = (x) => { x.bad = Date.now() + 120_000; try { if (x.e) x.e.close(); } catch (_) { } x.e = x.c = null; };
  async function call(fn) {
    let err = null;
    for (let i = 0; i < TRIES && !closed; i++) {
      for (let j = 0; j < servers.length && servers[k].bad > Date.now(); j++) k = (k + 1) % servers.length;
      const x = servers[k];
      let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('лайт-сервер молчит')), TIMEOUT); });
      try { return await Promise.race([open(x).then(fn), late]); }
      catch (e) { err = e; if (e.final) throw e; drop(x); k = (k + 1) % servers.length; }
      finally { clearTimeout(timer); }
    }
    throw err || new Error('нет лайт-серверов');
  }
  const q = { timeout: TIMEOUT };
  return {
    last: () => call(async (c) => {
      const r = await c.getMasterchainInfoExt(q); if (now() - r.lastUtime > LAG_S) throw new Error(`лайт-сервер отстал на ${now() - r.lastUtime} с`);
      return { id: r.last, utime: r.lastUtime };
    }),
    account: (b, a) => call(async (c) => {
      const r = await c.getAccountState(Address.parse(a), b.id), st = r.state && r.state.storage.state;
      return { active: !!st && st.type === 'active', balance: r.balance.coins, code: st && st.type === 'active' ? st.state.code : null, data: st && st.type === 'active' ? st.state.data : null, lt: r.lastTx ? String(r.lastTx.lt) : '0', hash: r.lastTx ? r.lastTx.hash.toString(16).padStart(64, '0') : null };
    }),
    txs: (a, lt, hash, n = 16) => call(async (c) => {
      const r = await c.getAccountTransactions(Address.parse(a), String(lt), Buffer.from(hash, 'hex'), n, q);
      const list = Cell.fromBoc(r.transactions).map((x) => ({ ...loadTransaction(x.beginParse()), id: x.hash().toString('hex') }));
      if (!list.length || list[0].id !== hash) throw new Error('не та история счёта');
      for (let i = 1; i < list.length; i++) if (list[i].id !== list[i - 1].prevTransactionHash.toString(16).padStart(64, '0')) throw new Error('история счёта с дырой');
      return list;
    }),
    run: (b, a, method, args = []) => call(async (c) => {
      const r = await c.runMethod(Address.parse(a), method, serializeTuple(args).toBoc(), b.id, q);
      if (r.exitCode !== 0 && r.exitCode !== 1) throw Object.assign(new Error(`${method}: код ${r.exitCode}`), { final: true });
      return parseTuple(Cell.fromBase64(r.result));
    }),
    async send(boc) {
      const raw = Buffer.from(boc, 'base64'), use = servers.filter((x) => x.bad <= Date.now()).slice(0, 4);
      if (!use.length) throw new Error('нет лайт-серверов');
      let timer; const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('отправка без ответа')), TIMEOUT); });
      try { await Promise.race([Promise.any(use.map((x) => open(x).then((c) => c.sendMessage(raw)))), late]); } catch (e) { throw e.errors ? e.errors[0] : e; } finally { clearTimeout(timer); }
    },
    close: () => { closed = true; for (const x of servers) try { if (x.e) x.e.close(); } catch (_) { } }, log,
  };
}
module.exports = { create };
