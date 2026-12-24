'use strict';
const test = require('node:test'), assert = require('node:assert'), { up, till } = require('./who'), Pass = require('../pass');
const put = async (w, id, p) => w.store.run('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', `pass.${id}`, JSON.stringify(await Pass.make(p, 1)));

test('пароль: верный открывает управление своему админу, в базе и журнале его нет', async () => {
  const w = await up({ admins: [1, 2], hush: true }), g = w.guest(), P = Pass.fresh();
  try {
    assert.match(P, /^([a-z2-9]{5}-){3}[a-z2-9]{5}$/); assert.equal((await g.post('/api/admin-enter', { password: P })).error, 'pass', 'пароля ещё нет'); await put(w, 2, P);
    for (const x of [undefined, '', '   ', 5, 'a'.repeat(201)]) assert.equal((await w.guest().post('/api/admin-enter', { password: x })).error, 'field'); assert.equal((await g.post('/api/admin-enter', { password: `${P}x` })).error, 'pass'); assert.equal((await g.get('/api/admin/home')).code, 401);
    const old = g.cookie(), me = await g.post('/api/admin-enter', { password: ` ${P} ` }); assert.deepEqual([me.admin, me.tg.id, me.tg.name], [true, 2, 'Администратор']); assert.equal((await g.get('/api/admin/home')).code, 200); assert.notEqual(g.cookie(), old, 'ключ сессии сменился');
    assert.ok(!JSON.stringify([...w.store.all('SELECT * FROM kv'), ...w.store.all('SELECT * FROM audit'), ...w.logs]).includes(P)); assert.deepEqual(w.store.all('SELECT tg_id, what, data FROM audit'), [{ tg_id: 2, what: 'login', data: '{"by":"pass"}' }]);
    const m = await till(() => w.tg.to(2)[0]); assert.match(m.text, /по паролю/); assert.ok(!m.text.includes(P)); assert.equal(w.tg.to(1).length, 0, 'письмо только тому, чей пароль');
    await g.post('/api/tg/leave'); assert.equal((await g.get('/api/admin/home')).code, 401); assert.equal((await g.post('/api/admin-enter', { password: P })).admin, true); await new Promise((ok) => setTimeout(ok, 60)); assert.equal(w.tg.to(2).length, 1, 'знакомый браузер — без письма');
    w.clock.t += 15 * 86400; assert.equal((await g.get('/api/admin/home')).code, 403, 'через 14 дней войти заново'); w.app.ctx.settings.set({ admins: [1] }); assert.equal((await w.guest().post('/api/admin-enter', { password: P })).error, 'pass', 'убрали из админов — пароль не работает');
  } finally { await w.stop(); }
});

test('пароль: подбор упирается в счётчик, знакомому браузеру чужой поток не мешает', async () => {
  const w = await up({ admins: [1], bot: false }), mine = w.guest(), evil = w.guest(), P = 'правильный пароль';
  try {
    await put(w, 1, P); assert.equal((await mine.post('/api/admin-enter', { password: P })).admin, true); await mine.post('/api/tg/leave');
    const l = await Promise.all(Array.from({ length: 9 }, (_, i) => evil.post('/api/admin-enter', { password: `неверный ${i}` }))); assert.equal(l.filter((x) => x.error === 'pass').length, 6); assert.equal(l.filter((x) => x.error === 'often').length, 3); assert.equal((await evil.post('/api/admin-enter', { password: P })).error, 'often', 'и верный уже не примут');
    for (let i = 0; i < 70; i++) w.app.ctx.often('pass', [60, 600]); assert.equal((await w.guest().post('/api/admin-enter', { password: P })).error, 'often'); assert.equal((await mine.post('/api/admin-enter', { password: P })).admin, true, 'знакомый браузер входит'); w.clock.t += 601; assert.equal((await evil.post('/api/admin-enter', { password: P })).admin, true);
  } finally { await w.stop(); }
});

test('смена пароля: нужен прежний, остальные входы закрываются, чужому нельзя', async () => {
  const w = await up({ admins: [1, 2] }), a = w.guest(), b = w.guest(), x = w.guest(), P = 'первый пароль 1', N = 'второй пароль 2';
  try {
    assert.equal((await x.post('/api/admin/password', { password: N })).code, 401); await put(w, 1, P); await a.post('/api/admin-enter', { password: P }); await b.post('/api/admin-enter', { password: P }); assert.equal((await a.get('/api/admin/settings')).pass, true);
    assert.equal((await a.post('/api/admin/password', { old: P, password: 'короткий' })).field, 'password'); assert.equal((await a.post('/api/admin/password', { password: N })).error, 'old'); assert.equal((await a.post('/api/admin/password', { old: N, password: N })).error, 'old');
    assert.equal((await a.post('/api/admin/password', { old: P, password: N })).ok, true); assert.equal((await a.get('/api/admin/home')).code, 200); assert.equal((await b.get('/api/admin/home')).code, 403, 'второй вход закрыт'); assert.equal((await b.post('/api/admin-enter', { password: P })).error, 'pass'); assert.equal((await b.post('/api/admin-enter', { password: N })).admin, true);
    await w.login(x, 2); assert.equal((await x.get('/api/admin/settings')).pass, false); assert.equal((await x.post('/api/admin/password', { password: 'пароль второго' })).ok, true, 'первый пароль ставится без прежнего'); assert.equal((await w.guest().post('/api/admin-enter', { password: 'пароль второго' })).tg.id, 2);
  } finally { await w.stop(); }
});
