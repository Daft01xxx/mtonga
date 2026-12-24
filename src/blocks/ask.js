(() => {
  const { $, $$, en, on, calm, nap, data, num } = M, chat = $('#ask-chat'), keys = $('#ask-keys'), all = $$('.ask-qa', chat);
  en({ askH: 'Questions before you buy',
    q3: 'How do I buy and\u00a0sell?', a3: 'Press “Buy”, pick a bot and add GRAM. You can sell in the same\u00a0place.', d3: 'Buy',
    q4: 'Can more tokens be minted?', a4: 'No. Minting is closed for\u00a0good.',
    q5: 'Where do the\u00a0funds\u00a0go?', a5: 'To two open wallets: the DEX fund and X verification. Every transfer is public.', d5: 'Take a look',
    q6: 'Do I get a\u00a0cap too?', a6: 'No. The cap is ordered separately and costs 4,000\u00a0₽.', d6: 'See the caps' });

  chat.classList.add('ask-live'); let tapped = false;
  all.forEach((e, i) => { const b = document.createElement('button'), a = $('p', e), d = $('.ask-do', e); a.id = `ask-a${i + 1}`; b.type = 'button'; b.className = 'ask-key'; b.setAttribute('aria-describedby', a.id); b.addEventListener('click', () => { tapped = true; ask(i); }); keys.append(b); if (d) d.tabIndex = -1; });
  const wide = matchMedia('(min-width:1000px)'); let fade = 40; const size = () => { const l = $$('.on', chat); l.forEach((e) => e.classList.remove('on')); const g = parseFloat(getComputedStyle(chat).rowGap) || 0, h = wide.matches ? all[0].offsetHeight + g + all[1].offsetHeight : Math.max(...all.map((e) => e.offsetHeight)); l.forEach((e) => e.classList.add('on')); chat.style.setProperty('--h', `${h}px`); chat.style.setProperty('--ext', wide.matches ? '0px' : `${keys.offsetHeight + parseFloat(getComputedStyle(keys).marginTop)}px`); fade = Math.min(76, Math.max(34, innerWidth * .05)); tidy(); };
  on('lang', () => { all.forEach((e, i) => { keys.children[i].textContent = $('.ask-q', e).textContent; }); size(); });
  let was = 0; new ResizeObserver(() => { if (chat.clientWidth !== was) { was = chat.clientWidth; size(); } }).observe(chat);
  document.fonts.ready.then(size);
  on('data', () => { const p = $('[data-t=a6]', chat), rub = data.shop && data.shop.rub; if (rub > 0 && !$('span', p)) p.textContent = p.textContent.replace(/\d[\d\s,.]*(?=\s₽)/, num(rub)); });

  const EASE = 'cubic-bezier(.22,1,.3,1)', move = (fn, but) => { const l = $$('.on', chat).filter((e) => e !== but), y = l.map((e) => e.getBoundingClientRect().top); fn(); if (!calm) l.forEach((e, i) => { e.getAnimations().forEach((a) => a.cancel()); const d = y[i] - e.getBoundingClientRect().top; if (d) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 620, easing: EASE }); }); };
  const tidy = () => { $$('.on', chat).forEach((e) => ['.ask-q', 'p'].forEach((q) => { const b = $(q, e), h = b.offsetHeight; b.classList.toggle('ask-gone', e.offsetTop + b.offsetTop + h - fade * .7 < h * (wide.matches ? .55 : .8)); })); };
  const look = (e) => { const d = chat.getBoundingClientRect().top + e.offsetTop - (wide.matches ? 92 : 76); if (d < 0) scrollBy({ top: d, behavior: calm ? 'auto' : 'smooth' }); };
  let turn = 0, last = null;
  const reply = (e) => { if (!e.classList.contains('ask-hush')) return; move(() => e.classList.remove('ask-hush')); tidy(); if (tapped && e === last) look(e); if (calm) return;
    const pop = (el, delay) => el.animate([{ transform: 'translateY(14px) scale(.9)', opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: 460, delay, fill: 'backwards', easing: EASE }), d = $('.ask-do', e); pop($('p', e), 0); if (d) pop(d, 90); };
  async function ask(i) {
    const e = all[i], q = $('.ask-q', e), my = ++turn; if (last && last !== e) reply(last); if (last === e) return; last = e;
    $$('.ask-do', chat).forEach((d) => { d.tabIndex = -1; }); const d = $('.ask-do', e); if (d) d.tabIndex = 0;
    move(() => { e.classList.remove('on'); e.classList.add('on', 'ask-hush'); chat.append(e); }, e); tidy(); keys.children[i].classList.add('ask-did');
    if (calm) return reply(e);
    const b = q.getBoundingClientRect(), a = keys.children[i].getBoundingClientRect();
    q.animate([{ transformOrigin: '100% 0', transform: `translate(${a.right - b.right}px,${a.top - b.top}px) scale(${Math.min(1, a.height / b.height)})`, opacity: 0 }, { opacity: 1, offset: .14 }, { transformOrigin: '100% 0', transform: 'none', opacity: 1 }], { duration: 620, easing: EASE });
    await nap(300); if (my === turn) reply(e);
  }
  const first = (i) => { all[i].classList.add('on'); chat.append(all[i]); keys.children[i].classList.add('ask-did'); last = all[i]; };
  if (wide.matches) first(1); first(0); $('.ask-do', all[0]).tabIndex = 0;
})();
