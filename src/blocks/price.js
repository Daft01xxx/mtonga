(() => {
  const { $, $$, en, on, data, num, usd, tiny, loc, pick, get, calm } = M;
  en({ priceH: 'MTONGA price', mc: 'Market cap', liq: 'In the pool', hold: 'Holders' });
  const card = $('.pr-now'), fig = $('#chart'), svg = $('#c-svg'), dot = $('#c-dot'), say = $('#c-say'), line = $('.pr-line', svg), fill = $('.pr-fill', svg), hair = $('.pr-hair', svg), level = $('.pr-now-line', svg), days = $$('.pr-days span', fig), HOUR = 3600, DAY = 86400, BORN = Date.UTC(2026, 11, 21, 8) / 1000;
  const sign = (c, d) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${num(Math.abs(c), d)}%`, tone = (e, c, d, t) => { e.textContent = `${sign(c, d)} ${t}`; e.className = c > 0 ? 'up' : c < 0 ? 'down' : ''; };
  const date = (t, o) => new Date(t * 1000).toLocaleString(loc(), o), clock = { hour: '2-digit', minute: '2-digit' };

  const price = (v) => { const t = tiny(v), m = /^(\$?)(0[.,]0*)(.*)$/.exec(t), e = $('#p-usd'), z = document.createElement('i'); e.textContent = ''; if (m) { z.textContent = m[2]; e.append(m[1], z, m[3]); } else e.textContent = t; };

  let raw = [], pts = [], win = null, goal = null, range = 0, W = 0, H = 0, pad = 0, raf = 0, held = -1;
  const X = (t) => pad + (t - win.t0) / (win.t1 - win.t0) * (W - pad * 2), Y = (p) => H - 1 - (p - win.lo) / (win.hi - win.lo) * (H - 26);
  const view = () => { const t1 = raw[raw.length - 1][0], t0 = range ? t1 - range : raw[0][0], v = raw.filter((p) => p[0] >= t0).map((p) => p[1]), a = Math.min(...v), b = Math.max(...v); return { t0, t1, hi: b, lo: Math.max(0, a - (b - a || b * .1) * .42) }; };
  function paint() {
    pts = raw.map(([t, p]) => [X(t), Y(p), t, p]); const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''), z = pts[pts.length - 1];
    line.setAttribute('d', d); fill.setAttribute('d', `${d}V${H}H${pts[0][0].toFixed(1)}Z`); level.setAttribute('d', `M${pad} ${Math.round(z[1]) + .5}H${z[0].toFixed(1)}`); if (held < 0) dot.style.transform = `translate(${z[0]}px,${z[1]}px)`;
  }
  function tags() {
    const v = pts.filter((p) => p[2] >= win.t0 - 1), put = (e, p, up) => { e.textContent = tiny(p[3]); const w = e.offsetWidth, side = p[0] < pad + 40; e.style.transform = `translate(${Math.max(pad, Math.min(W - pad - w, side ? p[0] + 12 : p[0] - w / 2))}px,${side && up ? p[1] - 6 : up ? p[1] - 26 : p[1] + 10}px)`; };
    let a = v[0], b = v[0]; for (const p of v) { if (p[3] > a[3]) a = p; if (p[3] < b[3]) b = p; } put($('#c-hi'), a, true); put($('#c-lo'), b, false); if (b === v[v.length - 1] || b[0] > W - pad - 60) $('#c-lo').textContent = '';
    const span = win.t1 - win.t0, full = win.t0 <= BORN + HOUR && !range, list = [], n0 = new Date(win.t0 * 1000); n0.setHours(0, 0, 0, 0);
    if (range === DAY) { for (let t = n0 / 1000; t <= win.t1; t += HOUR * 6) if (t >= win.t0) list.push([t, date(t, clock)]); }
    else { list.push([win.t0, full ? pick(`Запуск ${date(win.t0, { day: 'numeric', month: 'long' })}`, `Launch, ${date(win.t0, { day: 'numeric', month: 'short' })}`) : date(win.t0, { day: 'numeric', month: 'long' })]); const k = Math.max(1, Math.ceil(span / DAY / 5)); for (let i = 1; i < 60; i++) { const q = new Date(n0); q.setDate(q.getDate() + i * k); if (q / 1000 > win.t1) break; list.push([q / 1000, date(q / 1000, { day: 'numeric', month: 'long' })]); } }
    let end = -99, i = 0; for (const [t, s] of list) { const e = days[i]; if (!e) break; e.textContent = s; const w = e.offsetWidth, x = Math.max(pad, i || range ? X(t) - w / 2 : X(t)); if (x < end + 24 || x + w > W - pad + 4) { e.textContent = ''; continue; } e.style.transform = `translateX(${x}px)`; end = x + w; i++; } for (; i < days.length; i++) days[i].textContent = '';
  }
  function chart(slow) {
    const c = data.chart; if (!c || c.length < 2) return; raw = c.map((x) => [x[0], x[1]]); const m = data.market, now = Date.now() / 1000; if (m && now > raw[raw.length - 1][0]) raw.push([Math.max(now, raw[raw.length - 1][0] + 60), m.price_usd]);
    W = svg.clientWidth; H = svg.clientHeight; pad = parseFloat(getComputedStyle(card).paddingLeft); if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); $('#cg').setAttribute('y2', H); dot.hidden = false;
    card.style.setProperty('--n', Math.max(...raw.map((p) => tiny(p[1]).length))); goal = view(); cancelAnimationFrame(raf);
    if (!win || !slow || calm) { win = goal; paint(); tags(); return; }
    const from = { ...win }, t0 = performance.now(); for (const e of ['#c-hi', '#c-lo']) $(e).textContent = ''; const step = (n) => { const q = Math.min(1, (n - t0) / 620), k = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2; win = {}; for (const a in goal) win[a] = from[a] + (goal[a] - from[a]) * k; paint(); if (q < 1) raf = requestAnimationFrame(step); else tags(); }; raf = requestAnimationFrame(step);
  }

  const hold = (i) => { held = i; const p = pts[i]; card.classList.add('pr-scrub'); hair.setAttribute('d', `M${Math.round(p[0]) + .5} 0V${H}`); dot.style.transform = `translate(${p[0]}px,${p[1]}px)`; price(p[3]); say.textContent = i === pts.length - 1 ? pick('Сейчас', 'Now') : date(p[2], { day: 'numeric', month: 'long', ...clock }); const w = say.offsetWidth; say.style.transform = `translateX(${Math.max(pad, Math.min(W - pad - w, p[0] - w / 2))}px)`; };
  const free = () => { if (held < 0) return; held = -1; card.classList.remove('pr-scrub'); if (data.market) price(data.market.price_usd); paint(); };
  const over = (e) => { if (!pts.length || pts.length < 2) return; const x = e.clientX - svg.getBoundingClientRect().left; let b = -1; pts.forEach((p, i) => { if (p[0] >= pad - 1 && (b < 0 || Math.abs(p[0] - x) < Math.abs(pts[b][0] - x))) b = i; }); if (b >= 0 && b !== held) hold(b); };
  let wait = 0; const drop = () => { clearTimeout(wait); wait = 0; free(); };
  svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || held >= 0) over(e); }); svg.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; clearTimeout(wait); wait = setTimeout(() => over(e), 90); });
  for (const e of ['pointerleave', 'pointercancel', 'blur']) svg.addEventListener(e, drop); svg.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') drop(); });
  svg.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || !pts.length) return; e.preventDefault(); hold(Math.max(0, Math.min(pts.length - 1, (held < 0 ? pts.length - 1 : held) + d))); });

  const seg = $('#c-seg');
  function segs() {
    const c = data.chart; if (!c || c.length < 2) return; const span = c[c.length - 1][0] - c[0][0], list = [[DAY, pick('Сутки', 'Day')], [DAY * 7, pick('Неделя', 'Week')]].filter((r) => span > r[0] * 1.5).concat([[0, pick('Всё время', 'All time')]]); seg.hidden = list.length < 2; if (seg.hidden) return; seg.classList.remove('soon');
    seg.style.setProperty('--k', list.length); seg.style.setProperty('--at', list.findIndex((r) => r[0] === range)); const box = document.createDocumentFragment(); for (const [r, t] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.r = r; b.setAttribute('aria-pressed', r === range); box.append(b); } $$('button', seg).forEach((b) => b.remove()); seg.append(box);
  }
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || Number(b.dataset.r) === range) return; range = Number(b.dataset.r); const l = $$('button', seg); l.forEach((x) => x.setAttribute('aria-pressed', x === b)); seg.style.setProperty('--at', l.indexOf(b)); chart(true); });

  const holders = () => { const t = data.token && data.token.holders; try { if (t) localStorage.setItem('mt-hold', JSON.stringify([t, Date.now()])); else { const [n, at] = JSON.parse(localStorage.getItem('mt-hold')) || []; if (Date.now() - at < DAY * 1000) return n; } } catch (_) { } return t; };
  const dots = () => { const n = holders(), s = $('#p-dots'), w = s.clientWidth, h = s.clientHeight; if (!n || !w || !h) return; let c = Math.sqrt(w * h / n); while (Math.floor(w / c) * Math.floor(h / c) < n) c *= .99; const k = Math.floor(w / c), g = w / k; let d = ''; for (let i = 0; i < n && c > 3; i++) d += `M${(((i % k) + .5) * g).toFixed(1)} ${(h - (Math.floor(i / k) + .5) * c).toFixed(1)}h.01`; const p = $('path', s); p.setAttribute('d', d); p.setAttribute('stroke-width', (c * .62).toFixed(1)); };

  const bars = $('#p-bars'); let hours = null, asked = false;
  const volume = () => { const m = data.market; $('#p-vol-h').textContent = pick('Объём за сутки', '24h volume'); $('#p-vol').textContent = m ? usd(m.volume_24h_usd) : data.marketBad ? '—' : '…'; };
  function stack() {
    const c = data.chart; if (!c || c.length < 2) return; if (!hours && c[0].length < 3) { if (!asked) { asked = true; M.pool('chart').then((j) => { hours = j.data.attributes.ohlcv_list.map((x) => [x[0], x[5]]); stack(); }).catch(() => {}); } return; }
    const v = new Map(hours || c.map((x) => [x[0], x[2]])), z = Math.floor(Date.now() / 1000 / HOUR) * HOUR, l = Array.from({ length: 24 }, (_, i) => [z - (23 - i) * HOUR, v.get(z - (23 - i) * HOUR) || 0]), top = Math.max(...l.map((x) => x[1])); if (!top) return;
    bars.replaceChildren(...l.map(([t, x]) => { const b = document.createElement('b'); b.style.setProperty('--h', `${(x / top * 100).toFixed(1)}%`); b.dataset.t = t; b.dataset.v = x; if (x === top) b.className = 'top'; return b; }));
  }
  bars.addEventListener('pointermove', (e) => { const l = bars.children, r = bars.getBoundingClientRect(), b = l[Math.max(0, Math.min(l.length - 1, Math.floor((e.clientX - r.left) / r.width * l.length)))]; if (!b || b.classList.contains('at')) return; $$('.at', bars).forEach((x) => x.classList.remove('at')); b.classList.add('at'); bars.classList.add('at'); const t = Number(b.dataset.t); $('#p-vol').textContent = usd(b.dataset.v); $('#p-vol-h').textContent = `${date(t, clock)} – ${date(t + HOUR, clock)}`; });
  for (const e of ['pointerleave', 'pointercancel']) bars.addEventListener(e, () => { $$('.at', bars).forEach((x) => x.classList.remove('at')); bars.classList.remove('at'); volume(); });

  on('data', () => {
    const m = data.market, set = (s, v) => { $(s).textContent = v; };
    if (m) {
      if (held < 0) price(m.price_usd); set('#p-mc', usd(m.market_cap_usd)); set('#p-liq', usd(m.liquidity_usd)); tone($('#p-ch'), Number(m.change_24h), 2, pick('за сутки', 'in 24 hours'));
      const c = data.chart; if (c && c.length > 1 && c[0][0] <= BORN + HOUR) tone($('#p-all'), (m.price_usd / c[0][1] - 1) * 100, 0, pick('с запуска', 'since launch'));
      const k = Math.min(1, m.liquidity_usd / m.market_cap_usd), p = $('#p-pool'); if (Number.isFinite(k)) { p.style.setProperty('--w', k); p.title = pick(`${num(k * 100)}% от капитализации`, `${num(k * 100)}% of market cap`); }
    } else if (data.marketBad) for (const s of ['#p-usd', '#p-mc', '#p-liq']) set(s, '—');
    volume(); set('#p-hold', holders() ? num(holders()) : data.tokenBad ? '—' : '…'); segs(); if (held < 0) chart(); dots(); stack();
  });
  on('lang', () => svg.setAttribute('aria-label', pick('График цены MTONGA с запуска', 'MTONGA price since launch')));
  let w0 = 0; new ResizeObserver(() => { if (card.offsetWidth !== w0) { w0 = card.offsetWidth; chart(); dots(); } }).observe(card);
  let first = true; new IntersectionObserver(([e]) => { if (e.isIntersecting && first) { first = false; fig.classList.add('on'); setTimeout(() => fig.classList.add('lit'), calm ? 0 : 1700); } else if (!first) fig.classList.toggle('lit', e.isIntersecting); }, { threshold: .25 }).observe(fig);
})();
