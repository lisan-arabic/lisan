// Жители: тротуары, зебры, дела, деньги. node folk.cjs файл папка_кадров
const { boot, shot } = require('./run.cjs'), fs = require('fs');
(async () => {
  const [, , f, out] = process.argv, q = await boot(f, { ls: { gq: 1, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1, pts: 1000, fuel43: true, traffic44: true, ctl: { st: 2, gas: 1, gasc: 1 } }, w: 900, h: 420 }), g = q.g, R = g.R.render.bind(g.R);
  g.R.render = () => {}; g.S.wx = 0; q.W('#big48').click(); await q.wait(700); for (let i = 0; i < 300 && !g.race.go; i++) g.step(1 / 60);
  const W = g.world, c = W.c, m = g.me, { City53: C } = __npc, ok = (n, t, v) => console.log(t ? 'да ' : 'НЕТ', n, v ?? '');
  m.step = (t) => { Object.assign(m.inp, { s: 0, g: 0, b: 1, n: 0, hb: 1 }); };
  const put = (x, z, a) => { __roam.begin({ t: -1, x, z, a, v: {}, k: 0 }); W.settle(x, z); Object.assign(m, { x, z, yaw: a, y: W.h(x, z) + 0.03, vx: 0, vz: 0, vy: 0, yr: 0, vf: 0 }); for (let i = 0; i < 10; i++) g.step(1 / 60); };
  const last = new Map(), real = Date.now; let fake = real(); Date.now = () => fake;
  const pic = (n, cam) => { g.R.render = (s, k) => { if (s.children.length > 8 && cam) { k.position.set(...cam[0]); k.up.set(0, 1, 0); k.lookAt(...cam[1]); k.updateMatrixWorld(); } R(s, k); }; g.step(1 / 60); g.R.render = () => {}; fs.writeFileSync(out + n + '.jpg', shot().toBuffer('image/jpeg', 90)); last.clear(); };
  put(2240, -4602, -1.57); for (let i = 0; i < 60; i++) g.step(1 / 60); await q.wait(300);
  const F = W.folk, t0 = C.total(), born = new Map(); let bad = 0, samples = 0, cross = 0, red = 0, door = 0, chats = 0, jump = 0, maxOn = 0, nan = 0, seen = new Set(), stuck = new Map(), worst = '';
  console.log('двери', F.doors.length, [...new Set(F.doors.map((d) => C.SHOP[d.id][0]))].join(' ')); let crossing = new Set();
  const N = +(process.env.N || 14000); let shots = 0;
  for (let i = 0; i < N; i++) {
    fake += 1000 / 30; F.step(1 / 30, m); // только жители: быстро
    if (i % 2 === 0) W.flow(1 / 15, m);
    let on = 0;
    for (const a of F.list) {
      if (!a.on) { last.delete(a); crossing.delete(a); continue; } on++; seen.add(a.res.id); nan += !Number.isFinite(a.x + a.z + a.y + a.yaw);
      { const z = [a.k0, a.sd, a.land, a.path?.length || 0, a.plan?.[0], a.plan?.length, a.goal?.k, a.hold > 0 ? 1 : 0, a.chat ? 1 : 0, a.enter ? 1 : 0].join(); if (z !== a._z) { a._z = z; (a._h = (a._h || []).slice(-14)).push([i, z, a.s.toFixed(1), a.x.toFixed(1), a.z.toFixed(1)].join(' ')); } }
      const l = last.get(a); if (l && l[2] === a.birth53 && Math.hypot(a.x - l[0], a.z - l[1]) > 0.25) { (jump<4&&console.log('СКАЧОК',i,a.res.name,JSON.stringify({from:l.slice(0,2),to:[a.x,a.z],d0:c.road(l[0],l[1]).d,d1:c.road(a.x,a.z).d,sp:a.sp,hold:a.hold,goal:!!a.goal,plan:a.plan?.length,path:a.path?.slice(0,2),push:a.push,chat:!!a.chat,cross:a.cross,enter:a.enter,sc:a.sc,h:a._h}))), jump++; worst = [a.sp, a.path?.length, Math.hypot(a.x - l[0], a.z - l[1])].join(' '); } last.set(a, [a.x, a.z, a.birth53]);
      if (a.cross && !crossing.has(a)) { crossing.add(a); cross++; } else if (!a.cross) crossing.delete(a);
      if (i % 15 === 0 && !a.cross) { samples++; const d = c.road(a.x, a.z).d; if (d < 0.2) { bad++; } }
      if (a.enter && !a._e) { a._e = 1; door++; } else if (!a.enter) a._e = 0;
    }
    if (i % 900 === 0) for (const a of F.list) if (a.on) { const k = a.res.id, p = stuck.get(k); if (p && p[2] === a.birth53 && Math.hypot(a.x - p[0], a.z - p[1]) < 0.5) console.log('стоит 30 с', a.res.name, JSON.stringify({ hold: a.hold, goal: !!a.goal, plan: a.plan?.length, chat: !!a.chat, ai: a.ai53 })); stuck.set(k, [a.x, a.z, a.birth53]); }
    maxOn = Math.max(maxOn, on); chats += F.pairs.some((p) => !p._c && (p._c = 1));
    const P = F.pairs[0]; if (P && P.talk && shots < 2 && out && (!P._s)) { P._s = 1; shots++; const a = P.a, b = P.b, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, tx = -c.tz[c.road(x, z).i] * (a.sd ? 1 : -1), tz = c.tx[c.road(x, z).i] * (a.sd ? 1 : -1), mx = m.x, mz = m.z; m.x = x - tx * 9; m.z = z - tz * 9; for (let k = 0; k < 2; k++) F.step(1 / 30, m); pic('chat' + shots, [[x - tx * 6 + tz * 2, a.y + 2, z - tz * 6 - tx * 2], [x, a.y + 1.3, z]]); m.x = mx; m.z = mz; }
    if (F.crossers.length > 0 && !F._z && out) { const a = F.list.find((v) => v.cross && v.on && Math.hypot(v.x - m.x, v.z - m.z) < 120 && v.path && Math.hypot(v.path[0][0] - v.x, v.path[0][1] - v.z) < 9); if (a) { F._z = 1; pic('zebra', [[a.x + 9, a.y + 4, a.z + 7], [a.x, a.y + 0.9, a.z]]); } }
  }
  ok('нет сбоев координат', !nan); ok('без рывков', !jump, jump + ' ' + worst); ok('ходят по тротуарам', bad / samples < 0.005, `${bad} из ${samples}`); ok('переходят по зебрам', cross > 5, cross); ok('заходят в лавки', door > 3, door); ok('беседуют', chats >= N / 3000, chats); ok('разные люди на улице', seen.size > 12, seen.size + ', одновременно до ' + maxOn);
  ok('деньги сохраняются', C.total() === t0, `${t0} → ${C.total()}`); console.log('лавки', C.SHOP.map((s, i) => s[0] + ' ' + C.biz(i).join('/')).join(', ')); console.log('новости', C.news.map((n) => n.text).join('; ')); const cash = C.res.map((r) => r.cash); console.log('деньги жителей', Math.min(...cash), Math.max(...cash), 'склад', C.eco.d, 'город', C.eco.c, 'долги', C.res.filter((r) => r.debt).length);
  ok('сотрудники у остановок', F.staff.length > 0, F.staff.map((s) => s.stop.n + ': ' + s.res.name + ' ' + Math.hypot(s.x - s.stop.x, s.z - s.stop.z).toFixed(1) + ' м').join(', '));
  if (out) for (const s of F.staff.slice(0, 4)) { const d = 7; pic('staff-' + s.stop.kind, [[s.x + Math.sin(s.yaw) * d + 1.5, s.y + 2.2, s.z + Math.cos(s.yaw) * d], [s.x, s.y + 1, s.z]]); }
  console.log(__errs.slice(0, 4)); process.exit(0);
})();
