import * as T from 'three';
import { loadCap, makeCap, lights } from './model.js';

const NEAR = .5, FAR = 9, DIST = 3.2, LIMIT = .61, { exp, abs, sin, cos, max, min, round, PI, sign } = Math;
const SHADE = { v: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  f: `varying vec2 q;uniform float yaw,lift,power;uniform vec3 tone;
  float el(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
  void main(){float a=cos(yaw),b=sin(yaw);vec2 p=vec2(q.x,-q.y);p=vec2(a*p.x-b*p.y,b*p.x+a*p.y);
    float h=el(p,vec2(0.,-.14),vec2(.36,.39)),b2=el(p,vec2(0.,.21),vec2(.50,.45)),d=min(h,b2),s=1.+lift*3.;
    float k=(1.-smoothstep(-.14*s,.10*s,b2))*.34/s;k=max(k,(1.-smoothstep(-.28,.22*s,h))*.24/s);k+=(1.-smoothstep(-.34,.36,d))*.20;
    k*=1.-smoothstep(.72,1.05,length(q));gl_FragColor=vec4(tone,k*power);}` };

export async function start({ box, glb, aim, page, calm }) {
  const canvas = document.createElement('canvas'); canvas.className = 'gl3'; canvas.setAttribute('aria-hidden', 'true');
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.autoClear = false; R.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, NEAR, FAR); cam.position.z = DIST; cam.updateMatrixWorld();
  const gltf = await loadCap(glb); lights(scene, R);

  const caps = ['black', 'blue'].map((kind) => {
    const model = makeCap(gltf, kind);
    if (kind === 'black') model.traverse((o) => { const m = o.material; if (!m || m.map && m.transparent) return; if (m.sheen && m.sheen < .29) { m.sheen = .27; m.color.multiplyScalar(1.22); } else if (!m.metalness) m.color.multiplyScalar(1.3); });
    const pivot = new T.Group(), all = new T.Group(), floor = new T.Group();
    const bb = new T.Box3().setFromObject(model), low = bb.min.y;
    const mat = new T.ShaderMaterial({ vertexShader: SHADE.v, fragmentShader: SHADE.f, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, uniforms: { yaw: { value: 0 }, lift: { value: 0 }, power: { value: 1 }, tone: { value: new T.Color().setRGB(.02, .09, .27) } } });
    const sh = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), mat); sh.rotation.x = -PI / 2; sh.renderOrder = -1; floor.add(sh); pivot.add(model); all.add(pivot, floor); scene.add(all); all.visible = false; pivot.rotation.order = 'ZXY';
    const now = { x: 0, y: 0, s: 1, yaw: 0, pitch: 0, roll: 0 }, v = { x: 0, y: 0, s: 0, yaw: 0, pitch: 0, roll: 0 };
    return { kind, all, pivot, floor, mat, low, now, v, uy: 0, up: 0, vy: 0, vp: 0, held: false, free: 0, z: 0 };
  }), by = (k) => caps.find((c) => c.kind === k);

  let W = 1, H = 1, ratio = min(devicePixelRatio || 1, 2), raf = 0, last = 0, seen = true, sway = 0, quiet = 0, clock = 0, mx = 0, my = 0, lx = 0, ly = 0, slow = 0, tick = 0;
  const size = () => { W = box.clientWidth; H = box.clientHeight; R.setPixelRatio(ratio); R.setSize(W, H, false); };
  const snapTo = (c) => { const a = aim(c.kind); for (const k in c.now) { c.now[k] = a[k]; c.v[k] = 0; } c.z = a.z; };

  const K = { x: [70, 13.5], y: [80, 14], s: [80, 14.5], yaw: [34, 7.2], pitch: [50, 10], roll: [50, 8.5] };
  const move = (c, dt) => {
    const a = aim(c.kind); c.z = a.z; let e = 0;
    for (const k in K) { const [q, d] = K[k], far = a[k] - c.now[k]; if (calm) { c.now[k] = a[k]; continue; } c.v[k] += (far * q - c.v[k] * d) * dt; c.now[k] += c.v[k] * dt; const u = k === 'x' || k === 'y' || k === 's' ? 300 : 1; e = max(e, abs(far) / u, abs(c.v[k]) / u / 4); }
    if (!c.held) {
      c.free += dt;
      if (calm) { if (c.free > 1.5) c.uy = c.up = 0; }
      else {
        c.uy += c.vy * dt; c.up += c.vp * dt; const f = exp(-1.9 * dt); c.vy *= f; c.vp *= exp(-4 * dt);
        if (abs(c.up) > LIMIT) { c.vp += ((sign(c.up) * LIMIT - c.up) * 120 - c.vp * 16) * dt; }
        const back = min(1, max(0, (c.free - 1.4) / 1.2)); if (back) { const home = round(c.uy / (2 * PI)) * 2 * PI; c.vy += ((home - c.uy) * 16 - c.vy * 5.2) * back * dt; c.vp += (-c.up * 20 - c.vp * 6.5) * back * dt; if (abs(home - c.uy) < .002 && abs(c.vy) < .004 && abs(c.up) < .002) { c.uy = c.up = c.vy = c.vp = 0; } }
      }
      e = max(e, abs(c.vy), abs(c.uy), abs(c.up));
    } else e = 1;
    return e;
  };

  const lens = (x, y, s, w, h) => { const n = NEAR / DIST / s; cam.projectionMatrix.makePerspective(-x * n, (w - x) * n, y * n, -(h - y) * n, NEAR, FAR, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  const place = (c, live) => {
    const n = c.now, i = c.kind === 'blue' ? 0 : 1.9, w = live ? sway : 0, sy = sin(clock * .62 + i) * .075 * w + lx * .13, sp = sin(clock * .47 + i * 2) * .022 * w + ly * .05;
    const yaw = n.yaw + (live ? c.uy : 0) + sy, up = live ? c.up : 0, lean = live && !calm ? max(-.3, min(.3, c.v.x / n.s * .10)) : 0;
    c.pivot.rotation.set(n.pitch + up + sp, yaw, n.roll - lean); const lift = (up > 0 ? up * .3 : -up * .16) + (live ? (sin(clock * .8 + i) * .5 + .5) * .008 * w : 0) + abs(lean) * .1; c.pivot.position.y = lift;
    c.floor.rotation.x = n.pitch; c.floor.position.set(0, c.low * cos(n.pitch) - .012, c.low * -sin(n.pitch) * -1); c.mat.uniforms.yaw.value = yaw; c.mat.uniforms.lift.value = lift * 2.2; c.mat.uniforms.power.value = 1;
  };
  const draw = () => {
    R.clear(); const list = [...caps].sort((a, b) => a.z - b.z);
    for (const c of list) { const n = c.now, r = n.s * .8; if (n.x < -r || n.x > W + r) continue; place(c, true); for (const o of caps) o.all.visible = o === c; lens(n.x, n.y, n.s, W, H); R.clearDepth(); R.render(scene, cam); }
  };
  const loop = (t) => {
    raf = 0; if (!seen || document.hidden) { last = 0; return; }
    const gap = last ? min(.05, (t - last) / 1000) : 1 / 60; last = t; clock += gap * (sway > .01 ? 1 : 0); let e = 0; const n = max(1, round(gap * 240));
    for (let i = 0; i < n; i++) for (const c of caps) e = max(e, move(c, gap / n)); lx += (mx - lx) * (1 - exp(-6 * gap)); ly += (my - ly) * (1 - exp(-6 * gap)); if (abs(mx - lx) + abs(my - ly) > .004) e = max(e, .1);
    if (e > .003) quiet = 0; else quiet += gap; if (!calm) sway += ((quiet > 40 ? 0 : caps.some((c) => c.held) ? .15 : 1) - sway) * (1 - exp(-1.6 * gap));
    tick++; if (e > .003 || !(tick & 1)) draw();
    if (e > .003 && gap < .05) { slow = slow * .95 + gap * .05; if (slow > .0225 && ratio > 1) { ratio = max(1, ratio * .8); slow = .012; size(); draw(); } }
    if (e > .003 || sway > .01) run(); else last = 0;
  };
  const run = () => { if (!raf && seen) raf = requestAnimationFrame(loop); }, wake = () => { quiet = 0; run(); };

  for (const c of caps) c.all.visible = true; await R.compileAsync(scene, cam).catch(() => {});
  size(); caps.forEach(snapTo); draw(); box.append(canvas);
  let fail = null; canvas.addEventListener('webglcontextlost', () => { seen = false; cancelAnimationFrame(raf); raf = 0; io.disconnect(); ro.disconnect(); canvas.remove(); if (fail) fail(); });
  const ro = new ResizeObserver(() => { size(); caps.forEach(snapTo); draw(); wake(); }), io = new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; wake(); }); ro.observe(box); io.observe(box); document.addEventListener('visibilitychange', wake);

  return {
    freeze: () => { seen = false; cancelAnimationFrame(raf); raf = 0; sway = 0; lx = ly = mx = my = 0; caps.forEach(snapTo); draw(); },
    wake, onfail: (f) => { fail = f; },
    look: (x, y) => { mx = x; my = y; run(); },
    hold: (k) => { const c = by(k); c.held = true; c.vy = c.vp = 0; wake(); },
    turn: (k, dx, dy) => { const c = by(k), q = 3.6 / c.now.s; c.uy += dx * q; const d = dy * q, over = max(0, abs(c.up) - LIMIT * .7); c.up += sign(d) === sign(c.up) ? d / (1 + over * 22) : d; wake(); },
    drop: (k, vx, vy) => { const c = by(k), q = 3.6 / c.now.s; c.held = false; c.free = 0; if (!calm) { c.vy = max(-14, min(14, vx * q)); c.vp = max(-3, min(3, vy * q)); } wake(); },
    hello: () => { if (calm) return; setTimeout(() => { for (const c of caps) if (!c.held) { c.vy = c.kind === 'blue' ? -1.1 : 1.1; c.free = .9; } wake(); }, 350); },
    home: () => { for (const c of caps) { if (c.held) continue; c.free = max(c.free, 1.8); } wake(); },
    snap: (k, px, span) => { const c = by(k), was = { ...c.now }; Object.assign(c.now, aim(k)); R.setPixelRatio(1); R.setSize(px, px, false); R.clear(); place(c, false); for (const o of caps) o.all.visible = o === c; lens(px / 2, px / 2, px / span, px, px); R.render(scene, cam); const u = canvas.toDataURL('image/png'); Object.assign(c.now, was); size(); draw(); return u; },
    bounds: (k, yaw, pitch, roll) => { const c = by(k), m = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'ZXY')), v = new T.Vector3(), b = [9, -9, 9, -9]; c.pivot.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(c.pivot.matrixWorld).invert(); c.pivot.traverse((o) => { if (!o.isMesh || !o.visible) return; const p = o.geometry.attributes.position, q = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(q).applyMatrix4(m); const z = DIST / (DIST - v.z); b[0] = min(b[0], v.x * z); b[1] = max(b[1], v.x * z); b[2] = min(b[2], v.y * z); b[3] = max(b[3], v.y * z); } }); return b.map((x) => +x.toFixed(3)); },
    caps, info: () => ({ ratio, W, H, tri: R.info.render.triangles }),
  };
}
