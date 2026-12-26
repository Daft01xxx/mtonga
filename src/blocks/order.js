(() => {
  const { $, $$, en, on, pick, isRu, loc, num, data, api, copy, toast, calm, nap } = M, box = $('#order'); if (!box) return;
  en({ odH1: 'Order a MTONGA cap', odBlue: 'Blue', odBlack: 'Black', odCap: 'MTONGA cap', odNext: 'Next', odWhere: 'Where to ship', odLand: 'Country', odElse: 'We ship to other countries through the bot.', odBot: 'Message the bot', odAddr: 'City and CDEK pickup point', odName: 'Full name', odPhone: 'Phone', odConnect: 'Connect wallet', odNick: 'Handle in Latin letters', odPlastic: 'Put my card in the parcel', odIssue: 'Issue your card and we’ll put it in the parcel', odShip: 'Delivery', odOff: 'Holder discount', odPay: 'To payment', odBack: 'Back', odTime: 'to pay', odWallet: 'Pay from wallet', odSelf: 'Or send it yourself', odMemo: 'Comment, we can’t match the transfer without it', odMemo2: 'Comment', odSum: 'Amount', odTo: 'Address', odTon: 'Open wallet app', odCancel: 'Cancel order', odAll: 'Reveal them all', odTrack: 'Tracking number', odTg: 'Message me on Telegram', odMine: 'My orders', odRest: 'Left to pay', odHold: 'Hold the picture to save it', odClose: 'Close', odScan: 'Point the phone with your wallet at it. The address, amount and comment fill in by themselves.' });

  const Slot = (root, { pull = () => {}, calm = false } = {}) => {
    const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
    const q = (s) => root.querySelector(s), body = q('.sl-m'), cv = q('.sl-reels'), arm = q('.sl-arm'), strip = q('.sl-lever img'), out = q('.sl-out');

    let AC = null, bus = null, noise = null, mute = false; try { mute = localStorage.getItem('mt_mute') === '1'; } catch (_) { }
    const wake = () => { if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
      try { AC = new K(); const c = AC.createDynamicsCompressor(); c.threshold.value = -16; bus = AC.createGain(); bus.gain.value = mute ? 0 : .55; bus.connect(c); c.connect(AC.destination); const b = AC.createBuffer(1, AC.sampleRate * .3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; AC.resume().catch(() => {}); } catch (_) { AC = null; } };
    const env = (v, len, at = 0) => { const g = AC.createGain(), t = AC.currentTime + at; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(bus); return [g, t]; };
    const hiss = (f, res, v, len, at = 0) => { if (!AC || mute) return; const [g, t] = env(v, len, at), s = AC.createBufferSource(), b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = res; s.buffer = noise; s.connect(b); b.connect(g); s.start(t, Math.random() * .2, len + .02); };
    const tone = (f, f2, v, len, at = 0, type = 'sine') => { if (!AC || mute) return; const [g, t] = env(v, len, at), o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len * .7); o.connect(g); o.start(t); o.stop(t + len + .02); };
    const bell = (f, v, at = 0) => { tone(f, f, v, 1.1, at); tone(f * 2.76, f * 2.76, v * .35, .5, at); tone(f * 5.4, f * 5.4, v * .14, .22, at); };
    const S = { tick: (v, hi) => hiss(hi ? 3200 : 2300, 4, v, .024), ratchet: () => hiss(1500, 6, .35, .03), clunk: () => { tone(170, 62, .5, .14); hiss(700, 1, .5, .07); }, stop: (n) => { tone(150 - n * 14, 48, .8, .2); hiss(1200, .8, .55, .06); bell([784, 988, 1319][n], .1 + n * .03, .01); }, win: () => [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, .15, .1 + i * .1)) };
    const buzz = (p) => { try { if (!mute && navigator.vibrate) navigator.vibrate(p); } catch (_) { } };

    const WW = 2.62, WH = 1.36, R = .86, PITCH = 46 * Math.PI / 180, ARC = R * PITCH, RW = (WW - .15) / 3, GEM = 10;
    const ROLL = [[GEM, 3, 0, 5, 2, 4, 1], [GEM, 7, 2, 9, 4, 0, 6, 3, 8, 1, 5], [GEM, 1, 8, 5, 0, 7, 3, 9, 2, 6, 4]];
    const INKS = [[.024, .071, .169], [.039, .361, 1]];
    const P = [0, 0, 0], B = [0, 0, 0], LIT = [0, 0, 0];
    const cell = (c, i) => { const s = c.canvas.width; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s); c.setTransform(s / RW, 0, 0, s / ARC, s / 2, s / 2);
      if (i < GEM) { c.font = '800 .8px Onest,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; const m = c.measureText(String(i)); c.font = `800 ${.8 * .585 / (m.actualBoundingBoxAscent || .56)}px Onest,system-ui,sans-serif`; const n = c.measureText(String(i)); c.fillText(String(i), 0, (n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2); return; }
      const k = .3, O = [[-.56, -.62], [.56, -.62], [1, -.1], [0, 1], [-1, -.1]], I = [[-.42, -.1], [.42, -.1]], T = [[-.3, -.62], [.3, -.62]], f = (col, ...p) => { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x * k, (y - .15) * k)); c.closePath(); c.fillStyle = c.strokeStyle = col; c.lineWidth = .012; c.lineJoin = 'round'; c.fill(); c.stroke(); };
      c.beginPath(); O.forEach(([x, y]) => c.lineTo(x * k, (y - .15) * k)); c.closePath(); c.lineJoin = 'round'; c.lineWidth = .07; c.strokeStyle = '#0a5cff'; c.stroke();
      f('#5cb8ff', O[0], O[4], I[0], T[0]); f('#bfe4ff', T[0], I[0], I[1], T[1]); f('#7cc8ff', T[1], I[1], O[2], O[1]); f('#2f96ff', O[4], O[3], I[0]); f('#4aa9ff', I[0], O[3], I[1]); f('#1c7cf0', I[1], O[3], O[2]); };
    let paint = () => {}, W = 0, H = 0;
    const VS = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p,0,1);}';
    const FS = `#version 300 es
  precision highp float;precision highp sampler2DArray;in vec2 v;out vec4 o;uniform sampler2DArray t;uniform vec3 pos,blur,lit;uniform int roll[33];uniform ivec3 len;uniform vec3 ink0,ink1;
  const float R=${R},ARC=${PITCH.toFixed(6)},RW=${RW.toFixed(6)};
  void main(){
    vec2 s=v*vec2(${WW / 2},${WH / 2});
    vec2 e=vec2(1.37,16.84),d=vec2(s.y-1.37,-16.14);float a=dot(d,d),b=dot(e,d),c=dot(e,e)-R*R,D=b*b-a*c;if(D<0.){o=vec4(0);return;}
    float k=(-b-sqrt(D))/a;vec2 h=e+d*k;float f=atan(h.x,h.y),x=s.x*k,sh=pow(abs(h.x)/R,3.2);
    int r=x<-RW*.5-.02?0:x>RW*.5+.02?2:1;float u=(x-float(r-1)*(RW+.045))/RW+.5,z=pos[r]+f/ARC;
    vec2 gx=vec2(dFdx(u),dFdx(f)/ARC),gy=vec2(dFdy(u),dFdy(f)/ARC);if(abs(gx.x)>.05)gx.x=0.;
    vec4 q=vec4(0);float w=blur[r];int N=w<.012?1:12;
    if(u>.0&&u<1.)for(int i=0;i<N;i++){float y=z+(N==1?0.:(float(i)/11.-.5)*w),n=floor(y+.5);int m=int(mod(n,float(len[r]))),g=roll[r*11+m];vec4 c=textureGrad(t,vec3(u,.5-(y-n),float(g)),gx,gy*vec2(1,-1));if(g<10)c.rgb=mix(ink0,ink1,abs(n-pos[r])<.5?lit[r]:0.)*c.a;q+=c;}
    q/=float(N);q.rgb*=1.-sh*.35;
    float a2=clamp(sh*.62+smoothstep(.5,.68,s.y)*.34,0.,.86);vec3 dk=vec3(.02,.05,.13);
    o=vec4(dk*a2+q.rgb*(1.-a2),a2+q.a*(1.-a2));
  }`;
    const webgl = () => {
      const g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); if (!g) return false;
      const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
      let U = {}, dead = false;
      const build = () => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
        U = {}; for (const n of ['pos', 'blur', 'lit', 'roll', 'len', 'ink0', 'ink1']) U[n] = g.getUniformLocation(p, n); g.uniform1iv(U.roll, ROLL.flatMap((r) => [...r, ...Array(11 - r.length).fill(0)])); g.uniform3iv(U.len, ROLL.map((r) => r.length)); g.uniform3fv(U.ink0, INKS[0]); g.uniform3fv(U.ink1, INKS[1]); glyphs(); };
      const glyphs = () => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = c.canvas.height = 256; g.bindTexture(g.TEXTURE_2D_ARRAY, g.createTexture()); g.texStorage3D(g.TEXTURE_2D_ARRAY, 8, g.RGBA8, 256, 256, 11); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (let i = 0; i < 11; i++) { cell(c, i); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, g.RGBA, g.UNSIGNED_BYTE, c.canvas); } g.generateMipmap(g.TEXTURE_2D_ARRAY); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D_ARRAY, k, v); };
      build(); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; }); cv.addEventListener('webglcontextrestored', () => { dead = false; build(); paint(); });
      paint = () => { if (dead || !W) return; g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform3fv(U.pos, P.map((p, i) => p % ROLL[i].length)); g.uniform3fv(U.blur, B); g.uniform3fv(U.lit, LIT); g.drawArrays(g.TRIANGLES, 0, 3); };
      paint.fonts = glyphs; return true;
    };
    const plain = () => { const c = cv.getContext('2d'), cells = Array.from({ length: 11 }, (_, i) => { const x = document.createElement('canvas').getContext('2d'); x.canvas.width = x.canvas.height = 192; cell(x, i); if (i < GEM) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#06122b'; x.fillRect(0, 0, 192, 192); x.globalCompositeOperation = 'source-over'; } return x.canvas; });
      paint = () => { c.clearRect(0, 0, W, H); const u = W / WW; for (let r = 0; r < 3; r++) { const n = Math.round(P[r]), L = ROLL[r].length; for (let i = n - 2; i <= n + 2; i++) { const a = (i - P[r]) * PITCH; if (Math.abs(a) > 1.4) continue; const h = ARC * Math.cos(a) * u, x = W / 2 + ((r - 1) * (RW + .045) - RW / 2) * u; c.globalAlpha = Math.max(0, Math.cos(a)) * (1 - Math.min(.6, B[r])); c.drawImage(cells[ROLL[r][((i % L) + L) % L]], x, H / 2 - R * Math.sin(a) * u - h / 2, RW * u, h); } } }; };
    const size = () => { const r = cv.clientWidth, d = Math.min(3, devicePixelRatio || 1), w = Math.round(r * d), h = Math.round(w * WH / WW); if (!w || w === W) return; W = cv.width = w; H = cv.height = h; paint(); };
    try { if (!webgl()) plain(); } catch (e) { console.warn('барабан без WebGL', e); const n = cv.cloneNode(); cv.replaceWith(n); }
    new ResizeObserver(size).observe(cv); size();
    if (document.fonts) document.fonts.load('800 40px Onest', '0123456789').then(() => { if (paint.fonts) { paint.fonts(); paint(); } }).catch(() => {});

    const N = 16; let pos = 0, gen = 0, busy = false, going = false, raf = 0, drag = null, off = false;
    const lever = (u) => { const f = Math.round(clamp(u, 0, 1) * (N - 1)); if (f === lever.f) return; if (drag && f > (lever.f || 0) && f % 2) S.ratchet(); lever.f = f; strip.style.transform = `translateX(${-f * 100 / N}%)`; };
    const swing = (to, ms, ease, done) => { cancelAnimationFrame(raf); const from = pos, t0 = performance.now(); const go = (t) => { const k = clamp((t - t0) / ms, 0, 1); pos = from + (to - from) * ease(k); lever(pos); if (k < 1) raf = requestAnimationFrame(go); else if (done) done(); }; raf = requestAnimationFrame(go); };
    const back = () => swing(0, 520, (k) => { const s = 1.9; k -= 1; return 1 + k * k * ((s + 1) * k + s); });
    const nudge = () => { if (!busy && !going && !off && !drag && !calm) swing(.3, 240, (k) => 1 - (1 - k) ** 3, back); };
    const fire = () => { going = false; if (busy || off) return; S.clunk(); buzz(18); jolt(2.5, 160); pull(); };
    const yank = () => { if (busy || going || off || drag) return; going = true; wake(); swing(1, 210, (k) => k * k, () => { fire(); setTimeout(back, 70); }); };
    arm.addEventListener('pointerdown', (e) => { if (busy || going || off || e.button) return; wake(); drag = { id: e.pointerId, y: e.clientY, moved: 0, h: arm.clientHeight * .52 }; try { arm.setPointerCapture(e.pointerId); } catch (_) { } });
    arm.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(d)); cancelAnimationFrame(raf); pos = clamp(d / drag.h, 0, 1); lever(pos); });
    const let_go = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (e.type === 'pointercancel') return back(); if (d.moved < 8) return yank(); if (pos > .55) { going = true; swing(1, 70, (k) => k, () => { fire(); back(); }); } else back(); };
    arm.addEventListener('pointerup', let_go); arm.addEventListener('pointercancel', let_go); arm.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); yank(); } });

    const jolt = (a, ms) => { if (calm || !body.animate) return; body.animate([0, 1, -.7, .45, -.25, .1, 0].map((k, i) => ({ transform: `translate(${(i % 2 ? .5 : -.4) * a * k}px,${a * k}px) rotate(${.06 * a * k}deg)` })), { duration: ms, easing: 'linear' }); };

    const spin = (number, { fast = false } = {}) => new Promise((done) => {
      const id = ++gen, D = String(number).padStart(3, '0').split('').map(Number), want = D.map((d, i) => ROLL[i].indexOf(d)); busy = true; root.dataset.on = 'run';
      if (calm) { want.forEach((w, i) => { P[i] = w; LIT[i] = 1; B[i] = 0; }); paint(); busy = false; root.dataset.on = 'win'; return done(true); }
      const V0 = 25, TA = .36, VE = 7, VC = .34, G = 24, REST = .56, K = 2.8, OM = TAU * 4.4, Z = 9.5;
      const T = fast ? [[.72, .34], [1.02, .34], [1.36, 1.25]] : [[1.15, .42], [1.72, .42], [2.35, 2.35]];
      const reel = T.map(([L, d], i) => { const from = ((P[i] % ROLL[i].length) + ROLL[i].length) % ROLL[i].length, late = i === 2, len = ROLL[i].length;
        const k = late ? L - TA / 2 + d / K : L - TA / 2 + d / 2, plus = late ? VC * d + REST : VE * d / 2; let n = Math.round(k * V0 + plus); n += ((((want[i] - from - n) % len) + len) % len); if (n - (k * V0 + plus) > len / 2) n -= len; return { from, L, d, late, n, V: (n - plus) / k, end: from + n, hit: false, last: 0, prev: from }; });
      const fall = (-VC + Math.sqrt(VC * VC + 2 * G * (REST - VC * .2))) / G, vHit = VC + G * fall;
      const at = (r, t) => {
        let x; if (t < 0) x = 0; else if (t < TA) x = r.V * t * t / (2 * TA) - (t < .22 ? .26 * Math.sin(Math.PI * t / .22) ** 2 : 0); else if (t < r.L) x = r.V * (t - TA / 2);
        else { const s = t - r.L, x0 = r.V * (r.L - TA / 2); if (!r.late) { if (s < r.d) x = x0 + r.V * s - (r.V - VE) * s * s / (2 * r.d); else { const w = s - r.d; r.land = true; x = r.n + VE / OM * Math.exp(-Z * w) * Math.sin(OM * w); } }
          else if (s < r.d) { const u = s / r.d; x = x0 + r.V * r.d / K * (1 - (1 - u) ** K) + VC * s; const a = .78 * smooth(.3, .62, u) * (1 - smooth(.8, 1, u)), y = r.from + x; x -= a * Math.sin(TAU * y) / TAU; }
          else { const w = s - r.d, h = .2; if (w < h) x = r.n - REST + VC * w; else if (w < h + fall) { const f = w - h; x = r.n - REST + VC * h + VC * f + G * f * f / 2; } else { const f = w - h - fall; r.land = true; x = r.n + vHit / OM * Math.exp(-Z * f) * Math.sin(OM * f); } } }
        return r.from + x; };
      const t0 = performance.now(), DELAY = .06; let lastTick = 0, wasT = t0;
      const go = (now) => {
        if (id !== gen) return done(false);
        const dt = Math.max(1, now - wasT); wasT = now; let all = true;
        reel.forEach((r, i) => { const t = (now - t0) / 1000 - i * DELAY, p = at(r, t); B[i] = clamp(Math.abs(p - r.prev) * .62 * Math.min(1, 17 / dt), 0, 1.1); r.prev = p; P[i] = p;
          if (t < .1) LIT[i] = Math.max(0, LIT[i] - dt / 90);
          const n = Math.floor(p + .5); if (n !== r.last && !r.land) { r.last = n; const slow = r.late && t > r.L + r.d * .32; if (slow || now - lastTick > 34) { lastTick = now; S.tick(slow ? .5 : .16, slow); if (slow) buzz(6); } }
          if (r.land && !r.hit) { r.hit = now; S.stop(i); buzz([14, 18, 34][i]); jolt([3, 4, 7][i], [240, 260, 420][i]); if (i === 1) root.dataset.on = 'wait'; if (i === 2) { root.dataset.on = 'win'; S.win(); } }
          if (r.hit) LIT[i] = clamp((now - r.hit) / 120, 0, 1); if (!r.hit || now - r.hit < 620) all = false; });
        paint(); if (!all) return requestAnimationFrame(go);
        reel.forEach((r, i) => { P[i] = want[i]; B[i] = 0; LIT[i] = 1; }); paint(); busy = false; done(true); };
      requestAnimationFrame(go);
    });
    const halt = () => { gen++; busy = false; off = true; }, show = (number) => { gen++; busy = false; const D = number == null ? null : String(number).padStart(3, '0').split('').map(Number); for (let i = 0; i < 3; i++) { P[i] = D ? ROLL[i].indexOf(D[i]) : 0; B[i] = 0; LIT[i] = D ? 1 : 0; } root.dataset.on = 'idle'; paint(); };

    const print = () => { const e = out.firstElementChild; if (calm || !e.animate) return Promise.resolve(); [0, .14, .28, .42].forEach((t) => { hiss(900, 1.2, .3, .09, t); }); return e.animate([[0, -101], [.12, -78], [.22, -78], [.36, -52], [.46, -52], [.6, -26], [.7, -26], [1, 0]].map(([o, y]) => ({ offset: o, transform: `translateY(${y}%)` })), { duration: 720, easing: 'linear' }).finished.catch(() => {}); };

    show(null);
    return { spin, show, halt, wake, yank, nudge, print, land: () => { hiss(520, .9, .5, .1); tone(220, 90, .3, .12); buzz(12); }, get busy() { return busy; }, lock: (v) => { off = v; }, get mute() { return mute; }, set mute(v) { mute = v; try { localStorage.setItem('mt_mute', v ? '1' : '0'); } catch (_) { } wake(); if (bus) bus.gain.value = v ? 0 : .55; } };
  };

  const SHOP = 'https://mtonga.tonclub.club/caps', KEY = 'mt_order', keep = (k, v, s = 'sessionStorage') => { try { const m = window[s]; if (v === undefined) return m.getItem(k); m.setItem(k, v); } catch (_) { } return null; };
  const D = Object.assign({ c: 'blue', q: 1, country: '', address: '', name: '', phone: '', stitchOn: false, stitch: '', plastic: false, idem: '', key: '', made: '' }, (() => { try { return JSON.parse(keep(KEY)) || {}; } catch (_) { return {}; } })()), save = () => keep(KEY, JSON.stringify(D));
  const me = () => (M.who && M.who.me) || null, purse = () => (me() && me().wallet) || null, member = () => !!(purse() && purse().perks), shop = () => data.shop || null;
  const rub = (v) => `${num(v)} ₽`, gram = (v) => num(v, 2), exact = (v) => num(v, 9), three = (n) => String(n).padStart(3, '0'), set = (s, t) => { const e = typeof s === 'string' ? $(s) : s; if (e.textContent !== t) e.textContent = t; };
  const plural = (n, a) => a[{ one: 0, few: 1 }[new Intl.PluralRules('ru').select(n)] ?? 2], caps = (n) => pick(`${n} ${plural(n, ['кепка', 'кепки', 'кепок'])}`, `${n} ${n === 1 ? 'cap' : 'caps'}`);
  const NAME = (c) => (c === 'black' ? pick('Чёрная кепка', 'Black cap') : pick('Синяя кепка', 'Blue cap'));

  try { history.scrollRestoration = 'manual'; } catch (_) { }
  let step = '', order = null, code = '', fly = 0;
  const views = $$('[data-v]', box);
  const show = (v) => { if (step === v) return; const was = step; step = v; views.forEach((e) => { e.hidden = e.dataset.v !== v; }); box.dataset.step = v; const e = views.find((x) => x.dataset.v === v);
    if (was && !calm && e.animate) e.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (was) scrollTo({ top: 0, behavior: 'instant' });
    if (v !== 'spin' && machine) machine.halt(); };
  const url = () => { const u = new URL(location.href).searchParams; return { n: (u.get('n') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), c: u.get('c'), s: u.get('s') }; };
  let hops = 0; const goto = (q, replace) => { if (!replace) hops++; history[replace ? 'replaceState' : 'pushState'](null, '', `/order?${q}${location.hash.startsWith('#tgWebApp') ? location.hash : ''}`); route(); };
  const route = () => { const u = url(); clearTimeout(fly); if (u.n) { if (u.n !== code) { code = u.n; order = null; } if (order) state(); else load(); return; } code = ''; order = null; if (u.c === 'blue' || u.c === 'black') D.c = u.c; paint(); show(u.s === '2' && open() ? 'where' : 'pick'); };
  const open = () => !shop() || shop().sales !== false;

  const stage = $('#od-stage'), colors = $$('.od-colors button', box);
  const price = () => { const s = shop(); if (!s) return null; const c = s.rub * D.q, off = member() ? Math.round(c * (s.off || 0) / 100) + Math.round((s.ship || 0) * (s.offShip || 0) / 100) : 0, ship = s.ship || 0, all = c + ship - off; return { caps: c, ship, off, all, gram: s.rate ? Math.ceil(all / s.rate * 100 - 1e-6) / 100 : null, only: s.rate ? s.rub * D.q / s.rate : null }; };
  const paint = () => {
    const s = shop(), p = price(), max = Math.max(1, Math.min(s ? s.max || 1 : 10, s ? s.left : 10)); if (s && D.q > max) D.q = max;
    if (s && s.colors) { for (const c of ['blue', 'black']) if (!s.colors[c] && D.c === c && s.colors[c === 'blue' ? 'black' : 'blue']) D.c = c === 'blue' ? 'black' : 'blue'; }
    box.dataset.color = D.c; stage.dataset.q = Math.min(3, D.q); colors.forEach((b) => { const y = b.dataset.c === D.c; b.setAttribute('aria-checked', String(y)); b.tabIndex = y ? 0 : -1; b.disabled = !!(s && s.colors && !s.colors[b.dataset.c]); });
    set('#od-stitch-t', D.q > 1 ? pick('Вышить ник на каждой кепке', 'Embroider a handle on every cap') : pick('Вышить ник', 'Embroider a handle')); set('#od-q', String(D.q)); $('.od-qty [data-d="-1"]', box).disabled = D.q <= 1; $('.od-qty [data-d="1"]', box).disabled = D.q >= max;
    const n = $('#od-next'), sold = s && s.left < 1; n.classList.toggle('od-dead', !!sold);
    if (open()) { n.href = `/order?c=${D.c}&s=2`; n.removeAttribute('target'); n.removeAttribute('rel'); set(n, sold ? pick('Все разобрали', 'Sold out') : pick('Дальше', 'Next')); } else { n.href = SHOP; n.target = '_blank'; n.rel = 'noopener'; set(n, pick('Заказать кепку', 'Order a cap')); }
    if (s) { set('#od-rub', rub(s.rub * D.q)); $('#od-rub').style.setProperty('--n', rub(s.rub * D.q).length); set('#od-gram', p.only ? `≈ ${num(p.only)} GRAM` : '\u00a0'); set('#od-left', pick(`Осталось ${num(s.left)} из ${num(s.all)}`, `${num(s.left)} of ${num(s.all)} left`)); }
    if (p) { set('#od-s-cap', `${NAME(D.c)}${D.q > 1 ? ` ×${D.q}` : ''}`); set('#od-s-caps', rub(p.caps)); set('#od-s-ship', rub(p.ship)); $('#od-s-offs').hidden = !p.off; set('#od-s-off', `−${rub(p.off)}`); set('#od-s-rub', rub(p.all)); set('#od-s-gram', p.gram ? `≈ ${gram(p.gram)} GRAM` : pick('Курс обновляется', 'The rate is updating')); }
    lands(); club(); save();
  };
  const color = (c) => { if (D.c === c) return; D.c = c; const u = url(); history.replaceState(null, '', `/order?c=${c}${u.s ? `&s=${u.s}` : ''}`); paint(); };
  colors.forEach((b, i) => { b.onclick = () => color(b.dataset.c); b.onkeydown = (e) => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); const t = colors[1 - i]; if (!t.disabled) { t.focus(); color(t.dataset.c); } }; });
  stage.addEventListener('click', () => { const t = colors.find((b) => b.dataset.c !== D.c); if (!t.disabled) color(t.dataset.c); });
  $$('.od-qty button', box).forEach((b) => { b.onclick = () => { D.q += +b.dataset.d; paint(); const o = $('#od-q'); if (!calm && o.animate) o.animate([{ transform: `translateY(${-14 * b.dataset.d}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }; });
  $('#od-next').onclick = (e) => { if (!open()) return; e.preventDefault(); if (shop() && shop().left < 1) return; goto(`c=${D.c}&s=2`); };

  const form = $('.od-where', box), F = { address: $('#od-address'), name: $('#od-name'), phone: $('#od-phone'), stitch: $('#od-stitch') };
  const lands = () => { const s = shop(), l = $('#od-land'); if (!s || !s.lands) return; const key = document.documentElement.lang + s.lands; if (l.dataset.key !== key) { l.dataset.key = key; let name = (c) => c; try { const d = new Intl.DisplayNames([isRu() ? 'ru' : 'en'], { type: 'region' }); name = (c) => d.of(c); } catch (_) { }
      const main = s.lands[0]; l.replaceChildren(...[...s.lands].sort((a, b) => (b === main) - (a === main) || name(a).localeCompare(name(b))).map((c) => new Option(name(c), c)), new Option(pick('Другая страна', 'Another country'), '-')); if (!D.country) D.country = main; if (D.country !== '-' && !s.lands.includes(D.country)) D.country = main; }
    l.value = D.country; const other = D.country === '-'; $('#od-else').hidden = !other; $('#od-rest').hidden = $('#od-club').hidden = other; $('#od-make').disabled = other; if (s.bot && s.bot !== 'proba') $('#od-bot').href = `https://t.me/${s.bot}`; };
  const club = () => { const s = shop(), w = purse(), y = member(), min = s ? num(s.cardMin || .5, 2) : '0,5'; $('#od-perks').hidden = !y; $('#od-join').hidden = y; $('#od-connect').hidden = !!w;
    if (!y) { set('#od-join-t', `${pick(`Держателям от ${min}\u00a0% выпуска скидка ${s ? s.off : 5}\u00a0%, вышивка ника и карта в посылке`, `Holders of ${min}% of supply or more get ${s ? s.off : 5}% off, an embroidered handle and a card in the parcel`)}${w && w.need_perks ? pick(`\nНе хватает ${num(w.need_perks)} MTONGA`, `\nYou need ${num(w.need_perks)} more MTONGA`) : ''}`); return; }
    const card = !!(me() && me().card); $('#od-plastic-f').hidden = !card; $('#od-issue').hidden = card; if (!card) D.plastic = false; $('#od-stitch-on').checked = D.stitchOn; $('#od-stitch-f').hidden = !D.stitchOn; $('#od-plastic').checked = D.plastic; };
  for (const [k, e] of Object.entries(F)) { e.value = D[k]; e.addEventListener('input', () => { D[k] = e.value; save(); fault(k, ''); }); e.addEventListener('blur', () => { if (e.value.trim()) fault(k, check(k)); }); }
  $('#od-land').onchange = (e) => { D.country = e.target.value; lands(); save(); }; $('#od-stitch-on').onchange = (e) => { D.stitchOn = e.target.checked; club(); save(); if (D.stitchOn) F.stitch.focus(); }; $('#od-plastic').onchange = (e) => { D.plastic = e.target.checked; save(); };
  $('#od-connect').onclick = () => { if (M.who && M.who.connect) M.who.connect(); };
  $('[data-back]', box).onclick = () => { if (hops > 0) history.back(); else goto(`c=${D.c}`, true); };
  const check = (k) => { const v = (D[k] || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    if (k === 'address' && (v.length < 10 || !/\d/.test(v) || !/\p{L}/u.test(v))) return pick('Город, улица и дом или номер пункта', 'City, street and building or the pickup point number');
    if (k === 'name' && (v.length < 5 || !/^\p{L}[\p{L}\p{M} .,'’`-]*$/u.test(v) || v.split(' ').length < 2)) return pick('Фамилия и имя, как в паспорте', 'First and last name, as in the ID');
    if (k === 'phone') { const d = v.replace(/[\s().‐-―-]/g, ''); if (!/^\+?\d{10,15}$/.test(d)) return pick('Номер целиком, с кодом страны', 'Full number with the country code'); }
    if (k === 'stitch' && D.stitchOn && member() && !/^@?[A-Za-z0-9_]{1,32}$/.test(v)) return pick('Латинские буквы, цифры и подчёркивание', 'Latin letters, digits and underscores');
    return ''; };
  const fault = (k, t) => { const f = $(`[data-f=${k}]`, box); if (!f) return false; f.classList.toggle('bad', !!t); const e = $('em', f); if (e) set(e, t); const i = $('input,select', f); if (i) i.setAttribute('aria-invalid', String(!!t)); return !!t; };
  const err = (s, t) => { const e = $(s); e.hidden = !t; set(e, t || ''); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (form.classList.contains('busy')) return; if (!(M.data && M.data.shop)) return err('#od-err', pick('Нет связи. Попробуйте ещё раз.', 'No connection. Try again.')); err('#od-err', ''); const bad = ['address', 'name', 'phone', 'stitch'].filter((k) => fault(k, check(k)));
    if (bad.length) { const t = $(`[data-f=${bad[0]}]`, box); t.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); F[bad[0]].focus({ preventScroll: true }); return; }
    const y = member(), body = { color: D.c, qty: D.q, country: D.country, address: D.address.trim(), name: D.name.trim(), phone: D.phone.trim(), ...(y && D.stitchOn && D.stitch.trim() ? { stitch: D.stitch.trim() } : {}), ...(y && D.plastic ? { plastic: true } : {}) }, key = JSON.stringify([body, y]);
    if (D.key !== key || !D.idem) { D.key = key; D.idem = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join(''); save(); }
    form.classList.add('busy');
    try { let o = await api('orders', { idem: D.idem, ...body }, 25000); if (['expired', 'cancelled'].includes(o.state)) { D.idem = ''; D.key = ''; save(); form.classList.remove('busy'); form.requestSubmit(); return; } D.made = o.code; save(); take(o); code = o.code; goto(`n=${o.code}`); }
    catch (x) { const f = x.field && $(`[data-f=${x.field}]`, box); if (f && !f.hidden && $('em', f)) { fault(x.field, x.text); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else { err('#od-err', x.text); $('#od-err').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } if (x.code === 'idem') { D.idem = ''; save(); } if (x.code === 'open') $('#od-err').append(' ', link('/me', pick('Мои заказы', 'My orders'))); }
    form.classList.remove('busy');
  });
  const link = (h, t) => { const a = document.createElement('a'); a.href = h; a.textContent = t; return a; };

  const LATE = 3600;
  let ahead = 0, fails = 0, heard = 0, asking = false;
  const left = () => (order ? order.until - (Date.now() / 1000 + ahead) : 0);
  const take = (o) => { order = o; ahead = o.now - Date.now() / 1000; fails = 0; heard = Date.now(); if (o.state !== 'wait' && D.made === o.code) { D.idem = D.key = D.made = ''; save(); } return o; };
  async function load() {
    const c = code; try { if (M.who && M.who.inApp) await M.who.ready; if (c !== code) return; const o = await api(`orders/${c}`); if (c !== code) return; take(o); state(); } catch (e) { if (c !== code) return; if (e.status === 404) return note({ h: pick('Заказ не найден', 'Order not found'), p: pick('Он виден только в том браузере или кошельке, с которого сделан.', 'It is only visible from the browser or wallet it was placed with.'), a: [pick('Новый заказ', 'New order'), '/order'], b: [pick('Мои заказы', 'My orders'), '/me'] }); note({ h: e.code === 'net' ? pick('Нет связи', 'No connection') : pick('Сервер занят', 'The server is busy'), p: e.code === 'net' ? pick('Заказ на месте. Покажем его, как только связь вернётся.', 'Your order is safe. We will show it as soon as you are back online.') : e.text, a: [pick('Попробовать ещё раз', 'Try again'), () => load()] }); clearTimeout(fly); fly = setTimeout(() => { if (c === code && !order) load(); }, 5000); }
  }
  const watch = (ms) => { clearTimeout(fly); if (!order) return; const s = order.state, short = s === 'review' && order.why === 'short', back = (s === 'expired' || s === 'cancelled') && left() > -LATE; ms ||= s === 'wait' || short ? 3000 : s === 'review' || back ? 12000 : 0; if (ms) fly = setTimeout(ask, ms); };
  const ask = async () => { clearTimeout(fly); if (!code || !order || document.hidden || asking) return; const c = code; asking = true; try { const o = await api(`orders/${c}`, undefined, 8000); if (c !== code) return; take(o); state(); } catch (e) { if (c !== code) return; if (e.status !== 429) { fails++; mood(); } watch(e.status === 429 ? 15000 : 0); } finally { asking = false; } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && order && order.state !== 'done' && step !== 'spin') ask(); }); addEventListener('focus', () => { if (order && order.state === 'wait') ask(); });
  const state = () => {
    const o = order; watch(); if (!o) return; const mine = [pick('Мои заказы', 'My orders'), '/me'], anew = o.kind === 'design' ? [pick('К карте', 'To the card'), '/card'] : [pick('Создать заново', 'Start again'), again], talk = [pick('Написать боту', 'Message the bot'), bot()];
    if (o.state === 'wait' && left() > 0) return due();
    if (o.state === 'wait' || o.state === 'expired') { if (went(o.code) && left() > -600) return note({ h: pick('Ищем ваш перевод', 'Looking for your transfer'), p: pick('Срок заказа вышел, но перевод вы уже отправили. Сеть его покажет, и заказ продолжится сам. Второй раз не платите.', 'The order timed out, but you have already sent the transfer. Once the network shows it, the order will continue by itself. Don’t pay twice.'), a: mine, b: talk });
      return note({ h: pick('Время вышло', 'Time is up'), p: left() > -LATE ? pick('Если перевод уже ушёл, не платите второй раз: он найдётся по комментарию, и заказ оживёт сам.', 'If your transfer is already on its way, don’t pay again: we will match it by the comment and the order will reopen.') : pick('Если деньги уже ушли, напишите боту.', 'If the money has already gone, message the bot.'), a: anew, b: mine }); }
    if (o.state === 'cancelled' && o.paid >= 1e8) return note({ h: pick('Заказ отменён', 'Order cancelled'), p: o.back ? pick(`Вернули ${exact(o.paid / 1e9)} GRAM.`, `We returned ${exact(o.paid / 1e9)} GRAM.`) : pick(`Получили ${exact(o.paid / 1e9)} GRAM, вернём их. Второй раз платить не нужно. Если платили с биржи, напишите боту свой адрес.`, `We received ${exact(o.paid / 1e9)} GRAM and will return it. Don’t pay again. If you paid from an exchange, send your address to the bot.`), a: talk, b: mine });
    if (o.state === 'cancelled') return note({ h: pick('Заказ отменён', 'Order cancelled'), a: anew, b: mine });
    if (o.state === 'review') { const got = `${exact((o.paid || 0) / 1e9)} ${pick('из', 'of')} ${exact(o.gram)} GRAM`;
      if (o.why === 'short' && left() > 300 - LATE) return note({ h: pick('Пришло меньше', 'Not enough yet'), p: pick(`Получили ${got}. Доплатите остаток, и заказ пойдёт дальше сам.`, `We received ${got}. Send the rest and the order will continue by itself.`), rest: rest(o), a: [pick('Доплатить', 'Pay the rest'), `ton://transfer/${o.pay_to}?amount=${rest(o)}&text=${encodeURIComponent(o.memo)}`], b: talk });
      return note({ h: pick('Проверяем оплату', 'Checking the payment'), p: o.why === 'short' ? pick(`Получили ${got}, а срок заказа вышел. Решим вручную.`, `We received ${got}, and the order timed out. We will sort it out by hand.`) : o.why === 'late' ? pick('Перевод пришёл намного позже срока. Решим вручную.', 'The transfer arrived long after the deadline. We will sort it out by hand.') : o.kind === 'design' ? pick('Перевод получен, но этот фон у вас уже есть. Решим вручную.', 'Your transfer arrived, but you already have this background. We will sort it out by hand.') : pick('Перевод получен, но свободных кепок уже не осталось. Решим вручную.', 'Your transfer arrived, but there are no caps left. We will sort it out by hand.'), a: talk, b: mine }); }
    if (o.kind === 'design') return note({ h: pick('Фон ваш', 'It’s yours'), p: pick('Оплата прошла, фон уже на карте.', 'Paid. The background is on your card.'), a: [pick('Открыть карту', 'Open the card'), '/card'] });
    if (!o.numbers) return note({ h: pick('Проверяем оплату', 'Checking the payment'), a: mine });
    if (step === 'spin') return; if (!o.revealed && seen() < o.numbers.length) return casino(); if (!o.revealed) tell(); done();
  };
  const rest = (o) => Math.ceil((o.nano - (o.paid || 0)) / 1e7) * 1e7;
  const bot = () => { const b = shop() && shop().bot; return `https://t.me/${b && b !== 'proba' ? b : 'mtongalbot'}`; };
  const again = () => { if (order) { D.c = order.color || D.c; D.q = order.qty || D.q; } D.idem = D.key = D.made = ''; save(); goto(`c=${D.c}&s=2`, true); };

  const SENT = (c) => `mt_sent_${c}`, went = (c) => { const v = keep(SENT(c), undefined, 'localStorage'); return v ? { sure: v[0] === '+', at: +v.slice(1) || 0 } : null; };
  let clock = 0, drain = null, sureToo = false, none = false;
  const mood = () => {
    if (step !== 'pay' || !order) return; const w = went(order.code), stuck = !!w && (!w.sure || Date.now() - w.at > 90_000), self = $('.od-self', box), g = $('#od-again'); if (!w) sureToo = false;
    $('#od-wallet').hidden = !!w || none; g.hidden = !stuck; set(g, sureToo ? pick('Там его нет, отправить ещё раз', 'It’s not there, send again') : pick('Перевод не ушёл?', 'Transfer didn’t go through?')); if (self.inert !== (!!w || none)) { self.inert = !!w || none; self.classList.toggle('od-out', !!w || none); } $('#od-state').classList.toggle('od-sent', !!w);
    set($('span', $('#od-state')), fails > 1 ? pick('Нет связи. Перевод не потеряется, проверим, как только она вернётся.', 'No connection. Your transfer is safe, we will check as soon as it returns.') : !w ? pick('Ждём перевод', 'Waiting for the transfer') : w.sure ? pick('Отправлено, ждём сеть', 'Sent, waiting for the network') : pick('Кошелёк не ответил, ищем перевод в сети', 'The wallet did not answer, looking for the transfer'));
  };
  $('#od-again').onclick = () => { if (!order) return; if (!sureToo) { sureToo = true; err('#od-p-err', pick('Сначала откройте историю в кошельке. Если перевод там есть, второй не нужен.', 'First open the history in your wallet. If the transfer is there, you don’t need another one.')); return mood(); } sureToo = false; err('#od-p-err', ''); try { localStorage.removeItem(SENT(order.code)); } catch (_) { } mood(); };
  const due = () => {
    const o = order, first = step !== 'pay' || box.dataset.n !== o.code; box.dataset.n = o.code; const sum = exact(o.gram); set('#od-what', o.kind === 'design' ? pick('Фон карты', 'Card background') : `${NAME(o.color)}${o.qty > 1 ? ` ×${o.qty}` : ''}`); set('#od-p-gram', sum); $('#od-p-gram').style.setProperty('--n', sum.length); set('#od-p-rub', o.rub && o.rub.total ? rub(o.rub.total) : '\u00a0'); set('#od-memo', o.memo); set('#od-sum', `${sum} GRAM`); set('#od-to', o.pay_to); $('#od-ton').href = o.link; scan(o.link);
    const few = o.hold === false && o.left < 30; none = few && o.left < o.qty; err('#od-few', !few ? '' : none ? pick('Свободных кепок сейчас нет, не платите. Если чужой заказ сгорит, кепка вернётся и кнопка появится.', 'No free caps right now, please don’t pay. If someone’s order expires, a cap returns and so will the button.') : pick('Кепок почти не осталось, эта за вами не закреплена. Её получит тот, кто заплатит раньше.', 'Almost no caps left, and this one is not reserved. It goes to whoever pays first.'));
    if (!first) return mood(); err('#od-p-err', ''); show('pay'); if (M.who && M.who.warm) M.who.warm();
    const l = left(), all = Math.max(l, o.until - o.at), bar = $('i', $('#od-time')); if (drain) drain.cancel(); drain = bar.animate ? bar.animate([{ transform: `translateX(${-100 + l / all * 100}%)` }, { transform: 'translateX(-100%)' }], { duration: l * 1000, fill: 'forwards' }) : null; clearInterval(clock); clock = setInterval(tick, 1000); tick();
  };
  const tick = () => { if (step !== 'pay' || !order) return clearInterval(clock); const s = Math.max(0, Math.ceil(left())); set('#od-clock', `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`); if (s) return mood(); clearInterval(clock); state(); };
  $('#od-wallet').onclick = async (e) => {
    const b = e.currentTarget, c = code; if (!order || !order.msg || b.classList.contains('busy') || went(c)) return; err('#od-p-err', ''); if (!M.who || !M.who.pay) return err('#od-p-err', pick('Кошелёк не загрузился. Переведите по адресу ниже.', 'The wallet did not load. Send to the address below.')); b.classList.add('busy');
    try {
      if (me() && !purse()) { if (!(await M.who.connect())) return; if (code !== c) return;
        if (member() && !order.member && order.kind !== 'design') { err('#od-p-err', pick('Вам положена скидка держателя.', 'You are entitled to the holder discount.')); const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'od-re'; b2.textContent = pick('Пересчитать заказ', 'Recalculate'); b2.onclick = async () => { b2.disabled = true; try { await api(`orders/${c}/cancel`, {}); } catch (_) { } if (code === c) again(); }; $('#od-p-err').append(' ', b2); return; } }
      if (Date.now() - heard > 4000) { const o = await api(`orders/${c}`, undefined, 8000); if (code !== c) return; take(o); } if (code !== c) return; if (order.state !== 'wait' || left() <= 0 || went(c) || (order.hold === false && order.left < order.qty)) return state();
      await M.who.pay({ ...order.msg, until: order.until }); keep(SENT(c), `+${Date.now()}`, 'localStorage');
    } catch (x) { if (x.code === 'unsure') keep(SENT(c), `?${Date.now()}`, 'localStorage'); else if (x.text && x.code !== 'cancel') err('#od-p-err', x.text); } finally { b.classList.remove('busy'); }
    if (code === c && went(c)) { state(); ask(); } };
  $('#od-cancel').onclick = async (e) => { const b = e.currentTarget, c = code; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; set(b, pick('Точно отменить?', 'Cancel it?')); setTimeout(() => { b.dataset.sure = ''; set(b, pick('Отменить заказ', 'Cancel order')); }, 4000); return; } b.dataset.sure = ''; set(b, pick('Отменить заказ', 'Cancel order')); try { const o = await api(`orders/${c}/cancel`, {}); if (code !== c) return; take(o); state(); } catch (x) { toast(x.text); ask(); } };
  box.addEventListener('click', async (e) => { const b = e.target.closest('.od-copy'); if (!b || !order) return; const o = order, v = { memo: o.memo, sum: String(o.gram), to: o.pay_to, track: o.tracking, rest: String(rest(o) / 1e9) }[b.dataset.k]; await copy(v); const u = $('use', b); u.setAttribute('href', '#i-ok'); setTimeout(() => u.setAttribute('href', '#i-copy'), 1600); toast(pick('Скопировано', 'Copied')); });
  const wide = matchMedia('(min-width:821px)'); let scanned = '';
  const scan = (text) => { if (!wide.matches || !text || scanned === text) return; const q = qr(text), s = $('#od-qr'); s.parentElement.hidden = !q; if (!q) return; scanned = text; s.setAttribute('viewBox', `0 0 ${q.length} ${q.length}`); $('path', s).setAttribute('d', q.map((r, y) => { let d = ''; for (let x = 0; x < r.length; x++) { if (!r[x]) continue; let n = 1; while (r[x + n]) n++; d += `M${x} ${y}h${n}v1h-${n}z`; x += n; } return d; }).join('')); };
  wide.addEventListener('change', () => { if (step === 'pay' && order) scan(order.link); });
  const qr = (() => {
    const V = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]], EXP = [], LOG = [];
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
    const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
    const tail = (data, n) => { let g = [1]; for (let i = 0; i < n; i++) { const r = [...g, 0]; g.forEach((c, j) => { r[j + 1] ^= mul(c, EXP[i]); }); g = r; } const m = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = m[i]; if (f) g.forEach((c, j) => { m[i + j] ^= mul(c, f); }); } return m.slice(data.length); };
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y >> 1)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

    return (text) => {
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
    };
  })();

  let machine = null, at = 0, turning = false, run = 0;
  const mem = () => `mt_spin_${code}`, seen = () => Math.max(+(keep(mem(), undefined, 'localStorage') || 0), 0), tell = () => api(`orders/${code}/reveal`, {}).then((o) => { if (order && o.code === order.code) take(o); }).catch(() => {});
  const mixed = () => { const a = [...order.numbers]; let h = 7; for (const c of order.code) h = (h * 31 + c.charCodeAt(0)) >>> 0; for (let i = a.length - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const casino = () => {
    $('.od-spin', box).toggleAttribute('data-many', order.numbers.length > 1); show('spin'); if (!machine) { machine = Slot($('#od-slot'), { pull: turn, calm }); mutes(); } at = seen(); run++; machine.show(null); machine.lock(false); turning = false; $('#od-slot').classList.remove('out'); $('.sl-out', box).classList.remove('on', 'free'); words();
    if (!calm) $('#od-slot').animate([{ transform: 'translateY(60%)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.25,1)' }); [2200, 6500].forEach((t) => setTimeout(() => { if (step === 'spin' && !turning && !at && !document.hidden) machine.nudge(); }, t));
  };
  const words = () => { if (!order || !order.numbers) return; const n = order.numbers.length, last = at >= n; set('#od-spin-h', n === 1 ? pick('Крутим номер вашей кепки', 'Spin for your cap number') : pick(`Кепка ${Math.min(at + 1, n)} из ${n}`, `Cap ${Math.min(at + 1, n)} of ${n}`)); set('#od-got', at ? (n > 1 ? mixed().slice(0, at).map(three).join('  ') : '') : pick('Оплата получена', 'Payment received'));
    set($('span', $('#od-spin-b')), at ? pick('Крутить дальше', 'Spin the next one') : pick('Крутить', 'Spin')); $('#od-spin-b').classList.toggle('off', turning || last); { const more = at > 0 && n - at > 1; $('#od-all').hidden = !more; $('.od-spin', box).toggleAttribute('data-more', more); } $('#od-all').classList.toggle('off', turning || last); };
  const turn = async () => {
    const c = code, L = order && order.numbers ? mixed() : [], n = L[at]; if (!n || turning || step !== 'spin') return; turning = true; const id = ++run, here = () => id === run && step === 'spin' && code === c; machine.lock(true); words();
    const tag = $('.sl-out', box); if (tag.classList.contains('on') && !calm) tag.firstElementChild.animate({ transform: 'translateY(70%) rotate(9deg) scale(1.1)', opacity: 0 }, { duration: 280, easing: 'cubic-bezier(.5,0,.9,.5)' }).finished.catch(() => {}).then(() => tag.classList.remove('on', 'free')); else tag.classList.remove('on', 'free');
    if (!(await machine.spin(n, { fast: at > 0 })) || !here()) return; set('#od-tag', three(n)); set('#od-tag-of', pick('из 555', 'of 555')); tag.classList.add('on'); gems(); at++; keep(mem(), String(at), 'localStorage'); const all = at >= L.length; if (all) tell();
    await machine.print(); if (!here()) return; tag.classList.add('free'); machine.land(); await nap(all ? 1900 : 450); if (!here()) return; turning = false; if (all) return finish(); machine.lock(false); words(); };
  const finish = async () => { machine.lock(true); if (!calm) await $('#od-slot').animate([{ transform: 'none' }, { transform: 'translateY(115%)' }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' }).finished.then((a) => { setTimeout(() => a.cancel(), 60); }).catch(() => {}); if (step === 'spin') { done(true); } };
  $('#od-spin-b').onclick = () => machine && machine.yank(); $('#od-spin-b').addEventListener('pointerdown', () => { if (machine) machine.wake(); }); $('#od-all').onclick = () => { if (turning) return; at = order.numbers.length; keep(mem(), String(at), 'localStorage'); tell(); finish(); };
  const mutes = () => { const b = $('#od-mute'); $('use', b).setAttribute('href', machine.mute ? '#g-speaker-slash' : '#g-speaker-high'); b.setAttribute('aria-pressed', String(machine.mute)); b.setAttribute('aria-label', machine.mute ? pick('Включить звук', 'Turn sound on') : pick('Выключить звук', 'Turn sound off')); }; $('#od-mute').onclick = () => { if (!machine) return; machine.mute = !machine.mute; mutes(); };
  const gems = () => {
    if (calm) return; const c = $('#od-gems'), r = c.getBoundingClientRect(), m = $('#od-slot').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
    const S = 64, pic = document.createElement('canvas'); pic.width = pic.height = S; const x = pic.getContext('2d'); x.translate(S / 2, S / 2 - 4); x.scale(S / 2.3, S / 2.3); const O = [[-.56, -.62], [.56, -.62], [1, -.1], [0, 1], [-1, -.1]], I = [[-.42, -.1], [.42, -.1]], T = [[-.3, -.62], [.3, -.62]], f = (col, ...p) => { x.beginPath(); p.forEach((q) => x.lineTo(...q)); x.closePath(); x.fillStyle = x.strokeStyle = col; x.lineWidth = .02; x.fill(); x.stroke(); }; f('#5cb8ff', O[0], O[4], I[0], T[0]); f('#d6eeff', T[0], I[0], I[1], T[1]); f('#7cc8ff', T[1], I[1], O[2], O[1]); f('#2f96ff', O[4], O[3], I[0]); f('#4aa9ff', I[0], O[3], I[1]); f('#1c7cf0', I[1], O[3], O[2]);
    const cx = m.left - r.left + m.width * .45, cy = m.top - r.top + m.height * .3, k = m.width / 400, L = Array.from({ length: 44 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.3, v = (520 + Math.random() * 620) * k; return { x: cx + (Math.random() - .5) * 200 * k, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: (13 + Math.random() * 24) * k, r: Math.random() * 6, w: (Math.random() - .5) * 9, f: 3 + Math.random() * 6, p: Math.random() * 6, t: i % 11 * .012 }; });
    const t0 = performance.now(); let was = t0; const go = (now) => { const dt = Math.min(.034, (now - was) / 1000), t = (now - t0) / 1000; was = now; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (t > 1.7) return; for (const q of L) { if (t < q.t) continue; q.vy += 1750 * k * dt; q.vx *= 1 - .9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; const cs = Math.cos(q.r), sn = Math.sin(q.r), w = Math.cos(q.p + q.f * t), z = q.s / S * d; g.globalAlpha = t > 1.35 ? Math.max(0, 1 - (t - 1.35) / .33) : 1; g.setTransform(cs * z * w, sn * z * w, -sn * z, cs * z, q.x * d, q.y * d); g.drawImage(pic, -S / 2, -S / 2); } requestAnimationFrame(go); }; requestAnimationFrame(go);
  };

  const SAY = () => ({ paid: [pick('Кепка ваша', 'It’s yours'), pick('Соберём посылку. Трек-\u2060номер появится в ваших заказах.', 'We will pack it. The tracking number will appear in your orders.')], packing: [pick('Собираем посылку', 'Packing your parcel'), pick('Трек-\u2060номер появится здесь.', 'The tracking number will appear here.')], sent: [pick('Посылка в пути', 'On its way'), ''], done: [pick('Посылка получена', 'Delivered'), ''] });
  const done = (first) => {
    const o = order, n = o.numbers || [], P = $('#od-prize'), t = SAY()[o.state] || SAY().paid; box.dataset.own = o.color; P.dataset.k = n.length === 1 ? 'one' : n.length === 2 ? 'two' : n.length <= 4 ? 'four' : 'many'; $('#od-num').replaceChildren(...n.map((v) => { const b = document.createElement('b'); b.textContent = three(v); return b; })); $('#od-num').setAttribute('aria-label', pick(`${n.length > 1 ? 'Номера' : 'Номер'} ${n.join(', ')} из 555`, `${n.length > 1 ? 'Numbers' : 'Number'} ${n.join(', ')} of 555`));
    set('#od-share-t', n.length > 1 ? pick('Поделиться номерами', 'Share the numbers') : pick('Поделиться номером', 'Share the number')); set('#od-d-h', o.state === 'paid' && n.length > 1 ? pick('Кепки ваши', 'They’re yours') : t[0]); set('#od-d-p', t[1]); $('#od-d-p').hidden = !t[1]; $('#od-track').hidden = !o.tracking; set('#od-track-n', o.tracking || ''); tgs(); show('done');
    if (first && !calm) { $$('#od-num b').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(40%) scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 60 * i, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' })); $('.od-prize-cap', box).animate([{ transform: 'translateY(60%) rotate(-7deg)' }, { transform: 'none' }], { duration: 900, delay: 120, easing: 'cubic-bezier(.2,1.15,.35,1)', fill: 'backwards' }); }
  };
  const tgs = () => { const m = me(); $('#od-tg').hidden = !(order && order.state !== 'done' && m && !m.tg && m.tg_open !== false && shop() && shop().bot && M.who.telegram); };
  $('#od-tg').onclick = async () => { if (await M.who.telegram()) toast(pick('Напишем в Telegram', 'We will message you')); tgs(); };

  const pic = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  const draw = async () => {
    const o = order, n = o.numbers.map(three), [cap] = await Promise.all([pic(`img/cap-${o.color}-1070.webp`), document.fonts.load('700 100px Onest', '№ 0123456789 MTONGA')]), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), dark = o.color === 'black'; g.fillStyle = dark ? '#0a5cff' : '#c5defb'; g.fillRect(0, 0, 1080, 1350); const ink = dark ? '#ffffff' : '#0a5cff'; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = '-0.035em'; } catch (_) { }
    const cols = n.length === 1 ? 1 : n.length <= 4 ? 2 : 3, L = Array.from({ length: Math.ceil(n.length / cols) }, (_, i) => n.slice(i * cols, i * cols + cols)), rows = L.length, W = (s) => g.measureText(s).width, wide = (r, s) => r.reduce((a, v) => a + W(v), 0) + (r.length - 1) * s * .26; let fs = n.length === 1 ? 560 : Math.min(420, 520 / rows / .86); g.font = `700 ${fs}px Onest`; fs *= Math.min(1, 920 / Math.max(...L.map((r) => wide(r, fs)))); g.font = `700 ${fs}px Onest`; const lh = fs * .88, y0 = 90 + fs * .72; g.textAlign = 'left'; L.forEach((r, i) => { let x = 540 - wide(r, fs) / 2; for (const v of r) { g.fillText(v, x, y0 + i * lh); x += W(v) + fs * .26; } });
    const end = y0 + (rows - 1) * lh, w = n.length === 1 ? 860 : Math.min(800, (1210 - end + 30) / .87), top = 1225 - w * .87; g.save(); g.translate(540, 1218); g.scale(1, .07); const sh = g.createRadialGradient(0, 0, w * .2, 0, 0, w * .5); sh.addColorStop(0, 'rgba(6,18,43,.4)'); sh.addColorStop(1, 'rgba(6,18,43,0)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, w * .5, 0, 7); g.fill(); g.restore(); g.drawImage(cap, 540 - w / 2, top, w, w * .87);
    try { g.letterSpacing = '-0.03em'; } catch (_) { } g.fillStyle = dark ? '#fff' : '#06122b'; g.font = '600 38px Onest'; g.textAlign = 'left'; g.fillText('mtonga.tonclub.club', 70, 1296); g.textAlign = 'right'; g.fillText(pick('из 555', 'of 555'), 1010, 1296);
    return new Promise((ok) => c.toBlob(ok, 'image/png')); };
  let shot = null, shotOf = ''; const ready = () => { const k = order ? order.code + document.documentElement.lang : ''; if (!order || !order.numbers || shotOf === k) return; shotOf = k; shot = null; draw().then((b) => { if (shotOf === k) shot = b; }).catch(() => { shotOf = ''; }); };
  $('#od-share').addEventListener('pointerdown', ready); $('#od-share').onclick = async () => { ready(); for (let i = 0; i < 40 && !shot; i++) await nap(50); if (!shot) return toast(pick('Картинка не собралась, попробуйте ещё раз', 'The picture failed, try again')); const f = new File([shot], `mtonga-${order.numbers.map(three).join('-').slice(0, 40)}.png`, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const u = URL.createObjectURL(shot); if (M.who && M.who.inApp) { const d = $('#od-pic'); $('img', d).src = u; if (M.who.android) set($('p', d), pick('Сделайте снимок экрана, чтобы сохранить', 'Take a screenshot to save it')); d.showModal(); return; } const a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); };
  $('#od-pic button').onclick = () => $('#od-pic').close();

  const note = ({ h, p, a, b, rest }) => { box.dataset.note = order && order.kind === 'design' ? 'none' : (order && order.color) || D.c; $('#od-note').classList.toggle('od-due-rest', !!rest); set('#od-n-h', h); set('#od-n-p', p || ''); $('#od-n-p').hidden = !p; $('#od-n-pay').hidden = !rest; if (rest) { set('#od-n-pay [data-k=memo] b', order.memo); set('#od-n-pay [data-k=rest] b', `${gram(rest / 1e9)} GRAM`); set('#od-n-pay [data-k=to] b', order.pay_to); }
    for (const [e, v] of [[$('#od-n-a'), a], [$('#od-n-b'), b]]) { e.hidden = !v; if (!v) continue; set(e, v[0]); const f = typeof v[1] === 'function'; e.href = f ? '/order' : v[1]; e.onclick = f ? (x) => { x.preventDefault(); v[1](); } : null; if (/^https/.test(e.href) && !e.href.startsWith(location.origin)) { e.target = '_blank'; e.rel = 'noopener'; } else e.removeAttribute('target'); } show('stop'); };

  addEventListener('popstate', () => { hops--; route(); }); on('data', () => { if (!order) { paint(); if (step === 'where' && !open()) goto(`c=${D.c}`, true); } tgs(); }); on('me', () => { paint(); tgs(); if (code && !order && step === 'stop') load(); });
  on('lang', () => { paint(); if (order) { if (step === 'spin') { words(); if (machine) mutes(); } else if (step) { state(); shotOf = ''; } } });
  route();
})();
