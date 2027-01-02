// node locomotion.mjs : проверка Locomotion.js без игры и без three
import fs from 'fs';
const K = new Function(fs.readFileSync(new URL('../../runtime/Locomotion.js', import.meta.url), 'utf8') + ';return MotionKit')();
let bad = 0; const ok = (n, c, x = '') => { c || bad++; console.log(c ? 'да ' : 'НЕТ', n, x); }, H = Math.PI / 2;
// 1. одинаково при 30 и 60 кадрах
const run = (fps) => { const s = new K.Spring(0); for (let i = 0; i < fps / 2; i++) s.to(1, 0.1, 1 / fps); return s.x; }; ok('пружина не зависит от кадров', Math.abs(run(30) - run(60)) < 1e-9);
// 2. переход без скачка
const P = (a) => ({ l: new Float32Array([Math.sin(a / 2), 0, 0, Math.cos(a / 2)]), r: [0, 0, 0] }), I = new K.Inertia([0], 1), ang = (p) => 2 * Math.atan2(p.l[0], p.l[3]), dt = 1 / 60; let p = P(0.8), last, jump = 0;
for (let i = 0; i < 5; i++) { p = P(0.8); I.apply(p, 0.1, dt); last = ang(p); } for (let i = 0; i < 60; i++) { p = P(-0.2); if (!i) I.start(p, dt); I.apply(p, 0.1, dt); jump = Math.max(jump, Math.abs(ang(p) - last)); last = ang(p); } ok('переход на 57° без скачка', jump < 0.1, (jump * 57.3).toFixed(1) + '° за кадр'); ok('переход дошёл', Math.abs(last + 0.2) < 0.01);
// 3. поворот на месте: стоящая стопа не едет, шагает по одной
const F = new K.Feet(), M = { x: 0, z: 0 }, toe = { L: [0.1, 0.03, 0.15], R: [-0.1, 0.03, 0.15] }, an = { L: [0.1, 0.07, 0.02], R: [-0.1, 0.07, 0.02] }; let slip = 0, both = 0, old = {}, steps = 0;
for (let i = 0; i < 120; i++) { const y = Math.min(1, i / 30) * H, o = F.solve(M, y, toe, an, { L: 1, R: 1 }, true, () => 0, dt), up = ['L', 'R'].filter((k) => F.f[k].u < 1); if (up.length > 1) both++; if (F.step && F.step !== old.step) steps++; for (const k of ['L', 'R']) { const a = o[k], ty = y + a.turn, lx = a.x + Math.sin(a.turn) * 0.13, lz = a.z + Math.cos(a.turn) * 0.13, X = lx * Math.cos(y) + lz * Math.sin(y), Z = -lx * Math.sin(y) + lz * Math.cos(y); if (F.f[k].lock && old[k]?.lock) slip = Math.max(slip, Math.hypot(X - old[k].X, Z - old[k].Z)); old[k] = { X, Z, lock: F.f[k].lock }; } old.step = F.step; }
ok('стоящая стопа не едет', slip < 1e-6, (slip * 1000).toFixed(3) + ' мм'); ok('шагает по одной', !both && steps >= 2, steps + ' шага'); ok('стопы пришли под тело', Math.abs(F.f.L.dy) < 0.5 && Math.abs(F.f.R.dy) < 0.5);
// 4. волна поворота
const B = new K.Body(), t = {}; for (let i = 0; i < 30; i++) B.step(dt, { v: 1.5, yaw: 0, want: 0, still: false }); let y = 0; for (let i = 0; i < 60; i++) { y = Math.min(H, y + 9 * dt); const o = B.step(dt, { v: 1.5, yaw: y, want: H, still: false }); for (const [n, a] of [['голова', o.yaw + o.head], ['грудь', o.yaw + o.chest], ['таз', o.yaw]]) if (t[n] === undefined && a > H / 2) t[n] = i; } ok('голова раньше груди, грудь раньше таза', t['голова'] < t['грудь'] && t['грудь'] < t['таз'], JSON.stringify(t));
// 5. опора в записи: стоит 60 %, идёт 40 %
const gait = (u, s) => { u = (u + s) % 1; const v = 1.2; return u < 0.6 ? [0, 0.03, 0.36 - v * u] : [0, 0.03 + 0.1 * Math.sin((Math.PI * (u - 0.6)) / 0.4), -0.36 + (0.72 * (u - 0.6)) / 0.4]; }, C = K.contacts((u) => [gait(u, 0), gait(u, 0), gait(u, 0.5), gait(u, 0.5)], 1.2, 1); const n = C.L.reduce((a, b) => a + b, 0); ok('опора найдена', n >= 17 && n <= 21 && C.off.L !== undefined, n + ' из 32'); ok('характеры разные', K.persona(0.1).arm !== K.persona(0.7).arm);
console.log(bad ? 'плохо ' + bad : 'всё хорошо'); process.exit(bad ? 1 : 0);
