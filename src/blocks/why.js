(() => {
  const { $, en, on, data, num, pick, CA } = M;
  en({ reH: 'Why there is a new contract', re1: 'On December 21 the old contracts of the stonks platform were hacked, MTONGA among them.', re3: 'The community issued the token again the same day.', caCopy: 'Copy the contract', mint: 'tokens, minting is closed for good', pool: 'DeDust pool since December 21, 2026' });
  const b = $('.re-plate'), ca = $('.re-ca', b);
  ca.setAttribute('aria-hidden', 'true');
  ca.innerHTML = CA.match(/.{4}/g).map((q, k) => `<span>${[...q].map((c, i) => `<i style="--i:${k * 4 + i}">${c}</i>`).join('')}</span>`).join('');
  b.addEventListener('click', () => { ca.classList.remove('re-hit'); void ca.offsetWidth; ca.classList.add('re-hit'); });
  on('lang', () => b.setAttribute('aria-label', `${pick('Скопировать контракт', 'Copy the contract')} ${CA}`));
  on('data', () => { if (data.token) $('#r-sup').textContent = num(data.token.supply); });
})();
