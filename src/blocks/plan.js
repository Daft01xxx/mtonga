(() => {
  const { $, $$, en, on, pick, calm } = M;
  en({ planA: 'Durov’s', planB: 'plan' });
  const STEPS = [
    ['bolt', 'Быстрее блоки', 'Перевод подтверждается за доли секунды.', 'Faster blocks', 'Transfers confirm in a fraction of a second.', 'https://t.me/durov/482'],
    ['fee', 'Ниже комиссии', 'Комиссия сети стала меньше в шесть раз.', 'Lower fees', 'The network fee dropped six times.', 'https://t.me/durov/501'],
    ['plane', 'Telegram во\u00a0главе\u00a0TON', 'Telegram стал крупнейшим валидатором сети.', 'Telegram leads\u00a0TON', 'Telegram became the largest validator.', 'https://t.me/durov/510'],
    ['gram', 'Toncoin стал\u00a0Gram', 'Монета вернула имя из первого документа проекта.', 'Toncoin became Gram', 'The coin got back the name from the first white paper.', 'https://t.me/durov/521'],
    ['usd', 'Кошелёк в\u00a0Telegram', 'Встроенный кошелёк Gram, ключи у владельца.', 'A wallet in\u00a0Telegram', 'A built-in Gram wallet, keys stay with the owner.', 'https://youtu.be/vNveGi83-kA?t=2016'],
    ['gift', 'Больше применений Gram', 'Подарки Telegram в сети, стейкинг в кошельке.', 'More uses for\u00a0Gram', 'Telegram gifts on-chain, staking in the wallet.', 'https://youtu.be/vNveGi83-kA?t=2035'],
    ['lock', 'Ещё не объявлен', 'Последний шаг Дуров пока не назвал.', 'Not yet announced', 'Durov has not named the last step.', '']
  ], N = STEPS.length, LAST = N - 1;
  const box = $('#steps'), flat = matchMedia('(max-width:999px)');
  box.innerHTML = STEPS.map((s, i) => `<article class="st st${i + 1}"><h3><button type="button" aria-expanded="false" aria-controls="st-${i + 1}"><span class="st-name"></span></button></h3><span class="st-no" aria-hidden="true">${i + 1}</span><img src="img/i-${s[0]}.webp" width="900" height="900" alt="" fetchpriority="low" decoding="async"><div class="st-say" id="st-${i + 1}"><b aria-hidden="true"></b><div><p></p>${s[5] ? `<a class="btn" href="${s[5]}" target="_blank" rel="noopener"><span></span><svg class="i"><use href="#i-out"/></svg></a>` : ''}</div></div></article>`).join('');
  const st = $$('.st', box).map((e) => ({ e, no: $('.st-no', e), img: $('img', e), btn: $('button', e), name: $('.st-name', e), b: $('b', e), say: $('.st-say', e) }));
  on('lang', () => { const k = pick(0, 2); st.forEach(({ e, btn }, i) => { const s = STEPS[i]; $('.st-name', e).textContent = s[1 + k]; btn.setAttribute('aria-label', `${pick('Шаг', 'Step')} ${i + 1}. ${s[1 + k]}`); $('b', e).textContent = s[1 + k]; $('p', e).textContent = s[2 + k]; if (s[5]) $('.btn span', e).textContent = /t\.me/.test(s[5]) ? pick('Пост Дурова', 'Durov’s post') : pick('Смотреть доклад', 'Watch the talk'); }); });

  const BODY = [[.92, .90], [.91, .92], [.90, .92], [.87, .92], [.87, .92], [.88, .92], [.75, .92]];
  let tall, c, o, W, H, F, B, left;
  const pose = (i) => {
    const w = tall ? W : o, h = tall ? o : H, [iw, ih] = BODY[i], a = st[i].b, d = a.nextElementSibling, p = a.offsetTop, fs = parseFloat(getComputedStyle(a).fontSize);
    const n = fs * (tall ? W < 340 ? 1.2 : 1.42 : 2.1), no = [w - a.offsetLeft - n * .31, p + n * .37, n / F, 0];
    const y0 = tall && w < 600 ? a.offsetTop + a.offsetHeight + 12 : p + n * .74 + 26, y1 = tall && w < 600 ? d.offsetTop - 18 : h - p * .7, z = y1 - y0, g = Math.min(z / (B * ih), w * (tall && w < 600 ? .72 : .54) / (B * iw)), bw = B * iw * g;
    const img = [tall && w < 600 ? w / 2 : w - p * .8 - bw / 2, y1 - B * ih * g / 2 - (tall && w < 600 ? (z - B * ih * g) / 2 : 0), g, 0];
    const shut = tall ? W < 340 ? [w - 44, c / 2, c * .80 / B, 0] : [w - 50, c / 2, c * .86 / B, 0] : [c / 2, h - c * .62, c * .88 / B, 0];
    return { no: [tall ? [left, c / 2, 68 / F, 0] : [c / 2, c * .8, c * 1.300 / F, 0], no], name: [[c / 2, c * 1.480, 1, 0], [w * .72, h * .7, 1, 0]], img: [shut, img] };
  };
  const put = (e, [a, b], t, hot, dx = 0, dy = 0) => { const v = a.map((x, k) => x + (b[k] - x) * t), x = (v[0] + dx).toFixed(2), y = (v[1] + dy).toFixed(2); e.style.transform = `${hot ? `translate3d(${x}px,${y}px,0)` : `translate(${x}px,${y}px)`} rotate(${v[3].toFixed(2)}deg) scale(${v[2].toFixed(4)})`; };
  const val = Array(N).fill(0), vel = Array(N).fill(0);
  const asked = () => { const n = Math.trunc(+new URLSearchParams(location.search).get('step')); return n >= 1 && n <= N ? n - 1 : -1; }; let cur = asked() >= 0 ? asked() : N - 2, poses, run = 0, last = 0, even = false;
  let mx = 0, my = 0, sx = 0, sy = 0;
  val[cur] = 1;
  const hot = Array(N).fill(false), part = (v, a, b) => +Math.min(1, Math.max(0, (v - a) / (b - a))).toFixed(3);
  const draw = () => {
    let x = 0;
    st.forEach((s, i) => {
      const v = val[i], n = v > 0 ? v ** 1.300 : v, q = poses[i], h = hot[i];
      if (s.hot !== h) { s.hot = h; s.e.classList.toggle('hot', h); }
      s.e.style.transform = tall ? `translate3d(0,${x.toFixed(2)}px,0)` : `translate3d(${x.toFixed(2)}px,0,0)`;
      put(s.no, q.no, n, h, sx * -16 * v, sy * -8 * v);
      if (!tall) put(s.name, q.name, n, h);
      s.say.style.opacity = part(v, .800, .990); s.name.style.opacity = 1 - part(v, .170, .360);
      put(s.img, q.img, n, h, sx * 30 * v, sy * 18 * v); x += c + (o - c) * v;
    });
  };
  const size = () => {
    tall = flat.matches; W = box.clientWidth; H = box.clientHeight; c = parseFloat(getComputedStyle(st[(cur + 1) % N].btn)[tall ? 'height' : 'width']);
    o = (tall ? H : W) - c * LAST; if (tall) { box.style.removeProperty('--o'); st.forEach((s) => s.name.style.removeProperty('transform')); } else box.style.setProperty('--o', `${o}px`);
    left = W < 340 ? 36 : 42; B = st[0].img.offsetWidth; F = st[0].no.offsetWidth; poses = st.map((_, i) => pose(i)); draw();
  };
  const K = 122, D = 16.500, tick = (now) => {
    let dt = Math.min(.05, (now - last) / 1000), live = false; last = now;
    const k = 1 - Math.exp(-dt * 7); sx += (mx - sx) * k; sy += (my - sy) * k; if (Math.abs(mx - sx) + Math.abs(my - sy) > .002) live = true; else { sx = mx; sy = my; }
    for (; dt > 0; dt -= .004) { const q = Math.min(dt, .004); for (let i = 0; i < N; i++) { vel[i] += (K * ((i === cur) - val[i]) - D * vel[i]) * q; val[i] += vel[i] * q; } }
    let move = false; for (let i = 0; i < N; i++) { hot[i] = Math.abs((i === cur) - val[i]) > .0004 || Math.abs(vel[i]) > .004; if (hot[i]) move = true; }
    if (!move) for (let i = 0; i < N; i++) { val[i] = +(i === cur); vel[i] = 0; }
    if (live) hot[cur] = true;
    draw(); run = live || move ? requestAnimationFrame(tick) : 0;
  };
  const go = () => { if (calm) { for (let i = 0; i < N; i++) val[i] = +(i === cur); draw(); } else if (!run) { last = performance.now(); run = requestAnimationFrame(tick); } };
  const mark = () => st.forEach(({ e, btn }, i) => { e.classList.toggle('on', i === cur); btn.setAttribute('aria-expanded', String(i === cur)); });
  const open = (i) => { if (i === cur && !even) return; cur = i; even = false; mark(); go(); };
  mark(); size(); new ResizeObserver(size).observe(box); document.fonts.ready.then(size); on('lang', size);
  new IntersectionObserver(([e]) => box.classList.toggle('near', e.isIntersecting), { rootMargin: '300px 0px' }).observe(box);
  if (!calm && !tall && box.getBoundingClientRect().top > innerHeight * .6) {
    even = true; val.fill(1 / N); st[cur].e.classList.remove('on'); st[cur].btn.setAttribute('aria-expanded', 'false'); size();
    let t = 0; const io = new IntersectionObserver(([e]) => { clearTimeout(t); if (!even) io.disconnect(); else if (e.isIntersecting) t = setTimeout(() => { io.disconnect(); if (even) open(cur); }, 420); }, { threshold: .55 }); io.observe(box);
  }

  on('show', () => { if (asked() >= 0) open(asked()); });
  const at = (e) => { const a = e.target.closest && e.target.closest('.st'); return a ? st.findIndex((s) => s.e === a) : -1; };
  box.addEventListener('click', (e) => {
    const i = at(e); if (i >= 0) open(i);
  });
  let px = 0, py = 0, wait = 0;
  box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || (e.screenX === px && e.screenY === py)) return; px = e.screenX; py = e.screenY; const i = at(e), r = box.getBoundingClientRect(); if (!tall && !calm) { mx = (e.clientX - r.left) / W - .5; my = (e.clientY - r.top) / H - .5; go(); } clearTimeout(wait); if (i >= 0 && (i !== cur || even)) wait = setTimeout(() => open(i), 45); });
  box.addEventListener('pointerleave', () => { clearTimeout(wait); if (mx || my) { mx = my = 0; go(); } });
  box.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) open(at(e)); });
  box.addEventListener('keydown', (e) => { const i = at(e), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: LAST }[e.key]; if (to === undefined || e.target !== st[i].btn) return; e.preventDefault(); st[(to + N) % N].btn.focus(); open((to + N) % N); });
})();
