'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const { Address, beginCell, comment } = require('@ton/core');
const Store = require('../store.js'), Chain = require('../chain.js'), Server = require('../server.js');
const T0 = 1_800_000_000, HEX = () => crypto.randomBytes(32).toString('hex'), adr = (n) => `0:${n.toString(16).padStart(64, '0')}`;
const A = adr(0xa1), B = adr(0xb2), BUYER = adr(0xcc), MASTER = Address.parse(Chain.TOKEN).toRawString(), nice = (a) => Address.parse(a).toString({ urlSafe: true, bounceable: false });
const VM = { type: 'generic', aborted: false, computePhase: { type: 'vm', success: true } };

function fakeNet(clock) {
  const N = { hist: {}, seqno: 100, lt: 1000n, fail: () => false, lagSeq: 0, calls: { last: 0, account: 0, txs: 0, run: 0 }, wallets: {}, supply: 930_881_308_216_054n };
  const hit = (k) => { N.calls[k]++; if (N.fail(k)) throw new Error('лайт-сервер молчит'); };
  N.add = (a, { value = 1_000_000_000n, body = beginCell().endCell(), src = BUYER, bounced = false, description = VM, type = 'internal', at = clock.t } = {}) => {
    const h = (N.hist[a] ||= []), p = h[0]; N.lt += 7n; N.seqno++;
    const t = { id: HEX(), lt: N.lt, now: at, seq: N.seqno, prevTransactionLt: p ? p.lt : 0n, prevTransactionHash: BigInt(`0x${p ? p.id : '0'}`), description, inMessage: { info: type === 'internal' ? { type, bounced, value: { coins: value }, src: Address.parse(src) } : { type }, body } };
    h.unshift(t); return t.id;
  };
  N.net = {
    last: async () => { hit('last'); return { id: { seqno: N.lagSeq || ++N.seqno }, utime: clock.t - 3 }; },
    account: async (b, a) => { hit('account'); if (N.wallets[a]) return { active: true, lt: '1', hash: HEX() }; const t = (N.hist[a] || []).find((x) => x.seq <= (N.lagAcc || b.id.seqno)); return { active: !!t, lt: t ? String(t.lt) : '0', hash: t ? t.id : null }; },
    txs: async (a, lt, hash, n) => { hit('txs'); const h = N.hist[a], i = h.findIndex((x) => x.id === hash); assert.equal(String(h[i].lt), String(lt)); return h.slice(i, i + n); },
    run: async (_, a, m, args) => {
      hit('run'); const sl = (x) => ({ type: 'slice', cell: beginCell().storeAddress(Address.parse(x)).endCell() });
      if (m === 'get_jetton_data') return [{ type: 'int', value: N.supply }];
      if (m === 'get_wallet_address') { const o = args[0].cell.beginParse().loadAddress().toRawString(); return [sl((N.jw ||= {})[o] || adr(0xdead))]; }
      const w = N.wallets[a]; return [{ type: 'int', value: w.units }, sl(w.owner), sl(w.master || MASTER)];
    },
    close() {},
  };
  return N;
}
function world() {
  const clock = { t: T0 }, N = fakeNet(clock), store = Store.open(':memory:'), got = [], logs = [], w = { clock, N, store, got, logs, n: 0, bad: () => false };
  const shop = { incoming(p) { if (w.bad(p)) throw new Error('учёт сломан'); if (store.one('SELECT 1 FROM payments WHERE tx = ?', p.tx)) { w.again = (w.again || 0) + 1; return; } store.run('INSERT INTO payments (tx, nano, sender, memo, how, at) VALUES (?, ?, ?, ?, ?, ?)', p.tx, p.nano, p.sender, p.memo, 'unknown', p.at); got.push(p); } };
  w.boot = () => { if (w.chain) w.chain.stop(); w.chain = Chain.create({ cf: {}, store, now: () => clock.t, log: (t) => logs.push(t), over: { net: N.net }, shop }); return w.chain; }; w.boot();
  w.order = (pay_to = A, { state = 'wait', until = clock.t + 900, at = clock.t } = {}) => { const code = `C${++w.n}`; store.run('INSERT INTO orders (code, kind, state, session, idem, nano, pay_to, until, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', code, 'cap', state, 's', code, 1e9, nice(pay_to), until, at, at); return code; };
  w.tick = async (n = 1, step = 6) => { for (let i = 0; i < n; i++) { clock.t += step; await w.chain.watch(); } };
  w.ids = () => got.map((x) => x.tx); return w;
}
const note = (t) => comment(t);

test('переводы приходят старые первыми, каждый один раз; что было до заказа, не трогаем', async () => {
  const w = world(); w.N.add(A, { at: T0 - 5000, body: note('старое') }); await w.tick(); assert.equal(w.N.calls.last, 0, 'нет заказов — сеть не трогаем');
  w.order(); await w.tick(); assert.deepEqual(w.got, []);
  const ids = []; for (let i = 0; i < 5; i++) ids.push(w.N.add(A, { body: note(`MT-${i}`), value: BigInt(i + 1) * 10n ** 9n })); await w.tick(3); w.boot(); await w.tick(3);
  assert.deepEqual(w.ids(), ids); assert.deepEqual(w.got[1], { tx: ids[1], nano: 2e9, sender: BUYER, to: A, memo: 'MT-1', at: w.got[1].at }); assert.equal(w.again, undefined);
});
test('длинная история: связь рвётся, служба перезапускается, всё пришло по порядку и без повторов', async () => {
  const w = world(); w.order(); await w.tick(); const ids = []; for (let i = 0; i < 700; i++) ids.push(w.N.add(A, { body: note(`n${i}`) }));
  let k = 0; w.N.fail = (c) => c === 'txs' && ++k % 4 === 0; for (let i = 0; i < 40 && w.got.length < 700; i++) await w.tick();
  assert.deepEqual(w.ids(), ids); assert.ok(w.N.calls.txs < 80, `чтение продолжается с места обрыва: ${w.N.calls.txs}`);
  const more = []; for (let i = 0; i < 100; i++) more.push(w.N.add(A)); w.N.fail = (c) => c === 'txs' && ++k % 3 === 0; await w.tick(); w.boot(); await w.tick(); w.N.fail = () => false; await w.tick(2); assert.deepEqual(w.ids(), [...ids, ...more]);
});
test('упали между записью заказа и отметкой: перевод прочитан снова, но засчитан один раз', async () => {
  const w = world(); w.order(); await w.tick(); const mark = w.store.one("SELECT k, v FROM kv WHERE k LIKE 'chain:cur:%'"), ids = [w.N.add(A), w.N.add(A)]; await w.tick();
  w.store.run('UPDATE kv SET v = ? WHERE k = ?', mark.v, mark.k); ids.push(w.N.add(A)); w.boot(); await w.tick(2); assert.deepEqual(w.ids(), ids); assert.equal(w.again, undefined);
  w.store.run('DELETE FROM kv'); w.boot(); await w.tick(2); assert.deepEqual(w.ids(), ids, 'даже без отметок');
});
test('остановили посреди раздачи: остальные переводы придут после запуска', async () => {
  const w = world(); w.order(); await w.tick(); const ids = []; for (let i = 0; i < 5; i++) ids.push(w.N.add(A, { body: note(`n${i}`) })); let off = 0, stop = 'n0';
  w.bad = (p) => { if (p.memo === stop && !off++) w.chain.stop(); return false; }; await w.tick(); assert.deepEqual(w.ids(), ids.slice(0, 1)); stop = 'n3'; off = 0; w.boot(); await w.tick(); assert.deepEqual(w.ids(), ids.slice(0, 4)); w.boot(); await w.tick(); assert.deepEqual(w.ids(), ids); assert.equal(w.again, undefined);
});
test('пока новых переводов нет, база не пишется', async () => { const w = world(); w.order(); await w.tick(2); const n = w.store.one('SELECT total_changes() AS n').n; await w.tick(20); assert.equal(w.store.one('SELECT total_changes() AS n').n, n); });
test('смена pay_to: старый адрес читается, пока по нему ждут оплату, новый — со своего первого заказа', async () => {
  const w = world(); w.order(A); await w.tick(); w.N.add(B, { at: T0 - 9000 }); w.clock.t += 60; w.order(B); const b = w.N.add(B), a = w.N.add(A); await w.tick(2);
  assert.deepEqual(new Set(w.ids()), new Set([a, b])); w.N.fail = () => true; const a2 = w.N.add(A); await w.tick(3); w.N.fail = () => false; await w.tick(); assert.deepEqual(w.ids().slice(2), [a2]);
});
test('деньги остались на счёте — засчитан, вернулись — нет', async () => {
  const w = world(); w.order(); await w.tick(); const d = (o) => ({ type: 'generic', aborted: true, computePhase: { type: 'vm', success: false }, ...o }), skip = (reason) => d({ computePhase: { type: 'skipped', reason } });
  const yes = [w.N.add(A, { description: skip('no-state') }), w.N.add(A, { description: skip('no-gas'), value: 1000n }), w.N.add(A, { description: d() }), w.N.add(A, { description: d({ bouncePhase: { type: 'no-funds' } }) })];
  w.N.add(A, { description: d({ bouncePhase: { type: 'ok' } }) }); w.N.add(A, { bounced: true, body: beginCell().storeUint(0xffffffff, 32).endCell() }); w.N.add(A, { type: 'external-in' }); w.N.add(A, { value: 0n }); w.N.add(A, { src: A });
  await w.tick(2); assert.deepEqual(w.ids(), yes);
});
test('комментарий: несколько ячеек, пустое тело, чужой op, мусор', async () => {
  const cell = (s, ref) => { const b = beginCell().storeBuffer(Buffer.from(s)); return (ref ? b.storeRef(ref) : b).endCell(); }, long = beginCell().storeUint(0, 32).storeBuffer(Buffer.from('MT-ABC')).storeRef(cell('DEF', cell('GHJK'))).endCell();
  const deep = (n) => { let c = cell('x'); for (let i = 0; i < n; i++) c = cell('ы'.repeat(60), c); return beginCell().storeUint(0, 32).storeRef(c).endCell(); };
  const cases = [[long, 'MT-ABCDEFGHJK'], [note('  MT-Q '), 'MT-Q'], [note('привет, это длинный комментарий '.repeat(12)), null], [beginCell().endCell(), ''], [beginCell().storeUint(0, 32).endCell(), ''], [beginCell().storeUint(5, 8).endCell(), ''], [beginCell().storeUint(0x7362d09c, 32).storeBuffer(Buffer.from('MT-ABC')).endCell(), ''], [beginCell().storeUint(0, 32).storeUint(1, 3).endCell(), '']];
  const w = world(); w.order(); await w.tick(); for (const [body] of cases) w.N.add(A, { body }); w.N.add(A, { body: deep(400) }); await w.tick(2);
  assert.equal(w.got.length, cases.length + 1); cases.forEach(([, memo], i) => { if (memo !== null) assert.equal(w.got[i].memo, memo, `случай ${i}`); });
  assert.ok(w.got[2].memo.startsWith('привет, это длинный комментарий привет') && Buffer.byteLength(w.got[2].memo) <= 520); assert.ok(w.got.at(-1).memo.length > 100);
});
test('отставший сервер не сдвигает отметку назад', async () => {
  const w = world(); w.order(); const ids = [w.N.add(A), w.N.add(A)]; await w.tick(); w.N.lagSeq = 101; await w.tick(2); w.N.lagSeq = 0; w.N.lagAcc = 101; await w.tick(2); w.N.lagAcc = 0; ids.push(w.N.add(A)); await w.tick(2);
  assert.deepEqual(w.ids(), ids); assert.equal(w.again, undefined); assert.equal(w.N.calls.txs, 2);
});
test('перевод, на котором сломался учёт, не держит остальные и записывается потом один раз', async () => {
  const w = world(); w.order(); await w.tick(); w.bad = (p) => p.memo === 'яд'; const bad = w.N.add(A, { body: note('яд') }), ok = w.N.add(A); await w.tick(2); assert.deepEqual(w.ids(), [ok]); assert.equal(w.chain.health().stuck, 1);
  w.boot(); await w.tick(); w.bad = () => false; await w.tick(3); assert.deepEqual(w.ids(), [ok, bad]); assert.equal(w.chain.health().stuck, 0); assert.equal(w.logs.filter((t) => t.includes('не записался')).length, 1);
});
test('сервер лежал трое суток: оплата до остановки найдена, хотя заказ давно истёк', async () => {
  const w = world(); w.order(); await w.tick(); const id = w.N.add(A); w.clock.t += 3 * 86400; w.store.run("UPDATE orders SET state = 'expired'"); w.boot(); await w.tick(); assert.deepEqual(w.ids(), [id]);
});
test('через сутки после срока сеть спрашиваем раз в 10 минут, поздний перевод всё равно найден', async () => {
  const w = world(); w.order(); await w.tick(); await w.tick(1, 80_000); const z = w.N.calls.account; await w.tick(10); assert.equal(w.N.calls.account, z + 10, 'сутки после срока — каждые 6 с'); await w.tick(1, 10_000); await w.tick(1, 700); const n = w.N.calls.account; await w.tick(90); assert.equal(w.N.calls.account, n); const id = w.N.add(A); await w.tick(12); assert.deepEqual(w.ids(), [id]); assert.ok(w.N.calls.account - n <= 2);
});
test('сеть молчит больше 10 минут — одно предупреждение, потом одно «снова читается»', async () => {
  const w = world(); w.order(); w.N.fail = () => true; await w.tick(150); assert.equal(w.logs.filter((t) => t.includes('больше 10 минут')).length, 1); assert.equal(w.chain.health().ok, false); w.N.fail = () => false; await w.tick(2); assert.equal(w.logs.filter((t) => t.includes('снова читается')).length, 1); assert.equal(w.chain.health().ok, true);
});
test('случайные сбои, перезапуски, отставания и поломки учёта: пришло ровно то, что отправили', async () => {
  for (let round = 0; round < 25; round++) {
    const w = world(), R = Math.random, sent = { [A]: [], [B]: [] }; w.order(A); w.order(B);
    w.N.fail = () => R() < 0.25; w.bad = () => R() < 0.1;
    for (let i = 0; i < 80; i++) { for (const a of [A, B]) for (let k = R() < 0.1 ? 40 : Math.floor(R() * 3); k > 0; k--) if (R() < 0.8) sent[a].push(w.N.add(a)); else w.N.add(a, { type: 'external-in' }); w.N.lagAcc = R() < 0.1 ? w.N.seqno - 20 : 0; if (R() < 0.15) w.boot(); if (R() < 0.05) { const m = w.store.all("SELECT k, v FROM kv WHERE k LIKE 'chain:cur:%'"); await w.tick(); for (const x of m) w.store.run('UPDATE kv SET v = ? WHERE k = ?', x.v, x.k); w.boot(); } await w.tick(); }
    w.N.fail = () => false; w.bad = () => false; w.N.lagAcc = 0; await w.tick(4);
    assert.equal(w.got.length, new Set(w.ids()).size); assert.deepEqual(new Set(w.ids()), new Set([...sent[A], ...sent[B]])); assert.equal(w.again, undefined);
  }
});

test('баланс: доля вниз, память 30 с, свежий не чаще 5 с, одновременные вопросы — одно чтение', async () => {
  const w = world(), jw = adr(0x77); w.N.jw = { [BUYER]: jw }; w.N.wallets[jw] = { units: 4_654_406_541_080n, owner: BUYER }; const h = await Promise.all([w.chain.holding(BUYER), w.chain.holding(nice(BUYER)), w.chain.holding(BUYER, { fresh: true })]);
  assert.equal(h[0], h[1]); assert.equal(h[0], h[2]); assert.equal(h[0].units, 4_654_406_541_080n); assert.equal(h[0].percent, 0.499999); assert.equal(w.chain.whole(h[0].units), 4_654_406); const n = w.N.calls.run;
  w.N.wallets[jw].units += 1n; w.clock.t += 4; await w.chain.holding(BUYER, { fresh: true }); await w.chain.holding(BUYER); assert.equal(w.N.calls.run, n); w.clock.t += 2; assert.equal((await w.chain.holding(BUYER)).percent, 0.499999); assert.equal((await w.chain.holding(BUYER, { fresh: true })).percent, 0.5);
  w.clock.t += 31; w.N.wallets[jw].units = 0n; assert.equal((await w.chain.holding(BUYER)).percent, 0); assert.equal((await w.chain.holding(A)).units, 0n, 'кошелька токена нет');
});
test('баланс: чужой владелец, чужой токен и молчащая сеть — ошибка, а не ноль', async () => {
  const w = world(), jw = adr(0x77); w.N.jw = { [BUYER]: jw }; w.N.wallets[jw] = { units: 5n, owner: A }; await assert.rejects(w.chain.holding(BUYER), /чужой/); w.N.wallets[jw] = { units: 5n, owner: BUYER, master: A }; await assert.rejects(w.chain.holding(BUYER), /чужой/);
  w.N.wallets[jw] = { units: 5n, owner: BUYER }; w.N.fail = () => true; await assert.rejects(w.chain.holding(BUYER), /молчит/); w.N.fail = () => false; assert.equal((await w.chain.holding(BUYER)).units, 5n);
});
test('вместе с настоящим магазином: заказ оплачен один раз, номера выданы, второй перевод — лишний', async () => {
  const clock = { t: T0 }, N = fakeNet(clock), app = Server.create({ port: 0, data: ':memory:', url: 'http://127.0.0.1', botToken: '', admins: [1] }, { net: N.net, now: () => clock.t, log() {}, quiet: true }), { store, chain, shop } = app.ctx; if (!shop) return;
  const code = 'ABCDEFGHJK'; store.run('INSERT INTO orders (code, kind, state, session, idem, color, qty, nano, pay_to, until, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', code, 'cap', 'wait', 's', 'i', 'blue', 2, 5e9, nice(A), T0 + 900, T0, T0);
  await chain.watch(); N.add(A, { value: 5_000_000_000n, body: note(`MT-${code}`) }); clock.t += 6; await chain.watch(); await chain.watch(); store.run("DELETE FROM kv WHERE k LIKE 'chain:%'"); await chain.watch();
  assert.equal(store.one('SELECT state FROM orders').state, 'paid'); assert.equal(store.one('SELECT COUNT(*) AS n FROM numbers').n, 2); N.add(A, { value: 5_000_000_000n, body: note(`MT-${code}`) }); clock.t += 6; await chain.watch();
  assert.deepEqual(store.all('SELECT how FROM payments').map((x) => x.how).sort(), ['extra', 'ok']); assert.equal(store.one('SELECT COUNT(*) AS n FROM numbers').n, 2); store.close();
});

test('seen — докуда история прочитана целиком; blind — по каждому адресу отдельно', async () => {
  const w = world(), acc = w.N.net.account; let off = false; w.N.net.account = async (b, a) => { if (off && a === A) throw new Error('молчит'); return acc(b, a); };
  w.order(A); w.order(B); assert.equal(w.chain.seen(nice(A)), 0, 'после запуска ещё не читали'); await w.tick(); assert.equal(w.chain.seen(nice(A)), w.clock.t - 3, 'время блока, а не наши часы'); assert.equal(w.chain.blind(nice(A)), false);
  off = true; const last = w.chain.seen(A); await w.tick(1); await w.tick(1, 599); assert.equal(w.chain.blind(A), false); await w.tick(1, 10); assert.equal(w.chain.blind(A), true); assert.equal(w.chain.blind(nice(B)), false); assert.equal(w.chain.seen(A), last); assert.equal(w.chain.seen(B), w.clock.t - 3); off = false; await w.tick(); assert.equal(w.chain.blind(A), false); assert.equal(w.chain.seen(A), w.clock.t - 3);
  for (let i = 0; i < 60; i++) w.N.add(A); let k = 0; w.N.fail = (c) => c === 'txs' && ++k > 1; const was = w.chain.seen(A); await w.tick(); assert.equal(w.chain.seen(A), was); w.N.fail = () => false; const from = w.clock.t; await w.tick(); assert.equal(w.chain.seen(A), from - 3, 'на момент начала чтения'); w.boot(); assert.equal(w.chain.seen(A), 0);
});
