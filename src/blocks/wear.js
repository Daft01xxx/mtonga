(() => {
  const { $, $$, en, on, pick, toast, calm } = M, root = $('#wear .wear'); if (!root) return;
  en({ wearH: 'Wear the cap', wearP: 'Try it on your photo. It\u00a0stays on your device.', wearSize: 'Size', wearSave: 'Save', wearSend: 'Share', wearHold: 'Press and hold the picture to save it' });
  const CAPS = { blue: 'img/cap-blue-1070.webp', black: 'img/cap-black-1070.webp' }, FACE = 'img/wear-face.webp', FILE = 'mtonga-avatar.png';
  const HOME = { x: .5, y: .325, s: .62, r: 0 }, HEAD = { x: .5, y: .256, s: .56, r: 0 }, MIN = .24, MAX = 1.3, EYES = { x: .5, y: .648, gap: .096 }, PAD = .3;
  const box = $('#wear-box'), cv = $('#wear-cv'), ctx = cv.getContext('2d'), grip = $('#wear-grip'), grab = $('#wear-grab'), bgs = $('#wear-bg'), range = $('#wear-range'), file = $('#wear-file'), out = $('#wear-out');
  const mid = (v, a, b) => Math.min(b, Math.max(a, v)), sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  let tint = '#c5defb', color = 'blue', hat = null, gone = null, face = null, photo = null, cap = { ...HOME }, own = false, side = 1, ready = false;

  const kept = {}, plain = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }), wide = (i) => i.naturalWidth || i.width, tall = (i) => i.naturalHeight || i.height;
  const load = (src) => fetch(src).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => createImageBitmap(b)).catch(() => plain(src)), rest = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 120 }) : setTimeout(ok, 40)));
  const half = (i) => { const c = sheet(wide(i) / 2, tall(i) / 2), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; };
  const shade = (i, blur, squeeze, ink) => { const w = 300, h = w * tall(i) / wide(i), p = w * PAD, a = sheet(w, h), c = a.getContext('2d'); c.drawImage(i, w * (1 - squeeze) / 2, 0, w * squeeze, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = ink; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(.34, 'rgba(0,0,0,0)'); g.addColorStop(.66, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const b = sheet(w + p * 2, h + p * 2), d = b.getContext('2d'); d.shadowColor = ink; d.shadowBlur = blur; d.shadowOffsetX = 2000; d.drawImage(a, p - 2000, p); return b; };
  const sprite = (c) => kept[c] ||= load(CAPS[c]).then((i) => { const later = (f) => { let v; return () => (v ||= f()); }; return { i, k: tall(i) / wide(i), small: later(() => half(i)), mine: [later(() => shade(i, 16, .9, '#0b1020')), later(() => shade(i, 58, .72, '#0b1020'))], kid: [later(() => shade(i, 16, .9, '#0a2768')), later(() => shade(i, 58, .8, '#1a4fb4'))] }; }).catch((e) => { delete kept[c]; throw e; });

  const L = { t: 1, ex: [0, 0], ey: [0, 0], mood: [1, 0] }, goal = { ex: 0, ey: 0, mood: 1 };
  const put = (c, S, pic, w, h, dx, dy, a) => { c.save(); c.globalAlpha *= a; c.translate((cap.x + dx) * S, (cap.y + dy) * S); c.rotate(cap.r); c.drawImage(pic, -w * S / 2, -h * S / 2, w * S, h * S); c.restore(); };
  const wearOn = (c, S, h, dy, a) => put(c, S, cap.s * S < wide(h.i) * .5 ? h.small() : h.i, cap.s, cap.s * h.k, 0, dy, a);
  const shadows = (c, S, how, [near, far], dim) => { const w = cap.s * (1 + PAD * 2), h = cap.s * (hat.k + PAD * 2); c.save(); c.globalCompositeOperation = how; put(c, S, near(), w, h, 0, cap.s * .03, .5); put(c, S, far(), w, h, cap.s * .015, cap.s * .115, .5 * dim); c.restore(); };
  const mood = () => mid(1.5 - Math.hypot(cap.x - HOME.x, (cap.y - HOME.y) * 1.1) * 5.5, -.7, 1);
  let sub = null;
  const kid = (c, S, q) => {
    if (!sub || sub.width !== S) sub = sheet(S, S); const g = sub.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, S, S); g.drawImage(face, 0, 0, S, S);
    for (const s of [-1, 1]) { const x = (EYES.x + s * .142) * S, y = (EYES.y + .07) * S, r = S * .05, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(10,92,255,.17)'); k.addColorStop(1, 'rgba(10,92,255,0)'); g.fillStyle = k; g.globalCompositeOperation = 'source-atop'; g.fillRect(x - r, y - r, r * 2, r * 2); }
    if (hat) shadows(g, S, 'source-atop', hat.kid, .62); g.globalCompositeOperation = 'source-over';
    const m = q ? q.mood[0] : mood(), ex = EYES.x + (q ? q.ex[0] : 0) * .012, ey = EYES.y + (q ? q.ey[0] : 0) * .009, u = S * .0235;
    for (const s of [-1, 1]) { g.save(); g.translate((ex + s * EYES.gap) * S, ey * S); const k = g.createRadialGradient(0, u * 1.25, 0, 0, u * .7, u * 1.5); k.addColorStop(0, '#2a5fc4'); k.addColorStop(.55, '#0c2354'); k.addColorStop(1, '#06122b'); g.fillStyle = k; g.beginPath(); g.ellipse(0, 0, u, u * 1.3, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-u * .3, -u * .5, u * .34, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(u * .36, u * .56, u * .15, 0, 7); g.fill(); g.restore(); }
    const w = .03 + .012 * m, y = EYES.y + .104, b = .034 * m; g.strokeStyle = '#06122b'; g.lineWidth = S * .0105; g.lineCap = 'round'; g.beginPath(); g.moveTo((ex - w) * S, (y - b * .3) * S); g.quadraticCurveTo(ex * S, (y + b) * S, (ex + w) * S, (y - b * .3) * S); g.stroke();
    c.drawImage(sub, 0, 0);
  };
  const paint = (c, S, q) => {
    const t = q ? q.t : 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.fillStyle = tint; c.fillRect(0, 0, S, S);
    if (photo) { const [w, h] = size(); c.drawImage(photo.pic, (photo.x - w / 2) * S, (photo.y - h / 2) * S, w * S, h * S); if (hat) shadows(c, S, 'multiply', hat.mine, 1); } else if (face) kid(c, S, q);
    if (gone && t < 1) wearOn(c, S, gone, -.08 * t, 1 - t);
    if (hat) wearOn(c, S, hat, -.08 * (1 - t), t);
  };

  let raf = 0, last = 0;
  const kick = () => { if (ready && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const tick = (now) => { const dt = Math.min(.032, last ? (now - last) / 1000 : .016); last = now; let busy = false; goal.mood = mood();
    for (const k in goal) { const s = L[k]; if (calm || photo) { s[0] = goal[k]; s[1] = 0; continue; } for (let i = 0; i < 2; i++) { s[1] += ((goal[k] - s[0]) * 260 - s[1] * 32) * dt / 2; s[0] += s[1] * dt / 2; } if (Math.abs(goal[k] - s[0]) + Math.abs(s[1]) * .1 > .002) busy = true; else { s[0] = goal[k]; s[1] = 0; } }
    if (L.t < 1) { L.t = calm ? 1 : Math.min(1, L.t + dt / .24); busy = busy || L.t < 1; } if (L.t === 1) gone = null;
    paint(ctx, cv.width, L); hold(); raf = busy ? requestAnimationFrame(tick) : 0; };
  const hold = () => { const v = Math.log(cap.s / MIN) / Math.log(MAX / MIN); if (document.activeElement !== range || G) range.value = Math.round(v * 1000); range.style.setProperty('--fill', `calc(15px + (100% - 30px)*${v.toFixed(4)})`);
    const x = cap.s * .45, y = -cap.s * .3, c = Math.cos(cap.r), s = Math.sin(cap.r), e = 20 / side; grab.style.transform = `translate(${cap.x * side}px,${cap.y * side}px) rotate(${cap.r}rad) scale(${cap.s * side / 100},${cap.s * (hat ? hat.k : .87) * side / 100})`; grip.style.transform = `translate(${mid(cap.x + x * c - y * s, e, 1 - e) * side}px,${mid(cap.y + x * s + y * c, e, 1 - e) * side}px) rotate(${cap.r}rad)`; };
  const fit = () => { side = box.clientWidth || 1; const n = Math.round(Math.min(1320, side * Math.min(3, Math.max(2, devicePixelRatio || 1)))); if (cv.width !== n) cv.width = cv.height = n; if (ready) { paint(ctx, n, L); hold(); } };

  const size = () => { const b = photo.k / Math.min(photo.pic.width, photo.pic.height); return [photo.pic.width * b, photo.pic.height * b]; };
  const tidy = () => { if (photo) { const lo = Math.min(photo.pic.width, photo.pic.height) / Math.max(photo.pic.width, photo.pic.height); photo.k = mid(photo.k, lo, 6); const [w, h] = size(), at = (v, z) => (z >= 1 ? mid(v, 1 - z / 2, z / 2) : .5); photo.x = at(photo.x, w); photo.y = at(photo.y, h); bgs.classList.toggle('off', !photo.clear && w > .998 && h > .998); } cap.x = mid(cap.x, .02, .98); cap.s = mid(cap.s, MIN, MAX); cap.y = mid(cap.y, .02 - cap.s * .2, .98); };
  range.addEventListener('input', () => { const s = MIN * (MAX / MIN) ** (range.value / 1000), up = (s - cap.s) * (hat ? hat.k : .87) * .48; cap.x += Math.sin(cap.r) * up; cap.y -= Math.cos(cap.r) * up; cap.s = s; own = true; tidy(); kick(); });

  const P = new Map(); let G = null, hot = false;
  const at = (e) => { const r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.width }; };
  const onCap = (p, m = .03) => { const x = p.x - cap.x, y = p.y - cap.y, c = Math.cos(-cap.r), s = Math.sin(-cap.r); return Math.abs(x * c - y * s) < cap.s / 2 + m && Math.abs(x * s + y * c) < cap.s * (hat ? hat.k : .87) / 2 + m; };
  const slack = () => { const [w, h] = size(); return w > 1.004 || h > 1.004; };
  const pair = () => { const [a, b] = [...P.values()]; return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || .001, a: Math.atan2(b.y - a.y, b.x - a.x) } : { ...a, d: 0, a: 0 }; };
  const base = (what) => { G = P.size ? { what, from: pair(), cap: { ...cap }, photo: photo && { x: photo.x, y: photo.y, k: photo.k } } : null; };
  const level = (r) => { r = Math.atan2(Math.sin(r), Math.cos(r)); return Math.abs(r) < .045 ? 0 : r; };
  const look = (p) => { const x = p ? p.x - EYES.x : 0, y = p ? p.y - EYES.y : 0, d = Math.max(.25, Math.hypot(x, y)); goal.ex = x / d; goal.ey = y / d; };
  box.addEventListener('pointerdown', (e) => { if (!ready || e.button || P.size > 1) return; e.preventDefault(); const p = at(e), g = grip.contains(e.target), touch = e.pointerType === 'touch'; P.set(e.pointerId, p); let what = 'cap';
    if (g || (G && G.what === 'grip')) what = 'grip'; else if (P.size > 1) what = !photo || [...P.values(), pair()].some((q) => onCap(q, .06)) ? 'cap' : 'photo'; else if (!onCap(p)) what = photo ? (slack() ? 'photo' : 'cap') : touch ? 'none' : 'cap';
    base(what); if (what === 'none') return; hot = true; box.classList.add('mouse'); box.focus({ preventScroll: true }); try { box.setPointerCapture(e.pointerId); } catch (_) { } box.classList.add('hold'); look(p); kick(); });
  box.addEventListener('pointermove', (e) => { const p = at(e); if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse' && !photo) { look(p); kick(); } return; } P.set(e.pointerId, p); if (!G || G.what === 'none') return; const n = pair(), f = G.from;
    if (G.what === 'photo') { photo.k = mid(G.photo.k * (f.d ? n.d / f.d : 1), .1, 6); const z = photo.k / G.photo.k; photo.x = n.x + (G.photo.x - f.x) * z; photo.y = n.y + (G.photo.y - f.y) * z; }
    else if (G.what === 'grip') { const c = G.cap, a = { x: f.x - c.x, y: f.y - c.y }, b = { x: n.x - c.x, y: n.y - c.y }; cap.s = c.s * Math.hypot(b.x, b.y) / (Math.hypot(a.x, a.y) || .001); cap.r = level(c.r + Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x)); own = true; }
    else { let r = 0; if (f.d) { r = Math.atan2(Math.sin(n.a - f.a), Math.cos(n.a - f.a)); r = Math.abs(r) < .07 ? 0 : r - Math.sign(r) * .07; cap.s = mid(G.cap.s * n.d / f.d, MIN, MAX); cap.r = level(G.cap.r + r); } const z = cap.s / G.cap.s, c = Math.cos(cap.r - G.cap.r) * z, s = Math.sin(cap.r - G.cap.r) * z, ox = G.cap.x - f.x, oy = G.cap.y - f.y; cap.x = n.x + ox * c - oy * s; cap.y = n.y + ox * s + oy * c; own = true; }
    tidy(); look(G.what === 'cap' ? cap : p); kick(); });
  const drop = (e) => { if (!P.delete(e.pointerId)) return; if (P.size) { base(G ? G.what : 'cap'); return; } G = null; box.classList.remove('hold'); if (photo && Math.abs(photo.k - 1) < .06) { photo.k = 1; tidy(); } if (e.pointerType !== 'mouse') look(null); kick(); };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop); box.addEventListener('pointerleave', () => { if (P.size) return; hot = false; if (!photo) { look(null); kick(); } });
  box.addEventListener('wheel', (e) => { const p = at(e), c = onCap(p, 0) || !photo; if (!ready || (!hot && !e.ctrlKey)) return; const o = c ? cap : photo, key = c ? 's' : 'k', was = o[key], z = Math.exp(-mid(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120) * (e.ctrlKey ? .01 : .0016)); o[key] *= z; if (c) own = true; else { photo.x = p.x + (photo.x - p.x) * z; photo.y = p.y + (photo.y - p.y) * z; } tidy(); if (o[key] !== was || e.ctrlKey) e.preventDefault(); kick(); }, { passive: false });
  box.addEventListener('keydown', (e) => { box.classList.remove('mouse'); if (e.target !== box || e.metaKey || e.ctrlKey || e.altKey) return; const d = e.shiftKey ? .05 : .01, f = { ArrowLeft: () => { cap.x -= d; }, ArrowRight: () => { cap.x += d; }, ArrowUp: () => { cap.y -= d; }, ArrowDown: () => { cap.y += d; }, '+': () => { cap.s *= 1.04; }, '=': () => { cap.s *= 1.04; }, '-': () => { cap.s /= 1.04; }, '[': () => { cap.r -= .05; }, ']': () => { cap.r += .05; } }[e.key]; if (!f || !ready) return; e.preventDefault(); f(); own = true; tidy(); kick(); });

  let want = 0; const swap = async (c) => { if (c === color && hat) return; const n = ++want; let s; try { s = await sprite(c); } catch (_) { return toast(pick('Кепка не загрузилась', 'The cap did not load')); } if (n !== want) return; gone = hat; hat = s; color = c; L.t = gone ? 0 : 1; marks(); kick(); };
  const marks = () => { for (const [q, v] of [['wear', color], ['tint', tint]]) $$(`[data-${q}]`, root).forEach((b) => { const is = b.dataset[q] === v; b.setAttribute('aria-checked', is); b.tabIndex = is ? 0 : -1; }); };
  $('#wear-caps').addEventListener('click', (e) => { const b = e.target.closest('[data-wear]'); if (b) swap(b.dataset.wear); });
  bgs.addEventListener('click', (e) => { const b = e.target.closest('[data-tint]'); if (b) { tint = b.dataset.tint; marks(); kick(); } });
  for (const g of [$('#wear-caps'), bgs]) g.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); const l = $$('button', g), b = l[(l.indexOf(e.target) + d + l.length) % l.length]; b.focus(); b.click(); });

  const decode = async (f) => { try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (_) { const u = URL.createObjectURL(f); try { return await plain(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); } } };
  let turnNo = 0; const take = async (f) => { if (!f) return; const n = ++turnNo; root.classList.add('busy'); names();
    try { if (f.type && !/^image\//.test(f.type)) throw new Error('не картинка'); const b = await decode(f), w = b.naturalWidth || b.width || 1024, h = b.naturalHeight || b.height || 1024, z = Math.min(1, 2048 / Math.max(w, h)), c = sheet(w * z, h * z), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close(); if (n !== turnNo) return;
      let clear = false; if (!/jpe?g|hei[cf]/i.test(f.type)) { const t = sheet(48, 48), q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0, 48, 48); const d = q.getImageData(0, 0, 48, 48).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { clear = true; break; } }
      if (photo) photo.pic.width = photo.pic.height = 0; photo = { pic: c, x: .5, y: .5, k: 1, clear }; const [, hh] = size(); if (hh > 1) photo.y = hh / 2 - (hh - 1) * .3; if (!own) cap = { ...HEAD }; root.classList.add('mine'); tidy(); kick(); }
    catch (_) { toast(pick('Это фото не открылось, попробуйте JPG', 'This photo did not open, try a JPG')); } finally { if (n === turnNo) { root.classList.remove('busy'); names(); } } };
  file.addEventListener('change', () => { take(file.files[0]); file.value = ''; });
  root.addEventListener('dragover', (e) => e.preventDefault()); root.addEventListener('drop', (e) => { e.preventDefault(); take([...e.dataTransfer.files].find((f) => /^image\//.test(f.type))); });

  const UA = navigator.userAgent, ios = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), inside = /Telegram|; wv\)|FBA[NV]|Instagram|Twitter|Line\//i.test(UA) || !!(window.TelegramWebviewProxy || (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData)), finger = matchMedia('(pointer:coarse)').matches;
  const make = () => new Promise((ok, no) => { const c = sheet(1024, 1024); paint(c.getContext('2d'), 1024, null); c.toBlob((b) => (b ? ok(new File([b], FILE, { type: 'image/png' })) : no(new Error('пусто'))), 'image/png'); });
  let ready1024 = null; const show = (f) => { ready1024 = f; const r = new FileReader(); r.onload = () => { $('#wear-img').src = r.result; if (!out.open) out.showModal(); $('#wear-x').blur(); }; r.readAsDataURL(f); };
  $('#wear-save').addEventListener('click', async () => { if (!ready) return; const f = await make(); if (ios || inside) return show(f); const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: FILE }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); toast(pick('Картинка сохранена', 'Picture saved')); });
  const send = $('#wear-send'); try { send.hidden = !(navigator.canShare && navigator.canShare({ files: [new File(['x'], FILE, { type: 'image/png' })] })); } catch (_) { }
  send.addEventListener('click', () => { if (ready1024) navigator.share({ files: [ready1024] }).catch(() => {}); });
  $('#wear-x').onclick = () => out.close(); out.addEventListener('click', (e) => { if (e.target === out) out.close(); });

  const names = () => { $('#wear-pick').textContent = root.classList.contains('busy') ? pick('Открываю', 'Opening') : photo ? pick('Другое фото', 'Another photo') : pick('Выбрать фото', 'Choose a photo'); };
  on('lang', () => { names(); const n = (s, ru, e) => $(s).setAttribute('aria-label', pick(ru, e)); n('#wear-box', 'Кепка на поле. Стрелки двигают, плюс и минус меняют размер, квадратные скобки поворачивают', 'The cap. Arrows move it, plus and minus resize it, square brackets rotate it'); n('#wear-caps', 'Кепка', 'Cap'); n('#wear-bg', 'Фон', 'Background'); n('#wear-x', 'Закрыть', 'Close'); n('[data-wear=blue]', 'Синяя', 'Blue'); n('[data-wear=black]', 'Чёрная', 'Black'); [['#c5defb', 'Небо', 'Sky'], ['#0a5cff', 'Синий', 'Blue'], ['#ffffff', 'Белый', 'White'], ['#06122b', 'Чёрный', 'Black']].forEach(([c, ru, e]) => n(`[data-tint="${c}"]`, ru, e)); if (!ios && !finger) $('#wear-hold').textContent = pick('Нажмите правой кнопкой и сохраните картинку', 'Right-click the picture to save it'); });

  fit(); marks(); new ResizeObserver(fit).observe(box);
  const warm = async (h) => { for (const f of h.kid) { await rest(); f(); } };
  const io = new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; io.disconnect(); Promise.all([sprite(color), load(FACE).catch(() => null)]).then(async ([s, f]) => { await warm(s); await rest(); hat ||= s; face = f; ready = true; root.classList.add('ready'); fit(); await rest(); await warm(await sprite('black')); }).catch(() => {}); }, { rootMargin: '1100px 0px' }); io.observe(box);
})();
