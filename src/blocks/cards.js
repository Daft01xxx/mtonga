(() => {
  const { $, $$, en, on, pick, calm, V } = M, box = $('#cards'); if (!box) return;
  en({ cdGet: 'Get the card', mxH: 'Fusion', mxP: 'Two cards make one shared look. Tokens stay with their owners.', mxA: 'Base', mxB: 'Gems' });
  const ONE = { blue: ['Синяя', 'Blue', 0, '#1f6dff', ['#1d6bff', '#0547e0', '#6fb0ff']], pearl: ['Жемчужная', 'Pearl', 1, '#b9c9e2', ['#f3f7fc', '#d6e1ef', '#7f9ecb']], violet: ['Фиолетовая', 'Violet', 0, '#7a3df0', ['#7d40ff', '#5217d4', '#b795ff']], gold: ['Золотая', 'Gold', 2, '#eab04a', ['#f2c464', '#d6962c', '#fff3d2']], black: ['Чёрная', 'Black', 1, '#161c2a', ['#1b2231', '#070a11', '#7488ad']] }, NAMES = Object.keys(ONE);
  const TWO = { 'black-gold': 'Black Gold', 'black-black': 'Obsidian', 'black-blue': 'Midnight Blue', 'black-pearl': 'Dark Pearl', 'black-violet': 'Black Amethyst', 'blue-blue': 'Deep Blue', 'blue-gold': 'Blue Gold', 'blue-pearl': 'Ice Pearl', 'blue-violet': 'Violet Tide', 'gold-gold': 'Sun Gold', 'gold-pearl': 'Golden Pearl', 'gold-violet': 'Royal Gold', 'pearl-pearl': 'Moon Pearl', 'pearl-violet': 'Lilac Pearl', 'violet-violet': 'Amethyst' };
  const name = (k) => pick(ONE[k][0], ONE[k][1]), GEM = 'M7.1 3.4h9.8c.6 0 1.1.2 1.5.7l3.7 4.5c.6.7.6 1.7.1 2.4l-8.6 9.800a2 2 0 0 1-3 0L2 11c-.6-.7-.5-1.7 0-2.4l3.7-4.500c.3-.5.9-.7 1.400-.7Z';
  const art = (k) => { const c = ONE[k][4]; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 618"><linearGradient id="f" x1="0" y1="0" x2=".55" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient><path fill="url(#f)" d="M0 0h1000v618H0z"/>${[70, 53, 38, 24.5, 11.5].map((z, i) => `<path transform="translate(842 424) scale(${z}) translate(-12 -11.6)" d="${GEM}" fill="${c[2]}" fill-opacity="${[.1, .14, .2, .28, .7][i]}"/>`).join('')}</svg>`)}")`; };
  let kit = null; const engine = () => (kit = kit || import(`./card3d.js${V}`));
  const radio = (e, view, choose) => { e.innerHTML = NAMES.map((k) => `<button type="button" role="radio" data-k="${k}">${view(k)}</button>`).join(''); const bs = $$('button', e); let cur = '';
    const mark = (k) => { cur = k; bs.forEach((b) => { const yes = b.dataset.k === k; b.setAttribute('aria-checked', String(yes)); b.tabIndex = yes ? 0 : -1; }); };
    bs.forEach((b) => { b.onclick = () => { if (b.dataset.k !== cur) { mark(b.dataset.k); choose(b.dataset.k); } }; }); e.addEventListener('keydown', (v) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[v.key]; if (!d) return; v.preventDefault(); const b = bs[(NAMES.indexOf(cur) + d + 5) % 5]; b.focus(); b.click(); });
    on('lang', () => bs.forEach((b) => b.setAttribute('aria-label', name(b.dataset.k)))); return mark; };
  const chip = (k) => `<i style='background-image:${art(k)}'></i>`, gem = (k) => `<svg aria-hidden="true" style="fill:${ONE[k][3]}"><use href="#gem"/></svg>`;

  const cd = $('#cd'), stage = $('#cd-stage'), pic = $('img', stage), title = $('#cd-name'), flip = $('#cd-flip'); let show = null, at = 0, flat = false;
  const paint = (i) => { at = i; const k = NAMES[i]; cd.dataset.tone = ONE[k][2]; title.textContent = name(k); mark(k); if (flat) { pic.src = `img/mk-${k}.webp`; pic.width = 900; pic.height = 630; } };
  const mark = radio($('#cd-set'), chip, (k) => { const i = NAMES.indexOf(k); if (show) show.pick(i); paint(i); });
  const turned = (yes) => flip.setAttribute('aria-pressed', String(!!yes));
  flip.onclick = () => { if (show) show.flip(); };
  const plain = () => { flat = true; show = null; stage.classList.remove('live'); cd.classList.add('flat'); $$('source', stage).forEach((e) => e.remove()); flip.hidden = true; turned(false); paint(at); };

  const mx = $('#mx-stage'), go = $('#mx-go'), two = $('#mx-two'), head = $('#mx-h span'), pair = { a: 'black', b: 'gold' }; let mix = null, whole = false, timer = 0, early = false;
  const word = () => TWO[[pair.a, pair.b].sort().join('-')], ruler = document.createElement('canvas').getContext('2d');
  const fit = (e, t) => { ruler.font = '600 100px Onest'; const w = ruler.measureText(t).width / 100 - .06 * t.length; e.style.setProperty('--f', `${Math.min(24, 93 / w).toFixed(2)}cqw`); };
  const label = () => { go.textContent = whole ? pick('Разделить', 'Split') : pick('Соединить', 'Fuse'); };
  const said = (yes, wait) => { clearTimeout(timer); whole = yes; label(); const put = () => { mx.parentNode.classList.toggle('big', yes); if (yes) { fit(two, word()); two.textContent = word(); } head.classList.toggle('on', !yes); two.classList.toggle('on', yes); }; if (wait && !calm) timer = setTimeout(put, wait); else put(); };
  const join = () => { if (!mix) return; mix.fuse(pair.a, pair.b); said(true, 800); }, apart = () => { if (!mix) return; mix.split(); said(false); };
  const markA = radio($('#mx-a'), chip, (k) => { const redo = whole; pair.a = k; change(redo); }), markB = radio($('#mx-b'), gem, (k) => { const redo = whole; pair.b = k; change(redo); });
  const change = (redo) => { if (!mix) return; if (redo) { two.classList.remove('on'); join(); } else mix.set({ cards: [{ base: pair.a }, { base: pair.b }] }); };
  const begin = () => { go.classList.remove('busy'); if (early || whole) { early = false; join(); } };
  go.onclick = () => { if (!mix) { early = true; go.classList.add('busy'); } else if (whole) apart(); else join(); }; markA(pair.a); markB(pair.b);
  const plainMix = () => { mx.classList.remove('live'); mx.classList.add('flat'); mx.innerHTML = '<img class="mx-one" alt=""><img class="mx-one b" alt="">'; const [A, B] = $$('img', mx), put = () => { A.src = `img/mk-${pair.a}.webp`; B.src = `img/mk-${pair.b}.webp`; mx.classList.toggle('whole', whole); }; mix = { fuse() { whole = true; put(); }, split() { whole = false; put(); }, set: put }; put(); mx.onclick = () => go.click(); begin(); };

  on('lang', () => { title.textContent = name(NAMES[at]); label(); fit(head, head.textContent); stage.setAttribute('aria-label', pick('Карты MTONGA CARD', 'MTONGA CARD designs')); flip.setAttribute('aria-label', pick('Перевернуть карту', 'Flip the card')); $('#cd-set').setAttribute('aria-label', pick('Цвет карты', 'Card colour')); $('#mx-a').setAttribute('aria-label', pick('Карта, которая даёт фон', 'Card that gives the base')); $('#mx-b').setAttribute('aria-label', pick('Карта, которая даёт камни', 'Card that gives the gems')); });
  if (document.fonts) document.fonts.ready.then(() => { fit(head, head.textContent); if (whole) fit(two, two.textContent); });

  paint(0);
  const soon = (e, fn) => { const io = new IntersectionObserver((l) => { if (!l.some((x) => x.isIntersecting)) return; io.disconnect(); fn(); }, { rootMargin: '700px 0px' }); io.observe(e); };
  const live = (e, o, born, flat) => {
    let tries = 0; const back = () => { if (!document.hidden) setTimeout(up, 400); else document.addEventListener('visibilitychange', back, { once: true }); };
    const up = async () => { if (!M.gl) { flat(); return; } try { const { mount } = await engine(); let since = 0; const c = mount(e, o()); c.on('ready', () => { since = Date.now(); e.classList.add('live'); born(c); }).on('fail', () => { flat(); if (!since) return; tries = Date.now() - since > 20000 ? 1 : tries + 1; if (tries < 4) back(); }); } catch (_) { flat(); } };
    soon(e, up);
  };
  const sway = (e) => { if (calm) return; const io = new IntersectionObserver((l) => { if (!l.some((x) => x.isIntersecting)) return; io.disconnect(); const go = (x, y) => { const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', pointerId: 99, clientX: r.left + r.width * x, clientY: r.top + r.height * y })); }; go(1, .1); setTimeout(() => go(0, .8), 430); setTimeout(() => e.dispatchEvent(new PointerEvent('pointerleave', { pointerId: 99 })), 1000); }, { threshold: .75 }); io.observe(e); };
  let shown = false;
  live(stage, () => ({ mode: 'show', at }), (c) => { show = c; flat = false; cd.classList.remove('flat'); flip.hidden = false; c.pick(at, true).on('pick', paint).on('flip', turned).on('qr', (from) => M.qr({ text: 'https://mtonga.tonclub.club/card', title: 'MTONGA CARD', note: 'mtonga.tonclub.club/card', from })); if (!shown) { shown = true; sway(stage); } }, plain);
  live(mx, () => ({ mode: 'fuse', cards: [pair.a, pair.b], tap: false }), (c) => { mix = c; mx.classList.remove('flat'); mx.onclick = null; $$('.mx-one', mx).forEach((i) => i.remove()); c.set({ cards: [{ base: pair.a }, { base: pair.b }] }); c.on('tap', () => go.click()); begin(); }, plainMix);
})();
