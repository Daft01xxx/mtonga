(() => {
  const { $, $$, en, on, emit, data, num, pick, isRu, loc, get, calm } = M; en({ deTx: 'Check it' });
  const box = $('#deals'), cv = $('.de-sea', box), g = cv.getContext('2d'), pop = $('.de-open', box), BLUE = '#0a5cff', INK = '#06122b', DAY = 864e5, TX = 'https://tonviewer.com/transaction/';
  if (calm) box.classList.add('calm');

  let list = null, cut = false, asked = 0, tried = false, seen = false, near = false, begun = false;
  const load = () => { asked = Date.now(); return M.pool('trades').then((j) => {
    const all = j.data.map((d) => { const a = d.attributes, buy = a.kind === 'buy', [i, o] = [Number(a.from_token_amount), Number(a.to_token_amount)]; return { id: d.id || a.tx_hash + i, buy, gram: buy ? i : o, mt: buy ? o : i, usd: Number(a.volume_in_usd), at: Date.parse(a.block_timestamp), tx: a.tx_hash }; }).filter((d) => d.gram > 0 && d.usd > 0 && d.at).sort((a, b) => a.at - b.at);
    list = all.filter((d) => Date.now() - d.at < DAY); cut = j.data.length >= 300 && list.length === all.length; data.deal = all[all.length - 1]; emit('deal'); fill();
  }).catch(() => {}).then(() => { tried = true; words(); }); };

  const many = (n, ru, eng) => { const f = new Intl.PluralRules(isRu() ? 'ru' : 'en').select(n), w = isRu() ? ru : eng; return `${num(n)}\u00a0${{ one: w[0], few: w[1] }[f] || w[w.length - 1]}`; };
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)), f = new Intl.RelativeTimeFormat(loc()); return m < 1 ? pick('только что', 'just now') : m < 60 ? f.format(-m, 'minute') : f.format(-Math.round(m / 60), 'hour'); };
  const sum = (v) => num(v, v < 10 ? 1 : 0), kind = (d) => (d.buy ? pick('Покупка', 'Buy') : pick('Продажа', 'Sell'));
  const tape = document.createElement('canvas').getContext('2d'), wide = (t) => { tape.font = '600 100px Onest,sans-serif'; return +(tape.measureText(t).width / 100 - t.length * .06 + .06).toFixed(3); };
  const words = () => { const b = $('.de-b', box), s = $('.de-s', box), note = $('.de-note', box), ok = list && list.length; box.classList.toggle('bad', tried && !ok); box.classList.toggle('on', !!ok);
    if (!ok) { b.textContent = pick('Сделки', 'Trades'); s.textContent = ''; note.textContent = list ? pick('За последние сутки сделок не было.', 'No trades in the last 24 hours.') : tried ? pick('Сейчас не загрузились. Проверим ещё раз через полминуты.', 'Not loading right now. Trying again in half a minute.') : ''; return; }
    const n = list.filter((d) => d.buy).length, m = list.length - n, paid = [0, 0]; for (const d of list) paid[d.buy ? 0 : 1] += d.gram; b.textContent = many(n, ['покупка', 'покупки', 'покупок'], ['buy', 'buys', 'buys']); s.textContent = many(m, ['продажа', 'продажи', 'продаж'], ['sell', 'sells', 'sells']);
    const [wb, ws] = [b, s].map((e) => wide(e.textContent)); box.style.setProperty('--n', Math.max(wb, ws)); box.style.setProperty('--m', wb + ws + .5);
    $$('.de-bar i', box).forEach((e, i) => { e.style.flexGrow = Math.max(paid[i], 1); e.hidden = !paid[i]; e.textContent = `${pick('на', 'for')} ${sum(paid[i])}\u00a0GRAM`; });
    note.textContent = `${cut ? pick(`Последние ${num(list.length)} сделок.`, `The last ${num(list.length)} trades.`) : pick('За последние сутки.', 'In the last 24 hours.')} ${calm ? '' : pick('Круги ниже и\u00a0есть эти сделки, размер по\u00a0сумме.', 'The circles below are those trades, sized by amount.')}`;
    const ol = $('.de-list', box); if (!ol.contains(document.activeElement)) ol.innerHTML = list.slice(-10).reverse().map((d) => `<li class="${d.buy ? 'buy' : 'sell'}"><a href="${TX}${encodeURIComponent(d.tx)}" target="_blank" rel="noopener" data-id="${encodeURIComponent(d.id)}">${kind(d)} ${sum(d.gram)} GRAM, ${ago(d.at)}</a></li>`).join('');
    label(); stale = true; if (!raf && W) paint(); };

  const B = new Map(); let L = [], W = 0, H = 0, top = 0, D = 2, R = 108, k = 1, raf = 0, last = 0, bank = 0, clock = 0, woke = 0, calmFor = 0, open = null, mine = false, hot = null, first = true, idle = true, ready = false;
  const rad = (d) => Math.min(W * .17, 170, Math.max(W < 500 ? 3.500 : 4.500, k * Math.sqrt(d.usd)));
  const scale = () => { const all = list.reduce((a, d) => a + d.usd, 0), pile = Math.min(400, Math.max(W < 360 ? 235 : 290, W * .24)); k = Math.sqrt(W * pile * .8 / Math.PI / all); };
  const goal = (b) => (b.gone ? 0 : b === open ? Math.max(R, b.base) : b.base * (b === hot ? 1.120 : 1));
  const fill = () => { if (calm || !W || !ready || !list.length) return; scale(); const now = new Set(list.map((d) => d.id)); let fresh = null, moved = false;
    for (const b of B.values()) { if (!now.has(b.id) && !b.gone) { b.gone = true; moved = true; } }
    const part = list.reduce((a, d) => a + (d.buy ? d.usd : 0), 0) / list.reduce((a, d) => a + d.usd, 0), n = list.length;
    list.forEach((d, i) => { let b = B.get(d.id); if (b) { b.base = rad(d); return; } const r = rad(d), a = d.buy ? 0 : Math.max(0, part - .1), z = d.buy ? Math.min(1, part + .1) : 1, x = Math.min(W - r, Math.max(r, W * (a + (z - a) * Math.random())));
      b = { ...d, base: r, r, vr: 0, w: 0, x, y: -r - 4, px: x + (Math.random() - .5), py: -r - 4 - 2.500, a: (Math.random() - .5) * .5, go: clock + (first ? i / n * 1.5 : .1), on: false }; B.set(d.id, b); fresh = b; moved = true; });
    L = [...B.values()]; stale = true; if (fresh) { if (first) fresh.show = clock + 2.300; else if (!mine) fresh.show = clock + .75; first = false; } if (moved) wake(); };
  const roll = () => { if (!raf && seen && !idle) { last = 0; raf = requestAnimationFrame(tick); } }, wake = (age = 0) => { woke = clock - age; calmFor = 0; idle = false; roll(); };
  const pickBall = (b, my) => { if (open === b) return; open = b; mine = !!my; label(); wake(1.2); };
  const label = () => { if (!open) return; $('span', pop).textContent = open.id !== list[list.length - 1].id ? kind(open) : open.buy ? pick('Последняя\nпокупка', 'Latest buy') : pick('Последняя\nпродажа', 'Latest sell'); pop.classList.toggle('sell', !open.buy); const t = `${sum(open.gram)} GRAM`; $('b', pop).textContent = t; pop.style.setProperty('--f', Math.min(.182, 1.240 / t.length)); $('em', pop).textContent = ago(open.at); $('a', pop).href = TX + encodeURIComponent(open.tx); };

  const pairs = [];
  const step = (h) => { clock += h; const age = clock - woke, keep = age < 2.200 ? .998 : age < 3 ? .98 : age < 4 ? .93 : .7, G = (age < 4 ? 3000 : 900) * h * h;
    for (const b of L) { if (!b.on) { if (clock < b.go) continue; b.on = true; }
      const to = goal(b); b.vr += ((to - b.r) * 210 - b.vr * 20) * h; b.r = Math.max(.1, b.r + b.vr * h); const dx = (b.x - b.px) * keep, dy = Math.min(12, (b.y - b.py) * keep); b.px = b.x; b.py = b.y; b.x += dx; b.y += dy + G; b.w += ((b === open ? 1 : 0) - b.w) * h * 12; b.a = Math.max(-.45, Math.min(.45, b.a + dx / b.r * .5)); }
    for (let i = 1; i < L.length; i++) { const b = L[i], e = b.x - b.r; let j = i - 1; while (j >= 0 && L[j].x - L[j].r > e) { L[j + 1] = L[j]; j--; } L[j + 1] = b; }
    let m = 0; for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.on) continue; const end = a.x + a.r + 3; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.x - b.r > end) break; if (!b.on) continue; const X = b.x - a.x, Y = b.y - a.y, s = a.r + b.r + 3; if (X * X + Y * Y < s * s) { pairs[m++] = a; pairs[m++] = b; } } }
    for (let q = 0; q < 4; q++) { for (let i = 0; i < m; i += 2) { const a = pairs[i], b = pairs[i + 1], X = b.x - a.x, Y = b.y - a.y, s = a.r + b.r, dd = X * X + Y * Y; if (dd >= s * s) continue; const d = Math.sqrt(dd) || .01, nx = X / d, ny = Y / d, o = Math.min(6, s - d), wa = b.r * b.r, wb = a.r * a.r, w = wa + wb, ka = wa / w, kb = wb / w;
        a.x -= nx * o * ka; a.y -= ny * o * ka; b.x += nx * o * kb; b.y += ny * o * kb;
        const vx = (b.x - b.px) - (a.x - a.px), vy = (b.y - b.py) - (a.y - a.py), vt = (vy * nx - vx * ny) * .12, vn = (vx * nx + vy * ny) * .3, fx = -ny * vt + nx * vn, fy = nx * vt + ny * vn; a.px -= fx * ka; a.py -= fy * ka; b.px += fx * kb; b.py += fy * kb; }
      for (const b of L) { if (!b.on) continue; if (b.x < b.r) b.x = b.r; else if (b.x > W - b.r) b.x = W - b.r; if (b.y > H - b.r) { const v = b.y - b.py; b.y = H - b.r; if (v > .8) b.py = b.y + v * .28; b.px += (b.x - b.px) * .08; } }
      for (const b of L) if (b.on && (b === open || age > 2.600) && b.y - b.r < top) b.y += Math.min(b === open ? 3 : .5, top + b.r - b.y); }
  };
  const tick = (t) => { raf = 0; if (!seen) return; begun = true; const dt = Math.min(.034, last ? (t - last) / 1000 : .0167); last = t; bank += dt; for (const b of L) { b.ox = b.x; b.oy = b.y; b.or = b.r; } while (bank > 0) { step(1 / 240); bank -= 1 / 240; }
    let far = 0, wait = false; for (const b of L) { if (!b.on) { wait = true; continue; } far = Math.max(far, Math.abs(b.x - b.ox), Math.abs(b.y - b.oy), Math.abs(b.r - b.or)); if (b.show) { wait = true; if (clock > b.show) { b.show = 0; if (!mine) pickBall(b); } } if (b.gone && b.r < .6) { B.delete(b.id); if (open === b) open = null; } }
    if (B.size !== L.length) L = [...B.values()]; paint(); calmFor = far < .07 && !wait ? calmFor + 1 : 0; if (calmFor < 24 && (wait || clock - woke < 7)) raf = requestAnimationFrame(tick); else idle = true; };
  const ink = document.createElement('canvas'), pen = ink.getContext('2d'); let stale = true, inkS = 2;
  const print = () => { stale = false; const S = Math.max(2, D), EDGE = 1024; let x = 0, y = 0, row = 0; const put = [];
    for (const b of L) { b.tag = null; const r = b.base, t = sum(b.gram), f = Math.min(r * .92, r * 1.620 / (t.length * .58)); if (f < 10.500) continue; const two = r > 44, w = Math.ceil((Math.max(wide(t) * f * 1.12, two ? r * .8 : 0) + 6) * S), h = Math.ceil((two ? r * 1.300 : f * 1.200) * S); if (x + w > EDGE) { x = 0; y += row + 2; row = 0; } b.tag = { x, y, w, h }; put.push([b, t, f, two]); x += w + 2; row = Math.max(row, h); }
    ink.width = EDGE; ink.height = Math.max(1, y + row); pen.fillStyle = '#fff'; pen.textAlign = 'center';
    for (const [b, t, f, two] of put) { const { x: X, y: Y, w, h } = b.tag; pen.setTransform(S, 0, 0, S, X + w / 2, Y + h / 2); pen.font = `600 ${f.toFixed(1)}px Onest,sans-serif`; pen.fillText(t, 0, two ? f * .2 : f * .355); if (two) { pen.font = `600 ${(b.base * .25).toFixed(1)}px Onest,sans-serif`; pen.fillText('GRAM', 0, f * .2 + b.base * .34); } } inkS = S; };
  const paint = () => { if (stale) print(); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); const dot = (b, r) => { g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill(); };
    for (const buy of [true, false]) { g.fillStyle = buy ? BLUE : INK; for (const b of L) if (b.on && b.buy === buy && b.y > -b.r) dot(b, Math.max(.1, b.r - .6)); }
    for (const b of L) { const q = b.tag; if (!q || !b.on || b === open || b.y < -b.r) continue; const v = Math.min(1, 1.500 - Math.abs(b.r - b.base) / b.base * 2) * (1 - b.w); if (v <= .02) continue; const c = Math.cos(b.a) * b.r / b.base * D, n = Math.sin(b.a) * b.r / b.base * D, w = q.w / inkS, h = q.h / inkS; g.globalAlpha = v; g.setTransform(c, n, -n, c, b.x * D, b.y * D); g.drawImage(ink, q.x, q.y, q.w, q.h, -w / 2, -h / 2, w, h); }
    g.globalAlpha = 1; g.setTransform(D, 0, 0, D, 0, 0);
    g.fillStyle = '#fff'; for (const b of L) if (b.on && b.w > .02) dot(b, Math.max(0, b.r - Math.max(5, b.r * .09)) * Math.min(1, b.w));
    if (open && open.on) { const q = open.r / R; pop.style.visibility = q > .7 ? 'visible' : 'hidden'; pop.style.opacity = Math.min(1, Math.max(0, (q - .7) * 5)); pop.style.transform = `translate(${(open.x - R).toFixed(1)}px,${(open.y - R).toFixed(1)}px) scale(${q.toFixed(3)})`; } else pop.style.visibility = 'hidden'; };

  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || (w === W && h === H)) return; const kx = W ? w / W : 1, dy = h - H, t = $('.de-top', box); W = w; H = h; top = t.offsetTop + t.offsetHeight + 12; cv.style.setProperty('--t', `${top}px`); R = w < 360 ? 88 : w < 500 ? 96 : w < 1700 ? 108 : 124; D = Math.min(w < 500 ? 3 : 2, devicePixelRatio || 1); cv.width = Math.round(w * D); cv.height = Math.round(h * D); pop.style.setProperty('--d', `${R * 2}px`); if (first) { if (list) fill(); return; } scale(); for (const b of L) { b.x *= kx; b.px = b.x; b.y += dy; b.py = b.y; b.base = rad(b); } stale = true; paint(); wake(); };
  const at = (e, d) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null; for (const b of L) { if (!b.on) continue; const q = Math.hypot(b.x - x, b.y - y) - b.r; if (q < d) { d = q; best = b; } } return best; };

  on('lang', words); if (calm) W = 0; else {
    new ResizeObserver(size).observe(box); document.fonts.load('600 20px Onest', '0 GRAM').catch(() => {}).then(() => { ready = true; if (list) { words(); fill(); } });
    box.addEventListener('click', (e) => { if (e.target.closest('a')) return; const b = at(e, 14); if (b === open && b) return; if (b) return pickBall(b, true); if (open) { open = null; mine = true; wake(1.2); } });
    box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = at(e, 3); box.style.cursor = b && b !== open ? 'pointer' : ''; if (b !== hot) { hot = b; wake(2.6); } }); box.addEventListener('pointerleave', () => { if (hot) { hot = null; wake(2.6); } });
    $('.de-list', box).addEventListener('focusin', (e) => { const b = e.target.dataset.id && B.get(decodeURIComponent(e.target.dataset.id)); if (b) pickBall(b, true); });
  }
  const ask = () => { if (near && !document.hidden && Date.now() - asked > 29e3) load(); };
  new IntersectionObserver((l) => { near = l[l.length - 1].isIntersecting; ask(); }, { rootMargin: '700px 0px' }).observe(box);
  new IntersectionObserver((l) => { const e = l[l.length - 1]; seen = e.isIntersecting && (begun || e.intersectionRatio > .3); if (seen) roll(); }, { threshold: [0, .3, .35] }).observe(box);
  setInterval(ask, 5000);
})();
