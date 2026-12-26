'use strict';
const { DESIGNS } = require('./settings.js');
const DAY = 86400, KEEP = 600;
const NICK = /^@?[A-Za-z0-9_]{1,32}$/, USER = /^[A-Za-z0-9_]{4,32}$/, PHOTO = 8000;
const worn = (c, h) => (c.base === 'gold' && c.gem === 'gold' && h && !h.gold ? { base: 'blue', gem: 'blue' } : { base: c.base, gem: c.gem });

function create(ctx) {
  const { cf, store, settings, now, Oops, auth, crypto, faces } = ctx;
  const byWallet = (w) => (w ? store.one('SELECT * FROM cards WHERE wallet = ?', w) : undefined), byId = (id) => store.one('SELECT * FROM cards WHERE id = ?', id);
  const fusionsOf = (id) => store.all('SELECT * FROM fusions WHERE card_a = ? OR card_b = ? ORDER BY id DESC LIMIT 100', id, id);
  const proc = (n) => String(n).replace('.', ','), many = (n, l) => n.toLocaleString(l);

  const named = (s) => (s && USER.test(s.tg_user || '') ? s.tg_user : '');

  const pair = (c, f) => ({ with: String(f.card_a === c.id ? f.card_b : f.card_a), base: f.base, gem: f.gem });
  function designs(c, h) {
    const got = new Set(store.all('SELECT design FROM owned WHERE card = ?', c.id).map((x) => x.design)), price = settings.get().designs;
    return Object.fromEntries(DESIGNS.map((d) => [d, d === 'blue' || got.has(d) || price[d] === 0 ? 'have' : d === 'gold' ? (h && h.gold ? 'have' : 'need') : price[d] ? 'buy' : 'closed']));
  }
  function gives(c, h) {
    const f = c.fusion && store.one('SELECT * FROM fusions WHERE id = ?', c.fusion), d = f ? (f.card_a === c.id ? f.base : f.gem) : worn(c, h).base;
    return designs(c, h)[d] === 'have' || (d === 'gold' && !h) ? d : 'blue';
  }
  function view(c, h) {
    const all = fusionsOf(c.id), f = c.fusion && all.find((x) => x.id === c.fusion);
    return { id: String(c.id), nick: c.nick, tg: !!c.tg, face: faces.url(c), ...worn(c, h), fusion: f ? pair(c, f) : null, fusions: all.map((x) => pair(c, x)), since: c.created_at, designs: designs(c, h), active: h ? h.enough : null };
  }
  const open = (c, h) => ({ id: String(c.id), nick: c.nick, tg: !!(c.tg && c.nick), face: faces.url(c), ...worn(c, h), fused: !!c.fusion, fusions: fusionsOf(c.id).length, since: c.created_at, active: h ? h.enough : null });
  const mine = (wallet, h, s) => { let c = byWallet(wallet); const u = c && c.tg && s && s.tg_id === c.tg && c.nick ? named(s) : ''; if (u && u !== c.nick) { store.run('UPDATE cards SET nick = ? WHERE id = ?', u, c.id); c = byId(c.id); } faces.renew(c); return c ? view(c, h) : null; };

  async function holder(q, fresh = true) {
    if (!q.s.wallet) throw new Oops(401, 'wallet', 'Подключите кошелёк.', 'Connect a wallet.');
    const wallet = q.s.wallet, h = await ctx.account.share(wallet, { fresh }), min = settings.get().card_tokens;
    if (!h.enough) throw new Oops(403, 'share', `Карта для тех, у кого от ${many(min, 'ru-RU')} MTONGA. Не хватает ${many(h.need_card, 'ru-RU')} MTONGA.`, `The card is for holders of ${many(min, 'en-US')} MTONGA or more. You need ${many(h.need_card, 'en-US')} more MTONGA.`, { need: h.need_card });
    return { wallet, h };
  }
  const has = (wallet) => { const c = byWallet(wallet); if (!c) throw new Oops(409, 'card', 'Сначала выпустите свою карту.', 'Issue your card first.'); return c; };
  const known = new Map();
  async function seen(wallet) {
    const k = known.get(wallet); if (k && now() - k.at < KEEP) return k.h;
    try { const h = await ctx.account.share(wallet); if (known.size > 5000) known.clear(); known.set(wallet, { h, at: now() }); return h; } catch (_) { return k ? k.h : null; }
  }

  async function issue(q) {
    if (!q.s.wallet) throw new Oops(401, 'wallet', 'Подключите кошелёк.', 'Connect a wallet.'); const old = byWallet(q.s.wallet), tg = q.s.tg_id;
    if (!old && !tg) throw new Oops(401, 'tg', 'Подключите Telegram: юзернейм и фото встанут на карту сами.', 'Connect Telegram: your username and photo go on the card by themselves.');
    const { wallet, h } = await holder(q); let made = 0;
    store.tx(() => { for (let i = 0; i < 50 && !byWallet(wallet); i++) made = store.run('INSERT OR IGNORE INTO cards (id, wallet, nick, tg, base, gem, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', crypto.randomInt(10_000_000, 100_000_000), wallet, named(q.s), tg, 'blue', 'blue', now(), now()).changes; });
    const c = has(wallet); if (made) await shoot(c.id, tg); return view(byId(c.id), h);
  }
  function shoot(id, tg) { let t; return Promise.race([faces.put(id, tg), new Promise((ok) => { t = setTimeout(ok, ctx.over.photoWait || PHOTO, null); })]).catch(() => null).finally(() => clearTimeout(t)).then((r) => { if (r === null) store.run('UPDATE cards SET face_tg = ? WHERE id = ? AND tg = ? AND face IS NULL', tg, id, tg); return r; }); }
  async function link(q) {
    if (!q.s.wallet) throw new Oops(401, 'wallet', 'Подключите кошелёк.', 'Connect a wallet.'); const tg = q.s.tg_id; has(q.s.wallet); if (!tg) throw new Oops(401, 'tg', 'Подключите Telegram.', 'Connect Telegram.'); const { h } = await holder(q, false), u = named(q.s), c = has(q.s.wallet);
    if (c.face_tg !== tg) faces.off(c.id); store.run('UPDATE cards SET nick = ?, tg = ?, updated_at = ? WHERE id = ?', u, tg, now(), c.id); const photo = await shoot(c.id, tg); if (photo === false) faces.off(c.id); return { ...view(byId(c.id), h), photo };
  }
  link.limit = [12, 60];
  async function get(q) {
    if (!q.s.wallet) throw new Oops(401, 'wallet', 'Подключите кошелёк.', 'Connect a wallet.');
    const c = byWallet(q.s.wallet); if (!c) throw new Oops(404, 'none', 'Карты ещё нет.', 'No card yet.');
    let h = null; try { h = await ctx.account.share(c.wallet); } catch (_) { } return view(c, h);
  }
  async function other(q) {
    const c = /^\d{8}$/.test(q.params.id) ? byId(Number(q.params.id)) : null; if (!c) throw new Oops(404, 'none', 'Такой карты нет.', 'No such card.'); faces.renew(c);
    return open(c, await seen(c.wallet));
  }
  other.limit = [60, 60];

  async function look(q) {
    const b = q.body, bad = (f, ru, en) => new Oops(400, 'field', ru, en, { field: f });
    const nick = b.nick === undefined ? null : typeof b.nick === 'string' ? b.nick.trim() : ' '; if (nick && !NICK.test(nick)) throw bad('nick', 'В нике только латинские буквы, цифры и подчёркивание, до 32 знаков.', 'Latin letters, digits and underscores only, up to 32.');
    const u = named(q.s); if (nick && nick.replace(/^@/, '').toLowerCase() !== u.toLowerCase()) throw bad('nick', 'Ник на карте берётся из Telegram.', 'The name on the card comes from Telegram.');
    if (b.base !== undefined && !DESIGNS.includes(b.base)) throw bad('base', 'Такого фона нет.', 'No such background.'); if (b.gem !== undefined && !DESIGNS.includes(b.gem)) throw bad('gem', 'Такого камня нет.', 'No such gem.');
    const { wallet, h } = await holder(q);
    return store.tx(() => {
      const c = has(wallet), base = b.base || c.base, gem = b.gem || (b.base ? b.base : c.gem); let fusion = c.fusion;
      if ((b.base || b.gem) && !(fusion && base === c.base && gem === c.gem)) {
        const state = designs(c, h), f = fusionsOf(c.id).find((x) => x.base === base && x.gem === gem);
        if (base === gem && state[base] === 'have') fusion = null; else if (f && base !== gem) fusion = f.id;
        else if (base !== gem) throw new Oops(403, 'fusion', 'Такое сочетание даёт только слияние карт.', 'This pair only comes from a card fusion.');
        else if (base === 'gold') throw new Oops(403, 'gold', `Золотая карта открывается от ${proc(settings.get().gold_min)} % выпуска. Не хватает ${h.need_gold.toLocaleString('ru-RU')} MTONGA.`, `The gold card opens at ${settings.get().gold_min}% of supply. You need ${h.need_gold.toLocaleString('en-US')} more MTONGA.`, { need: h.need_gold });
        else throw new Oops(403, 'design', 'Этого фона у вас пока нет.', 'You do not have this background yet.');
      }
      store.run('UPDATE cards SET nick = ?, tg = ?, base = ?, gem = ?, fusion = ?, updated_at = ? WHERE id = ?', nick === null ? c.nick : nick ? u : '', nick ? q.s.tg_id : c.tg, base, gem, fusion, now(), c.id); if (nick && c.face_tg !== q.s.tg_id) faces.off(c.id); return view(byId(c.id), h);
    });
  }
  async function face(q) {
    if (!q.s.wallet) throw new Oops(401, 'wallet', 'Подключите кошелёк.', 'Connect a wallet.'); const c = has(q.s.wallet), quick = () => { let t; return Promise.race([ctx.account.share(c.wallet), new Promise((ok) => { t = setTimeout(ok, 3000, null); })]).catch(() => null).finally(() => clearTimeout(t)); };
    if (q.body.off === true) { faces.off(c.id); return view(byId(c.id), await quick()); }
    if (!q.s.tg_id) throw new Oops(401, 'tg', 'Подключите Telegram.', 'Connect Telegram.'); if (c.tg && c.tg !== q.s.tg_id) throw new Oops(409, 'other', 'На карте другой Telegram. Возьмите юзернейм и фото вместе.', 'The card has another Telegram. Take the username and photo together.'); if (!faces.can(q.s.tg_id)) throw new Oops(503, 'tg', 'Сейчас аватарку можно взять только по имени пользователя, а в вашем Telegram оно не задано.', 'Right now the photo can only be found by username, and your Telegram has none.'); const { h } = await holder(q, false);
    let ok; try { ok = await faces.put(c.id, q.s.tg_id); } catch (_) { throw new Oops(503, 'tg', 'Telegram не отвечает. Попробуйте ещё раз.', 'Telegram is not responding. Try again.'); }
    if (!ok) throw new Oops(409, 'noface', 'В Telegram нет фото профиля, или оно скрыто настройками приватности.', 'There is no Telegram profile photo, or your privacy settings hide it.'); return view(byId(c.id), h);
  }
  face.limit = [12, 60];
  async function buy(q) {
    const d = q.body.design; if (!DESIGNS.includes(d)) throw new Oops(400, 'field', 'Такого фона нет.', 'No such background.', { field: 'design' });
    const { wallet, h } = await holder(q, false), c = has(wallet); if (designs(c, h)[d] === 'have') throw new Oops(409, 'have', 'Этот фон у вас уже есть.', 'You already have this background.');
    return ctx.shop.design(q, { design: d, card: c.id, idem: q.body.idem });
  }

  const late = () => new Oops(410, 'late', 'Приглашение уже не действует. Попросите новое.', 'This invite is no longer valid. Ask for a new one.');
  function invited(code) {
    const i = auth.okToken(code) ? store.one('SELECT * FROM invites WHERE hash = ?', auth.tokenHash(code)) : null; if (!i || i.used !== null || i.until < now()) throw late();
    return { i, a: byId(i.card) };
  }
  async function invite(q) {
    const { wallet } = await holder(q, false), c = has(wallet), code = auth.newToken(), until = now() + DAY;
    store.tx(() => { store.run('DELETE FROM invites WHERE card = ? AND used IS NULL', c.id); store.run('INSERT INTO invites (hash, card, until, at) VALUES (?, ?, ?, ?)', auth.tokenHash(code), c.id, until, now()); });
    return { code, url: `${cf.url}/card?m=${code}`, until };
  }
  invite.limit = [10, 60];
  async function peek(q) {
    const { i, a } = invited(q.params.code), b = byWallet(q.s.wallet); faces.renew(a); const ha = await seen(a.wallet), my = !!b && b.id === a.id;
    return { from: open(a, ha), look: { base: gives(a, ha), gem: b && !my ? gives(b, await seen(b.wallet)) : null }, mine: my, until: i.until };
  }
  peek.limit = [30, 60];
  async function accept(q) {
    const code = q.params.code, first = invited(code), self = () => new Oops(409, 'self', 'Это ваше приглашение. Отправьте его другому держателю.', 'This is your own invite. Send it to another holder.');
    if (q.s.wallet && first.a.wallet === q.s.wallet) throw self();
    const [{ wallet, h }, ha] = await Promise.all([holder(q), ctx.account.share(first.a.wallet, { fresh: true })]);
    if (!ha.enough) throw new Oops(403, 'partner', `У пригласившего сейчас меньше ${many(settings.get().card_tokens, 'ru-RU')} MTONGA. Слияние не получится.`, `The other holder now has less than ${many(settings.get().card_tokens, 'en-US')} MTONGA. Fusion is not possible.`);
    return store.tx(() => {
      const { i, a } = invited(code), b = has(wallet); if (a.id === b.id || a.wallet === b.wallet) throw self();
      const base = gives(a, ha), gem = gives(b, h);
      if (fusionsOf(b.id).some((x) => [x.card_a, x.card_b].includes(a.id) && x.base === base && x.gem === gem)) throw new Oops(409, 'same', 'Такое слияние у вас уже есть.', 'You already have this fusion.');
      const id = Number(store.run('INSERT INTO fusions (card_a, card_b, base, gem, at) VALUES (?, ?, ?, ?, ?)', a.id, b.id, base, gem, now()).lastInsertRowid);
      store.run('UPDATE invites SET used = ? WHERE hash = ?', b.id, i.hash); store.run('UPDATE cards SET base = ?, gem = ?, fusion = ?, updated_at = ? WHERE id IN (?, ?)', base, gem, id, now(), a.id, b.id);
      return view(byId(b.id), h);
    });
  }
  accept.limit = [10, 60];

  return {
    mine,
    routes: {
      'POST /api/card': issue, 'GET /api/card': get, 'GET /api/card/:id': other, 'POST /api/card/look': look, 'POST /api/card/tg': link, 'POST /api/card/face': face, 'POST /api/card/buy': buy,
      'POST /api/card/invite': invite, 'GET /api/card/invite/:code': peek, 'POST /api/card/invite/:code': accept,
    },
  };
}
module.exports = { create, worn };
