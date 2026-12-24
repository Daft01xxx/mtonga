window.Lens = (() => {
  const all = [], NS = 'http://www.w3.org/2000/svg', can = !!navigator.userAgentData && CSS.supports('backdrop-filter', 'url("#a")'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute'; document.body.append(svg);
  const map = (W, H, [x0, y0, w, h, r], rim) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(W, H), a = im.data, x1 = x0 + w, y1 = y0 + h; a.fill(128); for (let i = 3; i < a.length; i += 4) a[i] = 255;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x++) { const dx = x + .5 - Math.max(x0 + r, Math.min(x1 - r, x + .5)), dy = y + .5 - Math.max(y0 + r, Math.min(y1 - r, y + .5)), d = Math.hypot(dx, dy), q = r - d; if (!d || q >= rim || q <= 0) continue;
      const t = Math.asin(Math.min(.995, (1 - q / rim) ** 2)), b = Math.min(1, Math.tan(t - Math.asin(Math.sin(t) / 1.5)) / 1.02) * Math.min(1, q / 1.5), i = (y * W + x) * 4; a[i] = Math.round(127.5 - dx / d * b * 127.5); a[i + 1] = Math.round(127.5 - dy / d * b * 127.5); }
    g.putImageData(im, 0, 0); return c.toDataURL(); };
  let n = 0; const half = (v) => Math.round(v * 2) / 2;
  class Glass {
    constructor(el, o) { this.el = el; this.layer = o.layer || el; this.o = o; el.classList.add('glass'); this.ro = new ResizeObserver(() => this.refresh()); this.ro.observe(el); if (o.layer) this.ro.observe(o.layer); }
    refresh() { const { el, layer, o } = this, a = layer.getBoundingClientRect(), b = el.getBoundingClientRect(); if (!b.width || !a.width) return;
      const s = layer === el ? [0, 0, el.offsetWidth, el.offsetHeight] : [b.left - a.left, b.top - a.top, b.width, b.height].map(half), r = s[4] = Math.min(s[2] / 2, s[3] / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 1e4), W = Math.round(layer.offsetWidth), H = Math.round(layer.offsetHeight), key = [W, H, ...s].join(); if (key === this.key) return; this.key = key;
      if (layer !== el) { const [x, y, w, h] = s, arc = (at) => `radial-gradient(circle at ${at},#000 ${r - .25}px,#0000 ${r + .25}px)`; layer.style.setProperty('--cap', `${arc('100% 50%')} ${x}px ${y}px/${r}px ${h}px no-repeat,linear-gradient(#000,#000) ${x + r}px ${y}px/${w - 2 * r}px ${h}px no-repeat,${arc('0 50%')} ${x + w - r}px ${y}px/${r}px ${h}px no-repeat`); }
      if (!can) return; layer.style.removeProperty('--bend'); clearTimeout(this.wait); this.wait = setTimeout(() => this.bend(W, H, s, key), this.node ? 200 : 0); }
    async bend(W, H, s, key) { const k = Math.max(.64, Math.min(1, s[3] / 56)), rim = (this.o.rim || 11) * k, shift = (this.o.shift || 16) * k, im = new Image(), id = `bend${++n}`; im.src = map(W, H, s, rim); await im.decode().catch(() => {}); if (this.key !== key) return;
      const f = document.createElementNS(NS, 'filter'); for (const [q, v] of Object.entries({ id, x: 0, y: 0, width: W, height: H, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(q, v); f.innerHTML = `<feImage href="${im.src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${2 * shift}" xChannelSelector="R" yChannelSelector="G"/>`; svg.append(f);
      await new Promise(requestAnimationFrame); if (this.node) this.node.remove(); this.node = f; if (this.key === key) this.layer.style.setProperty('--bend', `url("#${id}")`); }
    remove() { this.ro.disconnect(); this.key = ''; this.layer.style.removeProperty('--bend'); if (this.node) this.node.remove(); all.splice(all.indexOf(this), 1); }
  }
  return { all, ok: can, attach(el, o = {}) { let g = all.find((x) => x.el === el); if (!g) all.push(g = new Glass(el, o)); return g; }, refresh() { all.forEach((g) => g.refresh()); }, poke() {} };
})();

(() => {
  const { $, $$, en, setLang, isRu, on, calm } = M, Lens = window.Lens;
  en({ nHome: 'Home', nPrice: 'Price', nFunds: 'Funds', nPlan: 'Plan', nCap: 'Caps', nPeople: 'Community', nChat: 'Chat', buyS: 'Buy' });
  const bar = $('#bar'), pill = $('#pill'), menu = $('#menu'), dock = $('#dock'), lang = $('#lang'), phone = matchMedia('(max-width:820px)'), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  lang.onclick = () => setLang(isRu() ? 'en' : 'ru');
  on('lang', () => { lang.textContent = isRu() ? 'EN' : 'RU'; lang.setAttribute('aria-label', isRu() ? 'Switch to English' : 'Переключить на русский'); });
  Lens.attach(pill, { layer: $('.melt', bar) }); Lens.attach(dock, { layer: $('.melt', dock) });
  $$('use', dock).forEach((u) => { const s = $(u.getAttribute('href')), v = u.parentNode; v.setAttribute('viewBox', '0 0 24 24'); v.classList.add(s.id); v.replaceChildren(...s.firstElementChild.cloneNode(true).childNodes); v.style.cssText = 'fill:currentColor;stroke:none'; });

  function drop(box) {
    const tabs = $$('a', box), plate = $('.plate', box), s = { tabs, at: -1 }, put = (x, w) => { box.style.setProperty('--x', `${x}px`); box.style.setProperty('--w', `${w}px`); };
    s.lay = () => { const a = tabs[s.at]; if (a && s.pull === undefined) put(a.offsetLeft, a.offsetWidth); };
    s.go = (i, x) => { if (i === s.at && x === undefined && s.pull === undefined) return; const a = tabs[i], first = s.at < 0, far = i !== s.at; s.at = i; s.pull = x; box.style.setProperty('--lit', a ? 1 : 0); if (!a) return;
      if (first) plate.style.transition = 'opacity .2s'; put(x === undefined ? a.offsetLeft : x, a.offsetWidth); if (first) { plate.offsetWidth; plate.style.transition = ''; } else if (far && x === undefined && !calm) plate.animate([{ scale: '1' }, { scale: '1.08 .94', offset: .4 }, { scale: '.985 1.015', offset: .75 }, { scale: '1' }], { duration: 480, easing: 'cubic-bezier(.3,.7,.3,1)' }); };
    s.still = (i) => { const a = tabs[i]; plate.style.transition = 'none'; s.at = i; box.style.setProperty('--lit', 1); put(a.offsetLeft, a.offsetWidth); plate.offsetWidth; plate.style.transition = ''; };
    new ResizeObserver(s.lay).observe(box); tabs.forEach((a) => new ResizeObserver(s.lay).observe(a)); return s; }
  const sm = drop(menu), sd = drop(dock), slides = [sm, sd];

  const SPOT = { index: 0, plan: 1, price: 2, funds: 3, caps: 4, order: 4, community: 5 }, tabs = ['index', 'plan', 'price', 'funds', 'caps', 'community']; let page, here, top, acts;
  const meet = () => { page = M.page; here = SPOT[page] ?? -1; top = $('#top'); acts = $$('.act', top || document); }; meet();
  const open = (href, again) => { if (M.go) M.go(href, again); else if (again) location.replace(href); else location.href = href; };
  const MOVED = { plan: '/plan', price: '/price', deals: '/price#deals', swap: '/price#swap', relaunch: '/price#relaunch', funds: '/funds', caps: '/caps', cap: '/caps#cap', wear: '/caps#wear', people: '/community', ask: '/community#ask' }, moved = () => { const id = location.hash.slice(1), to = page === 'index' && !document.getElementById(id) && MOVED[id]; if (to) open(to, true); }; on('ready', moved); addEventListener('hashchange', moved);
  let hover = -1; const show = (i) => slides.forEach((s) => s.tabs.forEach((a, n) => { a.classList.toggle('on', n === i); if (n === i) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }));
  const pickTab = (i) => { show(i); sd.go(i); sm.go(i); }, rest = () => { hover = -1; pickTab(here); };
  if (here >= 0) { slides.forEach((s) => s.still(here)); show(here); }
  const lift = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return false; e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); return true; };
  slides.forEach((s) => s.tabs.forEach((a, i) => a.addEventListener('click', (e) => { if (tabs[i] === page) lift(e); else if (!(e.metaKey || e.ctrlKey || e.shiftKey)) pickTab(i); })));
  $('.logo', bar).addEventListener('click', (e) => { if (page === 'index') lift(e); });
  addEventListener('pageshow', (e) => { if (e.persisted) rest(); });
  if (matchMedia('(hover:hover)').matches) { sm.tabs.forEach((a, i) => a.addEventListener('pointerenter', () => { hover = i; sm.go(i); })); menu.addEventListener('pointerleave', () => { hover = -1; sm.go(sd.at); }); }
  let d = null, mute = 0; const under = (x) => { const r = dock.getBoundingClientRect(), n = sd.tabs.length, w = (r.width - 10) / n; return [clamp(Math.floor((x - r.left - 5) / w), 0, n - 1), clamp(x - r.left - w / 2, 5, r.width - 5 - w)]; };
  dock.addEventListener('pointerdown', (e) => { if (!e.button) d = { id: e.pointerId, x: e.clientX, on: false }; });
  dock.addEventListener('pointermove', (e) => { if (!d || d.id !== e.pointerId) return; if (!d.on) { if (Math.abs(e.clientX - d.x) < 7) return; d.on = true; dock.classList.add('drag'); try { dock.setPointerCapture(d.id); } catch (_) { } } const [i, x] = under(e.clientX); if (i !== sd.at) show(i); sd.go(i, x); });
  const up = (e) => { if (!d || d.id !== e.pointerId) return; const q = d; d = null; if (!q.on) return; dock.classList.remove('drag'); mute = performance.now() + 60; const i = sd.at; sd.go(i); if (e.type !== 'pointerup') rest(); else if (tabs[i] === page) { pickTab(i); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } else { pickTab(i); open(sd.tabs[i].href); } }; dock.addEventListener('pointerup', up); dock.addEventListener('pointercancel', up);
  dock.addEventListener('click', (e) => { if (performance.now() < mute) { e.preventDefault(); e.stopPropagation(); } }, true); dock.addEventListener('dragstart', (e) => e.preventDefault()); dock.addEventListener('contextmenu', (e) => { if (phone.matches) e.preventDefault(); });

  const look = () => { if (top && page === 'index') bar.classList.toggle('past', scrollY > top.offsetHeight * .8);
    const h = dock.offsetHeight, hide = h > 0 && acts.some((a) => { const r = a.getBoundingClientRect(); return r.height && r.bottom > innerHeight - h - 16 && r.top < innerHeight - 6; }); dock.classList.toggle('off', hide); };
  let due = 0; const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; look(); }); }; addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon); on('data', soon); const tall = new ResizeObserver(soon); tall.observe($('main')); document.addEventListener('transitionend', (e) => { if (!e.target.closest('.bar,.dock')) soon(); }); look();
  on('page', () => { meet(); tall.disconnect(); tall.observe($('main')); bar.classList.add('cut'); bar.classList.toggle('past', page !== 'index'); if (sd.at !== here) pickTab(here); else show(here); look(); requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.remove('cut'))); setTimeout(() => $$('main .glass').forEach((e) => Lens.attach(e)), 300); });
  addEventListener('load', () => setTimeout(() => $$('main .glass').forEach((e) => Lens.attach(e)), 300));
})();
