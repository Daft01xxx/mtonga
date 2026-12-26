'use strict';
const test = require('node:test'), assert = require('node:assert'), { up, till, init, TOKEN } = require('./who');

test('карта: выпуск от миллиона монет, повтор та же, чужая без кошелька', async () => {
  const w = await up({ bot: false }), g = w.guest(), x = w.guest();
  try {
    assert.equal((await g.post('/api/card')).error, 'wallet'); const raw = await w.connect(g, 1, 999_999_999_999n); assert.equal((await g.post('/api/card')).error, 'tg', 'кошелька мало'); w.tie(raw, 901); const no = await g.post('/api/card'); assert.equal(no.error, 'share'); assert.equal(no.need, 1); assert.equal(no.ru.replace(/\s/g, ' '), 'Карта для тех, у кого от 1 000 000 MTONGA. Не хватает 1 MTONGA.'); assert.equal(no.en, 'The card is for holders of 1,000,000 MTONGA or more. You need 1 more MTONGA.'); assert.equal((await g.get('/api/card')).code, 404);
    w.share.set(raw, 'сбой'); assert.equal((await g.post('/api/card')).error, 'net'); w.share.set(raw, 1_000_000_000_000n);
    const [a, b] = await Promise.all([g.post('/api/card'), g.post('/api/card')]); assert.match(a.id, /^\d{8}$/); assert.equal(a.id, b.id); assert.deepEqual(w.asked.at(-1), [raw, true], 'доля спрошена свежая');
    assert.deepEqual([a.base, a.gem, a.fusion, a.active, a.designs], ['blue', 'blue', null, true, { blue: 'have', pearl: 'have', violet: 'have', gold: 'need', black: 'have' }]); assert.equal((await g.get('/api/me')).card.id, a.id);
    assert.deepEqual(await x.get(`/api/card/${a.id}`), { code: 200, id: a.id, nick: 'user901', tg: true, face: '', base: 'blue', gem: 'blue', fused: false, fusions: 0, since: w.clock.t, active: true }); for (const id of ['1', '99999999', 'invite', "1'--"]) assert.equal((await x.get(`/api/card/${id}`)).code, 404);
    w.share.set(raw, 0.09); assert.equal((await x.get(`/api/card/${a.id}`)).active, true, 'память 10 минут'); w.clock.t += 601; assert.equal((await x.get(`/api/card/${a.id}`)).active, false); w.clock.t += 601; w.share.set(raw, 'сбой'); assert.equal((await x.get(`/api/card/${a.id}`)).active, false, 'сеть молчит — последнее известное');
  } finally { await w.stop(); }
});

test('вид: золото по доле, чужие сочетания и некупленное нельзя, ник проверяется', async () => {
  const w = await up({ bot: false }), g = w.guest();
  try {
    w.app.ctx.settings.set({ designs: { pearl: null, violet: null, black: null } }); const raw = await w.connect(g, 1, 0.6, true), look = (b) => g.post('/api/card/look', b); assert.equal((await look({ nick: '' })).error, 'card'); await g.post('/api/card');
    const gold = await look({ base: 'gold' }); assert.equal(gold.error, 'gold'); assert.equal(gold.need, 4_000_000); assert.equal((await look({ base: 'blue', gem: 'black' })).error, 'fusion'); assert.equal((await look({ base: 'violet' })).error, 'design'); assert.equal((await look({ base: 'toString' })).field, 'base'); assert.equal((await look({ base: 'blue', gem: 7 })).field, 'gem');
    for (const n of ['<img>', 'два слова', 'a'.repeat(33), 5]) assert.equal((await look({ nick: n })).field, 'nick'); for (const n of ['@tim_1', 'durov', 'user90']) assert.equal((await look({ nick: n })).field, 'nick', 'чужое имя не вписать'); assert.equal((await look({ nick: '' })).nick, ''); assert.equal((await look({ nick: '@USER901' })).nick, 'user901');
    w.share.set(raw, 1); const ok = await look({ base: 'gold' }); assert.deepEqual([ok.base, ok.gem, ok.nick, ok.designs.gold], ['gold', 'gold', 'user901', 'have']);
    w.share.set(raw, 0.6); assert.equal((await g.get('/api/card')).base, 'blue', 'доля упала — золото снято'); assert.equal((await look({ base: 'gold' })).error, 'gold'); w.share.set(raw, 1.2); assert.equal((await g.get('/api/card')).base, 'gold');
    w.store.run("INSERT INTO owned SELECT id, 'violet', 1 FROM cards"); assert.equal((await look({ base: 'violet' })).gem, 'violet'); w.share.set(raw, 0.09); assert.equal((await look({ nick: '' })).error, 'share');
  } finally { await w.stop(); }
});

test('бесплатные фоны: каждому с действующей картой, золото и сочетания по-прежнему нет, цена возвращается', async () => {
  const w = await up({ bot: false }), g = w.guest(), set = (designs) => w.app.ctx.settings.set({ designs });
  try {
    const raw = await w.connect(g, 1, 1_000_000_000_000n, true), look = (b) => g.post('/api/card/look', b); assert.equal((await look({ base: 'pearl' })).error, 'card', 'без карты нельзя'); await g.post('/api/card');
    for (const d of ['pearl', 'violet', 'black', 'blue']) { const c = await look({ base: d }); assert.deepEqual([c.base, c.gem, c.fusion], [d, d, null]); } assert.equal((await g.get('/api/site')).designs.black, 0);
    assert.equal((await look({ base: 'gold' })).error, 'gold'); assert.equal((await look({ base: 'pearl', gem: 'black' })).error, 'fusion'); w.app.ctx.settings.set({ sales: true }); assert.equal((await g.post('/api/card/buy', { design: 'pearl', idem: 'idem-free1' })).error, 'have', 'бесплатное не продаётся'); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM orders').n, 0);
    w.share.set(raw, 999_999_999_999n); assert.equal((await look({ base: 'black' })).error, 'share', 'карта не действует'); w.share.set(raw, 1_000_000_000_000n);
    await look({ base: 'violet' }); assert.equal(set({ pearl: 0, violet: 5, black: null }).ok, true); const c = await g.get('/api/card'); assert.deepEqual([c.base, c.designs], ['violet', { blue: 'have', pearl: 'have', violet: 'buy', gold: 'need', black: 'closed' }]); assert.equal((await look({ base: 'violet' })).error, 'design'); assert.equal((await look({ base: 'black' })).error, 'design');
    for (const p of [-1, 0.05, '0', NaN, false]) assert.equal(set({ pearl: p }).bad, 'designs', String(p));
  } finally { await w.stop(); }
});

test('покупка фона: цена из настроек, закрытое и своё не продаётся', async () => {
  const w = await up({ bot: false }), g = w.guest();
  try {
    await w.connect(g, 1, 0.6, true); const buy = (design, idem = 'idem-0001') => g.post('/api/card/buy', { design, idem }); assert.equal((await buy('pearl')).error, 'card'); const c = await g.post('/api/card');
    w.app.ctx.settings.set({ sales: true, designs: { pearl: 12.5 } }); assert.equal((await g.get('/api/card')).designs.pearl, 'buy'); assert.equal((await buy('violet')).error, 'closed'); assert.equal((await buy('gold')).error, 'closed'); assert.equal((await buy('blue')).error, 'have'); assert.equal((await buy('нет')).error, 'field');
    const o = await buy('pearl'); assert.deepEqual([o.code.length, o.kind, o.state, o.nano], [10, 'design', 'wait', 12.5e9]); assert.equal((await buy('pearl')).code, o.code, 'тот же idem');
    w.app.ctx.shop.incoming({ tx: 't1', nano: o.nano, sender: null, to: o.pay_to, memo: `MT-${o.code}`, at: w.clock.t }); assert.equal((await g.get('/api/card')).designs.pearl, 'have'); assert.equal((await buy('pearl', 'idem-0002')).error, 'have'); assert.equal((await g.post('/api/card/look', { base: 'pearl' })).base, 'pearl'); assert.equal(c.designs.pearl, 'have', 'пока цена 0 — бесплатно');
  } finally { await w.stop(); }
});

test('слияние: фон пригласившего и камень принявшего у обоих, приглашение одно и на один раз', async () => {
  const w = await up({ bot: false }), a = w.guest(), b = w.guest(), c = w.guest(), z = w.guest();
  try {
    const ra = await w.connect(a, 1, 1.5, true), rb = await w.connect(b, 2, 0.6, true), rc = await w.connect(c, 3, 0.6, true); assert.equal((await a.post('/api/card/invite')).error, 'card'); const ca = await a.post('/api/card'), cb = await b.post('/api/card'), cc = await c.post('/api/card'); await a.post('/api/card/look', { base: 'gold' });
    const old = await a.post('/api/card/invite'), i = await a.post('/api/card/invite'), at = (x, k = i) => x.get(`/api/card/invite/${k.code}`), join = (x, k = i) => x.post(`/api/card/invite/${k.code}`);
    assert.equal(i.url, `https://mtonga.tonclub.club/card?m=${i.code}`); assert.match(i.code, /^[\w-]{32}$/); assert.ok(!JSON.stringify(w.store.all('SELECT * FROM invites')).includes(i.code), 'в базе только хеш'); assert.equal((await join(b, old)).error, 'late', 'новое гасит старое'); assert.equal((await z.get('/api/card/invite/nope')).code, 410);
    const p = await at(b); assert.deepEqual([p.from.id, p.look, p.mine], [ca.id, { base: 'gold', gem: 'blue' }, false]); assert.ok(!JSON.stringify(p).includes(ra.slice(2))); assert.equal((await at(z)).look.gem, null); assert.equal((await at(a)).mine, true);
    assert.equal((await join(z)).error, 'wallet'); assert.equal((await join(a)).error, 'self');
    w.share.set(rb, 0.09); assert.equal((await join(b)).error, 'share'); w.share.set(rb, 0.1); w.share.set(ra, 0.09); const gone = await join(b); assert.equal(gone.error, 'partner'); assert.match(gone.ru, /меньше 1\s000\s000 MTONGA/); w.share.set(ra, 'сбой'); assert.equal((await join(b)).error, 'net'); w.share.set(ra, 1.5);
    assert.equal(w.store.one('SELECT COUNT(*) AS n FROM fusions').n, 0); w.asked.length = 0; w.net.slow = 80;
    const both = await Promise.all([join(b), join(c)]); w.net.slow = 0; assert.deepEqual(both.map((x) => x.code).sort(), [200, 410], 'два сразу — успел один'); assert.ok([ra, rb, rc].every((r) => w.asked.some((x) => x[0] === r && x[1])), 'доля всех спрошена свежая');
    const [me, who] = both[0].code === 200 ? [b, cb] : [c, cc], f = await me.get('/api/card'), g = await a.get('/api/card'); assert.deepEqual([f.base, f.gem, f.fusion], ['gold', 'blue', { with: ca.id, base: 'gold', gem: 'blue' }]); assert.deepEqual([g.base, g.gem, g.fusion], ['gold', 'blue', { with: who.id, base: 'gold', gem: 'blue' }]);
    assert.equal((await join(me)).error, 'late', 'второй раз'); assert.equal(f.id, who.id); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM cards').n, 3, 'карты у каждого свои');
    assert.equal((await w.guest().get(`/api/card/${ca.id}`)).fused, true, 'чужим видно, что карта слитая');
    assert.equal((await me.post('/api/card/look', { base: 'blue' })).fusion, null); const back = await me.post('/api/card/look', { base: 'gold', gem: 'blue' }); assert.equal(back.fusion.with, ca.id, 'вернуть вид слияния'); assert.equal((await me.post('/api/card/look', { base: 'gold' })).error, 'gold', 'само золото слияние не даёт'); assert.equal((await me.post('/api/card/look', { base: 'blue', gem: 'gold' })).error, 'fusion');
    const again = await a.post('/api/card/invite'); assert.equal((await join(me, again)).error, 'same'); assert.equal((await at(z, again)).code, 200, 'отказ приглашение не тратит'); w.clock.t += 86401; assert.equal((await at(z, again)).error, 'late', 'сутки прошли');
  } finally { await w.stop(); }
});

test('слияние с самим собой через вторую сессию того же кошелька', async () => {
  const w = await up({ bot: false }), a = w.guest(), b = w.guest();
  try { await w.connect(a, 1, 1, true); await w.connect(b, 1, 1, true); await a.post('/api/card'); const i = await a.post('/api/card/invite'); assert.equal((await b.post(`/api/card/invite/${i.code}`)).error, 'self'); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM fusions').n, 0); } finally { await w.stop(); }
});

test('слияние отдаёт только свой цвет: золото и платный фон дальше не расходятся', async () => {
  const w = await up({ bot: false }), g = w.guest(), n = w.guest(), k = w.guest(), join = async (from, to) => to.post(`/api/card/invite/${(await from.post('/api/card/invite')).code}`), look = (x) => [x.base, x.gem];
  try {
    const rg = await w.connect(g, 1, 1.2, true); await w.connect(n, 2, 0.1, true); await w.connect(k, 3, 0.1, true); for (const x of [g, n, k]) await x.post('/api/card'); await g.post('/api/card/look', { base: 'gold' });
    assert.deepEqual(look(await join(n, g)), ['blue', 'gold']); await g.post('/api/card/look', { base: 'gold' });
    assert.deepEqual(look(await join(g, n)), ['gold', 'blue'], 'полученный камень назад не отдаёт'); assert.equal((await n.post('/api/card/look', { base: 'gold' })).error, 'gold'); assert.deepEqual(look(await join(n, k)), ['blue', 'blue'], 'и третьему тоже');
    const h = w.guest(); await w.connect(h, 4, 1.2, true); await h.post('/api/card'); await h.post('/api/card/look', { base: 'gold' }); await g.post('/api/card/look', { base: 'gold' }); assert.deepEqual(look(await join(h, g)), ['gold', 'gold']); w.share.set(rg, 0.1); assert.deepEqual(look(await g.get('/api/card')), ['blue', 'blue']); assert.equal((await g.post('/api/card/look', { base: 'blue' })).base, 'blue'); assert.equal((await g.post('/api/card/look', { base: 'gold' })).error, 'gold');
  } finally { await w.stop(); }
});

const JPG = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, n), Buffer.from([0xff, 0xd9])]);
test('аватарка: ставится нажатием из своего Telegram, видна и по номеру карты, ключ бота нигде не всплывает', async () => {
  const w = await up(), g = w.guest(), x = w.guest(), face = (b) => g.post('/api/card/face', b), raw = async (u) => { const r = await fetch(`http://127.0.0.1:${w.app.server.address().port}${u}`); return [r.status, r.headers.get('content-type'), Buffer.from(await r.arrayBuffer())]; };
  try {
    assert.equal((await face()).error, 'wallet'); const wallet = await w.connect(g, 1, 0.6); assert.equal((await face()).error, 'card'); assert.equal((await g.post('/api/card')).error, 'tg', 'без Telegram нельзя');
    await w.login(g, 50); const c = await g.post('/api/card'); assert.deepEqual([c.face, c.nick, c.tg], ['', 'user50', true]); assert.equal((await face()).error, 'noface'); w.tg.faces.set(50, { id: 'a', jpg: JPG(1) }); w.tg.faces.set(51, { id: 'z', jpg: JPG(9) });
    const a = await face({ tg_id: 51, id: '1' }); assert.match(a.face, /^\/api\/face\/[0-9a-f]{32}$/); assert.deepEqual(await raw(a.face), [200, 'image/jpeg', JPG(1)], 'чужое фото телом запроса не подставить'); assert.equal(w.tg.seen.filter((m) => m[0] === 'getUserProfilePhotos').at(-1)[1].user_id, 50); assert.match(w.tg.seen.filter((m) => m[0] === 'getFile').at(-1)[1].file_id, /:320$/);
    assert.equal((await g.get('/api/me')).card.face, a.face); const seen = await x.get(`/api/card/${c.id}`); assert.equal(seen.face, a.face); assert.deepEqual([seen.nick, seen.tg], ['user50', true]); assert.ok(!JSON.stringify(seen).replace('user50', '').includes('50'), 'номер человека в Telegram не говорим'); for (const k of ['face_tg', 'face_id', 'tg_id', 'units', 'wallet', 'percent']) assert.ok(!(k in seen) && !(k in a), k);
    assert.equal((await face()).face, a.face, 'то же фото второй раз не качаем заново в новый файл'); w.tg.faces.set(50, { id: 'b', jpg: JPG(2) }); const b = await face(); assert.notEqual(b.face, a.face); await till(async () => true); assert.equal((await raw(b.face))[2][5], 2); await new Promise((ok) => setTimeout(ok, 30)); assert.equal((await raw(a.face))[0], 404, 'прежний файл убран');
    w.tg.faces.set(50, 'сбой'); assert.equal((await face()).error, 'tg'); assert.equal((await g.get('/api/card')).face, b.face, 'сбой фото не снимает'); w.tg.faces.set(50, { id: 'c', jpg: Buffer.from('<svg onload=alert(1)>'.repeat(9)) }); assert.equal((await face()).error, 'tg', 'не JPEG');
    const shot = async () => (await raw(`/api/pic/card/${c.id}.png`))[2]; const p1 = await shot(); w.tg.faces.set(50, { id: 'd', jpg: require('node:fs').readFileSync(require('node:path').join(__dirname, 'face.jpg')) }); await face(); const p2 = await shot(); assert.ok(p1.subarray(1, 4).toString() === 'PNG' && p2.subarray(1, 4).toString() === 'PNG' && !p1.equals(p2), 'на картинке для бота фото тоже есть, а битый файл её не ломает');
    w.share.set(wallet, 0.01); w.clock.t += 601; assert.equal((await face()).error, 'share'); const off = await face({ off: true }); assert.equal(off.face, ''); assert.equal((await x.get(`/api/card/${c.id}`)).face, '');
    for (const k of ['..%2f..%2fmtonga.db', 'x', 'A'.repeat(32), '0'.repeat(32)]) assert.equal((await raw(`/api/face/${k}`))[0], 404, k); assert.ok(!w.logs.join(' ').includes(TOKEN), 'ключа в журнале нет');
  } finally { await w.stop(); }
});

test('аватарка: раз в сутки сверяется с Telegram, убранное фото снимается, сбой ничего не меняет', async () => {
  const w = await up(), g = w.guest(), at = async () => (await g.get('/api/me')).card.face, rest = () => new Promise((ok) => setTimeout(ok, 120));
  try {
    await w.connect(g, 1, 0.6); await w.login(g, 50); w.tg.faces.set(50, { id: 'a', jpg: JPG(1) }); const a = (await g.post('/api/card')).face, asks = () => w.tg.seen.filter((m) => m[0] === 'getUserProfilePhotos').length, n = asks();
    w.tg.faces.set(50, { id: 'b', jpg: JPG(2) }); await at(); await rest(); assert.equal(asks(), n, 'сутки не прошли'); w.clock.t += 86401; await at(); await rest(); const b = await at(); assert.notEqual(b, a); assert.equal(asks(), n + 1);
    w.tg.faces.set(50, 'сбой'); w.clock.t += 86401; await at(); await new Promise((ok) => setTimeout(ok, 1400)); assert.equal(await at(), b); w.tg.faces.delete(50); await at(); await rest(); assert.equal(await at(), b, 'повтор не чаще раза в час'); w.clock.t += 3601; await at(); await rest(); assert.equal(await at(), '');
  } finally { await w.stop(); }
});

test('аватарка: из Mini App ставится тем, кто его открыл', async () => {
  const w = await up(), g = w.guest();
  try { w.tg.faces.set(77, { id: 'm', jpg: JPG(7) }); assert.equal((await g.post('/api/tg/webapp', { init: init({ id: 77, first_name: 'Мини' }, w.clock.t) })).tg.id, 77); await w.connect(g, 1, 0.6); const c = await g.post('/api/card'); assert.match(c.face, /^\/api\/face\//); assert.deepEqual([c.nick, c.tg], ['', true], 'юзернейма у него нет'); assert.equal((await g.get(`/api/card/${c.id}`)).tg, false, 'ссылаться не на что'); } finally { await w.stop(); }
});

test('аватарка: последнее нажатие главнее, отозванный ключ и чужой просмотр', async () => {
  const w = await up(), g = w.guest(), x = w.guest(), at = async (c) => (await x.get(`/api/card/${c.id}`)).face, rest = (ms = 120) => new Promise((ok) => setTimeout(ok, ms));
  try {
    await w.connect(g, 1, 0.6); await w.login(g, 50); w.tg.faces.set(50, { id: 'a', jpg: JPG(1) }); const c = await g.post('/api/card'), a = c.face; assert.ok(a);
    w.clock.t += 86401; w.tg.faces.set(50, { id: 'b', jpg: JPG(2), wait: 150 }); await g.get('/api/me'); assert.equal((await g.post('/api/card/face', { off: true })).face, ''); await rest(300); assert.equal(await at(c), '', 'убранное сверкой не вернулось');
    const slow = g.post('/api/card/face'); await rest(40); await g.post('/api/card/face', { off: true }); await slow; assert.equal(await at(c), '', 'и поздним нажатием тоже');
    w.tg.faces.set(50, { id: 'c', jpg: JPG(3) }); const b = (await g.post('/api/card/face')).face; assert.notEqual(b, a); w.tg.faces.set(50, 'ключ'); assert.equal((await g.post('/api/card/face')).error, 'tg'); w.clock.t += 86401; await at(c); await rest(); assert.equal(await at(c), b, 'ключ отозван — фото остаётся');
    w.tg.faces.delete(50); w.clock.t += 3601; await at(c); await rest(); assert.equal(await at(c), '', 'фото закрыли в Telegram — снимется, даже если хозяин не заходит');
    w.tg.faces.set(50, { id: 'd', jpg: JPG(4) }); await g.post('/api/card/face'); w.share.set((w.store.one('SELECT wallet FROM cards')).wallet, 'молчит'); const t = Date.now(), off = await g.post('/api/card/face', { off: true }); assert.equal(off.face, ''); assert.ok(Date.now() - t < 5000, 'сеть TON молчит — убрать всё равно можно');
  } finally { await w.stop(); }
});

async function page() {
  const pics = new Map(), seen = [], srv = require('node:http').createServer((q, s) => { seen.push(q.url); const m = /^\/i\/userpic\/320\/(\w+)\.jpg$/.exec(q.url), f = pics.get(m ? m[1] : q.url.slice(6)); if (f === 'сбой') return s.destroy(); if (!f) { s.writeHead(404, { 'content-type': 'image/gif' }); return s.end('GIF89a'); } if (m) { s.writeHead(302, { location: f === 'чужой адрес' ? 'http://127.0.0.1:1/x.jpg' : `/file/${m[1]}` }); return s.end(); } s.end(f); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${srv.address().port}`, pics, seen, stop: () => { srv.closeAllConnections(); srv.close(); } };
}
test('аватарка без бота: фото берётся с открытой страницы по имени из входа, без имени понятный отказ', async () => {
  const t = await page(), w = await up({ bot: false, web: t.url }), g = w.guest(), face = (b) => g.post('/api/card/face', b), raw = async (u) => Buffer.from(await (await fetch(`http://127.0.0.1:${w.app.server.address().port}${u}`)).arrayBuffer()), rest = () => new Promise((ok) => setTimeout(ok, 120));
  try {
    const wallet = await w.connect(g, 1, 0.6); assert.equal((await g.post('/api/card')).error, 'tg'); const as = (user) => w.store.run('UPDATE sessions SET tg_id = 50, tg_name = ?, tg_user = ?, tg_at = ? WHERE wallet = ?', 'Имя', user, w.clock.t, wallet);
    as(null); const c = await g.post('/api/card'); assert.deepEqual([c.nick, c.face, c.tg], ['', '', true]); const no = await face(); assert.equal(no.code, 503); assert.match(no.ru, /имени пользователя/); assert.equal(t.seen.length, 0); as('user50'); assert.equal((await face({ user: 'durov' })).error, 'noface'); assert.deepEqual(t.seen, ['/i/userpic/320/user50.jpg'], 'имя из запроса не берём');
    t.pics.set('user50', JPG(1)); const a = await face(); assert.match(a.face, /^\/api\/face\/[0-9a-f]{32}$/); assert.deepEqual(await raw(a.face), JPG(1)); assert.equal((await face()).face, a.face, 'то же фото в новый файл не кладём');
    t.pics.set('user50', 'чужой адрес'); assert.equal((await face()).error, 'tg'); t.pics.set('user50', 'сбой'); assert.equal((await face()).error, 'tg'); t.pics.set('user50', Buffer.from('<svg onload=alert(1)>'.repeat(9))); assert.equal((await face()).error, 'tg', 'не JPEG'); assert.equal((await g.get('/api/card')).face, a.face);
    const at = async () => (await g.get('/api/me')).card.face; t.pics.delete('user50'); w.clock.t += 86401; await at(); await rest(); assert.equal(await at(), a.face, 'имя сменили — сверка фото не снимает'); t.pics.set('user50', JPG(2)); w.clock.t += 3601; await at(); await rest(); assert.notEqual(await at(), a.face, 'новое фото подхватывается');
    assert.equal((await face({ off: true })).face, ''); assert.equal((await g.get(`/api/card/${c.id}`)).face, '');
  } finally { await w.stop(); t.stop(); }
});
test('аватарка: ключ бота отозвали на ходу — выручает открытая страница', async () => {
  const t = await page(), w = await up({ web: t.url }), g = w.guest();
  try { await w.connect(g, 1, 0.6); await w.login(g, 50); w.tg.faces.set(50, 'ключ'); t.pics.set('user50', JPG(3)); assert.match((await g.post('/api/card')).face, /^\/api\/face\//); w.tg.faces.set(50, 'сбой'); const n = t.seen.length; assert.equal((await g.post('/api/card/face')).error, 'tg'); assert.equal(t.seen.length, n, 'обычный сбой бота страницу не дёргает'); } finally { await w.stop(); t.stop(); }
});
test('выпуск: нужны кошелёк и Telegram, юзернейм и фото встают сами и сами обновляются, чужой Telegram карту не меняет', async () => {
  const w = await up({ over: { photoWait: 200 } }), g = w.guest(), x = w.guest(), h = w.guest();
  try {
    await w.login(g, 50); assert.equal((await g.post('/api/card')).error, 'wallet'); w.tg.faces.set(50, { id: 'a', jpg: JPG(1) }); const raw = await w.connect(g, 1, 0.6), c = await g.post('/api/card'); assert.deepEqual([c.nick, c.tg], ['user50', true]); assert.match(c.face, /^\/api\/face\//);
    const name = (u, id = 50) => w.store.run('UPDATE sessions SET tg_user = ? WHERE tg_id = ?', u, id), at = async () => (await x.get(`/api/card/${c.id}`)); name('novoe_imya'); assert.equal((await g.get('/api/me')).card.nick, 'novoe_imya'); assert.equal((await at()).nick, 'novoe_imya'); name(null); assert.equal((await g.get('/api/me')).card.nick, 'novoe_imya');
    await g.post('/api/card/face', { off: true }); await g.get('/api/me'); await g.post('/api/card'); assert.equal((await at()).face, '', 'убранное само не возвращается');
    await w.login(h, 51); await w.connect(h, 1); w.tg.faces.set(51, { id: 'z', jpg: JPG(9) }); assert.equal((await h.post('/api/card')).nick, 'novoe_imya'); assert.equal((await h.get('/api/me')).card.nick, 'novoe_imya'); const l = await h.post('/api/card/tg'); assert.deepEqual([l.nick, l.photo, l.tg], ['user51', true, true]); assert.ok(l.face); assert.equal((await g.get('/api/me')).card.nick, 'user51');
    w.tg.faces.delete(50); name('user50'); const back = await g.post('/api/card/tg'); assert.deepEqual([back.nick, back.photo, back.face], ['user50', false, ''], 'фото прежнего человека не остаётся'); w.tg.faces.set(50, 'сбой'); assert.equal((await g.post('/api/card/tg')).photo, null);
    w.share.set(raw, 0.01); w.clock.t += 601; assert.equal((await g.post('/api/card/tg')).error, 'share'); assert.equal((await x.post('/api/card/tg')).error, 'wallet');
  } finally { await w.stop(); }
});
test('выпуск: долгое фото не держит карту, а карта без Telegram из прошлых ссылкой не становится', async () => {
  const w = await up({ over: { photoWait: 60 } }), g = w.guest(), x = w.guest();
  try {
    await w.login(g, 50); await w.connect(g, 1, 0.6); w.tg.faces.set(50, { id: 'a', jpg: JPG(1), wait: 250 }); const t = Date.now(), c = await g.post('/api/card'); assert.ok(Date.now() - t < 240); assert.equal(c.face, ''); await new Promise((ok) => setTimeout(ok, 350)); assert.ok((await g.get('/api/card')).face, 'догнало само');
    const old = await w.connect(x, 2, 0.6); w.store.run("INSERT INTO cards (id, wallet, nick, base, gem, created_at, updated_at) VALUES (12345678, ?, 'durov', 'blue', 'blue', 1, 1)", old); const o = await g.get('/api/card/12345678'); assert.deepEqual([o.nick, o.tg], ['durov', false], 'имя вписали руками'); assert.equal((await x.get('/api/me')).card.tg, false); assert.equal((await x.post('/api/card')).id, '12345678', 'прежняя карта действует и без Telegram'); assert.equal((await x.post('/api/card/tg')).error, 'tg');
  } finally { await w.stop(); }
});
test('юзернейм и фото всегда от одного человека: старый вход, смена Telegram, прямые запросы', async () => {
  const w = await up({ over: { photoWait: 200 } }), g = w.guest(), h = w.guest(), x = w.guest(), at = async (c) => x.get(`/api/card/${c.id}`), row = () => w.store.one('SELECT * FROM cards');
  try {
    w.tg.faces.set(50, { id: 'a', jpg: JPG(1) }); await w.login(g, 50); await w.connect(g, 1, 0.6); const c = await g.post('/api/card'); assert.ok(c.face);
    w.tg.push({ message: { message_id: 1, chat: { id: 50, type: 'private' }, from: w.tg.man(50, 'ru', { username: 'novoe_imya' }), text: '/start' } }); await till(() => w.store.one("SELECT 1 FROM sessions WHERE tg_id = 50 AND tg_user = 'novoe_imya'")); assert.equal((await g.get('/api/me')).card.nick, 'novoe_imya'); assert.equal((await g.post('/api/card/tg')).nick, 'novoe_imya');
    assert.equal((await h.post('/api/tg/webapp', { init: init({ id: 50, first_name: 'И', username: 'tretye' }, w.clock.t) })).tg.user, 'tretye'); await g.get('/api/me'); assert.equal((await at(c)).nick, 'tretye', 'имя из Mini App узнают все входы');
    await w.login(g, 51); assert.equal((await g.post('/api/card/face')).error, 'other'); assert.equal(row().face_tg, 50); assert.equal((await g.post('/api/card/look', { nick: 'user51' })).face, ''); assert.deepEqual([row().tg, row().face, row().face_tg], [51, null, null]);
    w.tg.faces.set(51, { id: 'b', jpg: JPG(2) }); assert.equal((await g.post('/api/card/tg')).photo, true); w.tg.faces.delete(51); const gone = await g.post('/api/card/tg'); assert.deepEqual([gone.photo, gone.face], [false, ''], 'фото убрал в Telegram — на карте его тоже нет');
  } finally { await w.stop(); }
});
test('при выпуске Telegram молчал: фото встаёт само потом, а снятое руками нет', async () => {
  const w = await up({ over: { photoWait: 300 } }), g = w.guest(), at = async () => (await g.get('/api/me')).card.face, rest = () => new Promise((ok) => setTimeout(ok, 150));
  try {
    await w.login(g, 50); await w.connect(g, 1, 0.6); w.tg.faces.set(50, 'ключ'); assert.equal((await g.post('/api/card')).face, ''); await rest(); w.tg.faces.set(50, { id: 'a', jpg: JPG(1) }); w.clock.t += 3601; await at(); await rest(); assert.ok(await at(), 'догнало');
    await g.post('/api/card/face', { off: true }); w.clock.t += 90000; await at(); await rest(); assert.equal(await at(), '');
  } finally { await w.stop(); }
});
