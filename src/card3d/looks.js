const lin = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const raw = {
  blue: { ink: '#ffffff', top: '#0f6dff', low: '#003fd2', gem: ['#55b6ff', '#2a86ff'], stone: ['#4d94ff', '#0a4ff2'], deep: ['#0a31ad', '#02125a'], rim: '#6fa6ff', amb: 1.25, mat: [.6, .26, 1, 0], fx: [.15, 0, .86, .3] },
  pearl: { ink: '#152748', top: '#f4f6fd', low: '#dbe4f4', gem: ['#9fb8e4', '#86a2d8'], stone: ['#ffffff', '#cfdcf0'], deep: ['#c2d0e8', '#94a9ce'], rim: '#e3eaf6', amb: 1.2, mat: [.1, .4, .6, 0], fx: [.1, 1, 1, .3] },
  violet: { ink: '#ffffff', top: '#7d3dff', low: '#4c0fd6', gem: ['#cdb0ff', '#a175ff'], stone: ['#a673ff', '#5f22e2'], deep: ['#4a18bf', '#1f0668'], rim: '#b594ff', amb: 1.2, mat: [.95, .42, .0, 0], fx: [.62, 0, .6, .3] },
  gold: { ink: '#3d1f02', top: '#ffbd4c', low: '#ec9a2e', gem: ['#ffe6a6', '#ffd078'], stone: ['#ffd77c', '#dd9a2c'], deep: ['#d9952c', '#a4620f'], rim: '#ffdb91', amb: 1.3, mat: [1, .2, 0, 1], fx: [.2, 0, .3, .2] },
  black: { ink: '#f6f9ff', top: '#12151d', low: '#07090e', gem: ['#262d3d', '#181d29'], stone: ['#2b364f', '#0a0e18'], deep: ['#08090f', '#020204'], rim: '#59637b', amb: .9, mat: [.05, .55, 0, 0], fx: [.6, 0, .5, 1] },
};
export const LOOKS = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, { ...v, ink: lin(v.ink), rim: lin(v.rim), top: lin(v.top), low: lin(v.low), gem: v.gem.map(lin), stone: v.stone.map(lin), deep: v.deep.map(lin) }]));
export const NAMES = Object.keys(raw);
const OWN = [.1, .14, .19, .27, .72], MIX = [.17, .25, .38, .6, 1];
export const paint = ({ base, gem }) => { const b = LOOKS[base], s = gem && LOOKS[gem], [top, low] = s && gem === base ? b.deep : [b.top, b.low], [g0, g1] = s ? s.stone : b.gem; return { col: [top, low, g0, g1], amt: s ? MIX : OWN, metal: s && gem !== base && gem === 'gold' ? 1 : 0 }; };
