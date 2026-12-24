(() => {
  const { $, on, pick, calm, copy } = M, d = $('#qr'), sq = $('#qr-sq'), icon = $('#qr-i'), code = $('#qr-m'), note = $('#qr-n'), btn = $('#qr-c'); let from = null, what = '', own = false, timer = 0;

  M.qrRows = (() => {
    const V = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]], EXP = [], LOG = [];
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
    const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
    const tail = (data, n) => { let g = [1]; for (let i = 0; i < n; i++) { const r = [...g, 0]; g.forEach((c, j) => { r[j + 1] ^= mul(c, EXP[i]); }); g = r; } const m = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = m[i]; if (f) g.forEach((c, j) => { m[i + j] ^= mul(c, f); }); } return m.slice(data.length); };
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y >> 1)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

    return function rows(text) {
      const bytes = [...new TextEncoder().encode(text)], v = V.findIndex(([d, , b]) => d * b - 2 >= bytes.length) + 1; if (!v) return null;
      const [len, ec, blocks] = V[v - 1], all = len * blocks, bits = [0, 1, 0, 0]; const add = (n) => { for (let i = 7; i >= 0; i--) bits.push(n >> i & 1); };
      add(bytes.length); bytes.forEach(add); while (bits.length % 8 || bits.length < all * 8 && bits.length < bytes.length * 8 + 16) bits.push(0);
      const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; data.length < all; i++) data.push(i % 2 ? 17 : 236);
      const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * len, i * len + len)), ends = parts.map((p) => tail(p, ec)), out = [];
      for (let i = 0; i < len; i++) for (const p of parts) out.push(p[i]); for (let i = 0; i < ec; i++) for (const p of ends) out.push(p[i]);
      const N = 17 + v * 4, m = Array.from({ length: N }, () => Array(N).fill(null)), set = (x, y, b) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = b; };
      for (const [a, b] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(a + x, b + y, r === 4 || r === 2 ? 0 : 1); }
      if (v > 1) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(N - 7 + x, N - 7 + y, Math.max(Math.abs(x), Math.abs(y)) === 1 ? 0 : 1);
      for (let i = 8; i < N - 8; i++) { m[6][i] = m[i][6] = 1 - i % 2; }
      const form = (g, k) => { let r = k; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 1335; const f = (k << 10 | r) ^ 21522, b = (i) => f >> i & 1;
        for (let i = 0; i < 6; i++) { g[i][8] = b(i); g[8][5 - i] = b(9 + i); } g[7][8] = b(6); g[8][8] = b(7); g[8][7] = b(8); for (let i = 0; i < 8; i++) g[8][N - 1 - i] = b(i); for (let i = 8; i < 15; i++) g[N - 15 + i][8] = b(i); g[N - 8][8] = 1; };
      form(m, 0); const free = m.map((r) => r.map((c) => c === null)); let n = 0;
      for (let x = N - 1, up = true; x > 0; x -= 2) { if (x === 6) x--; for (let i = 0; i < N; i++) { const y = up ? N - 1 - i : i; for (const a of [x, x - 1]) if (free[y][a]) { m[y][a] = n < out.length * 8 ? out[n >> 3] >> 7 - (n & 7) & 1 : 0; n++; } } up = !up; }
      let best = null, low = 1e9;
      MASK.forEach((f, k) => { const g = m.map((r, y) => r.map((c, x) => (free[y][x] && !f(x, y) ? c ^ 1 : c))); form(g, k); let s = 0, on = 0; for (let y = 0; y < N; y++) for (let x = 0, a = 0, b = 0; x < N; x++) { on += g[y][x]; a = x && g[y][x] === g[y][x - 1] ? a + 1 : 1; b = x && g[x][y] === g[x - 1][y] ? b + 1 : 1; s += (a === 5 ? 3 : a > 5) + (b === 5 ? 3 : b > 5); if (x && y && g[y][x] === g[y - 1][x] && g[y][x] === g[y][x - 1] && g[y][x] === g[y - 1][x - 1]) s += 3; } s += Math.abs(on / N / N - .5) * 200; if (s < low) { low = s; best = g; } });
      return best;
    }
  })();

  const label = (done) => { btn.textContent = done ? pick('Скопировано', 'Copied') : pick('Скопировать', 'Copy'); };
  on('lang', () => { $('#qr-x').setAttribute('aria-label', pick('Закрыть', 'Close')); label(); });
  const home = () => { const r = from instanceof Element ? from.getBoundingClientRect() : from, b = sq.getBoundingClientRect(); return r && r.width ? { transform: `translate(${r.left - b.left}px,${r.top - b.top}px) scale(${r.width / b.width},${r.height / b.height})` } : { transform: `translate(${b.width * .2}px,${b.height * .2}px) scale(.6)`, opacity: 0 }; };
  const move = (yes) => { const go = (e, a, b, o) => e.animate(yes ? [a, b] : [b, a], { fill: 'both', ...o }), ms = yes ? 540 : 280, fade = { duration: ms * .45, delay: yes ? ms * .12 : ms * .4 };
    go(icon, { opacity: 1 }, { opacity: 0 }, fade); go(code, { opacity: 0, transform: 'scale(.74)' }, { opacity: 1, transform: 'none' }, { ...fade, duration: ms * .6 }); return go(sq, home(), { transform: 'none', opacity: 1 }, { duration: ms, easing: yes ? 'cubic-bezier(.22,1.1,.36,1)' : 'cubic-bezier(.4,0,.2,1)' }); };
  const still = () => [sq, icon, code].forEach((e) => e.getAnimations().forEach((a) => a.cancel()));

  M.qr = (o) => {
    const m = M.qrRows(o.text), n = m && m.length, t = o.note || ''; if (!m || d.open) return; let p = ''; m.forEach((r, y) => { for (let x = 0; x < n; x++) if (r[x]) { let l = 1; while (r[x + l]) l++; p += `M${x} ${y}h${l}v1h-${l}z`; x += l; } });
    code.setAttribute('viewBox', `-4 -4 ${n + 8} ${n + 8}`); code.firstChild.setAttribute('d', p); $('#qr-h').textContent = o.title || '';
    const lines = /^[\w-]{48}$/.test(t) ? [t.slice(0, 24), t.slice(24)] : [t]; note.replaceChildren(...lines.map((s) => { const e = document.createElement(lines[1] ? 'i' : 'span'); e.textContent = s; return e; })); note.hidden = btn.hidden = !t; what = /^https?:/.test(o.text) ? o.text : t;
    from = o.from || null; own = false; clearTimeout(timer); label(); d.classList.remove('out'); d.showModal(); d.focus({ preventScroll: true }); if (!calm) move(true);
  };
  const shut = () => { if (!d.open || d.classList.contains('out')) return; if (calm) return d.close(); still(); d.classList.add('out'); move(false).onfinish = () => d.close(); };
  d.addEventListener('close', () => { still(); d.classList.remove('out'); from = null; }); d.addEventListener('cancel', (e) => { e.preventDefault(); shut(); }); $('#qr-x').onclick = shut;
  d.addEventListener('pointerdown', () => { own = true; }); d.addEventListener('click', (e) => { if (own && !e.target.closest('.qr-sq,button,p')) shut(); });
  btn.onclick = async () => { await copy(what); label(true); clearTimeout(timer); timer = setTimeout(label, 1800); };
  addEventListener('pagehide', () => { if (d.open) d.close(); });
})();
