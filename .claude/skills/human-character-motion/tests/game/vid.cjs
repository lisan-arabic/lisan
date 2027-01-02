// было/стало: node probe.cjs файл кадры  (сценарий: стоит, пошёл, поворот 90, бег, стоп, разворот на месте)
const { boot, shot } = require('./run.cjs'), fs = require('fs');
(async () => {
  const PIC = process.env.PIC !== '0', q = await boot(process.argv[2], { ls: { gq: 2, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1, ctl: { st: 2, gas: 1, gasc: 1 } }, w: +(process.env.PW || 260), h: +(process.env.PHH || 340) }), g = q.g;
  const R = g.R.render.bind(g.R); g.R.render = () => {}; q.W('#big48').click(); await q.wait(700); __roam.begin({ t: -1, x: 2090, z: -4602, a: -1.57, v: {}, k: 0 }); g.race.t = 20;
  for (let i = 0; i < 40; i++) g.step(1 / 60); await q.wait(1200); for (let i = 0; i < 60; i++) g.step(1 / 60);
  const F = __foot, me = g.me, M = F.man, ix = __man.R.ix, key = (c, d) => dispatchEvent(Object.assign(new Event(d ? 'keydown' : 'keyup'), { code: c, key: c }));
  F.act(); while (F.S.st === 'out') g.step(1 / 60);
  // на открытое место: вдоль улицы
  M.x += 2.2; F.S.cy = M.yaw = me.yaw; if (F.S.vy !== undefined) F.S.vy = M.yaw; for (let i = 0; i < 90; i++) g.step(1 / 60);
  const Y = me.yaw; F.S.cy = M.yaw = Y + Math.PI / 2; if (F.S.vy !== undefined) F.S.fresh = 1; for (let i = 0; i < 60; i++) g.step(1 / 60);
  const { createCanvas } = {}; let cam = Y + Math.PI / 2 + 0.6, n = 0, cx = M.x, cz = M.z; const out = fs.openSync(process.argv[3], 'w'), W = 400, HH = 520;
  const pic = (want) => { cam += (want - cam) * 0.06; cx += (M.x - cx) * 0.25; cz += (M.z - cz) * 0.25; g.R.render = (S, c) => { if (S.children.length > 8) { const r = 3.3; c.fov = 42; c.near = .05; c.updateProjectionMatrix(); c.position.set(cx + Math.sin(cam) * r, M.y + 1.15, cz + Math.cos(cam) * r); c.up.set(0, 1, 0); c.lookAt(cx, M.y + 0.9, cz); c.updateMatrixWorld(); } R(S, c); }; g.step(1 / 60); g.R.render = () => {}; fs.writeSync(out, shot().toBuffer('image/jpeg', 92)); n++; };
  const P = (frames, a, pre) => { pre && pre(); for (let i = 0; i < frames; i += 2) { g.step(1 / 60); pic(a); } };
  const H = Math.PI / 2; F.S.idle = -99;
  P(130, Y + H + 0.6); P(110, Y + H + 1.1, () => key('KeyW', 1)); P(70, Y + 1.1, () => { key('KeyW', 0); key('KeyD', 1); F.S.idle = -99; }); P(100, Y + H, () => key('ShiftLeft', 1)); P(100, Y + H, () => { key('ShiftLeft', 0); key('KeyD', 0); F.S.idle = -99; }); P(90, Y + H + 0.5, () => key('KeyA', 1)); P(90, Y + H + 0.7, () => key('KeyA', 0));
  console.log('кадров', n, __errs.slice(0, 3)); process.exit(0);
})().catch((e) => { console.log('ОШИБКА', e); process.exit(1); });
