(() => {
  const { $, en, on, data, num, pick } = M, p = $('#mg-p'); if (!p) return;
  en({ mgH: 'Our merch', mgGo: 'Choose a cap' });
  on('data', () => { const s = data.shop; $('b', p).textContent = s && s.rub ? `${num(s.rub)} ₽` : '\u00a0'; $('span', p).textContent = s && s.left > 0 ? pick(`Осталось ${num(s.left)}`, `${num(s.left)} left`) : ''; });
})();
