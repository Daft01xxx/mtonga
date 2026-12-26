'use strict';
const { Worker, isMainThread, parentPort } = require('node:worker_threads'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { promisify } = require('node:util');
const DIR = path.join(__dirname, 'art'), deflate = promisify(zlib.deflate), inflate = promisify(zlib.inflate);
const INK = { blue: [255, 255, 255], violet: [255, 255, 255], black: [246, 249, 255], pearl: [21, 39, 72], gold: [61, 31, 2] };

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
async function encode({ w, h, d }) {
  const s = w * 3, raw = Buffer.alloc((s + 1) * h); for (let y = 0; y < h; y++) { const o = y * (s + 1), p = y * s; raw[o] = y ? 2 : 0; if (y) for (let i = 0; i < s; i++) raw[o + 1 + i] = d[p + i] - d[p - s + i]; else d.copy(raw, 1, 0, s); }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', await deflate(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
async function decode(file) {
  const b = await fs.promises.readFile(file), parts = []; let w = 0, h = 0, n = 0; for (let i = 8; i < b.length;) { const len = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), x = b.subarray(i + 8, i + 8 + len); if (t === 'IHDR') { w = x.readUInt32BE(0); h = x.readUInt32BE(4); n = { 0: 1, 2: 3 }[x[9]]; if (x[8] !== 8 || !n || x[12]) throw new Error('такой PNG не читаем'); } else if (t === 'IDAT') parts.push(x); i += 12 + len; }
  const r = await inflate(Buffer.concat(parts)), s = w * n, d = Buffer.alloc(s * h);
  for (let y = 0; y < h; y++) { const f = r[y * (s + 1)], o = y * (s + 1) + 1, p = y * s; for (let i = 0; i < s; i++) { const a = i >= n ? d[p + i - n] : 0, u = y ? d[p + i - s] : 0, c = i >= n && y ? d[p + i - s - n] : 0; let q = 0; if (f === 1) q = a; else if (f === 2) q = u; else if (f === 3) q = (a + u) >> 1; else if (f === 4) { const e = a + u - c, pa = Math.abs(e - a), pb = Math.abs(e - u), pc = Math.abs(e - c); q = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } d[p + i] = r[o + i] + q; } }
  return { w, h, n, d };
}

let kit = null; const tools = () => (kit ||= (async () => {
  const m = JSON.parse(await fs.promises.readFile(path.join(DIR, 'map.json'), 'utf8')), [a, b] = await Promise.all([600, 700].map((w) => decode(path.join(DIR, `abc-${w}.png`))));
  const mul = (k, v) => [0, 1, 2, 3].map((i) => k[i] * v[0] + k[4 + i] * v[1] + k[8 + i] * v[2] + k[12 + i] * v[3]), at = (x, y) => { const v = mul(m.P, mul(m.M, [x / 1000 - .5, .309 - y / 1000, .0105, 1])); return [(v[0] / v[3] + 1) / 2 * 900, (1 - v[1] / v[3]) / 2 * 630]; };
  return { S: m.S, B: m.B, at, 600: { ...a, at: m.abc[600] }, 700: { ...b, at: m.abc[700] } };
})().catch((e) => { kit = null; throw e; }));
function back(at) {
  const src = [[0, 0], [1000, 0], [1000, 618], [0, 618]], M = src.flatMap(([X, Y]) => { const [x, y] = at(X, Y); return [[x, y, 1, 0, 0, 0, -X * x, -X * y, X], [0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]]; });
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let i = c; i < 9; i++) M[r][i] -= k * M[c][i]; } }
  const v = M.map((r, i) => r[8] / r[i]); return (x, y) => { const z = v[6] * x + v[7] * y + 1; return [(v[0] * x + v[1] * y + v[2]) / z, (v[3] * x + v[4] * y + v[5]) / z]; };
}
function lay(K, { t, x, y, size, w = 600, gap = 0, mid }) {
  const f = K[w], k = size / K.S, l = []; let p = 0; for (const ch of String(t)) { const g = f.at[ch]; if (!g) continue; l.push({ x: p, ax: g[0], w: g[1] }); p += g[1] * k + gap; }
  const width = Math.max(0, p - gap), o = mid ? x - width / 2 : x; return { f, k, l: l.map((g) => ({ ...g, x: g.x + o })), y, width, x0: o, top: y - K.B * k, low: y + (f.h - K.B) * k, B: K.B };
}
function ink(a, x, y) {
  if (y < a.top || y > a.low) return 0; for (const g of a.l) { const u = (x - g.x) / a.k; if (u < -8 || u > g.w + 8) continue; const px = g.ax + u, py = a.B + (y - a.y) / a.k, i = Math.floor(px), j = Math.floor(py); if (i < 0 || j < 0 || i >= a.f.w - 1 || j >= a.f.h - 1) continue; const s = px - i, q = py - j, o = j * a.f.w + i, d = a.f.d; const v = (d[o] * (1 - s) + d[o + 1] * s) * (1 - q) + (d[o + a.f.w] * (1 - s) + d[o + a.f.w + 1] * s) * q; if (v) return v / 255; } return 0;
}
const dab = (im, x, y, c, a) => { const o = (y * im.w + x) * 3; for (let k = 0; k < 3; k++) im.d[o + k] = Math.round(im.d[o + k] + (c[k] - im.d[o + k]) * a); };
function print(im, a, box, color, inv, alpha = 1) {
  const [x0, y0, x1, y1] = [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1])), Math.min(im.w, Math.ceil(box[2])), Math.min(im.h, Math.ceil(box[3]))];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let s = 0; for (const dy of [.17, .5, .83]) for (const dx of [.17, .5, .83]) { const p = inv ? inv(x + dx, y + dy) : [x + dx, y + dy]; s += ink(a, p[0], p[1]); } if (s) dab(im, x, y, color, Math.min(1, s / 9) * alpha); }
}

const cache = new Map(), base = async (k) => { const f = cache.get(k); if (f) { cache.delete(k); cache.set(k, f); return f; } const im = await decode(path.join(DIR, `card-${k}.png`)); cache.set(k, im); if (cache.size > 6) cache.delete(cache.keys().next().value); return im; };
const FACE = [147.5, 146.5, 82.5, 41.2];
async function stick(im, file, K, inv) {
  let f; try { f = require('./jpeg.js').decode(await fs.promises.readFile(file)); } catch (_) { return false; } const [cx, cy, h, r] = FACE, side = Math.min(f.w, f.h), ox = (f.w - side) / 2, oy = (f.h - side) / 2;
  const at = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => K.at(cx + x, cy + y)), X = at.map((q) => q[0]), Y = at.map((q) => q[1]), c = [0, 0, 0];
  for (let y = Math.floor(Math.min(...Y)) - 1; y < Math.max(...Y) + 1; y++) for (let x = Math.floor(Math.min(...X)) - 1; x < Math.max(...X) + 1; x++) {
    let n = 0; c.fill(0); for (const dy of [.125, .375, .625, .875]) for (const dx of [.125, .375, .625, .875]) { const [u, v] = inv(x + dx, y + dy), a = Math.abs(u - cx) - h + r, b = Math.abs(v - cy) - h + r; if (Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) > r) continue;
      const i = Math.min(f.w - 1, Math.max(0, Math.floor(ox + (u - cx + h) / (2 * h) * side))), j = Math.min(f.h - 1, Math.max(0, Math.floor(oy + (v - cy + h) / (2 * h) * side))), o = (j * f.w + i) * 3; for (let k = 0; k < 3; k++) c[k] += f.d[o + k]; n++; }
    if (n) dab(im, x, y, c.map((v) => v / n), n / 16);
  }
  return true;
}
async function card({ id, nick, base: b, gem, face }) {
  const [K, src] = await Promise.all([tools(), base(`${b}-${gem}`)]), im = { ...src, d: Buffer.from(src.d) }, inv = back(K.at), n = String(nick || '').replace(/^@/, '');
  let name = lay(K, { t: n ? `@${n}` : 'MTONGA ID', x: 264, y: 122, size: 30.5, gap: .2 }); if (name.width > 660) name = lay(K, { t: `@${n}`, x: 264, y: 122, size: 30.5 * 660 / name.width, gap: .2 });
  const whole = !!face && await stick(im, face, K, inv);
  for (const a of [...(whole ? [] : [lay(K, { t: (n || 'M')[0].toUpperCase(), x: 147.5, y: 172, size: 72, mid: true })]), name, lay(K, { t: id, x: 261, y: 191, size: 66, w: 700, gap: 2.6 })]) { const p = [[a.x0, a.top], [a.x0 + a.width, a.top], [a.x0 + a.width, a.low], [a.x0, a.low]].map(([x, y]) => K.at(x, y)), X = p.map((q) => q[0]), Y = p.map((q) => q[1]); print(im, a, [Math.min(...X) - 2, Math.min(...Y) - 2, Math.max(...X) + 2, Math.max(...Y) + 2], INK[b], inv, .97); }
  return encode(im);
}

const mixTo = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), sky = (u, v) => { const g = v < .55 ? mixTo([15, 107, 255], [60, 146, 255], v / .55) : mixTo([60, 146, 255], [112, 178, 255], (v - .55) / .45), d = Math.hypot(u - .1, v) / .9; return d < 1 ? mixTo(g, [255, 255, 255], .2 * (1 - d)) : g; };
async function chart({ points, big, side }) {
  const K = await tools(), W = 1200, H = 750, im = { w: W, h: H, d: Buffer.alloc(W * H * 3) }, WHITE = [255, 255, 255], L = 56, R = W - 72, T = 262, D = H - 92;
  const t0 = points[0][0], t1 = points.at(-1)[0], v = points.map((p) => p[1]), lo = Math.min(...v), hi = Math.max(...v), px = points.map(([t, p]) => [L + (R - L) * (t - t0) / Math.max(1, t1 - t0), hi > lo ? D - (D - T) * (p - lo) / (hi - lo) : (T + D) / 2]);
  const yAt = new Float64Array(W); for (let x = 0, i = 0; x < W; x++) { const q = Math.min(R, Math.max(L, x + .5)); while (i < px.length - 2 && px[i + 1][0] < q) i++; const [a, b] = [px[i], px[i + 1]]; yAt[x] = a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (q - a[0]) / Math.max(1e-6, b[0] - a[0]))); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 3, k = x >= L && x <= R ? .5 * Math.max(0, 1 - (y - T) / (H - T)) ** 1.3 * Math.min(1, Math.max(0, y - yAt[x])) : 0, s = sky(x / W, y / H); for (let c = 0; c < 3; c++) im.d[o + c] = Math.min(255, Math.round(s[c] + (255 - s[c]) * k)); }
  const near = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const dist = new Float32Array(W * H).fill(99); for (let i = 0; i < px.length - 1; i++) { const [a, b] = [px[i], px[i + 1]]; for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - 6)); y < Math.min(H, Math.max(a[1], b[1]) + 6); y++) for (let x = Math.max(0, Math.floor(a[0] - 6)); x < Math.min(W, b[0] + 6); x++) { const d = near(x + .5, y + .5, a, b), o = y * W + x; if (d < dist[o]) dist[o] = d; } }
  for (let o = 0; o < dist.length; o++) if (dist[o] < 5) dab(im, o % W, Math.floor(o / W), WHITE, Math.min(1, Math.max(0, 4.2 - dist[o])));
  const [ex, ey] = px.at(-1); for (let y = Math.floor(ey - 20); y < ey + 20; y++) for (let x = Math.floor(ex - 20); x < ex + 20; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const d = Math.hypot(x + .5 - ex, y + .5 - ey); if (d < 17) dab(im, x, y, [255, 255, 255], Math.min(1, 16.5 - d)); if (d < 11) dab(im, x, y, [10, 92, 255], Math.min(1, 10.5 - d)); }
  const a = lay(K, { t: big, x: L, y: 142, size: 104, w: 700, gap: -4 }); print(im, a, [a.x0 - 4, a.top, a.x0 + a.width + 6, a.low], WHITE);
  if (side) { let b = lay(K, { t: side, x: 0, y: 142, size: 60, w: 700, gap: -1.5 }); const x = W - 56 - b.width; b = lay(K, { t: side, x, y: 142, size: 60, w: 700, gap: -1.5 }); print(im, b, [x - 4, b.top, x + b.width + 6, b.low], WHITE); }
  return encode(im);
}
if (!isMainThread) { const DO = { card, chart }; let last = Promise.resolve(); parentPort.on('message', ({ n, what, o }) => { last = last.then(() => DO[what](o)).then((b) => parentPort.postMessage({ n, b }), (e) => parentPort.postMessage({ n, bad: e.message })); }); }
let hand = null, count = 0, rest = null; const wait = new Map();
function stop() { clearTimeout(rest); const w = hand; hand = null; for (const [, { no }] of wait) no(new Error('рисование остановлено')); wait.clear(); return w ? w.terminate() : undefined; }
function job(what) {
  return (o) => new Promise((ok, no) => {
    if (!hand) { const w = hand = new Worker(__filename); w.unref(); w.on('message', ({ n, b, bad }) => { const f = wait.get(n); wait.delete(n); if (!wait.size) { clearTimeout(rest); rest = setTimeout(stop, 60_000); rest.unref(); } if (f) { if (bad) f.no(new Error(bad)); else f.ok(Buffer.from(b)); } }); const dead = (e) => { if (hand === w) { hand = null; for (const [, f] of wait) f.no(e instanceof Error ? e : new Error('поток рисования закрылся')); wait.clear(); } }; w.on('error', dead); w.on('exit', dead); }
    clearTimeout(rest); if (wait.size > 30) return no(new Error('слишком много картинок сразу')); wait.set(++count, { ok, no }); hand.postMessage({ n: count, what, o });
  });
}
if (isMainThread) module.exports = { card: job('card'), chart: job('chart'), stop };
