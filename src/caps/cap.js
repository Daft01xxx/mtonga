import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const UVK = 8, RIDGE = 0.0055;
const LOOK = {
  blue: { text: 'mtonga', cloth: 0x144bc6, lining: 0x1347b8, thread: 0x3a78f4, sheen: 0x6f9cff, sheenK: 0.24, spec: 0.45, bump: 0.48, env: 1.0 },
  black: { text: 'make', cloth: 0x1d1d20, lining: 0x1f1f22, thread: 0x33343a, sheen: 0xa3a5ab, sheenK: 0.30, spec: 0.6, bump: 0.75, env: 1.1 },
};

let twillTex = null;
function twill() {
  if (twillTex) return twillTex;
  const N = 256, R = 8, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a) => ((a % p) + p) % p; return (rnd(m(i), m(j)) * (1 - u) + rnd(m(i + 1), m(j)) * u) * (1 - v) + (rnd(m(i), m(j + 1)) * (1 - u) + rnd(m(i + 1), m(j + 1)) * u) * v; };
  const C = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, w = (vn(u * 14, v * 14, 14) - 0.5) * 0.22 + (vn(u * 5, v * 5, 5) - 0.5) * 0.20;
    const s = u * R - v * R * 0.5 + w, id = ((Math.floor(s) % R) + R) % R;
    const t = v * 30 + id * 0.41 + (vn(u * 9, v * 9, 9) - 0.5) * 0.5, k = t - Math.floor(t);
    const a = s - Math.floor(s) + (k - 0.5) * 0.11, wide = 0.19 + 0.05 * rnd(id, (Math.floor(t) % 30 + 30) % 30), bit = 0.62 + 0.38 * rnd(id + 9, (Math.floor(t) % 30 + 30) % 30);
    const rib = Math.exp(-Math.pow((a - 0.5) / wide, 2)) * (0.50 + 0.50 * Math.sin(Math.PI * Math.min(1, k * 1.08))) * bit;
    const weft = 0.5 + 0.5 * Math.sin((v * 44 + u * 3) * Math.PI * 2), fuzz = vn(u * 80, v * 80, 80) - 0.5;
    H[y * N + x] = rib + weft * 0.10 * (1 - rib) + fuzz * 0.22; C[y * N + x] = 0.66 + 0.60 * rib + fuzz * 0.16 + (vn(u * 7, v * 7, 7) - 0.5) * 0.06;
  }
  const at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.6, dy = (at(x, y + 1) - at(x, y - 1)) * 2.6, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    D[i] = 127.5 - dx / l * 127.5; D[i + 1] = 127.5 - dy / l * 127.5; D[i + 2] = 255 * Math.max(0, Math.min(1, C[y * N + x] * 0.8)); D[i + 3] = 255;
  }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return (twillTex = t);
}
function cloth(color, look, baked) {
  const t = twill().clone(); t.repeat.setScalar(UVK / (RIDGE * 8)); t.channel = baked ? 1 : 0; t.needsUpdate = true;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.93, metalness: 0, specularIntensity: look.spec, sheen: look.sheenK, sheenRoughness: 0.62, sheenColor: look.sheen, normalMap: t, normalScale: new THREE.Vector2(look.bump, look.bump), vertexColors: !baked, side: baked ? THREE.FrontSide : THREE.DoubleSide, envMapIntensity: look.env });
  if (baked) { baked.map.colorSpace = baked.normalMap.colorSpace = THREE.NoColorSpace; baked.map.anisotropy = baked.normalMap.anisotropy = 8; m.map = baked.map; }
  m.onBeforeCompile = (s) => {
    if (baked) s.uniforms.tFold = { value: baked.normalMap };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (baked ? 'uniform sampler2D tFold;' : ''))
      .replace('#include <map_fragment>', (baked ? 'float occ = texture2D(map, vMapUv).g; diffuseColor.rgb *= occ;' : '') + '\nvec4 tw = texture2D(normalMap, vNormalMapUv, -0.55); diffuseColor.rgb *= tw.b * 1.25;')
      .replace('#include <normal_fragment_maps>', 'vec2 nx = (tw.xy * 2.0 - 1.0) * normalScale;' + (baked ? 'nx += (texture2D(tFold, vMapUv).xy * 2.0 - 1.0);' : '') + 'normal = normalize(tbn * vec3(nx, sqrt(max(0.05, 1.0 - dot(nx, nx)))));');
  };
  m.customProgramCacheKey = () => (baked ? 'cap-cloth-baked' : 'cap-cloth');
  return m;
}
export async function loadCap(url) { return new GLTFLoader().loadAsync(url); }
export function makeCap(gltf, kind = 'blue') {
  const look = LOOK[kind] || LOOK.blue, g = gltf.scene.clone(true); g.name = 'cap-' + kind;
  const outer = {}, find = (n) => g.getObjectByName(n), src = find('crown').material;
  const wrap = src.normalMap ? cloth(look.cloth, look, { map: src.map, normalMap: src.normalMap }) : cloth(look.cloth, look, null); if (!src.normalMap) { wrap.vertexColors = false; wrap.normalMap.channel = 1; }
  const inner = cloth(look.lining, look, null);
  const metal = new THREE.MeshStandardMaterial({ color: 0xd9dce2, metalness: 1, roughness: 0.2, vertexColors: true, envMapIntensity: 1.25 });
  const thread = new THREE.MeshStandardMaterial({ color: look.thread, roughness: 0.62, envMapIntensity: look.env });
  const mats = { crown: wrap, brim: wrap, lining: inner, trim: inner, metal, hole: new THREE.MeshBasicMaterial({ color: 0x05060a }), stitches: thread };
  g.traverse((o) => { if (!o.isMesh) return; if (mats[o.name]) o.material = mats[o.name]; });
  for (const t of ['mtonga', 'make']) {
    const o = find('text-' + t); if (!o) continue; o.visible = t === look.text; if (!o.visible) continue;
    const s = o.material; s.map.colorSpace = s.normalMap.colorSpace = THREE.NoColorSpace; s.map.anisotropy = s.normalMap.anisotropy = 8;
    const m = o.material = new THREE.MeshPhysicalMaterial({ color: 0xfafcff, emissive: 0x161a22, roughness: 0.62, sheen: 0.3, sheenRoughness: 0.4, sheenColor: 0xffffff, map: s.map, normalMap: s.normalMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, normalScale: new THREE.Vector2(0.85, -0.85) }); o.renderOrder = 2;
    m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'vec4 tx = texture2D(map, vMapUv); diffuseColor.rgb *= tx.rgb; diffuseColor.a = tx.a;'); }; m.customProgramCacheKey = () => 'cap-text';
  }
  return g;
}
export function lights(scene, renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const e = new THREE.Scene(), box = (w, h, c, k, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 d; void main(){ float y = normalize(d).y; vec3 a = vec3(0.40, 0.43, 0.47), b = vec3(0.34, 0.37, 0.42), c = vec3(1.0, 1.04, 1.10); gl_FragColor = vec4(y < 0.0 ? mix(b, a, min(1.0, -y * 1.8)) : mix(b, c, smoothstep(0.0, 0.85, y)), 1.0); }' })); e.add(sky);
  box(8, 6, 0xffffff, 5.0, [-4, 11, 4]); box(2.4, 9, 0xeaf2ff, 3.6, [-11, 4, -4]); box(2.4, 9, 0xeaf2ff, 4.2, [11, 4, -5]); box(9, 2.4, 0xffffff, 3.0, [0, 6, -11]);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(e, 0.03); pm.dispose(); scene.environment = rt.texture; scene.environmentIntensity = 0.62; e.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  const key = new THREE.DirectionalLight(0xfffdfa, 1.9); key.position.set(-1.7, 4.6, 2.3); const rim = new THREE.DirectionalLight(0xdfeaff, 0.8); rim.position.set(3.4, 2.2, -3.4); scene.add(key, rim, key.target, rim.target);
  return { key, rim, env: rt.texture, dispose() { rt.dispose(); scene.remove(key, rim); } };
}
