(() => {
  const { $, en, on, pick, data, num, usd } = M; if (!$('#perks')) return;
  en({ pkA: 'Open the card', pkA1: 'MTONGA in your wallet', pkA2: 'Your own number anyone can check', pkA3: 'Your Telegram photo and username', pkA4: 'Fusion with a friend’s card', pkB: 'Card perks', pkB1: 'of supply in your wallet', pkB2: 'Your handle embroidered for free', pkB3: 'A physical card in the parcel', pkC: 'Gold card' });
  const pc = (x) => pick(`${num(x, 2)} %`, `${num(x, 2)}%`), short = (n) => (n >= 1e6 ? pick(`${num(n / 1e6, 2)} млн`, `${num(n / 1e6, 2)}M`) : num(n));
  on('data', () => {
    const s = data.shop || {}, all = (data.token && data.token.supply) || 930881308, price = data.market && data.market.price_usd, open = s.cardTokens ?? 1e6, a = s.cardMin ?? .5, b = s.goldMin ?? 1, c = s.off ?? 5, d = s.offShip ?? 5;
    const now = (n) => (price ? pick(`Сейчас ${usd(Math.round(n * price))}`, `${usd(Math.round(n * price))} now`) : '\u00a0'), of = (p) => { const n = Math.ceil(all * p / 100); return `${num(n)} MTONGA` + (price ? pick(`, сейчас\u00a0${usd(Math.round(n * price)).replace(/ /g, '\u00a0')}`, `, ${usd(Math.round(n * price))} now`) : ''); };
    $('#pk-n1').textContent = short(open); $('#pk-n2').textContent = pc(a); $('#pk-n3').textContent = pc(b); $('#pk-s1').textContent = now(open); $('#pk-s2').textContent = of(a); $('#pk-s3').textContent = of(b);
    const NAME = { pearl: ['жемчужный', 'pearl'], violet: ['фиолетовый', 'violet'], black: ['чёрный', 'black'] }, free = [pick('синий', 'blue'), ...Object.keys(NAME).filter((k) => (s.designs || { pearl: 0, violet: 0, black: 0 })[k] === 0).map((k) => pick(...NAME[k]))], list = free.length > 1 ? `${free.slice(0, -1).join(', ')}${pick(' и ', ' and ')}${free.at(-1)}` : free[0], row = free.length > 3 ? pick('Все цвета бесплатно, кроме золотого', 'Every colour but gold is free') : pick(`${list} цвет бесплатно`, `${list} for free`);
    $('#pk-free').hidden = free.length < 2; $('#pk-free').textContent = row[0].toUpperCase() + row.slice(1);
    $('.pk-off').hidden = !c && !d; $('#pk-off').textContent = `−${pc(c || d)}`; $('#pk-offt').textContent = c && c === d ? pick('Скидка на кепку и доставку СДЭК', 'Off the cap and CDEK delivery') : c && d ? pick(`Скидка на кепку, на доставку СДЭК −${pc(d)}`, `Off the cap, −${pc(d)} off CDEK delivery`) : c ? pick('Скидка на кепку', 'Off the cap') : pick('Скидка на доставку СДЭК', 'Off CDEK delivery');
  });
})();
