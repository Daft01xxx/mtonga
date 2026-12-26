'use strict';
const Pic = require('./pic.js'), { UNIT } = require('./chain.js');
let ICON = {}; try { ICON = require('./emoji.json'); } catch (_) { }
const PAGE = { chat: 'https://t.me/maketongreatagainchat', x: 'https://x.com/newmtonga' }, TOKEN = 'EQCy4NZTnQDbg6go2lX7tG8V-NSmcDjS83Wv3yjrllbKVYk2';
const BUY = [['TonKit', `https://t.me/tonkit_app?startapp=t_ton_${TOKEN}`], ['DTrade', `https://t.me/dtrade?start=jerk_${TOKEN}`], ['RedoTrade', `https://t.me/redotrade?start=lovee-${TOKEN}`]];
const DESIGN = { blue: ['Синяя', 'Blue'], pearl: ['Жемчужная', 'Pearl'], violet: ['Фиолетовая', 'Violet'], gold: ['Золотая', 'Gold'], black: ['Чёрная', 'Black'] }, NAMES = Object.keys(DESIGN);
const TWO = { 'black-gold': 'Black Gold', 'black-black': 'Obsidian', 'black-blue': 'Midnight Blue', 'black-pearl': 'Dark Pearl', 'black-violet': 'Black Amethyst', 'blue-blue': 'Deep Blue', 'blue-gold': 'Blue Gold', 'blue-pearl': 'Ice Pearl', 'blue-violet': 'Violet Tide', 'gold-gold': 'Sun Gold', 'gold-pearl': 'Golden Pearl', 'gold-violet': 'Royal Gold', 'pearl-pearl': 'Moon Pearl', 'pearl-violet': 'Lilac Pearl', 'violet-violet': 'Amethyst' };
const STATE = { wait: ['ждёт оплаты', 'awaiting payment'], paid: ['оплачен', 'paid'], packing: ['собираем', 'packing'], sent: ['в пути', 'on the way'], done: ['получен', 'received'], expired: ['не оплачен вовремя', 'not paid in time'], review: ['проверяем оплату', 'checking the payment'], cancelled: ['отменён', 'cancelled'] };
const PLAN = [
  ['Быстрее блоки', 'Перевод подтверждается за доли секунды.', 'Faster blocks', 'Transfers confirm in a fraction of a second.', 'https://t.me/durov/482'],
  ['Ниже комиссии', 'Комиссия сети стала меньше в шесть раз.', 'Lower fees', 'The network fee dropped six times.', 'https://t.me/durov/501'],
  ['Telegram во главе TON', 'Telegram стал крупнейшим валидатором сети.', 'Telegram leads TON', 'Telegram became the largest validator.', 'https://t.me/durov/510'],
  ['Toncoin стал Gram', 'Монета вернула имя из первого документа проекта.', 'Toncoin became Gram', 'The coin got back the name from the first white paper.', 'https://t.me/durov/521'],
  ['Кошелёк в Telegram', 'Встроенный кошелёк Gram, ключи у владельца.', 'A wallet in Telegram', 'A built-in Gram wallet, keys stay with the owner.', 'https://youtu.be/vNveGi83-kA?t=2016'],
  ['Больше применений Gram', 'Подарки Telegram в сети, стейкинг в кошельке.', 'More uses for Gram', 'Telegram gifts on-chain, staking in the wallet.', 'https://youtu.be/vNveGi83-kA?t=2035'],
  ['Ещё не объявлен', 'Последний шаг Дуров пока не назвал.', 'Not yet announced', 'Durov has not named the last step.', ''],
];
const WORD = { start: 'home', menu: 'home', card: 'card', orders: 'orders', price: 'price', market: 'price', buy: 'price', alerts: 'price', caps: 'caps', plan: 'plan', story: 'plan', help: 'help', support: 'help', faq: 'help', tickets: 'help', paysupport: 'help' };
const COMMANDS = [['start', 'Главное меню', 'Main menu'], ['card', 'Моя карта', 'My card'], ['orders', 'Мои заказы', 'My orders'], ['price', 'Цена и график', 'Price and chart'], ['caps', 'Кепки', 'Caps'], ['plan', 'План Дурова', 'Durov’s plan'], ['help', 'Задать вопрос', 'Ask a question']];
const ABOUT = { ru: ['Цена, карта держателя, кепки и заказы MTONGA. Вопрос можно написать прямо сюда.', 'Цена, карта держателя, кепки и заказы MTONGA'], en: ['Price, holder card, caps and orders of MTONGA. Ask a question right here.', 'Price, holder card, caps and orders of MTONGA'] };
const ASK = 600, NICK = 'nick', DAY = 86400;

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function rich(p, noImg) {
  const a = (b) => `${b.icon && ICON[b.icon] ? `<tg-emoji emoji-id="${ICON[b.icon]}"></tg-emoji> ` : ''}${attr(b.text)}`;
  return [noImg ? '' : p.clip ? `<video src="${attr(p.clip)}"></video>` : p.img ? `<img src="${attr(p.img)}"/>` : '', p.head ? `<h3>${p.head}</h3>` : '', ...p.text.filter(Boolean).map((t) => `<p>${t.replace(/\n/g, '<br>')}</p>`), ...(p.links || []).map((r) => `<tg-button-row${r.length > 2 ? ' align="center"' : ''}>${r.map((b) => (b.copy ? `<tg-button type="copy_text" text="${attr(b.copy)}">${a(b)}</tg-button>` : `<tg-button type="url" url="${attr(b.url)}">${a(b)}</tg-button>`)).join('')}</tg-button-row>`)].join('');
}
const key = ({ icon, app, copy, blue, green, ...b }, url) => ({ ...b, ...(app !== undefined ? { web_app: { url: url + app } } : {}), ...(copy ? { copy_text: { text: copy } } : {}), ...(icon && ICON[icon] ? { icon_custom_emoji_id: ICON[icon] } : {}), ...(blue ? { style: 'primary' } : green ? { style: 'success' } : {}) });

function create(ctx, { call, lang, esc }) {
  const { cf, store, settings, now, log, Oops } = ctx, V = '5';
  const pic = (n, en) => `${cf.url}/img/bot/${n}${en ? '-en' : ''}.jpg?v=${V}`, FLAG = `${cf.url}/img/bot/flag.mp4?v=${V}`;

  const mem = (id) => { const r = store.one('SELECT v FROM kv WHERE k = ?', `bot.${id}`); return r ? JSON.parse(r.v) : {}; };
  const put = (id, f) => { const v = Object.fromEntries(Object.entries({ ...mem(id), ...f }).filter(([, x]) => x !== null)); store.run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', `bot.${id}`, JSON.stringify(v)); };
  const L = (from) => mem(from.id).lang || lang(from), walletOf = (id) => (store.one('SELECT wallet FROM sessions WHERE tg_id = ? AND wallet IS NOT NULL ORDER BY wallet_at DESC LIMIT 1', id) || {}).wallet || null;

  const tools = (l) => {
    const ru = l === 'ru', loc = ru ? 'ru-RU' : 'en-US', t = (a, b) => (ru ? a : b), num = (n, d = 0) => n.toLocaleString(loc, { maximumFractionDigits: d }).replace(/\u00a0|\u202f/g, ' ');
    const small = (v) => { const d = v >= 1 ? 2 : Math.min(18, 2 - Math.floor(Math.log10(v))), s = v.toFixed(d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); return ru ? s.replace('.', ',') : s; }, usd = (v, f = small) => (ru ? `${f(v)} $` : `$${f(v)}`);
    const pct = (v, sign) => `${sign ? (v < 0 ? '−' : '+') : ''}${num(Math.abs(v), Math.abs(v) < 1 ? 2 : 1)}${ru ? ' %' : '%'}`;
    const brief = (n) => (n >= 1e6 ? `${num(Math.floor(n / 1e4) / 100, 2)}${t(' млн', 'M')}` : num(Math.floor(n)));
    return { ru, t, num, usd, pct, brief, whole: (v) => usd(v, (x) => num(Math.round(x))) };
  };
  const back = (T, to = 'home') => ({ text: T.t('Назад', 'Back'), icon: 'back', callback_data: `m:${to}` }), quiet = async (fn) => { try { return await fn(); } catch (_) { return null; } };
  const soon = (fn, ms) => { let h; return Promise.race([quiet(fn), new Promise((ok) => { h = setTimeout(ok, ms, null); })]).finally(() => clearTimeout(h)); };
  const nameOf = (T, c) => (c.fusion || c.base !== c.gem ? TWO[[c.base, c.gem].sort().join('-')] : DESIGN[c.base][T.ru ? 0 : 1]);
  const cardPic = (c) => `${cf.url}/api/pic/card/${c.id}.png?v=${V}-${c.base}-${c.gem}-${encodeURIComponent(c.nick || '')}${c.face ? `-${c.face.slice(-8)}` : ''}`;

  const mine = (id) => { const w = walletOf(id); return store.all("SELECT * FROM orders WHERE (tg_id = ?1 OR (?2 IS NOT NULL AND (wallet = ?2 OR payer = ?2))) AND (state NOT IN ('expired', 'cancelled') OR updated_at > ?3) ORDER BY id DESC LIMIT 8", id, w, now() - DAY); };
  const goods = (T, o) => { if (o.kind === 'design') return T.t(`фон карты, ${DESIGN[o.design][0].toLowerCase()}`, `card background, ${DESIGN[o.design][1].toLowerCase()}`); const n = o.qty, m = n % 10, h = n % 100, w = m === 1 && h !== 11 ? ['синяя кепка', 'чёрная кепка'] : m > 1 && m < 5 && (h < 10 || h > 20) ? ['синие кепки', 'чёрные кепки'] : ['синих кепок', 'чёрных кепок']; return T.t(`${n} ${w[o.color === 'black' ? 1 : 0]}`, `${n} ${o.color} cap${n > 1 ? 's' : ''}`); };
  const said = (T, o) => STATE[o.state][T.ru ? 0 : 1];

  const PAGES = {
    async home(T, id) {
      const [m, w] = [await soon(() => ctx.rates.market(), 2500), walletOf(id)], c = w && ctx.cards.mine(w, null), o = mine(id).find((x) => ['wait', 'paid', 'packing', 'sent', 'review'].includes(x.state)), admin = settings.get().admins.includes(id);
      return {
        clip: FLAG, img: pic('home'), head: 'MTONGA', text: [T.t('Мем-токен сообщества в сети TON.', 'A community meme token on TON.'),
          m && `${T.t('Цена', 'Price')} <b>${T.usd(m.price_usd)}</b>${m.change_24h === null ? '' : `, <b>${T.pct(m.change_24h, true)}</b> ${T.t('за день', 'in 24 h')}`}`,
          [c && `${T.t('Карта', 'Card')} <b>${c.id}</b>`, o && `${T.t('Заказ', 'Order')} <b>№${o.code}</b>, ${said(T, o)}`].filter(Boolean).join('\n')],
        links: [[{ text: T.t('Чат', 'Chat'), url: PAGE.chat, icon: 'tg' }, { text: 'X', url: PAGE.x, icon: 'x' }, { text: T.t('Сайт', 'Website'), url: `${cf.url}/`, icon: 'globe' }]],
        keys: [[{ text: T.t('Открыть MTONGA', 'Open MTONGA'), app: '/', icon: 'gem', blue: true }], [{ text: T.t('Моя карта', 'My card'), callback_data: 'm:card', icon: 'card' }, { text: T.t('Заказы', 'Orders'), callback_data: 'm:orders', icon: 'orders' }],
          [{ text: T.t('Кепки', 'Caps'), callback_data: 'm:caps', icon: 'cap' }, { text: T.t('Цена', 'Price'), callback_data: 'm:price:day', icon: 'chart' }], [{ text: T.t('План', 'Plan'), callback_data: 'm:plan', icon: 'plan' }, { text: T.t('Вопросы', 'Questions'), callback_data: 'm:help', icon: 'ask' }],
          [{ text: T.t('English', 'Русский'), callback_data: `m:lang:${T.t('en', 'ru')}`, icon: 'globe' }, ...(admin ? [{ text: T.t('Управление', 'Admin'), url: `${cf.url}/admin`, icon: 'admin' }] : [])]],
      };
    },
    async price(T, id, span = 'day') {
      const k = span === 'week' ? 'week' : 'day', w = walletOf(id), [m, h] = await Promise.all([quiet(() => ctx.rates.market()), w && soon(() => ctx.account.share(w), 2500), soon(candles, 2500)]), un = h ? Number(h.units / UNIT) : 0;
      return {
        img: m && points(k) ? `${cf.url}/api/pic/price/${k}-${T.t('ru', 'en')}.png?t=${Math.floor(now() / 180)}` : pic('home'), head: T.t('Цена MTONGA', 'MTONGA price'),
        text: m ? [`${T.t('Капитализация', 'Market cap')} <b>${T.whole(m.market_cap_usd || 0)}</b>\n${T.t('Объём за день', 'Volume, 24 h')} <b>${T.whole(m.volume_24h_usd || 0)}</b>\n${T.t('Ликвидность', 'Liquidity')} <b>${T.whole(m.liquidity_usd || 0)}</b>`, un > 0 && `${T.t('У вас', 'You hold')} <b>${T.brief(un)} MTONGA</b>, ${T.t('это', 'worth')} <b>${T.usd(un * m.price_usd, (x) => T.num(x, 2))}</b>`] : [T.t('Цена обновляется. Зайдите через минуту.', 'The price is updating. Try again in a minute.')],
        links: [BUY.map(([text, url]) => ({ text, url })), [{ text: T.t('Скопировать контракт', 'Copy contract'), copy: TOKEN, icon: 'copy' }]],
        keys: [[['day', T.t('День', 'Day')], ['week', T.t('Неделя', 'Week')]].map(([s, text]) => ({ text, callback_data: `m:price:${s}`, blue: s === k })), [{ text: T.t('Обновить', 'Refresh'), callback_data: `m:price:${k}`, icon: 'refresh' }, back(T)]],
      };
    },
    async card(T, id) {
      const w = walletOf(id), min = settings.get().card_tokens, open = { text: T.t('Открыть карту', 'Open the card'), app: '/card', icon: 'gem', blue: true };
      if (!w) return { img: pic('cards'), head: 'MTONGA CARD', text: [T.t(`Карта открывается тем, у кого на кошельке от <b>${T.num(min)} MTONGA</b>. Она бесплатная.`, `The card is for holders of <b>${T.num(min)} MTONGA</b> or more. It is free.`), T.t('Подключите кошелёк в приложении, и картой можно будет управлять здесь.', 'Connect a wallet in the app and you can manage the card right here.')], keys: [[{ ...open, text: T.t('Подключить кошелёк', 'Connect a wallet'), icon: 'wallet' }], [back(T)]] };
      const h = await soon(() => ctx.account.share(w), 4000), c = ctx.cards.mine(w, h), un = h ? Number(h.units / UNIT) : null, bal = h && `${T.t('На кошельке', 'In the wallet')} <b>${T.brief(un)} MTONGA</b>`;
      if (!c) return { img: pic('cards'), head: 'MTONGA CARD', text: [bal, !h ? T.t('Сеть TON не отвечает. Попробуйте ещё раз.', 'The TON network is not responding. Try again.') : h.enough ? T.t('Этого хватает на карту. Она бесплатная.', 'That is enough for the card. It is free.') : T.t(`До карты не хватает <b>${T.num(h.need_card)} MTONGA</b>.`, `You need <b>${T.num(h.need_card)} more MTONGA</b> for the card.`)], keys: [[!h ? { text: T.t('Попробовать ещё раз', 'Try again'), callback_data: 'm:card', icon: 'refresh', blue: true } : h.enough ? { text: T.t('Выпустить карту', 'Issue the card'), callback_data: 'm:issue', icon: 'card', blue: true } : { text: T.t('Где купить', 'Where to buy'), callback_data: 'm:price:day', icon: 'chart', blue: true }], [back(T)]] };
      return {
        img: cardPic(c), head: 'MTONGA CARD', text: [`${T.t('Цвет', 'Colour')} <b>${nameOf(T, c)}</b>\n${T.t('Номер', 'Number')} <code>${c.id}</code>${bal ? `\n${bal}` : ''}`, h && !h.enough && T.t(`Карта не действует: нужно ещё <b>${T.num(h.need_card)} MTONGA</b>.`, `The card is inactive: you need <b>${T.num(h.need_card)} more MTONGA</b>.`)],
        keys: [[{ text: T.t('Цвет', 'Colour'), callback_data: 'm:color', icon: 'color' }, { text: T.t('Ник', 'Name'), callback_data: 'm:nick', icon: 'nick' }], [{ text: T.t('Слияние', 'Fusion'), callback_data: 'm:fuse', icon: 'fuse' }, { text: T.t('Поделиться', 'Share'), url: share(`${cf.url}/card?id=${c.id}`, T.t('Моя MTONGA CARD', 'My MTONGA CARD')), icon: 'share' }], [open], [back(T)]],
      };
    },
    async color(T, id) {
      const w = walletOf(id), h = w && await soon(() => ctx.account.share(w), 4000), c = w && ctx.cards.mine(w, h); if (!c) return PAGES.card(T, id); const plain = !c.fusion && c.base === c.gem, min = settings.get().gold_min;
      const tint = NAMES.map((d) => ({ text: DESIGN[d][T.ru ? 0 : 1], callback_data: `m:wear:${d}:${d}`, icon: c.designs[d] === 'need' ? 'lock' : `c${d}`, green: plain && c.base === d })), seen = new Set(), pairs = c.fusions.filter((f) => { const k = `${f.base}:${f.gem}`; return !seen.has(k) && seen.add(k); }).slice(0, 8).map((f) => ({ text: TWO[[f.base, f.gem].sort().join('-')], callback_data: `m:wear:${f.base}:${f.gem}`, icon: `c${f.base}`, green: !plain && c.base === f.base && c.gem === f.gem }));
      const rows = (l) => l.reduce((a, x, i) => { if (i % 2) a.at(-1).push(x); else a.push([x]); return a; }, []);
      return { img: cardPic(c), head: T.t('Цвет карты', 'Card colour'), text: [`${T.t('Сейчас', 'Now')} <b>${nameOf(T, c)}</b>`, c.designs.gold === 'need' && T.t(`Золотая открывается от ${T.pct(min)} выпуска на кошельке.`, `Gold opens at ${T.pct(min)} of the supply in the wallet.`), pairs.length > 0 && T.t('Ниже цвета из ваших слияний.', 'Your fusion colours are below.')], keys: [...rows(tint), ...rows(pairs), [back(T, 'card')]] };
    },
    async nick(T, id, _, from) {
      const w = walletOf(id), c = w && ctx.cards.mine(w, null); if (!c) return PAGES.card(T, id); put(id, { ask: NICK, till: now() + ASK }); const u = from && /^[A-Za-z0-9_]{1,32}$/.test(from.username || '') ? from.username : '';
      return { img: cardPic(c), head: T.t('Ник на карте', 'Name on the card'), text: [T.t('Пришлите ник сообщением: латинские буквы, цифры и подчёркивание, до 32 знаков.', 'Send the name as a message: Latin letters, digits and underscores, up to 32.')], keys: [[u && c.nick.replace(/^@/, '') !== u && { text: `@${u}`, callback_data: 'm:nickme', icon: 'ok' }, c.nick && { text: T.t('Убрать ник', 'Remove the name'), callback_data: 'm:nickno', icon: 'no' }].filter(Boolean), [back(T, 'card')]].filter((r) => r.length) };
    },
    async fuse(T, id) {
      const w = walletOf(id), c = w && ctx.cards.mine(w, null); if (!c) return PAGES.card(T, id);
      return { img: cardPic(c), head: T.t('Слияние карт', 'Card fusion'), text: [T.t('Две карты дают новый цвет: фон остаётся от вашей, камни приходят от карты друга. Токены остаются у каждого.', 'Two cards make a new colour: the base stays yours, the gems come from your friend’s card. Tokens stay with each of you.'), T.t('Приглашение живёт сутки и срабатывает один раз. Новое отменяет прежнее.', 'An invite lasts a day and works once. A new one cancels the previous one.')], keys: [[{ text: T.t('Пригласить друга', 'Invite a friend'), callback_data: 'm:invite', icon: 'fuse', blue: true }], [back(T, 'card')]] };
    },
    async orders(T, id) {
      const l = mine(id); if (!l.length) return { img: pic('orders'), head: T.t('Заказы', 'Orders'), text: [T.t('Заказов пока нет.', 'No orders yet.')], keys: [[{ text: T.t('Посмотреть кепки', 'See the caps'), callback_data: 'm:caps', icon: 'cap', blue: true }], [back(T)]] };
      return { img: pic('orders'), head: T.t('Заказы', 'Orders'), text: l.map((o) => `<b>№${o.code}</b>\n${goods(T, o)}, ${said(T, o)}`), keys: [...l.map((o) => [{ text: `№${o.code}`, callback_data: `m:o:${o.code}`, icon: 'orders' }]), [back(T)]] };
    },
    async o(T, id, code) {
      const o = mine(id).find((x) => x.code === code); if (!o) return PAGES.orders(T, id); const v = ctx.shop.view(o), cap = o.kind === 'cap', at = (t) => new Date(t * 1000).toLocaleTimeString(T.t('ru-RU', 'en-GB'), { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit' });
      const app = { text: T.t('Открыть заказ', 'Open the order'), app: cap ? `/order?n=${o.code}` : '/card', icon: 'orders', blue: true }; if (o.state === 'wait') app.text = T.t('Оплатить', 'Pay'); else if (v.numbers && !v.revealed) app.text = T.t('Узнать свой номер', 'Reveal the number');
      return { img: pic('orders'), head: `${T.t('Заказ', 'Order')} №${o.code}`, text: [`<b>${said(T, o)[0].toUpperCase()}${said(T, o).slice(1)}</b>\n${goods(T, o)}\n${o.rub_total ? `${T.num(o.rub_total)} ₽, ` : ''}${T.num(o.nano / 1e9, 2)} GRAM`, o.state === 'wait' && T.t(`Оплатить нужно до ${at(o.until)} по Москве.`, `Pay before ${at(o.until)} Moscow time.`), v.why === 'short' && T.t(`Пришло ${T.num((o.paid_nano || 0) / 1e9, 2)} GRAM из ${T.num(o.nano / 1e9, 2)}. Доплатите остаток на странице заказа.`, `Received ${T.num((o.paid_nano || 0) / 1e9, 2)} of ${T.num(o.nano / 1e9, 2)} GRAM. Pay the rest on the order page.`), v.numbers && v.revealed && `${T.t(v.numbers.length > 1 ? 'Ваши номера' : 'Ваш номер', v.numbers.length > 1 ? 'Your numbers' : 'Your number')} <b>${v.numbers.join(', ')}</b>`, o.tracking && `${T.t('Трек-номер', 'Tracking')} <code>${esc(o.tracking)}</code>`], keys: [[app], [{ text: T.t('Обновить', 'Refresh'), callback_data: `m:o:${o.code}`, icon: 'refresh' }, back(T, 'orders')]] };
    },
    async caps(T) {
      const c = settings.get(), left = ctx.shop.left(), some = left > 0 && c.sales;
      return { img: pic('caps'), head: T.t('Кепки MTONGA', 'MTONGA caps'), text: [`${T.t('Кепка', 'A cap')} <b>${T.num(c.price)} ₽</b>\n${T.t('Доставка', 'Delivery')} <b>${T.num(c.ship)} ₽</b>\n${T.t('Оплата в GRAM', 'Paid in GRAM')}`, T.t('У каждой свой номер от 1 до 555. Он выпадает случайно после оплаты.', 'Each has its own number from 1 to 555, drawn at random after payment.'), T.t(`С ${T.pct(c.card_min)} выпуска на кошельке: скидка ${T.pct(c.discount)}, вышивка ника и физическая карта.`, `With ${T.pct(c.card_min)} of the supply in the wallet: ${T.pct(c.discount)} off, name embroidery and a physical card.`), !c.sales ? T.t('Приём заказов пока закрыт.', 'Orders are not open yet.') : left ? `${T.t('Осталось', 'Left')} <b>${left}</b>` : T.t('Все кепки разобраны.', 'All caps are taken.')],
        keys: [[{ text: some ? T.t('Заказать', 'Order') : T.t('Посмотреть кепки', 'See the caps'), app: some ? '/order' : '/caps', icon: 'cap', blue: true }], [{ text: T.t('Заказы', 'Orders'), callback_data: 'm:orders', icon: 'orders' }, back(T)]] };
    },
    async plan(T, id, arg) {
      const n = /^[1-7]$/.test(arg || '') ? Number(arg) : 0, p = PLAN[n - 1], k = T.ru ? 0 : 2, post = p && /t\.me/.test(p[4]);
      return {
        img: n ? pic(`step${n}`) : pic('plan', !T.ru), head: n ? `${n}. ${p[k]}` : T.t('План Дурова', 'Durov’s plan'), text: [n ? p[k + 1] : T.t('Семь шагов для сети TON. Нажмите номер, чтобы открыть шаг.', 'Seven steps for the TON network. Tap a number to open a step.')],
        links: p && p[4] ? [[{ text: post ? T.t('Пост Дурова', 'Durov’s post') : T.t('Смотреть доклад', 'Watch the talk'), url: p[4], icon: post ? 'tg' : 'link' }]] : [],
        keys: [PLAN.map((_, i) => ({ text: String(i + 1), callback_data: `m:plan:${i + 1 === n ? 0 : i + 1}`, blue: i + 1 === n })), [{ text: T.t('План на сайте', 'Plan on the website'), app: n ? `/plan?step=${n}` : '/plan', icon: 'plan' }, back(T)]],
      };
    },
    async help(T) { return { img: pic('help'), head: T.t('Вопросы', 'Questions'), text: [T.t('Напишите вопрос прямо сюда, ответим в этом же чате.', 'Write your question right here, we will reply in this chat.')], links: [[{ text: T.t('Чат держателей', 'Holders chat'), url: PAGE.chat, icon: 'tg' }]], keys: [[back(T)]] }; },
  };
  const share = (url, text) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

  const bodyOf = (p, noImg) => ({ rich_message: { html: rich(p, noImg), skip_entity_detection: true }, reply_markup: { inline_keyboard: p.keys.map((r) => r.map((b) => key(b, cf.url))) } });
  const picBad = (e) => /photo|media|URL content|web ?page|image|file/i.test(e.message);
  const plain = (p) => ({ text: [p.head && `<b>${p.head}</b>`, ...p.text].filter(Boolean).join('\n\n'), parse_mode: 'HTML', link_preview_options: p.img ? { url: p.img, prefer_large_media: true, show_above_text: true } : { is_disabled: true }, reply_markup: { inline_keyboard: [...(p.links || []), ...p.keys].map((r) => r.map((b) => key(b, cf.url))) } });
  async function show(chat, p, edit) {
    const go = (extra) => (edit ? call('editMessageText', { chat_id: chat, message_id: edit, ...extra }) : call(extra.rich_message ? 'sendRichMessage' : 'sendMessage', { chat_id: chat, ...extra }));
    try { return await go(bodyOf(p)); } catch (e) {
      if (/not modified/i.test(e.message)) return null; if (e.code !== 400) throw e;
      for (const q of picBad(e) ? [p.clip && [{ ...p, clip: '' }], p.img && [p, true]].filter(Boolean) : []) try { return await go(bodyOf(...q)); } catch (_) { }
      if (edit) return show(chat, p); log(`бот: новый формат не принят, ${e.message}`); return call('sendMessage', { chat_id: chat, ...plain(p) });
    }
  }
  const draw = async (from, page, arg, edit) => { const id = from.id, T = tools(L(from)); if (page !== NICK && mem(id).ask) put(id, { ask: null, till: null }); return show(id, await (PAGES[page] || PAGES.home)(T, id, arg, from), edit); };

  const as = (id, body = {}, params = {}) => ({ s: { id: `bot:${id}`, wallet: walletOf(id), tg_id: id }, body, params, query: {} }), api = (k, q) => ctx.cards.routes[k](q);
  const DO = {
    async wear(T, id, [base, gem]) { await api('POST /api/card/look', as(id, { base, gem })); return ['color', T.t('Готово', 'Done')]; },
    async issue(T, id) { await api('POST /api/card', as(id)); return ['card', T.t('Карта выпущена', 'Card issued')]; },
    async nickme(T, id, _, from) { await api('POST /api/card/look', as(id, { nick: from.username || '' })); return ['card', T.t('Ник сохранён', 'Name saved')]; },
    async nickno(T, id) { await api('POST /api/card/look', as(id, { nick: '' })); return ['card', T.t('Ник убран', 'Name removed')]; },
    async lang(T, id, [l]) { put(id, { lang: l === 'en' ? 'en' : 'ru' }); return ['home', '']; },
  };
  async function invite(T, id) {
    const r = await api('POST /api/card/invite', as(id)), c = ctx.cards.mine(walletOf(id), null), url = ctx.bot.open ? `https://t.me/${ctx.bot.name}?start=m_${r.code}` : r.url;
    return { img: cardPic(c), head: T.t('Приглашение готово', 'The invite is ready'), text: [T.t('Отправьте его держателю, с которым хотите слить карты.', 'Send it to the holder you want to fuse with.'), `<code>${attr(url)}</code>`], keys: [[{ text: T.t('Отправить другу', 'Send to a friend'), url: share(url, T.t('Давай сольём карты MTONGA', 'Let’s fuse our MTONGA cards')), icon: 'share', blue: true }], [back(T, 'card')]] };
  }
  async function press(cb) {
    const id = cb.from.id, T = tools(L(cb.from)), g = /^m:([a-z]+)(?::(.+))?$/.exec(cb.data || ''), m = cb.message, done = (text, alert) => call('answerCallbackQuery', { callback_query_id: cb.id, ...(text ? { text: text.slice(0, 190), show_alert: !!alert } : {}) }).catch(() => {});
    if (!g) return false; if (!m || m.chat.type !== 'private') { await done(); return true; }
    if (ctx.often(`menu|${id}`, [40, 60])) { await done(T.t('Слишком часто. Подождите минуту.', 'Too often. Wait a minute.')); return true; }
    try {
      const [, what, rest = ''] = g;
      if (what === 'invite') { const p = await invite(T, id); await Promise.all([done(), show(id, p, m.message_id)]); } else if (DO[what]) { const [to, say] = await DO[what](T, id, rest.split(':'), cb.from); await Promise.all([done(say), draw(cb.from, to, undefined, m.message_id)]); } else await Promise.all([done(), draw(cb.from, what, rest || undefined, m.message_id)]);
    } catch (e) { if (!(e instanceof Oops)) log(`бот: меню, ${e.message}`); await done(e instanceof Oops ? T.t(e.ru, e.en) : T.t('Не получилось. Попробуйте ещё раз.', 'Something went wrong. Try again.'), true); }
    return true;
  }
  async function command(from, text) {
    const g = /^\/([a-z]+)(?:@\w+)?(?:\s+(\S+))?/i.exec(text) || [], code = /^m_([A-Za-z0-9_-]{32})$/.exec(g[2] || ''), T = tools(L(from)); if (ctx.often(`menu|${from.id}`, [40, 60])) return;
    if (code) return invited(from, code[1], T); const w = (g[1] || '').toLowerCase(), page = w === 'start' && WORD[g[2]] ? WORD[g[2]] : WORD[w] || 'home'; await draw(from, page, page === 'price' ? 'day' : undefined);
  }
  async function invited(from, code, T) {
    let r; try { r = await api('GET /api/card/invite/:code', as(from.id, {}, { code })); } catch (e) { return show(from.id, { img: pic('cards'), text: [e instanceof Oops ? T.t(e.ru, e.en) : T.t('Не получилось. Попробуйте ещё раз.', 'Something went wrong. Try again.')], keys: [[back(T)]] }); }
    const f = r.from, who = f.nick ? `@${esc(f.nick.replace(/^@/, ''))}` : T.t(`Держатель карты ${f.id}`, `The holder of card ${f.id}`);
    return show(from.id, { img: cardPic(f), head: T.t('Слияние карт', 'Card fusion'), text: r.mine ? [T.t('Это ваше приглашение. Отправьте его другому держателю.', 'This is your own invite. Send it to another holder.')] : [T.t(`<b>${who}</b> зовёт слить карты.`, `<b>${who}</b> invites you to fuse cards.`), T.t('Фон будет от карты друга, камни от вашей. Токены остаются у каждого.', 'The base comes from your friend’s card, the gems from yours. Tokens stay with each of you.')], keys: r.mine ? [[back(T, 'card')]] : [[{ text: T.t('Открыть приглашение', 'Open the invite'), app: `/card?m=${code}`, icon: 'fuse', blue: true }], [back(T)]] });
  }
  async function text(from, t) {
    const id = from.id, s = mem(id); if (s.ask !== NICK) return false; if (!(s.till > now())) { put(id, { ask: null, till: null }); return false; } const T = tools(L(from));
    try { await api('POST /api/card/look', as(id, { nick: t.trim() })); } catch (e) { await call('sendMessage', { chat_id: id, text: e instanceof Oops ? T.t(e.ru, e.en) : T.t('Не получилось. Попробуйте ещё раз.', 'Something went wrong. Try again.') }); return true; }
    await draw(from, 'card'); return true;
  }

  const shots = new Map(); let hours = null, asked = 0, asking = null;
  const points = (k) => { if (!hours) return null; const from = hours.at(-1)[0] - (k === 'week' ? 7 : 1) * DAY, l = hours.filter((x) => x[0] >= from); return l.length > 1 ? l : null; };
  try { const w = store.one("SELECT v FROM kv WHERE k = 'bot.hours'"); if (w) hours = JSON.parse(w.v); } catch (_) { }
  const candles = () => { if (now() < asked) return asking; asked = now() + 180; return (asking = (async () => { for (const u of [`${cf.url}/api/chart`, `${ctx.rates.GECKO}/ohlcv/hour?aggregate=1&limit=200&currency=usd`]) { try { const j = await ctx.rates.json(u), l = j.data.attributes.ohlcv_list.map((x) => [Number(x[0]), Number(x[4])]).filter((x) => x[0] > 0 && x[1] > 0).sort((a, b) => a[0] - b[0]); if (l.length < 2) continue; hours = l; store.run("INSERT INTO kv (k, v) VALUES ('bot.hours', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify(l)); return; } catch (e) { log(`график: ${e.message}`); } } asked = now() + 30; })()); };
  async function image(k, keep, make) {
    let s = shots.get(k); if (!s || s.to < Date.now()) { s = { to: Date.now() + keep * 1000, job: make() }; s.job.catch(() => { if (shots.get(k) === s) shots.delete(k); }); shots.delete(k); shots.set(k, s); if (shots.size > 40) shots.delete(shots.keys().next().value); } return s.job;
  }
  const give = (q, b, age) => { q.res.writeHead(200, { 'content-type': 'image/png', 'content-length': b.length, 'cache-control': `public, max-age=${age}` }); q.res.end(b); };
  async function cardShot(q) {
    const id = /^(\d{8})\.png$/.exec(q.params.file), c = id && await ctx.cards.routes['GET /api/card/:id']({ params: { id: id[1] } }); if (!c) throw new Oops(404, 'none', 'Такой карты нет.', 'No such card.');
    give(q, await image(`card:${c.id}:${c.base}:${c.gem}:${c.nick}:${c.face}`, DAY, () => Pic.card({ id: c.id, nick: c.nick, base: c.base, gem: c.gem, face: ctx.faces.path(c.face) })), 60);
  }
  async function priceShot(q) {
    const g = /^(day|week)-(ru|en)\.png$/.exec(q.params.file), T = g && tools(g[2]); if (!g) throw new Oops(404, 'none', 'Такой картинки нет.', 'No such image.'); await candles(); const l = points(g[1]), m = await ctx.rates.market(); if (!l) throw new Oops(503, 'market', 'График обновляется.', 'The chart is updating.');
    const ch = g[1] === 'day' && m.change_24h !== null ? m.change_24h : (m.price_usd / l[0][1] - 1) * 100;
    give(q, await image(`price:${q.params.file}`, 120, () => Pic.chart({ points: [...l, [Math.max(now(), l.at(-1)[0] + 1), m.price_usd]], big: T.usd(m.price_usd), side: T.pct(ch, true), up: ch >= 0 })), 60);
  }
  cardShot.limit = priceShot.limit = [120, 60];

  return {
    press, command, text, draw,
    routes: { 'GET /api/pic/card/:file': cardShot, 'GET /api/pic/price/:file': priceShot }, stop: () => Pic.stop(),
  };
}
module.exports = { create, PAGE, COMMANDS, ABOUT };
