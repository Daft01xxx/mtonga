(() => {
  const { $, $$, api, pick, isRu, loc, num, on, toast, copy, nap, en } = M, root = $('#admin'); if (!root) return;
  const door = $('#ad-door'), nav = $('#ad-nav'), work = $('#ad-work'), pane = $('#ad-pane'), saver = $('#ad-save'), ask = $('#ad-ask'), net = $('#ad-net'), wide = matchMedia('(min-width:1101px)');
  en({ adH: 'MTONGA admin' });

  const h = (sel, a, ...kids) => {
    const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    if (a === null || typeof a !== 'object' || a.nodeType || Array.isArray(a)) { kids.unshift(a); a = {}; }
    for (const [k, v] of Object.entries(a)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat(4).filter((x) => x !== undefined && x !== null && x !== false && x !== '')); return e;
  };
  const NS = 'http://www.w3.org/2000/svg', ic = (ref) => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', ref); s.append(u); return s; };
  const btn = (cls, text, onclick, a = {}) => h(`button.btn.${cls}`, { type: 'button', onclick, ...a }, text);
  const PIC = { blue: 'img/cap-blue-640.webp', black: 'img/cap-black-640.webp', big: 'img/cap-blue-1070.webp' }, CARD = { blue: 'img/mk-blue.webp', pearl: 'img/mk-pearl.webp', violet: 'img/mk-violet.webp', gold: 'img/mk-gold.webp', black: 'img/mk-black.webp' };
  const cap = (color, cls = 'ad-cap') => h(`img.${cls}`, { src: PIC[color] || PIC.blue, alt: '', width: 640, height: 556, decoding: 'sync' }), card = (d, cls) => h(`img.${cls}`, { src: CARD[d] || CARD.blue, alt: '', width: 900, height: 630, decoding: 'sync' });

  const pl = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
  const rub = (v) => `${num(v)} ₽`, gram = (nano) => `${num(nano / 1e9, 2)} GRAM`, now = () => Date.now() / 1000;
  const when = (t) => new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t * 1000), clock = (t) => new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t * 1000);
  const ago = (t) => { const s = Math.max(0, now() - t); return s < 90 ? pick('сейчас', 'now') : s < 3600 ? `${Math.round(s / 60)} ${pick('мин', 'min')}` : s < 86400 ? `${Math.round(s / 3600)} ${pick('ч', 'h')}` : new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'short' }).format(t * 1000); };
  const land = (c) => { try { return new Intl.DisplayNames([loc()], { type: 'region' }).of(c); } catch (_) { return c; } };
  const phone = (p) => String(p || '').replace(/^\+7(\d{3})(\d{3})(\d\d)(\d\d)$/, '+7 $1 $2-$3-$4').replace(/^\+375(\d\d)(\d{3})(\d\d)(\d\d)$/, '+375 $1 $2-$3-$4');
  const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : ''), person = (p) => (p && (p.name || (p.user && `@${p.user}`) || p.id)) || '';
  const DESIGN = { blue: ['Синий', 'Blue'], pearl: ['Жемчужный', 'Pearl'], violet: ['Фиолетовый', 'Violet'], gold: ['Золотой', 'Gold'], black: ['Чёрный', 'Black'] }, dn = (d) => pick(...(DESIGN[d] || [d, d]));
  const goods = (o) => (o.kind === 'design' ? pick(`${dn(o.design)} фон карты`, `${dn(o.design)} card background`) : isRu() ? `${o.qty} ${o.color === 'black' ? pl(o.qty, 'чёрная', 'чёрные', 'чёрных') : pl(o.qty, 'синяя', 'синие', 'синих')} ${pl(o.qty, 'кепка', 'кепки', 'кепок')}` : `${o.qty} ${o.color} cap${o.qty > 1 ? 's' : ''}`);
  const plastic = (t) => { const g = /^(\d{8}) (\w+)\/(\w+)(?: (.+))?$/.exec(t); return g ? [g[1], g[2] === g[3] ? dn(g[2]).toLowerCase() : `${dn(g[2])} + ${dn(g[3])}`.toLowerCase(), g[4]].filter(Boolean).join(', ') : t; };
  const STATE = { wait: ['Ждёт оплаты', 'Awaiting payment'], paid: ['Новый', 'New'], packing: ['Собираем', 'Packing'], sent: ['В пути', 'On the way'], done: ['Получен', 'Received'], expired: ['Не оплачен', 'Not paid'], review: ['Проверить оплату', 'Check payment'], cancelled: ['Отменён', 'Cancelled'] };
  const stateOf = (o) => (o.kind === 'design' && o.state === 'paid' ? pick('Куплен', 'Bought') : pick(...STATE[o.state]));
  const no = (l) => `№ ${l.join(', ')}`;

  const S = { in: false, me: null, home: null, at: 0, sec: '', open: null, y: {}, set: null, down: false }, KEY = 'ad-draft';
  let D = {}; const blank = () => ({ notes: {}, tracks: {}, raw: {}, set: {}, post: {}, reply: {} });
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ id: S.me && S.me.id, D })); } catch (_) { } };
  const recall = () => { D = blank(); try { const x = JSON.parse(sessionStorage.getItem(KEY)); if (x && x.id === S.me.id) D = { ...D, ...x.D }; else sessionStorage.removeItem(KEY); } catch (_) { } };
  const unsaved = () => Object.values(D).some((x) => Object.keys(x).length);
  addEventListener('beforeunload', (e) => { if (S.in && unsaved()) e.preventDefault(); });
  const draft = (box, k, v, was) => { if (v === was || v === undefined) delete D[box][k]; else D[box][k] = v; keep(); };

  async function call(p, body, ms) {
    try { const r = await api(p, body, ms); link(true); return r; } catch (e) {
      if (e.code === 'admin') knock(); else if (e.code === 'net' || e.code === 'off' || (e.status >= 500 && e.code === 'crash')) link(false, e.code === 'crash');
      throw e;
    }
  }
  function link(ok, crash) {
    if (ok) S.at = now(); if (S.down === !ok) return; S.down = !ok; net.classList.toggle('on', !ok); net.inert = ok;
    if (!ok) net.replaceChildren(crash ? pick('Сбой сервера', 'Server error') : pick('Нет связи', 'No connection'), h('span', S.at ? pick(`Данные на ${clock(S.at)}`, `Data as of ${clock(S.at)}`) : ''), h('b', pick('Обновить', 'Retry')));
  }
  net.onclick = () => beat(true); addEventListener('online', () => S.in && beat(true));

  const seen = new WeakMap(), fresh2 = (el, ...x) => { const k = JSON.stringify([isRu(), ...x]); if (seen.get(el) === k && el.children.length) return false; seen.set(el, k); return true; };
  const slip = (e) => { if (!e.code && !e.text) console.error(e); };
  async function run(b, fn, say) {
    if (b.getAttribute('aria-busy')) return false; b.setAttribute('aria-busy', 'true'); if (say) say.textContent = '';
    try { await fn(); return true; } catch (e) { slip(e); if (say) { say.textContent = e.text || pick('Не получилось. Попробуйте ещё раз.', 'It did not work. Try again.'); say.scrollIntoView({ block: 'nearest' }); } else if (e.code !== 'admin') toast(e.text || pick('Не получилось', 'It did not work')); return false; } finally { b.removeAttribute('aria-busy'); }
  }
  const copier = (cls, text, get, a) => { const b = btn(cls, [ic('#i-copy'), h('span', text)], async () => { b.style.minWidth = `${b.offsetWidth}px`; await copy(get()); $('use', b).setAttribute('href', '#i-ok'); $('span', b).textContent = pick('Скопировано', 'Copied'); clearTimeout(b.t); b.t = setTimeout(() => { $('use', b).setAttribute('href', '#i-copy'); $('span', b).textContent = text; }, 1800); }, a); return b; };
  const tap = (text, get, cls = 'ad-copy') => h(`button.${cls}`, { type: 'button', onclick: async (e) => { const u = $('use', e.currentTarget); await copy(get); u.setAttribute('href', '#i-ok'); setTimeout(() => u.setAttribute('href', '#i-copy'), 1800); toast(pick('Скопировано', 'Copied')); } }, h('span', text), ic('#i-copy'));
  const out = (href, text) => h('a.link', { href, target: '_blank', rel: 'noopener' }, h('span', text), ic('#i-out'));

  const close = () => { if (ask.open) ask.close(); };
  function question({ title, text, yes, no: nope, red, opt }) {
    return new Promise((ok) => { let r = false; const tick = opt && h('input', { type: 'checkbox' }); ask.replaceChildren(h('h2', title), text && h('p', text), opt ? h('label.ad-opt', tick, h('span', opt)) : '', h('div.ad-two', btn(red ? 'ad-red' : 'blue', yes, () => { r = tick ? { opt: tick.checked } : true; close(); }), btn('ad-pale', nope || pick('Не надо', 'No'), close))); ask.onclose = () => ok(r); ask.showModal(); });
  }
  async function byBot(part) {
    const r = await call('admin/settings', part); if (!r.confirm) { S.set = r; return true; }
    const { num: n, hash, until } = r.confirm; let live = true, res = null;
    ask.replaceChildren(h('h2', pick('Введите это число', 'Enter this number')), h('p.ad-num', String(n)), h('p', { role: 'status' }, pick('Мы написали вам в Telegram: откройте письмо и введите число. Окно закроется само.', 'We messaged you on Telegram: open the message and enter the number. This window closes by itself.')), btn('ad-pale', pick('Отменить', 'Cancel'), close)); ask.onclose = () => { live = false; }; ask.showModal();
    while (live && now() < until + 20) { await nap(2500); if (!live) break; try { res = await call('admin/confirm', { hash }); } catch (e) { if (e.code === 'admin') { close(); throw e; } if (e.status && e.status !== 429 && e.status < 500) { close(); throw e; } continue; } if (res.state !== 'wait') break; }
    if (!live) { return false; } ask.onclose = null; close();
    if (res && res.state === 'ok') { S.set = res; return true; }
    throw { text: res && res.state === 'no' ? pick('В боте нажали отказ, всё осталось как было.', 'Declined in the bot, nothing has changed.') : pick('Время вышло, всё осталось как было.', 'Time ran out, nothing has changed.') };
  }

  let entry = 0;
  function knock(view) { const was = S.in; S.in = false; entry++; close(); link(true); if (was) { O.rows = O.full = O.next = P.rows = P.full = S.home = S.set = B.data = L.rows = W.rows = Y.rows = null; O.q = ''; tools.replaceChildren(); belt.replaceChildren(); list.replaceChildren(); work.replaceChildren(); pane.replaceChildren(); pane.classList.remove('on'); document.title = pick('Управление MTONGA', 'MTONGA admin'); } for (const e of [nav, work, pane]) e.hidden = true; saver.classList.remove('on'); saver.inert = true; door.hidden = false; root.dataset.at = 'door'; if (view) view(); else open(); }
  const plate = (tone, big, ...kids) => { door.dataset.tone = tone; door.replaceChildren(h('p.ad-hi', big), h('div.ad-do', kids), tone === 'sky' ? cap('big', 'ad-doorcap') : ''); };
  async function open() {
    const my = ++entry; let d, first; try { [d, first] = await Promise.all([api('admin-door'), api('admin/home').catch(() => null)]); } catch (e) {
      if (my !== entry) return; plate('ink', e.code === 'often' ? pick('Слишком часто', 'Too many requests') : pick('Нет связи с сервером', 'No connection to the server'), btn('white', pick('Попробовать ещё раз', 'Try again'), open)); await nap(6000); if (my === entry && !document.hidden) open(); return; }
    if (my !== entry) return; S.me = d.me;
    if (d.state === 'in') { S.home = first; return enter(); }
    if (d.state === 'no') return plate('ink', pick('У этого аккаунта нет доступа', 'This account has no access'), byKey(),
      h('p.ad-id', person(d.me), tap(`ID ${d.me.id}`, String(d.me.id), 'ad-idno')), h('div.ad-two', btn('white', pick('Войти другим аккаунтом', 'Use another account'), begin), btn('ad-night', pick('Выйти', 'Sign out'), (e) => run(e.currentTarget, async () => { await api('tg/leave', {}); open(); }))), h('p.ad-err', { role: 'alert' }));
    plate('sky', d.state === 'again' ? pick('Войдите ещё раз', 'Sign in again') : pick('Управление MTONGA', 'MTONGA admin'), byKey(), h('button.ad-tg', { type: 'button', onclick: begin }, ic('#g-telegram-logo'), pick('Войти через Telegram', 'Sign in with Telegram')), h('p.ad-err', { role: 'alert' }));
  }
  const secret = (name, label, auto) => { const i = h('input', { type: 'password', name, autocomplete: auto, maxlength: 200, placeholder: label, 'aria-label': label, autocapitalize: 'none', spellcheck: 'false' }), eye = h('button', { type: 'button', 'aria-label': pick('Показать пароль', 'Show the password'), 'aria-pressed': 'false', onclick: () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', String(on)); eye.textContent = on ? pick('Скрыть', 'Hide') : pick('Показать', 'Show'); i.focus(); } }, pick('Показать', 'Show')); return { i, box: h('div.ad-key', i, eye) }; };
  function byKey() {
    const { i, box } = secret('password', pick('Пароль', 'Password'), 'current-password'), err = h('p.ad-err', { role: 'alert' }), b = h('button.btn.blue', { type: 'submit' }, pick('Войти', 'Sign in'));
    i.addEventListener('input', () => { err.textContent = ''; });
    return h('form.ad-pass', { onsubmit: async (e) => { e.preventDefault(); if (!i.value.trim()) return i.focus(); const ok = await run(b, async () => { await api('admin-enter', { password: i.value }); if (M.who && M.who.refresh) M.who.refresh(); await open(); }, err); if (!ok) i.select(); } }, h('input.ad-who', { type: 'text', name: 'username', autocomplete: 'username', value: 'MTONGA', tabindex: '-1', 'aria-hidden': 'true', readonly: '' }), box, b, err);
  }
  function begin(ev) {
    return run(ev.currentTarget, async () => {
      const r = await api('tg/begin', { admin: true }), my = ++entry; let gone = false;
      plate('blue', String(r.num), h('p.ad-say', /[?&]start=in_/.test(r.url) ? pick('Откройте бота и нажмите это число', 'Open the bot and tap this number') : pick('Мы написали вам в Telegram. Откройте письмо и введите это число.', 'We messaged you on Telegram. Open the message and enter this number.')), h('div.ad-two', h('a.btn.white', { href: r.url, target: '_blank', rel: 'noopener' }, ic('#g-telegram-logo'), pick('Открыть бота', 'Open the bot')), btn('ad-night', pick('Отменить', 'Cancel'), () => { gone = true; open(); }))); door.classList.add('ad-count'); const end = () => door.classList.remove('ad-count');
      const back = () => { if (!document.hidden) wake(); }; let wake = () => {}; document.addEventListener('visibilitychange', back);
      (async () => { let st = 'wait'; while (my === entry && !gone && st === 'wait' && now() < r.until + 15) { await Promise.race([nap(2000), new Promise((ok) => { wake = ok; })]); if (document.hidden || my !== entry) continue; try { st = (await api(`tg/poll?code=${encodeURIComponent(r.code)}`)).state; } catch (_) { } }
        document.removeEventListener('visibilitychange', back); end(); if (my !== entry || gone) return; if (st === 'ok') { if (M.who && M.who.refresh) M.who.refresh(); return open(); }
        plate('ink', st === 'no' ? pick('Вход отменён', 'Sign-in cancelled') : pick('Время вышло', 'Time ran out'), btn('white', pick('Начать заново', 'Start again'), begin), h('p.ad-err', { role: 'alert' })); })();
    }, $('.ad-err', door));
  }
  function enter() { recall(); S.in = true; root.dataset.at = 'in'; door.hidden = true; door.replaceChildren(); for (const e of [nav, work, pane]) e.hidden = false; S.sec = ''; S.open = null; show(); beat(true); }

  const parse = () => { let a = ''; try { a = decodeURIComponent(location.hash.slice(1)); } catch (_) { } const [s, id] = a.split('/'); return Object.hasOwn(SEC, s) ? [s, SEC[s].pane ? id || null : null] : ['orders', null]; };
  function go(sec, id = null, swap = false) { const u = `#${sec}${id ? `/${id}` : ''}`; if (u !== location.hash) history[swap ? 'replaceState' : 'pushState']({ deep: !swap && !!id }, '', u); show(); }
  const shut = () => { if (history.state && history.state.deep) history.back(); else go(S.sec, null, true); };
  const pickRow = (sec, id) => go(sec, id, wide.matches);
  addEventListener('popstate', () => S.in && show()); wide.addEventListener('change', () => S.in && redraw());
  function show() {
    const [sec, id] = parse(), x = SEC[sec];
    if (sec !== S.sec) { if (S.sec) S.y[S.sec] = scrollY; S.sec = sec; root.dataset.sec = sec; root.classList.toggle('ad-split', !!x.pane); drawNav(); x.draw(); scrollTo({ top: S.y[sec] || 0, behavior: 'instant' }); x.load(); }
    openPane(id); drawSaver();
  }
  function redraw() { drawNav(); SEC[S.sec].draw(); if (SEC[S.sec].pane) SEC[S.sec].pane(S.open, true); drawSaver(); }
  function drawNav() {
    const c = S.home || {}, dirty = { ...Object.fromEntries([...Object.keys(D.raw), ...Object.keys(D.set)].map((k) => [home(k), 1])), ...(Object.keys(D.post).length ? { events: 1 } : {}) }, mark = { orders: (c.paid || 0) + (c.review || 0) + (c.unknown || 0) + (c.extra || 0), support: c.support || 0 }, moved = nav.dataset.at !== S.sec; if (!fresh2(nav, mark, dirty, S.sec)) return; nav.dataset.at = S.sec;
    nav.setAttribute('aria-label', pick('Разделы управления', 'Admin sections'));
    nav.replaceChildren(...Object.entries(SEC).map(([k, x]) => h('button', { type: 'button', 'aria-current': k === S.sec && 'page', onclick: () => { if (k === S.sec) scrollTo({ top: 0, behavior: M.calm ? 'instant' : 'smooth' }); else go(k); } }, pick(...x.name), mark[k] ? h('b', String(mark[k])) : dirty[k] ? h('i', { role: 'img', 'aria-label': pick('есть несохранённое', 'unsaved changes') }) : null)));
    const mid = () => { const a = $('[aria-current]', nav); if (a && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2; }; if (moved) { mid(); document.fonts.ready.then(mid); }
    document.title = `${mark.orders + mark.support ? `(${mark.orders + mark.support}) ` : ''}${pick('Управление MTONGA', 'MTONGA admin')}`;
  }
  let from = null;
  function openPane(id) {
    const x = SEC[S.sec]; if (!x.pane) { pane.classList.remove('on'); pane.inert = true; S.open = null; return; }
    if (!id && wide.matches) { const f = x.first && x.first(); if (f) { history.replaceState({ deep: false }, '', `#${S.sec}/${f}`); id = f; } }
    const was = S.open; S.open = id; const up = !!id && !wide.matches; if (up && !pane.classList.contains('on')) from = document.activeElement;
    pane.inert = !id && !wide.matches; pane.classList.toggle('on', !!id); for (const e of [work, nav]) e.inert = up;
    $$('.ad-row', work).forEach((r) => r.setAttribute('aria-current', String(r.dataset.id === id)));
    if (id || wide.matches) x.pane(id, id !== was); if (up && id !== was) pane.focus({ preventScroll: true });
    if (!id && was && from && from.isConnected && !wide.matches) { from.focus({ preventScroll: true }); from = null; }
  }
  pane.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wide.matches) shut(); });
  function fill(fresh, top, body, foot) {
    const y = fresh ? 0 : ($('.ad-body', pane) || {}).scrollTop || 0;
    pane.replaceChildren(h('div.ad-top', h('button.ad-back', { type: 'button', onclick: shut }, ic('#g-caret-left'), h('span', pick(...SEC[S.sec].name))), top), h('div.ad-body', body), foot ? h('div.ad-foot', foot) : ''); $('.ad-body', pane).scrollTop = y;
  }
  const quiet = (color = 'big') => { pane.replaceChildren(h('div.ad-quiet', cap(color))); };

  let timer = 0, beating = false;
  async function beat(all) {
    clearTimeout(timer); if (!S.in) return; if (!document.hidden && !beating) { beating = true;
      try { const was = S.home, x = await call('admin/home'); S.home = x; S.me = x.me; if (S.in) { if (was && x.paid > was.paid) toast(pick('Новый заказ', 'New order')); drawNav(); if (S.sec === 'orders') drawBelt(); if (SEC[S.sec].tick) await SEC[S.sec].tick(all, was); } } catch (e) { slip(e); } beating = false; }
    clearTimeout(timer); if (S.in) timer = setTimeout(beat, S.down ? 6000 : S.sec === 'support' && S.open ? 10000 : 20000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.in) beat(true); });

  const F = { paid: 'state=paid&kind=cap&old=1', packing: 'state=packing&old=1', sent: 'state=sent&old=1', review: 'state=review&old=1', all: '', wait: 'state=wait', done: 'state=done', off: 'state=expired,cancelled', design: 'kind=design' };
  const O = { f: 'paid', q: '', rows: null, next: null, seq: 0, full: null, did: null, err: '' }, belt = h('div.ad-belt'), tools = h('div.ad-tools'), list = h('div.ad-list');
  const empty = { packing: ['На сборке пусто', 'Nothing is being packed'], sent: ['В пути ничего нет', 'Nothing on the way'], review: ['Спорных оплат нет', 'No payments to check'], all: ['Заказов ещё не было', 'No orders yet'], wait: ['Никто не платит прямо сейчас', 'Nobody is paying right now'], done: ['Полученных пока нет', 'Nothing received yet'], off: ['Отменённых нет', 'Nothing cancelled'], design: ['Фоны ещё не покупали', 'No backgrounds bought yet'] };
  const setF = (f) => { O.f = f; O.q = ''; const i = $('input', tools); if (i) i.value = ''; O.swap = true; drawTools(); drawBelt(); loadO(true); };
  function hold(paint) {
    const top = (e) => e.getBoundingClientRect().top, was = scrollY > 60 ? $$('.ad-row[data-id]', list).filter((e) => top(e) > 50).slice(0, 12).map((e) => [e.dataset.id, top(e)]) : []; paint();
    for (const [id, t] of was) { const e = $(`[data-id="${CSS.escape(id)}"]`, list); if (e) { if (Math.abs(top(e) - t) > 1) scrollBy({ top: top(e) - t, behavior: 'instant' }); return; } }
  }
  const few = (l) => (l.length > 4 ? `${no(l.slice(0, 3))} +${l.length - 3}` : no(l));
  const lost = (c) => c.unknown + (c.extra || 0) + (c.refund || 0);
  function drawBelt() {
    if (fresh2(belt, S.home, O.f, O.q)) hold(paintBelt);
  }
  function paintBelt() {
    const c = S.home, n = (k) => (c ? num(c[k]) : '\u00a0'), on2 = (k) => String(!O.q && O.f === k), t = c && c.todo, bad = c && c.chain && !c.chain.ok;
    const cell = (k, word, cls) => h(`button.ad-cell.${cls}`, { type: 'button', 'aria-pressed': on2(k), onclick: () => setF(k) }, h('b', n(k)), h('span', word));
    const todo = t && ({ paid: pick(`Собрать ${few(t.numbers)}`, `Pack ${few(t.numbers)}`), packing: pick(`Отправить ${few(t.numbers)}`, `Send ${few(t.numbers)}`), review: pick('Проверить оплату', 'Check the payment') })[t.state];
    belt.replaceChildren(...[
      h('div.ad-new', h('button.ad-cell', { type: 'button', 'aria-pressed': on2('paid'), 'data-n': c ? String(c.paid).length : 1, onclick: () => setF('paid') }, h('b', n('paid')), h('span', c ? pick(pl(c.paid, 'новый заказ', 'новых заказа', 'новых заказов'), c.paid === 1 ? 'new order' : 'new orders') : '\u00a0')),
        h('p', c && !c.sum.all.orders ? '' : c ? [h('span', pick('за сутки', 'last 24 h')), rub(c.sum.day.rub), h('span', pick('всего', 'total')), rub(c.sum.all.rub)].map((x) => (typeof x === 'string' ? h('b', x) : x)) : '\u00a0'),
        todo ? btn('white', [h('span', todo), ic('#g-arrow-right')], () => pickRow('orders', t.code)) : c && !c.sales ? btn('white', [h('span', pick('Приём заказов закрыт', 'Orders are closed')), ic('#g-arrow-right')], () => go('shop')) : h('div.ad-hold', !c ? '' : c.sum.all.orders ? pick('Всё собрано и отправлено', 'Everything is packed and sent') : pick('Первый заказ появится здесь сам', 'The first order will show up by itself'))),
      cell('review', pick('Проверить', 'To check'), 'ad-ink'), cell('packing', pick('Собираем', 'Packing'), 'ad-deep'), cell('sent', pick('В пути', 'On the way'), 'ad-sky'),
      bad || (c && c.chain && c.chain.stuck) ? h('p.ad-alarm', bad ? pick(`Сеть TON не читается с ${clock(c.chain.bad_since)}. Оплаты появятся, когда связь вернётся.`, `TON has been unreadable since ${clock(c.chain.bad_since)}. Payments will show up once it is back.`) : pick(`Не записалось переводов: ${c.chain.stuck}. Сервер пробует снова.`, `Payments not recorded: ${c.chain.stuck}. The server keeps trying.`)) : '',
      c && !c.rate && c.sales ? h('p.ad-alarm', pick('Нет курса GRAM, новые заказы не оформить.', 'No GRAM rate, new orders cannot be placed.')) : '',
      c && c.deaf ? h('p.ad-alarm', pick('Бот не может вам написать. Откройте его в Telegram и нажмите «Старт».', 'The bot cannot message you. Open it in Telegram and press Start.')) : '',
      c && lost(c) ? h('button.ad-lost', { type: 'button', onclick: () => pickRow('orders', 'payments') }, h('b', num(lost(c))), h('span', lost(c) > c.unknown ? pick(`${pl(lost(c), 'перевод', 'перевода', 'переводов')} нужно разобрать`, `payment${lost(c) > 1 ? 's' : ''} to sort out`) : pick(`${pl(c.unknown, 'перевод', 'перевода', 'переводов')} без номера заказа`, `payment${c.unknown > 1 ? 's' : ''} without an order code`)), ic('#g-caret-right')) : '',
    ].filter(Boolean));
  }
  const moved = new Map(), fits = (o) => { const a = !O.q && /state=([\w,]+)/.exec(F[O.f]), b = !O.q && /kind=(\w+)/.exec(F[O.f]); return (!a || a[1].split(',').includes(o.state)) && (!b || b[1] === o.kind); };
  let typing = 0;
  function drawTools() {
    const chips = [['all', 'Все', 'All'], ['wait', 'Ждут оплаты', 'Awaiting payment'], ['done', 'Получены', 'Received'], ['off', 'Отменены', 'Cancelled'], ['design', 'Фоны карт', 'Backgrounds']];
    if (!$('input', tools)) tools.append(h('label.ad-find', ic('#g-magnifying-glass'), h('input', { type: 'search', enterkeyhint: 'search', autocomplete: 'off', value: O.q, oninput: (e) => { clearTimeout(typing); typing = setTimeout(() => { O.q = e.target.value.trim(); O.swap = true; drawTools(); drawBelt(); loadO(true); }, 300); } })), h('div.ad-chips'));
    const i = $('input', tools); i.placeholder = pick('Номер, имя, телефон, трек', 'Number, name, phone, tracking'); i.setAttribute('aria-label', pick('Поиск заказа', 'Search orders'));
    if (fresh2($('.ad-chips', tools), O.f, O.q, S.home && S.home.wait)) $('.ad-chips', tools).replaceChildren(...chips.map(([k, a, b]) => h('button', { type: 'button', 'aria-pressed': String(!O.q && O.f === k), onclick: () => setF(k) }, pick(a, b), k === 'wait' && S.home && S.home.wait ? h('b', String(S.home.wait)) : '')));
  }
  function rowO(o, mixed) {
    const n = o.numbers || [], show = n.length > 3 ? 2 : 3, more = n.length - show, pay = o.kind === 'design' && !o.rub ? gram(o.nano) : rub(o.rub);
    return h('button.ad-row', { type: 'button', 'data-id': o.code, 'aria-current': String(S.open === o.code), onclick: () => pickRow('orders', o.code) }, o.kind === 'design' ? card(o.design, 'ad-mini') : cap(o.color, 'ad-mini'),
      h('span.ad-main', h('b', n.length ? [h('i', { class: n.length > 2 ? 'ad-many' : null }, n.slice(0, show).join(', ')), more > 0 ? h('small', `+${more}`) : ''] : h('i.ad-words', o.kind === 'design' ? pick(`${dn(o.design)} фон`, `${dn(o.design)} background`) : pick(`${o.qty} ${pl(o.qty, 'кепка', 'кепки', 'кепок')}`, `${o.qty} cap${o.qty > 1 ? 's' : ''}`))), h('span', o.kind === 'design' ? o.code : o.name)),
      h('span.ad-side', h('b', pay), h('span', mixed ? stateOf(o) : `${n.length ? `${o.qty} ${pick('шт.', 'pcs')}, ` : ''}${ago(o.paid_at || o.at)}`)));
  }
  function drawO() {
    const mixed = !!O.q || ['all', 'off', 'design'].includes(O.f), y = O.rows;
    list.replaceChildren(...(!y ? (O.err ? [h('div.ad-none', h('p', O.err), btn('white', pick('Ещё раз', 'Retry'), () => loadO(true)))] : Array.from({ length: 4 }, () => h('div.ad-row.ad-ghost'))) : y.length ? y.map((o) => rowO(o, mixed)) : O.f === 'paid' && !O.q ? [h('div.ad-none.ad-idle', cap('big'))] : [h('div.ad-none', h('p', O.q ? pick('Ничего не нашлось', 'Nothing found') : pick(...empty[O.f])))]), O.next ? h('button.ad-more', { type: 'button', onclick: (e) => run(e.currentTarget, () => loadO(false, true)) }, pick('Показать ещё', 'Show more')) : '');
  }
  async function loadO(fresh, more) {
    if (O.busy && !fresh && !more) return O.busy; return (O.busy = readO(fresh, more).finally(() => { O.busy = null; }));
  }
  async function readO(fresh, more) {
    const my = ++O.seq, q = O.q ? `q=${encodeURIComponent(O.q)}` : F[O.f]; if (fresh) list.setAttribute('aria-busy', 'true');
    try {
      const r = await call(`admin/orders?${q}${more ? `&before=${O.next}` : !fresh && O.rows ? `&n=${O.rows.length}` : ''}`); if (my !== O.seq || !S.in) return;
      const edge = !more && !fresh && r.next && O.rows && O.rows.length > r.orders.length ? r.next : 0, side = /old=1/.test(q) ? 1 : -1, far = (o) => (o.id - edge) * side > 0;
      const tail = edge ? [...new Map([...O.rows, ...(O.q ? [] : [...moved.values()].filter((o) => !O.next || (O.next - o.id) * side >= 0))].map((o) => [o.id, moved.get(o.code) || o])).values()].filter((o) => far(o) && fits(o)).sort((x, y) => (x.id - y.id) * side) : [];
      const rows = more ? [...O.rows, ...r.orders] : [...r.orders, ...tail], next = edge ? O.next : r.next, same = JSON.stringify(rows) === JSON.stringify(O.rows) && next === O.next; O.rows = rows; O.next = next; if (fresh) moved.clear(); O.err = ''; if (fresh) drawO(); else if (!same) hold(drawO);
      const jump = O.swap && !rows.some((o) => o.code === S.open); O.swap = false;
      if (S.sec === 'orders' && wide.matches && (!S.open || jump)) { if (S.open) history.replaceState({ deep: false }, '', '#orders'); openPane(null); }
    } catch (e) { slip(e); if (my !== O.seq || !S.in) return; O.err = e.text || ' '; if (!O.rows || fresh) { O.rows = null; O.next = null; drawO(); } else if (more) throw e; } finally { if (my === O.seq) list.removeAttribute('aria-busy'); }
  }

  const parcel = (o) => [o.name, o.phone, `${land(o.country)}, ${o.address}`].join('\n');
  async function paneO(code, fresh) {
    if (!code) return quiet();
    if (code === 'payments') return panePay(fresh);
    const row = (O.rows || []).find((x) => x.code === code), have = O.full && O.full.code === code ? O.full : null;
    if (have) drawFull(have, fresh); else if (row) drawFull(row, true); else fill(true, '', h('div.ad-tag', { 'data-s': 'done' }));
    if (!have || (row && row.updated_at !== have.updated_at) || fresh) await fetchO(code, !!have);
  }
  async function fetchO(code, soft) {
    try { const o = await call(`admin/orders/${encodeURIComponent(code)}`); const same = O.full && JSON.stringify(O.full) === JSON.stringify(o); O.full = o; if (S.open === code && S.sec === 'orders' && !same) drawFull(o); }
    catch (e) { slip(e); if (S.open !== code || soft || !S.in) return; fill(true, '', h('div.ad-none', h('p', e.text), btn('blue', pick('Ещё раз', 'Retry'), () => fetchO(code)))); }
  }
  const took = (o) => { moved.set(o.code, o); O.full = o; if (S.open === o.code) drawFull(o); beat(); loadO(); };
  async function step(b, o, body, say) {
    return run(b, async () => { try { const r = await call(`admin/orders/${o.code}`, body.state ? { ...body, from: o.state, paid: o.paid_nano || 0 } : body); if (body.tracking !== undefined) draft('tracks', o.code); O.did = o.code; took(r); } catch (e) { if (e.code === 'state' || e.code === 'none') { await fetchO(o.code, true); loadO(); toast(e.text); return; } throw e; } }, say);
  }
  async function drop(b, o, err) {
    const n = o.numbers || [], a = await question({ title: pick('Отменить заказ?', 'Cancel the order?'), text: pick(`${gram(o.paid_nano)} нужно вернуть вручную, адрес останется в заказе.`, `${gram(o.paid_nano)} must be returned by hand, the address stays in the order.`), opt: n.length ? pick(`Вернуть ${no(n)} в продажу`, `Put ${no(n)} back on sale`) : '', yes: pick('Отменить заказ', 'Cancel the order'), no: pick('Оставить', 'Keep it'), red: true });
    if (a) step(b, o, { state: 'cancelled', ...(n.length ? { free: a.opt } : {}) }, err);
  }
  async function gave(b, p, err, then) {
    if (!(await question({ title: pick(`${gram(p.nano)} возвращены?`, `${gram(p.nano)} returned?`), text: pick('Перевод уйдёт из списка.', 'The payment leaves the list.'), yes: pick('Да, возвращены', 'Yes, returned') }))) return;
    run(b, async () => { await call(`admin/payments/${encodeURIComponent(p.tx)}`, { returned: true }); beat(); await then(); }, err);
  }
  function drawFull(o, fresh) {
    const full = !!o.payments, n = o.numbers || [], cp = o.kind === 'cap', back = (o.next || []).find((s) => ({ paid: 'packing', packing: 'sent', sent: 'done' })[s] === o.state), err = h('p.ad-err', { role: 'alert' }), t = o.paid_at || o.at;
    const tag = h('div.ad-tag', { 'data-s': o.state }, h('p.ad-st', h('b', stateOf(o)), h('span', when(t))), n.length ? h('p.ad-nos', { 'data-n': n.length > 3 ? 4 : n.length, 'data-more': n.length > 6 }, n.map((x) => h('b', String(x)))) : h('p.ad-nos', { 'data-n': 'w' }, h('b', goods(o))), n.length ? h('p.ad-what', goods(o)) : '', cp ? cap(o.color) : card(o.design, 'ad-cap.ad-mk'));
    const extra = [o.stitch && [o.qty > 1 ? pick('Вышить на каждой кепке', 'Embroider on every cap') : pick('Вышить', 'Embroider'), o.stitch], o.plastic && [pick('Вложить карту', 'Add the card'), plastic(o.plastic)]].filter(Boolean);
    const add = extra.length ? h('div.ad-extra', extra.map(([a, b]) => h('p', a, h('b', b)))) : '';
    const post = !cp ? '' : h('div.ad-post', h('p.ad-name', o.name), full ? [h('a.ad-tel', { href: `tel:${o.phone}` }, phone(o.phone)), h('p.ad-adr', `${land(o.country)}, ${o.address}`), copier('dark', pick('Скопировать для СДЭК', 'Copy for the courier'), () => parcel(o))] : h('p.ad-adr', '\u00a0'));
    const track = full && cp && (o.tracking || ['sent', 'done'].includes(o.state)) && o.state !== 'packing' ? trackBox(o) : '';
    const lack = o.nano - (o.paid_nano || 0), over = o.paid_nano ? -lack : 0;
    const pay = !full || (!o.paid_nano && o.state !== 'wait') ? '' : h('div.ad-pay', o.state === 'review' ? reviewBox(o, lack) : [h('p.ad-sum', o.rub ? rub(o.rub) : gram(o.nano)), h('p', o.paid_nano ? pick(`Пришло ${gram(o.paid_nano)}`, `Received ${gram(o.paid_nano)}`) : pick(`Ждём ${gram(o.nano)} до ${clock(o.until)}`, `Waiting for ${gram(o.nano)} until ${clock(o.until)}`))],
      over >= 1e7 ? h('p.ad-note', pick(`Переплата ${gram(over)}`, `Overpaid by ${gram(over)}`)) : '', o.payments.filter((p) => p.how === 'extra').map((p) => (p.returned_at ? h('p', pick(`Лишний перевод ${gram(p.nano)} возвращён`, `Extra payment of ${gram(p.nano)} returned`)) : h('div.ad-from', h('p.ad-note', pick(`Лишний перевод ${gram(p.nano)}`, `Extra payment of ${gram(p.nano)}`)), h('button.ad-gave', { type: 'button', onclick: (e) => gave(e.currentTarget, p, err, () => fetchO(o.code, true)) }, pick('Отметить возврат', 'Mark returned'))))),
      o.holds && !o.holds.perks && (o.discount || o.stitch || o.plastic) ? h('p.ad-note', pick(`Заказывал держателем, сейчас у него ${num(o.holds.percent, 2)} %`, `Ordered as a holder, now has ${num(o.holds.percent, 2)}%`)) : '',
      o.rub ? h('dl.ad-dl', [[pick(o.qty > 1 ? 'Кепки' : 'Кепка', o.qty > 1 ? 'Caps' : 'Cap'), rub(o.rub_caps)], [pick('Доставка', 'Delivery'), rub(o.rub_ship)], o.discount ? [pick('Скидка держателю', 'Holder discount'), `−${rub(o.discount)}`] : null, [pick('Курс', 'Rate'), `${num(o.rate, 2)} ₽`]].filter(Boolean).map(([a, b]) => [h('dt', a), h('dd', b)])) : '',
      o.payer ? h('div.ad-from', h('span', pick('Плательщик', 'Payer')), tap(short(o.payer), o.payer)) : '', o.tx ? out(`https://tonviewer.com/transaction/${o.tx}`, pick('Перевод в сети', 'Transaction')) : '');
    const debt = full && o.state === 'cancelled' && o.paid_nano ? o.payments.filter((p) => !['extra', 'other'].includes(p.how)) : [], owe = debt.filter((p) => !p.returned_at), sumOf = (l) => l.reduce((n2, p) => n2 + p.nano, 0);
    const give = !debt.length ? '' : !owe.length ? h('div.ad-pay', h('p.ad-sum', pick(`Вернули ${gram(sumOf(debt))}`, `Returned ${gram(sumOf(debt))}`)), h('p', when(Math.max(...debt.map((p) => p.returned_at))))) : h('div.ad-pay', h('p.ad-sum', pick(`Вернуть ${gram(sumOf(owe))}`, `Return ${gram(sumOf(owe))}`)), owe.map((p) => [owe.length > 1 ? h('p', gram(p.nano)) : '', h('p.ad-full', p.sender || o.payer), copier('dark', pick('Скопировать адрес', 'Copy address'), () => p.sender || o.payer), h('button.ad-undo', { type: 'button', onclick: (e) => gave(e.currentTarget, p, err, () => fetchO(o.code, true)) }, pick('Отметить возврат', 'Mark returned'))]));
    const say = full && o.tg && o.tg.id ? h('div.ad-buyer', h('b', person(o.tg)), o.tg.user ? out(`https://t.me/${encodeURIComponent(o.tg.user)}`, pick('Написать в Telegram', 'Message on Telegram')) : tap(`ID ${o.tg.id}`, String(o.tg.id))) : full && cp && ['paid', 'packing', 'sent', 'review'].includes(o.state) ? h('p.ad-state', pick('Telegram не привязан, связь только по телефону', 'No Telegram linked, phone only')) : '';
    fill(fresh, tap(`MT-${o.code}`, `MT-${o.code}`), [tag, add, o.state === 'review' ? [pay, post] : [post, track, give || pay], say, full ? noteBox(o) : '', full && o.log.length ? h('details.ad-log', h('summary', pick('История', 'History')), o.log.map((x) => h('p', h('span', when(x.at)), logText(x)))) : '', full && ['paid', 'packing'].includes(o.state) && (o.next || []).includes('cancelled') ? h('button.ad-undo.ad-drop', { type: 'button', onclick: (e) => drop(e.currentTarget, o, err) }, pick('Отменить заказ', 'Cancel the order')) : ''], full ? footO(o, back, err) : h('div.ad-blank'));
  }
  function reviewBox(o, lack) {
    if (o.why === 'late') return [h('p.ad-sum', pick('Оплачено слишком поздно', 'Paid too late')), h('p', pick(`Пришло ${gram(o.paid_nano)}, срок вышел ${when(o.until)}. Курс и цена с тех пор могли измениться.`, `Received ${gram(o.paid_nano)}, the deadline was ${when(o.until)}. The rate and price may have changed since.`))];
    if (o.why !== 'short') return [h('p.ad-sum', o.kind === 'cap' ? pick('Кепок не хватило', 'Not enough caps') : pick('Этот фон уже куплен', 'Already owned')), h('p', pick(`Деньги пришли полностью, ${gram(o.paid_nano)}.`, `Paid in full, ${gram(o.paid_nano)}.`))];
    const bar = h('i'); bar.style.transform = `scaleX(${Math.max(.02, o.paid_nano / o.nano)})`; return [h('p.ad-sum', pick(`Не хватает ${gram(lack)}`, `${gram(lack)} short`)), h('div.ad-part', bar), h('p', pick(`Пришло ${num(o.paid_nano / 1e9, 2)} из ${gram(o.nano)}`, `Received ${num(o.paid_nano / 1e9, 2)} of ${gram(o.nano)}`))];
  }
  function noteBox(o) {
    const st = h('p.ad-state', { role: 'status' }), v = D.notes[o.code] ?? o.note, i = h('textarea', { rows: 2, maxlength: 2000, 'aria-label': pick('Заметка к заказу', 'Order note'), placeholder: pick('Заметка для себя', 'Note to self'), value: v });
    const save = async () => { const x = i.value.trim(); if (x === o.note) { draft('notes', o.code); st.textContent = ''; return; } st.textContent = pick('Сохраняем', 'Saving'); try { const r = await call(`admin/orders/${o.code}`, { note: x }); o.note = r.note; if (O.full && O.full.code === o.code) { O.full.note = r.note; O.full.updated_at = r.updated_at; } if (i.value.trim() === x) draft('notes', o.code); st.textContent = pick('Сохранено', 'Saved'); } catch (e) { st.replaceChildren(h('b', e.text || ''), h('button', { type: 'button', onclick: save }, pick('Сохранить ещё раз', 'Save again'))); } };
    i.addEventListener('input', () => { draft('notes', o.code, i.value, o.note); st.textContent = ''; grow(i); }); i.addEventListener('change', save); if (D.notes[o.code] !== undefined) st.replaceChildren(h('b', pick('Не сохранено', 'Not saved')), h('button', { type: 'button', onclick: save }, pick('Сохранить', 'Save')));
    requestAnimationFrame(() => grow(i)); return h('div.ad-memo', i, st);
  }
  const grow = (i) => { i.style.height = 'auto'; i.style.height = `${Math.min(i.scrollHeight, 220)}px`; };
  const trackIn = (o, a = {}) => h('input.ad-in', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 60, placeholder: pick('Трек-номер', 'Tracking number'), 'aria-label': pick('Трек-номер', 'Tracking number'), value: D.tracks[o.code] ?? o.tracking, oninput: (e) => draft('tracks', o.code, e.target.value, o.tracking), ...a });
  function trackBox(o) {
    const err = h('p.ad-err', { role: 'alert' }), i = trackIn(o), b = btn('blue', pick('Сохранить', 'Save'), () => step(b, o, { tracking: i.value.trim() }, err)), sync = () => { b.hidden = i.value.trim() === o.tracking; }; i.addEventListener('input', sync); sync();
    return h('div.ad-track', o.tracking ? tap(o.tracking, o.tracking, 'ad-code') : h('p.ad-code', pick('Без трек-номера', 'No tracking number')), h('details', { open: D.tracks[o.code] !== undefined || !o.tracking }, h('summary', o.tracking ? pick('Исправить', 'Edit') : pick('Добавить', 'Add')), i, b, err));
  }
  function nextUp(o) {
    const past = (x) => x.code === o.code || (moved.has(x.code) && moved.get(x.code).state !== x.state), t = S.home && S.home.todo; if (t && !past(t)) return t;
    return (!O.q && ['paid', 'packing'].includes(O.f) && (O.rows || []).find((x) => x.state === O.f && !past(x))) || null;
  }
  function footO(o, back, err) {
    const word = { paid: pick('Вернуть в новые', 'Back to new'), packing: pick('Вернуть в сборку', 'Back to packing'), sent: pick('Вернуть в путь', 'Back to on the way') }, undo = back ? h('button.ad-undo', { type: 'button', onclick: (e) => step(e.currentTarget, o, { state: back }, err) }, word[back]) : '';
    const t = nextUp(o), next = O.did === o.code && t && t.code !== o.code ? btn('dark', [h('span', t.numbers.length ? pick(`Дальше ${few(t.numbers)}`, `Next ${few(t.numbers)}`) : pick('Следующий заказ', 'Next order')), ic('#g-arrow-right')], () => pickRow('orders', t.code)) : '';
    const fwd = (st, text, cls = 'blue') => btn(cls, text, (e) => step(e.currentTarget, o, { state: st }, err));
    if (o.state === 'review') return [err, h('div.ad-two', btn('blue', pick('Принять оплату', 'Accept the payment'), async (e) => { const b = e.currentTarget, cp = o.kind === 'cap'; if (await question({ title: cp ? pick(`Выдать ${o.qty} ${pl(o.qty, 'номер', 'номера', 'номеров')}?`, `Give out ${o.qty} number${o.qty > 1 ? 's' : ''}?`) : pick('Открыть фон?', 'Unlock the background?'), text: (o.why === 'short' ? pick(`Не хватает ${gram(o.nano - o.paid_nano)}. `, `${gram(o.nano - o.paid_nano)} short. `) : '') + (cp ? pick('Заказ станет оплаченным, номера закрепятся за ним навсегда.', 'The order becomes paid and keeps its numbers for good.') : pick('Заказ станет оплаченным.', 'The order becomes paid.')), yes: pick('Принять', 'Accept') })) step(b, o, { state: 'paid' }, err); }),
      btn('ad-pale', pick('Отменить', 'Cancel'), (e) => drop(e.currentTarget, o, err)))];
    if (o.state === 'paid' && back === undefined && (o.next || []).includes('packing')) return [err, fwd('packing', pick('Начать сборку', 'Start packing'))];
    if (o.state === 'packing') {
      const i = trackIn(o, { enterkeyhint: 'send', onkeydown: (e) => e.key === 'Enter' && send() }), b = btn('blue', pick('Отправлен', 'Sent'), () => send());
      const send = async () => { const v = i.value.trim(); if (!v && !(await question({ title: pick('Без трек-номера?', 'No tracking number?'), text: o.tg && o.tg.id ? pick('Покупатель узнает об отправке, когда вы добавите трек-номер.', 'The buyer hears about it once you add the tracking number.') : pick('Трек-номер появится на странице заказа. В Telegram не напишем: покупатель его не привязал.', 'The tracking number will show on the order page. No Telegram message: the buyer has not linked it.'), yes: pick('Отправлен без номера', 'Sent without it'), no: pick('Вписать номер', 'Add the number') }))) return i.focus(); step(b, o, { state: 'sent', tracking: v }, err); };
      return [err, h('div.ad-send', i, b), t && t.state === 'paid' ? next : '', undo];
    }
    if (o.state === 'sent') return [err, next, fwd('done', pick('Получен', 'Received'), next ? 'ad-pale' : 'blue'), undo];
    return undo || next ? [err, next, undo] : '';
  }
  const Y = { rows: null };
  async function panePay(fresh) {
    if (fresh || !Y.rows) { if (!Y.rows) fill(true, '', h('div.ad-tag', { 'data-s': 'done' })); try { const m = await call('admin/payments'); Y.rows = [...m.payments, ...(m.extra || []).map((x) => ({ ...x, extra: true })), ...(m.refund || []).map((x) => ({ ...x, refund: true }))]; } catch (e) { if (S.in && S.open === 'payments') fill(true, '', h('div.ad-none', h('p', e.text), btn('blue', pick('Ещё раз', 'Retry'), () => panePay(true)))); return; } }
    if (S.open !== 'payments' || !S.in) return;
    fill(fresh, '', Y.rows.length ? Y.rows.map((p) => { const err = h('p.ad-err', { role: 'alert' }), i = h('input.ad-in', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 20, placeholder: pick('Код заказа', 'Order code'), 'aria-label': pick('Код заказа', 'Order code') });
      const tie = (b, code) => run(b, async () => { const send = (more) => call(`admin/payments/${encodeURIComponent(p.tx)}`, { code, ...more }), o = await send().catch(async (e) => { if (e.code !== 'later' || !(await question({ title: pick('Заказ моложе перевода', 'The order is newer than the payment'), text: e.text, yes: pick('Всё равно привязать', 'Link anyway'), red: true }))) throw e; return send({ sure: true }); }); Y.rows = null; O.full = o; toast(pick('Привязан к заказу', 'Linked to the order')); go('orders', o.code, true); beat(); loadO(); }, err), b = btn('blue', pick('Привязать', 'Link'), () => { if (!i.value.trim()) { err.textContent = pick('Впишите код, он есть у покупателя: MT-…', 'Enter the code, the buyer has it: MT-…'); return i.focus(); } tie(b, i.value.trim()); });
      const old = p.foreign ? h('p.ad-note', pick('Пришло на прежний кошелёк', 'Sent to the previous wallet')) : '';
      const done = h('button.ad-undo', { type: 'button', onclick: (e) => gave(e.currentTarget, p, err, () => panePay(true)) }, pick('Отметить возврат', 'Mark returned'));
      if (p.extra || p.refund) return h('div.ad-pay', h('p.ad-sum', gram(p.nano)), h('p', p.refund ? pick('Заказ отменён, деньги нужно вернуть.', 'The order is cancelled, the money has to be returned.') : pick('Лишний перевод за заказ, его нужно вернуть.', 'Extra payment for an order, it has to be returned.')), old, p.code ? h('button.ad-like', { type: 'button', onclick: () => pickRow('orders', p.code) }, h('span', when(p.at), h('b', `MT-${p.code}`)), h('b', pick('Открыть', 'Open'))) : '', h('div.ad-from', h('span', pick('Плательщик', 'Payer')), p.sender ? tap(short(p.sender), p.sender) : '—'), p.refund ? h('details', h('summary', pick('Это оплата другого заказа', 'It was for another order')), h('div.ad-send', i, b)) : '', err, done);
      return h('div.ad-pay', h('p.ad-sum', gram(p.nano)), h('p', when(p.at), p.memo ? [', ', h('q', p.memo)] : pick(', без комментария', ', no comment')), old, h('div.ad-from', h('span', pick('Плательщик', 'Payer')), p.sender ? tap(short(p.sender), p.sender) : '—'), p.like.length > 1 && h('p.ad-note', pick('На эту сумму несколько заказов. Уточните у покупателя, какой его.', 'Several orders have this amount. Ask the buyer which one is theirs.')), p.like.map((o) => h('button.ad-like', { type: 'button', onclick: async (e) => { const x = e.currentTarget; if (await question({ title: pick(`Привязать ${gram(p.nano)}?`, `Link ${gram(p.nano)}?`), text: pick(`Заказ MT-${o.code}, ${o.name || goods(o)}. Он станет оплаченным и получит номера.`, `Order MT-${o.code}, ${o.name || goods(o)}. It becomes paid and gets its numbers.`), yes: pick('Привязать', 'Link') })) tie(x, o.code); } }, h('span', pick('Та же сумма', 'Same amount'), h('b', `${o.name || goods(o)}, ${when(o.at)}`)), h('b', pick('Привязать', 'Link')))), h('div.ad-send', i, b), err, h('div.ad-from', out(`https://tonviewer.com/transaction/${p.tx}`, pick('Перевод в сети', 'Transaction')), h('button.ad-undo', { type: 'button', onclick: (e) => { const x = e.currentTarget; run(x, async () => { await call(`admin/payments/${encodeURIComponent(p.tx)}`, { other: true }); beat(); await panePay(true); }, err); } }, pick('Это не за заказ', 'Not for an order')), done)); }) : h('div.ad-none', h('p', pick('Все переводы разобраны', 'All payments are sorted'))));
  }

  const P = { rows: null, full: null, err: '', seq: 0 };
  function drawP() {
    const wait = (P.rows || []).filter((t) => t.state === 'new'), n = wait.length, first = wait[n - 1], shut = M.who && M.who.me && M.who.me.tg_open === false;
    work.replaceChildren(h('div.ad-plane.ad-blue.ad-chat', h('img', { src: 'img/i-chat.webp', alt: '', width: 900, height: 900, decoding: 'sync' }),
      ...(!P.rows ? [] : n ? [h('p.ad-ones', h('b', num(n)), h('span', pick(pl(n, 'ждёт ответа', 'ждут ответа', 'ждут ответа'), n === 1 ? 'is waiting' : 'are waiting'))), btn('white', [h('span', first.name || `ID ${first.tg_id}`), ic('#g-arrow-right')], () => pickRow('support', String(first.tg_id)))] : [h('h2', P.rows.length ? pick('Всем ответили', 'All answered') : pick('Пока никто не писал', 'Nobody has written yet')), P.rows.length ? '' : h('p', shut ? pick('Сообщения боту сейчас читает прежний сайт, сюда они не приходят.', 'The previous site reads the bot’s messages for now, they do not come here.') : pick('Здесь появится всё, что напишут боту.', 'Everything people write to the bot will show up here.'))])),
      h('div.ad-list', !P.rows ? (P.err ? h('div.ad-none', h('p', P.err), btn('white', pick('Ещё раз', 'Retry'), loadP)) : [0, 1, 2].map(() => h('div.ad-row.ad-ghost'))) : P.rows.length ? P.rows.map((t) => h('button.ad-row.ad-talk', { type: 'button', 'data-id': String(t.tg_id), 'data-new': t.state === 'new' && '1', 'aria-current': String(S.open === String(t.tg_id)), onclick: () => pickRow('support', String(t.tg_id)) }, h('span.ad-main', h('b', t.name), h('span', t.side === 'admin' ? pick('Вы: ', 'You: ') : '', t.last)), h('span.ad-side', h('span', ago(t.updated_at)), t.state === 'closed' ? h('span', pick('Закрыто', 'Closed')) : ''))) : ''));
  }
  async function loadP() { const my = ++P.seq; try { const r = (await call('admin/support')).threads; if (my !== P.seq) return; const same = JSON.stringify(r) === JSON.stringify(P.rows); P.rows = r; P.err = ''; if (S.in && S.sec === 'support') { if (!same) drawP(); if (!S.open && wide.matches) openPane(null); } } catch (e) { slip(e); P.err = e.text || ' '; if (!P.rows && S.in && S.sec === 'support') drawP(); } }
  async function paneP(id, fresh, quietly) {
    if (!id) return quiet('black');
    if (P.full && String(P.full.tg_id) === id) { if (fresh) drawTalk(true); } else fill(true, h('b'), '');
    try { const t = await call(`admin/support/${encodeURIComponent(id)}`), same = JSON.stringify(t) === JSON.stringify(P.full); P.full = t; if (S.sec === 'support' && S.open === id && (!same || !$('.ad-msgs', pane))) drawTalk(fresh); } catch (e) { slip(e); if (!quietly && S.in && S.open === id && !(P.full && String(P.full.tg_id) === id)) fill(true, '', h('div.ad-none', h('p', e.text), btn('blue', pick('Ещё раз', 'Retry'), () => paneP(id, true)))); }
  }
  function drawTalk(fresh) {
    const t = P.full, id = String(t.tg_id), body = $('.ad-body', pane), low = !body || body.scrollHeight - body.scrollTop - body.clientHeight < 80, live = $('.ad-foot', pane), stay = !fresh && live && live.dataset.id === id;
    const msgs = h('div.ad-msgs', t.messages.map((m, i) => { const day = new Date(m.at * 1000).toDateString(), p = t.messages[i - 1]; return [!p || new Date(p.at * 1000).toDateString() !== day ? h('p.ad-day', new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long' }).format(m.at * 1000)) : '', h('p.ad-msg', { 'data-side': m.side }, m.text, h('time', clock(m.at)))]; }));
    const top = [h('b.ad-who', t.name), t.user ? out(`https://t.me/${encodeURIComponent(t.user)}`, `@${t.user}`) : tap(`ID ${id}`, id)], orders = t.orders.length ? h('div.ad-has', t.orders.map((o) => h('button', { type: 'button', onclick: () => go('orders', o.code) }, h('b', o.numbers.length ? no(o.numbers) : goods(o)), stateOf(o)))) : '';
    if (stay) { $('.ad-body', pane).replaceChildren(orders, msgs); if (low) $('.ad-body', pane).scrollTop = 1e6; const s = $('.ad-shut', pane); if (s) s.hidden = t.state === 'closed'; return; }
    const err = h('p.ad-err', { role: 'alert' }), i = h('textarea.ad-in', { rows: 1, maxlength: 3500, placeholder: pick('Ответ придёт в Telegram', 'The reply goes to Telegram'), 'aria-label': pick('Ответ', 'Reply'), value: D.reply[id] || '', oninput: () => { draft('reply', id, i.value, ''); grow(i); }, onkeydown: (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) b.click(); } });
    const b = btn('blue', pick('Ответить', 'Reply'), () => { const v = i.value.trim(); if (!v) return i.focus(); run(b, async () => { P.full = await call(`admin/support/${id}`, { text: v }, 30000); draft('reply', id); i.value = ''; grow(i); drawTalk(); $('.ad-body', pane).scrollTop = 1e6; loadP(); beat(); }, err); });
    const end = h('button.ad-undo.ad-shut', { type: 'button', hidden: t.state === 'closed', onclick: (e) => run(e.currentTarget, async () => { P.full = await call(`admin/support/${id}/close`, {}); toast(pick('Обращение закрыто', 'Closed')); loadP(); beat(); end.hidden = true; }, err) }, pick('Закрыть обращение', 'Close the conversation'));
    fill(true, top, [orders, msgs], [err, h('div.ad-send', i, b), end]); $('.ad-foot', pane).dataset.id = id; $('.ad-body', pane).scrollTop = 1e6; requestAnimationFrame(() => grow(i));
  }

  const N = { price: [100, 1e6, '₽', 0, 'Цена кепки', 'Cap price'], discount: [0, 90, '%', 0, 'Скидка держателям', 'Holder discount'], ship: [0, 5e4, '₽', 0, 'Доставка', 'Delivery'], ship_discount: [0, 100, '%', 0, 'Скидка держателям на доставку', 'Holder discount on delivery'], max_qty: [1, 20, 'шт.', 0, 'Кепок в одном заказе', 'Caps per order'], minutes: [5, 60, 'мин', 0, 'На оплату заказа', 'To pay for an order'], card_tokens: [1, 1e9, 'MTONGA', 0, 'Монет для карты', 'Tokens for a card'], card_min: [.01, 50, '%', 2, 'Доля для скидок и вышивки', 'Share for discounts and embroidery'], gold_min: [.01, 50, '%', 2, 'Золотой фон', 'Gold background'], buy_min: [1, 1e6, 'GRAM', 2, 'Покупка, от которой карты светятся', 'A buy that makes the cards glow'], pearl: [.1, 1e5, 'GRAM', 2, 'Жемчужный', 'Pearl', 1], violet: [.1, 1e5, 'GRAM', 2, 'Фиолетовый', 'Violet', 1], black: [.1, 1e5, 'GRAM', 2, 'Чёрный', 'Black', 1] };
  const OTHER = { colors: ['цвета', 'colours'], countries: ['страны', 'countries'] }, unit = (u) => ({ 'шт.': pick('шт.', 'pcs'), мин: pick('мин', 'min') })[u] || u;
  const cur = (k) => (N[k][6] ? S.set.settings.designs[k] : S.set.settings[k]), str = (v) => { if (v === null || v === undefined) return ''; const [a, b] = String(v).split('.'); return a.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (b ? (isRu() ? ',' : '.') + b : ''); };
  const parsed = (k, raw) => { const [a, b, , d, , , opt] = N[k], t = raw.replace(/[\s\u00a0]/g, '').replace(',', '.'); if (!t && opt) return null; if (opt && Number(t) === 0) return 0; if (!d && t.includes('.')) return undefined; const v = Number(t); return t && Number.isFinite(v) && v >= a && v <= b && (d || Number.isInteger(v)) ? v : undefined; };
  const range = (k) => pick(`${N[k][6] ? '0 или от' : 'От'} ${num(N[k][0], 2)} до ${num(N[k][1])}`, `${N[k][6] ? '0 or from' : 'From'} ${num(N[k][0], 2)} to ${num(N[k][1])}`);
  function field(k, cls = '') {
    const i = h('input', { type: 'text', size: 1, inputmode: N[k][3] ? 'decimal' : 'numeric', autocomplete: 'off', maxlength: 14, 'data-k': k, 'aria-label': pick(N[k][4], N[k][5]), placeholder: N[k][6] ? pick('Цена', 'Price') : '0', value: D.raw[k] ?? str(cur(k)) }), size = h('span', { 'aria-hidden': 'true' }), off = N[k][6] ? h('small', pick('Не продаётся', 'Not on sale')) : null, fit = () => { size.textContent = i.value || i.placeholder; if (off) { const v = parsed(k, i.value); off.hidden = v !== null && v !== 0; off.textContent = v === 0 ? pick('Бесплатно', 'Free') : pick('Не продаётся', 'Not on sale'); } }, err = h('em', { role: 'alert' });
    const check = () => { err.textContent = D.raw[k] !== undefined && parsed(k, D.raw[k]) === undefined ? range(k) : ''; e.classList.toggle('ad-bad', !!err.textContent); }, e = h(`label.ad-band${cls ? `.${cls}` : ''}`, h('span.ad-val', h('span.ad-grow', size, i), h('i', unit(N[k][2]))), h('span.ad-lab', pick(N[k][4], N[k][5]), off, err));
    i.addEventListener('input', () => { draft('raw', k, parsed(k, i.value) === cur(k) ? undefined : i.value); fit(); if (e.classList.contains('ad-bad')) check(); drawSaver(); }); i.addEventListener('blur', () => { const v = parsed(k, i.value); if (v !== undefined) { i.value = str(v); fit(); } check(); }); i.addEventListener('keydown', (x) => { if (x.key === 'Enter') { i.blur(); save(); } }); fit(); check(); return e;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), val = (k) => (D.set[k] !== undefined ? D.set[k] : S.set.settings[k]), setVal = (k, v) => { draft('set', k, same(v, S.set.settings[k]) ? undefined : v); drawSaver(); };
  function drawSaver() {
    if (S.in) drawNav(); const l = [...Object.keys(D.raw).map((k) => `${pick(N[k][4], N[k][5]).toLowerCase()}${N[k][6] ? pick(' фон', ' background') : ''}`), ...Object.keys(D.set).map((k) => pick(...OTHER[k]))], on3 = S.in && l.length > 0 && !SEC[S.sec].pane && S.sec !== 'access'; saver.classList.toggle('on', on3); saver.inert = !on3; if (!l.length) return;
    saver.replaceChildren(h('p', h('b', pick('Не сохранено', 'Not saved')), h('span', l.join(', '))), h('p.ad-err', { role: 'alert' }), btn('ad-night', [ic('#i-x'), h('span', pick('Отменить', 'Undo'))], () => { D.raw = {}; D.set = {}; keep(); redraw(); }, { 'aria-label': pick('Отменить правки', 'Undo the changes') }), btn('blue', pick('Сохранить', 'Save'), save));
  }
  async function save() {
    const b = $('.blue', saver), err = $('.ad-err', saver), part = {}; if (!b || saver.inert) return;
    for (const k of Object.keys(D.raw)) { const v = parsed(k, D.raw[k]); if (v === undefined) { const s = home(k); if (s !== S.sec) go(s); const i = $(`[data-k=${k}]`, work); if (i) { i.focus(); i.blur(); i.focus(); } return; } if (N[k][6]) part.designs = { ...(part.designs || S.set.settings.designs), [k]: v }; else part[k] = v; }
    Object.assign(part, D.set); await run(b, async () => { const r = await call('admin/settings', part); S.set = r; for (const k of Object.keys(part)) { delete D.set[k]; delete D.raw[k]; } if (part.designs) for (const k of ['pearl', 'violet', 'black']) delete D.raw[k]; keep(); if (S.in) { redraw(); toast(pick('Сохранено', 'Saved')); } }, err);
  }
  const home = (k) => (k === 'price' || k === 'colors' ? 'caps' : ['card_tokens', 'gold_min', 'buy_min', 'pearl', 'violet', 'black'].includes(k) ? 'cards' : 'shop');
  let setErr = ''; const needSet = () => (S.set ? null : setErr ? h('div.ad-none', h('p', setErr), btn('white', pick('Ещё раз', 'Retry'), () => { setErr = ''; SEC[S.sec].draw(); loadS(); })) : h('div.ad-plane.ad-wait'));
  async function loadS() { try { const r = await call('admin/settings'), ch = !same(r, S.set); S.set = r; setErr = ''; if (S.in && ch && !(document.activeElement && work.contains(document.activeElement) && document.activeElement.matches('input,textarea,select'))) redraw(); } catch (e) { slip(e); setErr = e.text || ' '; if (!S.set && S.in) SEC[S.sec].draw(); } }

  const B = { data: null, at: null, raw: '' };
  async function loadB() { loadS(); try { const r = await call('admin/numbers'), ch = !same(r, B.data) || B.err; B.data = r; B.err = ''; if (S.in && S.sec === 'caps' && ch) drawB(); } catch (e) { slip(e); if (B.data) return; setErr = e.text; B.err = e.text || ' '; if (S.in && S.sec === 'caps' && S.set) drawB(); } }
  function drawB() {
    const w = needSet(); if (w) return work.replaceChildren(w); const r = B.data, l = r ? [...r.numbers, ...(r.taken || []).map((x) => ({ ...x, old: true }))] : [], by = new Map(l.map((x) => [x.n, x])), c = val('colors');
    const info = h('div.ad-tell', { role: 'status' }), board = h('div.ad-board'), cells = [];
    const tell = (n) => { B.at = n; const x = by.get(n); cells.forEach((e, i) => e.classList.toggle('on', i + 1 === n)); info.replaceChildren(...(x && x.old ? [h('b', String(n)), h('span', pick('Старый магазин', 'Old shop'), h('small', pick(`Внесён ${when(x.at)}`, `Added ${when(x.at)}`))), btn('white', pick('Вернуть', 'Put back'), async (e) => { const b = e.currentTarget; if (await question({ title: pick(`Вернуть № ${n} в продажу?`, `Put No. ${n} back on sale?`), text: pick('Его сможет получить следующий покупатель.', 'The next buyer may get it.'), yes: pick('Вернуть', 'Put back') })) run(b, async () => { B.data = await call('admin/numbers', { free: n }); B.at = null; if (S.in && S.sec === 'caps') { drawB(); toast(pick('Номер снова в продаже', 'Back on sale')); } }); })] : x ? [h('b', String(n)), h('span', x.name, h('small', `${pick(...STATE[x.state])}, ${when(x.at)}`)), btn('white', pick('Заказ', 'Order'), () => go('orders', x.code))] : !r && B.err ? [h('span', B.err), btn('white', pick('Ещё раз', 'Retry'), (e) => run(e.currentTarget, loadB))] : [h('span', !r ? '\u00a0' : l.length ? pick('Нажмите на синий номер', 'Tap a blue number') : pick('Номера появятся после первой оплаты', 'Numbers appear after the first payment'))])); };
    for (let n = 1; n <= 555; n++) { const has = by.has(n), e = h(has ? `button${by.get(n).old ? '.old' : ''}` : 'i', has ? { type: 'button', 'aria-label': `№ ${n}`, onclick: () => tell(n) } : {}, String(n)); cells.push(e); } board.append(...cells);
    board.addEventListener('click', (e) => { if (e.target.closest('button') || !l.length) return; let m = null, best = 46 ** 2; for (const x of l) { const q = cells[x.n - 1].getBoundingClientRect(), d = (q.left + q.width / 2 - e.clientX) ** 2 + (q.top + q.height / 2 - e.clientY) ** 2; if (d < best) { best = d; m = x.n; } } if (m) tell(m); }); tell(by.has(B.at) ? B.at : null);
    const bad = h('p.ad-err', { role: 'alert' }), i = h('input.ad-in', { type: 'text', autocomplete: 'off', placeholder: '1, 5, 10-20', value: B.raw, 'aria-label': pick('Номера старого магазина', 'Old shop numbers'), oninput: () => { B.raw = i.value; bad.textContent = ''; }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); add.click(); } } });
    const add = btn('blue', pick('Внести', 'Add'), async (e) => { const b = e.currentTarget; if (!i.value.trim()) { bad.textContent = pick('Напишите номера через запятую', 'Type the numbers, separated by commas'); return i.focus(); } run(b, async () => { const x = await call('admin/numbers', { add: i.value }); B.data = x; B.raw = ''; i.blur(); if (S.in && S.sec === 'caps') { drawB(); toast(x.added ? pick(`Внесено номеров: ${x.added}`, `Numbers added: ${x.added}`) : pick('Они уже внесены', 'Already added')); } }, bad); });
    const olds = h('div.ad-olds', h('b', pick('Номера старого магазина', 'Old shop numbers')), h('div', i, add), bad);
    const done = h('i'); done.style.transform = `scaleX(${l.length / 555})`;
    const color = (k, a, b) => h('button.ad-color', { type: 'button', role: 'switch', 'aria-checked': String(c[k]), onclick: (e) => { const v = { ...val('colors'), [k]: !val('colors')[k] }; setVal('colors', v); e.currentTarget.setAttribute('aria-checked', String(v[k])); $('span', e.currentTarget).textContent = v[k] ? pick('Продаётся', 'On sale') : pick('Не продаётся', 'Not on sale'); } }, cap(k), h('b', pick(a, b)), h('span', c[k] ? pick('Продаётся', 'On sale') : pick('Не продаётся', 'Not on sale')));
    work.replaceChildren(h('div.ad-grid.ad-g-caps', h('div.ad-plane.ad-blue.ad-count1', h('b.ad-huge', r ? num(l.length) : '\u00a0'), h('p', !r && B.err ? pick('Номера не загрузились', 'Numbers did not load') : pick('из 555 выдано', 'of 555 given out')), h('div.ad-part', done)), h('div.ad-plane.ad-price', field('price', 'ad-big')), h('div.ad-plane.ad-sky.ad-colors', color('blue', 'Синяя', 'Blue'), color('black', 'Чёрная', 'Black')), h('div.ad-plane.ad-ink.ad-lotto', info, board, olds)));
  }

  const CC = 'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KR KW KZ LA LB LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PT PY QA RO RS RU RW SA SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TM TN TR TT TW TZ UA UG US UY UZ VE VN YE ZA ZM ZW'.split(' ');
  function drawM() {
    const w = needSet(); if (w) return work.replaceChildren(w); const s = S.set.settings, live = s.sales, r = S.set.rate, err = h('p.ad-err', { role: 'alert' });
    const sales = h(`div.ad-plane.ad-sales.${live ? 'ad-blue' : 'ad-ink'}`, h('h2', live ? pick('Принимаем заказы', 'Taking orders') : pick('Приём заказов закрыт', 'Orders are closed')), h('p', r ? pick(`1 GRAM = ${num(r, 2)} ₽, кепка ${num(s.price / r, 2)} GRAM`, `1 GRAM = ${num(r, 2)} ₽, a cap is ${num(s.price / r, 2)} GRAM`) : pick('Курса GRAM сейчас нет', 'No GRAM rate right now')), btn(live ? 'white' : 'blue', live ? pick('Закрыть приём', 'Stop taking orders') : pick('Открыть приём', 'Start taking orders'), async (e) => {
      const b = e.currentTarget; if (!(await question(live ? { title: pick('Закрыть приём?', 'Stop taking orders?'), text: pick('Новые заказы оформить не получится. Уже созданные можно оплатить.', 'No new orders. Those already placed can still be paid.'), yes: pick('Закрыть приём', 'Stop'), no: pick('Оставить', 'Keep open') } : { title: pick('Пойдут настоящие деньги', 'Real money starts coming in'), text: pick(`GRAM за кепки будут приходить на ${short(s.pay_to)}. Проверьте, что кошелёк ваш.`, `GRAM for caps goes to ${short(s.pay_to)}. Make sure the wallet is yours.`) + (S.set.old && S.set.old.sales ? pick(' Старый магазин ещё продаёт кепки с теми же номерами, лучше сначала закрыть его. Если он выдаст номер, приём здесь остановится сам.', ' The old shop still sells caps with the same numbers, better close it first. If it gives out a number, orders here stop by themselves.') : ''), yes: pick('Открыть приём', 'Start') }))) return;
      run(b, async () => { S.set = await call('admin/settings', { sales: !live }); if (S.in) { drawM(); toast(pick('Сохранено', 'Saved')); } }, err); }), err);
    const pay = h('div.ad-plane.ad-purse'), drawPay = (edit) => { const e2 = h('p.ad-err', { role: 'alert' }), i = h('textarea.ad-in', { rows: 2, maxlength: 80, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', placeholder: 'UQ…', 'aria-label': pick('Адрес нового кошелька', 'New wallet address') });
      const b = btn('blue', pick('Подтвердить в Telegram', 'Confirm in Telegram'), () => { const v = i.value.trim(); if (!/^([UE]Q[\w-]{46}|0:[0-9a-f]{64})$/i.test(v)) { e2.textContent = pick('Это не адрес TON. Он начинается с UQ или EQ, в нём 48 знаков.', 'Not a TON address. It starts with UQ or EQ and has 48 characters.'); return i.focus(); } run(b, async () => { if (await byBot({ pay_to: v }) && S.in) { drawM(); toast(pick('Кошелёк сменили', 'Wallet changed')); } }, e2); });
      pay.replaceChildren(h('h2', pick('Кошелёк для оплаты', 'Payment wallet')), ...(edit ? [i, e2, h('div.ad-two', b, btn('ad-pale', pick('Отменить', 'Cancel'), () => drawPay()))] : [h('p.ad-addr', { 'aria-label': s.pay_to }, s.pay_to.match(/.{1,4}/g).map((x) => h('span', x))), h('div.ad-two', copier('blue', pick('Скопировать', 'Copy'), () => s.pay_to), btn('ad-pale', pick('Сменить', 'Change'), () => { drawPay(true); $('textarea', pay).focus(); }))])); }; drawPay();
    const lands = h('div.ad-plane.ad-sky.ad-lands'), drawL = () => { const l = val('countries'), names = new Map(CC.map((x) => [x, land(x)])), sel = h('select.ad-in', { 'aria-label': pick('Добавить страну', 'Add a country'), onchange: () => { if (!sel.value) return; setVal('countries', [...val('countries'), sel.value]); drawL(); } }, h('option', { value: '' }, pick('Добавить страну', 'Add a country')), CC.filter((x) => !l.includes(x)).sort((a, b) => names.get(a).localeCompare(names.get(b), loc())).map((x) => h('option', { value: x }, names.get(x))));
      lands.replaceChildren(h('h2', pick(`Доставляем в ${l.length} ${pl(l.length, 'страну', 'страны', 'стран')}`, `Delivery to ${l.length} ${l.length === 1 ? 'country' : 'countries'}`)), h('div.ad-tags', l.map((x) => h('button', { type: 'button', 'aria-label': pick(`Убрать: ${land(x)}`, `Remove ${land(x)}`), onclick: () => { setVal('countries', val('countries').filter((y) => y !== x)); drawL(); } }, land(x), ic('#i-x')))), sel); }; drawL();
    work.replaceChildren(h('div.ad-grid.ad-g-shop', sales, h('div.ad-bands', field('ship'), field('discount'), field('ship_discount'), field('card_min'), field('max_qty'), field('minutes')), lands, pay));
  }

  function drawC() {
    const w = needSet(); if (w) return work.replaceChildren(w);
    work.replaceChildren(h('div.ad-grid.ad-g-cards', h('div.ad-plane.ad-sky.ad-lim', card('blue', 'ad-mk'), field('card_tokens', 'ad-big.ad-long')), h('div.ad-plane.ad-ink.ad-lim', card('gold', 'ad-mk'), field('gold_min', 'ad-big')),
      h('div.ad-plane.ad-shelf', h('h2', pick('Цены фонов', 'Background prices')), h('div.ad-faces', ['pearl', 'violet', 'black'].map((k) => h('div.ad-face', card(k, 'ad-mk'), field(k, 'ad-slim')))))));
  }

  const W = { rows: null, err: '' }, pic = (f) => (/[/:]/.test(f) ? f : `/api/media/${f}`);
  function drawW() {
    const l = W.rows; work.replaceChildren(h('button.ad-plane.ad-blue.ad-write', { type: 'button', onclick: () => pickRow('events', 'new') }, h('b', D.post.new ? pick('Дописать событие', 'Finish the post') : pick('Новое событие', 'New post')), ic('#g-plus')),
      h('div.ad-list', !l ? (W.err ? h('div.ad-none', h('p', W.err), btn('white', pick('Ещё раз', 'Retry'), loadW)) : [0, 1].map(() => h('div.ad-row.ad-ghost'))) : l.length ? l.map((p) => h('button.ad-row.ad-item', { type: 'button', 'data-id': String(p.id), 'data-off': !p.shown && '1', 'aria-current': String(S.open === String(p.id)), onclick: () => pickRow('events', String(p.id)) }, p.photo ? h('img.ad-thumb', { src: pic(p.photo), alt: '', loading: 'lazy' }) : h('i.ad-thumb', h('b', new Intl.DateTimeFormat(loc(), { day: 'numeric' }).format(p.at * 1000)), new Intl.DateTimeFormat(loc(), { month: 'short' }).format(p.at * 1000).replace('.', '')), h('span.ad-main', h('b', p.title), h('span', D.post[p.id] ? pick('Есть несохранённое', 'Unsaved changes') : !p.shown ? pick('Скрыто', 'Hidden') : p.photo ? when(p.at) : pick(p.text, p.text_en || p.text))))) : h('div.ad-none', h('p', pick('На главной событий нет. Первое появится там сразу.', 'No posts on the home page yet. The first one shows up right away.')))));
  }
  async function loadW() { try { const r = (await call('admin/posts')).posts, ch = !same(r, W.rows); W.rows = r; W.err = ''; if (S.in && S.sec === 'events') { if (ch) drawW(); if (S.open ? !$('.ad-form', pane) : wide.matches) openPane(S.open); } } catch (e) { slip(e); W.err = e.text || ' '; if (!W.rows && S.in && S.sec === 'events') drawW(); } }
  async function shrink(file) {
    let im; try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (_) { throw { text: pick('Не открыть эту картинку. Нужен JPEG, PNG или WebP.', 'Cannot open this picture. Use JPEG, PNG or WebP.') }; }
    for (let side = 1600; side >= 800; side -= 400) { const k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); const to = (t, q) => new Promise((ok) => c.toBlob(ok, t, q)); let b = await to('image/webp', .86); if (!b || b.type !== 'image/webp') b = await to('image/jpeg', .88); if (b && b.size < 4.9e6) return b; }
    throw { text: pick('Картинка слишком большая.', 'The picture is too large.') };
  }
  function paneW(id, fresh) {
    if (!id) return quiet();
    const p = id === 'new' ? { title: '', text: '', title_en: '', text_en: '', photo: '', shown: true } : (W.rows || []).find((x) => String(x.id) === id); if (!p) return W.rows ? fill(true, '', h('div.ad-none', h('p', pick('Этого события уже нет', 'This post is gone')))) : fill(true, '', '');
    if (!fresh && $('.ad-form', pane) && $('.ad-form', pane).dataset.id === id) return;
    const v = () => ({ ...p, ...(D.post[id] || {}) }), put = (k, x) => { const d = { ...(D.post[id] || {}) }; if (x === p[k]) delete d[k]; else d[k] = x; draft('post', id, Object.keys(d).length ? d : undefined); sync(); }, err = h('p.ad-err', { role: 'alert' });
    const inp = (tag, k, ru, enT, max) => { const i = h(`${tag}.ad-in`, { type: tag === 'input' && 'text', rows: tag === 'textarea' && 4, maxlength: max, autocomplete: 'off', placeholder: pick(ru, enT), 'aria-label': pick(ru, enT), value: v()[k], oninput: () => { put(k, i.value); if (tag === 'textarea') grow(i); } }); if (tag === 'textarea') requestAnimationFrame(() => grow(i)); return i; };
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', 'aria-label': pick('Фото', 'Photo'), onchange: () => { const f = file.files[0]; file.value = ''; if (f) run(shot, async () => { const r = await call('admin/photo', await shrink(f), 60000); put('photo', r.file); drawShot(); }, err); } }), shot = h('label.ad-shot'), wipe = h('button.ad-undo', { type: 'button', onclick: () => { put('photo', ''); drawShot(); } }, pick('Убрать фото', 'Remove the photo'));
    const drawShot = () => { const x = v().photo; shot.replaceChildren(file, ...(x ? [h('img', { src: pic(x), alt: '' })] : [ic('#g-image'), h('b', pick('Добавить фото', 'Add a photo'))])); wipe.hidden = !x; }; drawShot();
    const again = () => { S.open = null; openPane(id); }, sendIt = (b, body, word, done) => run(b, async () => { const r = await call(`admin/posts${id === 'new' ? '' : `/${id}`}`, body); W.rows = null; await loadW(); if (!S.in) return; toast(word); done(r); }, err);
    const main = btn('blue', id === 'new' ? pick('Опубликовать', 'Publish') : pick('Сохранить', 'Save'), () => { const x = v(); if (x.title.trim().length < 2) { err.textContent = pick('Напишите заголовок', 'Write a title'); return $('input[type=text]', pane).focus(); } if (x.text.trim().length < 2) { err.textContent = pick('Напишите текст', 'Write the text'); return $('textarea', pane).focus(); }
      sendIt(main, { title: x.title, text: x.text, title_en: x.title_en, text_en: x.text_en, photo: x.photo, ...(id === 'new' ? { shown: true } : {}) }, id === 'new' ? pick('Опубликовано', 'Published') : pick('Сохранено', 'Saved'), (r) => { draft('post', id); go('events', wide.matches ? String(r.id) : null, true); if (id !== 'new' && wide.matches) again(); drawW(); }); });
    const eng = h('details.ad-eng', { open: !!(v().title_en || v().text_en) }, h('summary', pick('Английский вариант', 'English version')), inp('input', 'title_en', 'Заголовок на английском', 'Title in English', 120), inp('textarea', 'text_en', 'Текст на английском', 'Text in English', 4000));
    const sync = () => { if (id !== 'new') main.hidden = !D.post[id]; }; sync();
    const hide = id === 'new' ? '' : btn('ad-pale', p.shown ? pick('Скрыть с сайта', 'Hide from the site') : pick('Показать на сайте', 'Show on the site'), (e) => sendIt(e.currentTarget, { shown: !p.shown }, p.shown ? pick('Скрыто', 'Hidden') : pick('Показываем', 'Now visible'), again));
    const del = id === 'new' ? '' : h('button.ad-undo.ad-del', { type: 'button', onclick: async (e) => { const b = e.currentTarget; if (await question({ title: pick('Удалить событие?', 'Delete the post?'), text: pick(`«${p.title}» пропадёт насовсем.`, `“${p.title}” will be gone for good.`), yes: pick('Удалить', 'Delete'), no: pick('Оставить', 'Keep it'), red: true })) run(b, async () => { await call(`admin/posts/${id}/delete`, {}); draft('post', id); W.rows = null; if (wide.matches) { S.open = null; history.replaceState({ deep: false }, '', '#events'); } else shut(); await loadW(); toast(pick('Удалено', 'Deleted')); }, err); } }, pick('Удалить', 'Delete'));
    fill(fresh, '', h('div.ad-form', { 'data-id': id }, shot, wipe, inp('input', 'title', 'Заголовок', 'Title', 120), inp('textarea', 'text', 'Текст', 'Text', 4000), eng), [err, main, hide, del]);
  }

  const L = { rows: null, next: null };
  const BIT = { sales: ['приём заказов', 'orders'], price: ['цена', 'price'], colors: ['цвета', 'colours'], discount: ['скидка', 'discount'], ship: ['доставка', 'delivery'], ship_discount: ['скидка на доставку', 'delivery discount'], max_qty: ['кепок в заказе', 'caps per order'], minutes: ['минут на оплату', 'minutes to pay'], countries: ['страны', 'countries'], pay_to: ['кошелёк', 'wallet'], card_tokens: ['монет для карты', 'tokens for a card'], card_min: ['доля для скидок', 'discount share'], gold_min: ['порог золота', 'gold threshold'], designs: ['цены фонов', 'background prices'], buy_min: ['крупная покупка', 'large buy'], event: ['событие карт', 'card event'], admins: ['администраторы', 'admins'] };
  const short2 = (k, v) => (v === true ? pick('открыт', 'open') : v === false ? pick('закрыт', 'closed') : v === null || v === undefined ? pick('нет', 'none') : k === 'pay_to' ? short(v) : k === 'event' ? v.name : k === 'countries' ? String(v.length) : k === 'colors' ? [v.blue && pick('синяя', 'blue'), v.black && pick('чёрная', 'black')].filter(Boolean).join(', ') || pick('нет', 'none') : k === 'designs' ? Object.entries(v).filter(([, x]) => x !== null).map(([d, x]) => `${dn(d).toLowerCase()} ${x ? num(x, 2) : pick('бесплатно', 'free')}`).join(', ') || pick('нет', 'none') : Array.isArray(v) ? v.join(', ') : num(v, 2));
  function logText(x) {
    const d = x.data || {}, st = (s) => (STATE[s] ? pick(...STATE[s]).toLowerCase() : s);
    if (x.what === 'order') return [d.to && pick(`${st(d.from)} → ${st(d.to)}`, `${st(d.from)} → ${st(d.to)}`), d.tracking !== undefined && (d.tracking ? pick(`трек-номер ${d.tracking}`, `tracking ${d.tracking}`) : pick('трек-номер убран', 'tracking removed')), d.note && pick('заметка', 'note'), d.freed && d.freed.length && pick(`${no(d.freed)} снова в продаже`, `${no(d.freed)} back on sale`)].filter(Boolean).join(', ');
    if (x.what === 'order.returned') return d.returned ? pick(`${gram(d.nano)} возвращены`, `${gram(d.nano)} returned`) : pick('возврат отменён', 'return undone');
    if (x.what === 'numbers.add') { const l = d.list.replace(/-/g, '\u2060–\u2060'); return pick(`внёс номера старого магазина: ${l}`, `added old shop numbers: ${l}`); }
    if (x.what === 'numbers.free') return pick(`вернул в продажу № ${d.n}`, `put No. ${d.n} back on sale`);
    if (x.what === 'payment.other') return d.other ? pick('отметил перевод не за заказ', 'marked a payment as not for an order') : pick('вернул перевод в список', 'put a payment back on the list');
    if (x.what === 'order.payment') return pick('привязан перевод', 'payment linked');
    if (x.what === 'settings') return Object.keys(d.now || {}).map((k) => `${pick(...(BIT[k] || [k, k]))}: ${short2(k, (d.was || {})[k])} → ${short2(k, d.now[k])}`).join('; ');
    return ({ 'settings.ask': pick('попросил подтвердить настройку в боте', 'asked the bot to confirm a setting'), support: pick('ответил в поддержке', 'replied in support'), 'support.close': pick('закрыл обращение', 'closed a conversation'), 'post.new': pick(`новое событие «${d.title}»`, `new post “${d.title}”`), 'post.edit': pick('поправил событие', 'edited a post'), 'post.delete': pick(`удалил событие «${d.title}»`, `deleted the post “${d.title}”`), photo: pick('загрузил фото', 'uploaded a photo'), login: d.by === 'pass' ? pick('вошёл по паролю', 'signed in with the password') : pick('вошёл', 'signed in'), pass: pick('сменил свой пароль', 'changed the password') })[x.what] || x.what;
  }
  async function loadL(more) { if (more !== true) loadS(); try { const r = await call(`admin/log${more === true ? `?before=${L.next}` : ''}`); const rows = more === true ? [...L.rows, ...r.log] : r.log, ch = !same(rows, L.rows); L.rows = rows; L.next = r.next; if (ch && S.in && S.sec === 'access') drawL(); } catch (e) { slip(e); if (more === true) throw e; } }
  function diary() {
    const dayOf = (t) => new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long' }).format(t * 1000), days = [], who = (x) => person(x.who) || pick('сервер', 'server');
    for (const x of L.rows) { const d = dayOf(x.at); let g = days.at(-1); if (!g || g.d !== d) days.push(g = { d, l: [] }); const p = g.l.at(-1); if (p && x.what === 'login' && p.x.what === 'login' && who(p.x) === who(x)) p.n++; else g.l.push({ x, n: 1 }); }
    return days.map((g) => h('section', h('h3', g.d), g.l.map(({ x, n }, i) => h('p', h('time', clock(x.at)), h('span', !i || who(x) !== who(g.l[i - 1].x) ? h('small', who(x)) : '', x.data && x.data.code ? h('button', { type: 'button', onclick: () => go('orders', x.data.code) }, x.data.code) : '', h('span', logText(x), n > 1 ? pick(`, ${n} ${pl(n, 'раз', 'раза', 'раз')}`, `, ${n} times`) : ''))))));
  }
  function ownKey() {
    const old = S.set.pass ? secret('old', pick('Нынешний пароль', 'Current password'), 'current-password') : null, next = secret('new', pick('Новый, от 10 знаков', 'New, 10+ characters'), 'new-password'), err = h('p.ad-err', { role: 'alert' }), b = h('button.btn.blue', { type: 'submit' }, S.set.pass ? pick('Сменить пароль', 'Change password') : pick('Задать пароль', 'Set password'));
    return h('form.ad-pass', { onsubmit: (e) => { e.preventDefault(); if (old && !old.i.value) return old.i.focus(); if (!next.i.value) return next.i.focus(); run(b, async () => { await call('admin/password', { ...(old ? { old: old.i.value } : {}), password: next.i.value }); S.set.pass = true; drawL(); toast(pick('Пароль сохранён. На других устройствах нужно войти заново.', 'Password saved. Other devices must sign in again.')); }, err); } }, h('input.ad-who', { type: 'text', name: 'username', autocomplete: 'username', value: 'MTONGA', tabindex: '-1', 'aria-hidden': 'true', readonly: '' }), old && old.box, next.box, b, err);
  }
  function drawL() {
    const w = needSet(); if (w) return work.replaceChildren(w); const err = h('p.ad-err', { role: 'alert' }), i = h('input.ad-in', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 16, placeholder: 'Telegram ID', 'aria-label': 'Telegram ID' }), ids = S.set.settings.admins, me = S.me && S.me.id;
    const change = (b, admins, word) => run(b, async () => { if (await byBot({ admins }) && S.in) { drawL(); toast(word); } }, err), b = btn('blue', pick('Добавить', 'Add'), () => { const v = Number(i.value.trim()); if (!Number.isSafeInteger(v) || v <= 0) { err.textContent = pick('Telegram ID состоит только из цифр. Человек увидит его, если попробует войти сюда.', 'A Telegram ID is digits only. A person sees it when they try to sign in here.'); return i.focus(); } if (ids.includes(v)) { err.textContent = pick('У него уже есть доступ', 'Already has access'); return; } change(b, [...ids, v], pick('Доступ открыт', 'Access granted')); });
    work.replaceChildren(h('div.ad-grid.ad-g-access', h('div.ad-plane.ad-staff', h('h2', pick('Кто управляет', 'Who runs this')), S.set.admins.map((p) => h('div.ad-man', h('span', h('b', p.name || `ID ${p.id}`), h('span', [p.user && `@${p.user}`, p.name && `ID ${p.id}`].filter(Boolean).join(', '))), p.id === me ? h('button', { type: 'button', onclick: (e) => run(e.currentTarget, async () => { if (unsaved() && !(await question({ title: pick('Выйти?', 'Sign out?'), text: pick('Несохранённое пропадёт.', 'Unsaved changes will be lost.'), yes: pick('Выйти', 'Sign out'), red: true }))) return; await api('tg/leave', {}); D = blank(); sessionStorage.removeItem(KEY); if (M.who && M.who.refresh) M.who.refresh(); knock(); }) }, pick('Выйти', 'Sign out')) : h('button.ad-del', { type: 'button', onclick: async (e) => { const x = e.currentTarget; if (await question({ title: pick('Закрыть доступ?', 'Remove access?'), text: pick(`${person(p)} больше не сможет войти в управление.`, `${person(p)} will no longer get in here.`), yes: pick('Закрыть доступ', 'Remove'), red: true })) change(x, ids.filter((y) => y !== p.id), pick('Доступ закрыт', 'Access removed')); } }, pick('Убрать', 'Remove')))), h('div.ad-send', i, b), err, h('h2.ad-own', pick('Ваш пароль', 'Your password')), ownKey()),
      h('div.ad-plane.ad-sky.ad-diary', h('h2', pick('Журнал', 'Log')), !L.rows ? h('p', '\u00a0') : L.rows.length ? diary() : h('p', pick('Пока пусто', 'Nothing yet')), L.next ? h('button.ad-more', { type: 'button', onclick: (e) => run(e.currentTarget, () => loadL(true)) }, pick('Показать ещё', 'Show more')) : '')));
  }

  const SEC = {
    orders: { name: ['Заказы', 'Orders'], draw() { drawBelt(); drawTools(); drawO(); work.replaceChildren(belt, tools, list); }, load: () => loadO(!O.rows), pane: paneO, first: () => O.rows && O.rows[0] && O.rows[0].code, async tick() { await loadO(); drawTools(); if (S.open && O.full && O.full.code === S.open) { const a = document.activeElement; if (!(a && pane.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) && !$('[aria-busy]', pane)) fetchO(S.open, true); } if (S.open === 'payments' && S.home && Y.rows && lost(S.home) !== Y.rows.length && !(document.activeElement && pane.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) panePay(true); } },
    support: { name: ['Поддержка', 'Support'], draw: drawP, load: loadP, pane: paneP, first: () => P.rows && P.rows[0] && String(P.rows[0].tg_id), async tick() { await loadP(); if (S.open) await paneP(S.open, false, true); } },
    caps: { name: ['Кепки', 'Caps'], draw: drawB, load: loadB, tick: () => (document.activeElement && work.contains(document.activeElement) ? null : loadB()) },
    shop: { name: ['Магазин', 'Shop'], draw: drawM, load: loadS },
    cards: { name: ['Карты', 'Cards'], draw: drawC, load: loadS },
    events: { name: ['События', 'Posts'], draw: drawW, load: loadW, pane: paneW, first: () => (W.rows && W.rows[0] ? String(W.rows[0].id) : W.rows ? 'new' : null) },
    access: { name: ['Доступ', 'Access'], draw: drawL, load: loadL },
  };
  let began = false; on('lang', () => { if (S.in) redraw(); else if (!began || door.dataset.tone !== 'blue') { began = true; knock(); } });
})();
