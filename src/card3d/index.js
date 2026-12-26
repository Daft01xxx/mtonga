import { Matrix4 } from 'three/src/math/Matrix4.js';
import { Vector3 } from 'three/src/math/Vector3.js';
import { scene, THICK, DIST, EYE } from './scene.js';
import { SPOT } from './shader.js';
import { NAMES } from './looks.js';
export { NAMES };

const { abs, min, max, round, exp, sin, cos, PI, sign, sqrt } = Math, FLOOR = -.375, REST = -.07, SIDE = -.31;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const inout = (t) => (t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2), spring = (x = 0) => ({ x, v: 0, to: x });
const tick = (s, k, c, dt) => { s.v += ((s.to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; }, still = (s, e = .0006) => { if (abs(s.to - s.x) < e && abs(s.v) < e * 8) { s.x = s.to; s.v = 0; return true; } return false; };
const ax = new Matrix4(), pose = (m, x, y, z, rx, ry, rz, k = 1) => { m.makeRotationX(rx).multiply(ax.makeRotationY(ry)).multiply(ax.makeRotationZ(rz)); if (k !== 1) m.multiply(ax.makeScale(k, k, k)); return m.setPosition(x, y, z); };
const own = (c) => (c && c.id !== undefined ? { id: String(c.id), nick: c.nick || '', sum: c.sum || '', face: c.face || '' } : {});
const card = (c) => { if (typeof c !== 'string') return { base: c.base, gem: c.gem || null, ...own(c) }; const [base, gem] = c.split('-'); return { base, gem: gem || null }; };
const LONG = 1.66, HIT = .74, HOT = { gold: [1, .72, .26], blue: [.42, .72, 1], violet: [.78, .56, 1], pearl: [.82, .92, 1], black: [.66, .80, 1] }, AURA = [.88, .94, 1];

export function mount(el, o = {}) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, subs = {}, past = {}, mode = o.mode || 'show', wait = (n, d) => { past[n] = [d]; emit(n, d); };
  const emit = (n, d) => { for (const f of subs[n] || []) f(d); }, on = (n, f) => { (subs[n] = subs[n] || []).push(f); if (past[n]) f(past[n][0]); return api; };
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y pinch-zoom';
  let S = null, dead = false, live = false, seen = true, held = false, raf = 0, last = 0, W = 0, H = 0, mid = null, mouse = null, unit = 1, ratio = (devicePixelRatio || 1) < 1.5 ? 1.5 : min(devicePixelRatio, 2), slow = 0, frames = 0, cost = 0;
  let cards = (o.cards || NAMES.map((base) => ({ base }))).map(card); const print = { id: o.id || '68429317', nick: o.nick || '', sum: o.sum || '', face: o.face || '' };
  const pos = spring(o.at || 0), tx = spring(), ty = spring(), turn = cards.map(() => spring()); let down = null;
  const N = () => cards.length, mod = (i) => ((round(i) % N()) + N()) % N(), chosen = () => (mode === 'show' ? mod(pos.to) : 0);
  const mats = Array.from({ length: 12 }, () => new Matrix4());
  const f = { at: 0, dir: 0, done: null, whole: false };

  const list = () => {
    const out = [], base = (m, c, x) => ({ m, card: c, alpha: 1, dim: 1, halo: 0, ...x });
    if (mode === 'fuse') return both(base);
    if (mode === 'one') { const y = SIDE + turn[0].x + tx.x, p = REST + ty.x; mid = mats[0]; return [base(pose(mats[0], 0, 0, 0, p, y, 0), cards[0], { floor: { x: 0, y: FLOOR, z: 0, yaw: y, lift: abs(p - REST) * .12 } })]; }
    const n = N(), half = n > 3 ? min(n / 2, 2.6) : 9;
    cards.forEach((c, i) => { let d = i - pos.x; if (n > 3) d -= round(d / n) * n; const a = abs(d), al = n > 3 ? smooth(half, half - .42, a) : 1, s = sign(d); if (al < .01) return;
      const near = max(0, 1 - a), x = s * (W > unit * 2.6 ? 2.28 * (1 - exp(-a * .67)) : 2.95 * (1 - exp(-a * .42))), z = -1.9 * d * d / (d * d + 1.1), yaw = -.74 * d / sqrt(d * d + .6) - .1 * near + turn[i].x + tx.x * near, p = REST + ty.x * near;
      if (abs(x) * 3.7 / (3.7 - z) * unit - unit * .5 > W / 2) return;
      if (a < .5) mid = mats[i % 12]; out.push(base(pose(mats[i % 12], x, 0, z, p, yaw, 0), c, { alpha: al, dim: 1 - .1 * min(1, a), z, floor: { x, y: FLOOR, z, yaw, lift: 0 } })); });
    return out.sort((a, b) => a.z - b.z);
  };
  const both = (base) => {
    const t = f.at, [a, b] = cards, e = inout(clamp(t / .6)), gap = mix(.46, .15, e) * (1 - smooth(.5, HIT, t) ** 1.6), back = smooth(.96, LONG, t), over = 1 + .05 * sin(clamp((t - .96) / (LONG - .96)) * PI), hit = t > HIT ? exp(-(t - HIT) * 9) * sin((t - HIT) * 26) * .022 : 0;
    const yaw = mix(-.66 * e, 0, back) + tx.x * back, pitch = mix(mix(REST, .05, e), REST, back) + ty.x * back, k = mix(mix(1, 1.16, e), 1.34, back) * over * (1 - hit), nx = sin(yaw), nz = cos(yaw), c1 = pose(mats[0], mix(-.39, nx * gap / 2, e), mix(.075, 0, e), mix(.06, nz * gap / 2, e), pitch, mix(.40, yaw, e), mix(.11, 0, e), k), c2 = pose(mats[1], mix(.39, -nx * gap / 2, e), mix(-.075, 0, e), mix(-.1, -nz * gap / 2, e), pitch, mix(-.40, yaw, e), mix(-.11, 0, e), k);
    const w = clamp((t - HIT + .02) / .62), wave = w > 0 ? .125 * (1 - (1 - w) ** 2.1) : 0, heat = f.dir < 0 ? .35 * (1 - w) : 1 - smooth(1.24, LONG, t), seam = smooth(.42, HIT, t) * (t > HIT ? exp(-(t - HIT) * 7) : 1) * (f.dir < 0 ? .35 : 1), hot = HOT[b.base], y = FLOOR - .06 * back, sh = (x, z, q, l = 0) => ({ x, y, z, yaw: q, lift: l });
    const A = base(c1, t < HIT ? a : { base: a.base, gem: a.gem }, { to: { base: a.base, gem: b.base }, wave, heat, hot, seam, sz: -.0078, floor: sh(c1.elements[12], c1.elements[14], mix(.40, yaw, e), .04 * e) }), B = base(c2, b, { hot, seam, sz: .0078, floor: sh(c2.elements[12], c2.elements[14], mix(-.40, yaw, e), .04 * e) });
    const aura = .34 * smooth(HIT - .16, HIT + .08, t) * (1 - smooth(HIT + .1, LONG - .1, t)) * (f.dir < 0 ? .4 : 1), far = t < HIT ? B : A; if (aura > far.halo) { far.halo = aura; far.haloTint = AURA; } return t < HIT ? [B, A] : [A];
  };

  const inv = new Matrix4(), dot = new Vector3(), glass = () => [W / 2, H * .44];
  const spot = (x, y) => {
    if (!mid || !live || mode === 'fuse' || (down && down.go)) return null; const [cx, cy] = glass(), m = inv.copy(mid).invert(), a = dot.set(0, EYE, DIST).applyMatrix4(m).toArray(), b = dot.set((x - cx) / unit, (cy - y) / unit, 0).applyMatrix4(m).toArray(); if (a[2] > -THICK) return null;
    const t = (-THICK / 2 - a[2]) / (b[2] - a[2]), at = (i) => a[i] + (b[i] - a[i]) * t, [sx, sy, h] = SPOT, r = max(h + .012, 23 / unit); if (abs(.5 - at(0) - sx) > r || abs(.309 - at(1) - sy) > r) return null;
    const box = canvas.getBoundingClientRect(), xs = [], ys = []; for (const i of [-h, h]) for (const j of [-h, h]) { const { x: X, y: Y, z: Z } = dot.set(.5 - sx - i, .309 - sy - j, -THICK / 2).applyMatrix4(mid), k = unit * DIST / (DIST - Z); xs.push(box.left + cx + X * k); ys.push(box.top + cy - EYE * unit - (Y - EYE) * k); }
    return new DOMRect(min(...xs), min(...ys), max(...xs) - min(...xs), max(...ys) - min(...ys));
  };
  const hand = () => { if (!down) el.style.cursor = mouse && spot(...mouse) ? 'pointer' : ''; };

  const size = () => {
    W = el.clientWidth; H = el.clientHeight; if (!W || !H) return false;
    unit = mode === 'show' ? min(W * .74, H * 1.16, W > 700 ? W * .325 : 1e4) : mode === 'one' ? min(W * .86, H * 1.22) : min(W * .54, H * .92);
    S.size(W, H, ratio, unit, W / 2, H * (mode === 'fuse' ? .46 : .44)); return true;
  };
  const draw = () => { if (!live || !W) return; const t = performance.now(); const more = S.draw(list(), calm); frames++; cost += performance.now() - t; return more; };
  const step = (dt) => {
    let rest = true; const go = (s, k, c, e) => { tick(s, k, c, dt); if (!still(s, e)) rest = false; };
    if (down && down.go) rest = false; else if (mode === 'show') go(pos, 150, 23, .0004);
    turn.forEach((s) => go(s, mode === 'one' ? 62 : 90, mode === 'one' ? 12 : 17)); if (!(down && down.go && mode !== 'show')) { go(tx, 70, 14); go(ty, 70, 14); }
    if (f.dir) { rest = false; f.at = clamp(f.at + dt * (f.dir > 0 ? 1 : -2.1), 0, LONG); if (f.at === (f.dir > 0 ? LONG : 0)) { f.whole = f.dir > 0; f.dir = 0; const d = f.done; f.done = null; emit(f.whole ? 'fused' : 'split', result()); if (d) d(result()); } }
    return rest;
  };
  const loop = (now) => {
    raf = 0; if (!live || !seen || held || document.hidden) { last = 0; return; }
    const gap = last ? min(.05, (now - last) / 1000) : 1 / 60; last = now; let rest = true; const n = max(1, round(gap * 240)); for (let i = 0; i < n; i++) rest = step(gap / n) && rest;
    if (draw()) rest = false;
    if (!rest && gap < .05) { slow = slow * .94 + gap * .06; if (slow > .023 && ratio > 1) { ratio = max(1, ratio * .82); slow = .012; size(); draw(); } }
    if (!rest) run(); else { last = 0; hand(); }
  };
  const run = () => { if (!raf && live && seen && !held) raf = requestAnimationFrame(loop); };
  const go = () => { if (!live) return; if (!calm && seen && !held && !document.hidden) return run(); for (const s of [pos, tx, ty, ...turn]) { s.x = s.to; s.v = 0; } if (f.dir) { f.at = f.dir > 0 ? LONG : 0; step(0); } draw(); };

  const result = () => (f.whole ? { base: cards[0].base, gem: cards[1].base } : null), faceUp = (s) => abs(round(s.to / PI)) % 2 === 1;
  const flip = (yes) => { const s = turn[chosen()], now = faceUp(s); if (yes === undefined) yes = !now; if (yes !== now) { s.to += (s.to > 0 ? -1 : 1) * PI; emit('flip', yes); } go(); return api; };
  const front = () => turn.forEach((s) => { if (faceUp(s)) { s.to += (s.to > 0 ? -1 : 1) * PI; emit('flip', false); } });
  const pick = (i, quiet) => { if (mode !== 'show') return api; const was = chosen(), n = N(); let d = mod(i) - mod(pos.to); if (n > 3) d -= round(d / n) * n; if (d) { front(); pos.to = round(pos.to) + d; } go(); if (!quiet && chosen() !== was) emit('pick', chosen()); return api; };
  const play = (dir) => new Promise((r) => { if (f.done) { const d = f.done; f.done = null; d(result()); } f.done = r; f.dir = dir; tx.to = ty.to = 0; go(); });
  const split = () => (mode === 'fuse' && f.at > 0 ? play(-1) : Promise.resolve(null));
  const fuse = async (a, b) => {
    if (mode !== 'fuse') return null; const next = [a, b].map((x, i) => (x === undefined ? cards[i] : typeof x === 'number' ? cards[x] : card(x))).map((c, i) => ({ base: c.base, gem: null, ...own(c.id === undefined && cards[i] && cards[i].base === c.base ? cards[i] : c) })), same = f.whole && next[0].base === cards[0].base;
    if (same) { if (next[1].base === cards[1].base) return result(); cards = next; f.at = HIT; f.whole = false; return play(1); }
    if (f.at > 0) await split(); cards = next; return play(1);
  };
  const set = (q) => {
    if (q.cards) { const n = q.cards.map(card); if (mode === 'fuse' && (f.at > 0 || f.dir)) fuse(n[0], n[1]); else { cards = n; while (turn.length < n.length) turn.push(spring()); } }
    let ink = false; for (const k of ['id', 'nick', 'sum', 'face']) if (k in q && q[k] !== print[k]) { print[k] = String(q[k] || ''); ink = true; } if (ink && live) S.print({ ...print });
    if ('at' in q) pick(q.at, true); if (live) { draw(); go(); } return api;
  };

  const point = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, stepPx = () => unit * .84;
  const start = (e) => { if (down || e.button || !live) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse', go: false }; if (down.mouse) try { canvas.setPointerCapture(e.pointerId); } catch (_) { } };
  const move = (e) => {
    const p = down; if (!p) { if (e.pointerType !== 'mouse' || !live) return; const [x, y] = mouse = point(e); hand(); if (!calm && !f.dir && (mode !== 'fuse' || f.whole)) { tx.to = clamp((x - W / 2) / W, -.5, .5) * .5; ty.to = clamp((y - H / 2) / H, -.5, .5) * .26; run(); } return; }
    if (p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.go) { if (max(abs(dx), p.mouse ? abs(dy) : 0) < (p.mouse ? 4 : 7)) return; if (!p.mouse && abs(dy) > abs(dx)) { down = null; return; } if (mode === 'fuse' && !f.whole) return; p.go = true; p.x = p.lx = e.clientX; p.y = p.ly = e.clientY; p.t = e.timeStamp; p.v = p.u = 0; p.from = pos.x; if (mode === 'show') { front(); tx.to = ty.to = 0; } else { p.a = tx.x; p.b = ty.x; } try { canvas.setPointerCapture(p.id); } catch (_) { } el.style.cursor = 'grabbing'; return; }
    const dt = max(1, e.timeStamp - p.t) / 1000, q = min(1, dt * 26); p.v += ((e.clientX - p.lx) / dt - p.v) * q; p.u += ((e.clientY - p.ly) / dt - p.u) * q; p.lx = e.clientX; p.ly = e.clientY; p.t = e.timeStamp;
    if (mode === 'show') { const was = chosen(); pos.x = pos.to = p.from - dx / stepPx(); if (N() < 4) pos.x = pos.to = clamp(pos.x, -.3, N() - .7); pos.v = 0; if (chosen() !== was) emit('pick', chosen()); }
    else { tx.x = tx.to = p.a + dx / unit * 2.5; const y = p.b + dy / unit * 1.9; ty.x = ty.to = sign(y) * .62 * (1 - exp(-abs(y) / .62)); tx.v = ty.v = 0; } if (calm) draw(); else run();
  };
  const stop = (e) => {
    const p = down; if (!p || p.id !== e.pointerId) return; down = null; el.style.cursor = ''; const cold = e.timeStamp - p.t > 90;
    if (p.go) {
      if (mode === 'show') { const was = chosen(), v = cold ? 0 : clamp(-p.v / stepPx(), -7, 7), to = round(pos.x + v * .2); pos.to = N() < 4 ? clamp(to, 0, N() - 1) : to; pos.v = v; if (chosen() !== was) emit('pick', chosen()); }
      else { const v = cold ? 0 : clamp(p.v / unit * 2.5, -9, 9), s = turn[0], was = faceUp(s), whole = s.x + tx.x, half = mode === 'fuse' ? 0 : round((whole + v * .16) / PI) * PI; s.x = whole; s.v = v; s.to = half; tx.x = tx.to = tx.v = 0; if (mode === 'fuse') { tx.x = whole; tx.v = v; s.x = s.v = s.to = 0; } ty.to = 0; ty.v = cold ? 0 : clamp(p.u / unit * 1.9, -4, 4); if (faceUp(s) !== was) emit('flip', faceUp(s)); }
      go(); return;
    }
    if (e.type !== 'pointerup' || abs(e.clientY - p.y) > 12 || abs(e.clientX - p.x) > 12) return; const place = spot(...point(e)); if (place) return emit('qr', place); emit('tap');
    if (mode === 'one') flip(); else if (mode === 'fuse') { if (o.tap !== false) (f.whole || f.dir > 0 ? split() : fuse()); } else { const [x] = point(e), d = (x - W / 2) / unit; if (abs(d) < .52) flip(); else pick(chosen() + sign(d) * (abs(d) > 1.12 ? 2 : 1)); }
  };
  const leave = () => { mouse = null; if (!down) { el.style.cursor = ''; tx.to = ty.to = 0; if (live && !calm) run(); } }, stopDrag = (e) => e.preventDefault();
  el.addEventListener('pointerdown', start); el.addEventListener('pointermove', move); el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('pointerleave', leave); el.addEventListener('dragstart', stopDrag);
  const ro = new ResizeObserver(() => { if (live && size()) draw(); }), io = new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; if (seen) { draw(); run(); } else if (f.dir) go(); }), back = () => { if (!document.hidden) run(); else if (f.dir) go(); }; document.addEventListener('visibilitychange', back);

  const shot = (name, px = 900, type = 'image/png', side = 0) => { if (!live) return ''; const w = px, h = round(px * .7), c = card(name), y = SIDE + (side ? PI : 0); S.size(w, h, 1, min(w * .86, h * 1.22), w / 2, h * .44); S.draw([{ m: pose(mats[0], 0, 0, 0, REST, y, 0), card: c, alpha: 1, dim: 1, floor: { x: 0, y: FLOOR, z: 0, yaw: y, lift: 0 } }], true); const u = canvas.toDataURL(type, .92); size(); draw(); return u; };
  const quit = () => { live = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', back); canvas.remove(); if (f.done) { f.done(null); f.done = null; } };
  const fail = (e) => { if (dead) return; dead = true; quit(); if (e) console.info('card3d', e.message || e); wait('fail'); };
  const api = { set, pick, flip, fuse, split, on, still: shot, ready: (ms = 6000) => (live ? S.ready(ms) : Promise.resolve()), pause() { held = true; return api; }, resume() { held = false; draw(); run(); return api; }, destroy() { if (dead) return; dead = true; quit(); for (const [n, h] of [['pointerdown', start], ['pointermove', move], ['pointerup', stop], ['pointercancel', stop], ['pointerleave', leave], ['dragstart', stopDrag]]) el.removeEventListener(n, h); if (S) S.free(); }, info: (at) => (at === undefined ? 0 : (f.at = at, f.dir = 0, f.whole = at >= LONG, draw()), { frames, ms: cost / max(1, frames), ratio, W, H, unit, at: chosen(), whole: f.whole, flipped: faceUp(turn[chosen()]), moving: !!raf, face: live ? S.worn() : '' }) };
  canvas.addEventListener('webglcontextlost', () => fail('контекст потерян'));
  (async () => {
    try { S = scene(canvas, () => { if (live) { draw(); run(); } }); if (!S) throw new Error('нет WebGL 2'); if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; await S.prepare({ ...print }, min(el.clientWidth, 900) * .8 * ratio); if (dead) return; S.print({ ...print }); live = true; size(); draw(); el.append(canvas); ro.observe(el); io.observe(el); wait('ready'); (window.requestIdleCallback || setTimeout)(() => { if (live && mode !== 'fuse') S.warm(); }); } catch (e) { fail(e); }
  })();
  return api;
}
