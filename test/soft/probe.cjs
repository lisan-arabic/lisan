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
  let n = 0, cam = null; const log = []; const vy = () => F.S.vy ?? M.yaw;
  const snap = (tag) => { if (!PIC) return; g.R.render = (S, c) => { if (S.children.length > 8) { const a = cam, r = +(process.env.R || 3.5); c.fov = 40; c.near = .05; c.updateProjectionMatrix(); c.position.set(M.x + Math.sin(a) * r, M.y + 1.05, M.z + Math.cos(a) * r); c.up.set(0, 1, 0); c.lookAt(M.x, M.y + 0.92, M.z); c.updateMatrixWorld(); } R(S, c); }; for (let i = 0; i < 2; i++) g.step(1e-5); g.R.render = () => {}; fs.writeFileSync(process.argv[3] + tag + String(n++).padStart(2, '0') + '.jpg', shot().toBuffer('image/jpeg', 90)); };
  const wp = (b) => { const e = b * 3, p = F.pose.p, s = Math.sin(vy()), c = Math.cos(vy()); return [M.x + p[e] * c + p[e + 2] * s, M.y + p[e + 1], M.z - p[e] * s + p[e + 2] * c]; };
  const hy = (b) => { const o = b * 4, k = F.pose.q; return vy() + Math.atan2(2 * (k[o] * k[o + 2] + k[o + 3] * k[o + 1]), 1 - 2 * (k[o] * k[o] + k[o + 1] * k[o + 1])); };
  let pq = null, pv = null, pt = null, T = 0; const act = ['root', 'spine01', 'head', 'upperarm01.L', 'upperarm01.R', 'lowerarm01.L', 'upperleg01.L', 'upperleg01.R', 'lowerleg01.L', 'lowerleg01.R'].map((b) => ix[b]);
  const meas = (ph) => { const t = {}; for (const k of ['L', 'R']) t[k] = [wp(ix['toe.' + k]), wp(ix['foot.' + k])]; const Q = act.map((b) => Array.from(F.pose.q.slice(b * 4, b * 4 + 4))), e = { ph, T, v: M.vf, yaw: vy(), cap: M.yaw, head: hy(ix.head), chest: hy(ix.spine01), y: wp(ix.root)[1] - M.y };
    if (pq) { const V = Q.map((a, i) => { const b = pq[i]; return 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 60; }); e.acc = pv ? Math.max(...V.map((v, i) => Math.abs(v - pv[i]))) : 0; pv = V; e.sl = ['L', 'R'].map((k) => { const a = t[k][0], b = pt[k][0]; const c = t[k][1], d = pt[k][1]; return [a[1] - M.y, Math.hypot(a[0] - b[0], a[2] - b[2]) * 1000, Math.hypot(c[0] - d[0], c[2] - d[2]) * 1000]; }); }
    pq = Q; pt = t; log.push(e); T += 1 / 60; };
  const phase = (ph, frames, every, a, pre) => { pre && pre(); for (let i = 0; i < frames; i++) { g.step(1 / 60); meas(ph); if (every && i % every === 0) { cam = a; snap(ph); } } };
  const Y = me.yaw; F.S.cy = Y;
  const want = process.env.PH ? process.env.PH.split(',') : null, P = (ph, f, e, a, pre) => phase(ph, f, !want || want.includes(ph) ? e : 0, a, pre);
  F.S.cy = M.yaw = Y + Math.PI / 2; if (F.S.vy !== undefined) F.S.fresh = 1; for (let i = 0; i < 60; i++) g.step(1 / 60);
  P('a_stoit', 240, 48, Y + Math.PI / 2 + 0.6);
  P('b_start', 48, 6, Y + Math.PI, () => { F.S.idle = -99; key('KeyW', 1); });
  P('c_shag', 64, 8, Y + Math.PI);
  P('d_povorot', 48, 6, Y + 0.9, () => { key('KeyW', 0); key('KeyD', 1); F.S.idle = -99; });
  P('e_beg', 90, 0, Y, () => key('ShiftLeft', 1));
  P('f_beg2', 48, 6, Y + Math.PI / 2);
  P('g_stop', 60, 7, Y + Math.PI / 2, () => { key('ShiftLeft', 0); key('KeyD', 0); });
  P('h_stoit', 90, 0, Y);
  P('i_razvorot', 60, 7, Y + Math.PI / 2, () => { key('KeyA', 1); });
  P('j_stop2', 60, 0, Y, () => key('KeyA', 0));
  const st = {}; for (const e of log) { const s = (st[e.ph] ||= { slide: [], acc: [], lead: [] }); if (e.sl) { if (Math.min(e.sl[0][0], e.sl[1][0]) < 0.05) s.slide.push(Math.min(e.sl[0][1], e.sl[1][1], e.sl[0][2], e.sl[1][2])); s.acc.push(e.acc); } }
  for (const k in st) { const s = st[k], o = s.slide.sort((a, b) => a - b), a = s.acc.sort((x, y) => x - y); console.log(k.padEnd(11), 'сдвиг стоящей стопы мм/кадр: среднее', (o.reduce((x, y) => x + y, 0) / (o.length || 1)).toFixed(2), '95%', (o[Math.floor(o.length * 0.95)] || 0).toFixed(1), '| рывок рад/с за кадр: 95%', (a[Math.floor(a.length * 0.95)] || 0).toFixed(1), 'макс', (a[a.length - 1] || 0).toFixed(1)); }
  const d = log.filter((e) => e.ph === 'd_povorot'), t0 = d[0].T, half = (f) => { const y0 = d[0][f], y1 = d[d.length - 1].yaw, w = (x) => Math.atan2(Math.sin(x), Math.cos(x)), A = w(y1 - d[0].yaw); return d.find((e) => Math.abs(w(e[f] - d[0].yaw)) > Math.abs(A) / 2)?.T - t0; }; console.log('поворот 90: половина пути голова', half('head')?.toFixed(3), 'грудь', half('chest')?.toFixed(3), 'таз', half('yaw')?.toFixed(3), __errs.slice(0, 4)); fs.writeFileSync(process.argv[3] + 'log.json', JSON.stringify(log)); process.exit(0);
})().catch((e) => { console.log('ОШИБКА', e); process.exit(1); });
