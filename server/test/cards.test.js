'use strict';
const test = require('node:test'), assert = require('node:assert'), { up } = require('./who');

test('карта: выпуск от миллиона монет, повтор та же, чужая без кошелька', async () => {
  const w = await up({ bot: false }), g = w.guest(), x = w.guest();
  try {
    assert.equal((await g.post('/api/card')).error, 'wallet'); const raw = await w.connect(g, 1, 999_999_999_999n); const no = await g.post('/api/card'); assert.equal(no.error, 'share'); assert.equal(no.need, 1); assert.equal(no.ru.replace(/\s/g, ' '), 'Карта для тех, у кого от 1 000 000 MTONGA. Не хватает 1 MTONGA.'); assert.equal(no.en, 'The card is for holders of 1,000,000 MTONGA or more. You need 1 more MTONGA.'); assert.equal((await g.get('/api/card')).code, 404);
    w.share.set(raw, 'сбой'); assert.equal((await g.post('/api/card')).error, 'net'); w.share.set(raw, 1_000_000_000_000n);
    const [a, b] = await Promise.all([g.post('/api/card'), g.post('/api/card')]); assert.match(a.id, /^\d{8}$/); assert.equal(a.id, b.id); assert.deepEqual(w.asked.at(-1), [raw, true], 'доля спрошена свежая');
    assert.deepEqual([a.base, a.gem, a.fusion, a.active, a.designs], ['blue', 'blue', null, true, { blue: 'have', pearl: 'have', violet: 'have', gold: 'need', black: 'have' }]); assert.equal((await g.get('/api/me')).card.id, a.id);
    assert.deepEqual(await x.get(`/api/card/${a.id}`), { code: 200, id: a.id, nick: '', base: 'blue', gem: 'blue', fused: false, since: w.clock.t, active: true }); for (const id of ['1', '99999999', 'invite', "1'--"]) assert.equal((await x.get(`/api/card/${id}`)).code, 404);
    w.share.set(raw, 0.09); assert.equal((await x.get(`/api/card/${a.id}`)).active, true, 'память 10 минут'); w.clock.t += 601; assert.equal((await x.get(`/api/card/${a.id}`)).active, false); w.clock.t += 601; w.share.set(raw, 'сбой'); assert.equal((await x.get(`/api/card/${a.id}`)).active, false, 'сеть молчит — последнее известное');
  } finally { await w.stop(); }
});

test('вид: золото по доле, чужие сочетания и некупленное нельзя, ник проверяется', async () => {
  const w = await up({ bot: false }), g = w.guest();
  try {
    w.app.ctx.settings.set({ designs: { pearl: null, violet: null, black: null } }); const raw = await w.connect(g, 1, 0.6), look = (b) => g.post('/api/card/look', b); assert.equal((await look({ nick: 'a' })).error, 'card'); await g.post('/api/card');
    const gold = await look({ base: 'gold' }); assert.equal(gold.error, 'gold'); assert.equal(gold.need, 4_000_000); assert.equal((await look({ base: 'blue', gem: 'black' })).error, 'fusion'); assert.equal((await look({ base: 'violet' })).error, 'design'); assert.equal((await look({ base: 'toString' })).field, 'base'); assert.equal((await look({ base: 'blue', gem: 7 })).field, 'gem');
    for (const n of ['<img>', 'два слова', 'a'.repeat(33), 5]) assert.equal((await look({ nick: n })).field, 'nick'); assert.equal((await look({ nick: '@tim_1' })).nick, '@tim_1');
    w.share.set(raw, 1); const ok = await look({ base: 'gold' }); assert.deepEqual([ok.base, ok.gem, ok.nick, ok.designs.gold], ['gold', 'gold', '@tim_1', 'have']);
    w.share.set(raw, 0.6); assert.equal((await g.get('/api/card')).base, 'blue', 'доля упала — золото снято'); assert.equal((await look({ base: 'gold' })).error, 'gold'); w.share.set(raw, 1.2); assert.equal((await g.get('/api/card')).base, 'gold');
    w.store.run("INSERT INTO owned SELECT id, 'violet', 1 FROM cards"); assert.equal((await look({ base: 'violet' })).gem, 'violet'); w.share.set(raw, 0.09); assert.equal((await look({ nick: '' })).error, 'share');
  } finally { await w.stop(); }
});

test('бесплатные фоны: каждому с действующей картой, золото и сочетания по-прежнему нет, цена возвращается', async () => {
  const w = await up({ bot: false }), g = w.guest(), set = (designs) => w.app.ctx.settings.set({ designs });
  try {
    const raw = await w.connect(g, 1, 1_000_000_000_000n), look = (b) => g.post('/api/card/look', b); assert.equal((await look({ base: 'pearl' })).error, 'card', 'без карты нельзя'); await g.post('/api/card');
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
    await w.connect(g, 1, 0.6); const buy = (design, idem = 'idem-0001') => g.post('/api/card/buy', { design, idem }); assert.equal((await buy('pearl')).error, 'card'); const c = await g.post('/api/card');
    w.app.ctx.settings.set({ sales: true, designs: { pearl: 12.5 } }); assert.equal((await g.get('/api/card')).designs.pearl, 'buy'); assert.equal((await buy('violet')).error, 'closed'); assert.equal((await buy('gold')).error, 'closed'); assert.equal((await buy('blue')).error, 'have'); assert.equal((await buy('нет')).error, 'field');
    const o = await buy('pearl'); assert.deepEqual([o.code.length, o.kind, o.state, o.nano], [10, 'design', 'wait', 12.5e9]); assert.equal((await buy('pearl')).code, o.code, 'тот же idem');
    w.app.ctx.shop.incoming({ tx: 't1', nano: o.nano, sender: null, to: o.pay_to, memo: `MT-${o.code}`, at: w.clock.t }); assert.equal((await g.get('/api/card')).designs.pearl, 'have'); assert.equal((await buy('pearl', 'idem-0002')).error, 'have'); assert.equal((await g.post('/api/card/look', { base: 'pearl' })).base, 'pearl'); assert.equal(c.designs.pearl, 'have', 'пока цена 0 — бесплатно');
  } finally { await w.stop(); }
});

test('слияние: фон пригласившего и камень принявшего у обоих, приглашение одно и на один раз', async () => {
  const w = await up({ bot: false }), a = w.guest(), b = w.guest(), c = w.guest(), z = w.guest();
  try {
    const ra = await w.connect(a, 1, 1.5), rb = await w.connect(b, 2, 0.6), rc = await w.connect(c, 3, 0.6); assert.equal((await a.post('/api/card/invite')).error, 'card'); const ca = await a.post('/api/card'), cb = await b.post('/api/card'), cc = await c.post('/api/card'); await a.post('/api/card/look', { base: 'gold' });
    const old = await a.post('/api/card/invite'), i = await a.post('/api/card/invite'), at = (x, k = i) => x.get(`/api/card/invite/${k.code}`), join = (x, k = i) => x.post(`/api/card/invite/${k.code}`);
    assert.equal(i.url, `https://mtonga.tonkit.io/card?m=${i.code}`); assert.match(i.code, /^[\w-]{32}$/); assert.ok(!JSON.stringify(w.store.all('SELECT * FROM invites')).includes(i.code), 'в базе только хеш'); assert.equal((await join(b, old)).error, 'late', 'новое гасит старое'); assert.equal((await z.get('/api/card/invite/nope')).code, 410);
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
  try { await w.connect(a, 1, 1); await w.connect(b, 1, 1); await a.post('/api/card'); const i = await a.post('/api/card/invite'); assert.equal((await b.post(`/api/card/invite/${i.code}`)).error, 'self'); assert.equal(w.store.one('SELECT COUNT(*) AS n FROM fusions').n, 0); } finally { await w.stop(); }
});

test('слияние отдаёт только свой цвет: золото и платный фон дальше не расходятся', async () => {
  const w = await up({ bot: false }), g = w.guest(), n = w.guest(), k = w.guest(), join = async (from, to) => to.post(`/api/card/invite/${(await from.post('/api/card/invite')).code}`), look = (x) => [x.base, x.gem];
  try {
    const rg = await w.connect(g, 1, 1.2); await w.connect(n, 2, 0.1); await w.connect(k, 3, 0.1); for (const x of [g, n, k]) await x.post('/api/card'); await g.post('/api/card/look', { base: 'gold' });
    assert.deepEqual(look(await join(n, g)), ['blue', 'gold']); await g.post('/api/card/look', { base: 'gold' });
    assert.deepEqual(look(await join(g, n)), ['gold', 'blue'], 'полученный камень назад не отдаёт'); assert.equal((await n.post('/api/card/look', { base: 'gold' })).error, 'gold'); assert.deepEqual(look(await join(n, k)), ['blue', 'blue'], 'и третьему тоже');
    const h = w.guest(); await w.connect(h, 4, 1.2); await h.post('/api/card'); await h.post('/api/card/look', { base: 'gold' }); await g.post('/api/card/look', { base: 'gold' }); assert.deepEqual(look(await join(h, g)), ['gold', 'gold']); w.share.set(rg, 0.1); assert.deepEqual(look(await g.get('/api/card')), ['blue', 'blue']); assert.equal((await g.post('/api/card/look', { base: 'blue' })).base, 'blue'); assert.equal((await g.post('/api/card/look', { base: 'gold' })).error, 'gold');
  } finally { await w.stop(); }
});
