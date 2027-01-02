// Прохожие вблизи
const { boot, shot } = require('./run.cjs'), fs = require('fs');
(async () => { const q = await boot(process.argv[2], { ls: { gq: +(process.env.GQ || 2), ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1, ctl: { st: 2, gas: 1, gasc: 1 } }, w: 900, h: 480 }), g = q.g, R = g.R.render.bind(g.R); g.R.render = () => {}; g.S.wx = 0; q.W('#big48').click(); await q.wait(700); const W = g.world; __roam.begin({ t: -1, x: 2090, z: -4602, a: -1.57, v: {}, k: 0 }); g.race.t = 20; for (let i = 0; i < 200; i++) g.step(1 / 60); g.R.render = R; for (let i = 0; i < 12; i++) g.step(1 / 60);
  const l = W.folk.list.filter((a) => a.on && a !== W.folk.officer).slice(0, 2); let n = 0;
  for (const a of l) { const cx = a.x + 2.4, cz = a.z + 1.3; g.R.render = (S, c) => { if (S.children.length > 8) { c.position.set(cx, a.y + 1.45, cz); c.up.set(0, 1, 0); c.lookAt(a.x, a.y + 0.95, a.z); c.updateMatrixWorld(); } R(S, c); }; g.step(1 / 60); fs.writeFileSync(process.argv[3] + n++ + '.jpg', shot().toBuffer('image/jpeg', 92)); }
  console.log(__errs.slice(0, 3)); process.exit(0); })();
