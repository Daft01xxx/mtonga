'use strict';
const http = require('node:http'), crypto = require('node:crypto');
const { beginCell, storeStateInit } = require('@ton/core'), { keyPairFromSeed, sign } = require('@ton/crypto'), { WalletContractV5R1 } = require('@ton/ton');
const S = require('../server'), A = require('../auth');
const TOKEN = '1:СЕКРЕТ', URL_ = 'https://mtonga.tonclub.club', SUPPLY = 1_000_000_000n * require('../chain').UNIT;

async function telegram() {
  const seen = [], queue = [], bad = new Map(), faces = new Map(); let hookAt = '', id = 0, wake = () => {};
  const srv = http.createServer((q, s) => { const c = []; q.on('data', (x) => c.push(x)); q.on('end', async () => {
    const m = q.url.split('/').pop(), b = JSON.parse(Buffer.concat(c).toString() || '{}'), out = (o) => { if (!s.destroyed) s.end(JSON.stringify(o)); };
    if (m === 'getUpdates') { if (!queue.length) await new Promise((ok) => { wake = ok; setTimeout(ok, 500).unref(); }); return out({ ok: true, result: queue.splice(0) }); }
    if (m === 'getUserProfilePhotos') { seen.push([m, b, q.headers]); const f = faces.get(b.user_id); if (f === 'сбой') return s.destroy(); if (f === 'ключ') return out({ ok: false, error_code: 401, description: 'Unauthorized' }); if (f && f.wait) await new Promise((ok) => setTimeout(ok, f.wait)); return out({ ok: true, result: { total_count: f ? 1 : 0, photos: f ? [[160, 320, 640].map((w) => ({ file_id: `${b.user_id}:${w}`, file_unique_id: `${f.id}-${w}`, width: w, height: w }))] : [] } }); }
    if (m === 'getFile') { seen.push([m, b, q.headers]); return out({ ok: true, result: { file_path: `photos/file_${b.file_id.replace(':', '_')}.jpg` } }); }
    if (q.url.startsWith('/file/')) { seen.push(['file', q.url, q.headers]); const f = faces.get(Number(/file_(\d+)_/.exec(q.url)[1])); return s.end(f.jpg); }
    if (m === 'setWebhook') hookAt = b.url; seen.push([m, b, q.headers]); const e = /^send(Rich)?Message$/.test(m) && (bad.get(b.chat_id) || []).shift(); if (e) return out({ ok: false, ...e });
    out({ ok: true, result: m === 'getWebhookInfo' ? { url: hookAt } : m === 'getChatMenuButton' ? { type: 'web_app', web_app: { url: 'https://старый' } } : m === 'getMe' ? { id: 1, is_bot: true, username: 'mtonga_test_bot' } : { message_id: seen.length } });
  }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const push = (u) => { queue.push({ update_id: ++id, ...u }); wake(); };
  const man = (n, l = 'ru', o = {}) => ({ id: n, is_bot: false, first_name: `Человек ${n}`, username: `user${n}`, language_code: l, ...o });
  return {
    api: `http://127.0.0.1:${srv.address().port}`, seen, bad, faces, push, man,
    to: (n) => seen.filter(([m, b]) => /^send(Rich)?Message$/.test(m) && b.chat_id === n).map((x) => x[1]), edits: () => seen.filter((x) => x[0] === 'editMessageText').map((x) => x[1]),
    say: (n, text, o = {}, from = {}) => push({ message: { message_id: 1, chat: { id: n, type: 'private' }, from: man(n, from.language_code, from), text, ...o } }),
    press: (n, data) => push({ callback_query: { id: 'c', from: man(n), data, message: { message_id: 7, chat: { id: n, type: 'private' } } } }),
    stop: () => { srv.closeAllConnections(); srv.close(); },
  };
}
async function till(fn, ms = 4000) { const to = Date.now() + ms; for (;;) { const r = fn(); if (r) return r; if (Date.now() > to) throw new Error(`не дождались: ${fn}`); await new Promise((ok) => setTimeout(ok, 10)); } }

async function up({ bot = true, admins = [1], over = {}, hush = false, hook = false, boss = '', web = '' } = {}) {
  const tg = bot ? await telegram() : null, clock = { t: 1_900_000_000 }, logs = [], share = new Map(), asked = [], net = { slow: 0 };
  const quiet = async () => { throw new Error('в проверке сети нет'); };
  const app = S.create({ port: 0, data: ':memory:', url: URL_, botToken: bot ? TOKEN : '', botQuiet: hush, botHook: hook, adminToken: boss, tgApi: tg ? tg.api : 'http://127.0.0.1:9', tgWeb: web || 'http://127.0.0.1:9', admins, dev: false }, { now: () => clock.t, quiet: true, log: (x) => logs.push(x), fetch: quiet, net: { last: quiet, account: quiet, txs: quiet, run: quiet, send: quiet, close() {} }, ...over });
  app.ctx.chain = { holding: async (raw, o = {}) => { asked.push([raw, !!o.fresh]); if (net.slow) await new Promise((ok) => setTimeout(ok, net.slow)); const p = share.get(raw) ?? 0; if (p === 'сбой') throw new Error('сеть'); if (p === 'молчит') return new Promise(() => {}); const units = typeof p === 'bigint' ? p : SUPPLY * BigInt(Math.round(p * 1e4)) / 1_000_000n; return { units, supply: SUPPLY, percent: Number(units * 100_000_000n / SUPPLY) / 1e6, at: clock.t }; }, supply: async () => SUPPLY, whole: (u) => Number(u / require('../chain').UNIT), seen: () => clock.t, blind: () => false, health: () => ({ ok: true }) };
  const port = await app.start(); if (bot) await till(() => app.ctx.bot.name);
  let ip = 0;
  function guest(at) {
    const jar = new Map(), cookie = () => [...jar].map((x) => x.join('=')).join('; '), g = { ip: `10.0.${ip >> 8}.${++ip & 255}`, set: [] };
    const ask = async (method, path, body, headers = {}) => { const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'x-real-ip': at || g.ip, 'x-mt': '1', ...(jar.size ? { cookie: cookie() } : {}), ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) }); g.set = r.headers.getSetCookie(); for (const c of g.set) { const [, k, v] = /^([^=]+)=([^;]*)/.exec(c); jar.set(k, v); } return { code: r.status, ...(await r.json()) }; };
    return Object.assign(g, { get: (p, h) => ask('GET', p, null, h), post: (p, b, h) => ask('POST', p, b, h), jar, cookie, steal: (x) => { for (const [k, v] of x.jar) jar.set(k, v); } });
  }
  const link = (m) => { const [hash, token] = m.reply_markup.inline_keyboard[0][0].url.split('#')[1].split('.'); return { hash, token }; };
  async function login(g, n) { const b = await g.post('/api/tg/begin', { admin: true }), was = tg.to(n).length; tg.say(n, `/start in_${b.code}`); if (app.ctx.settings.get().admins.includes(n)) { const m = await till(() => tg.to(n)[was]); await g.post('/api/tg/answer', { ...link(m), num: b.num }); return g.get(`/api/tg/poll?code=${b.code}`); } const m = await till(() => tg.to(n).find((x) => x.reply_markup && JSON.stringify(x.reply_markup).includes(`:${b.num}"`) && !x.used)); m.used = true; tg.press(n, m.reply_markup.inline_keyboard[0].find((k) => k.text === String(b.num)).callback_data); await till(() => app.ctx.store.one("SELECT 1 FROM confirms WHERE state = 'ok'")); return g.get(`/api/tg/poll?code=${b.code}`); }
  async function connect(g, seed, percent, tied = false) { const { payload } = await g.post('/api/wallet/nonce'), p = proof({ seed, payload, ts: clock.t }); if (percent !== undefined) share.set(p.raw, percent); await g.post('/api/wallet/proof', p.body); if (tied) tie(p.raw, 900 + seed); return p.raw; }
  const tie = (raw, id = 900, user = `user${id}`) => app.ctx.store.run('UPDATE sessions SET tg_id = ?, tg_name = ?, tg_user = ?, tg_at = ? WHERE wallet = ?', id, `Человек ${id}`, user, clock.t, raw);
  return { app, tg, tie, clock, logs, share, asked, net, guest, link, login, connect, store: app.ctx.store, stop: async () => { await app.stop(); if (tg) tg.stop(); } };
}

function proof({ seed = 1, domain = 'mtonga.tonclub.club', ts, payload, key, addr, network = '-239' }) {
  const kp = keyPairFromSeed(Buffer.alloc(32, seed)), w = WalletContractV5R1.create({ workchain: 0, publicKey: kp.publicKey }), address = addr || w.address, h = A.proofHash({ address, domain, timestamp: ts, payload });
  return { raw: w.address.toRawString(), body: { address: address.toRawString(), network, public_key: kp.publicKey.toString('hex'), stateInit: beginCell().store(storeStateInit(w.init)).endCell().toBoc().toString('base64'), proof: { timestamp: ts, domain: { lengthBytes: Buffer.byteLength(domain), value: domain }, payload, signature: sign(h, (key ? keyPairFromSeed(Buffer.alloc(32, key)) : kp).secretKey).toString('base64') } } };
}
function init(user, at, token = TOKEN) { const q = new URLSearchParams({ auth_date: String(at), user: JSON.stringify(user) }), s = [...q].map(([k, v]) => `${k}=${v}`).sort().join('\n'), k = crypto.createHmac('sha256', 'WebAppData').update(token).digest(); q.set('hash', crypto.createHmac('sha256', k).update(s).digest('hex')); return q.toString(); }
module.exports = { up, till, proof, init, TOKEN, URL_ };
