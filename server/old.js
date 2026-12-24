'use strict';
const URL = 'https://mtonga.tonclub.club/api/site', EVERY = 300;

function create(ctx) {
  const { cf, store, settings, now, log } = ctx; let last = null, going = null, timer = null;
  const entered = () => store.one('SELECT COUNT(*) AS n FROM taken').n, state = () => (last ? { ...last, entered: entered() } : null);
  const ask = () => (going ||= (async () => {
    try { const j = await ctx.rates.json(URL), n = Number(j.issued); if (Number.isSafeInteger(n) && n >= 0) last = { sales: j.sales === true && j.maintenance !== true, issued: n, at: now() }; } catch (_) { }
  })().finally(() => { going = null; }));
  async function look(fresh) {
    if (fresh || !last || now() - last.at > EVERY) { let t; await Promise.race([ask(), new Promise((ok) => { t = setTimeout(ok, 4000); })]); clearTimeout(t); }
    return state();
  }
  async function guard() {
    if (!settings.get().sales) return; await ask(); const z = state(); if (!z || z.issued <= z.entered || !settings.get().sales) return;
    settings.set({ sales: false }); log(`старый магазин выдал ${z.issued}, внесено ${z.entered}: приём закрыт`);
    if (ctx.bot && ctx.bot.tellAdmins) await ctx.bot.tellAdmins(`<b>Приём заказов остановлен</b>\nСтарый магазин выдал номеров: ${z.issued}, на новом сайте внесено ${z.entered}. Внесите их, чтобы один номер не достался двоим, и откройте приём снова.`, [[{ text: 'Внести номера', url: `${cf.url}/admin#caps` }]]);
  }
  return {
    routes: {}, look, guard,
    start() { if (cf.dev) return; const go = () => guard().catch((e) => log(`старый магазин: ${e.message}`)); timer = setInterval(go, EVERY * 1000); timer.unref(); },
    stop() { clearInterval(timer); },
  };
}
module.exports = { create };
