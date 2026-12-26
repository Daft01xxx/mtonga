(() => {
  const { $, $$, en, on, pick, num, data, api, nap, copy, toast, isRu } = M, top = $('#me-top'), who = M.who; if (!top) return;
  en({ meTie: 'Link Telegram', meUn: 'Unlink', meL: 'Other orders', meMore: 'Show more' });
  const line = (e, t) => { e = typeof e === 'string' ? $(e) : e; if (e.textContent !== t) e.textContent = t; }, hide = (id, y) => { $(id).hidden = y; };

  let lost = false; const card = () => (who.me ? who.me.card : who.last && who.last.card) || null, off = () => !who.fail || who.fail.code === 'net';
  const head = () => {
    const w = who.me ? who.me.wallet : who.last, gone = lost && !who.me, is = w ? 'on' : gone ? 'lost' : 'none', c = card(); top.dataset.is = is; top.dataset.tone = is === 'on' && c ? c.base : 'blue';
    hide('#me-join', is === 'on'); hide('#me-buy', true); hide('#me-card', true);
    line('#me-join', is === 'lost' ? pick('Обновить', 'Reload') : pick('Подключить', 'Connect'));
    if (is !== 'on') { line('#me-n', is === 'none' ? pick('Подключите', 'Connect') : pick('Нет', 'No')); line('#me-u', is === 'none' ? pick('кошелёк', 'wallet') : off() ? pick('связи', 'connection') : pick('ответа', 'answer')); line('#me-t', is === 'none' ? pick('Здесь будут ваш баланс, карта и заказы.', 'Your balance, card and orders will be here.') : off() ? pick('Проверьте интернет, мы пробуем снова.', 'Check your internet, we keep trying.') : who.fail.text); return; }
    const n = w.units == null ? '…' : num(w.units), m = data.market, cost = w.usd != null ? w.usd : m && w.units != null ? w.units * m.price_usd : null;
    top.style.setProperty('--w', Math.max(who.em(n), 4.05)); line('#me-n', n); line('#me-u', 'MTONGA'); line('#me-pc', w.percent == null ? '\u00a0' : pick(`${who.pct(w.percent)} % выпуска`, `${who.pct(w.percent)}% of supply`)); line('#me-usd', cost === null ? '' : `≈ ${who.money(cost)}`);
    who.goals($('#me-goals'), w, c);
    hide('#me-buy', w.enough !== false); hide('#me-card', !w.enough); line('#me-buy', pick('Купить MTONGA', 'Buy MTONGA')); line('#me-card', c ? pick('Моя карта', 'My card') : pick('Выпустить карту', 'Get my card'));
  };
  $('#me-join').onclick = () => (lost && !who.me ? location.reload() : who.connect());

  let live = null, look = ''; const still = $('#me-still'), stage = $('#me-stage');
  const face = () => {
    const c = card(), k = c ? `${c.base}-${c.gem}-${c.id}-${c.nick || ''}` : 'blue'; if (k === look) return; look = k; const src = `img/mk-${c ? c.base : 'blue'}.webp`; if (still.getAttribute('src') !== src) still.src = src;
    if (live) live.set({ cards: [skin(c)], ...ink(c) });
  };
  const skin = (c) => (c ? { base: c.base, gem: c.fusion ? c.gem : null } : { base: 'blue' }), ink = (c) => (c ? { id: c.id, nick: c.nick || '' } : { id: '\u2022'.repeat(8), nick: '' });
  who.ready.then(() => { face(); if (!M.gl) return; return import(`/card3d.js${M.V}`).then(({ mount }) => { const c = card(); live = mount(stage, { mode: 'one', cards: [skin(c)], ...ink(c) }); live.on('ready', () => stage.classList.add('on')).on('qr', (from) => { const x = card(), u = `mtonga.tonclub.club/${x ? `holder?id=${x.id}` : 'card'}`; M.qr({ text: `https://${u}`, title: x ? pick(`Карта ${x.id}`, `Card ${x.id}`) : 'MTONGA CARD', note: u, from }); }); live.on('fail', () => { stage.classList.remove('on'); live = null; }); }); }).catch(() => { });

  const DONE = ['done', 'expired', 'cancelled'], STEP = ['paid', 'packing', 'sent', 'done'], SAY = { wait: ['Ждёт оплаты', 'Awaiting payment'], paid: ['Оплачен', 'Paid'], packing: ['Собираем', 'Packing'], sent: ['В пути', 'On the way'], done: ['Получен', 'Delivered'], review: ['Проверяем оплату', 'Checking the payment'], expired: ['Не оплачен', 'Not paid'], cancelled: ['Отменён', 'Cancelled'] };
  const LOOK = { blue: ['Синяя карта', 'Blue card'], pearl: ['Жемчужная карта', 'Pearl card'], violet: ['Фиолетовая карта', 'Violet card'], gold: ['Золотая карта', 'Gold card'], black: ['Чёрная карта', 'Black card'] };
  let list = null, bad = false, seen = '', all = false, lag = 0; const url = (o) => `/order?n=${encodeURIComponent(o.code)}`;
  const state = (o) => (o.state === 'wait' && o.until < Date.now() / 1000 + lag ? 'expired' : o.state), word = (o) => (o.kind === 'design' && STEP.includes(o.state) ? pick('Куплена', 'Bought') : pick(...SAY[state(o)]));
  const thing = (o) => (o.kind === 'design' ? pick(...(LOOK[o.design] || LOOK.blue)) : o.qty > 1 ? pick(`${o.color === 'black' ? 'Чёрные' : 'Синие'} кепки, ${o.qty} шт.`, `${o.qty} ${o.color === 'black' ? 'black' : 'blue'} caps`) : pick(o.color === 'black' ? 'Чёрная кепка' : 'Синяя кепка', o.color === 'black' ? 'Black cap' : 'Blue cap'));
  const shown = (o) => o.numbers && o.revealed, nums = (o) => `№\u00a0${o.numbers.join(', ')}`;
  const pale = () => { const box = $('#me-o'), t = top.dataset.tone, k = box.dataset.cap === 'black'; box.classList.toggle('pale', (t === 'gold' && !k) || (t === 'pearl' && k)); };
  const orders = () => {
    const box = $('#me-o'), go = $('#me-go'), s = data.shop; if (!list) { if (bad) { box.dataset.is = 'on'; line('#me-oh', pick('Заказы не загрузились', 'Orders did not load')); line('#me-op', pick('Попробуем ещё раз сами.', 'We will try again.')); go.hidden = true; } return; }
    const caps = list.filter((o) => o.kind !== 'design'), o = caps.find((x) => !DONE.includes(state(x))) || caps.find((x) => state(x) === 'done') || null, st = o && state(o), open = o && shown(o); box.dataset.is = 'on'; box.dataset.cap = o ? o.color : 'blue'; pale(); go.hidden = false; go.target = '';
    if (open && o.numbers.length === 1) box.style.setProperty('--n', who.em(nums(o)));
    box.classList.toggle('num', !!open && o.numbers.length === 1); box.classList.toggle('few', !!open && o.numbers.length > 1); box.classList.toggle('many', !!open && o.numbers.length > 4);
    if (!o) { line('#me-oh', pick('Кепка со своим номером', 'A cap with its own number')); line('#me-op', s && s.all ? pick(`Номер от 1 до ${num(s.all)} выпадет после оплаты.`, `Your number from 1 to ${num(s.all)} is drawn after payment.`) : ''); const own = !(s && s.sales === false); go.href = own ? '/order?c=blue' : 'https://mtonga.tonclub.club/caps'; if (!own) { go.target = '_blank'; go.rel = 'noopener'; } line(go, pick('Заказать кепку', 'Order a cap')); hide('#me-way', true); line('#me-os', ''); hide('#me-tr', true); }
    else {
      const spin = o.numbers && !o.revealed, less = st === 'review' && o.why === 'short' && o.until + 3300 > Date.now() / 1000 + lag; line('#me-oh', open ? nums(o) : spin ? pick('Номер ждёт вас', 'Your number is waiting') : st === 'wait' ? `${num(o.gram, 2)} GRAM` : less ? pick('Пришло меньше', 'Not enough yet') : pick('Перевод пришёл', 'Transfer received'));
      line('#me-op', less ? pick('Доплатите остаток, и заказ пойдёт дальше сам.', 'Send the rest and the order will continue by itself.') : st === 'review' ? pick('Сумма или срок не совпали с заказом. Разбираемся.', 'The amount or timing did not match the order. We are looking into it.') : thing(o));
      const at = STEP.indexOf(st); hide('#me-way', at < 0); $$('#me-way i').forEach((e, i) => e.classList.toggle('on', i <= at)); line('#me-os', less ? pick('Ждёт доплаты', 'Awaiting the rest') : word(o)); hide('#me-tr', !o.tracking); if (o.tracking) line('#me-tr span', o.tracking);
      go.href = url(o); line(go, spin ? pick('Крутить барабан', 'Spin the reels') : st === 'wait' ? pick('Оплатить', 'Pay') : less ? pick('Доплатить', 'Pay the rest') : pick('Открыть заказ', 'Open order'));
    }
    const rest = list.filter((x) => x !== o), cut = all ? rest : rest.slice(0, 5); hide('#me-l', !rest.length); hide('#me-more', cut.length === rest.length);
    $('#me-ul').replaceChildren(...cut.map((x) => { const li = document.createElement('li'), a = document.createElement('a'), i = document.createElement('img'), b = document.createElement('b'), t = document.createElement('span'); a.className = 'me-r'; a.href = url(x); i.src = x.kind === 'design' ? `img/card-${x.design}.webp` : `img/cap-${x.color}-640.webp`; i.alt = ''; i.width = 640; i.height = x.kind === 'design' ? 448 : 557; i.loading = 'lazy'; b.textContent = shown(x) ? nums(x) : thing(x); t.textContent = x.numbers && !x.revealed && state(x) !== 'cancelled' ? pick('Номер ещё не раскрыт', 'Number not revealed yet') : word(x); a.append(i, b, t); a.insertAdjacentHTML('beforeend', '<svg class="i"><use href="#i-out"/></svg>'); li.append(a); return li; }));
  };
  $('#me-more').onclick = () => { all = true; orders(); };
  $('#me-tr').onclick = async () => { await copy($('#me-tr span').textContent); const u = $('#me-tr use'); u.setAttribute('href', '#i-ok'); setTimeout(() => u.setAttribute('href', '#i-copy'), 1800); toast(pick('Трек-номер скопирован', 'Tracking number copied')); };
  const brief = (o) => Object.fromEntries(['code', 'kind', 'state', 'color', 'design', 'qty', 'gram', 'until', 'now', 'numbers', 'revealed', 'tracking', 'why'].map((k) => [k, o[k]]));
  const recall = () => { try { const x = JSON.parse(sessionStorage.getItem('mt_list')); if (x && x.a === ((who.last && who.last.address) || '')) list = x.l; } catch (_) { } };
  let bell = 0, busy = false; const ask = async () => {
    clearTimeout(bell); if (busy) return; busy = true;
    try { const { orders: l } = await api('orders'), key = JSON.stringify(l.map((x) => ({ ...x, now: 0 }))); if (l[0]) lag = l[0].now - Date.now() / 1000; bad = false; list = l; if (key !== seen) { seen = key; orders(); try { sessionStorage.setItem('mt_list', JSON.stringify({ a: was, l: l.map(brief) })); } catch (_) { } } } catch (_) { bad = !list; orders(); } busy = false;
    if (bad || list.some((o) => !DONE.includes(state(o)))) bell = setTimeout(() => (document.hidden ? 0 : ask()), 15_000);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (list || bad)) ask(); });

  const tie = () => { const t = who.me && who.me.tg, box = $('#me-g'); box.hidden = !who.me || !(t || who.me.tg_open !== false); box.classList.toggle('on', !!t); line('#me-gh', t ? pick('Telegram привязан', 'Telegram linked') : pick('Напишем о заказе в Telegram', 'Order updates in Telegram')); line('#me-gp', t ? (t.user ? `@${t.user}` : t.name || '') : ''); hide('#me-tie', !!t); hide('#me-un', !t || who.inApp); };
  $('#me-tie').onclick = async () => { await who.telegram(); };
  $('#me-un').onclick = async () => { try { await api('tg/leave', {}); await who.refresh(); toast(pick('Telegram отвязан', 'Telegram unlinked')); } catch (e) { toast(e.text); } };

  recall(); let was; const me = () => { head(); face(); pale(); tie(); const w = who.me && who.me.wallet, k = w ? w.address : ''; if (who.me && k !== was) { was = k; ask(); } };
  on('me', me); on('lang', () => { me(); orders(); }); on('data', () => { head(); orders(); });
  who.ready.then((x) => { if (!x) { lost = true; head(); ask(); } });
})();
