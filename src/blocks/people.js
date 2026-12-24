(() => {
  const { $, $$, en, calm } = M, club = $('#club'); if (!club) return;
  en({ tw: 'On X', chat: 'Telegram chat', bot: 'Bot' });

  if (!calm && matchMedia('(hover:hover)').matches) $$('.pic', club).forEach((c) => { c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); c.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); }); c.addEventListener('pointerleave', () => { c.style.removeProperty('--px'); c.style.removeProperty('--py'); }); });
})();
