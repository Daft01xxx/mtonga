(() => {
  const { $, $$, en, on, emit, pick, loc, num, usd, data, api, nap, copy, toast, calm } = M;
  en({ wlMe: 'My account', wlOff: 'Disconnect', wlRe: 'Try again', wlNo: 'Not now', wlGh: 'Sign in with Telegram', wlGo: 'Open the bot', wlNew: 'New number' });
  const KEY = 'mt_who', oops = (code, ru, eng) => Object.assign(new Error(code), { code, text: pick(ru, eng) });
  let last = null; try { last = JSON.parse(localStorage.getItem(KEY)); } catch (_) { }
  const who = M.who = { me: null, last, fail: null, inApp: false };
  const purse = () => (who.me ? who.me.wallet : null);
  const cut = (a) => `${a.slice(0, 4)}…${a.slice(-4)}`;
  const short = who.short = (n) => { const f = (v, ru, eng) => { const d = v >= 100 ? 0 : v >= 10 ? 1 : 2, k = 10 ** d; return `${(Math.floor(v * k) / k).toLocaleString(loc(), { maximumFractionDigits: d })}${pick(`\u00a0${ru}`, eng)}`; }; return n >= 1e6 ? f(n / 1e6, 'млн', 'M') : n >= 1e4 ? f(n / 1e3, 'тыс.', 'K') : num(Math.floor(n)); };

  const EM = { 0: .662, 1: .381, 2: .562, 3: .608, 4: .635, 5: .615, 6: .623, 7: .509, 8: .624, 9: .621, ',': .288, '…': .74, '№': 1.08 }; who.em = (t) => +[...t].reduce((a, c) => a + (EM[c] || .278) - .058, .02).toFixed(3);

  const SAVE = ['address', 'units', 'percent', 'enough', 'need_card', 'perks', 'need_perks', 'usd'], slim = (c) => (c ? { id: c.id, nick: c.nick, base: c.base, gem: c.gem, fusion: !!c.fusion } : null);
  const keep = () => { const w = purse(); who.last = w ? { ...Object.fromEntries(SAVE.map((k) => [k, w[k] == null ? null : w[k]])), card: slim(who.me.card) } : null; try { if (w) localStorage.setItem(KEY, JSON.stringify(who.last)); else localStorage.removeItem(KEY); } catch (_) { } };
  const same = (a, b) => !!a && !!b && a.address === b.address;
  function put(me) {
    const w = me.wallet, was = purse() || who.last; if (w && w.units !== null) w.units = Number(w.units); if (w && w.units === null && same(w, was) && was.units != null) w.units = Number(was.units);
    if (w && same(w, was) && w.units === was.units) for (const k of ['usd', 'need_card', 'need_perks', 'need_gold', 'percent', 'enough', 'perks', 'gold']) if (w[k] == null && was[k] != null) w[k] = was[k];
    who.me = me; who.fail = null; keep(); emit('me'); return me;
  }
  let asking = null; const weigh = (fresh) => (asking ||= (async () => {
    for (const ms of [0, 2500, 6000, 15000]) { if (ms) await nap(ms); const w = purse(); if (!w) return; try { const h = await api(`holding${fresh ? '?fresh=1' : ''}`); if (!same(w, purse())) return; Object.assign(purse(), h); keep(); emit('me'); return; } catch (e) { if (e.status === 401) return; } }
  })().finally(() => { asking = null; }));

  const inside = (() => { try { return !!window.TelegramWebviewProxy || window.parent !== window || (!!window.external && 'notify' in window.external); } catch (_) { return true; } })();
  const init = (() => { try { const p = new URLSearchParams(location.hash.slice(1)), h = p.get('tgWebAppData'); if (!inside) { if (h) history.replaceState(history.state, '', location.pathname + location.search); return ''; } if (h) { try { sessionStorage.setItem('__telegram__initParams', JSON.stringify(Object.fromEntries(p))); } catch (_) { } return h; } return (JSON.parse(sessionStorage.getItem('__telegram__initParams') || '{}')).tgWebAppData || ''; } catch (_) { return ''; } })();
  who.inApp = !!init; who.android = /Android/i.test(navigator.userAgent); let W = null;
  if (init) {
    const s = document.createElement('script'); s.src = 'https://telegram.org/js/telegram-web-app.js'; document.documentElement.classList.add('in-tg');
    s.onload = () => { W = window.Telegram && window.Telegram.WebApp; if (!W) return; const go = (f, ...a) => { try { W[f](...a); } catch (_) { } }, go2 = (again) => { try { if (again) W.BackButton.show(); W.BackButton.hide(); } catch (_) { } };
      go('ready'); go('expand'); go('disableVerticalSwipes'); go('setHeaderColor', '#f4f8fe'); go('setBackgroundColor', '#f4f8fe'); go('setBottomBarColor', '#ffffff');
      const arrow = () => { if (M.page === 'index') go2(true); else try { W.BackButton.show(); } catch (_) { } };
      try { W.BackButton.onClick(async () => { if (tc) { const ui = await tc.catch(() => null); if (ui && ui.modalState && ui.modalState.status === 'opened') return ui.closeModal(); } const d = $('dialog[open]'); if (d) { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return; } if (history.length > 1) history.back(); else location.assign('/'); }); } catch (_) { }
      if (M.page === 'index') go2(); else arrow(); on('page', arrow); addEventListener('pageshow', (e) => { if (e.persisted) arrow(); });
    }; document.head.append(s);
    document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="ton:"]'); if (a) a.target = '_blank'; }, true);
    document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="https://"]'); if (!W || !a || e.defaultPrevented || (a.target !== '_blank' && a.origin === location.origin)) return; e.preventDefault(); try { if (a.hostname === 't.me') W.openTelegramLink(a.href); else W.openLink(a.href); } catch (_) { open(a.href); } });
  }
  async function load() {
    let me = await api('me', undefined, 9000);
    const uid = init ? (() => { try { return JSON.parse(new URLSearchParams(init).get('user')).id; } catch (_) { return 0; } })() : 0;
    if (init && (!me.tg || (uid && me.tg.id !== uid))) me = await api('tg/webapp', { init }).catch(async (e) => { if (e.status !== 429) return me; await nap(5000); return api('tg/webapp', { init }).catch(() => me); });
    put(me); if (me.wallet) weigh(); return me;
  }
  who.ready = load().catch(() => nap(1500).then(load)).catch((e) => { who.fail = e; const t = setInterval(() => { if (!document.hidden) load().then(() => clearInterval(t), () => {}); }, 12_000); return null; });
  who.refresh = async () => { const me = put(await api('me')); if (me.wallet) await weigh(true); return who.me; };
  who.leave = async () => { put(await api('wallet/leave', {})); if (linked()) lib().then((ui) => ui.connected && ui.disconnect()).catch(() => {}); return who.me; };
  let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); return; } if (away && Date.now() - away > 45_000 && purse()) who.refresh().catch(() => {}); });

  const linked = () => { try { return !!localStorage.getItem('ton-connect-storage_bridge-connection'); } catch (_) { return false; } };
  let tc = null; const lib = () => (tc ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = '/vendor/tonconnect-ui-6.2.1.min.js'; s.onerror = () => { s.remove(); no(oops('net', 'Окно кошельков не загрузилось. Проверьте связь и попробуйте ещё раз.', 'The wallet window did not load. Check your connection and try again.')); };
    s.onload = () => { try {
      const C = window.TON_CONNECT_UI, skin = { constant: { black: '#06122b', white: '#ffffff' }, connectButton: { background: '#0a5cff', foreground: '#ffffff' }, accent: '#0a5cff', telegramButton: '#0a5cff', icon: { primary: '#06122b', secondary: '#566581', tertiary: '#9fb0cc', success: '#0a8a4a', error: '#d3131f' }, background: { primary: '#ffffff', secondary: '#e6effb', segment: '#ffffff', tint: '#e6effb', qr: '#ffffff' }, text: { primary: '#06122b', secondary: '#566581' } };
      const bot = who.me && who.me.bot, ui = new C.TonConnectUI({ manifestUrl: `${location.origin}/tonconnect-manifest.json`, analytics: { mode: 'off' }, language: pick('ru', 'en'), enableAndroidBackHandler: false, uiPreferences: { theme: 'LIGHT', borderRadius: 'm', colorsSet: { LIGHT: skin } }, actionsConfiguration: { returnStrategy: 'back', ...(init && bot ? { twaReturnUrl: `https://t.me/${bot}` } : {}), modals: ['before'], notifications: [] } });
      const go = () => ok(ui); ui.connectionRestored.then(go, go);
    } catch (e) { no(e); } }; document.head.append(s);
  }).catch((e) => { tc = null; throw e; }));
  const clear = () => $$('dialog[open]').forEach((d) => d.close());

  const JOIN = 'mt_join', begun = (v) => { try { if (v) sessionStorage.setItem(JOIN, String(Date.now())); else sessionStorage.removeItem(JOIN); } catch (_) { } };
  const signed = (w) => { const p = w && w.connectItems && w.connectItems.tonProof; return p && p.proof ? p : null; };
  const prove = (w) => api('wallet/proof', { address: w.account.address, network: w.account.chain, public_key: w.account.publicKey, proof: signed(w).proof, stateInit: w.account.walletStateInit }, 25000);
  const resume = async () => {
    let t = 0; try { t = Number(sessionStorage.getItem(JOIN)); } catch (_) { } if (!t || joining) return; begun(false); if (!who.me || purse() || Date.now() - t > 600_000 || !linked()) return;
    const ui = await lib(), w = await new Promise((ok) => { if (signed(ui.wallet)) return ok(ui.wallet); const off = ui.onStatusChange((x) => { if (signed(x)) end(x); }, () => end(null)), bell = setTimeout(() => end(null), 45_000), end = (x) => { clearTimeout(bell); off(); ok(x); }; });
    if (!w || purse() || joining) return; put(await prove(w)); weigh(); toast(pick('Кошелёк подключён', 'Wallet connected'));
  };
  async function ask() {
    const [ui, { payload }] = await Promise.all([lib(), api('wallet/nonce', {})]); ui.uiOptions = { language: pick('ru', 'en') };
    if (ui.connected) await ui.disconnect().catch(() => {}); ui.setConnectRequestParameters({ state: 'ready', value: { tonProof: payload } }); clear();
    const w = await new Promise((ok, no) => {
      const off = [], end = (f, x) => { off.forEach((u) => u()); f(x); };
      off.push(ui.onStatusChange((x) => { if (x) end(ok, x); }, () => { ui.closeModal(); end(no, oops('deny', 'Кошелёк отклонил подключение.', 'The wallet declined the connection.')); }), ui.onModalStateChange((m) => { if (m.status === 'closed' && m.closeReason === 'action-cancelled') end(no, oops('hush', '', '')); }));
      begun(true); ui.openModal().catch(() => end(no, oops('net', 'Окно кошельков не открылось. Попробуйте ещё раз.', 'The wallet window did not open. Try again.')));
    });
    if (!signed(w)) { ui.disconnect().catch(() => {}); throw oops('sign', '', ''); }
    try { return await prove(w); } catch (e) { ui.disconnect().catch(() => {}); throw e; }
  }
  let joining = null; who.connect = (o = {}) => (joining ||= (async () => {
    btn.classList.add('busy');
    try { await who.ready; if (purse() && !o.again) return true; for (;;) { try { put(await ask()); weigh(); toast(pick('Кошелёк подключён', 'Wallet connected')); return true; } catch (e) { if (e.code === 'hush' || !(await again(e))) return false; } } } finally { btn.classList.remove('busy'); begun(false); }
  })().finally(() => { joining = null; }));

  const raw = (a) => { if (a.includes(':')) return a.toLowerCase(); const b = atob(a.replace(/-/g, '+').replace(/_/g, '/')), h = [...b].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')); return `${h[1] === 'ff' ? -1 : 0}:${h.slice(2, 34).join('')}`; };
  who.ready.then(resume).catch(() => {});
  who.warm = () => { if (purse() && linked()) lib().catch(() => {}); };
  who.pay = async ({ address, amount, payload, until }) => {
    const no = () => oops('cancel', 'Кошелёк не подключён.', 'The wallet is not connected.'); await who.ready;
    if (!purse() && !(await who.connect())) throw no(); const ui = await lib(); if (!ui.connected && !(await who.connect({ again: true }))) throw no();
    if (raw(ui.account.address) !== raw(purse().address)) throw oops('other', `На сайте подключён кошелёк ${cut(purse().address)}, а в приложении открыт другой. Отключите кошелёк и подключите заново.`, `The site is connected to ${cut(purse().address)}, but another wallet is open in the app. Disconnect it and connect again.`);
    clear(); try { return await ui.sendTransaction({ validUntil: Math.floor(until || Date.now() / 1000 + 300), network: '-239', from: ui.account.address, messages: [{ address, amount: String(amount), ...(payload ? { payload } : {}) }] }); } catch (e) {
      ui.closeModal(); if (/reject|declin/i.test(`${e && e.name} ${e && e.message}`)) throw oops('cancel', 'Вы отменили перевод в кошельке.', 'You cancelled the transfer in the wallet.');
      throw oops('unsure', 'Кошелёк не подтвердил отправку. Если перевод уже ушёл, сайт увидит его сам.', 'The wallet did not confirm sending. If the transfer has gone out, the site will find it.'); }
  };

  const box = $('#wl'), pane = $('#wl-box'); let from = null, closed = null, born = 0;
  const show = (v, back) => { $$('.wl-v', box).forEach((e) => { e.hidden = e.dataset.v !== v; }); box.dataset.v = v; box.setAttribute('aria-labelledby', { wallet: 'wl-h', again: 'wl-eh', tg: 'wl-gh' }[v]); if (closed) { const f = closed; closed = null; f(); } closed = back || null; if (box.open && !box.classList.contains('out')) return; if (box.open) box.close(); from = document.activeElement; box.classList.remove('out'); box.style.transform = ''; box.classList.toggle('rich', v === 'wallet' && peek()); box.showModal(); born = performance.now(); pane.scrollTop = 0; box.focus({ preventScroll: true }); };
  const gone = () => { box.classList.remove('out'); box.style.transform = box.style.transition = box.style.animation = ''; if (closed) { const f = closed; closed = null; f(); } if (from && from.isConnected && from.matches(':focus-visible')) from.focus({ preventScroll: true }); };
  box.addEventListener('close', gone);
  const shut = () => { if (!box.open || box.classList.contains('out')) return; if (calm) return box.close(); box.classList.add('out'); box.style.transition = box.style.transform = ''; setTimeout(() => { if (box.classList.contains('out')) box.close(); }, 300); };
  $('#wl-x').onclick = shut; box.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  const past = (e) => { const r = box.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let g = null, out = false;
  box.addEventListener('pointerdown', (e) => { out = e.target === box && past(e); if (e.pointerType === 'mouse' || innerWidth > 820 || pane.scrollTop > 0) return; g = { id: e.pointerId, y: e.clientY, last: e.clientY, t: e.timeStamp, v: 0, on: false }; });
  box.addEventListener('click', (e) => { if (e.target === box && out && past(e) && performance.now() - born > 500) shut(); });
  box.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; if (!g.on) { if (Math.abs(e.clientY - g.y) < 8) return; g.on = true; g.y = g.last = e.clientY; try { box.setPointerCapture(g.id); } catch (_) { } box.style.transition = box.style.animation = 'none'; return; } const dt = Math.max(1, e.timeStamp - g.t); g.v += ((e.clientY - g.last) / dt - g.v) * .5; g.last = e.clientY; g.t = e.timeStamp; const k = e.clientY - g.y; box.style.transform = `translateY(${k > 0 ? k : k * .15}px)`; });
  const lift = (e) => { if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (!q.on) return; const d = q.last - q.y; box.style.transition = ''; if (d > 110 || q.v > .55) { void box.offsetHeight; shut(); } else box.style.transform = ''; };
  box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);

  const again = (e) => new Promise((ok) => {
    $('#wl-eh').textContent = e.code === 'sign' || e.code === 'proof' ? pick('Кошелёк не подписал вход', 'The wallet did not sign') : e.code === 'deny' ? pick('Подключение отклонено', 'Connection declined') : pick('Не получилось подключить', 'Could not connect');
    $('#wl-et').textContent = e.code === 'sign' || e.code === 'deny' ? pick('Подпись нужна, чтобы убедиться, что кошелёк ваш. Она бесплатная и ничего не переводит.', 'The signature proves the wallet is yours. It is free and moves no funds.') : e.text || pick('Попробуйте ещё раз.', 'Try again.');
    let yes = false; $('#wl-re').onclick = () => { yes = true; box.close(); }; $('#wl-no').onclick = shut; show('again', () => ok(yes));
  });

  let entering = null; who.telegram = (o = {}) => (entering ||= (async () => {
    await who.ready; if (!o.bot) { if (who.me && who.me.tg) return true; if (who.me && who.me.tg_open === false) return false; }
    if (init && !o.bot) { try { put(await api('tg/webapp', { init })); return !!who.me.tg; } catch (e) { toast(e.text); return false; } }
    return new Promise((ok) => { let live = true, yes = false, code = null, bell = 0; const N = $('#wl-num'), T = $('#wl-gt'), go = $('#wl-go'), anew = $('#wl-new');
      const say = (n, t, link) => { N.textContent = n; T.textContent = t; go.hidden = !link; anew.hidden = !!link || n === '··'; if (link) go.href = link; };
      const stop = (t) => { clearTimeout(bell); code = null; say('', t, null); };
      const look = async () => { clearTimeout(bell); const c = code; if (!live || !c) return; if (!document.hidden) try { const { state } = await api(`tg/poll?code=${encodeURIComponent(c)}`); if (!live || c !== code) return; if (state === 'ok') { put(await api('me')); yes = true; toast(pick('Telegram подключён', 'Telegram connected')); return shut(); } if (state === 'no') return stop(pick('Вход отклонён в боте.', 'Sign-in was declined in the bot.')); if (state === 'late') return stop(pick('Время вышло. Возьмите новое число.', 'Time is up. Get a new number.')); } catch (_) { } bell = setTimeout(look, 2000); };
      const begin = async () => { say('··', pick('Готовим вход', 'Preparing'), null); try { const b = await api('tg/begin', o.bot ? { admin: true } : {}); if (!live) return; code = b.code; say(String(b.num), /[?&]start=in_/.test(b.url) ? pick('Откройте бота и нажмите в нём это число.', 'Open the bot and tap this number there.') : pick('Мы написали вам в Telegram. Откройте письмо и введите это число.', 'We messaged you on Telegram. Open the message and enter this number.'), b.url); bell = setTimeout(look, 2000); } catch (e) { if (live) stop(e.text); } };
      const back = () => { if (!document.hidden) look(); }; document.addEventListener('visibilitychange', back); anew.onclick = begin;
      show('tg', () => { live = false; clearTimeout(bell); document.removeEventListener('visibilitychange', back); ok(yes); }); begin(); });
  })().finally(() => { entering = null; }));

  const btn = $('#wl-b'), label = $('span', btn);
  btn.onclick = async () => { if (!purse() && !(who.last && !who.me)) { who.connect(); return; } show('wallet'); await who.ready; if (who.me && !purse()) return shut(); weigh(true); };
  const line = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const mine = () => (who.me ? who.me.card : who.last && who.last.card) || null, peek = () => { const w = purse() || who.last; return !!(w && w.enough); };
  who.goals = (box, w, c) => {
    const s = data.shop || {}, off = s.off ? pick(` ${s.off} %`, ` ${s.off}%`) : '', left = (n) => `${num(n)} MTONGA`;
    const list = [[w.enough, w.need_card, (w.units || 0) / (s.cardTokens || 1e6), c ? pick('Карта действует', 'Your card is active') : pick('Карту можно выпустить', 'You can issue a card'), (n) => (c ? pick(`Карте не хватает ${n}`, `Your card needs ${n} more`) : pick(`До карты ещё ${n}`, `${n} more for a card`))],
      [w.perks, w.need_perks, (w.percent || 0) / (s.cardMin || .5), pick(`Скидка${off} действует`, off ? `${off.trim()} discount is active` : 'Discount is active'), (n) => pick(`До скидки${off} ещё ${n}`, `${n} more for ${off ? `a${off}` : 'a'} discount`)]];
    if (!box.firstChild) box.append(...list.map(() => { const e = document.createElement('div'); e.innerHTML = '<p><svg class="i" aria-hidden="true"><use href="#i-ok"/></svg><span></span></p><i aria-hidden="true"><i></i></i>'; return e; }));
    list.forEach(([has, need, part, yes, no], i) => { const e = box.children[i], t = has ? yes : need ? no(left(need)) : '\u00a0', o = $('span', e); e.classList.toggle('on', !!has); if (o.textContent !== t) o.textContent = t; $('i>i', e).style.transform = `translateX(${(Math.min(1, part) - 1) * 100}%)`; });
  };
  const paint = () => {
    const w = purse() || (who.me ? null : who.last); btn.classList.toggle('on', !!w); line('#wl-b span', w ? (w.units == null ? 'MTONGA' : short(w.units)) : pick('Кошелёк', 'Wallet')); btn.setAttribute('aria-label', w ? pick('Мой кошелёк', 'My wallet') : pick('Подключить кошелёк', 'Connect wallet'));
    if (!w) return; const n = w.units == null ? '…' : num(w.units); line('#wl-a span', cut(w.address)); line('#wl-n', n); $('#wl-h').style.setProperty('--w', who.em(n));
    const m = data.market, cost = w.usd != null ? w.usd : m && w.units != null ? w.units * m.price_usd : null; line('#wl-pc', w.percent == null ? '\u00a0' : pick(`${pct(w.percent)} % выпуска`, `${pct(w.percent)}% of supply`)); line('#wl-usd', cost === null ? '' : `≈ ${money(cost)}`);
    const c = mine(), pic = $('#wl-card img'), src = `img/mk-${c ? c.base : 'blue'}.webp`; if (w.enough && pic.getAttribute('src') !== src) pic.src = src; if (box.open && box.dataset.v === 'wallet') box.classList.toggle('rich', peek());
    who.goals($('#wl-goals'), w, c);
  };
  const pct = who.pct = (p) => num(p, p >= 10 ? 1 : p >= .1 ? 2 : p > 0 ? 4 : 0), money = who.money = (v) => (v >= 100 ? usd(Math.round(v)) : pick(`${num(v, 2)} $`, `$${num(v, 2)}`));
  $('#wl-off').onclick = async () => { shut(); try { await who.leave(); toast(pick('Кошелёк отключён', 'Wallet disconnected')); } catch (e) { toast(e.text); } };
  $('#wl-a').onclick = async () => { const w = purse() || who.last; if (!w) return; await copy(w.address); const u = $('#wl-a use'); u.setAttribute('href', '#i-ok'); setTimeout(() => u.setAttribute('href', '#i-copy'), 1800); };
  on('me', paint); on('data', paint); on('lang', () => { $('#wl-x').setAttribute('aria-label', pick('Закрыть', 'Close')); paint(); });
  if (document.body.dataset.page === 'order') who.ready.then(() => setTimeout(who.warm, 1500));
})();
