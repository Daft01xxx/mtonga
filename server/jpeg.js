'use strict';
const Z = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63], MAX = 1280;
const bad = (t) => { throw new Error(`jpeg: ${t}`); };
function table(len, val) { const min = [], max = [], at = []; let code = 0, k = 0; for (let l = 1; l <= 16; l++) { min[l] = code; at[l] = k; code += len[l - 1]; k += len[l - 1]; max[l] = len[l - 1] ? code - 1 : -1; code <<= 1; } return { min, max, at, val }; }
const COS = Array.from({ length: 8 }, (_, x) => Array.from({ length: 8 }, (_, u) => Math.cos((2 * x + 1) * u * Math.PI / 16) * (u ? .5 : Math.SQRT1_2 / 2)));

function decode(b) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) bad('не JPEG'); const Q = [], DC = [], AC = []; let p = 2, F = null, gap = 0, turn = null;
  const u16 = (i) => (i + 1 < b.length ? b[i] << 8 | b[i + 1] : bad('обрыв'));
  for (let scans = 0; ;) {
    while (p < b.length && b[p] !== 0xff) p++; while (b[p] === 0xff) p++; const m = b[p++]; if (m === undefined || m === 0xd9) break; if (m === 0 || m === 1 || (m >= 0xd0 && m <= 0xd7)) continue;
    const end = p + u16(p); if (end > b.length) bad('обрыв'); let i = p + 2;
    if (m === 0xdb) while (i < end) { const t = b[i] & 15, wide = b[i++] >> 4, q = new Int32Array(64); for (let k = 0; k < 64; k++) { q[Z[k]] = wide ? u16(i) : b[i]; i += wide ? 2 : 1; } Q[t] = q; }
    else if (m === 0xc4) while (i < end) { const t = b[i++], len = [...b.subarray(i, i + 16)], n = len.reduce((a, x) => a + x, 0); i += 16; if (n > 256 || i + n > end) bad('таблица'); (t >> 4 ? AC : DC)[t & 15] = table(len, b.subarray(i, i + n)); i += n; }
    else if (m === 0xdd) gap = u16(i);
    else if (m === 0xee && end - i >= 12 && b.toString('latin1', i, i + 5) === 'Adobe') turn = b[i + 11];
    else if (m === 0xc0 || m === 0xc1 || m === 0xc2) {
      if (F || b[i] !== 8) bad('вид'); const h = u16(i + 1), w = u16(i + 3), n = b[i + 5]; if (!w || !h || w > MAX || h > MAX || (n !== 1 && n !== 3)) bad('размер');
      F = { w, h, soft: m === 0xc2, c: Array.from({ length: n }, (_, k) => ({ id: b[i + 6 + k * 3], H: b[i + 7 + k * 3] >> 4, V: b[i + 7 + k * 3] & 15, q: b[i + 8 + k * 3], dc: 0 })) }; if (F.c.some((c) => c.H < 1 || c.H > 4 || c.V < 1 || c.V > 4)) bad('доли');
      F.H = Math.max(...F.c.map((c) => c.H)); F.V = Math.max(...F.c.map((c) => c.V)); F.mx = Math.ceil(w / 8 / F.H); F.my = Math.ceil(h / 8 / F.V);
      for (const c of F.c) { c.bw = Math.ceil(Math.ceil(w * c.H / F.H) / 8); c.bh = Math.ceil(Math.ceil(h * c.V / F.V) / 8); c.W = F.mx * c.H; c.B = F.my * c.V; c.d = new Int32Array(c.W * c.B * 64); }
    } else if (m === 0xda) {
      if (!F || ++scans > 100) bad('порядок'); const n = b[i++], L = []; for (let k = 0; k < n; k++) { const c = F.c.find((x) => x.id === b[i]) || bad('канал'); c.D = DC[b[i + 1] >> 4]; c.A = AC[b[i + 1] & 15]; L.push(c); i += 2; }
      p = scan(b, end, F, L, { s: b[i], e: b[i + 1], ah: b[i + 2] >> 4, al: b[i + 2] & 15 }, gap); continue;
    } else if (m >= 0xc3 && m <= 0xcf && m !== 0xc8 && m !== 0xcc) bad('вид');
    p = end;
  }
  if (!F) bad('пусто'); return paint(F, Q, turn);
}

function scan(b, p, F, L, { s, e, ah, al }, gap) {
  let bits = 0, n = 0, run = 0; if (s > e || e > 63) bad('полоса');
  const bit = () => { if (!n) { let x = b[p]; if (x === undefined) x = 0; else if (x === 0xff) { if (b[p + 1] === 0) p += 2; else x = 0; } else p++; bits = x; n = 8; } n--; return bits >> n & 1; };
  const get = (k) => { let v = 0; while (k--) v = v << 1 | bit(); return v; }, ext = (k) => { if (!k) return 0; const v = get(k); return v < 1 << (k - 1) ? v - (1 << k) + 1 : v; };
  const sym = (t) => { if (!t) bad('нет таблицы'); let c = 0; for (let l = 1; l <= 16; l++) { c = c << 1 | bit(); if (t.max[l] >= 0 && c <= t.max[l] && c >= t.min[l]) return t.val[t.at[l] + c - t.min[l]]; } return bad('код'); };
  const base = (c, d, o) => { c.dc += ext(sym(c.D)); d[o] = c.dc; for (let k = 1; k < 64;) { const x = sym(c.A), r = x >> 4, z = x & 15; if (!z) { if (r < 15) break; k += 16; continue; } k += r; if (k > 63) bad('блок'); d[o + Z[k++]] = ext(z); } };
  const soft = (c, d, o) => {
    if (!s) { if (!ah) { c.dc += ext(sym(c.D)); d[o] = c.dc * (1 << al); } else if (bit()) d[o] |= 1 << al; return; }
    if (!ah) { if (run) { run--; return; } for (let k = s; k <= e;) { const x = sym(c.A), r = x >> 4, z = x & 15; if (!z) { if (r < 15) { run = (1 << r) - 1 + (r ? get(r) : 0); break; } k += 16; continue; } k += r; if (k > 63) bad('блок'); d[o + Z[k++]] = ext(z) * (1 << al); } return; }
    const one = 1 << al, fix = (i) => { if (bit() && !(Math.abs(d[i]) & one)) d[i] += d[i] > 0 ? one : -one; }; let k = s;
    if (!run) for (; k <= e; k++) { const x = sym(c.A), z = x & 15; let r = x >> 4, v = 0; if (!z) { if (r < 15) { run = (1 << r) + (r ? get(r) : 0); break; } } else v = bit() ? one : -one; for (; k <= e; k++) { const i = o + Z[k]; if (d[i]) fix(i); else if (!r--) { if (v) d[i] = v; break; } } }
    if (run) { for (; k <= e; k++) { const i = o + Z[k]; if (d[i]) fix(i); } run--; }
  };
  const block = F.soft ? soft : base, one = L.length === 1, c0 = L[0], total = one ? c0.bw * c0.bh : F.mx * F.my; for (const c of L) c.dc = 0;
  for (let m = 0; m < total; m++) {
    if (gap && m && m % gap === 0) { n = 0; run = 0; for (const c of L) c.dc = 0; while (p < b.length - 1 && !(b[p] === 0xff && b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7)) { if (b[p] === 0xff && b[p + 1] && b[p + 1] !== 0xff) break; p++; } if (b[p] === 0xff && b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7) p += 2; }
    if (one) block(c0, c0.d, (Math.floor(m / c0.bw) * c0.W + m % c0.bw) * 64); else { const x = m % F.mx, y = Math.floor(m / F.mx); for (const c of L) for (let v = 0; v < c.V; v++) for (let h = 0; h < c.H; h++) block(c, c.d, ((y * c.V + v) * c.W + x * c.H + h) * 64); }
  }
  return p;
}

function paint(F, Q, turn) {
  const t = new Float32Array(64), clip = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (const c of F.c) { const q = Q[c.q] || bad('нет таблицы'), S = c.W * 8; c.S = S; c.px = new Uint8ClampedArray(S * c.B * 8);
    for (let B = 0; B < c.W * c.B; B++) { const o = B * 64, X = B % c.W * 8, Y = Math.floor(B / c.W) * 8;
      for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) { let a = 0; for (let u = 0; u < 8; u++) { const k = c.d[o + v * 8 + u]; if (k) a += k * q[v * 8 + u] * COS[x][u]; } t[v * 8 + x] = a; }
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { let a = 0; for (let v = 0; v < 8; v++) a += t[v * 8 + x] * COS[y][v]; c.px[(Y + y) * S + X + x] = a + 128; } } }
  const { w, h } = F, d = Buffer.alloc(w * h * 3), rgb = turn === 0;
  const at = (c, x, y) => { if (c.H === F.H && c.V === F.V) return c.px[y * c.S + x]; const X = Math.max(0, (x + .5) * c.H / F.H - .5), Y = Math.max(0, (y + .5) * c.V / F.V - .5), i = Math.floor(X), j = Math.floor(Y), mx = Math.ceil(w * c.H / F.H) - 1, my = Math.ceil(h * c.V / F.V) - 1, i2 = Math.min(i + 1, mx), j2 = Math.min(j + 1, my), s = X - i, r = Y - j; return (c.px[j * c.S + i] * (1 - s) + c.px[j * c.S + i2] * s) * (1 - r) + (c.px[j2 * c.S + i] * (1 - s) + c.px[j2 * c.S + i2] * s) * r; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 3, Y = at(F.c[0], x, y); if (F.c.length === 1) { d[o] = d[o + 1] = d[o + 2] = Y; continue; } const B = at(F.c[1], x, y), R = at(F.c[2], x, y); if (rgb) { d[o] = Y; d[o + 1] = B; d[o + 2] = R; continue; } d[o] = clip(Y + 1.402 * (R - 128)); d[o + 1] = clip(Y - .344136 * (B - 128) - .714136 * (R - 128)); d[o + 2] = clip(Y + 1.772 * (B - 128)); }
  return { w, h, d };
}
module.exports = { decode };
