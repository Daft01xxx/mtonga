(() => {
  const { $, $$, en, on, pick, calm } = M;
  en({ cwBoth: 'Our merch', cwBlue: 'Blue', cwBlack: 'Black', tBoth: 'Both', tBlue: 'Blue', tBlack: 'Black', capGo: 'Order a cap' });
  const root = $('#caps-root'), box = $('#caps-box'), turn = $('#caps-turn'), tabs = $$('button', turn), words = $$('h2 span', root), pics = $$('img', box), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let page = 0, drag = 0, scene = null, P = null;

  const SPAN = 1.9, UP = .34, DOWN = .58, TURN = .27, SOLO = .28;
  const cap = (x, y, s, yaw, roll, z) => ({ x, y: y - s * DOWN, s, yaw, pitch: .13, roll, z });
  const lay = () => {
    const W = root.clientWidth, small = W <= 800, c = W / 2, base = turn.offsetTop, h2 = words[0].parentElement, top = h2.offsetTop, f = (n) => parseFloat(getComputedStyle(words[n]).fontSize), all = UP + DOWN; let s1, s2, y1, y2, d, up, side;
    if (small) { y1 = base + 4; y2 = base + 8; s2 = Math.min((y2 - top - f(0) * .74) / (all + .2), W * .6); s1 = Math.min((y1 - top - f(1) * .56) / all, W * .8); d = W * .19; up = clamp((y2 - top - f(0) * .74) / s2 - all, .2, .36); side = .07; }
    else { y1 = base + 34; y2 = base + 12; s2 = Math.min((y2 - top - f(0) * .56) / all, W * .36); s1 = Math.min((y1 - top - f(1) * .4) / all, W * .5); d = s2 * .47; up = .07; side = -.07; }
    const out = W / 2 + s1 * .9;
    P = { blue: [cap(c - d, y2, s2, TURN, .02, 2), cap(c + s1 * side, y1, s1, -SOLO, 0, 2), cap(c - out, y1, s1 * .92, .9, .12, 1)],
      black: [cap(c + d * 1.06, y2 - s2 * up, s2 * .96, -TURN * .72, -.02, 1), cap(c + out, y1, s1 * .92, -.9, -.12, 1), cap(c - s1 * side, y1, s1, SOLO, 0, 2)] };
    stand();
  };
  const aim = (k) => { const a = P[k], p = clamp(page + drag, -.35, 2.35), i = clamp(Math.floor(p), 0, 1), t = p - i, m = {}; for (const q in a[0]) m[q] = q === 'z' ? a[page].z : a[i][q] + (a[i + 1][q] - a[i][q]) * t; return m; };
  const stand = () => { if (scene) return; pics.forEach((e) => { const a = aim(e.dataset.of), z = a.s * SPAN; if ((page === 1 && e.dataset.of === 'blue') || (page === 2 && e.dataset.of === 'black')) a.x = root.clientWidth - a.x; e.style.width = e.style.height = '1000px'; e.style.zIndex = a.z; e.style.transform = `translate(${a.x - z / 2}px,${a.y - z / 2}px) scale(${z / 1000})`; }); };

  const NAMES = () => [pick('Синяя кепка MTONGA и чёрная кепка Make TON Great Again', 'Blue MTONGA cap and black Make TON Great Again cap'), pick('Синяя кепка MTONGA', 'Blue MTONGA cap'), pick('Чёрная кепка Make TON Great Again', 'Black Make TON Great Again cap')];
  const paint = () => { box.setAttribute('aria-label', NAMES()[page]); tabs.forEach((b, i) => { b.setAttribute('aria-checked', String(i === page)); b.tabIndex = i === page ? 0 : -1; }); words.forEach((e, i) => { e.classList.toggle('on', i === page); e.classList.toggle('was', i < page); e.setAttribute('aria-hidden', String(i !== page)); }); turn.style.setProperty('--at', page); way(); };
  const go = (n) => { n = clamp(n, 0, 2); drag = 0; if (n !== page) { page = n; root.dataset.page = n; root.classList.toggle('dark', n === 2); turn.classList.toggle('night', n === 2); paint(); dispatchEvent(new Event('scroll')); } stand(); if (scene) { scene.home(); scene.wake(); } };
  tabs.forEach((b, i) => { b.onclick = () => go(i); });
  turn.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); go(page + d); tabs[page].focus(); });
  on('lang', () => { paint(); turn.setAttribute('aria-label', pick('Какую кепку показать', 'Which cap to show')); });

  const hit = (x, y) => { const r = root.getBoundingClientRect(); x -= r.left; y -= r.top; return ['blue', 'black'].map((k) => [k, aim(k)]).sort((a, b) => b[1].z - a[1].z).map(([k, a]) => [k, Math.hypot((x - a.x) / (a.s * .56), (y - a.y - a.s * .12) / (a.s * .52))]).filter((a) => a[1] < 1).map((a) => a[0])[0]; };
  const hand = (v) => { if (document.body.style.cursor !== v) document.body.style.cursor = v; };
  let g = null;
  root.addEventListener('pointerdown', (e) => { if (g || e.button || e.target.closest('a,button')) return; const cap = scene && hit(e.clientX, e.clientY); g = { id: e.pointerId, cap, x: e.clientX, y: e.clientY, x0: e.clientX, on: false, vx: 0, vy: 0, t: e.timeStamp, mouse: e.pointerType === 'mouse' }; if (g.mouse) e.preventDefault(); });
  root.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) { if (scene && e.pointerType === 'mouse' && !g) { hand(!e.target.closest('a,button') && hit(e.clientX, e.clientY) ? 'grab' : ''); if (!calm) scene.look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); } return; }
    if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < (g.mouse ? 2 : 6)) return; if (!g.mouse && Math.abs(e.clientX - g.x) < Math.abs(e.clientY - g.y)) return; g.on = true; g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp; try { root.setPointerCapture(g.id); } catch (_) { } if (g.cap) { scene.hold(g.cap); hand('grabbing'); } return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = Math.max(1, e.timeStamp - g.t) / 1000, k = Math.min(1, dt * 22); g.vx += (dx / dt - g.vx) * k; g.vy += (dy / dt - g.vy) * k; g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp;
    if (g.cap) scene.turn(g.cap, dx, dy); else { let d = -(g.x - g.x0) / (root.clientWidth * .8); if (page + d < 0 || page + d > 2) d *= .3; drag = clamp(d, -1, 1); if (scene) scene.wake(); }
  });
  const end = (e) => { if (!g || e.pointerId !== g.id) return; const q = g; g = null; hand(''); if (!q.on) return; const still = e.timeStamp - q.t > 90; if (q.cap) scene.drop(q.cap, still ? 0 : q.vx, still ? 0 : q.vy); else { const v = still ? 0 : -q.vx / root.clientWidth, d = drag; go(e.type !== 'pointercancel' && (Math.abs(d) > .28 || Math.abs(v) > .55) && Math.sign(d) === Math.sign(d + v * .3) ? page + Math.sign(d) : page); } };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); root.addEventListener('pointerleave', () => { if (scene && !g) { scene.look(0, 0); hand(''); } });
  root.addEventListener('touchmove', (e) => { if (g && g.on && e.cancelable) e.preventDefault(); }, { passive: false });

  const buy = $('.caps-buy', root), way = () => { const o = !(M.data.shop && M.data.shop.sales === false); buy.href = o ? `/order?c=${page === 2 ? 'black' : 'blue'}` : 'https://mtonga.tonclub.club/caps'; if (o) { buy.removeAttribute('target'); buy.removeAttribute('rel'); } else { buy.target = '_blank'; buy.rel = 'noopener'; } };
  on('data', way);
  paint(); lay(); if (document.fonts) document.fonts.ready.then(lay); new ResizeObserver(lay).observe(root); on('lang', () => lay());

  let tries = 0; const load = () => M.scenes().then((m) => m.caps({ box, glb: `cap.glb${M.V}`, aim, page: () => page, calm })).then((s) => { scene = s; M.caps = s; box.classList.add('on'); if (!tries) hi.observe(root); s.onfail(() => { scene = null; box.classList.remove('on'); stand(); if (tries++ < 2) setTimeout(load, 1500); }); }).catch((e) => console.warn('кепки остались картинками', e));
  const hi = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { hi.disconnect(); if (scene) scene.hello(); } }, { threshold: .45 });
  const near = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { near.disconnect(); load(); } }, { rootMargin: '900px 0px' });
  if (M.gl) { if (matchMedia('(hover:hover)').matches) near.observe(root); else root.addEventListener('pointerdown', load, { once: true }); }
})();
