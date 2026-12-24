(() => {
  const { $$, now, fire, calm } = M, NAME = { '/': 'index', '/plan': 'plan', '/price': 'price', '/funds': 'funds', '/caps': 'caps', '/community': 'community' }, T = {}, tab = (k) => (T[k] ||= { k, subs: {} });
  const url = (k) => (k === 'index' ? '/' : `/${k}`), pos = {}; let cur = null, turn = 0, ids = Date.now(), at = 0;

  M.tab = (k, run) => { tab(k).run = run; if (!cur) { cur = tab(k); Object.assign(cur, { main: document.querySelector('main'), need: document.body.dataset.need, title: document.title, tint: theme().content }); now.subs = cur.subs; begin(cur); } };
  const theme = () => document.querySelector('meta[name=theme-color]');

  function begin(t) {
    const root = t.main, own = Object.create(M, Object.fromEntries(Object.entries({
      $: (s, r) => (r ? r.querySelector(s) : root.querySelector(s) || document.querySelector(s)), $$: (s, r) => [...(r || root).querySelectorAll(s)], on: (ev, fn) => { (t.subs[ev] ||= []).push(fn); },
    }).map(([n, value]) => [n, { value, writable: true, enumerable: true }])));
    const RO = class extends ResizeObserver { constructor(f) { super((l, o) => { if (root.isConnected) f(l, o); }); } };
    t.live = true; t.run(own, RO); M.slide(root);
  }

  const code = (k) => new Promise((ok, no) => { if (tab(k).run) return ok(); const s = document.createElement('script'); s.src = `/tab-${k}.js${M.V}`; s.onload = () => (tab(k).run ? ok() : no(new Error(k))); s.onerror = () => { s.remove(); no(new Error(k)); }; document.head.append(s); });
  const ready = (k) => { const t = tab(k); return t.main ? Promise.resolve(t) : (t.wait ||= (async () => {
    const r = await fetch(url(k), { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html'), js = d.querySelector('script[src*="app-"]'), main = d.querySelector('main'); if (!main || new URL(js.getAttribute('src'), location.origin).search !== M.V) throw new Error('версия');
    await code(k); M.learn(main);
    const box = document.querySelector('symbol[id^="g-"]'); for (const s of d.querySelectorAll('symbol[id^="g-"]')) if (!document.getElementById(s.id)) (box ? box.parentNode : document.querySelector('svg')).append(document.adoptNode(s));
    Object.assign(t, { need: d.body.dataset.need, title: d.title, tint: d.querySelector('meta[name=theme-color]').content }); t.main = document.adoptNode(main); return t; })().finally(() => { t.wait = null; })); };

  function show(t, y, hash) {
    $$('dialog[open]').forEach((d) => d.close()); const was = cur, b = document.body; cur = t; now.subs = t.subs; M.page = b.dataset.page = t.k; b.dataset.need = t.need; b.style.cursor = ''; document.title = t.title; theme().content = t.tint;
    was.main.replaceWith(t.main); scrollTo({ top: y, behavior: 'instant' });
    if (!t.live) begin(t); M.words(t.main); const l = document.documentElement.lang; if (t.lang !== l) { t.lang = l; fire(t.subs, 'lang'); t.tick = -1; } if (t.tick !== now.tick) { t.tick = now.tick; fire(t.subs, 'data'); }
    fire(t.subs, 'show'); M.emit('page'); const e = hash && document.getElementById(hash); if (e) e.scrollIntoView({ behavior: 'instant', block: 'start' }); else if (y) scrollTo({ top: y, behavior: 'instant' }); M.pull();
  }

  const frame = () => new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 60); });
  async function open(u, how, y = 0) { const n = ++turn, k = NAME[u.pathname]; let t; try { [t] = await Promise.all([ready(k), frame()]); } catch (_) { if (n === turn) { if (how === 'back') location.reload(); else location.href = u.href; } return; } if (n !== turn) return;
    if (cur) { cur.lang = document.documentElement.lang; cur.tick = now.tick; } if (how !== 'back') { if (how !== 'again') { pos[at] = scrollY; at = ++ids; } history[how === 'again' ? 'replaceState' : 'pushState']({ at }, '', u.pathname + u.search + u.hash); } if (t === cur) { scrollTo({ top: y, behavior: 'instant' }); fire(t.subs, 'show'); const e = u.hash && document.getElementById(u.hash.slice(1)); if (e) e.scrollIntoView({ block: 'start' }); return; } show(t, y, u.hash.slice(1)); }
  M.go = (href, again) => { const u = new URL(href, location.href); if (!NAME[u.pathname] || u.origin !== location.origin) { location.href = href; return; } open(u, again ? 'again' : ''); };

  document.addEventListener('click', (e) => { if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.origin !== location.origin || a.hasAttribute('download')) return; const k = NAME[a.pathname]; if (!k || (k === cur.k && a.hash)) return; e.preventDefault(); if (k === cur.k && !a.search) { turn++; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } else M.go(a.href); });
  document.addEventListener('pointerdown', (e) => { const a = e.target.closest && e.target.closest('a[href^="/"]'), k = a && NAME[a.pathname]; if (k) ready(k).catch(() => {}); }, { passive: true });

  history.scrollRestoration = 'auto'; at = history.state && history.state.at ? history.state.at : ids; history.replaceState({ ...history.state, at }, ''); addEventListener('load', () => setTimeout(() => { history.scrollRestoration = 'manual'; }, 400)); addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; }); addEventListener('pageshow', (e) => { if (e.persisted) history.scrollRestoration = 'manual'; });
  addEventListener('popstate', (e) => { const k = NAME[location.pathname], id = e.state && e.state.at; pos[at] = scrollY; if (!k) return location.reload(); if (id) at = id; if (k === cur.k) { turn++; if (id && pos[id] != null) scrollTo({ top: pos[id], behavior: 'instant' }); return; } open(new URL(location.href), 'back', pos[at] || 0); });

  const rest = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 120);
  addEventListener('load', () => setTimeout(async () => { const net = navigator.connection || {}; if (net.saveData) return; for (const k of Object.values(NAME)) { if (k === cur.k) continue; await new Promise(rest); await ready(k).catch(() => {}); } M.pull(true);
    for (const t of Object.values(T)) if (t !== cur && t.main) { await new Promise(rest); $$('img[loading=lazy][src]', t.main).slice(0, 3).forEach((e) => { const i = new Image(); if (e.srcset) { i.sizes = e.sizes; i.srcset = e.srcset; } i.src = e.src; }); } }, 700));
})();
