const { boot, shot } = require('./run.cjs');
(async () => {
  const q = await boot(process.argv[2], { ls: { gq: 1, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, ctl: { st: 2, gas: 0 } }, w: 844, h: 390 }), g = q.g, P = __pilot, { Ev, W } = q;
  const render = g.R.render.bind(g.R); g.R.render = () => {};
  const ok = (n, v, t) => console.log(t ? 'да ' : 'НЕТ', n, v), f1 = (x) => +x.toFixed(1);
  const run = (s, keys = '', fps = 60) => { for (const c of 'lrgbnkw') g.keys.delete(c); for (const c of keys) g.keys.add(c); for (let i = 0; i < s * fps; i++) g.step(1 / fps); for (const c of 'lrgbnkw') g.keys.delete(c); return f1(g.me.vf * 3.6); };
  const spot = (up) => { const m = g.me, w = m.world; let b = 0, bs = 1e9; for (let i = 0; i < w.M; i++) { let c = 0; for (let k = 0; k < 40; k++) { const j = (i + k) % w.M; c += Math.abs(w.curv[j]) * 60 + Math.abs(w.ph[(j + 1) % w.M] - w.ph[j]); } if (w.jumps.some((j) => j > i - 3 && j < i + 45)) c += 99; if (up) c = -(w.ph[(i + 3) % w.M] - w.ph[i]); if (c < bs) { bs = c; b = i; } } m.place(b, 0); m.ghost = 0; for (const x of g.bots || []) { x.out = 1; x.x = -400; x.step = () => {}; } P.home(); return f1(-bs * 100 / 12); };
  ok('старое сохранение: газ в гонках стал педалью', g.S.ctl.gas, g.S.ctl.gas === 1);
  for (const mode of (process.argv[3] || 'свободно,гонка').split(',')) {
    if (mode === 'свободно') W('#tour27').click(); else g.offline({ track: 0, gm: 0, laps: 3, wx: 0 }); await q.wait(900); for (let i = 0; i < 500 && !g.race.go; i++) g.step(1 / 60);
    console.log('---', mode, 'рычаг', P.lever());
    spot(); let v = run(2); ok('без педали стоит', v, Math.abs(v) < 1);
    const t = []; for (const c of 'lrgbnk') g.keys.delete(c); g.keys.add('g'); let t100 = 0, gs = new Set(), rp = []; for (let i = 0; i < 60 * 6; i++) { g.step(1 / 60); gs.add(g.me.gear); if (!t100 && g.me.vf * 3.6 >= 100) t100 = i / 60; i % 30 || rp.push(P.label() + ':' + Math.round(g.me.vf * 3.6) + ':' + g.me.rpm.toFixed(2)); } g.keys.delete('g'); ok('разгон до 100 за ' + t100.toFixed(1) + ' с', rp.join(' '), t100 > 1.5 && gs.size > 1);
    spot(); v = run(3, 'g'); let a = run(2); ok('отпустил: накат и торможение мотором', v + ' → ' + a, a < v && a > v * 0.75);
    spot(); run(3.2, 'g'); { const m = g.me; let v0 = m.vf, d = 0, mx = 0, pv = v0, n = 0; g.keys.add('b'); while (m.vf > 0.05 && n++ < 900) { g.step(1 / 60); d += Math.abs(m.vf) / 60; mx = Math.max(mx, (pv - m.vf) * 60); pv = m.vf; } const t = n / 60; const last = m.vf; for (let i = 0; i < 180; i++) g.step(1 / 60); g.keys.delete('b'); ok('тормоз с ' + f1(v0 * 3.6) + ' до нуля: ' + f1(d) + ' м, ' + f1(t) + ' с, пик ' + f1(mx / 9.81) + ' g', f1(m.vf), Math.abs(m.vf) < 0.1 && mx < 19); }
    v = run(3); ok('назад сам не едет', v, Math.abs(v) < 0.3);
    const sl = spot(1); run(0.6, 'b'); v = run(3); ok('стоит на подъёме ' + sl + '%', v, Math.abs(v) < 0.3);
    spot(); run(0.5, 'b'); const sh = (k) => { P.shift(k); return P.state.sel; };
    ok('R', sh('R'), P.state.sel === 'R'); v = run(1.5, 'g'); ok('задний ход от газа', v + ' ' + P.label(), v < -8); ok('D на ходу назад не включается', sh('D'), P.state.sel === 'R'); spot(); run(1, 'b'); sh('N'); v = run(1, 'g'); ok('N: газ крутит мотор, машина стоит', v + ' rpm ' + g.me.rpm.toFixed(2), Math.abs(v) < 2 && g.me.rpm > 0.5); run(1, 'b'); sh('P'); v = run(1, 'g'); ok('P держит', v, Math.abs(v) < 0.3); sh('D'); run(2.5, 'g'); ok('P и R на ходу', sh('P') + sh('R'), P.state.sel === 'D');
    spot(); run(2.6, 'g'); { const m = g.me; const y0 = m.yaw; let sl = 0; for (const c of 'lk') g.keys.add(c); for (let i = 0; i < 70; i++) { g.step(1 / 60); sl = Math.max(sl, Math.abs(Math.atan2(m.vx * Math.cos(m.yaw) - m.vz * Math.sin(m.yaw), Math.abs(m.vf)))); } for (const c of 'lk') g.keys.delete(c); ok('дрифт ручником: угол ' + Math.round(sl * 57.3) + '°', f1(m.vf * 3.6), sl > 0.2); }
    spot(); run(1.2, 'g'); v = run(2.2, 'k'); ok('ручник останавливает', v, v < 12);
    for (const [s, n] of [[1, 'малая'], [4, 'большая']]) { spot(); run(s, 'g'); const y = g.me.yaw, w0 = g.me.vf; let gl = 0; g.keys.add('l'); g.keys.add('g'); for (let i = 0; i < 40; i++) { g.step(1 / 60); gl = Math.max(gl, Math.abs(g.me.yr * g.me.vf) / 9.81); } g.keys.delete('l'); g.keys.delete('g'); ok('поворот, ' + n + ' скорость ' + Math.round(w0 * 3.6), 'доворот ' + Math.round((g.me.yaw - y) * 57.3) + '°, бок ' + f1(gl) + ' g', g.me.yaw - y > 0.1); }
    // ручная коробка
    g.S.ctl.gb = 1; spot(); run(0.5, 'b'); g.keys.add('g'); const seq = []; for (let i = 0; i < 300; i++) { g.step(1 / 60); if (g.me.rpm > 0.95 && g.me.gear < 5) P.gear(1); if (i % 40 === 0) seq.push(P.label() + ':' + Math.round(g.me.vf * 3.6) + ':' + g.me.rpm.toFixed(2)); } g.keys.delete('g'); ok('ручная коробка', seq.join(' '), g.me.gear >= 3);
    const ge = g.me.gear, r0 = g.me.rpm; P.gear(-1); g.step(1 / 60); for (let i = 0; i < 12; i++) g.step(1 / 60); ok('вниз с оборотами: ' + ge + '→' + g.me.gear, r0.toFixed(2) + ' → ' + g.me.rpm.toFixed(2), true); run(6, 'b'); for (let i = 0; i < 6; i++) { P.gear(-1); g.step(1 / 60); } ok('ниже первой: R', P.label(), P.label() === 'R'); P.gear(1); P.gear(1); ok('обратно в 1', P.label(), P.label() === '1');
    spot(); { const m = g.me; for (let i = 0; i < 3; i++) { m.wantG = 1; g.step(1 / 60); } g.keys.add('g'); for (let i = 0; i < 120; i++) g.step(1 / 60); g.keys.delete('g'); ok('трогание на ' + m.gear + '-й медленнее', f1(m.vf * 3.6), m.vf * 3.6 < 45); } g.S.ctl.gb = 0;
    spot(); run(2, 'g'); const n0 = g.me.nitro, v1 = g.me.vf; run(1, 'gn'); ok('нитро: запас ' + n0.toFixed(2) + '→' + g.me.nitro.toFixed(2), f1((g.me.vf - v1) * 3.6), g.me.nitro < n0);
    const w = g.me.mesh.userData.wheels?.[0]; spot(); run(2, 'g'); { const m = g.me, s0 = m.spin; let d = 0; for (let i = 0; i < 30; i++) { g.step(1 / 60); d += m.vf / 60; } ok('колёса крутятся по пути', ((m.spin - s0) * m.C.wr / d).toFixed(3), Math.abs((m.spin - s0) * m.C.wr / d - 1) < 0.02); }
  }
  // касания
  const rect = (s, x, y, w, h) => (W(s)._rect = { left: x, top: y, width: w, height: h }); rect('#gs', 762, 268, 66, 108); rect('#bk', 670, 306, 80, 70); rect('#hbk', 686, 246, 48, 48); rect('#nit', 771, 208, 48, 48); rect('#rvw', 734, 14, 44, 44); rect('#jst', 26, 280, 190, 84); for (const s of ['#gup', '#gdn']) rect(s, 600, 300, 48, 48);
  const pad = W('#pad'), fire = (t, id, x, y, tg = pad) => tg.dispatchEvent(new Ev(t, { pointerId: id, clientX: x, clientY: y, target: tg }));
  g.S.ctl.as = 0; spot(); fire('pointerdown', 1, 795, 320); fire('pointerdown', 2, 130, 300); fire('pointermove', 2, 80, 300); fire('pointerdown', 3, 520, 130); fire('pointermove', 3, 600, 130); for (let i = 0; i < 40; i++) g.step(1 / 60);
  ok('газ+руль+камера', JSON.stringify({ v: f1(g.me.vf * 3.6), s: g.me.inp.s.toFixed(2), look: P.state.look.toFixed(2) }), g.me.vf > 3 && Math.abs(g.me.inp.s) > 0.3 && Math.abs(P.state.look) > 0.2);
  fire('pointerup', 2, 80, 300); for (let i = 0; i < 5; i++) g.step(1 / 60); ok('отпустил руль, газ остался', g.me.inp.g + ' ' + g.me.inp.s, g.me.inp.g === 1 && g.me.inp.s === 0);
  g.S.ctl.gb = 1; fire('pointerdown', 4, 624, 324); g.step(1 / 60); ok('передача вторым пальцем при газе', g.me.inp.g + ' ' + g.me.gear, g.me.inp.g === 1); fire('pointerup', 4, 624, 324); g.S.ctl.gb = 0;
  document.hidden = true; document.dispatchEvent(new Ev('visibilitychange')); document.hidden = false; W('#pause').hidden || W('#pc').click(); g.step(1 / 60); ok('свернул игру: всё отпущено', g.me.inp.g + '' + g.me.inp.b, !g.me.inp.g);
  fire('pointerdown', 5, 710, 340); g.step(1 / 60); document.dispatchEvent(new Ev('touchend', { touches: [] })); g.step(1 / 60); ok('потерянное отпускание не залипает', g.me.inp.b, !g.me.inp.b);
  const pr = W('#prnd').children; for (let i = 0; i < 200; i++) g.step(1 / 60); run(3, 'b'); pad.dispatchEvent; pr[1].dispatchEvent(new Ev('pointerdown', { pointerId: 9, clientX: 1, clientY: 1, target: pr[1] })); ok('касание R', P.state.sel, P.state.sel === 'R'); pr[3].dispatchEvent(new Ev('pointerdown', { pointerId: 9, clientX: 1, clientY: 1, target: pr[3] }));
  g.R.render = render; run(2, 'g'); g.step(1 / 60); shot('/tmp/c1.jpg'); g.keys.add('w'); for (let i = 0; i < 8; i++) g.step(1 / 60); shot('/tmp/c2.jpg'); g.keys.delete('w');
  console.log('ошибки', __errs.slice(0, 6)); process.exit(0);
})();
