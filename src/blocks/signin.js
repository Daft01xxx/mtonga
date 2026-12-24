(() => {
  const { $, en, pick, api } = M, form = $('#in-form'); if (!form) return;
  en({ inH: 'Enter the number from the site', inP: 'It is shown in large digits where you tapped “Sign in”.', inGo: 'Confirm', inNo: 'Not me' });
  const g = /^#([0-9a-f]{32})\.([\w-]{32})(\.0)?$/.exec(location.hash), num = $('#in-num'), go = $('#in-go'), h = $('#in-h'), p = $('#in-p'); history.replaceState(null, '', '/in');
  const end = (a, b) => { form.classList.add('end'); h.removeAttribute('data-t'); p.removeAttribute('data-t'); h.textContent = a; p.textContent = b; };
  const dead = () => end(pick('Ссылка не работает', 'This link has expired'), pick('Вернитесь на сайт и нажмите «Войти» ещё раз.', 'Go back to the site and tap “Sign in” again.'));
  const send = async (n) => { go.disabled = true; try {
    const r = await api('tg/answer', { hash: g[1], token: g[2], num: n });
    if (r.state === 'ok') end(pick('Готово', 'Done'), pick('Возвращайтесь на страницу, где вы входили.', 'Go back to the page where you were signing in.'));
    else if (r.state === 'no') end(pick('Отменено', 'Cancelled'), n ? pick('Число не то. На сайте можно начать заново.', 'Wrong number. You can start again on the site.') : pick('По этой ссылке никто не войдёт.', 'Nobody gets in with this link.'));
    else dead(); } catch (e) { p.removeAttribute('data-t'); p.textContent = e.text; check(); } };
  const check = () => { num.value = num.value.replace(/\D/g, '').slice(0, 2); go.disabled = num.value.length !== 2; };
  M.on('lang', () => { if (!g) dead(); }); if (!g) return;
  num.addEventListener('input', check); check(); form.addEventListener('submit', (e) => { e.preventDefault(); if (!go.disabled) send(Number(num.value)); }); $('#in-no').addEventListener('click', () => send(0)); if (g[3]) send(0); else num.focus();
})();
