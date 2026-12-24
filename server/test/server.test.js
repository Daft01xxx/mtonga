'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), net = require('node:net');
const S = require('../server.js'), Settings = require('../settings.js'), Store = require('../store.js'), { up, till, proof } = require('./who');

const raw = (port, line) => new Promise((ok) => { let s = ''; const c = net.connect(port, '127.0.0.1', () => c.write(`${line}\r\nHost: x\r\nConnection: close\r\n\r\n`)); c.on('data', (d) => { s += d; }); c.on('close', () => ok(s)); c.on('error', () => ok(s)); setTimeout(() => c.destroy(), 2000).unref(); });
test('кривой адрес не роняет сервер', async () => {
  const w = await up({ bot: false }), { port } = w.app.server.address();
  try { for (const u of ['//', '//a:b/../', '//[/', '/\\', 'http://[/', '*', '/api/orders/%zz', '/api/orders/%', '/%00', `/${'a'.repeat(9000)}`, '?', '/api/site?%=%zz&a']) { const r = await raw(port, `GET ${u} HTTP/1.1`); assert.match(r, /^HTTP\/1\.1 (200|4\d\d) /, `${u.slice(0, 20)}: ${r.slice(0, 60)}`); assert.ok(!/ 500 /.test(r)); } assert.equal((await w.guest().get('/api/site')).code, 200); assert.ok(!w.logs.some((x) => /сбой/.test(x)), w.logs.join('\n')); } finally { await w.stop(); }
});
test('слишком большое тело: понятный отказ 413, а не обрыв', async () => {
  const w = await up({ bot: false }), { port } = w.app.server.address(); try { for (const n of [70e3, 2e6, 6e6]) { const r = await fetch(`http://127.0.0.1:${port}/api/orders/quote`, { method: 'POST', headers: { 'x-mt': '1', 'x-real-ip': `1.1.1.${n % 97}` }, body: 'x'.repeat(n) }); assert.equal(r.status, 413); assert.equal((await r.json()).error, 'big'); } } finally { await w.stop(); }
});
test('адреса: у IPv6 один дом — первые 64 бита, его запросы считаются вместе', async () => {
  for (const [a, b] of [['1.2.3.4', '1.2.3.4'], ['::ffff:1.2.3.4', '1.2.3.4'], ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'], ['2001:0DB8:0001:0002::1', '2001:db8:1:2::/64'], ['2001:db8::1', '2001:db8:0:0::/64'], ['::1', '0:0:0:0::/64'], ['fe80::1%en0', 'fe80:0:0:0::/64'], ['', '']]) assert.equal(S.near(a), b, a);
  const w = await up({ bot: false }); try { let ok = 0; for (let i = 0; i < 640; i++) ok += (await w.guest(`2001:db8:7:7::${i.toString(16)}`).get('/api/site')).code === 200; assert.equal(ok, 600); assert.equal((await w.guest('2001:db8:7:8::1').get('/api/site')).code, 200); } finally { await w.stop(); }
});
test('ключ сессии меняется при входе и подключении кошелька: подложенная cookie ничего не открывает', async () => {
  const w = await up({ admins: [1] }), evil = w.guest(), g = w.guest();
  try {
    await evil.post('/api/tg/begin', { admin: true }); const planted = evil.jar.get('__Host-mt'); assert.ok(planted); g.steal(evil); await w.login(g, 1); assert.equal((await g.get('/api/me')).admin, true); assert.notEqual(g.jar.get('__Host-mt'), planted); assert.equal((await evil.get('/api/me')).admin, false); assert.equal((await evil.get('/api/admin/home')).code, 401);
    const a = w.guest(), b = w.guest(); await a.post('/api/tg/begin'); b.steal(a); const own = await w.connect(b, 5, 1); assert.ok((await b.get('/api/me')).wallet); assert.equal((await a.get('/api/me')).wallet, null, own);
    w.app.ctx.settings.set({ sales: true }); w.app.ctx.rates.rub = async () => ({ rub: 150, at: w.clock.t }); const c = w.guest(), o = await c.post('/api/orders', { idem: 'zakaz-000001', color: 'blue', qty: 1, country: 'RU', name: 'Ёлкина Анна', address: '101000, Москва, ул. Примерная, 1', phone: '+79000001001' }); assert.equal(o.code.length, 10, JSON.stringify(o)); await w.connect(c, 6, 0); assert.equal((await c.get(`/api/orders/${o.code}`)).state, 'wait');
    const d = w.guest(); await w.connect(d, 6, 0); assert.equal((await d.get(`/api/orders/${o.code}`)).state, 'wait', 'и виден с другого устройства того же кошелька');
    const e = w.guest(); e.jar.set('mt', g.jar.get('__Host-mt')); assert.equal((await e.get('/api/me')).admin, false); w.clock.t += 601; await g.get('/api/me'); assert.match(g.set.join(), /__Host-mt=.*Path=\/; HttpOnly; Max-Age=7776000; Secure/); await g.get('/api/me'); assert.equal(g.set.length, 0);
  } finally { await w.stop(); }
});
test('вызовы для подписи кошелька не кончаются, сколько бы их ни взяли', async () => {
  const w = await up({ bot: false }), fn = w.app.ctx.account.routes['POST /api/wallet/nonce'], g = w.guest(); try { const q = { s: { id: null, make() { return this; } }, ip: '1.1.1.1' }; for (let i = 0; i < 25_000; i++) await fn(q); await w.connect(g, 9, 1); assert.ok((await g.get('/api/me')).wallet); const { payload } = await g.post('/api/wallet/nonce'); const bad = proof({ seed: 9, payload: payload.replace(/.$/, (c) => (c === '0' ? '1' : '0')), ts: w.clock.t }); assert.notEqual((await g.post('/api/wallet/proof', bad.body)).code, 200); } finally { await w.stop(); }
});
test('список админов: MT_ADMINS действует, пока его не сменили в админке; запасной ключ возвращает список службы', () => {
  const store = Store.open(':memory:'), go = (admins, only) => Settings.create({ store, admins, only }); assert.equal(go([1, 2]).set({ price: 4500 }).ok, true); assert.deepEqual(go([1]).get().admins, [1], 'убрали из службы — убран'); assert.equal(go([1]).get().price, 4500);
  go([1]).set({ admins: [1, 3] }); assert.deepEqual(go([1]).get().admins, [1, 3]); const x = go([1], true); assert.deepEqual(x.get().admins, [1]); assert.equal(x.set({ admins: [1, 4] }).bad, 'admins'); x.set({ price: 4600 }); assert.deepEqual(go([1]).get().admins, [1, 3], 'запасной ключ базу не портит'); store.close();
  assert.equal(S.conf({ MT_ADMINS_ONLY: '1', MT_ADMINS: '1, 2,x' }).adminsOnly, true);
});
