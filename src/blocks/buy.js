(() => {
  const { $, en, on, pick, calm } = M; en({ wTonkit: 'Wallet with swaps in Telegram', wBot: 'Trading bot', wBot2: 'Trading bot' });
  const buy = $('#buy'), x = $('#buy-x'); let from = null;
  on('lang', () => x.setAttribute('aria-label', pick('Закрыть', 'Close')));
  const open = () => { buy.classList.remove('out'); buy.style.transform = ''; buy.showModal(); const w = $('.way', buy); w.focus({ preventScroll: true }); w.blur(); };
  const shut = () => { if (!buy.open || buy.classList.contains('out')) return; if (calm) return buy.close(); buy.classList.add('out'); buy.style.transition = buy.style.transform = ''; setTimeout(() => { buy.close(); buy.classList.remove('out'); if (from && from.isConnected) from.focus({ preventScroll: true }); if (from) from.blur(); }, 300); };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-buy]'); if (b) { from = b; open(); } });
  x.onclick = shut; buy.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  let g = null, out = false; buy.addEventListener('pointerdown', (e) => { out = e.target === buy && away(e); if (e.pointerType === 'mouse' || innerWidth > 820 || buy.scrollTop > 0) return; g = { id: e.pointerId, y: e.clientY, last: e.clientY, t: e.timeStamp, v: 0, on: false }; });
  const away = (e) => { const r = buy.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  buy.addEventListener('click', (e) => { if (e.target === buy && out && away(e)) shut(); });
  buy.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; const d = e.clientY - g.y; if (!g.on) { if (Math.abs(d) < 8) return; g.on = true; g.y = e.clientY; g.last = e.clientY; try { buy.setPointerCapture(g.id); } catch (_) { } buy.style.transition = 'none'; buy.style.animation = 'none'; return; } const dt = Math.max(1, e.timeStamp - g.t); g.v += ((e.clientY - g.last) / dt - g.v) * .5; g.last = e.clientY; g.t = e.timeStamp; const k = e.clientY - g.y; buy.style.transform = `translateY(${k > 0 ? k : k * .15}px)`; });
  const end = (e) => { if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (!q.on) return; const d = q.last - q.y; buy.style.transition = ''; buy.style.animation = 'none'; if (d > 110 || q.v > .55) { void buy.offsetHeight; shut(); } else buy.style.transform = ''; setTimeout(() => { if (!g) buy.style.animation = ''; }, 700); };
  buy.addEventListener('pointerup', end); buy.addEventListener('pointercancel', end);
})();
