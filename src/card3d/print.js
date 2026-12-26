import { SPOT } from './shader.js';
const at = (f) => new URL(f, import.meta.url).href, LAT = 'U+0000-00FF,U+2000-206F', CYR = 'U+0400-045F,U+0490-0491,U+2116';
let fonts; const face = (n, f, o) => { const x = new FontFace(n, `url(${at(f)})`, o); document.fonts.add(x); return x.load().catch(() => {}); };
export const ready = () => (fonts = fonts || Promise.race([Promise.all([face('c3s', 'fonts/onest-lat.woff2', { weight: '100 900', unicodeRange: LAT }), face('c3s', 'fonts/onest-cyr.woff2', { weight: '100 900', unicodeRange: CYR }), face('c3p', 'fonts/pen.woff')]), new Promise((r) => setTimeout(r, 3000))]));

const put = (g, t, x, y, gap) => { const one = (i) => g.measureText(t.slice(0, i)).width; for (let i = 0; i < t.length; i++) g.fillText(t[i], x + one(i + 1) - g.measureText(t[i]).width + gap * i, y); return one(t.length) + gap * (t.length - 1); };
const font = (g, w, s) => { g.font = `${w} ${s}px c3s, Onest, sans-serif`; };
const emboss = (g, k, box, r, draw) => {
  const [x, y, w, h] = box.map((v) => Math.round(v * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true }); q.setTransform(k, 0, 0, k, -x, -y); q.fillStyle = '#fff'; draw(q);
  const im = q.getImageData(0, 0, w, h), a = im.data, n = w * h; let s = new Float32Array(n), d = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = a[i * 4 + 3];
  const R = Math.max(1, Math.round(r * k)), pass = (W, H, sx, sy) => { for (let j = 0; j < H; j++) { let sum = 0; const o = j * sy; for (let i = -R; i < W; i++) { if (i + R < W) sum += s[o + (i + R) * sx]; if (i - R - 1 >= 0) sum -= s[o + (i - R - 1) * sx]; if (i >= 0) d[o + i * sx] = sum / (2 * R + 1); } } [s, d] = [d, s]; };
  for (let i = 0; i < 2; i++) { pass(w, h, 1, w); pass(h, w, w, 1); }
  for (let i = 0; i < n; i++) { a[i * 4] = a[i * 4 + 2] = 0; a[i * 4 + 1] = s[i]; a[i * 4 + 3] = 255; } q.putImageData(im, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, x, y); g.restore();
};
const PEN = ['M5 24Q128 -2 302 7Q306 10 301 12Q151 3 6 30Q-1 29 5 24', 'M82 32Q153 18 250 21Q254 23 250 26Q156 25 83 36Q77 36 82 32'];
const CODE = 'M3.4 1h4.2a2.4 2.4 0 0 1 2.4 2.4v4.2a2.4 2.4 0 0 1 -2.4 2.4h-4.2a2.4 2.4 0 0 1 -2.4 -2.4v-4.2a2.4 2.4 0 0 1 2.4 -2.4zM3.9 2.9h3.2a1 1 0 0 1 1 1v3.2a1 1 0 0 1 -1 1h-3.2a1 1 0 0 1 -1 -1v-3.2a1 1 0 0 1 1 -1zM4.9 4.3h1.2a.6 .6 0 0 1 .6 .6v1.2a.6 .6 0 0 1 -.6 .6h-1.2a.6 .6 0 0 1 -.6 -.6v-1.2a.6 .6 0 0 1 .6 -.6zM16.4 1h4.2a2.4 2.4 0 0 1 2.4 2.4v4.2a2.4 2.4 0 0 1 -2.4 2.4h-4.2a2.4 2.4 0 0 1 -2.4 -2.4v-4.2a2.4 2.4 0 0 1 2.4 -2.4zM16.9 2.9h3.2a1 1 0 0 1 1 1v3.2a1 1 0 0 1 -1 1h-3.2a1 1 0 0 1 -1 -1v-3.2a1 1 0 0 1 1 -1zM17.9 4.3h1.2a.6 .6 0 0 1 .6 .6v1.2a.6 .6 0 0 1 -.6 .6h-1.2a.6 .6 0 0 1 -.6 -.6v-1.2a.6 .6 0 0 1 .6 -.6zM3.4 14h4.2a2.4 2.4 0 0 1 2.4 2.4v4.2a2.4 2.4 0 0 1 -2.4 2.4h-4.2a2.4 2.4 0 0 1 -2.4 -2.4v-4.2a2.4 2.4 0 0 1 2.4 -2.4zM3.9 15.9h3.2a1 1 0 0 1 1 1v3.2a1 1 0 0 1 -1 1h-3.2a1 1 0 0 1 -1 -1v-3.2a1 1 0 0 1 1 -1zM4.9 17.3h1.2a.6 .6 0 0 1 .6 .6v1.2a.6 .6 0 0 1 -.6 .6h-1.2a.6 .6 0 0 1 -.6 -.6v-1.2a.6 .6 0 0 1 .6 -.6zM14.7 14h1.2a.7 .7 0 0 1 .7 .7v1.2a.7 .7 0 0 1 -.7 .7h-1.2a.7 .7 0 0 1 -.7 -.7v-1.2a.7 .7 0 0 1 .7 -.7zM21.1 14h1.2a.7 .7 0 0 1 .7 .7v1.2a.7 .7 0 0 1 -.7 .7h-1.2a.7 .7 0 0 1 -.7 -.7v-1.2a.7 .7 0 0 1 .7 -.7zM17.9 17.2h1.2a.7 .7 0 0 1 .7 .7v1.2a.7 .7 0 0 1 -.7 .7h-1.2a.7 .7 0 0 1 -.7 -.7v-1.2a.7 .7 0 0 1 .7 -.7zM14.7 20.4h1.2a.7 .7 0 0 1 .7 .7v1.2a.7 .7 0 0 1 -.7 .7h-1.2a.7 .7 0 0 1 -.7 -.7v-1.2a.7 .7 0 0 1 .7 -.7zM21.1 20.4h1.2a.7 .7 0 0 1 .7 .7v1.2a.7 .7 0 0 1 -.7 .7h-1.2a.7 .7 0 0 1 -.7 -.7v-1.2a.7 .7 0 0 1 .7 -.7z';
const store = new Map();
export function sheet(back, W, { id, nick, sum }) {
  const key = [back, W, id, nick, back ? '' : sum].join('|'); if (store.has(key)) { const x = store.get(key); store.delete(key); store.set(key, x); return x; }
  const c = document.createElement('canvas'), k = W / 1000; c.width = W; c.height = Math.round(618 * k); const g = c.getContext('2d', { alpha: false }); g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#f00';
  const num = String(id || '');
  if (!back) {
    font(g, 600, 72); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText((nick || 'M').replace(/^@/, '')[0].toUpperCase(), 147.5, 172); g.textAlign = 'left';
    font(g, 600, 30.5); put(g, nick ? `@${nick.replace(/^@/, '')}` : 'MTONGA ID', 264, 122, .2);
    const row = (q) => { font(q, 700, 66); put(q, num, 261, 191, 2.6); }; row(g); emboss(g, k, [240, 120, 460, 100], 2.6, row);
    if (sum) { font(g, 700, 64); const s = Math.min(64, 64 * 430 / g.measureText(sum).width), line = (q) => { font(q, 700, s); return put(q, sum, 64, 343, .8); }, w = line(g); emboss(g, k, [44, 278, 500, 90], 2.4, line); font(g, 600, 30.5); put(g, 'MTONGA', 64 + w + 14, 343, .2); }
    const s = 88.5; g.save(); g.translate(75, 522); g.rotate(-6 * Math.PI / 180); g.translate(0, -s); g.font = `400 ${s}px c3p, Pen, cursive`; const m = g.measureText('M'), up = m.fontBoundingBoxAscent || s * .9, dn = m.fontBoundingBoxDescent || s * .3, w = put(g, 'MTONGA CARD', 0, (s - up - dn) / 2 + up, -.038 * s);
    const z = w * .75 / 310; g.translate(w * .13 + 155 * z, s * .99 + 18.5 * z); g.rotate(2 * Math.PI / 180); g.scale(z, z); g.translate(-155, -18.5); for (const p of PEN) g.fill(new Path2D(p)); g.restore();
  } else {
    const dy = nick ? 0 : 64; font(g, 600, 30.5); put(g, 'MTONGA ID', 66, 386 + dy, .2); const row = (q) => { font(q, 700, 114); put(q, num, 60, 492 + dy, 4); }; row(g); emboss(g, k, [36, 380 + dy, 690, 150], 3, row);
    if (nick) { const t = `@${nick.replace(/^@/, '')}`; font(g, 600, 40); font(g, 600, Math.min(40, 40 * 650 / g.measureText(t).width)); put(g, t, 64, 553, 0); }
    const [x, y, h] = SPOT.map((v) => v * 1000), z = h * 1.22 / 24; g.save(); g.translate(x - 12 * z, y - 12 * z); g.scale(z, z); g.fillStyle = '#00f'; g.fill(new Path2D(CODE), 'evenodd'); g.restore();
  }
  store.set(key, c); if (store.size > 4) { const [k, x] = store.entries().next().value; store.delete(k); x.width = 0; } return c;
}
export const grain = () => { const n = 256, a = new Uint8Array(n * n * 4); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let y = 0; y < n; y++) { const row = rnd(), l = Math.floor(rnd() * n), len = 60 + rnd() * 150, alt = rnd(); for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, u = ((x - l + n) % n) / len; a[i] = rnd() * 255; a[i + 1] = 255 * (u < 1 ? row + (alt - row) * Math.sin(u * Math.PI) : row); a[i + 2] = rnd() * 255; a[i + 3] = 255; } } return [n, a]; };
