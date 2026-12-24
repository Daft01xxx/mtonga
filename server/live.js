'use strict';
const EVERY = 180, HOUR = 3600, DAY = 86_400;

function highOf(rows, t) {
  let best = null, prev = 0; for (const [at, , , , c] of rows.map((r) => r.map(Number)).filter((r) => r[0] + HOUR <= t && r[4] > 0).sort((x, y) => x[0] - y[0])) { prev++; if (!best || c > best.c) best = { at, c, prev }; }
  return best && best.prev > 1 && best.at + HOUR + DAY > t ? best.at + HOUR + DAY : 0;
}
const buyOf = (list, min, t) => list.reduce((u, x) => (x.gram >= min && x.at <= t + 60 ? Math.max(u, x.at + HOUR) : u), 0);

function create(ctx) {
  const { settings, now, log } = ctx; let rows = null, buys = null, tried = 0, job = null;
  function refresh() {
    const { json, GECKO } = ctx.rates, bad = (e) => log(`живые карты: ${e.message}`); tried = now();
    return (job ||= Promise.all([
      json(`${GECKO}/ohlcv/hour?aggregate=1&limit=1000&currency=usd`).then((j) => { rows = j.data.attributes.ohlcv_list; }).catch(bad),
      json(`${GECKO}/trades`).then((j) => { buys = j.data.map((x) => x.attributes).filter((x) => x.kind === 'buy' && !x.is_anomalous).map((x) => ({ at: Math.floor(Date.parse(x.block_timestamp) / 1000), gram: Number(x.from_token_amount) })); }).catch(bad),
    ]).finally(() => { job = null; }));
  }
  function glow() {
    const t = now(), { event, buy_min } = settings.get(); if (event && event.until > t) return { why: 'event', name: event.name, until: event.until };
    const high = rows ? highOf(rows, t) : 0; if (high > t) return { why: 'high', until: high };
    const buy = buys ? buyOf(buys, buy_min, t) : 0; return buy > t ? { why: 'buy', until: buy } : null;
  }
  return {
    glow,
    routes: { 'GET /api/card-live': async () => {
      if (now() - tried >= EVERY) refresh();
      if (job && !(rows && buys) && !glow()) { let timer; await Promise.race([job, new Promise((ok) => { timer = setTimeout(ok, 3000); })]); clearTimeout(timer); }
      return { glow: glow() };
    } },
  };
}
module.exports = { create, highOf, buyOf };
