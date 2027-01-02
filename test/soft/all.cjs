// все машины: строятся во всех кузовах, гараж, заезд, звук, треугольники. all.cjs файл
const { boot } = require('./run.cjs');
(async () => { const [, , f, lo = 0, hi = 14] = process.argv, N = 14, q = await boot(f, { ls: { gq: 2, ver: 99, hn: 9, steer23: 1, car: 10, own: [...Array(N).keys()], k38: 1, gas48: 1 }, w: 300, h: 300 }), g = q.g, R = g.R.render.bind(g.R); g.R.render = () => {};
  const count = (m) => { let t = 0, d = 0; m.traverse((o) => { if (o.isMesh && o.visible) { const G = o.geometry; d++; t += (G.index ? G.index.count : G.attributes.position.count) / 3; } }); return (t / 1000).toFixed(0) + 'к/' + d; };
  q.W('#gar').click(); await q.wait(100);
  for (let c = +lo; c < +hi; c++) { let n = 0; while (g.S.car !== c && n++ < N) q.W('#g2').click(); const a = count(g.car); q.W('#go') && 0; console.log(c, q.W('#gn').textContent, 'гараж', a, g.car.userData.isHero ? '' : 'СТАРАЯ'); }
  console.log(__errs.slice(0, 3)); process.exit(0); })();
