(() => {
  const { $, en, on, pick, calm } = M;
  en({ lead: 'MTONGA, a community meme token on TON.', buy: 'Buy MTONGA' });
  const hero = $('#top'), box = $('#flag'), pic = $('img', box), h1 = $('h1', hero), SPAN = 3.2; let at = null, scene = null;
  const lay = () => {
    const W = hero.clientWidth, small = W <= 820, f = parseFloat(getComputedStyle(h1).fontSize), low = h1.offsetTop + h1.offsetHeight, act = $('.act', hero), base = small ? $('.lead', hero).offsetTop : act ? act.offsetTop : hero.clientHeight - f * .12;
    if (small) { const s = Math.min(W * .6, (base - low - 8) / 1.33); at = { x: Math.max(14, Math.min(24, W / 2 - s * .75)) + s * .75, y: (low + base) / 2 + s * .1, s, yaw: -.06, pitch: 0, roll: 0 }; }
    else { const top = low + f * .04, s = Math.min((base - top) / 1.31, W * .36); at = { x: W / 2 + s * .03, y: top + s * .74, s, yaw: -.16, pitch: .03, roll: .035 }; }
    pic.style.transform = `translate(${at.x}px,${at.y}px) rotate(${-at.roll}rad) scale(${at.s * SPAN / 1200}) translate(-600px,-600px)`; if (scene) scene.redraw();
  };
  lay(); if (document.fonts) document.fonts.ready.then(lay); new ResizeObserver(lay).observe(hero);
  on('lang', () => { box.setAttribute('aria-label', pick('Белый флаг MTONGA с голубым камнем', 'White MTONGA flag with a blue gem')); lay(); });
  hero.addEventListener('pointermove', (e) => { if (!scene) return; const r = hero.getBoundingClientRect(); scene.gust(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 5 : 9); if (e.pointerType === 'mouse' && !calm) scene.look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
  hero.addEventListener('pointerleave', () => { if (scene) scene.look(0, 0); });
  let tries = 0; const load = () => M.scenes().then((m) => m.flag({ box, aim: () => at, calm })).then((s) => { scene = M.flag = s; box.classList.add('on'); s.onfail(() => { scene = null; box.classList.remove('on'); if (tries++ < 2) setTimeout(load, 1500); }); }).catch((e) => console.warn('флаг остался картинкой', e));
  if (M.gl) (document.readyState === 'complete' ? load() : addEventListener('load', load, { once: true }));
})();
