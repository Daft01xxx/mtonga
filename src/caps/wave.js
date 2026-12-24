import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeFlag } from './flag.js';

const NEAR = .5, FAR = 9, DIST = 3.2;
export async function start({ box, aim, calm }) {
  const canvas = document.createElement('canvas'); canvas.className = 'gl3'; canvas.setAttribute('aria-hidden', 'true');
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(0, 0); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), pole = new T.Group(), cam = new T.PerspectiveCamera(30, 1, NEAR, FAR); cam.position.z = DIST; cam.updateMatrixWorld();
  const pm = new T.PMREMGenerator(R), room = new RoomEnvironment(); scene.environment = pm.fromScene(room, .04).texture; scene.environmentIntensity = .5; pm.dispose(); room.dispose();
  const sun = new T.DirectionalLight('#fff', 3.3), sky = new T.DirectionalLight('#cfe2ff', 1.1); sun.position.set(-3, 1.7, 1.15); sky.position.set(2.5, 1, -2); scene.add(sun, sky, pole);
  const flag = makeFlag({ calm }); flag.all.position.set(-flag.size.wide / 2, flag.size.tall / 2, 0); pole.add(flag.all);
  await R.compileAsync(scene, cam).catch(() => {});

  let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2), raf = 0, last = 0, seen = true, mx = 0, my = 0, lx = 0, ly = 0, slow = .012;
  const size = () => { W = box.clientWidth; H = box.clientHeight; R.setPixelRatio(ratio); R.setSize(W, H, false); };
  const lens = (x, y, s, w, h) => { const n = NEAR / DIST / s; cam.projectionMatrix.makePerspective(-x * n, (w - x) * n, y * n, -(h - y) * n, NEAR, FAR, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  const draw = () => { const a = aim(); pole.rotation.set(a.pitch + ly * .04, a.yaw + lx * .12, a.roll); lens(a.x, a.y, a.s, W, H); R.render(scene, cam); };
  const loop = (t) => { raf = 0; if (!seen || document.hidden) { last = 0; return; } const gap = last ? Math.min(.05, (t - last) / 1000) : 1 / 60; last = t; const k = 1 - Math.exp(-6 * gap); lx += (mx - lx) * k; ly += (my - ly) * k; flag.step(gap); draw();
    if (gap < .05) { slow = slow * .95 + gap * .05; if (slow > .0225 && ratio > 1) { ratio = Math.max(1, ratio * .8); slow = .012; size(); draw(); } }
    if (!calm) run(); else last = 0; };
  const run = () => { if (!raf && seen) raf = requestAnimationFrame(loop); };
  size(); draw(); box.append(canvas); requestAnimationFrame(() => canvas.classList.add('in'));
  let fail = null; const ro = new ResizeObserver(() => { size(); draw(); run(); }), io = new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; last = 0; run(); }); ro.observe(box); io.observe(box); document.addEventListener('visibilitychange', run);
  canvas.addEventListener('webglcontextlost', () => { seen = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); canvas.remove(); if (fail) fail(); });
  return {
    onfail: (f) => { fail = f; }, redraw: () => { draw(); run(); },
    look: (x, y) => { mx = x; my = y; },
    gust: (x, y, f) => { if (calm) return; const a = aim(), q = flag.size; flag.gust((x - a.x) / a.s + q.wide / 2, -(y - a.y) / a.s - q.tall / 2, f); },
    snap: (px, span) => { const a = aim(); pole.rotation.set(a.pitch, a.yaw, 0); R.setPixelRatio(1); R.setSize(px, px, false); lens(px / 2, px / 2, px / span, px, px); R.render(scene, cam); const u = canvas.toDataURL('image/png'); size(); draw(); return u; },
    info: () => ({ ratio, W, H }),
  };
}
