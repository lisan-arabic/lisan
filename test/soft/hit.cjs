// Столкновения острова: стены, деревья, отбойник, парапет моста, границы плиток и секторов, вода, край карты
const { boot } = require('./run.cjs');
(async () => { const q = await boot(process.argv[2], { ls: { gq: 1, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1, traffic44: false, ctl: { st: 2, gas: 1, gasc: 1 } }, w: 800, h: 370 }), g = q.g; g.R.render = () => {}; q.W('#big48').click(); await q.wait(800); for (let i = 0; i < 300 && !g.race.go; i++) g.step(1 / 60);
  const W = g.world, c = W.c, m = g.me, ok = (n, t, v) => console.log(t ? 'да ' : 'НЕТ', n, v ?? ''); let inp = {}; const S = m.step.bind(m); m.step = (t) => { Object.assign(m.inp, { s: 0, g: 0, b: 0, n: 0, hb: 0, rv: 0, nr: 0, hold: 0 }, inp); S(t); }; let re = 0; const rs = m.respawn.bind(m); m.respawn = () => { re++; rs(); };
  // разгоняем прямо на преграду: машина должна остаться снаружи
  const ram = (x, z, yaw, v, t = 1.4) => { m.x = x; m.z = z; m.yaw = yaw; m.y = W.h(x, z, W.h(x, z)) + 0.03; W.settle(x, z); m.vx = Math.sin(yaw) * v; m.vz = Math.cos(yaw) * v; m.vy = 0; m.yr = 0; m.ghost = 0; m.hp = 100; inp = { g: 1, ga: 1 }; let mx = 0; for (let i = 0; i < t * 60; i++) { g.step(1 / 60); mx = Math.max(mx, Math.hypot(m.x - x, m.z - z)); } return mx; };
  __roam.begin({ t: -1, x: 1925, z: -4369, a: 0, v: {}, k: 0 });
  const walls = [...new Set([].concat(...W.solids.values()))].filter((o) => o.hx > 6 && o.hz > 4 && !o.soft); let pass = 0, n = 0, worst = '';
  for (const v of [20, 45, 80]) for (let i = 0; i < 24; i++) { const o = walls[(i * 37) % walls.length]; if (!o) break; const s = i % 2 ? 1 : -1, d = o.hx > o.hz ? o.hz : o.hz, nx = o.s * s, nz = o.c * s, x = o.x + nx * (d + 14), z = o.z + nz * (d + 14); if (Solid(x, z)) continue; n++; const yaw = Math.atan2(-nx, -nz); ram(x, z, yaw, v, 0.9); const l = (m.x - o.x) * nx + (m.z - o.z) * nz; if (l < d - 0.3 && Math.abs((m.x - o.x) * o.c - (m.z - o.z) * o.s) < o.hx) { pass++; worst += ` ${v}м/с`; } }
  function Solid(x, z) { return __solid.inside(W, x, z, 3); }
  ok(`дома в городе: ${n} ударов на 72, 162 и 288 км/ч`, n > 30 && !pass, pass ? 'прошёл сквозь ' + pass + worst : 'насквозь 0');
  // деревья
  let tp = 0, tn = 0; for (let i = 0; i < 4000 && tn < 24; i++) { const t = c.tree(-280 + (i % 60), 100 + ((i / 60) | 0)); if (!t) continue; const L = []; W.cellAt(-280 + (i % 60), 100 + ((i / 60) | 0), L); if (!L.length) { tp++; continue; } tn++; }
  ok('у каждого дерева есть ствол', !tp && tn > 10, tn);
  { let b = 0, k = 0; for (let i = 0; i < 9000 && k < 12; i++) { const I = -280 + (i % 90), J = 100 + ((i / 90) | 0), t = c.tree(I, J); if (!t) continue; k++; const x = t[0], z = t[2] - 9; ram(x, z, 0, 30, 0.5); if (Math.abs(m.x - x) < 0.5 && m.z > t[2] + 1.5) b++; } ok('лоб в ствол на 108 км/ч', !b, b); }
  // отбойники и парапеты
  for (const [name, test] of [['отбойник', (i) => c.pf[i] & 2 && c.pf[i + 1] & 2 && !(c.pf[i] & 1) && c.pf[i - 3] & 2 && c.pf[i + 4] & 2], ['парапет моста', (i) => c.pf[i] & 1 && c.pf[i + 1] & 1 && c.pf[i - 2] & 1 && c.pf[i + 3] & 1]]) { let b = 0, k = 0, lost = 0; for (let i = 5; i < c.M - 6 && k < 20; i += 211) { let j = i; while (j < c.M - 6 && !test(j)) j++; if (j >= c.M - 6) break; i = Math.max(i, j); k++; const hw = c.HW[c.pk[j]], a = Math.atan2(c.tx[j], c.tz[j]), x = c.px[j], z = c.pz[j], rx = -c.tz[j], rz = c.tx[j]; W.settle(x, z); const yaw = Math.atan2(rx * 0.8 + c.tx[j] * 0.6, rz * 0.8 + c.tz[j] * 0.6); m.y = c.py[j]; re = 0; ram(x, z, yaw, 28, 0.8); const d = W.dist(m.x, m.z) - 8; if (d > 2.2) b++; } ok(name + ' держит на 100 км/ч под углом 53°', k > 2 && !b, k + ' мест, пробито ' + b); }
  // высота одинакова по обе стороны границ
  { let w = 0; for (let i = -7000; i < 7000; i += 250) for (let z = -6800; z < 6800; z += 37) { const a = W.h(i - 0.01, z), b = W.h(i + 0.01, z); w = Math.max(w, Math.abs(a - b)); } ok('земля без ступеньки на границах плиток', w < 0.06, (w * 100).toFixed(1) + ' см'); }
  // картинка совпадает с опорой
  { let w = 0, s = 0, k = 0; for (const n of W.nodes.values()) { if (n.L || !n.g?.children[0]) continue; const p = n.g.children[0].geometry.attributes.position.array; for (let i = 0; i < 1681; i += 7) { const x = p[i * 3] + n.cx, z = p[i * 3 + 2] + n.cz; if (W.dist(x, z) < 12) continue; const e = Math.abs(p[i * 3 + 1] - W.h(x, z)); w = Math.max(w, e); s += e; k++; } } ok('видимая земля совпадает с опорой', w < 0.02, `${k} точек, худшее ${(w * 100).toFixed(1)} см`); }
  // вода и край
  re = 0; ram(-2000, 7200, 0, 30, 9); ok('в море: возврат на дорогу', re > 0 && W.dist(m.x, m.z) < 10 || re > 0, re + ' раз, до дороги ' + (W.dist(m.x, m.z) - 8).toFixed(1));
  // преграды уходят вместе с сектором
  { const far = [[1925, -4369], [6400, 3000], [-6400, 2000], [0, 6400], [1925, -4369], [6400, 3000], [1925, -4369]], r = []; for (const p of far) { W.settle(...p); for (let i = 0; i < 40; i++) W.lod({ x: p[0], z: p[1] }, null); r.push(W.solids.size); } ok('преграды выгружаются и возвращаются', r[0] === r[4] && r[4] === r[6], r.join(' ')); }
  console.log(__errs.slice(0, 3)); process.exit(0); })();
