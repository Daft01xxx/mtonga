(() => {
  const { $, $$, en, on, data, num, pick, isRu, get, calm } = M, box = $('#shop'); if (!box) return;
  en({ capH: 'MTONGA cap', blue: 'Blue', black: 'Black', order: 'Order a cap', landsH: 'Where we deliver' });

  const NONE = 'polygon(0 0,0 0,-22% 100%,-22% 100%)', FULL = 'polygon(0 0,122% 0,100% 100%,-22% 100%)', GONE = 'polygon(122% 0,122% 0,100% 100%,100% 100%)';
  let z = 1; const keys = $$('[data-pick]', box);
  const paint = (c) => {
    if (box.dataset.color === c) return; box.dataset.color = c; keys.forEach((b) => { const me = b.dataset.pick === c; b.setAttribute('aria-checked', String(me)); b.tabIndex = me ? 0 : -1; }); way();
    const o = box.getBoundingClientRect(); z++;
    $$('.ph', box).forEach((p) => { const i = $(`[data-cap=${c}]`, p), r = p.getBoundingClientRect(); i.style.zIndex = z; if (calm || !i.animate) return;
      i.animate({ clipPath: [NONE, FULL] }, { duration: 620 + r.width * .55, delay: (r.left - o.left) * .32 + Math.max(0, r.top - o.top) * .12, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' }); });
    if (!calm) $('.s-ink', box).animate({ clipPath: c === 'black' ? [NONE, FULL] : [FULL, GONE], visibility: ['visible', 'visible'] }, { duration: 720, delay: innerWidth > 1080 ? 240 : 60, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' });
  };
  keys.forEach((b, n) => { b.addEventListener('click', () => paint(b.dataset.pick)); b.addEventListener('keydown', (e) => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); const t = keys[1 - n]; t.focus(); paint(t.dataset.pick); }); });

  let more = null; const one = new Intl.PluralRules('ru'), form = (n, a) => a[{ one: 0, few: 1 }[one.select(n)] ?? 2];
  const draw = () => { const s = data.shop, m = (s && s.lands && { lands: s.lands, max: s.max }) || more;
    if (s) { $('#s-rub').textContent = `${num(s.rub)} ₽`; $('#s-gram').textContent = s.rate ? `≈ ${num(s.rub / s.rate)} GRAM` : '\u00a0'; $('#s-left').textContent = pick(`Тираж ${num(s.all)}, осталось ${num(s.left)}`, `${num(s.left)} of ${num(s.all)} left`); }
    if (!m) return;
    $('#s-max').hidden = !(m.max > 1); $('#s-max').textContent = pick(`До ${num(m.max)} ${form(m.max, ['кепки', 'кепок', 'кепок'])} в одном заказе`, `Up to ${num(m.max)} caps per order`);
    const n = m.lands.length; $('#s-to').hidden = !n; $('#s-to').classList.remove('soon'); $('#s-to span').textContent = pick(`Доставка в ${n} ${form(n, ['страну', 'страны', 'стран'])}`, `Delivery to ${n} ${n === 1 ? 'country' : 'countries'}`);
    const l = $('#lands ul'), key = document.documentElement.lang + m.lands; if (l.dataset.key === key) return; l.dataset.key = key; let name = (c) => c; try { const d = new Intl.DisplayNames([isRu() ? 'ru' : 'en'], { type: 'region' }); name = (c) => d.of(c); } catch (_) { }
    l.replaceChildren(...m.lands.map(name).sort((a, b) => a.localeCompare(b)).map((t) => { const e = document.createElement('li'); e.textContent = t; return e; })); };
  const go = $('.s-text>.btn', box), way = () => { const o = !(data.shop && data.shop.sales === false); go.href = o ? `/order?c=${box.dataset.color}` : 'https://mtonga.tonclub.club/caps'; if (o) { go.removeAttribute('target'); go.removeAttribute('rel'); } else { go.target = '_blank'; go.rel = 'noopener'; } };
  on('data', draw); on('data', way); way();
  const near = new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; near.disconnect(); if (data.shop && data.shop.lands) return; get('/api/site').then((s) => { if (Array.isArray(s.countries)) { more = { lands: s.countries, max: s.max_qty }; draw(); } }).catch(() => {}); }, { rootMargin: '900px' }); near.observe(box);

  const lands = $('#lands'), open = $('#s-to button'), show = (y) => { lands.classList.toggle('on', y); lands.inert = !y; open.setAttribute('aria-expanded', String(y)); (y ? $('.lands-x', lands) : open).focus({ preventScroll: true }); };
  open.addEventListener('click', () => show(true)); $('.lands-x', lands).addEventListener('click', () => show(false)); lands.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
})();
