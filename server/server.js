'use strict';
require('node:net').setDefaultAutoSelectFamily(false); require('node:dns').setDefaultResultOrder('ipv4first');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const Store = require('./store.js'), Settings = require('./settings.js'), Auth = require('./auth.js');
const PARTS = ['chain', 'rates', 'account', 'bot', 'faces', 'cards', 'shop', 'old', 'feed', 'live', 'admin'];

class Oops extends Error { constructor(status, code, ru, en, more) { super(code); this.status = status; this.code = code; this.ru = ru; this.en = en || ru; this.more = more; } }
const LIMIT = { GET: [600, 60], POST: [120, 60] };
const BODY = 64 * 1024, DRAIN = 8 * 1024 * 1024;
const DAY = 86400;

function near(ip) {
  const v = String(ip || '').toLowerCase().replace(/%.*$/, ''), m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v); if (m) return m[1]; if (!v.includes(':')) return v;
  const [a, b] = v.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : [], all = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r];
  return `${all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

function conf(env = process.env) {
  const secret = (f) => { try { return f ? fs.readFileSync(f, 'utf8').trim() : ''; } catch (_) { return ''; } };
  return {
    port: Number(env.MT_PORT) || 8150, data: env.MT_DATA || path.join(__dirname, 'data'), url: (env.MT_URL || 'https://mtonga.tonclub.club').replace(/\/$/, ''),
    botToken: secret(env.MT_BOT_TOKEN_FILE), botQuiet: env.MT_BOT_QUIET === '1', botHook: env.MT_BOT_HOOK === '1',
    adminToken: secret(env.MT_ADMIN_BOT_TOKEN_FILE), tgApi: env.MT_TG_API || 'https://api.telegram.org', tgWeb: env.MT_TG_WEB || 'https://t.me', main: (env.MT_MAIN || '').replace(/\/$/, ''),
    admins: String(env.MT_ADMINS || '').split(',').map((x) => Number(x.trim())).filter((x) => Number.isSafeInteger(x) && x > 0), adminsOnly: env.MT_ADMINS_ONLY === '1',
    dev: env.MT_DEV === '1' && env.NODE_ENV !== 'production',
  };
}

function create(cf, over = {}) {
  if (cf.data !== ':memory:') fs.mkdirSync(cf.data, { recursive: true });
  const store = over.store || Store.open(cf.data === ':memory:' ? ':memory:' : path.join(cf.data, 'mtonga.db'));
  const now = over.now || (() => Math.floor(Date.now() / 1000)), log = over.log || ((t) => console.log(t));
  const settings = Settings.create({ store, admins: cf.admins, only: cf.adminsOnly });
  if (String(settings.get().admins) !== String(cf.admins)) log(`админы взяты из базы (${settings.get().admins.join(', ')}), а не из MT_ADMINS; вернуть список службы — MT_ADMINS_ONLY=1`);
  const ctx = { cf, store, settings, now, log, Oops, auth: Auth, crypto, over, near };
  store.run("INSERT OR IGNORE INTO kv (k, v) VALUES ('server.key', ?)", crypto.randomBytes(32).toString('hex')); const own = Buffer.from(store.one("SELECT v FROM kv WHERE k = 'server.key'").v, 'hex');
  ctx.seal = (t) => crypto.createHmac('sha256', own).update(t).digest('hex').slice(0, 32);
  ctx.isAdmin = (s) => !!(s && s.tg_id && !s.tg_app && now() - s.tg_at < 14 * 86400 && settings.get().admins.includes(s.tg_id));
  ctx.audit = (s, what, data = {}) => store.run('INSERT INTO audit (at, tg_id, what, data) VALUES (?, ?, ?, ?)', now(), s ? s.tg_id : null, what, JSON.stringify(data));
  const routes = [], parts = [];
  for (const name of PARTS) {
    if (!fs.existsSync(path.join(__dirname, `${name}.js`))) { log(`нет части ${name}`); continue; }
    const p = require(`./${name}.js`).create(ctx); ctx[name] = p; parts.push(p);
    for (const [k, fn] of Object.entries(p.routes || {})) { const [method, pt] = k.split(' '), names = []; routes.push({ method, fn, names, re: new RegExp(`^${pt.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; })}$`), raw: fn.raw, limit: fn.limit, admin: pt.startsWith('/api/admin/') }); }
  }
  if (cf.dev) { const d = require('./dev.js').create(ctx); for (const [k, fn] of Object.entries(d.routes)) { const [method, pt] = k.split(' '); routes.push({ method, fn, names: [], re: new RegExp(`^${pt}$`) }); } }

  const secure = cf.url.startsWith('https:'), pre = secure ? '__Host-' : '', LIVE = 90;
  const cookieOf = (req, name) => { for (const x of String(req.headers.cookie || '').split(/;\s*/)) if (x.startsWith(`${pre}${name}=`)) return x.slice(pre.length + name.length + 1); return ''; };
  function setCookie(res, name, value, days) {
    const old = [].concat(res.getHeader('set-cookie') || []).filter((x) => !x.startsWith(`${pre}${name}=`));
    res.setHeader('set-cookie', [...old, `${pre}${name}=${value}; Path=/; HttpOnly; Max-Age=${days * DAY}; ${secure ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax'}`]);
  }
  function session(req, res) {
    const key = cookieOf(req, 'mt'), t = now();
    if (Auth.okToken(key)) { const s = store.one('SELECT * FROM sessions WHERE id = ?', Auth.tokenHash(key)); if (s) { if (t - s.seen_at > 600) { store.run('UPDATE sessions SET seen_at = ? WHERE id = ?', t, s.id); setCookie(res, 'mt', key, LIVE); } return { ...s }; } }
    return blank(res);
  }
  function blank(res) {
    const t = now();
    return { id: null, wallet: null, tg_id: null, make() {
      const token = Auth.newToken(), id = Auth.tokenHash(token); store.run('INSERT INTO sessions (id, created_at, seen_at) VALUES (?, ?, ?)', id, t, t);
      setCookie(res, 'mt', token, LIVE); Object.assign(this, store.one('SELECT * FROM sessions WHERE id = ?', id)); delete this.make; return this; } };
  }
  function turn(s, res) {
    const token = Auth.newToken(), id = Auth.tokenHash(token);
    store.tx(() => { store.run('UPDATE sessions SET id = ?, seen_at = ? WHERE id = ?', id, now(), s.id); store.run('UPDATE orders SET session = ? WHERE session = ?', id, s.id); store.run('UPDATE confirms SET session = ? WHERE session = ?', id, s.id); });
    s.id = id; setCookie(res, 'mt', token, LIVE); return s;
  }

  const seen = new Map(); setInterval(() => { const t = now(); for (const [k, v] of seen) if (v.to <= t) seen.delete(k); }, 60_000).unref();
  function tooMany(key, [n, sec]) {
    const t = now(); let v = seen.get(key);
    if (!v || v.to <= t) { if (seen.size >= 50_000) { let i = 5000; for (const k of seen.keys()) { seen.delete(k); if (!--i) break; } } seen.delete(key); seen.set(key, v = { n: 0, to: t + sec }); }
    return ++v.n > n;
  }
  ctx.often = tooMany;

  const read = (req, max) => new Promise((ok, no) => {
    const a = [], big = () => no(new Oops(413, 'big', 'Слишком большой запрос.', 'Request is too large.')); let n = 0; if (Number(req.headers['content-length']) > DRAIN) return big();
    req.on('data', (c) => { n += c.length; if (n <= max) a.push(c); else { a.length = 0; if (n > DRAIN) big(); } }); req.on('end', () => (n > max ? big() : ok(Buffer.concat(a)))); req.on('error', no);
  });

  async function handle(req, res) {
    const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || ''), home = near(ip); let where = '?';
    const send = (code, o) => { if (res.headersSent) return; const b = Buffer.from(JSON.stringify(o)); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': b.length, ...(code === 413 ? { connection: 'close' } : {}) }); res.end(req.method === 'HEAD' ? undefined : b); };
    try {
      const cut = req.url.indexOf('?'); where = cut < 0 ? req.url : req.url.slice(0, cut);
      const m = routes.filter((r) => r.re.test(where)); if (!m.length) throw new Oops(404, 'none', 'Нет такого адреса.', 'Not found.');
      const r = m.find((x) => x.method === req.method); if (!r) throw new Oops(405, 'method', 'Так нельзя.', 'Method not allowed.');
      if (r.fn.open) { const b = await read(req, BODY); let body = null; try { body = JSON.parse(b.toString('utf8')); } catch (_) { } if (!body || typeof body !== 'object') throw new Oops(400, 'json', 'Не разобрать запрос.', 'Bad request.'); return send(200, await r.fn({ req, res, ip, body })); }
      if (tooMany(`${req.method}|${home}`, LIMIT[req.method] || LIMIT.POST) || (r.limit && tooMany(`${r.re}|${home}`, r.limit))) throw new Oops(429, 'often', 'Слишком часто. Подождите минуту.', 'Too many requests. Wait a minute.');
      if (req.method !== 'GET' && (req.headers['x-mt'] !== '1' || (req.headers.origin && req.headers.origin !== cf.url && !cf.dev))) throw new Oops(403, 'origin', 'Запрос не с нашего сайта.', 'Foreign request.');
      const s = session(req, res); if (r.admin && !ctx.isAdmin(s)) throw new Oops(s.tg_id ? 403 : 401, 'admin', 'Войдите как администратор.', 'Sign in as an admin.');
      const q = { req, res, ip, s, query: Object.fromEntries(new URLSearchParams(cut < 0 ? '' : req.url.slice(cut + 1))), params: {}, body: {}, turn: () => turn(q.s, res), clean: () => { q.s = blank(res).make(); return q.s; }, cookie: (name) => cookieOf(req, name), setCookie: (name, value, days) => setCookie(res, name, value, days) };
      const g = r.re.exec(where); r.names.forEach((n, i) => { try { q.params[n] = decodeURIComponent(g[i + 1]); } catch (_) { throw new Oops(404, 'none', 'Нет такого адреса.', 'Not found.'); } });
      if (req.method !== 'GET') { const b = await read(req, r.raw || BODY); if (r.raw) q.raw = b; else if (b.length) { try { q.body = JSON.parse(b.toString('utf8')); } catch (_) { throw new Oops(400, 'json', 'Не разобрать запрос.', 'Bad request.'); } if (!q.body || typeof q.body !== 'object' || Array.isArray(q.body)) throw new Oops(400, 'json', 'Не разобрать запрос.', 'Bad request.'); } }
      const o = await r.fn(q); if (o !== undefined) send(200, o);
    } catch (e) {
      if (e instanceof Oops) return send(e.status, { error: e.code, ru: e.ru, en: e.en, ...e.more });
      log(`сбой ${req.method} ${where}: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e}`); send(500, { error: 'crash', ru: 'Что-то сломалось. Попробуйте ещё раз.', en: 'Something went wrong. Try again.' });
    }
  }
  const server = http.createServer((req, res) => { handle(req, res).catch((e) => { log(`сбой ответа: ${e && e.message}`); res.destroy(); }); }); server.requestTimeout = 30_000; server.headersTimeout = 15_000;

  function tidy() {
    const t = now(); store.run('DELETE FROM sessions WHERE (seen_at < ? AND wallet IS NULL AND tg_id IS NULL AND id NOT IN (SELECT session FROM orders)) OR seen_at < ?', t - 7 * DAY, t - LIVE * DAY); store.run('DELETE FROM confirms WHERE until < ?', t - DAY); store.run('UPDATE orders SET ip = NULL WHERE ip IS NOT NULL AND created_at < ?', t - 2 * DAY); store.run('DELETE FROM invites WHERE until < ? AND used IS NULL', t - DAY);
    if (cf.data === ':memory:') return; const d = path.join(cf.data, 'copies'), f = path.join(d, `mtonga-${new Date(t * 1000).toISOString().slice(0, 13)}.db`), w = `${f}.tmp`; fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    if (fs.existsSync(f)) return; fs.rmSync(w, { force: true }); store.db.exec(`VACUUM INTO '${w.replace(/'/g, "''")}'`); fs.renameSync(w, f);
    const all = fs.readdirSync(d).filter((x) => /^mtonga-\d{4}-\d\d-\d\d(T\d\d)?\.db$/.test(x)).sort(), keep = new Set([...all.slice(-48), ...[...new Map(all.map((x) => [x.slice(7, 17), x])).values()].slice(-14)]); for (const x of all) if (!keep.has(x)) fs.unlinkSync(path.join(d, x));
  }
  let timer = null;
  return {
    ctx, server, handle,
    async start() { await new Promise((ok) => server.listen(cf.port, '127.0.0.1', ok)); for (const p of parts) if (p.start) p.start(); if (!over.quiet) { const go = () => { try { tidy(); } catch (e) { log(`уборка: ${e.message}`); } }; go(); timer = setInterval(go, 3600_000); } log(`MTONGA слушает ${server.address().port}${cf.dev ? ', проба' : ''}`); return server.address().port; },
    async stop() { clearInterval(timer); for (const p of parts) if (p.stop) await p.stop(); server.closeAllConnections(); await new Promise((ok) => server.close(ok)); store.close(); },
  };
}
module.exports = { create, conf, Oops, near };
if (require.main === module) { const a = create(conf()); a.start().catch((e) => { console.error(e.message); process.exit(1); }); for (const x of ['SIGTERM', 'SIGINT']) process.on(x, () => a.stop().then(() => process.exit(0))); }
