'use strict';
const test = require('node:test'), assert = require('node:assert'), http = require('node:http'), { up, till, URL_ } = require('./who');
const flat = (m) => m.reply_markup.inline_keyboard.flat(), html = (m) => (m.rich_message ? m.rich_message.html : m.text), edits = (w, n) => w.tg.seen.filter(([m, b]) => m === 'editMessageText' && b.chat_id === n).map((x) => x[1]), said = (w) => w.tg.seen.filter((x) => x[0] === 'answerCallbackQuery').map((x) => x[1]);
const tap = async (w, n, data) => { const e = edits(w, n).length, a = said(w).length; w.tg.press(n, data); await till(() => said(w).length > a); const alert = said(w).at(-1); if (alert.show_alert) return { alert: alert.text }; return till(() => edits(w, n)[e]); };
const go = async (w, n, text, o) => { const k = w.tg.to(n).length; w.tg.say(n, text, {}, o); return till(() => w.tg.to(n)[k]); };
const holder = async (w, n, seed, percent) => { const g = w.guest(); await w.login(g, n); return { g, raw: await w.connect(g, seed, percent) }; };

test('каждый раздел открывается, и каждая кнопка в нём работает', async () => {
  const w = await up({ admins: [99] }); try {
    await holder(w, 5, 1, 0.2); await tap(w, 5, 'm:issue'); const m = await go(w, 5, '/start'); assert.match(html(m), /img\/bot\/flag\.mp4/); assert.match(html(m), /t\.me\/maketongreatagainchat/); assert.match(html(m), /x\.com\/newmtonga/); assert.ok(!flat(m).some((b) => b.url && b.url.includes('/admin')), 'управление видит только админ');
    const seen = new Set(), queue = flat(m).filter((b) => b.callback_data).map((b) => b.callback_data);
    while (queue.length) { const d = queue.shift(); if (seen.has(d) || /^m:lang/.test(d)) continue; seen.add(d); w.clock.t += 3; const r = await tap(w, 5, d); if (r.alert) { assert.match(r.alert, /Золотая/, `${d}: ${r.alert}`); continue; } for (const b of flat(r)) { assert.equal(['callback_data', 'url', 'web_app', 'copy_text'].filter((k) => b[k]).length, 1, JSON.stringify(b)); assert.ok(b.text && !/undefined|null/.test(JSON.stringify(b)), JSON.stringify(b)); if (b.callback_data) queue.push(b.callback_data); } assert.ok(!/undefined|NaN|null/.test(html(r)), `${d}: ${html(r)}`); assert.ok(flat(r).some((b) => b.icon_custom_emoji_id)); }
    for (const d of ['m:card', 'm:color', 'm:nick', 'm:fuse', 'm:invite', 'm:orders', 'm:caps', 'm:plan', 'm:help', 'm:price:day', 'm:price:week']) assert.ok(seen.has(d), `не дошли до ${d}`);
    for (const c of ['card', 'orders', 'price', 'caps', 'plan', 'help', 'market', 'support', 'непонятное']) { w.clock.t += 61; assert.ok(html(await go(w, 5, `/${c}`)).length > 20, c); } assert.ok(flat(await go(w, 99, '/start')).some((b) => b.url === `${URL_}/admin`));
  } finally { await w.stop(); }
});

test('карта: без кошелька, мало монет, выпуск, цвет, золото, ник', async () => {
  const w = await up(); try {
    assert.match(html(await tap(w, 7, 'm:card')), /Подключите кошелёк/); assert.ok((await tap(w, 7, 'm:issue')).alert);
    const { raw } = await holder(w, 5, 1, 0.05); let r = await tap(w, 5, 'm:card'); assert.match(html(r), /не хватает/); assert.ok(!JSON.stringify(r).includes('m:issue')); assert.match((await tap(w, 5, 'm:issue')).alert, /Не хватает/, 'обойти кнопкой нельзя');
    w.share.set(raw, 0.2); r = await tap(w, 5, 'm:card'); assert.ok(flat(r).some((b) => b.callback_data === 'm:issue')); r = await tap(w, 5, 'm:issue'); const card = () => w.store.one('SELECT * FROM cards'), id = card().id; assert.match(html(r), new RegExp(`api/pic/card/${id}\\.png`)); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM cards').n, 1); await tap(w, 5, 'm:issue'); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM cards').n, 1);
    r = await tap(w, 5, 'm:wear:violet:violet'); assert.equal(card().base, 'violet'); assert.equal(flat(r).find((b) => b.style === 'success').callback_data, 'm:wear:violet:violet'); assert.match((await tap(w, 5, 'm:wear:gold:gold')).alert, /Золотая карта/); assert.ok((await tap(w, 5, 'm:wear:black:gold')).alert, 'чужого сочетания нет'); assert.ok((await tap(w, 5, 'm:wear:хх:1')).alert); assert.equal(card().base, 'violet');
    await tap(w, 5, 'm:nick'); assert.match((await go(w, 5, 'плохой ник!')).text, /латинские/); assert.equal(card().nick, ''); assert.match(html(await go(w, 5, 'good_nick')), /good_nick/); assert.equal(card().nick, 'good_nick'); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM threads').n, 0, 'ник не ушёл в поддержку');
    await go(w, 5, 'а это вопрос'); assert.equal(w.store.one('SELECT text FROM messages').text, 'а это вопрос', 'после ника текст снова идёт в поддержку'); await tap(w, 5, 'm:nick'); w.clock.t += 700; w.tg.say(5, 'поздно'); await till(() => w.store.one('SELECT COUNT(*) AS n FROM messages').n === 2); assert.equal(card().nick, 'good_nick'); await tap(w, 5, 'm:nickme'); assert.equal(card().nick, 'user5'); await tap(w, 5, 'm:nickno'); assert.equal(card().nick, '');
    w.share.set(raw, 0.01); w.clock.t += 700; assert.match(html(await tap(w, 5, 'm:card')), /не действует/); assert.ok((await tap(w, 5, 'm:wear:blue:blue')).alert, 'монеты ушли — вид не меняется');
  } finally { await w.stop(); }
});

test('слияние: приглашение из бота открывается у друга, своё отличает', async () => {
  const w = await up(); try {
    const a = await holder(w, 5, 1, 0.2); await holder(w, 6, 2, 0.2); await tap(w, 5, 'm:issue'); await tap(w, 6, 'm:issue'); const code = /start=m_([\w-]{32})/.exec(html(await tap(w, 5, 'm:invite')))[1];
    const m = await go(w, 6, `/start m_${code}`); assert.match(html(m), /зовёт слить/); assert.equal(flat(m)[0].web_app.url, `${URL_}/card?m=${code}`); assert.match(html(await go(w, 5, `/start m_${code}`)), /ваше приглашение/); assert.match(html(await go(w, 6, `/start m_${'A'.repeat(32)}`)), /не действует/); assert.equal((await a.g.get(`/api/card/invite/${code}`)).mine, true);
  } finally { await w.stop(); }
});

test('заказы: видит только свои, без адреса и телефона', async () => {
  const w = await up(); try {
    const put = (code, tg, state, more = {}) => { const o = { code, kind: 'cap', state, session: `s${code}`, tg_id: tg, idem: code, color: 'blue', qty: 2, address: 'Секретная улица 5', name: 'Иван Тайный', phone: '+79990001122', rub_total: 8500, nano: 141e9, pay_to: 'UQDIPaCfDZIygwSPV5s0CzDUno0-cLsBia6rMfYxzKh-3sVb', until: w.clock.t + 900, created_at: w.clock.t, updated_at: w.clock.t, ...more }, k = Object.keys(o); w.store.run(`INSERT INTO orders (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`, ...Object.values(o)); };
    put('AAAAAAAAAA', 5, 'wait'); put('BBBBBBBBBB', 5, 'sent', { tracking: '<b>123' }); put('CCCCCCCCCC', 6, 'paid'); put('DDDDDDDDDD', 5, 'expired', { updated_at: w.clock.t - 90000 });
    const l = await tap(w, 5, 'm:orders'); assert.match(html(l), /AAAAAAAAAA/); assert.match(html(l), /2 синие кепки, в пути/); assert.ok(!/CCCCCCCCCC|DDDDDDDDDD/.test(JSON.stringify(l))); const a = await tap(w, 5, 'm:o:AAAAAAAAAA'); assert.equal(flat(a)[0].text, 'Оплатить'); assert.equal(flat(a)[0].web_app.url, `${URL_}/order?n=AAAAAAAAAA`); assert.match(html(await tap(w, 5, 'm:o:BBBBBBBBBB')), /&lt;b&gt;123/);
    const foreign = await tap(w, 5, 'm:o:CCCCCCCCCC'); assert.ok(!html(foreign).includes('CCCCCCCCCC'), 'чужой заказ по коду не открыть'); assert.ok(!/Секретная|Тайный|79990001122/.test(JSON.stringify(w.tg.seen)));
  } finally { await w.stop(); }
});

test('новый формат не принят — приходит обычное сообщение со всеми кнопками; язык меняется', async () => {
  const w = await up(); try {
    w.tg.bad.set(5, [{ error_code: 400, description: 'Bad Request: unsupported' }]); w.tg.say(5, '/start'); const m = await till(() => w.tg.to(5)[1]); assert.ok(m.text && m.link_preview_options.url); assert.ok(flat(m).some((b) => b.url === 'https://x.com/newmtonga')); assert.equal(flat(await tap(w, 5, 'm:lang:en'))[0].text, 'Open MTONGA'); assert.equal(flat(await go(w, 5, '/start'))[0].text, 'Open MTONGA');
    w.tg.bad.set(6, [{ error_code: 400, description: 'RICH_MESSAGE_PHOTO_NO_MEDIA_FOUND' }]); w.tg.say(6, '/caps'); assert.ok(!/<img/.test(html(await till(() => w.tg.to(6)[1]))));
  } finally { await w.stop(); }
});

test('вызов вместо опроса: чужой запрос не проходит, повтор не разбирается дважды, снятый адрес возвращается', async () => {
  const w = await up({ hook: true }); try {
    const set = (await till(() => w.tg.seen.find((x) => x[0] === 'setWebhook')))[1]; assert.equal(set.url, `${URL_}/api/tg/hook`); assert.ok(set.secret_token.length >= 32); assert.ok(!w.tg.seen.some((x) => x[0] === 'getUpdates')); assert.ok(!w.logs.join().includes(set.secret_token));
    const port = w.app.server.address().port, send = (u, key) => new Promise((ok) => { const r = http.request({ port, host: '127.0.0.1', path: '/api/tg/hook', method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { 'x-telegram-bot-api-secret-token': key } : {}) } }, (s) => { s.resume(); s.on('end', () => ok(s.statusCode)); }); r.end(typeof u === 'string' ? u : JSON.stringify(u)); }), u = (id, n) => ({ update_id: id, message: { message_id: 1, chat: { id: n, type: 'private' }, from: w.tg.man(n), text: '/start' } });
    assert.equal(await send(u(1, 5)), 403); assert.equal(await send(u(1, 5), 'x'.repeat(set.secret_token.length)), 403); assert.equal(await send('мусор', set.secret_token), 400); assert.equal(await send(u(2, 5), set.secret_token), 200); await till(() => w.tg.to(5).length); await send(u(2, 5), set.secret_token); await send(u(3, 6), set.secret_token); await till(() => w.tg.to(6).length); assert.equal(w.tg.to(5).length, 1);
    const all = []; for (let k = 0; k < 5; k++) all.push(...await Promise.all(Array.from({ length: 40 }, (_, i) => send(u(100 + k * 40 + i, 1000 + k * 40 + i), set.secret_token)))); assert.ok(all.every((x) => x === 200), 'поток людей с одного адреса Telegram проходит'); assert.equal((await w.guest().get('/api/me')).tg_open, true);
  } finally { await w.stop(); }
});

test('картинки: карта с номером и график, чужого имени файла нет', async () => {
  const w = await up(); try {
    const { g } = await holder(w, 5, 1, 0.2); await g.post('/api/card'); const id = w.store.one('SELECT id FROM cards').id, port = w.app.server.address().port, get = (p) => fetch(`http://127.0.0.1:${port}/api/pic/${p}`, { headers: { 'x-real-ip': '9.9.9.9' } });
    const r = await get(`card/${id}.png`), b = Buffer.from(await r.arrayBuffer()); assert.equal(r.headers.get('content-type'), 'image/png'); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [900, 563]); assert.equal((await get('card/12345678.png')).status, 404); assert.equal((await get('card/..%2f..%2fmap.json')).status, 404);
    w.app.ctx.rates.json = async () => ({ data: { attributes: { ohlcv_list: Array.from({ length: 30 }, (_, i) => [w.clock.t - i * 3600, 0, 0, 0, 5e-6 + Math.sin(i) * 1e-6]) } } }); w.app.ctx.rates.market = async () => ({ price_usd: 5.527e-6, change_24h: 40.9, market_cap_usd: 5145, volume_24h_usd: 7574, liquidity_usd: 2690 });
    const c = await get('price/day-ru.png'); assert.equal(c.status, 200); assert.equal(Buffer.from(await c.arrayBuffer()).readUInt32BE(16), 1200); assert.equal((await get('price/year-ru.png')).status, 404); const p = await tap(w, 5, 'm:price:day'); assert.match(html(p), /api\/pic\/price\/day-ru\.png/); assert.match(html(p), /5 145 \$/); assert.match(html(p), /tonkit_app/); assert.match(html(p), /copy_text/);
  } finally { await w.stop(); }
});

test('значки: каждый названный в меню есть в наборе, в тексте раздела их нет, только на кнопках', async () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../menu.js'), 'utf8'), icon = require('../emoji.json'), used = new Set([...src.matchAll(/icon: (?:[^,}]*\? )?'([a-z]+)'/g)].map((x) => x[1])); for (const d of ['blue', 'pearl', 'violet', 'gold', 'black']) used.add(`c${d}`);
  assert.ok(used.size > 20); for (const k of used) assert.match(icon[k] || '', /^\d{15,25}$/, k);
  const w = await up(); try { await holder(w, 5, 1, 0.2); await tap(w, 5, 'm:issue'); for (const d of ['home', 'card', 'color', 'orders', 'caps', 'plan', 'plan:3', 'help']) assert.ok(!html(await tap(w, 5, `m:${d}`)).replace(/<tg-button .*?<\/tg-button>/g, '').includes('tg-emoji'), d); } finally { await w.stop(); }
});

test('главная с флагом: ролик не принят — картинка, не принята и она — текст; план листается номерами', async () => {
  const w = await up(); try {
    assert.match(html(await go(w, 5, '/start')), /<video src="[^"]+\/img\/bot\/flag\.mp4\?v=\w+"><\/video><h3>MTONGA/);
    w.tg.bad.set(6, [{ error_code: 400, description: 'RICH_MESSAGE_VIDEO_NO_MEDIA_FOUND' }]); w.tg.say(6, '/start'); const a = html(await till(() => w.tg.to(6)[1])); assert.match(a, /<img src="[^"]+home\.jpg/); assert.ok(!/<video/.test(a));
    w.tg.bad.set(7, [{ error_code: 400, description: 'media not found' }, { error_code: 400, description: 'media not found' }]); w.tg.say(7, '/start'); const b = html(await till(() => w.tg.to(7)[2])); assert.ok(!/<video|<img/.test(b)); assert.match(b, /MTONGA/);
    const all = await tap(w, 5, 'm:plan'); assert.match(html(all), /plan\.jpg/); assert.deepEqual(all.reply_markup.inline_keyboard[0].map((x) => x.text), ['1', '2', '3', '4', '5', '6', '7']); assert.ok(!all.reply_markup.inline_keyboard[0].some((x) => x.style));
    for (let n = 1; n < 8; n++) { w.clock.t += 5; const r = await tap(w, 5, `m:plan:${n}`), k = r.reply_markup.inline_keyboard[0]; assert.match(html(r), new RegExp(`step${n}\\.jpg`)); assert.match(html(r), new RegExp(`<h3>${n}\\. `)); assert.equal(k.findIndex((x) => x.style === 'primary'), n - 1); assert.equal(k[n - 1].callback_data, 'm:plan:0'); assert.equal(/type="url"/.test(html(r)), n < 7); }
    assert.match(html(await tap(w, 5, 'm:plan:9')), /plan\.jpg/); assert.match(html(await tap(w, 5, 'm:plan:0')), /plan\.jpg/);
  } finally { await w.stop(); }
});

test('график: поставщик отказал — берём запас сайта, отказали все — остаётся прошлый', async () => {
  const w = await up(); try {
    const { json } = w.app.ctx.rates, asked = []; let ok = 'nobody'; w.app.ctx.rates.market = async () => ({ price_usd: 5.5e-6, change_24h: 4, market_cap_usd: 1, volume_24h_usd: 1, liquidity_usd: 1 });
    w.app.ctx.rates.json = async (u) => { if (!/chart$|ohlcv/.test(u)) return json(u); asked.push(u); if (!u.includes(ok)) throw new Error('api.geckoterminal.com: 429'); return { data: { attributes: { ohlcv_list: Array.from({ length: 30 }, (_, i) => [w.clock.t - i * 3600, 0, 0, 0, 5e-6]) } } }; };
    const get = async () => { const r = await fetch(`http://127.0.0.1:${w.app.server.address().port}/api/pic/price/day-ru.png`, { headers: { 'x-real-ip': '9.9.9.9' } }); await r.arrayBuffer(); return r.status; };
    assert.equal(await get(), 503); w.clock.t += 31; ok = 'ohlcv'; assert.equal(await get(), 200, 'через полминуты пробуем снова'); w.clock.t += 181; ok = '/api/chart'; const n = asked.length; assert.equal(await get(), 200); assert.equal(asked.length, n + 1, 'к поставщику сами не ходим, если хватило запаса сайта');
    w.clock.t += 181; ok = 'nobody'; assert.equal(await get(), 200); assert.ok(JSON.parse(w.store.one("SELECT v FROM kv WHERE k = 'bot.hours'").v).length === 30, 'переживёт перезапуск');
  } finally { await w.stop(); }
});
