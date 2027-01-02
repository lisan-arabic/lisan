// карточки деталей: cards.cjs файл выход машина... (снимок берём прямо с холста игры)
const { boot, shot } = require('./run.cjs'), fs = require('fs');
(async () => { const [, , f, out, ...cars] = process.argv, q = await boot(f, { ls: { gq: 2, ver: 99, hn: 9, steer23: 1, car: +cars[0], own: [10, ...cars.map(Number)], k38: 1, gas48: 1 }, w: 300, h: 300 }), g = q.g, { createCanvas } = require('./dom.cjs').nc, R = g.R.render.bind(g.R); let P = [];
  g.R.render = (s, k) => { if (k.fov === 28 && Math.abs(k.aspect - 168 / 126) < 0.01) { R(s, k); const c = shot(), o = createCanvas(168, 126); o.getContext('2d').drawImage(c, 0, c.height - 126, 168, 126, 0, 0, 168, 126); P.push(o); } };
  q.W('#gar').click(); await q.wait(200);
  for (const c of cars) { while (g.S.car !== +c) q.W('#g2').click(); P = []; [...q.W('#gtb').querySelectorAll('button')][2].click(); await q.wait(2500); let n = -1; while (P.length !== n) { n = P.length; await q.wait(900); } const W = 9, C = createCanvas(W * 172, Math.ceil(P.length / W) * 130), x = C.getContext('2d'); P.forEach((v, i) => x.drawImage(v, (i % W) * 172, ((i / W) | 0) * 130)); fs.writeFileSync(out + c + '.jpg', C.toBuffer('image/jpeg', 88)); console.log(c, P.length); }
  console.log(__errs.slice(0, 3)); process.exit(0); })();
