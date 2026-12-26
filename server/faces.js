'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const DAY = 86400, AGAIN = 3600, KEY = /^[0-9a-f]{32}$/, SIZE = 1024 * 1024, CDN = /(^|\.)(telesco\.pe|cdn-telegram\.org|telegram-cdn\.org|telegram\.org)$/;

function create(ctx) {
  const { cf, store, now, log, Oops, crypto } = ctx; let dir = '';
  const home = () => { if (!dir) { dir = cf.data === ':memory:' ? fs.mkdtempSync(path.join(os.tmpdir(), 'mt-faces-')) : path.join(cf.data, 'faces'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); } return dir; };
  const byId = (id) => store.one('SELECT * FROM cards WHERE id = ?', id), url = (c) => (c.face ? `/api/face/${c.face}` : ''), file = (c) => (c.face ? path.join(home(), c.face) : '');
  const drop = (key) => { if (KEY.test(key || '')) fs.promises.unlink(path.join(home(), key)).catch(() => {}); };
  const whole = (c) => { try { return fs.statSync(file(c)).size > 0; } catch (_) { return false; } };

  const last = new Map(), press = (id) => { if (last.size > 20_000) last.clear(); const n = (last.get(id) || 0) + 1; last.set(id, n); return n; };
  const named = (tg) => { const r = store.one('SELECT tg_user FROM sessions WHERE tg_id = ? AND tg_user IS NOT NULL ORDER BY tg_at DESC LIMIT 1', tg); return r && /^\w{4,32}$/.test(r.tg_user) ? r.tg_user : ''; };
  async function open(user) {
    const base = new URL(cf.tgWeb), end = AbortSignal.timeout(12_000), bad = (c) => Object.assign(new Error('фото не скачалось'), { code: c });
    const r = await fetch(`${base.origin}/i/userpic/320/${user}.jpg`, { redirect: 'manual', signal: end }); let pic = r; if (r.status === 404) return null;
    if (r.status > 299 && r.status < 400) { const u = new URL(r.headers.get('location') || '', base); if (u.origin !== base.origin && !(u.protocol === 'https:' && !u.port && CDN.test(u.hostname))) throw bad('адрес'); pic = await fetch(u, { redirect: 'error', signal: end }); }
    if (!pic.ok || Number(pic.headers.get('content-length')) > SIZE) throw bad(pic.status); const jpg = Buffer.from(await pic.arrayBuffer());
    if (jpg.length > SIZE || jpg.length < 100 || jpg[0] !== 0xff || jpg[1] !== 0xd8 || jpg[2] !== 0xff) throw bad('не фото'); return { id: `web-${crypto.createHash('sha256').update(jpg).digest('hex').slice(0, 32)}`, jpg };
  }
  const can = (tg) => !!(ctx.bot && ctx.bot.name) || !!named(tg);
  async function take(tg, was) {
    let err = null; if (ctx.bot && ctx.bot.name) try { return await ctx.bot.photo(tg); } catch (e) { if (e.code !== 401) throw e; err = e; }
    const user = named(tg); if (!user) throw err || Object.assign(new Error('бота нет'), { code: 'бот' }); const p = await open(user);
    if (!p && was) throw Object.assign(new Error('имя не найдено'), { code: 'имя' }); return p;
  }

  async function put(id, tg, was) {
    const n = was ? last.get(id) || 0 : press(id), late = (x) => !x || (last.get(id) || 0) !== n || (was && (x.face !== was.face || x.face_tg !== tg)); const p = await take(tg, was), c = byId(id); if (late(c)) return true; if (!p) return false;
    if (c.face && c.face_tg === tg && c.face_id === p.id && whole(c)) { store.run('UPDATE cards SET face_at = ? WHERE id = ?', now(), id); return true; }
    const key = crypto.randomBytes(16).toString('hex'); await fs.promises.writeFile(path.join(home(), key), p.jpg, { flag: 'wx', mode: 0o600 });
    const old = store.tx(() => { const x = byId(id); if (late(x)) return key; store.run('UPDATE cards SET face = ?, face_id = ?, face_tg = ?, face_at = ? WHERE id = ?', key, p.id, tg, now(), id); return x.face; }); drop(old); return true;
  }
  function off(id) { press(id); const old = store.tx(() => { const x = byId(id); store.run('UPDATE cards SET face = NULL, face_id = NULL, face_tg = NULL, face_at = NULL WHERE id = ?', id); return x && x.face; }); drop(old); }

  const tried = new Map();
  function renew(c) {
    if (!c || !c.face_tg || !can(c.face_tg) || now() - (c.face_at || 0) < DAY || now() - (tried.get(c.id) || 0) < AGAIN) return; if (tried.size > 5000) tried.clear(); tried.set(c.id, now());
    put(c.id, c.face_tg, c).then((ok) => { const x = byId(c.id); if (!ok && x && x.face === c.face) off(c.id); }).catch((e) => log(`аватарка: ${e.code || e.name || 'сбой'}`));
  }

  async function show(q) {
    const none = () => new Oops(404, 'none', 'Нет такой картинки.', 'No such picture.'); if (!KEY.test(q.params.key)) throw none();
    let b; try { b = await fs.promises.readFile(path.join(home(), q.params.key)); } catch (_) { throw none(); }
    q.res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': b.length, 'cache-control': 'private, max-age=604800, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }); q.res.end(q.req.method === 'HEAD' ? undefined : b);
  }
  const at = (u) => { const k = String(u || '').split('/').pop(); return KEY.test(k) ? path.join(home(), k) : ''; };
  return { url, path: at, can, put, off, renew, routes: { 'GET /api/face/:key': show } };
}
module.exports = { create };
