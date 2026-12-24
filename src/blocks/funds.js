(() => {
  const { $, $$, FUNDS, en, on, data, num, usd, calm, pick } = M, { Lens } = window;
  en({ fDex: 'DEX fund', fX: 'X verification', send: 'Send GRAM', moves: 'All transfers', raised: 'in the\u00a0wallet' });
  const box = $('#vault');
  on('lang', () => { for (const [k, ru, e] of [['dex', 'в фонд DEX', 'the DEX fund'], ['x', 'на верификацию в X', 'X verification']]) { const t = $(`[data-fund=${k}]`); $('.fu-qr', t).setAttribute('aria-label', pick(`QR-код для перевода ${ru}`, `QR code for ${e}`)); $('.fu-addr', t).setAttribute('aria-label', pick(`Скопировать адрес для перевода ${ru}`, `Copy the address for ${e}`)); } });
  for (const k of ['dex', 'x']) { const t = $(`[data-fund=${k}]`), b = $('.fu-qr', t); b.onclick = () => M.qr({ text: `ton://transfer/${FUNDS[k]}`, title: $('h3', t).textContent, note: FUNDS[k], from: b }); }
  const shown = {}; let near = calm; const put = (k) => { const v = data.funds && data.funds[k], t = $(`[data-fund=${k}]`), e = $('[data-sum]', t); if (v === undefined || !near) return;
    $('[data-usd]', t).textContent = v > 0 && data.market ? `≈ ${usd(v * data.market.native_usd)}` : ''; if (v === null) { e.textContent = '—'; return; }
    e.style.setProperty('--k', Math.min(1, 3.4 / num(v, v < 10 ? 2 : 0).length)); const say = (x) => { e.textContent = num(x, v < 10 ? 2 : 0); }, from = shown[k] || 0; shown[k] = v; if (calm || innerWidth <= 820 || from === v) return say(v);
    const t0 = performance.now(), step = (n) => { if (shown[k] !== v) return; const q = Math.min(1, (n - t0) / 1100); say(from + (v - from) * (1 - (1 - q) ** 4)); if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  const all = () => { put('dex'); put('x'); }; on('data', all);
  if (!near) { const io = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { io.disconnect(); near = true; all(); } }, { rootMargin: '0px 0px -15% 0px' }); io.observe($('.fu', box)); }
  $$('.fu', box).forEach((e) => Lens.attach(e, { rim: 24, shift: 30 }));
})();
