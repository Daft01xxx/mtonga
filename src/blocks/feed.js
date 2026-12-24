(() => {
  const { $, en, on, pick, isRu, loc, api } = M, box = $('#feed'), list = $('#feed-list'), more = $('#feed-more'), one = $('#feed-one'), KEY = 'mt-feed', STEP = 6; if (!box) return;
  en({ feedH: 'News', feedMore: 'Show more' });
  let all = [], left = 3, up = false;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const day = (at) => { const d = new Date(at * 1000); return d.toLocaleDateString(loc(), { day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) }); };
  const words = (e) => (isRu() ? [e.title, e.text] : [e.title_en || e.title, e.text_en || e.text]).map((x) => String(x || '').trim());

  const links = (p, text) => { p.textContent = ''; text.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)»])/).forEach((t, i) => { if (i % 2) { const a = make('a', '', t.replace(/^https?:\/\/(www\.)?/, '')); a.href = t; a.target = '_blank'; a.rel = 'noopener'; p.append(a); } else if (t) p.append(t); }); };
  const open = (e) => { const [title, text] = words(e), img = $('#feed-one-img'); img.hidden = !e.photo; if (e.photo) img.src = e.photo; else img.removeAttribute('src'); $('#feed-one-at').textContent = day(e.at); $('#feed-one-h').textContent = title; links($('#feed-one-p'), text); one.showModal(); $('#feed-in').scrollTop = 0; $('#feed-x').blur(); };
  $('#feed-x').onclick = () => one.close(); one.addEventListener('click', (e) => { if (e.target === one) one.close(); });

  const card = (e, i) => { const [title, text] = words(e), c = make('article', `feed-card ${i === 0 ? 'feed-top' : i < 3 ? 'feed-side' : 'feed-rest'}${e.photo ? '' : ' bare'}${title.length > 34 ? ' long' : ''}`), t = make('div', 'feed-text'), h = make('h3', '', title), p = make('p', '', text), at = make('time', '', day(e.at)); at.dateTime = new Date(e.at * 1000).toISOString();
    if (e.photo) { const g = make('img'); g.alt = ''; g.loading = 'lazy'; g.decoding = 'async'; g.src = e.photo; g.onerror = () => { g.remove(); c.classList.add('bare'); }; c.append(g); }
    t.append(h); if (text) t.append(p); t.append(at); c.append(t); return c; };
  const whole = () => [...list.children].map((c) => { const p = $('p', c); return [c, p && (p.scrollHeight > p.clientHeight + 2 || /https?:\/\//.test(p.textContent))]; }).forEach(([c, need], i) => { const h = $('h3', c), has = $('.feed-read', c); if (need && !has) { const b = make('button', 'feed-read', h.textContent); b.type = 'button'; b.onclick = () => open(all[i]); h.textContent = ''; h.append(b); } else if (!need && has) h.textContent = has.textContent; });
  const tail = () => { list.dataset.tail = Math.max(0, list.children.length - 3) % 3; };
  const draw = () => { const n = Math.min(left, all.length); list.dataset.n = Math.min(3, n); list.replaceChildren(...all.slice(0, n).map(card)); more.hidden = n >= all.length; tail(); whole(); };
  more.addEventListener('click', () => { const from = list.children.length; left += STEP; const fresh = all.slice(from, left).map((e, i) => card(e, from + i)); list.append(...fresh); more.hidden = left >= all.length; tail(); whole(); });

  const show = () => { if (up) return; up = true; box.hidden = false; draw(); };
  const mark = make('i'); mark.style.cssText = 'display:block;height:0'; mark.setAttribute('aria-hidden', 'true');
  const place = () => { if (up || !all.length || mark.isConnected) return; box.before(mark); const io = new IntersectionObserver((l) => { const e = l.at(-1); if (!e.isIntersecting && e.boundingClientRect.top > innerHeight) { io.disconnect(); show(); mark.remove(); } }, { rootMargin: '0px 0px 200px 0px' }); io.observe(mark); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  try { all = JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { all = []; } if (all.length) show();
  on('lang', () => { if (up) draw(); });
  let was = 0; new ResizeObserver(() => { if (up && list.clientWidth !== was) { was = list.clientWidth; whole(); } }).observe(list);
  api('events').then(({ events }) => { if (!Array.isArray(events)) return; try { if (events.length) localStorage.setItem(KEY, JSON.stringify(events)); else localStorage.removeItem(KEY); } catch (_) { }
    if (same(events, all)) return; const far = !up || box.getBoundingClientRect().top > innerHeight; if (up && !far) return; all = events; if (!up) return place(); if (all.length) draw(); else { up = false; box.hidden = true; } }).catch(() => {});
})();
