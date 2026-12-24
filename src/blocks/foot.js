(() => {
  const { $, $$, en, on, pick, calm } = M, foot = $('#foot'); if (!foot) return;
  en({ footBot: 'Bot', footMe: 'My MTONGA', footBuy: 'Buy' });
  $('main').append(foot);
  on('lang', () => { $('#foot-ca').setAttribute('aria-label', pick('Скопировать контракт', 'Copy contract')); $('.foot-nav', foot).setAttribute('aria-label', pick('Разделы и ссылки', 'Sections and links')); });
  const word = $('.foot-word', foot), floor = $('.foot-floor', foot), SET = [['m', 445, 405, 0, .969, 17.575], ['t', 333, 405, 19.234, .969, 13.152], ['o', 403, 413, 33.175, 0, 15.916], ['n', 357, 405, 51.501, .969, 14.1], ['g', 382, 413, 67.891, 0, 15.087], ['a', 408, 405, 83.886, .969, 16.114]];
  word.innerHTML = SET.map(([n, w, h, x, y, q], i) => `<span style="--i:${i};--x:${x}%;--y:${y}%;--w:${q}%"><img src="img/foot-${n}.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async" draggable="false"></span>`).join('');
  const twin = word.cloneNode(true); twin.removeAttribute('role'); twin.removeAttribute('aria-label'); floor.append(twin);
  if (calm || !matchMedia('(hover:hover)').matches) return;
  const A = $$('span', word), B = $$('span', twin);
  let at = -1, back = 0; const lift = (i) => { if (i === at) return; at = i; [A, B].forEach((s) => s.forEach((e, n) => e.classList.toggle('up', n === i))); };
  const hand = (e) => { const r = word.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100; lift(SET.findIndex((s) => x >= s[3] && x < s[3] + s[5])); clearTimeout(back); if (e.pointerType !== 'mouse') back = setTimeout(() => lift(-1), 500); };
  word.addEventListener('pointermove', hand, { passive: true }); word.addEventListener('pointerdown', hand, { passive: true }); word.addEventListener('pointerleave', () => lift(-1));
})();
