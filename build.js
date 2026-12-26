const fs = require('fs'), path = require('path'), S = path.join(__dirname, 'src'), rd = (f) => (fs.existsSync(path.join(S, f)) ? fs.readFileSync(path.join(S, f), 'utf8') : '');
const PAGES = {
  index: { tab: 1, blocks: ['hero', 'plan', 'price', 'merch', 'cards', 'perks', 'feed', 'people', 'foot'], need: 'market chart holders shop', title: 'MTONGA: Make TON Great Again', desc: 'MTONGA, мем-токен сообщества в сети TON. Цена, контракт, сборы, кепки и MTONGA CARD.' },
  plan: { tab: 1, blocks: ['plan', 'foot'], need: '', title: 'План Дурова для TON, MTONGA', desc: 'План Дурова для TON: семь шагов по порядку.' },
  price: { tab: 1, blocks: ['price', 'deals', 'swap', 'why', 'foot'], need: 'market chart holders', title: 'Цена MTONGA', desc: 'Цена и график MTONGA, сделки, капитализация, держатели и контракт.' },
  funds: { tab: 1, blocks: ['funds', 'foot'], need: 'funds market', title: 'Сборы MTONGA', desc: 'Два открытых кошелька MTONGA: фонд DEX и верификация в X.' },
  caps: { tab: 1, blocks: ['caps', 'shop', 'wear', 'foot'], need: 'shop', title: 'Кепки MTONGA', desc: 'Синяя и чёрная кепка MTONGA, цена и заказ.' },
  community: { tab: 1, blocks: ['people', 'ask', 'foot'], need: 'shop', title: 'Сообщество MTONGA', desc: 'Чат, бот и X сообщества MTONGA, вопросы перед покупкой.' },
  order: { blocks: ['order'], need: 'shop', title: 'Заказ кепки MTONGA', desc: 'Кепка MTONGA: оформление заказа.', hide: true },
  me: { blocks: ['me'], need: 'shop market', title: 'Мой MTONGA', desc: 'Баланс, карта и заказы.', hide: true },
  card: { blocks: ['mycard', 'perks'], icons: ['arrow-clockwise', 'download-simple', 'share-network', 'qr-code'], need: 'shop market', title: 'MTONGA CARD', desc: 'MTONGA CARD: карта держателя от 1 000 000 MTONGA.' },
  holder: { blocks: ['holder'], icons: ['telegram-logo', 'arrow-clockwise', 'qr-code'], need: 'shop', title: 'Карта держателя MTONGA', desc: 'MTONGA CARD: карта держателя и его Telegram.', hide: true },
  in: { blocks: ['signin'], need: '', title: 'Подтверждение входа MTONGA', desc: 'Подтверждение входа.', hide: true },
  admin: { blocks: ['admin'], need: '', title: 'Управление MTONGA', desc: 'Для администраторов.', hide: true }
};
const FIRST = ['bar', 'wallet'], LAST = ['buy', 'qr'], ALL = [...new Set([...FIRST, ...Object.values(PAGES).flatMap((p) => p.blocks), ...LAST])];
const mark = (t, k, p) => { const at = { order: 'caps', index: '' }[k] ?? k; return t.replaceAll(`<a href="/${at}"`, `<a class="on" aria-current="page" href="/${at}"`).replace('class="bar"', p.tab && k !== 'index' ? 'class="bar past"' : 'class="bar"'); };
const html = (k, only) => { const p = PAGES[k], put = (n) => (rd(`blocks/${n}-${k}.html`) || rd(`blocks/${n}.html`)).trim(), v = { title: p.title, desc: p.desc, path: k === 'index' ? '' : k, js: k, page: k, tab: p.tab ? ' data-tab' : '', theme: k === 'index' ? '#c5defb' : '#f4f8fe', need: p.need, robots: p.hide ? '<meta name="robots" content="noindex">\n' : '', first: mark(FIRST.map(put).join('\n\n'), k, p), main: p.blocks.filter((n) => !only || only.includes(n)).map(put).filter(Boolean).join('\n\n'), last: LAST.map(put).join('\n\n') }; 
  const used = [...new Set([v.first, v.main, v.last, js(k)].join('\n').match(/#g-[\w-]+/g) || []), ...(p.icons || []).map((n) => `#g-${n}`)].map((x) => x.slice(3)).filter((n, i, l) => l.indexOf(n) === i), I = JSON.parse(rd('icons.json') || '{}'), lost = used.filter((n) => !I[n]); if (lost.length) console.error('нет значков:', lost.join(' '));
  v.icons = used.some((n) => I[n]) ? `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${used.filter((n) => I[n]).map((n) => `<symbol id="g-${n}" viewBox="0 0 256 256"><g fill="currentColor" stroke="none">${I[n].map((d) => `<path d="${d}"/>`).join("")}</g></symbol>`).join('')}</svg>\n\n` : '';
  return rd('page.html').replace(/\{\{(\w+)\}\}/g, (_, n) => v[n] ?? ''); };
const run = (list, only) => list.filter((n) => !only || only.includes(n)).map((n) => { const t = rd(`blocks/${n}.js`); return t && `try {\n${t}\n} catch (e) { console.error('${n}', e); }`; }).filter(Boolean);
const tab = (k, only) => `M.tab('${k}', function (M, ResizeObserver) {\n${run(PAGES[k].blocks, only).join('\n')}\n});\n`;
const js = (k, only) => (PAGES[k].tab ? [rd('core.js'), ...run([...FIRST, ...LAST]), rd('tabs.js'), tab(k, only), 'M.start();\n'] : [rd('core.js'), ...run(FIRST), ...run(PAGES[k].blocks, only), ...run(LAST), 'M.start();\n']).join('\n');
const css = () => [rd('core.css'), ...ALL.map((n) => rd(`blocks/${n}.css`))].join('\n');
Object.assign(exports, { PAGES, html, js, tab, css });
if (require.main === module) { const put = (f, t) => fs.writeFileSync(path.join(__dirname, f), t); put('style.css', css()); for (const k in PAGES) { if (!PAGES[k].blocks.some((n) => rd(`blocks/${n}.html`))) continue; put(`${k}.html`, html(k)); put(`app-${k}.js`, js(k)); if (PAGES[k].tab) put(`tab-${k}.js`, tab(k)); } console.log('собрано'); }
