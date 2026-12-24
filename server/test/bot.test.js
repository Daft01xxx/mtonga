'use strict';
const test = require('node:test'), assert = require('node:assert'), { up, till, init, TOKEN, URL_ } = require('./who');
const nums = (m) => m.reply_markup.inline_keyboard[0], state = (w) => w.store.all('SELECT state FROM confirms ORDER BY at, rowid').map((x) => x.state);
const open = async (w, n, code, from) => { const was = w.tg.to(n).length; w.tg.say(n, `/start in_${code}`, {}, from); return till(() => w.tg.to(n)[was]); };
const last = (w) => w.store.one('SELECT state FROM confirms ORDER BY at DESC LIMIT 1').state;

test('вход: три разных числа, верное впускает один раз и только ту сессию, что просила', async () => {
  const w = await up(), g = w.guest(), evil = w.guest();
  try {
    const b = await g.post('/api/tg/begin'); assert.match(b.url, /^https:\/\/t\.me\/mtonga_test_bot\?start=in_[\w-]{32}$/); assert.ok(b.num >= 10 && b.num <= 99); assert.equal(b.until, w.clock.t + 300);
    assert.ok(!JSON.stringify(w.store.all('SELECT * FROM confirms')).includes(b.code), 'в базе только хеш кода');
    const poll = (x = g) => x.get(`/api/tg/poll?code=${b.code}`); assert.equal((await poll()).state, 'wait');
    const m = await open(w, 5, b.code); assert.match(m.text, /Вход на сайт/); assert.equal(new Set(nums(m).map((x) => x.text)).size, 3); assert.ok(nums(m).some((x) => x.text === String(b.num))); assert.equal(m.reply_markup.inline_keyboard[1][0].text, 'Это не я');
    assert.equal((await poll()).state, 'wait'); await evil.post('/api/wallet/nonce'); assert.equal((await poll(evil)).state, 'late', 'чужая сессия');
    w.tg.press(5, nums(m).find((x) => x.text === String(b.num)).callback_data); await till(() => w.tg.edits().length); assert.match(w.tg.edits()[0].text, /вы вошли/); assert.equal(w.tg.edits()[0].reply_markup, undefined, 'кнопки убраны');
    assert.equal((await poll(evil)).state, 'late'); assert.equal((await poll()).state, 'ok'); assert.equal((await poll()).state, 'ok', 'повторный вопрос той же страницы'); assert.equal((await g.get('/api/me')).tg.id, 5); assert.equal((await evil.get('/api/me')).tg, null);
    w.app.ctx.settings.set({ admins: [1, 5] }); assert.equal((await g.get('/api/me')).admin, false, 'вход кнопкой админку не откроет, даже если человека потом сделали админом'); w.app.ctx.settings.set({ admins: [1] });
    await g.post('/api/tg/leave'); assert.equal((await poll()).state, 'late', 'старым кодом обратно не войти'); assert.equal((await g.get('/api/me')).tg, null);
    assert.match((await open(w, 5, b.code)).text, /уже не работает/); assert.ok(!w.logs.join().includes(TOKEN));
  } finally { await w.stop(); }
});

test('чужая ссылка входа: неверное число и «Это не я» сжигают код, посторонний нажать не может', async () => {
  const w = await up(), evil = w.guest();
  try {
    for (const pick of [(m, n) => nums(m).find((x) => x.text !== String(n)), (m) => m.reply_markup.inline_keyboard[1][0]]) {
      const b = await evil.post('/api/tg/begin'), m = await open(w, 5, b.code), right = nums(m).find((x) => x.text === String(b.num)).callback_data, e = w.tg.edits().length;
      w.tg.press(666, right); await till(() => w.tg.seen.some(([k, x]) => k === 'answerCallbackQuery' && x.text)); assert.equal((await evil.get(`/api/tg/poll?code=${b.code}`)).state, 'wait', 'нажал не тот, кому показали');
      w.tg.press(5, pick(m, b.num).callback_data); await till(() => w.tg.edits().length > e); w.tg.press(5, right); await till(() => w.tg.seen.filter((x) => x[0] === 'answerCallbackQuery').length % 3 === 0);
      assert.equal((await evil.get(`/api/tg/poll?code=${b.code}`)).state, 'no'); assert.equal((await evil.get('/api/me')).tg, null); w.tg.seen.length = 0; w.clock.t++;
    }
    const b = await evil.post('/api/tg/begin'); await open(w, 6, b.code); assert.match((await open(w, 1, b.code)).text, /уже не работает/, 'ссылку уже открыл другой');
    w.tg.press(1, 'k:zz:1'); w.tg.press(1, 'мусор'); w.tg.say(1, `/start in_${'A'.repeat(32)}`); await till(() => w.tg.to(1).filter((x) => /уже не работает/.test(x.text)).length === 2);
  } finally { await w.stop(); }
});

test('код живёт 5 минут, новый гасит прежний, срок проверяется и на нажатии', async () => {
  const w = await up(), g = w.guest();
  try {
    const a = await g.post('/api/tg/begin'); w.clock.t++; const b = await g.post('/api/tg/begin'); assert.equal((await g.get(`/api/tg/poll?code=${a.code}`)).state, 'no'); assert.match((await open(w, 1, a.code)).text, /уже не работает/);
    const m = await open(w, 5, b.code); w.clock.t += 301; w.tg.press(5, nums(m).find((x) => x.text === String(b.num)).callback_data); await till(() => w.tg.edits().length); assert.equal(last(w), 'no'); assert.notEqual((await g.get(`/api/tg/poll?code=${b.code}`)).state, 'ok');
    const c = await g.post('/api/tg/begin'); w.clock.t += 301; assert.equal((await g.get(`/api/tg/poll?code=${c.code}`)).state, 'late'); assert.match((await open(w, 1, c.code)).text, /уже не работает/);
    const d = await g.post('/api/tg/begin'), n = await open(w, 5, d.code); w.tg.press(5, nums(n).find((x) => x.text === String(d.num)).callback_data); await till(() => last(w) === 'ok'); w.clock.t += 400; assert.equal((await g.get(`/api/tg/poll?code=${d.code}`)).state, 'late', 'подтвердил, но сайт закрыли');
  } finally { await w.stop(); }
});

test('смена кошелька: подтверждает тот же админ, один раз, только в своей сессии', async () => {
  const w = await up({ admins: [1, 2] }), g = w.guest(), other = w.guest();
  try {
    await w.login(g, 1); await w.login(other, 2); const row = (n) => w.store.one('SELECT * FROM sessions WHERE tg_id = ?', n), B = w.app.ctx.bot; w.clock.t++;
    await assert.rejects(B.confirm({ id: 'x', tg_id: 3 }, 'payto', {}, 'x'), { code: 'admin' });
    const ask = async () => { const was = w.tg.to(1).length, r = await B.confirm(row(1), 'payto', { pay_to: 'UQновый' }, '<b>Новый кошелёк для оплаты</b>\nUQновый'); return { ...r, m: w.tg.to(1)[was] }; };
    const x = await ask(); assert.match(x.m.text, /UQновый/); assert.equal(w.tg.to(2).filter((y) => /кошел/.test(y.text)).length, 0, 'только тому, кто просил'); const say = (y, num) => w.guest().post('/api/tg/answer', { ...w.link(y.m), num });
    assert.equal(B.confirmed(x.hash, row(1)).state, 'wait'); for (const n of [1, 2]) w.tg.press(n, `k:${x.hash}:${x.num}`); await till(() => w.tg.seen.filter(([k, y]) => k === 'answerCallbackQuery' && y.text).length === 2); assert.equal(B.confirmed(x.hash, row(1)).state, 'wait', 'кнопкой не подтвердить');
    assert.equal((await say(x, x.num)).state, 'ok'); assert.equal(B.confirmed(x.hash, row(2)).state, 'late', 'чужая сессия'); assert.equal(B.confirmed(x.hash, null).state, 'late');
    assert.deepEqual(B.confirmed(x.hash, row(1)), { state: 'ok', kind: 'payto', data: { pay_to: 'UQновый' } }); assert.equal(B.confirmed(x.hash, row(1)).state, 'used');
    w.clock.t++; const y = await ask(); assert.equal((await say(y, 0)).state, 'no'); assert.equal(B.confirmed(y.hash, row(1)).state, 'no');
    w.clock.t++; const z = await ask(); w.app.ctx.settings.set({ admins: [2] }); assert.equal((await say(z, z.num)).state, 'no'); w.app.ctx.settings.set({ admins: [1, 2] });
    w.clock.t++; const l = await ask(); assert.equal((await say(l, l.num)).state, 'ok'); const s = row(1); await g.post('/api/tg/leave'); assert.notEqual(B.confirmed(l.hash, s).state, 'ok'); assert.equal(last(w), 'no', 'вышел — подтверждение сгорело');
    w.tg.bad.set(2, [{ error_code: 403, description: 'blocked' }]); await assert.rejects(B.confirm(row(2), 'payto', {}, 'x'), { code: 'bot' });
  } finally { await w.stop(); }
});

test('смена кошелька через админку: без числа в боте ничего не меняется', async () => {
  const w = await up({ admins: [1, 2] }), g = w.guest(), other = w.guest(), app = w.guest(), user = w.guest(), pay = () => w.app.ctx.settings.get().pay_to, NEW = 'UQBgBUe9scsSkEfep1wnF1AQvl1O9-qbGkDpGYbF06xp6yul';
  try {
    await w.login(g, 1); await w.login(other, 2); await w.login(user, 3); await app.post('/api/tg/webapp', { init: init({ id: 1, first_name: 'a' }, w.clock.t) }); w.clock.t++; const was = pay();
    for (const x of [user, app]) { assert.equal((await x.get('/api/admin/home')).code, 403); assert.equal((await x.post('/api/admin/settings', { pay_to: NEW })).code, 403); } assert.equal((await w.guest().get('/api/admin/home')).code, 401);
    const n = w.tg.to(1).length, r = await g.post('/api/admin/settings', { pay_to: NEW }); assert.equal(r.code, 200); assert.equal(pay(), was); const m = w.tg.to(1)[n]; assert.ok(m.text.includes(NEW)); const send = (x) => x.post('/api/admin/confirm', { hash: r.confirm.hash });
    assert.equal((await send(g)).state, 'wait'); assert.equal((await w.guest().post('/api/tg/answer', { ...w.link(m), num: r.confirm.num })).state, 'ok');
    assert.equal((await send(other)).state, 'late'); assert.equal((await send(user)).code, 403); assert.equal(pay(), was, 'до запроса своей страницы не применено'); assert.equal((await send(g)).state, 'ok'); assert.equal(pay(), NEW);
    w.app.ctx.settings.set({ pay_to: was }); await send(g); assert.equal(pay(), was, 'второй раз то же подтверждение не сработает');
  } finally { await w.stop(); }
});

test('привет, меню, языки, группа молчит', async () => {
  const w = await up();
  try {
    w.tg.say(5, '/start'); w.tg.say(6, '/start', {}, { language_code: 'en' }); w.tg.push({ message: { message_id: 1, chat: { id: -9, type: 'group' }, from: w.tg.man(7), text: '/start' } }); w.tg.say(8, '/help'); await till(() => [5, 6, 8].every((n) => w.tg.to(n).length));
    const first = w.tg.to(5)[0].reply_markup.inline_keyboard[0][0]; assert.equal(first.text, 'Открыть MTONGA'); assert.deepEqual(first.web_app, { url: `${URL_}/` }); assert.equal(w.tg.to(6)[0].reply_markup.inline_keyboard[0][0].text, 'Open MTONGA'); assert.equal(w.tg.to(-9).length + w.tg.to(7).length, 0);
    assert.equal((await till(() => w.tg.seen.find((x) => x[0] === 'setChatMenuButton')))[1].menu_button.web_app.url, `${URL_}/`);
  } finally { await w.stop(); }
});

test('поддержка: обращение в базе, админам с экранированием, «Приняли» раз в 12 часов, поток обрезан', async () => {
  const w = await up({ admins: [1, 2] }), first = { first_name: '<a href="x">Ива\u202eн</a>', username: 'ivan' };
  try {
    w.tg.say(5, 'Где <b>кепка</b>?', {}, first); await till(() => w.tg.to(5).length && w.tg.to(1).length && w.tg.to(2).length); assert.equal(w.tg.to(5)[0].text, 'Приняли, ответим здесь.');
    assert.equal(w.tg.to(1)[0].text, '<b>&lt;a href=&quot;x&quot;&gt;Иван&lt;/a&gt;</b> @ivan\nГде &lt;b&gt;кепка&lt;/b&gt;?'); assert.deepEqual(w.tg.to(1)[0].reply_markup.inline_keyboard, [[{ text: 'Ответить на сайте', url: `${URL_}/admin#support` }]]);
    assert.deepEqual({ ...w.store.one('SELECT name, user, state FROM threads') }, { name: '<a href="x">Иван</a>', user: 'ivan', state: 'new' }); assert.deepEqual({ ...w.store.one('SELECT side, text FROM messages') }, { side: 'user', text: 'Где <b>кепка</b>?' });
    w.store.run("UPDATE threads SET state = 'closed'"); w.clock.t += 11 * 3600; w.tg.say(5, 'Ещё'); await till(() => w.tg.to(1).length === 2); assert.equal(w.tg.to(5).length, 1); assert.equal(w.store.one('SELECT state FROM threads').state, 'new', 'закрытое открылось снова');
    w.clock.t += 3600; w.tg.say(5, 'И ещё'); await till(() => w.tg.to(5).length === 2);
    w.tg.say(5, undefined, { sticker: {} }); await till(() => /только текст/.test(w.tg.to(5).at(-1).text)); w.tg.say(5, undefined, { photo: [], caption: 'Вот фото' }); await till(() => w.store.one("SELECT 1 FROM messages WHERE text = 'Вот фото'"));
    w.tg.say(1, 'ответ не туда', { reply_to_message: { message_id: 3 } }); await till(() => w.tg.to(1).some((x) => /ничего не уйдёт/.test(x.text))); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM threads').n, 1);
    const was = w.tg.to(2).length; for (let i = 0; i < 80; i++) w.tg.say(9, `спам ${i}`, {}, { language_code: 'en' }); w.tg.say(10, 'после'); await till(() => w.store.one("SELECT 1 FROM messages WHERE text = 'после'")); await till(() => w.tg.to(2).some((x) => /после/.test(x.text)));
    assert.equal(w.store.one('SELECT COUNT(*) AS n FROM messages WHERE tg_id = 9').n, 60); assert.equal(w.tg.to(2).length - was, 11); assert.equal(w.tg.to(9).length, 1); assert.equal(w.tg.to(9)[0].text, 'Got it, we will reply here.');
  } finally { await w.stop(); }
});

test('tell не бросает: 429 ждёт и повторяет, 403 и 400 отпускает', async () => {
  const w = await up({ admins: [1, 2] }), B = w.app.ctx.bot;
  try {
    w.tg.bad.set(5, [{ error_code: 429, description: 'later', parameters: { retry_after: 0.05 } }]); assert.equal(await B.tell(5, 'привет', [[{ text: 'a', url: '/x' }]]), true); assert.equal(w.tg.to(5).length, 2); assert.equal(w.tg.to(5)[1].reply_markup.inline_keyboard[0][0].url, `${URL_}/x`);
    w.tg.bad.set(6, [{ error_code: 403, description: 'blocked' }]); assert.equal(await B.tell(6, 'x'), false); assert.equal(w.tg.to(6).length, 1);
    w.tg.bad.set(1, [{ error_code: 400, description: 'chat not found' }]); assert.deepEqual(await B.tellAdmins('x'), [false, true]); assert.equal(B.esc('<&>"'), '&lt;&amp;&gt;&quot;');
    w.tg.bad.set(50, [{ error_code: 429, description: 'later', parameters: { retry_after: 30 } }]); w.tg.say(50, '/start'); w.tg.say(51, '/start'); await till(() => w.tg.to(51).length, 1500); assert.equal(w.tg.to(50).length, 1, 'засыпанный чат ждёт один');
  } finally { await w.stop(); }
});

test('обычный режим: админ число вводит руками, наугад кнопкой чужого не впустит', async () => {
  const w = await up(), evil = w.guest(), g = w.guest();
  try {
    const b = await evil.post('/api/tg/begin', { admin: true }), m = await open(w, 1, b.code); assert.match(m.text, /управление/); assert.ok(m.text.includes(evil.ip), 'видно, откуда входят'); assert.ok(m.reply_markup.inline_keyboard.flat().every((k) => k.url && !k.callback_data), 'кнопок с числами нет'); assert.ok(!JSON.stringify(m).includes(`"${b.num}"`));
    for (let n = 10; n < 100; n++) w.tg.press(1, `k:${w.link(m).hash}:${n}`); await till(() => w.tg.seen.filter((x) => x[0] === 'answerCallbackQuery').length === 90); assert.equal((await evil.get(`/api/tg/poll?code=${b.code}`)).state, 'wait'); assert.equal((await evil.get('/api/me')).admin, false);
    assert.equal((await w.login(g, 1)).state, 'ok'); assert.equal((await g.get('/api/me')).admin, true);
  } finally { await w.stop(); }
});

test('Telegram лежит: письма админам и покупателю ложатся в очередь и доходят потом один раз', async () => {
  const w = await up({ admins: [1, 2] }), B = w.app.ctx.bot, down = { error_code: 429, description: 'позже', parameters: { retry_after: 0.01 } }, box = () => w.store.one('SELECT COUNT(*) AS n FROM outbox').n;
  try {
    w.tg.bad.set(1, Array(8).fill(down)); w.tg.bad.set(5, Array(4).fill(down)); assert.deepEqual(await B.tellAdmins('важное', [[{ text: 'a', url: '/x' }]]), [false, true]); assert.equal(await B.mail(5, 'покупателю'), false); assert.equal(box(), 2);
    const n = w.tg.to(1).length; await B.flush(); assert.equal(w.tg.to(1).length, n, 'не раньше минуты'); w.clock.t += 61; await B.flush(); assert.equal(box(), 2, 'первый снова не принят, остальные ждут'); w.clock.t += 200; await B.flush(); assert.equal(box(), 0); assert.equal(w.tg.to(5).at(-1).text, 'покупателю'); assert.equal(w.tg.to(1).at(-1).reply_markup.inline_keyboard[0][0].url, `${URL_}/x`);
    const k = w.tg.to(1).length; w.clock.t += 9999; await B.flush(); assert.equal(w.tg.to(1).length, k); w.tg.bad.set(1, [{ error_code: 403, description: 'x' }]); await B.tellAdmins('x'); assert.equal(box(), 0, 'закрыл бота — не копим');
  } finally { await w.stop(); }
});

test('связь с Telegram рвётся: письмо всё равно доходит, и ровно одно', async (t) => {
  const w = await up(), real = globalThis.fetch, cut = (code) => Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(code), { code }) }); let fall = [], tries = 0;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = (u, o) => { if (/sendMessage$/.test(String(u))) { tries++; const c = fall.shift(); if (c) return Promise.reject(cut(c)); } return real(u, o); };
  try {
    fall = ['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT']; assert.equal(await w.app.ctx.bot.tell(901, 'раз'), true); assert.equal(tries, 3); assert.equal(w.tg.to(901).length, 1, 'пришло ровно одно');
    tries = 0; fall = ['UND_ERR_SOCKET']; assert.equal(await w.app.ctx.bot.tell(902, 'два'), true); assert.equal(w.tg.to(902).length, 1, 'письмо о заказе доходит и после обрыва');
  } finally { globalThis.fetch = real; await w.stop(); }
});
