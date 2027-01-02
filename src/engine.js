// Звук моторов. Каждый цилиндр даёт выхлоп в своё время, дальше звук проходит через «трубу».
// Отклики труб взяты из engine-sim (Ange Yaghi, MIT).
function motorLab() {
  const SR = 32000,
    IRN = 4800,
    even = (n) => Array.from({ length: n }, (_, k) => (720 / n) * k),
    // bank: какой трубе принадлежит вспышка; late: длина коллектора, мс (даёт бурчание оппозита)
    CARS = [
      { name: "рядная шестёрка", at: even(6), idle: 760, red: 5400, ir: 0, open: 0.5, noise: 0.5 },
      { name: "большой V8", at: even(8), bank: [0, 1, 0, 1, 1, 0, 1, 0], idle: 640, red: 4900, ir: 3, open: 0.6, noise: 0.6 },
      { name: "мотоциклетная четвёрка", at: even(4), idle: 1250, red: 10500, ir: 1, open: 0.8, noise: 0.45 },
      { name: "турбооппозит", at: even(4), bank: [0, 0, 1, 1], late: [0, 5.2, 0, 5.2], idle: 820, red: 7000, ir: 2, open: 0.75, noise: 0.6, pops: 1 },
      { name: "открытый V8", at: even(8), bank: [0, 1, 0, 1, 1, 0, 1, 0], idle: 850, red: 6600, ir: 3, open: 1, noise: 0.75, pops: 0.8 },
      { name: "дизель", at: even(6), idle: 620, red: 3400, ir: 3, open: 0.6, noise: 1, knock: 1 },
      { name: "высокооборотная четвёрка", at: even(4), idle: 850, red: 8000, ir: 0, open: 0.65, noise: 0.45 },
      { name: "мягкий V6", at: even(6), bank: [0, 1, 0, 1, 0, 1], idle: 700, red: 6500, ir: 2, open: 0.4, noise: 0.35 },
      { name: "американский V8", at: even(8), bank: [0, 1, 0, 1, 1, 0, 1, 0], idle: 740, red: 6800, ir: 3, open: 0.8, noise: 0.55, pops: 0.6 },
      { name: "оппозитная шестёрка", at: even(6), bank: [0, 1, 0, 1, 0, 1], late: [0, 0.6, 1.1, 0, 0.6, 1.1], idle: 900, red: 8600, ir: 1, open: 0.8, noise: 0.5, pops: 0.7 },
      { name: "V10", at: even(10), bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], idle: 950, red: 9200, ir: 0, open: 0.9, noise: 0.35, pops: 0.8 },
      // 11 и дальше: моторы на замену, своих машин у них нет
      { name: "V12", at: even(12), bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], idle: 900, red: 8800, ir: 0, open: 0.8, noise: 0.35, pops: 0.6 },
      { name: "роторный", at: even(4), late: [0, 0.8, 0, 0.8], idle: 1050, red: 9500, ir: 1, open: 1, noise: 0.7, pops: 1 },
      { name: "гоночный V8", at: even(8), bank: [0, 1, 0, 1, 0, 1, 0, 1], idle: 1000, red: 9000, ir: 1, open: 0.9, noise: 0.45, pops: 0.9 },
      // 14 и дальше: Сапсан, Орлан, Кочевник
      { name: "V8 с плоским валом", at: even(8), bank: [0, 1, 0, 1, 0, 1, 0, 1], late: [0, 0.9, 0, 0.9, 0, 0.9, 0, 0.9], idle: 980, red: 8700, ir: 0, open: 1, noise: 0.5, pops: 1 },
      { name: "тихий V12", at: even(12), bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], idle: 580, red: 6200, ir: 2, open: 0.35, noise: 0.25 },
      { name: "воздушная четвёрка", at: even(4), late: [0, 3.1, 0, 3.1], idle: 820, red: 5200, ir: 2, open: 0.7, noise: 0.9, knock: 0.25 },
    ],
    STEPS = [0, 0.2, 0.42, 0.68, 0.95];
  function fft(re, im, back) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const h = len >> 1,
        a = ((back ? 2 : -2) * Math.PI) / len,
        c = new Float64Array(h),
        s = new Float64Array(h);
      for (let k = 0; k < h; k++) ((c[k] = Math.cos(a * k)), (s[k] = Math.sin(a * k)));
      for (let i = 0; i < n; i += len)
        for (let k = 0; k < h; k++) {
          const p = i + k,
            q = p + h,
            x = re[q] * c[k] - im[q] * s[k],
            y = re[q] * s[k] + im[q] * c[k];
          re[q] = re[p] - x;
          im[q] = im[p] - y;
          re[p] += x;
          im[p] += y;
        }
    }
    if (back) for (let i = 0; i < n; i++) re[i] /= n;
  }
  const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const rpmAt = (e, f) => e.idle + (e.red - e.idle) * f;
  // Бесшовная петля: целое число рабочих циклов, хвост трубы заворачивается в начало.
  function loop(e, rpm, load, irs) {
    const rnd = dice((rpm * 7 + load * 1000 + e.red) | 0),
      cyc = 120 / rpm,
      cycles = Math.max(4, Math.round(1.15 / cyc)),
      N = Math.round(cycles * cyc * SR),
      size = 1 << Math.ceil(Math.log2(N + IRN)),
      per = N / cycles,
      out = new Float32Array(N),
      power = 0.16 + 0.84 * load,
      n = e.at.length,
      gain = e.at.map(() => 1 + (rnd() - 0.5) * 0.22);
    const flow = [new Float32Array(N), new Float32Array(N)];
    const deg = per / 720,
      rise = Math.max(SR * 0.00022, deg * (7 - 3 * e.open)),
      fall = deg * 26 + SR * 0.0011 * (1.5 - e.open),
      hump = deg * 200;
    for (let c = 0; c < cycles; c++)
      for (let k = 0; k < n; k++) {
        const t0 = (c + (e.at[k] + (rnd() - 0.5) * (load < 0.3 ? 5 : 2)) / 720) * per + ((e.late?.[k] || 0) * SR) / 1000,
          A = power * gain[k] * (1 + (rnd() - 0.5) * (0.12 + 0.3 * (1 - load))),
          f = flow[e.bank?.[k] || 0],
          from = Math.ceil(t0),
          to = Math.min(from + hump, from + N);
        for (let i = from; i < to; i++) {
          const x = i - t0;
          f[((i % N) + N) % N] +=
            A * ((1 - Math.exp(-x / rise)) * Math.exp(-x / fall) + 0.17 * Math.sin((Math.PI * x) / hump));
        }
      }
    const re = new Float64Array(size),
      im = new Float64Array(size),
      two = !!e.bank;
    // Вторая труба чуть дальше от слушателя, отсюда неровный рокот V8.
    let lp = 0;
    const lag = (SR * 0.0016) | 0,
      lpK = 0.35 + 0.4 * e.open;
    for (let i = 0; i < N; i++) {
      const a = flow[0][i],
        b = two ? flow[1][(i - lag + N) % N] * 0.74 : 0,
        pa = flow[0][(i - 1 + N) % N],
        pb = two ? flow[1][(i - lag - 1 + N) % N] * 0.74 : 0,
        w = rnd() * 2 - 1;
      lp += (w - lp) * lpK;
      re[i] = (a + b - pa - pb) * 7 + (a + b) * 0.06 + lp * (a + b) * 0.085 * e.noise;
    }
    // Дизель: сухой стук сгорания.
    if (e.knock)
      for (let c = 0; c < cycles; c++)
        for (let k = 0; k < n; k++) {
          const t0 = ((c + e.at[k] / 720) * per - deg * 90 + N) | 0,
            A = 0.24 * (0.7 + rnd() * 0.6) * e.knock;
          for (let i = 0; i < 260; i++)
            re[(t0 + i) % N] += A * Math.exp(-i / 38) * (rnd() - 0.5 + 0.7 * Math.sin(i * 0.42));
        }
    const ir = irs[e.ir];
    if (!ir.F) {
      ir.F = {};
    }
    let F = ir.F[size];
    if (!F) {
      const a = new Float64Array(size),
        b = new Float64Array(size);
      let p = 0;
      for (let i = 0; i < IRN; i++) p += ir[i] * ir[i];
      p = 1 / Math.sqrt(p);
      for (let i = 0; i < IRN; i++) a[i] = ir[i] * p;
      fft(a, b);
      F = ir.F[size] = [a, b];
    }
    // часть звука идёт мимо трубы: впуск и сам мотор
    const dry = Float32Array.from(re.subarray(0, N));
    fft(re, im);
    for (let i = 0; i < size; i++) {
      const x = re[i] * F[0][i] - im[i] * F[1][i];
      im[i] = re[i] * F[1][i] + im[i] * F[0][i];
      re[i] = x;
    }
    fft(re, im, true);
    let mean = 0;
    for (let i = 0; i < N; i++) {
      out[i] = re[i] + (i + N < size ? re[i + N] : 0) + dry[i] * 0.22 * e.open;
      mean += out[i];
    }
    mean /= N;
    let sq = 0;
    for (let i = 0; i < N; i++) sq += (out[i] -= mean) * out[i];
    const g = 1 / Math.sqrt(sq / N);
    // мягкое насыщение: на маленьком динамике телефона бас слышен через обертоны
    let peak = 0;
    const drive = (0.5 + 0.25 * load) * g,
      asym = 0.18 * load;
    sq = 0;
    mean = 0;
    for (let i = 0; i < N; i++) {
      const v = out[i] * drive;
      out[i] = Math.tanh(v + asym * v * v * 0.5);
      mean += out[i];
    }
    mean /= N;
    for (let i = 0; i < N; i++) ((out[i] -= mean), (sq += out[i] * out[i]), (peak = Math.max(peak, Math.abs(out[i]))));
    const k = Math.min(0.24 / Math.sqrt(sq / N), 0.95 / peak);
    for (let i = 0; i < N; i++) out[i] *= k;
    return out;
  }
  // Хлопок в трубе при сбросе газа.
  function pop(e, irs) {
    const N = 7000,
      out = new Float32Array(N),
      ir = irs[e.ir],
      rnd = dice(e.red),
      src = [];
    for (let i = 0; i < 160; i++) src.push(Math.exp(-i / 34) * (1 + 0.8 * (rnd() - 0.5)) - Math.exp(-i / 60) * 0.5);
    let peak = 0;
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = 0; k < 160 && k <= i; k++) i - k < IRN && (s += src[k] * ir[i - k]);
      out[i] = s;
      peak = Math.max(peak, Math.abs(s));
    }
    for (let i = 0; i < N; i++) out[i] = Math.tanh((out[i] / peak) * 2) * Math.min(1, (N - i) / 1500);
    return out;
  }
  function pipes(b64) {
    const raw = atob(b64),
      list = [];
    for (let k = 0; k < 4; k++) {
      const a = new Float32Array(IRN);
      for (let i = 0; i < IRN; i++) {
        const p = (k * IRN + i) * 2,
          v = raw.charCodeAt(p) | (raw.charCodeAt(p + 1) << 8);
        a[i] = (v > 32767 ? v - 65536 : v) / 32768;
      }
      list.push(a);
    }
    return list;
  }
  return { SR, CARS, STEPS, rpmAt, loop, pop, pipes };
}
const Motor = motorLab();
