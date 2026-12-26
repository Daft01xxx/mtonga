'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const DAY = 86400, AGAIN = 3600, KEY = /^[0-9a-f]{32}$/;

function create(ctx) {
  const { cf, store, now, log, Oops, crypto } = ctx; let dir = '';
  const home = () => { if (!dir) { dir = cf.data === ':memory:' ? fs.mkdtempSync(path.join(os.tmpdir(), 'mt-faces-')) : path.join(cf.data, 'faces'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); } return dir; };
  const byId = (id) => store.one('SELECT * FROM cards WHERE id = ?', id), url = (c) => (c.face ? `/api/face/${c.face}` : ''), file = (c) => (c.face ? path.join(home(), c.face) : '');
  const drop = (key) => { if (KEY.test(key || '')) fs.promises.unlink(path.join(home(), key)).catch(() => {}); };
  const whole = (c) => { try { return fs.statSync(file(c)).size > 0; } catch (_) { return false; } };

  const last = new Map(), press = (id) => { if (last.size > 20_000) last.clear(); const n = (last.get(id) || 0) + 1; last.set(id, n); return n; };
  async function put(id, tg, was) {
    const n = was ? last.get(id) || 0 : press(id), late = (x) => !x || (last.get(id) || 0) !== n || (was && (x.face !== was.face || x.face_tg !== tg)); const p = await ctx.bot.photo(tg), c = byId(id); if (late(c)) return true; if (!p) return false;
    if (c.face && c.face_tg === tg && c.face_id === p.id && whole(c)) { store.run('UPDATE cards SET face_at = ? WHERE id = ?', now(), id); return true; }
    const key = crypto.randomBytes(16).toString('hex'); await fs.promises.writeFile(path.join(home(), key), p.jpg, { flag: 'wx', mode: 0o600 });
    const old = store.tx(() => { const x = byId(id); if (late(x)) return key; store.run('UPDATE cards SET face = ?, face_id = ?, face_tg = ?, face_at = ? WHERE id = ?', key, p.id, tg, now(), id); return x.face; }); drop(old); return true;
  }
  function off(id) { press(id); const old = store.tx(() => { const x = byId(id); store.run('UPDATE cards SET face = NULL, face_id = NULL, face_tg = NULL, face_at = NULL WHERE id = ?', id); return x && x.face; }); drop(old); }

  const tried = new Map();
  function renew(c) {
    if (!c || !c.face || !ctx.bot || !ctx.bot.name || now() - c.face_at < DAY || now() - (tried.get(c.id) || 0) < AGAIN) return; if (tried.size > 5000) tried.clear(); tried.set(c.id, now());
    put(c.id, c.face_tg, c).then((ok) => { const x = byId(c.id); if (!ok && x && x.face === c.face) off(c.id); }).catch((e) => log(`аватарка: ${e.code || e.name || 'сбой'}`));
  }

  async function show(q) {
    const none = () => new Oops(404, 'none', 'Нет такой картинки.', 'No such picture.'); if (!KEY.test(q.params.key)) throw none();
    let b; try { b = await fs.promises.readFile(path.join(home(), q.params.key)); } catch (_) { throw none(); }
    q.res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': b.length, 'cache-control': 'private, max-age=604800, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" }); q.res.end(q.req.method === 'HEAD' ? undefined : b);
  }
  const at = (u) => { const k = String(u || '').split('/').pop(); return KEY.test(k) ? path.join(home(), k) : ''; };
  return { url, path: at, put, off, renew, routes: { 'GET /api/face/:key': show } };
}
module.exports = { create };
