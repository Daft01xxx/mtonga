'use strict';
const fs = require('node:fs'), path = require('node:path'), { pipeline } = require('node:stream/promises');
const { SUPPLY } = require('./settings.js');
const STEP = { paid: ['packing', 'cancelled'], packing: ['sent', 'paid', 'cancelled'], sent: ['done', 'packing'], done: ['sent'], review: ['paid', 'cancelled'] };
const STATES = ['wait', 'paid', 'packing', 'sent', 'done', 'expired', 'review', 'cancelled'], PAGE = 30;
const GUARD = ['pay_to', 'admins'];
const PHOTO = /^[0-9a-f]{32}[.-](jpg|png|webp)$/, MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const low = (t) => String(t ?? '').toLowerCase().replace(/ё/g, 'е');
const kindOf = (b) => (b.length > 32 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : b.length > 32 && b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'png' : b.length > 32 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null);

function create(ctx) {
  const { cf, store, settings, now, log, Oops, crypto, audit, auth } = ctx, media = path.join(cf.data === ':memory:' ? path.join(__dirname, 'data') : cf.data, 'media');
  store.db.function('low', { deterministic: true }, low);
  const bad = (field, ru, en) => new Oops(400, 'field', ru, en, { field }), none = (ru = 'Не найдено.', en = 'Not found.') => new Oops(404, 'none', ru, en);
  const S = () => ctx.shop, nice = (raw) => { try { return raw ? auth.nice(raw) : null; } catch (_) { return raw; } };
  const int = (v) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
  const person = (id) => { if (!id) return null; const s = store.one('SELECT tg_name AS name, tg_user AS user FROM sessions WHERE tg_id = ? ORDER BY tg_at DESC LIMIT 1', id) || store.one('SELECT name, user FROM threads WHERE tg_id = ?', id) || {}; return { id, name: s.name || null, user: s.user || null }; };

  const next = (o) => (o.kind === 'design' && o.state !== 'review' ? [] : STEP[o.state] || []);
  const row = (o) => ({ id: o.id, code: o.code, kind: o.kind, state: o.state, why: S().why(o), next: next(o), color: o.color, design: o.design, qty: o.qty, numbers: S().numbersOf(o.id), name: o.name, country: o.country, rub: o.rub_total, nano: o.nano, paid_nano: o.paid_nano, member: !!o.member, stitch: o.stitch, plastic: o.plastic, tracking: o.tracking, note: o.note, hold: o.hold === 1, at: o.created_at, paid_at: o.paid_at, updated_at: o.updated_at });
  const full = (o) => ({
    ...row(o), address: o.address, phone: o.phone, card: o.card, wallet: nice(o.wallet), payer: nice(o.payer), tx: o.tx, pay_to: o.pay_to, until: o.until, revealed: !!o.revealed_at, rate: o.rate, rub_caps: o.rub_caps, rub_ship: o.rub_ship, discount: o.discount,
    tg: person(o.tg_id || (store.one('SELECT tg_id FROM sessions WHERE id = ?', o.session) || {}).tg_id),
    payments: store.all('SELECT tx, nano, sender, memo, how, at, returned_at FROM payments WHERE order_id = ? ORDER BY at, tx', o.id).map((p) => ({ ...p, sender: nice(p.sender) })),
    log: store.all("SELECT at, tg_id, what, data FROM audit WHERE what LIKE 'order%' AND json_extract(data, '$.code') = ? ORDER BY id DESC LIMIT 50", o.code).map((x) => ({ ...x, data: JSON.parse(x.data) })),
  });
  async function holds(o) {
    if (!o.member || !o.wallet || !['paid', 'packing', 'review'].includes(o.state)) return null; let t;
    try { const h = await Promise.race([ctx.account.share(o.wallet), new Promise((ok) => { t = setTimeout(ok, 1200, null); })]); return h && { percent: h.percent, enough: h.enough, perks: h.perks }; } catch (_) { return null; } finally { clearTimeout(t); }
  }
  const rich = async (o) => ({ ...full(o), holds: await holds(o) });
  function orders(q) {
    const w = [], a = [], st = String(q.query.state || '').split(',').filter(Boolean), s = low(q.query.q).replace(/\s+/g, ' ').trim().slice(0, 100);
    if (st.length && st[0] !== 'all') { if (!st.every((x) => STATES.includes(x))) throw bad('state', 'Нет такого состояния.'); w.push(`o.state IN (${st.map(() => '?').join(', ')})`); a.push(...st); }
    if (['cap', 'design'].includes(q.query.kind)) { w.push('o.kind = ?'); a.push(q.query.kind); }
    const old = q.query.old === '1', size = Math.min(Math.max(int(q.query.n) || PAGE, PAGE), 150);
    if (q.query.before) { const b = int(q.query.before); if (!b) throw bad('before', 'Не разобрать страницу.'); w.push(old ? 'o.id > ?' : 'o.id < ?'); a.push(b); }
    if (s) {
      const n = /^[#№]?\s?(\d{1,3})$/.exec(s), or = [];
      if (n) { or.push('EXISTS (SELECT 1 FROM numbers n WHERE n.order_id = o.id AND n.n = ?)'); a.push(Number(n[1])); }
      else {
        const code = s.replace(/^[#№]\s?/, '').replace(/^mt-?/, ''), dig = s.replace(/\D/g, ''), tight = s.replace(/\s/g, '');
        if (code) { or.push('instr(low(o.code), ?) > 0'); a.push(code); }
        const words = s.split(' '); or.push(`(${words.map(() => 'instr(low(o.name), ?) > 0').join(' AND ')})`, "instr(low(replace(o.tracking, ' ', '')), ?) > 0"); a.push(...words, tight);
        if (dig.length >= 4 && !/\p{L}/u.test(s)) { or.push('instr(o.phone, ?) > 0'); a.push(/^8\d{10}$/.test(dig) ? `7${dig.slice(1)}` : dig); }
      }
      w.push(`(${or.join(' OR ')})`);
    }
    const l = store.all(`SELECT o.* FROM orders o ${w.length ? `WHERE ${w.join(' AND ')}` : ''} ORDER BY o.id ${old ? 'ASC' : 'DESC'} LIMIT ${size + 1}`, ...a), more = l.length > size; if (more) l.pop();
    return { orders: l.map(row), next: more ? l.at(-1).id : null };
  }
  const find = (q) => { const o = S().byCode(q.params.code); if (!o) throw none('Заказ не найден.', 'Order not found.'); return o; };
  async function change(q) {
    const b = q.body, code = find(q).code, f = {}; if ((b.from !== undefined && !STATES.includes(b.from)) || (b.paid !== undefined && b.paid !== null && !Number.isSafeInteger(b.paid))) throw bad('from', 'Обновите страницу.'); if (b.free !== undefined && typeof b.free !== 'boolean') throw bad('free', 'Освободить номера: да или нет.');
    if (b.state !== undefined && !STATES.includes(b.state)) throw bad('state', 'Нет такого состояния.');
    if (b.tracking !== undefined) { if (typeof b.tracking !== 'string') throw bad('tracking', 'Проверьте трек-номер.'); f.tracking = b.tracking.replace(/\s+/g, ' ').trim(); if (f.tracking && !/^[\p{L}\d][\p{L}\d .:/_-]{3,59}$/u.test(f.tracking)) throw bad('tracking', 'В трек-номере только буквы, цифры и дефис, от 4 до 60 знаков.'); }
    if (b.note !== undefined) { if (typeof b.note !== 'string' || b.note.length > 2000) throw bad('note', 'Заметка до 2000 знаков.'); f.note = b.note.trim(); }
    const r = store.tx(() => {
      const o = S().byCode(code), t = now(), log = { code }; let was = o.state;
      if (b.state !== undefined && (b.state !== o.state || (b.from !== undefined && b.from !== o.state))) {
        if (!next(o).includes(b.state) || (b.from !== undefined && b.from !== o.state) || (b.paid !== undefined && (b.paid || 0) !== (o.paid_nano || 0))) throw new Oops(409, 'state', 'Заказ уже в другом состоянии. Обновите список.', 'The order is in another state. Refresh the list.', { state: o.state, next: next(o) });
        if (o.state === 'review' && b.state === 'paid') S().accept(o); else store.run('UPDATE orders SET state = ? WHERE id = ?', b.state, o.id);
        log.from = was; log.to = b.state;
        if (b.state === 'cancelled' && b.free === true) { log.freed = S().numbersOf(o.id); store.run('DELETE FROM numbers WHERE order_id = ?', o.id); }
      }
      if (f.tracking !== undefined && f.tracking !== o.tracking) { store.run('UPDATE orders SET tracking = ? WHERE id = ?', f.tracking, o.id); log.tracking = f.tracking; }
      if (f.note !== undefined && f.note !== o.note) { store.run('UPDATE orders SET note = ? WHERE id = ?', f.note, o.id); log.note = true; }
      const changed = Object.keys(log).length > 1; if (changed) { store.run('UPDATE orders SET updated_at = ? WHERE id = ?', t, o.id); audit(q.s, 'order', log); }
      const x = S().byCode(code); let tell = false;
      if (x.state === 'sent' && x.tracking && changed) { const k = `track.${x.id}`; if ((store.one('SELECT v FROM kv WHERE k = ?', k) || {}).v !== x.tracking) { tell = true; store.run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, x.tracking); } }
      return { o: x, tell, accepted: was === 'review' && x.state === 'paid', back: log.to === 'cancelled' && x.paid_nano >= S().DUST };
    });
    if (r.accepted) S().paidNews(r.o);
    if (r.back) S().toBuyer(r.o, `Заказ <b>№${r.o.code}</b> отменён. Получили ${String(Math.round(r.o.paid_nano / 1e7) / 100).replace('.', ',')} GRAM, вернём их. Если платили с биржи, напишите сюда свой адрес.`);
    if (r.tell) S().toBuyer(r.o, `Заказ <b>№${r.o.code}</b> отправлен.\nТрек-номер: <code>${esc(r.o.tracking)}</code>`);
    return rich(r.o);
  }

  const rate = async () => { try { const r = await ctx.rates.rub(); return r && r.rub > 0 ? r.rub : null; } catch (_) { return null; } };
  const config = async (q) => { const c = settings.get(); return { pass: !!(q && ctx.account.locked(q.s.tg_id)), settings: c, admins: c.admins.map(person), rate: await rate(), left: S().left(), all: SUPPLY, old: ctx.old ? await ctx.old.look() : null }; };
  const NAME = { price: 'цена', card_tokens: 'монет для карты', card_min: 'доля для скидок и вышивки', admins: 'администраторы', pay_to: 'кошелёк для оплаты' };
  async function save(q) {
    const b = { ...q.body }, c = settings.check(b); if (c.bad) throw bad(c.bad, `Проверьте поле${NAME[c.bad] ? ` «${NAME[c.bad]}»` : ''}: такое значение не подходит.`, 'This value does not fit.');
    const cur = settings.get(), part = {}, guard = {}, same = (k) => JSON.stringify(cur[k]) === JSON.stringify(c.part[k]);
    for (const k of Object.keys(c.part)) if (!same(k)) (GUARD.includes(k) ? guard : part)[k] = c.part[k];
    if (guard.admins && !guard.admins.includes(q.s.tg_id)) throw bad('admins', 'Себя убрать нельзя: попросите другого администратора.', 'You cannot remove yourself.');
    if (part.sales === true) { if (!(await rate())) throw new Oops(409, 'rate', 'Курса GRAM сейчас нет, продажи не включить.', 'There is no GRAM rate now.'); if (settings.check({ pay_to: cur.pay_to }).bad) throw bad('pay_to', 'Сначала укажите кошелёк для оплаты.', 'Set the payment wallet first.');
      const z = ctx.old && await ctx.old.look(true); if (z && z.issued > z.entered) throw new Oops(409, 'old', `Старый магазин выдал номеров: ${z.issued}, здесь внесено ${z.entered}. Сначала внесите их в разделе «Кепки».`, 'Enter the old shop numbers first.'); }
    let confirm = null;
    if (Object.keys(guard).length) {
      if (!ctx.bot) throw new Oops(503, 'bot', 'Бот ещё не подключён.', 'The bot is not connected yet.');
      const lines = [guard.pay_to && `Новый кошелёк для оплаты заказов:\n<code>${guard.pay_to}</code>`, guard.admins && `Администраторы: ${guard.admins.map((id) => { const p = person(id); return `${p.name ? `${esc(p.name)}, ` : ''}<code>${id}</code>`; }).join('; ')}`].filter(Boolean);
      const r = await ctx.bot.confirm(q.s, guard.pay_to ? 'payto' : 'admins', guard, lines.join('\n\n')); confirm = { num: r.num, hash: r.hash, until: r.until }; audit(q.s, 'settings.ask', guard);
    }
    if (Object.keys(part).length) { const was = Object.fromEntries(Object.keys(part).map((k) => [k, cur[k]])); store.tx(() => { if (settings.set(part).bad) throw bad('settings', 'Не сохранилось.'); audit(q.s, 'settings', { was, now: part }); }); }
    return { ...(await config(q)), ...(confirm ? { confirm } : {}) };
  }
  async function confirmed(q) {
    if (!ctx.bot) throw new Oops(503, 'bot', 'Бот ещё не подключён.', 'The bot is not connected yet.');
    const r = store.tx(() => {
      const c = ctx.bot.confirmed(q.body.hash, q.s); if (!['payto', 'admins', undefined].includes(c.kind)) return { state: 'late' }; if (c.state !== 'ok') return c;
      const g = Object.fromEntries(GUARD.filter((k) => c.data[k] !== undefined).map((k) => [k, c.data[k]])), was = Object.fromEntries(Object.keys(g).map((k) => [k, settings.get()[k]]));
      if (g.admins && !g.admins.includes(q.s.tg_id)) throw bad('admins', 'Себя убрать нельзя: попросите другого администратора.', 'You cannot remove yourself.');
      const x = settings.set(g); if (x.bad) throw bad(x.bad, 'Такое значение не подходит.', 'This value does not fit.'); audit(q.s, 'settings', { was, now: g }); return c;
    });
    return ['ok', 'used'].includes(r.state) ? { state: 'ok', ...(await config(q)) } : { state: r.state };
  }

  const thread = (q) => { const t = int(q.params.tg) && store.one('SELECT * FROM threads WHERE tg_id = ?', int(q.params.tg)); if (!t) throw none('Обращение не найдено.', 'Thread not found.'); return t; };
  const talk = (t) => ({ tg_id: t.tg_id, name: t.name, user: t.user, state: t.state, updated_at: t.updated_at, messages: store.all('SELECT id, side, text, admin, at FROM messages WHERE tg_id = ? ORDER BY id DESC LIMIT 200', t.tg_id).reverse(), orders: store.all('SELECT * FROM orders WHERE tg_id = ? ORDER BY id DESC LIMIT 20', t.tg_id).map(row) });

  const post = (p) => ({ ...p, shown: !!p.shown });
  function postOf(b, was = {}) {
    const o = {}, str = (k, min, max, ru) => { if (b[k] === undefined && was[k] !== undefined) return; const v = typeof b[k] === 'string' ? b[k].replace(/\r\n?/g, '\n').trim() : b[k] === undefined ? '' : null; if (v === null || v.length < min || v.length > max) throw bad(k, ru); o[k] = v; };
    str('title', 2, 120, 'Заголовок от 2 до 120 знаков.'); str('text', 2, 4000, 'Текст от 2 до 4000 знаков.'); str('title_en', 0, 120, 'Заголовок на английском до 120 знаков.'); str('text_en', 0, 4000, 'Текст на английском до 4000 знаков.');
    if (b.photo !== undefined) { if (b.photo !== '' && !(PHOTO.test(b.photo) && fs.existsSync(path.join(media, b.photo)))) throw bad('photo', 'Загрузите картинку ещё раз.'); o.photo = b.photo; }
    if (b.shown !== undefined) { if (typeof b.shown !== 'boolean') throw bad('shown', 'Показывать: да или нет.'); o.shown = b.shown ? 1 : 0; }
    if (b.at !== undefined) { if (!(Number.isInteger(b.at) && b.at > 1.5e9 && b.at < 4e9)) throw bad('at', 'Проверьте дату.'); o.at = b.at; }
    return o;
  }
  const one = (q) => { const p = int(q.params.id) && store.one('SELECT * FROM posts WHERE id = ?', int(q.params.id)); if (!p) throw none('Запись не найдена.', 'Post not found.'); return p; };
  const photo = Object.assign(async (q) => {
    const k = kindOf(q.raw || Buffer.alloc(0)); if (!k) throw bad('photo', 'Нужна картинка JPEG, PNG или WebP до 5 МБ.', 'JPEG, PNG or WebP up to 5 MB.');
    const file = `${crypto.randomBytes(16).toString('hex')}-${k}`; fs.mkdirSync(media, { recursive: true }); await fs.promises.writeFile(path.join(media, file), q.raw, { flag: 'wx' }); audit(q.s, 'photo', { file }); return { file, url: `/api/media/${file}` };
  }, { raw: 5 * 1024 * 1024 });

  const sum = (from) => { const r = store.one("SELECT COALESCE(SUM(rub_total), 0) AS rub, COALESCE(SUM(nano), 0) AS nano, COUNT(*) AS orders FROM orders WHERE state IN ('paid', 'packing', 'sent', 'done') AND paid_at >= ?", from); return { ...r }; };
  const count = (st) => store.one("SELECT COUNT(*) AS n FROM orders WHERE state = ? AND (kind = 'cap' OR state = 'review')", st).n;
  const todo = () => { for (const st of ['paid', 'packing', 'review']) { const o = store.one("SELECT * FROM orders WHERE state = ? AND (kind = 'cap' OR state = 'review') ORDER BY id LIMIT 1", st); if (o) return { code: o.code, state: st, numbers: S().numbersOf(o.id) }; } return null; };
  const loose = (how) => store.one('SELECT COUNT(*) AS n FROM payments WHERE how = ? AND returned_at IS NULL AND nano >= ?', how, S().DUST).n;
  const cash = (p) => ({ tx: p.tx, nano: p.nano, sender: nice(p.sender), memo: p.memo, at: p.at, to: nice(p.dest), foreign: !!p.dest && nice(p.dest) !== settings.get().pay_to, code: p.code, state: p.state });
  const money = (how) => store.all('SELECT p.*, o.code, o.state FROM payments p LEFT JOIN orders o ON o.id = p.order_id WHERE p.how = ? AND p.returned_at IS NULL AND p.nano >= ? ORDER BY p.at DESC LIMIT 200', how, S().DUST).map(cash);
  const debts = () => store.all("SELECT p.*, o.code, o.state FROM payments p JOIN orders o ON o.id = p.order_id WHERE o.state = 'cancelled' AND p.how NOT IN ('extra', 'other') AND p.returned_at IS NULL AND p.nano >= ? ORDER BY p.at DESC LIMIT 200", S().DUST);
  async function payment(q) {
    const tx = q.params.tx;
    if (q.body.other !== undefined) {
      if (typeof q.body.other !== 'boolean') throw bad('other', 'Не за заказ: да или нет.'); const [a, b] = q.body.other ? ['unknown', 'other'] : ['other', 'unknown'];
      return store.tx(() => { if (!store.run('UPDATE payments SET how = ? WHERE tx = ? AND how = ? AND returned_at IS NULL', b, tx, a).changes) throw none('Такого перевода нет.', 'No such payment.'); audit(q.s, 'payment.other', { tx, other: q.body.other }); return { ok: true, tx, other: q.body.other }; });
    }
    if (q.body.returned === undefined) { const o = S().attach(tx, q.body.code, q.body.sure === true); audit(q.s, 'order.payment', { code: o.code, tx, to: o.state }); return rich(S().byCode(o.code)); }
    if (typeof q.body.returned !== 'boolean') throw bad('returned', 'Возвращён: да или нет.');
    return store.tx(() => {
      const p = store.one("SELECT p.tx, p.nano, o.code FROM payments p LEFT JOIN orders o ON o.id = p.order_id WHERE p.tx = ? AND (p.how IN ('unknown', 'extra') OR o.state = 'cancelled')", tx); if (!p) throw none('Такого перевода нет.', 'No such payment.');
      store.run('UPDATE payments SET returned_at = ? WHERE tx = ?', q.body.returned ? now() : null, tx); audit(q.s, 'order.returned', { code: p.code, tx, nano: p.nano, returned: q.body.returned }); return { ok: true, tx, returned: q.body.returned };
    });
  }
  const numbers = () => ({ all: SUPPLY, left: S().left(), numbers: store.all('SELECT n.n, n.at, o.code, o.state, o.color, o.name FROM numbers n JOIN orders o ON o.id = n.order_id ORDER BY n.n').map((x) => ({ ...x })), taken: store.all('SELECT n, at FROM taken ORDER BY n').map((x) => ({ ...x })) });
  function listOf(v) {
    const wrong = (x) => bad('add', x ? `Не понял «${x.slice(0, 20)}». Пишите номера от 1 до ${SUPPLY} через запятую, подряд можно так: 10-20.` : 'Напишите номера через запятую.');
    if (typeof v !== 'string' || v.length > 4000) throw wrong(''); const l = new Set();
    for (const x of v.replace(/№/g, ' ').replace(/\s*[-\u2010-\u2015\u2212]\s*/g, '-').split(/[\s,;.]+/).filter(Boolean)) { const m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(x), a = m && Number(m[1]), b = m && Number(m[2] || m[1]); if (!m || a < 1 || b > SUPPLY || a > b) throw wrong(x); for (let n = a; n <= b; n++) l.add(n); }
    if (!l.size) throw wrong(''); return [...l].sort((a, b) => a - b);
  }
  const brief = (l) => { const o = []; for (const n of l) { const z = o.at(-1); if (z && z[1] === n - 1) z[1] = n; else o.push([n, n]); } return o.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', '); };
  function given(q) {
    const { add, free } = q.body; if ((add === undefined) === (free === undefined)) throw bad('add', 'Напишите номера через запятую.');
    return store.tx(() => {
      if (free !== undefined) {
        if (!Number.isInteger(free)) throw bad('free', 'Такого номера нет.'); if (store.run('DELETE FROM taken WHERE n = ?', free).changes) audit(q.s, 'numbers.free', { n: free }); return { ...numbers(), added: 0 };
      }
      const l = listOf(add), ours = new Map(store.all('SELECT n.n, o.code FROM numbers n JOIN orders o ON o.id = n.order_id').map((x) => [x.n, x.code])), clash = l.filter((n) => ours.has(n));
      if (clash.length) throw new Oops(409, 'ours', `Эти номера уже выданы здесь: ${brief(clash)}. Ничего не внесено.`, `Already given here: ${brief(clash)}. Nothing saved.`, { clash: clash.map((n) => ({ n, code: ours.get(n) })) });
      const t = now(), fresh = l.filter((n) => store.run('INSERT OR IGNORE INTO taken (n, at, admin) VALUES (?, ?, ?)', n, t, q.s.tg_id).changes === 1); if (fresh.length) audit(q.s, 'numbers.add', { list: brief(fresh), count: fresh.length });
      return { ...numbers(), added: fresh.length };
    });
  }
  const routes = {
    'GET /api/admin-door': async (q) => ({ state: ctx.isAdmin(q.s) ? 'in' : !q.s.tg_id ? 'guest' : settings.get().admins.includes(q.s.tg_id) ? 'again' : 'no', me: q.s.tg_id ? { id: q.s.tg_id, name: q.s.tg_name, user: q.s.tg_user } : null }),
    'GET /api/admin/home': async (q) => ({ paid: count('paid'), packing: count('packing'), sent: count('sent'), review: count('review'), wait: count('wait'), support: store.one("SELECT COUNT(*) AS n FROM threads WHERE state = 'new'").n, unknown: loose('unknown'), extra: loose('extra'), refund: debts().length, deaf: !!(ctx.bot && ctx.bot.deaf && ctx.bot.deaf(q.s.tg_id)), issued: S().issued(), held: S().held(), left: S().left(), all: SUPPLY, sum: { day: sum(now() - 86400), all: sum(0) }, sales: settings.get().sales, rate: await rate(), chain: ctx.chain && ctx.chain.health ? ctx.chain.health() : null, me: person(q.s.tg_id), todo: todo() }),
    'GET /api/admin/orders': async (q) => orders(q),
    'GET /api/admin/orders/:code': async (q) => rich(find(q)),
    'POST /api/admin/orders/:code': async (q) => change(q),
    'GET /api/admin/numbers': async () => numbers(),
    'POST /api/admin/numbers': async (q) => given(q),
    'GET /api/admin/payments': async () => ({ payments: money('unknown').map((p) => ({ ...p, like: store.all("SELECT * FROM orders WHERE state IN ('wait', 'expired') AND nano = ? AND created_at <= ? ORDER BY created_at DESC LIMIT 5", p.nano, p.at).map(row) })), extra: money('extra'), refund: debts().map(cash) }),
    'POST /api/admin/payments/:tx': payment,
    'GET /api/admin/settings': config, 'POST /api/admin/settings': save, 'POST /api/admin/confirm': confirmed,
    'GET /api/admin/support': async (q) => ({ threads: store.all(`SELECT t.*, m.text AS last, m.side AS side FROM threads t LEFT JOIN messages m ON m.id = (SELECT MAX(id) FROM messages WHERE tg_id = t.tg_id) ${q.query.state ? 'WHERE t.state = ?' : ''} ORDER BY t.state = 'new' DESC, t.updated_at DESC LIMIT 200`, ...(q.query.state ? [String(q.query.state)] : [])).map((t) => ({ ...t, last: (t.last || '').slice(0, 200) })) }),
    'GET /api/admin/support/:tg': async (q) => talk(thread(q)),
    'POST /api/admin/support/:tg': async (q) => {
      const t = thread(q), x = typeof q.body.text === 'string' ? q.body.text.trim() : ''; if (!x || x.length > 3500) throw bad('text', 'Напишите ответ, до 3500 знаков.', 'Write a reply, up to 3500 characters.');
      if (!ctx.bot) throw new Oops(503, 'bot', 'Бот ещё не подключён.', 'The bot is not connected yet.');
      const r = await ctx.bot.tell(t.tg_id, esc(x)); if (!r) throw new Oops(502, 'tell', 'Сообщение не дошло: бот не подключён или человек его остановил.', 'The message was not delivered.');
      store.tx(() => { store.run("INSERT INTO messages (tg_id, side, text, admin, at) VALUES (?, 'admin', ?, ?, ?)", t.tg_id, x, q.s.tg_id, now()); store.run("UPDATE threads SET state = 'open', updated_at = ? WHERE tg_id = ?", now(), t.tg_id); audit(q.s, 'support', { tg: t.tg_id }); });
      return talk(thread(q));
    },
    'POST /api/admin/support/:tg/close': async (q) => { const t = thread(q); if (t.state !== 'closed') store.tx(() => { store.run("UPDATE threads SET state = 'closed', updated_at = ? WHERE tg_id = ?", now(), t.tg_id); audit(q.s, 'support.close', { tg: t.tg_id }); }); return talk(thread(q)); },
    'GET /api/admin/posts': async () => ({ posts: store.all('SELECT * FROM posts ORDER BY at DESC, id DESC LIMIT 200').map(post) }),
    'POST /api/admin/posts': async (q) => { const o = { at: now(), ...postOf(q.body), updated_at: now() }, k = Object.keys(o); return store.tx(() => { const id = Number(store.run(`INSERT INTO posts (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`, ...Object.values(o)).lastInsertRowid); audit(q.s, 'post.new', { id, title: o.title }); return post(store.one('SELECT * FROM posts WHERE id = ?', id)); }); },
    'POST /api/admin/posts/:id': async (q) => { const p = one(q), o = { ...postOf(q.body, p), updated_at: now() }; return store.tx(() => { store.run(`UPDATE posts SET ${Object.keys(o).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...Object.values(o), p.id); audit(q.s, 'post.edit', { id: p.id, fields: Object.keys(o).filter((k) => k !== 'updated_at') }); return post(one(q)); }); },
    'POST /api/admin/posts/:id/delete': async (q) => { const p = one(q); store.tx(() => { store.run('DELETE FROM posts WHERE id = ?', p.id); audit(q.s, 'post.delete', { id: p.id, title: p.title }); }); return { ok: true }; },
    'POST /api/admin/photo': photo,
    'GET /api/media/:file': Object.assign(async (q) => {
      const m = PHOTO.exec(q.params.file); let f = null; if (m) try { f = await fs.promises.open(path.join(media, q.params.file)); } catch (_) { } if (!f) throw none();
      try { const { size } = await f.stat(); q.res.removeHeader('set-cookie'); q.res.writeHead(200, { 'content-type': MIME[m[1]], 'content-length': size, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' }); await pipeline(f.createReadStream(), q.res); } catch (_) { q.res.destroy(); } finally { await f.close().catch(() => {}); }
    }, { limit: [90, 60] }),
    'GET /api/admin/log': async (q) => { const b = int(q.query.before) || Number.MAX_SAFE_INTEGER, l = store.all('SELECT * FROM audit WHERE id < ? ORDER BY id DESC LIMIT 51', b), more = l.length > 50; if (more) l.pop(); return { log: l.map((x) => ({ id: x.id, at: x.at, who: person(x.tg_id), what: x.what, data: JSON.parse(x.data) })), next: more ? l.at(-1).id : null }; },
  };
  return { routes };
}
module.exports = { create };
