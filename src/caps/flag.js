import * as T from 'three';

const NX = 54, NY = 36, WIDE = 1.5, TALL = 1.02, R = .026, SLEEVE = R + .007;
const GEM = 'M7.1 3.4h9.8c.6 0 1.1.2 1.5.7l3.7 4.5c.6.7.6 1.7.1 2.4l-8.600 9.800a2 2 0 0 1-3 0L2 11c-.6-.7-.5-1.700 0-2.400l3.700-4.500c.3-.5.900-.7 1.400-.7Z';

function cloth() {
  const W = 1536, H = Math.round(W * TALL / WIDE), mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [pic, g] = mk(), [up, h] = mk(), gem = new Path2D(GEM), k = H * .56 / 20;
  const put = (c, f) => { c.save(); c.translate(W * .5, H * .5); c.rotate(-.2); c.scale(k, k); c.translate(-12, -12.2); f(); c.restore(); };
  g.fillStyle = '#f6f8fc'; g.fillRect(0, 0, W, H); h.fillStyle = '#707070'; h.fillRect(0, 0, W, H);
  const hem = 30; h.fillStyle = '#8c8c8c'; h.fillRect(0, 0, W, hem); h.fillRect(0, H - hem, W, hem); h.fillRect(W - hem * 1.3, 0, hem * 1.3, H);
  for (const [c, on, a] of [[g, '#c9d3e3', 1], [h, '#4a4a4a', 1]]) { c.strokeStyle = on; c.globalAlpha = a; c.lineWidth = 2.6; c.setLineDash([11, 5]); for (const d of [hem - 7, hem - 15]) { c.beginPath(); c.moveTo(0, d); c.lineTo(W - d * 1.3, d); c.lineTo(W - d * 1.3, H - d); c.lineTo(0, H - d); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1; }
  put(g, () => { const f = g.createLinearGradient(6, 3, 14, 21); f.addColorStop(0, '#3fbcff'); f.addColorStop(1, '#0a93f6'); g.fillStyle = f; g.fill(gem); g.save(); g.clip(gem); g.fillStyle = '#7fd4ff'; g.fillRect(0, 0, 24, 9.5); g.fillStyle = '#b4e6ff'; g.beginPath(); g.moveTo(7.6, 9.5); g.lineTo(9.6, 3); g.lineTo(14.4, 3); g.lineTo(16.4, 9.5); g.fill(); g.fillStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.moveTo(7.6, 9.5); g.lineTo(16.4, 9.5); g.lineTo(12, 21.4); g.fill(); g.restore(); g.lineWidth = .62; g.lineJoin = 'round'; g.strokeStyle = '#1b86ea'; g.stroke(gem); });
  put(h, () => { h.fillStyle = '#9c9c9c'; h.fill(gem); h.lineWidth = .16; h.strokeStyle = '#6a6a6a'; h.beginPath(); h.moveTo(1.8, 9.5); h.lineTo(22.2, 9.5); h.moveTo(9.6, 3.4); h.lineTo(7.6, 9.5); h.lineTo(12, 21); h.lineTo(16.4, 9.5); h.lineTo(14.4, 3.4); h.stroke(); h.lineWidth = .62; h.lineJoin = 'round'; h.strokeStyle = '#d8d8d8'; h.stroke(gem); });
  put(g, () => { g.lineWidth = .62; g.setLineDash([.09, .09]); g.strokeStyle = 'rgba(3,60,140,.35)'; g.stroke(gem); g.setLineDash([]); });
  put(h, () => { h.lineWidth = .62; h.setLineDash([.09, .09]); h.strokeStyle = 'rgba(0,0,0,.35)'; h.stroke(gem); h.setLineDash([]); });
  const a = h.getImageData(0, 0, W, H).data, L = new Float32Array(W * H); for (let i = 0; i < L.length; i++) { const x = i % W, y = (i / W) | 0; L[i] = a[i * 4] / 255 * 5 + ((x ^ y) & 2 ? .10 : 0) + (((x >> 1) + (y >> 1)) & 1 ? .16 : 0); }
  const n = h.createImageData(W, H), o = n.data; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const l = L[x ? i - 1 : i], r = L[x < W - 1 ? i + 1 : i], t = L[y ? i - W : i], b = L[y < H - 1 ? i + W : i], dx = (l - r) * .9, dy = (b - t) * .9, q = 1 / Math.sqrt(dx * dx + dy * dy + 1); o[i * 4] = (dx * q * .5 + .5) * 255; o[i * 4 + 1] = (dy * q * .5 + .5) * 255; o[i * 4 + 2] = (q * .5 + .5) * 255; o[i * 4 + 3] = 255; }
  h.putImageData(n, 0, 0);
  const tex = (c, s) => { const t = new T.CanvasTexture(c); if (s) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(pic, true), normalMap: tex(up) };
}

export function makeFlag({ calm = false } = {}) {
  const all = new T.Group(), n = NX * NY, P = new Float32Array(n * 3), N = new Float32Array(n * 3), dx = WIDE / (NX - 1), dy = TALL / (NY - 1);
  const uv = new Float32Array(n * 2), shade = new Float32Array(n * 3), idx = [];
  for (let j = 0, i = 0; j < NY; j++) for (let k = 0; k < NX; k++, i++) {
    const u = k / (NX - 1), v = j / (NY - 1); P[i * 3] = SLEEVE * .4 + k * dx * .94; P[i * 3 + 1] = -j * dy - u * u * .05; P[i * 3 + 2] = -SLEEVE * .5 + Math.sin(u * 7.5 + v * .9) * .10 * u ** .7; uv[i * 2] = u; uv[i * 2 + 1] = 1 - v;
    if (k < NX - 1 && j < NY - 1) idx.push(i, i + NX, i + 1, i + 1, i + NX, i + NX + 1);
  }

  const geo = new T.BufferGeometry(); geo.setIndex(idx); const pos = new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage), nor = new T.BufferAttribute(N, 3).setUsage(T.DynamicDrawUsage), col = new T.BufferAttribute(shade, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('color', col); geo.boundingSphere = new T.Sphere(new T.Vector3(WIDE / 2, -TALL / 2, 0), 1.3);
  const { map, normalMap } = cloth(), mat = new T.MeshPhysicalMaterial({ map, normalMap, normalScale: new T.Vector2(.55, .55), roughness: .82, side: T.DoubleSide, vertexColors: true, sheen: .35, sheenRoughness: .6, sheenColor: new T.Color('#dbe8ff') });
  mat.onBeforeCompile = (m) => { m.fragmentShader = m.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) reflectedLight.directDiffuse += material.diffuseColor * RECIPROCAL_PI * directionalLights[i].color * max(0., dot(-geometryNormal, directionalLights[i].direction)) * .38;
    #endif`); };
  const sheet = new T.Mesh(geo, mat); sheet.frustumCulled = false; all.add(sheet);

  const red = new T.MeshPhysicalMaterial({ color: '#c4161c', roughness: .34, clearcoat: .7, clearcoatRoughness: .18 }), part = (g, m, y) => { const q = new T.Mesh(g, m); q.position.y = y; all.add(q); return q; };
  part(new T.CylinderGeometry(R, R, 6, 40), red, -2.94); part(new T.SphereGeometry(.062, 48, 32), red, .125); part(new T.CylinderGeometry(R * 1.45, R * 1.45, .016, 40), red, .066); part(new T.CylinderGeometry(R * 1.25, R * 1.45, .012, 40), red, .052);
  const sleeveMat = new T.MeshPhysicalMaterial({ color: '#f1f4f9', roughness: .85, sheen: .3 }); part(new T.CylinderGeometry(SLEEVE, SLEEVE, TALL, 40, 1), sleeveMat, -TALL / 2);

  let t = 3; const { sin, cos, exp, sqrt, max, min } = Math, hits = [], Z = new Float32Array(NX);
  function pose() {
    const gust = 1 + .16 * sin(t * .53) + .10 * sin(t * 1.27 + 1), a = .098 * gust, sway = .05 * sin(t * .71);
    for (let j = 0, i = 0; j < NY; j++) {
      const v = j * dy;
      for (let k = 0; k < NX; k++) {
        const s = k * dx, u = k / (NX - 1), g = u ** .7 * (1 - .22 * u), p1 = s * 8.6 - t * 5.2 - v * 1.9 + .5 * sin(t * .41), p2 = s * 14.5 - t * 7.3 + v * 3.1 + 1.4 * sin(t * .29), p3 = s * 4.1 - t * 2.9 + v * 2.4;
        let z = a * g * (sin(p1) + .24 * sin(2 * p1 + .7) + .26 * u * sin(p2) + .55 * sin(p3)) + sway * u;
        for (const q of hits) { const r = (s - q.x) ** 2 + (v + q.y) ** 2; z += q.f * u ** .5 * exp(-r * 7 - q.age * 2.2) * cos(sqrt(r) * 15 - q.age * 10); }
        Z[k] = z;
      }
      let x = 0; for (let k = 0; k < NX; k++, i++) {
        const u = k / (NX - 1); if (k) { const m = min(.93, Math.abs(Z[k] - Z[k - 1]) / dx); x += dx * sqrt(1 - m * m); }
        P[i * 3] = x; P[i * 3 + 1] = -v - .045 * u * u + u * (.036 * sin(u * 7.4 - t * 5.2 - v * 1.2 + 1.1) + .018 * sin(t * .9)); P[i * 3 + 2] = Z[k];
      }
    }
  }
  function normals() {
    for (let j = 0, i = 0; j < NY; j++) for (let k = 0; k < NX; k++, i++) {
      const l = (k ? i - 1 : i) * 3, r = (k < NX - 1 ? i + 1 : i) * 3, u = (j ? i - NX : i) * 3, w = (j < NY - 1 ? i + NX : i) * 3;
      const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[w], by = P[u + 1] - P[w + 1], bz = P[u + 2] - P[w + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = 1 / (Math.sqrt(x * x + y * y + z * z) || 1), q = i * 3; N[q] = x * m; N[q + 1] = y * m; N[q + 2] = z * m;
    }
  }
  const dark = new Float32Array(n), soft = new Float32Array(n);
  function folds() {
    const w = 4; for (let j = 0, i = 0; j < NY; j++) for (let k = 0; k < NX; k++, i++) {
      const l = (i - Math.min(k, w)) * 3, r = (i + Math.min(NX - 1 - k, w)) * 3, u = (i - Math.min(j, w) * NX) * 3, d2 = (i + Math.min(NY - 1 - j, w) * NX) * 3, q = i * 3;
      const e = ((P[l] + P[r] + P[u] + P[d2]) / 4 - P[q]) * N[q] + ((P[l + 1] + P[r + 1] + P[u + 1] + P[d2 + 1]) / 4 - P[q + 1]) * N[q + 1] + ((P[l + 2] + P[r + 2] + P[u + 2] + P[d2 + 2]) / 4 - P[q + 2]) * N[q + 2];
      dark[i] = Math.max(.52, Math.min(1, 1.02 - Math.max(0, e) * 13)) * (.84 + .16 * Math.min(1, k / 5));
    }
    for (const [from, to, d] of [[dark, soft, 1], [soft, dark, NX], [dark, soft, 1], [soft, dark, NX]]) for (let j = 0, i = 0; j < NY; j++) for (let k = 0; k < NX; k++, i++) { const lo = d === 1 ? k > 0 : j > 0, hi = d === 1 ? k < NX - 1 : j < NY - 1; to[i] = (from[lo ? i - d : i] + from[i] * 2 + from[hi ? i + d : i]) / 4; }
    for (let i = 0, q = 0; i < n; i++, q += 3) { const c = dark[i]; shade[q] = c * (.90 + .10 * c); shade[q + 1] = c * (.95 + .05 * c); shade[q + 2] = Math.min(1, c * 1.01); }
  }
  const show = () => { normals(); folds(); pos.needsUpdate = nor.needsUpdate = col.needsUpdate = true; };
  pose(); show();
  return {
    all, sheet, size: { wide: WIDE, tall: TALL, ball: .19 },
    step(dt) { if (calm) return; t += dt; for (const q of hits) q.age += dt; while (hits.length && hits[0].age > 2) hits.shift(); pose(); show(); },
    gust(x, y, f) { const q = hits[hits.length - 1]; if (q && q.age < .12) return; if (hits.length > 5) hits.shift(); hits.push({ x, y, f: f * .012, age: 0 }); },
  };
}
