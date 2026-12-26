'use strict';
const crypto = require('node:crypto');
const Menu = require('./menu.js');
const LIVE = 300, ACK = 12 * 3600;
const LETTERS = { mine: [6, 600], one: [3, 600], all: [12, 600] }, SHUT = 3600;
const KEEP = 2 * 86400;
const PHOTO = 1024 * 1024;
const HOUR = 60, LOUD = 10;
const T = {
  ru: {
    login: '<b>Вход на сайт MTONGA</b>\nНажмите число, которое сейчас видите на сайте. Если входите не вы, жмите «Это не я».', not: 'Это не я',
    ok: 'Готово, вы вошли. Возвращайтесь на сайт.', bad: 'Число не то, вход отменён. На сайте можно начать заново.', no: 'Отменили. По этой ссылке никто не войдёт.',
    late: 'Эта ссылка входа уже не работает. Нажмите «Войти» на сайте ещё раз.', gone: 'Уже не действует',
    got: 'Приняли, ответим здесь.', words: 'Пока читаем только текст. Опишите словами, пожалуйста.', site: 'Отсюда человеку ничего не уйдёт. Ответьте ему на сайте.',
  },
  en: {
    login: '<b>MTONGA sign-in</b>\nTap the number you see on the site right now. Not you? Tap “Not me”.', not: 'Not me',
    ok: 'Done, you are in. Head back to the site.', bad: 'Wrong number, sign-in cancelled. You can start again on the site.', no: 'Cancelled. Nobody gets in with this link.',
    late: 'This sign-in link no longer works. Tap “Sign in” on the site again.', gone: 'No longer valid',
    got: 'Got it, we will reply here.', words: 'We only read text for now. Please describe it in words.', site: 'Nothing goes to the person from here. Reply on the site.',
  },
};
const words = (from) => T[/^(ru|uk|be|kk|ky|uz)/i.test((from && from.language_code) || '') ? 'ru' : 'en'];
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (t) => String(t ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
const who = (u) => ({ name: clean([u.first_name, u.last_name].filter(Boolean).join(' ')).replace(/\n/g, ' ').slice(0, 64) || 'Без имени', user: /^\w{1,32}$/.test(u.username || '') ? u.username : null });
const browser = (ua) => { const s = String(ua || ''), find = (l) => (l.find(([re]) => re.test(s)) || [])[1]; return [find([[/YaBrowser/, 'Яндекс Браузер'], [/Edg/, 'Edge'], [/OPR/, 'Opera'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]), find([[/iPhone|iPad/, 'iPhone'], [/Android/, 'Android'], [/Mac OS/, 'Mac'], [/Windows/, 'Windows'], [/Linux/, 'Linux']])].filter(Boolean).join(', ') || 'неизвестный браузер'; };
function three(num) {
  const a = [num]; while (a.length < 3) { const n = crypto.randomInt(10, 100); if (!a.includes(n)) a.push(n); }
  for (let i = 2; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a;
}

function create(ctx) {
  const { cf, store, settings, now, log, Oops, auth } = ctx, ctl = new AbortController();
  const quiet = !!cf.botQuiet, boss = cf.adminToken && cf.adminToken !== cf.botToken ? { token: cf.adminToken, name: '' } : null; let on = true, name = '', offset = 0;
  const nap = (sec) => new Promise((ok) => { const end = () => { clearTimeout(t); ctl.signal.removeEventListener('abort', end); ok(); }, t = setTimeout(end, sec * 1000); ctl.signal.addEventListener('abort', end); });

  const UNSENT = new Set(['ETIMEDOUT', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'EAI_AGAIN', 'ENOTFOUND', 'UND_ERR_CONNECT_TIMEOUT']);
  async function call(method, body, token = cf.botToken, tries = 0, end = null) {
    let r; try { r = await fetch(`${cf.tgApi}/bot${token}/${method}`, { method: 'POST', body: JSON.stringify(body || {}), headers: { 'content-type': 'application/json' }, signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(method === 'getUpdates' ? 65_000 : 15_000), ...(end ? [end] : [])]) }); }
    catch (e) { const c = e.cause && e.cause.code; if (!on || method === 'getUpdates' || tries > 1 || !c || (!UNSENT.has(c) && !/^(edit|answer|get|set|delete)/.test(method))) throw e; await nap(0.3 * (tries + 1)); if (!on) throw e; return call(method, body, token, tries + 1, end); }
    const j = await r.json(); if (j.ok) return j.result;
    throw Object.assign(new Error(`${method}: ${j.description}`), { code: j.error_code, after: j.parameters && j.parameters.retry_after });
  }
  const need = () => { if (!name) throw new Oops(503, 'bot', 'Бот ещё не подключён.', 'The bot is not connected yet.'); return name; };
  async function photo(tg) {
    const end = AbortSignal.timeout(18_000); let l; try { l = await call('getUserProfilePhotos', { user_id: tg, limit: 1 }, undefined, 0, end); } catch (e) { if (e.code === 400) return null; throw e; }
    const s = ((l && l.photos && l.photos[0]) || []).slice().sort((a, b) => a.width - b.width), p = s.find((x) => x.width >= 300) || s.at(-1); if (!p) return null;
    const { file_path: f } = await call('getFile', { file_id: p.file_id }, undefined, 0, end), bad = (c) => Object.assign(new Error('фото не скачалось'), { code: c }); if (!/^[\w-]+(\/[\w-]+)*(\.\w+)?$/.test(f || '')) throw bad('путь');
    for (let i = 0; ; i++) {
      let jpg = null, c = 'сеть'; try { const r = await fetch(`${cf.tgApi}/file/bot${cf.botToken}/${f}`, { redirect: 'error', signal: AbortSignal.any([ctl.signal, end, AbortSignal.timeout(8000)]) }); c = r.status; if (r.ok && !(Number(r.headers.get('content-length')) > PHOTO)) jpg = Buffer.from(await r.arrayBuffer()); } catch (_) { }
      if (jpg && jpg.length <= PHOTO && jpg.length > 100 && jpg[0] === 0xff && jpg[1] === 0xd8 && jpg[2] === 0xff) return { id: String(p.file_unique_id), jpg }; if (i > 1 || !on || end.aborted) throw bad(c); await nap(0.3 * (i + 1));
    }
  }
  const keys = (b) => (!b ? undefined : b.inline_keyboard ? b : { inline_keyboard: (Array.isArray(b[0]) ? b : [b].flat().map((x) => [x])).map((r) => r.map(({ app, ...x }) => (app ? { ...x, web_app: { url: cf.url + app } } : x.url && x.url.startsWith('/') ? { ...x, url: cf.url + x.url } : x))) });
  const menu = Menu.create(ctx, { call: (m, b) => call(m, b), lang: (from) => (words(from) === T.ru ? 'ru' : 'en'), esc });

  const deaf = (id) => !!store.one('SELECT 1 AS x FROM kv WHERE k = ?', `bot.deaf.${id}`);
  function hears(id, yes) { if (deaf(id) !== yes) return; if (yes) store.run('DELETE FROM kv WHERE k = ?', `bot.deaf.${id}`); else { store.run("INSERT OR IGNORE INTO kv (k, v) VALUES (?, '1')", `bot.deaf.${id}`); log(`бот: админ …${String(id).slice(-3)} не нажал «Старт», письма ему не доходят`); } }
  async function send(id, html, buttons, admin = false) {
    if (!cf.botToken || !id) return false;
    for (let i = 0; i < 4 && on; i++) {
      try { await call('sendMessage', { chat_id: id, text: html, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: keys(buttons) }, admin && boss ? boss.token : cf.botToken); if (admin) hears(id, true); return true; } catch (e) {
        if (!on) return null; if (e.code === 403) { if (admin) hears(id, false); return false; }
        if (e.code === 429) { await nap(Math.min(60, e.after || 1)); continue; }
        if (e.code >= 400 && e.code < 500) { log(`бот: ${e.message}`); return false; }
        if (i === 3) log(`бот: не отправить, ${e.code || e.name}`); else await nap(i + 1);
      }
    }
    return null;
  }
  const tell = async (id, html, buttons) => (await send(id, html, buttons)) === true;
  async function mail(id, html, buttons, admin = false) {
    const r = await send(id, html, buttons, admin);
    if (r === null) try { store.run('INSERT INTO outbox (tg_id, html, buttons, boss, next_at, at) VALUES (?, ?, ?, ?, ?, ?)', id, html, buttons ? JSON.stringify(buttons) : null, admin ? 1 : 0, now() + 60, now()); } catch (e) { log(`бот: письмо не отложено, ${e.message}`); }
    return r === true;
  }
  const tellAdmins = (html, buttons, except) => Promise.all(settings.get().admins.filter((id) => id !== except).map((id) => mail(id, html, buttons, true)));
  let going = null;
  const flush = () => (going ||= (async () => {
    for (const m of store.all('SELECT * FROM outbox WHERE next_at <= ? ORDER BY id LIMIT 20', now())) {
      const r = await send(m.tg_id, m.html, m.buttons ? JSON.parse(m.buttons) : undefined, !!m.boss); if (!on) return;
      if (r === null && now() - m.at < KEEP) store.run('UPDATE outbox SET tries = tries + 1, next_at = ? WHERE id = ?', now() + Math.min(3600, 60 * 2 ** (m.tries + 1)), m.id); else store.run('DELETE FROM outbox WHERE id = ?', m.id);
      if (r === null) return;
    }
  })().catch((e) => on && log(`бот: ${e.message}`)).finally(() => { going = null; }));

  const row = (hash) => store.one('SELECT * FROM confirms WHERE hash = ?', String(hash || ''));
  const codeHash = (code) => auth.tokenHash(code).slice(0, 32);
  const pad = (hash, num, not) => ({ inline_keyboard: [three(num).map((n) => ({ text: String(n), callback_data: `k:${hash}:${n}` })), [{ text: not, callback_data: `k:${hash}:0` }]] });
  const put = (hash, kind, session, tg, data, num, state, until) => store.tx(() => {
    store.run("UPDATE confirms SET state = 'no' WHERE session = ? AND kind = ? AND state IN ('wait', 'asked', 'ok')", session, kind);
    store.run('INSERT INTO confirms (hash, kind, session, tg_id, data, num, state, until, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', hash, kind, session, tg, JSON.stringify(data), num, state, until, now());
  });
  async function login(session, o = {}) {
    const bot = need(); if (quiet || (o.admin && boss)) return ask(session, o);
    const code = auth.newToken(), num = crypto.randomInt(10, 100), until = now() + LIVE; put(codeHash(code), 'login', session, null, { _a: ctx.near(o.ip), _w: place(o) }, num, 'wait', until);
    return { code, num, url: `https://t.me/${bot}?start=in_${code}`, until };
  }
  function entered(code, session) {
    return store.tx(() => {
      const r = auth.okToken(code) ? row(codeHash(code)) : null; if (!r || r.kind !== 'login' || !session || r.session !== session) return { state: 'late' };
      if (r.state === 'no') return { state: 'no' }; if (r.state === 'used') return { state: 'used', id: r.tg_id, strong: !!JSON.parse(r.data).strong };
      if (r.until + (r.state === 'ok' ? 60 : 0) < now()) return { state: 'late' }; if (r.state !== 'ok') return { state: 'wait' };
      store.run("UPDATE confirms SET state = 'used' WHERE hash = ?", r.hash); return { state: 'ok', id: r.tg_id, ...JSON.parse(r.data) };
    });
  }
  const place = ({ ip, ua } = {}) => `${new Date(now() * 1000).toLocaleTimeString('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit' })} МСК, ${browser(ua)}, адрес ${clean(ip).slice(0, 45) || 'неизвестен'}`;
  const letter = (where) => `<b>Вход в управление MTONGA</b>\n${esc(where)}\n\nОткройте страницу и введите число, которое сейчас видите на сайте. Если входите не вы, жмите «Это не я».`;
  const door = (hash, token) => [[{ text: 'Ввести число', url: `/in#${hash}.${token}` }], [{ text: 'Это не я', url: `/in#${hash}.${token}.0` }]];
  const shut = new Map();
  function calm({ ip, known }) {
    const many = () => new Oops(429, 'often', 'Слишком много попыток входа. Подождите десять минут.', 'Too many sign-in attempts. Wait ten minutes.'), from = ctx.near(ip);
    if (known) { if (ctx.often(`door|k${known}`, LETTERS.mine)) throw many(); return; }
    if ((shut.get(from) || 0) > now()) throw new Oops(429, 'often', 'Вход с этого адреса закрыт на час: администратор ответил «Это не я».', 'Sign-in from this address is closed for an hour.');
    if (ctx.often(`door|${from}`, LETTERS.one) || ctx.often('door', LETTERS.all)) throw many();
  }
  async function ask(session, o) {
    if (!o.admin) throw new Oops(503, 'bot', 'Вход через Telegram пока открыт только администраторам.', 'Telegram sign-in is open to admins only for now.');
    const bot = boss ? boss.name : name; if (!bot) throw new Oops(503, 'bot', 'Бот ещё не подключён.', 'The bot is not connected yet.'); calm(o);
    const code = auth.newToken(), hash = codeHash(code), num = crypto.randomInt(10, 100), until = now() + LIVE, keysOf = settings.get().admins.map((id) => [id, auth.newToken()]), where = place(o);
    put(hash, 'login', session, null, { _t: Object.fromEntries(keysOf.map(([id, k]) => [auth.tokenHash(k), id])), _a: ctx.near(o.ip) }, num, 'asked', until);
    const got = await Promise.all(keysOf.map(([id, k]) => send(id, letter(where), door(hash, k), true)));
    if (!got.includes(true)) { store.run("UPDATE confirms SET state = 'no' WHERE hash = ?", hash); throw new Oops(503, 'bot', `Не получилось написать вам в Telegram. Откройте @${bot}, нажмите «Старт» и попробуйте ещё раз.`, `Could not message you. Open @${bot}, press Start and try again.`); }
    return { code, num, url: `https://t.me/${bot}`, until };
  }
  async function answer(q) {
    const { hash, token, num } = q.body, n = Number(num); if (typeof token !== 'string' || !auth.okToken(token) || !/^[0-9a-f]{32}$/.test(String(hash)) || !Number.isInteger(n) || n < 0 || n > 99) throw new Oops(400, 'field', 'Нужно число с экрана.', 'Enter the number from the screen.', { field: 'num' });
    const th = auth.tokenHash(token), see = row(hash), whose = see && see.state === 'asked' && (JSON.parse(see.data)._t || {})[th]; if (!whose) return { state: 'late' };
    const u = n === see.num ? await call('getChat', { chat_id: whose }, boss ? boss.token : cf.botToken).catch(() => ({})) : {};
    return store.tx(() => {
      const r = row(hash); if (!r || r.state !== 'asked') return { state: 'late' }; const { _t, _a, _w, ...data } = JSON.parse(r.data), id = (_t || {})[th]; if (!id) return { state: 'late' };
      const ok = n === r.num && r.until >= now() && settings.get().admins.includes(id);
      if (n === 0 && r.kind === 'login' && _a) { if (shut.size > 5000) shut.clear(); shut.set(_a, now() + SHUT); }
      store.run('UPDATE confirms SET state = ?, tg_id = ?, data = ? WHERE hash = ?', ok ? 'ok' : 'no', id, JSON.stringify(r.kind === 'login' ? { ...who(u), strong: true } : data), hash);
      return { state: ok ? 'ok' : r.until < now() ? 'late' : 'no', kind: r.kind };
    });
  }
  answer.limit = [12, 300];
  async function confirm(s, kind, data, html) {
    need(); if (!ctx.isAdmin(s)) throw new Oops(403, 'admin', 'Войдите как администратор.', 'Sign in as an admin.');
    const hash = crypto.randomBytes(16).toString('hex'), num = crypto.randomInt(10, 100), until = now() + LIVE, k = auth.newToken(); put(hash, kind, s.id, s.tg_id, { ...data, _t: { [auth.tokenHash(k)]: s.tg_id } }, num, 'asked', until);
    if (await send(s.tg_id, `${html}\n\nОткройте страницу и введите число, которое сейчас видите на сайте.`, door(hash, k), true)) return { num, until, hash };
    store.run("UPDATE confirms SET state = 'no' WHERE hash = ?", hash); throw new Oops(503, 'bot', 'Не получилось написать вам в Telegram. Откройте бота и попробуйте ещё раз.', 'Could not message you in Telegram. Open the bot and try again.');
  }
  function confirmed(hash, s) {
    return store.tx(() => {
      const r = row(hash); if (!r || r.kind === 'login' || !s || r.session !== s.id || r.tg_id !== s.tg_id || !ctx.isAdmin(s)) return { state: 'late' };
      if (r.state === 'no' || r.state === 'used') return { state: r.state, kind: r.kind }; if (r.until + (r.state === 'ok' ? 60 : 0) < now()) return { state: 'late', kind: r.kind };
      if (r.state !== 'ok') return { state: 'wait', kind: r.kind };
      store.run("UPDATE confirms SET state = 'used' WHERE hash = ?", r.hash); return { state: 'ok', kind: r.kind, data: JSON.parse(r.data) };
    });
  }
  async function press(cb) {
    if (/^m:/.test(cb.data || '')) return menu.press(cb);
    const t = words(cb.from), g = /^k:([0-9a-f]{32}):(\d{1,2})$/.exec(cb.data || '');
    const text = store.tx(() => {
      const r = g && row(g[1]); if (!r || r.kind !== 'login' || r.tg_id !== cb.from.id || r.state !== 'asked' || JSON.parse(r.data)._t) return null;
      const late = r.until < now(), n = Number(g[2]), ok = !late && n === r.num;
      store.run('UPDATE confirms SET state = ? WHERE hash = ?', ok ? 'ok' : 'no', r.hash); return late ? t.late : ok ? t.ok : n ? t.bad : t.no;
    });
    await call('answerCallbackQuery', { callback_query_id: cb.id, text: text ? undefined : t.gone }).catch(() => {});
    if (text && cb.message) await call('editMessageText', { chat_id: cb.message.chat.id, message_id: cb.message.message_id, text }).catch((e) => log(`бот: ${e.message}`));
  }

  async function enter(m, code, t) {
    const hash = codeHash(code), id = m.from.id, k = settings.get().admins.includes(id) ? auth.newToken() : null, r = store.tx(() => {
      const x = row(hash); if (!x || x.kind !== 'login' || x.state !== 'wait' || x.until < now()) return null; const d = JSON.parse(x.data);
      store.run("UPDATE confirms SET state = 'asked', tg_id = ?, data = ? WHERE hash = ?", id, JSON.stringify(k ? { _t: { [auth.tokenHash(k)]: id }, _a: d._a } : who(m.from)), hash); return { num: x.num, where: d._w };
    });
    return !r ? tell(id, t.late) : k ? send(id, letter(r.where), door(hash, k), true) : tell(id, t.login, pad(hash, r.num, t.not));
  }
  async function support(m, t) {
    const id = m.from.id, text = clean(m.text || m.caption).slice(0, 4000); if (!text) return tell(id, t.words);
    if (m.reply_to_message && settings.get().admins.includes(id)) return tell(id, t.site, [{ text: 'Открыть обращения', url: '/admin#support' }]);
    const at = now(), { name: nm, user } = who(m.from), count = (sec) => store.one("SELECT COUNT(*) AS n FROM messages WHERE tg_id = ? AND side = 'user' AND at > ?", id, at - sec).n;
    if (count(3600) >= HOUR) return false; const loud = count(600) < LOUD;
    const ack = store.tx(() => {
      const old = store.one('SELECT ack_at FROM threads WHERE tg_id = ?', id), first = !old || at - old.ack_at >= ACK;
      store.run("INSERT INTO threads (tg_id, name, user, state, updated_at, ack_at) VALUES (?, ?, ?, 'new', ?, ?) ON CONFLICT (tg_id) DO UPDATE SET name = excluded.name, user = excluded.user, state = 'new', updated_at = excluded.updated_at, ack_at = excluded.ack_at", id, nm, user, at, first ? at : old.ack_at);
      store.run("INSERT INTO messages (tg_id, side, text, at) VALUES (?, 'user', ?, ?)", id, text, at); return first;
    });
    if (loud) tellAdmins(`<b>${esc(nm)}</b>${user ? ` @${user}` : ''}\n${esc(text.slice(0, 700))}${text.length > 700 ? '…' : ''}`, [{ text: 'Ответить на сайте', url: '/admin#support' }], id);
    return ack ? tell(id, t.got) : true;
  }
  async function message(m) {
    if (!m.chat || m.chat.type !== 'private' || !m.from || m.from.is_bot) return;
    const t = words(m.from), text = m.text || '', g = /^\/start(?:@\w+)?\s+in_([A-Za-z0-9_-]{32})$/.exec(text);
    if (g) await enter(m, g[1], t); else if (text.startsWith('/')) await menu.command(m.from, text); else await support(m, t);
  }

  async function setup(force) {
    const list = [['setChatMenuButton', { menu_button: { type: 'web_app', text: 'MTONGA', web_app: { url: `${cf.url}/` } } }]];
    for (const [l, n] of [['', 2], ['ru', 1]]) { const code = l ? { language_code: l } : {}, [about, brief] = Menu.ABOUT[l || 'en']; list.push(['setMyCommands', { commands: Menu.COMMANDS.map((c) => ({ command: c[0], description: c[n] })), ...code }], ['setMyDescription', { description: about, ...code }], ['setMyShortDescription', { short_description: brief, ...code }]); }
    const mark = auth.tokenHash(JSON.stringify(list)), was = store.one("SELECT v FROM kv WHERE k = 'bot.setup'"); if (!force && was && was.v === mark) return; let ok = true;
    for (const [m, b] of list) await call(m, b).catch((e) => { ok = false; if (on) log(`бот: ${e.message}`); });
    if (ok && on) store.run("INSERT INTO kv (k, v) VALUES ('bot.setup', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", mark);
  }
  const take = (u) => { const f = (u.message || u.callback_query || {}).from; if (f && !f.is_bot) { const w = who(f); store.run('UPDATE sessions SET tg_name = ?, tg_user = ? WHERE tg_id = ? AND (tg_name IS NOT ? OR tg_user IS NOT ?)', w.name, w.user, f.id, w.name, w.user); } (u.message ? message(u.message) : u.callback_query ? press(u.callback_query) : Promise.resolve()).catch((e) => on && log(`бот: ${e.message}`)); };
  const secret = auth.tokenHash(`${ctx.seal('tg.hook')}`).slice(0, 48), HOOK = '/api/tg/hook', done = new Set();
  async function hook(q) {
    const s = Buffer.from(String(q.req.headers['x-telegram-bot-api-secret-token'] || '')), w = Buffer.from(secret); if (!cf.botHook || s.length !== w.length || !crypto.timingSafeEqual(s, w)) throw new Oops(403, 'hook', 'Нет.', 'No.');
    const id = q.body.update_id; if (Number.isSafeInteger(id) && !done.has(id)) { done.add(id); if (done.size > 500) done.delete(done.values().next().value); take(q.body); } return { ok: true };
  }
  hook.open = true;
  async function hooked() {
    let bad = 0, lost = 0;
    for (let n = 0; on; n++) {
      try {
        if (!name) { name = (await call('getMe')).username; log(`бот @${name} на связи, обновления приходят на ${HOOK}`); await setup(); }
        const i = await call('getWebhookInfo'), url = cf.url + HOOK;
        if (i.url !== url) { if (n) { lost++; log(`бот: наш адрес снял другой сервер (${lost}), ставим снова`); } await call('setWebhook', { url, secret_token: secret, allowed_updates: ['message', 'callback_query'], max_connections: 20 }); await setup(n > 0); }
        else if (n % 15 === 14) { const b = await call('getChatMenuButton'); if (!b.web_app || b.web_app.url !== `${cf.url}/`) await setup(true); }
        bad = 0; await nap(60);
      } catch (e) { if (!on) return; bad++; if (bad === 1 || bad % 20 === 0) log(`бот: ${e.code || e.name || 'сбой'}, попытка ${bad}`); await nap(Math.min(60, e.after || 2 ** Math.min(bad, 6))); }
    }
  }
  async function loop() {
    let bad = 0;
    while (on) {
      try {
        if (!name) { name = (await call('getMe')).username; log(`бот @${name} на связи`); setup(); }
        const list = await call('getUpdates', { offset, timeout: 50, allowed_updates: ['message', 'callback_query'] }); bad = 0;
        if (!on) return; offset = 0;
        for (const u of list) { offset = u.update_id + 1; take(u); }
      } catch (e) { if (!on) return; bad++; if (bad === 1 || bad % 20 === 0) log(`бот: ${e.code || e.name || 'сбой'}, попытка ${bad}`); await nap(Math.min(60, e.after || 2 ** Math.min(bad, 6))); }
    }
  }
  async function hush(b) { for (let bad = 0; on && !(b ? b.name : name); bad++) { try { const n = (await call('getMe', {}, b ? b.token : undefined)).username; if (b) { b.name = n; log(`бот админов @${n} на связи`); } else { name = n; log(`бот @${n}: тихий режим, обновления читает другой сервер`); } } catch (e) { if (!on) return; if (!bad) log(`бот: ${e.code || e.name || 'сбой'}`); await nap(Math.min(60, 2 ** Math.min(bad, 6))); } } }
  let run = null, timer = null;
  return {
    routes: { 'POST /api/tg/answer': answer, 'POST /api/tg/hook': hook, ...menu.routes }, get name() { return name; }, get open() { return !!name && !quiet; }, need, tell, photo, mail, flush, deaf, tellAdmins, esc, place, login, entered, confirm, confirmed,
    start() { if (!cf.botToken) return; run = Promise.all([quiet ? hush() : cf.botHook ? hooked() : loop(), boss && hush(boss)]); timer = setInterval(flush, 30_000); timer.unref(); }, async stop() { on = false; clearInterval(timer); ctl.abort(); await run; await going; await menu.stop(); },
  };
}
module.exports = { create, esc, clean, who };
