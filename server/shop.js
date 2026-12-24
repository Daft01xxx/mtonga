'use strict';
const { Address, beginCell } = require('@ton/core');
const { SUPPLY } = require('./settings.js'), { worn } = require('./cards.js');
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', TWIN = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', Р: 'P', С: 'C', Т: 'T', У: 'Y', Х: 'X' };
const GRACE = 120, EXPIRE = 180, LATE = 3600;
const OPEN = 3, OPEN_IP = 30;
const HOLD_IP = 10, HOLD_DAY = 30, HOLD_ALL = 0.3, HOLD_MIN = 3;
const SLACK = 1e7, DUST = 1e8;
const HUSH = 600;
const COLOR = { blue: 'синяя', black: 'чёрная' }, DESIGN = { pearl: 'перламутровый', violet: 'фиолетовый', black: 'чёрный' };

const text = (v) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim() : '');
const gram = (nano) => String(Math.round(nano / 1e7) / 100).replace('.', ',');
const rubles = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} и ${a.at(-1)}` : String(a[0]));
function phoneOf(v, country) {
  let d = text(v).replace(/[\s().‐-―-]/g, ''); if (!/^\+?\d{9,15}$/.test(d)) return null; const plus = d[0] === '+'; d = d.replace('+', '');
  if (!plus && (country === 'RU' || country === 'KZ')) { if (/^8\d{10}$/.test(d)) d = `7${d.slice(1)}`; else if (d.length === 10) d = `7${d}`; }
  if (!plus && country === 'BY' && /^80\d{9}$/.test(d)) d = `375${d.slice(2)}`;
  return d.length >= 11 && d[0] !== '0' ? `+${d}` : null;
}
const soon = (fn, ms) => { let t; return Promise.race([(async () => fn())().catch(() => null), new Promise((ok) => { t = setTimeout(ok, ms, null); })]).finally(() => clearTimeout(t)); };

function create(ctx) {
  const { cf, store, settings, now, log, Oops, crypto } = ctx;
  const bad = (field, ru, en) => new Oops(400, 'field', ru, en, { field });
  const none = () => new Oops(404, 'none', 'Заказ не найден.', 'Order not found.');
  const codeOf = (v) => String(v || '').trim().toUpperCase().replace(/^MT-?(?=.{10}$)/, '');
  const byCode = (c) => store.one('SELECT * FROM orders WHERE code = ?', codeOf(c)), byId = (id) => store.one('SELECT * FROM orders WHERE id = ?', id);
  const numbersOf = (id) => store.all('SELECT n FROM numbers WHERE order_id = ? ORDER BY n', id).map((x) => x.n);

  const short = (o) => (o.paid_nano || 0) + SLACK < o.nano;
  const GONE = 'SELECT n FROM numbers UNION SELECT n FROM taken', issued = () => store.one(`SELECT COUNT(*) AS n FROM (${GONE})`).n;
  const HELD = `kind = 'cap' AND hold = 1 AND (state = 'wait' OR (state = 'review' AND paid_nano + ${SLACK} < nano))`;
  const held = (but = 0) => store.one(`SELECT COALESCE(SUM(qty), 0) AS n FROM orders WHERE ${HELD} AND id != ?`, but).n;
  const free = (but = 0) => SUPPLY - issued() - held(but);
  function mayHold(qty, ip) {
    const by = store.one(`SELECT COALESCE(SUM(CASE WHEN ${HELD} THEN qty END), 0) AS now, COALESCE(SUM(CASE WHEN state NOT IN ('paid', 'packing', 'sent', 'done') THEN qty END), 0) AS day FROM orders WHERE ip = ? AND kind = 'cap' AND hold != 0 AND created_at > ?`, ip, now() - 86400);
    return by.now + qty <= Math.max(HOLD_IP, settings.get().max_qty) && by.day + qty <= HOLD_DAY && held() + qty <= Math.max(HOLD_MIN, Math.floor((SUPPLY - issued()) * HOLD_ALL));
  }
  function give(o) {
    if (o.kind === 'design') return store.run('INSERT OR IGNORE INTO owned (card, design, at) VALUES (?, ?, ?)', o.card, o.design, now()).changes === 1;
    if (numbersOf(o.id).length) return true;
    if ((o.hold === 1 ? SUPPLY - issued() : free(o.id)) < o.qty) return false;
    const taken = new Set(store.all(GONE).map((x) => x.n)), pool = []; for (let n = 1; n <= SUPPLY; n++) if (!taken.has(n)) pool.push(n);
    for (let i = 0; i < o.qty; i++) store.run('INSERT INTO numbers (n, order_id, at) VALUES (?, ?, ?)', pool.splice(crypto.randomInt(pool.length), 1)[0], o.id, now());
    return true;
  }

  async function rate() { const r = await ctx.rates.rub(); if (!r || !(r.rub > 0)) throw new Oops(503, 'rate', 'Курс обновляется. Попробуйте через минуту.', 'The rate is updating. Try again in a minute.'); return r.rub; }
  const share = async (s, fresh) => (s.wallet ? ctx.account.share(s.wallet, { fresh }) : null), member = async (s, fresh) => { const h = await share(s, fresh); return !!h && h.perks; };
  function cost(qty, off, r) {
    const c = settings.get(), rub_caps = c.price * qty, rub_ship = c.ship, discount = off ? Math.round(rub_caps * c.discount / 100) + Math.round(rub_ship * c.ship_discount / 100) : 0, rub_total = rub_caps + rub_ship - discount;
    return { rub_caps, rub_ship, discount, rub_total, rate: r, nano: Math.ceil(rub_total / r * 100 - 1e-6) * 1e7 };
  }
  function goods(b) {
    const c = settings.get();
    if (!['blue', 'black'].includes(b.color) || !c.colors[b.color]) throw bad('color', 'Этот цвет сейчас не продаётся.', 'This colour is not on sale.');
    if (!Number.isInteger(b.qty) || b.qty < 1 || b.qty > c.max_qty) throw bad('qty', `В одном заказе от 1 до ${c.max_qty} кепок.`, `From 1 to ${c.max_qty} caps per order.`);
  }
  const land = (v) => { if (!settings.get().countries.includes(v)) throw bad('country', 'В эту страну заказ оформляем через бота.', 'Orders to this country go through the bot.'); };

  function fields(b) {
    const f = { kind: 'cap', idem: b.idem, color: b.color, qty: b.qty, country: b.country, name: text(b.name), address: text(b.address), phone: phoneOf(b.phone, b.country), stitch: text(b.stitch) || null, plastic: b.plastic === true };
    if (typeof f.idem !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(f.idem)) throw new Oops(400, 'idem', 'Обновите страницу и попробуйте ещё раз.', 'Reload the page and try again.');
    if (f.name.length < 5 || f.name.length > 120 || !/^\p{L}[\p{L}\p{M} .,'’`-]*$/u.test(f.name) || f.name.split(' ').length < 2) throw bad('name', 'Напишите фамилию и имя получателя.', 'Enter the recipient’s full name.');
    if (f.address.length < 10 || f.address.length > 300 || !/\d/.test(f.address) || !/\p{L}/u.test(f.address)) throw bad('address', 'Напишите адрес полностью: индекс, город, улица, дом.', 'Enter the full address: postcode, city, street, building.');
    if (!f.phone) throw bad('phone', 'Проверьте номер телефона, нужен код страны.', 'Check the phone number, include the country code.');
    if (f.stitch && !/^@?[A-Za-z0-9_]{1,32}$/.test(f.stitch)) throw bad('stitch', 'В нике только латинские буквы, цифры и подчёркивание, до 32 знаков.', 'Latin letters, digits and underscores only, up to 32.');
    return f;
  }
  function again(s, f) {
    const lost = s.id === null, o = lost ? store.one('SELECT * FROM orders WHERE idem = ? AND created_at > ? ORDER BY id DESC LIMIT 1', f.idem, now() - 3600) : store.one('SELECT * FROM orders WHERE session = ? AND idem = ?', s.id, f.idem); if (!o) return null;
    const same = o.kind === f.kind && (f.kind === 'design' ? o.design === f.design && o.card === f.card : ['color', 'qty', 'country', 'name', 'address', 'phone', 'stitch'].every((k) => o[k] === f[k]) && !!o.plastic === f.plastic);
    if (lost) { if (!same) return null; s.make(); store.run('UPDATE orders SET session = ? WHERE id = ?', s.id, o.id); return byId(o.id); }
    if (!same) throw new Oops(409, 'idem', 'Заказ уже оформлен с другими данными. Обновите страницу.', 'This order was already placed with other details. Reload the page.');
    return o;
  }
  const printed = (plastic, but = 0) => !!store.one("SELECT 1 AS x FROM orders WHERE substr(plastic, 1, 8) = ? AND id != ? AND state NOT IN ('expired', 'cancelled')", plastic.slice(0, 8), but);
  const newCode = () => { for (;;) { const c = Array.from({ length: 10 }, () => ABC[crypto.randomInt(ABC.length)]).join(''); if (!byCode(c)) return c; } };
  const selling = () => { if (!settings.get().sales) throw new Oops(503, 'closed', 'Заказы пока не принимаются.', 'Orders are not open yet.');
    if (ctx.chain && ctx.chain.blind && ctx.chain.blind(settings.get().pay_to)) throw new Oops(503, 'net', 'Сеть TON не отвечает, оплату сейчас не увидеть. Попробуйте позже.', 'The TON network is not responding, we could not see your payment. Try later.'); };
  function place(q, f, row) {
    const s = q.s, old = again(s, f); if (old) return old; if (s.id === null) s.make(); serve();
    return store.tx(() => {
      const was = again(s, f); if (was) return was;
      selling(); const c = settings.get(), t = now(), ip = ctx.seal(`ip:${ctx.near(q.ip)}`);
      if (f.kind === 'design') {
        if (store.one('SELECT 1 AS x FROM owned WHERE card = ? AND design = ?', f.card, f.design)) throw new Oops(409, 'have', 'Этот фон у вас уже есть.', 'You already have this background.');
        const o = store.one("SELECT * FROM orders WHERE kind = 'design' AND card = ? AND design = ? AND wallet = ? AND state = 'wait' AND until > ?", f.card, f.design, s.wallet, t + 60); if (o) return o;
      } else if (free() < f.qty) {
        const n = left(), back = SUPPLY - issued() >= f.qty;
        throw new Oops(409, 'left', n ? `Осталось кепок: ${n}.` : back ? 'Последние кепки сейчас оформляют другие. Если не оплатят, они вернутся через несколько минут.' : 'Все кепки разобраны.', n ? `Caps left: ${n}.` : back ? 'The last caps are in other people’s open orders. If unpaid, they return in a few minutes.' : 'All caps are taken.', { left: n });
      }
      const n = store.one("SELECT COUNT(*) AS n FROM orders WHERE state = 'wait' AND (session = ? OR (wallet IS NOT NULL AND wallet = ?))", s.id, s.wallet).n;
      if (n >= OPEN || store.one("SELECT COUNT(*) AS n FROM orders WHERE ip = ? AND state = 'wait'", ip).n >= OPEN_IP) throw new Oops(409, 'open', 'Сначала оплатите или отмените прошлые заказы.', 'Pay for or cancel your earlier orders first.');
      const o = { code: newCode(), state: 'wait', session: s.id, wallet: s.wallet, tg_id: s.tg_id, pay_to: c.pay_to, until: t + c.minutes * 60, created_at: t, updated_at: t, ip, hold: f.kind === 'design' || mayHold(f.qty, ip) ? 1 : 0, ...row }, k = Object.keys(o);
      if (o.plastic && printed(o.plastic)) throw bad('plastic', 'Физическая карта уже лежит в другом вашем заказе. Она одна на каждую карту держателя.', 'Your physical card is already in another order. There is one per holder card.');
      return byId(Number(store.run(`INSERT INTO orders (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`, ...Object.values(o)).lastInsertRowid));
    });
  }
  async function order(q) {
    const f = fields(q.body), was = again(q.s, f); if (was) return view(was);
    selling(); goods(f); land(f.country);
    const [r, h] = await Promise.all([rate(), share(q.s, true)]), off = !!h && h.perks; let plastic = null;
    if ((f.stitch || f.plastic) && !off) throw bad(f.stitch ? 'stitch' : 'plastic', `Вышивка ника и физическая карта — для тех, у кого от ${String(settings.get().card_min).replace('.', ',')} % выпуска.`, `Handle embroidery and a physical card are for holders of ${settings.get().card_min}% or more.`);
    if (f.plastic) { const c = store.one('SELECT * FROM cards WHERE wallet = ?', q.s.wallet); if (!c) throw bad('plastic', 'Сначала выпустите свою карту.', 'Issue your card first.'); const d = worn(c, h); plastic = [String(c.id).padStart(8, '0'), `${d.base}/${d.gem}`, c.nick].filter(Boolean).join(' '); }
    const { kind, idem, color, qty, country, name, address, phone, stitch } = f;
    return view(place(q, f, { kind, idem, color, qty, country, name, address, phone, stitch, plastic, member: off ? 1 : 0, ...cost(qty, off, r) }));
  }
  function design(q, { design: d, card, idem }) {
    if (typeof idem !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(idem)) throw new Oops(400, 'idem', 'Обновите страницу и попробуйте ещё раз.', 'Reload the page and try again.');
    const f = { kind: 'design', idem, design: d, card }, was = again(q.s, f); if (was) return view(was);
    const p = Object.hasOwn(settings.get().designs, d) ? settings.get().designs[d] : null; if (!(p > 0)) throw new Oops(409, 'closed', 'Этот фон не продаётся.', 'This background is not for sale.');
    return view(place(q, f, { ...f, nano: Math.round(p * 1e9) }));
  }

  const why = (o) => (o.state !== 'review' ? null : short(o) ? 'short' : store.one('SELECT MAX(at) AS at FROM payments WHERE order_id = ?', o.id).at > o.until + LATE ? 'late' : 'sold');
  function view(o) {
    const n = numbersOf(o.id), memo = `MT-${o.code}`, wait = o.state === 'wait';
    return {
      code: o.code, kind: o.kind, state: o.state, why: why(o), hold: o.hold === 1, left: wait && o.kind === 'cap' && o.hold !== 1 ? left() : undefined, color: o.color, design: o.design, qty: o.qty, nano: o.nano, gram: o.nano / 1e9, paid: o.paid_nano, pay_to: o.pay_to, memo, until: o.until, now: now(), at: o.created_at,
      rub: { caps: o.rub_caps, ship: o.rub_ship, total: o.rub_total, discount: o.discount }, numbers: n.length ? n : null, revealed: !!o.revealed_at, tracking: o.tracking, tx: o.tx, member: !!o.member,
      back: o.state === 'cancelled' && o.paid_nano ? !store.one("SELECT 1 AS x FROM payments WHERE order_id = ? AND how != 'extra' AND returned_at IS NULL", o.id) : undefined,
      link: wait ? `ton://transfer/${o.pay_to}?amount=${o.nano}&text=${encodeURIComponent(memo)}` : null,
      msg: wait ? { address: o.pay_to, amount: String(o.nano), payload: beginCell().storeUint(0, 32).storeStringTail(memo).endCell().toBoc().toString('base64') } : null,
    };
  }
  function own(q) { const o = byCode(q.params.code), s = q.s; if (!o || s.id === null || !(o.session === s.id || (s.wallet && [o.wallet, o.payer].includes(s.wallet)) || (o.tg_id && o.tg_id === s.tg_id))) throw none(); return o; }

  function setPaid(o, at) {
    store.run("UPDATE orders SET state = 'paid', paid_at = ?, updated_at = ? WHERE id = ?", at, now(), o.id);
    if (o.plastic && printed(o.plastic, o.id)) store.run('UPDATE orders SET plastic = NULL WHERE id = ?', o.id);
  }
  function codesIn(memo) {
    const t = memo.normalize('NFKC').toUpperCase().replace(/[\p{C}\p{Z}\s\p{Pd}−]+/gu, '').replace(/[А-Я]/g, (c) => TWIN[c] || c), l = [];
    for (const [run] of t.matchAll(/[2-9A-HJ-NP-Z]{10,}/g)) for (let i = 0; i + 10 <= run.length; i++) { const o = byCode(run.slice(i, i + 10)); if (o && !l.some((x) => x.id === o.id)) l.push(o); }
    return l;
  }
  const isOpen = (o) => ['wait', 'expired'].includes(o.state) || (o.state === 'cancelled' && !o.tx) || (o.state === 'review' && short(o));
  function apply(o, p) {
    if (!isOpen(o)) return 'extra'; const sum = (o.paid_nano || 0) + p.nano, full = sum + SLACK >= o.nano;
    const top = store.one("SELECT MAX(nano) AS n FROM payments WHERE order_id = ? AND how != 'extra' AND tx != ?", o.id, p.tx).n || 0;
    store.run('UPDATE orders SET tx = ?, paid_nano = ?, payer = ?, updated_at = ? WHERE id = ?', p.tx, sum, p.nano > top ? p.sender : o.payer, now(), o.id);
    if (full && p.at <= o.until + LATE && give(o)) setPaid(o, p.at); else store.run("UPDATE orders SET state = 'review' WHERE id = ?", o.id);
    return !full ? 'short' : p.at > o.until + GRACE ? 'late' : 'ok';
  }
  const raw = (a) => { try { return Address.parse(String(a)).toRawString(); } catch (_) { return null; } };
  function incoming({ tx, nano, sender, to, memo, at }) {
    const note = text(memo), p = { tx: String(tx || ''), nano: Number(nano), sender: sender ? String(sender) : null, dest: raw(to), at: Number(at) || now() };
    if (!p.tx || !Number.isSafeInteger(p.nano) || p.nano <= 0) return { how: 'none' };
    const r = store.tx(() => {
      if (store.one('SELECT 1 AS x FROM payments WHERE tx = ?', p.tx)) return { how: 'again' };
      const l = codesIn(note), mine = l.filter((x) => p.dest && raw(x.pay_to) === p.dest), o = mine.find(isOpen) || mine[0] || null, how = o ? apply(o, p) : 'unknown';
      store.run('INSERT INTO payments (tx, order_id, nano, sender, memo, how, at, dest) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', p.tx, o ? o.id : null, p.nano, p.sender, note.slice(0, 200), how, p.at, p.dest);
      return { how, o: o && byId(o.id), more: mine.filter((x) => o && x.id !== o.id && isOpen(x)).map((x) => x.code), lost: o ? null : l[0] };
    });
    if (r.o) { log(`заказ ${r.o.code}: перевод ${r.how}, теперь ${r.o.state}`); report(r.o, r.how, p.nano, r.more); } else if (r.how === 'unknown') strange(p, r.lost);
    return { how: r.how, code: r.o ? r.o.code : null, state: r.o ? r.o.state : null };
  }
  function attach(tx, code, sure = false) {
    const r = store.tx(() => {
      const p = store.one("SELECT p.* FROM payments p LEFT JOIN orders o ON o.id = p.order_id WHERE p.tx = ? AND p.returned_at IS NULL AND (p.how = 'unknown' OR (p.how != 'other' AND o.state = 'cancelled'))", String(tx)), o = byCode(code); if (!p) throw new Oops(404, 'none', 'Такого неразобранного перевода нет.', 'No such payment.'); if (!o) throw none();
      if (p.order_id === o.id) throw new Oops(409, 'state', 'Перевод и так записан за этим заказом.', 'The payment already belongs to this order.');
      if (p.how === 'unknown' && o.created_at > p.at && !sure) throw new Oops(409, 'later', 'Этот заказ оформили уже после перевода. Спросите покупателя, с какого кошелька он платил, и сверьте с плательщиком.', 'This order was placed after the payment. Ask the buyer which wallet they paid from and compare it with the payer.');
      if (p.order_id) { const l = store.all("SELECT tx, nano, sender FROM payments WHERE order_id = ? AND how != 'extra' AND tx != ? ORDER BY at, tx", p.order_id, p.tx); store.run('UPDATE orders SET paid_nano = ?, tx = ?, payer = ?, updated_at = ? WHERE id = ?', l.reduce((n, x) => n + x.nano, 0) || null, l.length ? l.at(-1).tx : null, l.length ? l.reduce((m, x) => (x.nano > m.nano ? x : m)).sender : null, now(), p.order_id); }
      const how = apply(o, p); if (how === 'extra') throw new Oops(409, 'state', 'Этот заказ уже оплачен или закрыт.', 'This order is already paid or closed.');
      store.run('UPDATE payments SET order_id = ?, how = ? WHERE tx = ?', o.id, how, p.tx);
      return { how, nano: p.nano, o: byId(o.id) };
    });
    report(r.o, r.how, r.nano); return r.o;
  }
  function accept(o) {
    if (!give(o) && o.kind !== 'design') throw new Oops(409, 'left', 'Свободных номеров не хватает на этот заказ.', 'Not enough free numbers for this order.');
    setPaid(o, now());
  }

  const say = (fn, ...a) => { try { const r = ctx.bot && ctx.bot[fn] && ctx.bot[fn](...a); if (r && r.catch) r.catch(() => {}); } catch (_) { } };
  const what = (o) => { if (o.kind === 'design') return `Фон карты: ${DESIGN[o.design] || o.design}`; const n = numbersOf(o.id); return `Кепка ${COLOR[o.color]} ×${o.qty}${n.length ? `, ${n.length > 1 ? 'номера' : 'номер'} ${list(n)}` : ''}`; };
  const cash = (o) => (o.rub_total ? `${rubles(o.rub_total)} ₽, ${gram(o.nano)} GRAM` : `${gram(o.nano)} GRAM`);
  const loud = new Map();
  function once(key, nano, first, later) { const k = loud.get(key); if (k) { k.n++; k.sum += nano; return; } loud.set(key, { at: now(), n: 0, sum: 0, later }); first(); }
  function gather() { for (const [key, k] of loud) if (now() - k.at >= HUSH) { if (!k.n) { loud.delete(key); continue; } k.later(k.n, k.sum); Object.assign(k, { at: now(), n: 0, sum: 0 }); } }
  const sorting = () => [[{ text: 'Разобрать переводы', url: `${cf.url}/admin#orders/payments` }]];
  function strange(p, lost) {
    if (p.nano < DUST) return; const like = lost ? [] : store.all("SELECT code FROM orders WHERE state IN ('wait', 'expired') AND nano = ? AND created_at <= ? AND until > ? LIMIT 2", p.nano, p.at, p.at - LATE);
    once('strange', p.nano, () => say('tellAdmins', [`<b>Перевод ${gram(p.nano)} GRAM не узнан</b>`, lost ? `В нём код заказа №${lost.code}, но пришёл он на другой кошелёк.` : 'В комментарии нет кода заказа.', like.length === 1 && `Ровно такую сумму ждёт заказ №${like[0].code}.`].filter(Boolean).join('\n'), sorting()),
      (n, sum) => say('tellAdmins', `<b>Ещё неузнанные переводы: ${n}</b>\nВсего ${gram(sum)} GRAM.`, sorting()));
  }
  function toBuyer(o, html, path = o.kind === 'cap' ? `/order?n=${o.code}` : '/card') { const s = o.tg_id ? o : store.one('SELECT tg_id FROM sessions WHERE id = ?', o.session); if (s && s.tg_id) say('mail', s.tg_id, html, [[{ text: o.kind === 'cap' ? 'Открыть заказ' : 'Открыть карту', app: path }]]); }
  function paidNews(o) { toBuyer(o, o.kind === 'cap' ? `Оплата получена, заказ <b>№${o.code}</b>. Откройте заказ и узнайте свой номер.` : `Оплата получена, фон карты ваш.`); }
  function report(o, how, nano, more = []) {
    const go = [[{ text: 'Открыть заказ', url: `${cf.url}/admin#orders/${o.code}` }]], over = o.paid_nano - o.nano, done = o.state === 'cancelled' ? 'закрыт' : 'оплачен', w = why(o);
    if (how === 'extra') { if (nano >= DUST) once(`extra:${o.id}`, nano, () => say('tellAdmins', `<b>Ещё один перевод по заказу №${o.code}</b>\n${gram(nano)} GRAM. Заказ уже ${done}, деньги нужно вернуть.`, go), (n, sum) => say('tellAdmins', `<b>По заказу №${o.code} ещё переводы: ${n}</b>\nВсего ${gram(sum)} GRAM. Заказ уже ${done}, деньги нужно вернуть.`, go)); return; }
    if (o.state === 'paid') { say('tellAdmins', [`<b>Новый заказ №${o.code}</b>`, what(o), cash(o), how === 'late' && 'Оплачен позже срока.', over >= SLACK && `Переплата ${gram(over)} GRAM.`, more.length && `В том же переводе код заказа №${more.join(', №')}.`].filter(Boolean).join('\n'), go); return paidNews(o); }
    if (w === 'short' && o.paid_nano < DUST) return;
    say('tellAdmins', `<b>Заказ №${o.code} ждёт решения</b>\n${what(o)}\n${w === 'short' ? `Пришло ${gram(o.paid_nano)} из ${gram(o.nano)} GRAM.` : `Пришло ${gram(o.paid_nano)} GRAM, но ${w === 'late' ? 'позже срока больше чем на час: цена и курс могли измениться' : o.kind === 'cap' ? 'свободных номеров сейчас нет. Если они вернутся в течение часа после срока заказа, выдадим сами' : 'этот фон уже куплен'}.`}`, go);
    toBuyer(o, w === 'short' ? `По заказу <b>№${o.code}</b> пришло ${gram(o.paid_nano)} GRAM из ${gram(o.nano)}. ${o.kind === 'cap' ? 'Доплатите остаток на странице заказа.' : 'Разберёмся и напишем.'}` : `Перевод по заказу <b>№${o.code}</b> получен. Разберёмся и напишем.`);
  }

  function serve() {
    const t = now(), l = store.all(`SELECT o.id FROM orders o JOIN payments p ON p.tx = o.tx WHERE o.state = 'review' AND o.kind = 'cap' AND o.paid_nano + ${SLACK} >= o.nano AND p.at <= o.until + ${LATE} AND o.until + ${LATE} > ? ORDER BY p.at, o.id`, t);
    for (const { id } of l) { const o = store.tx(() => { const x = byId(id); if (!give(x)) return null; setPaid(x, t); return byId(id); }); if (o) report(o, 'ok', 0); }
  }
  function expire() {
    const t = now(), over = new Map(), read = (a) => { if (!over.has(a)) over.set(a, ctx.chain && ctx.chain.seen ? ctx.chain.seen(a) : 0); return over.get(a); }; let n = 0;
    const off = (id) => { n += store.run("UPDATE orders SET state = 'expired', hold = -abs(hold), updated_at = ? WHERE id = ? AND state = 'wait'", t, id).changes; };
    for (const o of store.all("SELECT id, state, pay_to, until FROM orders WHERE (state = 'wait' OR (state = 'review' AND hold = 1)) AND until + ? < ?", EXPIRE, t)) if (read(o.pay_to) >= o.until + EXPIRE) { if (o.state === 'wait') off(o.id); else store.run('UPDATE orders SET hold = -1 WHERE id = ?', o.id); }
    for (const o of store.all("SELECT id FROM orders WHERE state = 'wait' AND kind = 'cap' AND hold = 0 AND qty > ?", SUPPLY - issued())) off(o.id);
    serve(); return n;
  }
  const left = () => Math.max(0, free());
  let timer = null;

  const routes = {
    'GET /api/site': async () => {
      const c = settings.get(), [r, sup] = await Promise.all([soon(() => ctx.rates.rub(), 1500), soon(() => ctx.chain.supply(), 1500)]);
      return { sales: c.sales, price: c.price, colors: c.colors, discount: c.discount, ship: c.ship, ship_discount: c.ship_discount, max_qty: c.max_qty, minutes: c.minutes, countries: c.countries, card_tokens: c.card_tokens, card_min: c.card_min, gold_min: c.gold_min, designs: c.designs, all: SUPPLY, left: left(), rate: r ? r.rub : null, bot: (ctx.bot && ctx.bot.name) || null, supply: sup ? ctx.chain.whole(sup) : null };
    },
    'POST /api/orders/quote': async (q) => {
      goods(q.body); if (q.body.country) land(q.body.country); const [r, off] = await Promise.all([rate(), member(q.s, false)]), c = cost(q.body.qty, off, r);
      return { ...c, gram: c.nano / 1e9, member: off, left: left() };
    },
    'POST /api/orders': order,
    'GET /api/orders': async (q) => ({ orders: q.s.id === null ? [] : store.all('SELECT * FROM orders WHERE session = ?1 OR (?2 IS NOT NULL AND (wallet = ?2 OR payer = ?2)) OR (?3 IS NOT NULL AND tg_id = ?3) ORDER BY id DESC LIMIT 50', q.s.id, q.s.wallet, q.s.tg_id).map(view) }),
    'GET /api/orders/:code': async (q) => view(own(q)),
    'POST /api/orders/:code/cancel': async (q) => {
      const o = own(q); if (o.state === 'cancelled') return view(o);
      if (!store.run("UPDATE orders SET state = 'cancelled', hold = -hold, updated_at = ? WHERE id = ? AND state = 'wait'", now(), o.id).changes) throw new Oops(409, 'state', 'Этот заказ уже не отменить.', 'This order can no longer be cancelled.');
      return view(byId(o.id));
    },
    'POST /api/orders/:code/reveal': async (q) => {
      const o = own(q); if (!numbersOf(o.id).length) throw new Oops(409, 'state', 'Номер появится после оплаты.', 'The number appears after payment.');
      store.run('UPDATE orders SET revealed_at = ? WHERE id = ? AND revealed_at IS NULL', now(), o.id); return view(byId(o.id));
    },
  };
  return {
    routes, view, why, design, incoming, attach, accept, byCode, numbersOf, left, held, issued, expire, gather, toBuyer, paidNews, say, DUST,
    start() { const go = () => { try { expire(); gather(); } catch (e) { log(`истечение заказов: ${e.message}`); } }; go(); timer = setInterval(go, 30_000); timer.unref(); },
    stop() { clearInterval(timer); },
  };
}
module.exports = { create, phoneOf };
