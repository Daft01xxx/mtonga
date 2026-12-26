import { Matrix4 } from 'three/src/math/Matrix4.js';
import { VERT, CARD, SOFT } from './shader.js';
import { grain, sheet, ready } from './print.js';
import { LOOKS, paint } from './looks.js';

export const HIGH = .618, THICK = .021, DIST = 3.7, EYE = .34;
const NEAR = .6, FAR = 9, { cos, sin, PI } = Math;
const mesh = () => {
  const ring = [], R = .0625, Q = 14; for (const [cx, cy, a0] of [[.5 - R, .309 - R, 0], [-.5 + R, .309 - R, 1], [-.5 + R, -.309 + R, 2], [.5 - R, -.309 + R, 3]]) for (let i = 0; i <= Q; i++) { const a = (a0 + i / Q) * PI / 2; ring.push([cx, cy, cos(a), sin(a)]); }
  const v = [], idx = [[], [], []], n = ring.length, T = THICK / 2, F = .0062, B = 6;
  for (const s of [1, -1]) { const o = v.length / 6; v.push(0, 0, s * T, 0, 0, s); for (const [x, y, c, d] of ring) v.push(x + c * (R - F), y + d * (R - F), s * T, 0, 0, s); for (let i = 0; i < n; i++) { const a = o + 1 + i, b = o + 1 + (i + 1) % n; idx[s > 0 ? 0 : 1].push(o, s > 0 ? a : b, s > 0 ? b : a); } }
  const rows = []; for (let k = 0; k <= B; k++) { const a = k / B * PI / 2; rows.push([R - F + sin(a) * F, T - F + cos(a) * F, a]); } for (let k = B; k >= 0; k--) { const a = k / B * PI / 2; rows.push([R - F + sin(a) * F, -T + F - cos(a) * F, PI - a]); }
  const o = v.length / 6; for (const [r, z, a] of rows) for (const [x, y, c, d] of ring) v.push(x + c * r, y + d * r, z, c * sin(a), d * sin(a), cos(a));
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = o + k * n + i, b = o + k * n + j; idx[2].push(a, a + n, b, b, a + n, b + n); }
  return { v: new Float32Array(v), i: new Uint16Array(idx.flat()), at: [0, idx[0].length, idx[0].length + idx[1].length, idx.flat().length] };
};

export function scene(canvas, wake) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile'), ani = gl.getExtension('EXT_texture_filter_anisotropic');
  const program = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); return { p, u: {} }; };
  const link = (q) => { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { const m = gl.getAttachedShaders(q.p).map((s) => gl.getShaderInfoLog(s)).join('\n'); throw new Error(`card3d: ${m}`); } for (let i = 0, n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(q.p, i); q.u[name.replace('[0]', '')] = gl.getUniformLocation(q.p, name); } };
  const card = program(CARD), soft = program(SOFT);
  const geo = mesh(), vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, geo.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.i, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const tex = (wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const [gn, ga] = grain(), dust = tex(gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gn, gn, 0, gl.RGBA, gl.UNSIGNED_BYTE, ga); gl.generateMipmap(gl.TEXTURE_2D);
  const sheets = new Map(); let what = {}, W = 1, H = 1, unit = 1, cx = 0, cy = 0, texW = 1536; const P = new Matrix4(), I = new Matrix4(), m = new Matrix4();
  const load = (s, c3) => { const w = c3 && c3.id !== undefined ? { id: c3.id, nick: c3.nick, sum: c3.sum } : { id: what.id, nick: what.nick, sum: what.sum }, key = s + JSON.stringify(w); let t = sheets.get(key); if (t) { sheets.delete(key); sheets.set(key, t); return t; }
    const c = sheet(!!s, texW, w); if (sheets.size > 3) { const [k, x] = sheets.entries().next().value; sheets.delete(k); t = x; } else t = tex(gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); sheets.set(key, t); return t; };
  const none = tex(gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.generateMipmap(gl.TEXTURE_2D);
  const faces = new Map(), FADE = 320; const bring = (url, f) => { f.bad = 0; f.n++; const i = new Image(); i.decoding = 'async'; i.src = url; f.ready = i.decode().then(() => { if (f.gone || gl.isContextLost()) return; f.t = tex(gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); f.at = performance.now(); wake(); }, () => { f.bad = performance.now(); }); };
  const skin = (url) => { if (!url) return null; let f = faces.get(url); if (f) { faces.delete(url); faces.set(url, f); if (f.bad && f.n < 3 && performance.now() - f.bad > 15e3) bring(url, f); return f; }
    f = { t: null, at: 0, bad: 0, n: 0 }; faces.set(url, f); bring(url, f); if (faces.size > 4) { const [k, x] = faces.entries().next().value; faces.delete(k); if (x.t) gl.deleteTexture(x.t); x.gone = true; } return f; };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);

  const spot = (mat, tint, size, mode, sx, sy) => { gl.useProgram(soft.p); const u = soft.u; gl.uniformMatrix4fv(u.P, false, P.elements); gl.uniformMatrix4fv(u.M, false, mat.elements); gl.uniform4fv(u.tint, tint); gl.uniform4f(u.size, size, 1, 0, 0); gl.uniform1f(u.mode, mode); gl.bindVertexArray(quad); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.CULL_FACE); };
  return {
    gl,
    async prepare(print, px) { texW = px > 720 ? 2048 : 1536; what = print; await ready(); if (par) for (let i = 0; i < 900 && !gl.isContextLost() && !(gl.getProgramParameter(card.p, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(soft.p, par.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, i < 30 ? 8 : 24)); if (gl.isContextLost()) throw new Error('card3d: контекст потерян'); link(card); link(soft);
      { const f = skin(print.face); if (f) { await Promise.race([f.ready, new Promise((r) => setTimeout(r, 900))]); if (f.t) f.at = -FADE; } } canvas.width = canvas.height = 1; for (const q of [soft, card]) { gl.useProgram(q.p); gl.bindVertexArray(q === soft ? quad : vao); if (q === soft) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); else gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); gl.flush(); await new Promise((r) => setTimeout(r, 20)); } if (gl.isContextLost()) throw new Error('card3d: контекст потерян'); load(0); },
    worn() { const f = skin(what.face); return !f ? '' : f.t ? 'on' : f.bad ? 'bad' : 'wait'; }, ready(ms) { const f = skin(what.face); if (!f || f.t) return Promise.resolve(); if (f.bad) bring(what.face, f); return Promise.race([f.ready, new Promise((r) => setTimeout(r, ms))]); },
    print(p) { what = p; load(0); skin(p.face); }, warm: () => load(1),
    size(w, h, ratio, s, x, y) { const a = Math.round(w * ratio), b = Math.round(h * ratio); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } W = w; H = h; unit = s; cx = x; cy = y; const k = NEAR / DIST / s, e = EYE * s; P.makePerspective(-cx * k, (W - cx) * k, (cy - e) * k, -(H - cy + e) * k, NEAR, FAR); I.makeTranslation(0, -EYE, -DIST); P.multiply(I); },
    draw(list, whole) {
      let more = false;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.DEPTH_TEST); for (const c of list) if (c.floor && c.alpha > .01) { const f = c.floor, L = 1 + f.lift * 5; m.makeRotationY(f.yaw); I.makeRotationX(-PI / 2); m.multiply(I); m.setPosition(f.x, f.y, f.z); spot(m, [.012, .05, .17, .27 * c.alpha / (1 + f.lift * 2.4)], L, 0); }
      gl.enable(gl.DEPTH_TEST);
      for (const c of list) { if (c.alpha <= .01) continue; const e = c.m.elements, k = LOOKS[c.card.base], a = paint(c.card), b = c.to ? paint(c.to) : a;
        if (c.halo > .01) { gl.disable(gl.DEPTH_TEST); spot(c.m, [...c.haloTint, c.halo * c.alpha], 1, 1); gl.enable(gl.DEPTH_TEST); }
        gl.useProgram(card.p); const u = card.u; gl.uniformMatrix4fv(u.P, false, P.elements); gl.uniformMatrix4fv(u.M, false, e); gl.uniform3f(u.eye, 0, EYE, DIST); gl.uniform3fv(u.A, a.col.flat()); gl.uniform3fv(u.B, b.col.flat()); gl.uniform1fv(u.am, a.amt); gl.uniform1fv(u.bm, b.amt); gl.uniform1fv(u.gm, [a.metal, b.metal]); gl.uniform3fv(u.pen, k.ink); gl.uniform3fv(u.rim, k.rim); gl.uniform4fv(u.mat, k.mat); gl.uniform4fv(u.fx, k.fx); gl.uniform3fv(u.hot, c.hot || [1, .8, .5]); gl.uniform4f(u.wave, c.wave || 0, c.heat || 0, 0, c.sz || 0); gl.uniform1f(u.seam, c.seam || 0); gl.uniform1f(u.amb, k.amb); gl.uniform2f(u.life, c.dim ?? 1, c.alpha);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dust); gl.uniform1i(u.grain, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.ink, 0); gl.bindVertexArray(vao);
        const f = skin(c.card.id !== undefined ? c.card.face : what.face), on = f && f.t ? whole ? 1 : Math.min(1, (performance.now() - f.at) / FADE) : 0; if (f && f.t && on < 1) more = true; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, on ? f.t : none); gl.uniform1i(u.face, 2); gl.uniform1f(u.pic, on * on * (3 - 2 * on)); gl.activeTexture(gl.TEXTURE0);
        const vx = -e[12], vy = EYE - e[13], vz = DIST - e[14], face = (vx * e[8] + vy * e[9] + vz * e[10]) > 0 ? 0 : 1; gl.bindTexture(gl.TEXTURE_2D, load(face, c.card));
        for (const s of [face, 2]) { gl.uniform1i(u.side, s); gl.drawElements(gl.TRIANGLES, geo.at[s + 1] - geo.at[s], gl.UNSIGNED_SHORT, geo.at[s] * 2); } }
      return more;
    },
    free() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
