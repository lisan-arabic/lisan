// Тело на пружинах: ускорения машины -> наклон корпуса и головы, сжатие позвоночника, дыхание, остаточное движение.
function BodyDynamics() {
  const sp = (k, z) => { let x = 0, v = 0; return { step(t, dt) { const n = Math.ceil(dt / 0.006) || 1, h = dt / n; for (let i = 0; i < n; i++) ((v += (k * (t - x) - 2 * z * Math.sqrt(k) * v) * h), (x += v * h)); return x; }, kick(a) { v += a; }, get x() { return x; }, zero() { x = v = 0; } }; },
    lim = (x, a, b) => Math.max(a, Math.min(b, x)),
    pitch = sp(70, 0.62), roll = sp(62, 0.6), heave = sp(190, 0.5), headP = sp(95, 0.55), headR = sp(85, 0.55), look = sp(40, 0.9), tense = sp(20, 1);
  let t = 0;
  return {
    // long: + разгон, lat: + вправо по ходу, vert: вертикальное ускорение сверх g (м/с2), steer -1..1
    step(dt, { long = 0, lat = 0, vert = 0, steer = 0, speed = 0, back = 0, alive = 1 }) {
      t += dt;
      const g = 1 / 9.81, L = lim(long * g, -1.6, 1.3), S = lim(lat * g, -1.8, 1.8), V = lim(vert * g, -2.5, 4);
      return {
        // вперёд ремень держит сильнее, чем назад сиденье
        pitch: pitch.step(L < 0 ? -L * 0.105 : -L * 0.035, dt), roll: roll.step(S * 0.075, dt), heave: heave.step(lim(-V * 0.011, -0.035, 0.022), dt),
        headPitch: headP.step(lim(-L * 0.11 + V * 0.05, -0.28, 0.24), dt), headRoll: headR.step(-S * 0.11, dt), look: look.step(back ? -0.95 : -steer * 0.42 * (speed > 1 ? 1 : 0.5), dt),
        tense: tense.step(speed < 0.5 ? 0 : lim(0.35 + Math.abs(S) * 0.5 + Math.abs(L) * 0.3, 0, 1), dt), breath: alive * Math.sin(t * 1.55) * (1 + 0.25 * Math.sin(t * 0.37)), sway: alive * (Math.sin(t * 0.61) + 0.6 * Math.sin(t * 0.97 + 1)), t,
      };
    },
    hit(fwd, side, up) { (pitch.kick(lim(fwd * 0.16, -1.6, 1.6)), headP.kick(lim(fwd * 0.3, -3, 3)), roll.kick(lim(side * 0.15, -1.5, 1.5)), headR.kick(lim(-side * 0.28, -2.6, 2.6)), heave.kick(lim(up * 0.02, -0.5, 0.5))); },
    zero() { for (const s of [pitch, roll, heave, headP, headR, look, tense]) s.zero(); },
  };
}
