// ---------- «Большой край»: остров 16 × 16 км из одной сети дорог. Данные готовит tools/world/gen.py.
// bigCore: чистый расчёт (рельеф, дороги, деревья). Один и тот же код считает плитки в фоне и физику в игре,
// поэтому опора под колёсами не зависит от того, успела ли подгрузиться картинка.
function bigCore(buf) {
  const dv = new DataView(buf), nb = dv.getUint32(4, !0), nr = dv.getUint32(8, !0), nj = dv.getUint32(12, !0), bits = new Uint8Array(buf, 16, nb);
  const N = 513, S = 8000, D = 31.25, HW = [9.5, 8, 5, 4.6, 3.8], base = new Float32Array(N * N), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 16 + nb + nr, nj)));
  {
    const q = new Int32Array(N * N);
    let p = 0, acc = 0, have = 0;
    const need = (n) => { while (have < n) ((acc += bits[p++] * 2 ** have), (have += 8)); }, take = (n) => { need(n); const m = 2 ** n, v = acc % m; acc = (acc - v) / m; have -= n; return v; };
    for (let i = 0; i < N * N; i += 32) {
      const k = take(4);
      for (let j = i; j < Math.min(N * N, i + 32); j++) {
        let u = 0;
        while (take(1)) u++;
        const z = u * 2 ** k + take(k), r = z & 1 ? -(z + 1) / 2 : z / 2, x = j % N, y = (j / N) | 0;
        q[j] = r + (x && y ? q[j - 1] + q[j - N] - q[j - N - 1] : x ? q[j - 1] : y ? q[j - N] : 0);
        base[j] = q[j] / 8 - 64;
      }
    }
  }
  const ss = (a, b, v) => { const t = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a); return t * t * (3 - 2 * t); };
  // ---------- дороги: точки через ~6 м
  const px = [], pz = [], py = [], pf = [], pk = [], pr = [], ps = [], pe = [], roads = [];
  let o = 16 + nb;
  const u16 = () => ((o += 2), dv.getUint16(o - 2, !0)), i16 = () => ((o += 2), dv.getInt16(o - 2, !0)), nRoads = u16();
  for (let r = 0; r < nRoads; r++) {
    const k = dv.getUint8(o++), n = u16(), ja = i16(), jb = i16(), P = [];
    for (let i = 0; i < n; i++) P.push([i16() / 4, i16() / 4, u16() / 64, dv.getUint8(o++)]);
    const i0 = px.length, sub = k === 3 ? 4 : 5, at = (i) => P[i < 0 ? 0 : i >= n ? n - 1 : i];
    let s = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < (i < n - 1 ? sub : 1); j++) {
        const t = j / sub, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t), x = f(0), z = f(1), e = px.length;
        if (e > i0) s += Math.hypot(x - px[e - 1], z - pz[e - 1]);
        px.push(x); pz.push(z); py.push(f(2)); pf.push(b[3] & (j ? c[3] : 255)); pk.push(k); pr.push(r); ps.push(s); pe.push(0);
      }
    const m = px.length - i0;
    for (let i = i0; i < px.length; i++) pe[i] = Math.min(ja < 0 ? 1e4 : ps[i], jb < 0 ? 1e4 : s - ps[i]);
    roads.push({ k, i0, n: m, ja, jb, len: s });
  }
  const M = px.length, tx = new Float32Array(M), tz = new Float32Array(M), il = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const a = i && pr[i - 1] === pr[i] ? i - 1 : i, b = i < M - 1 && pr[i + 1] === pr[i] ? i + 1 : i, l = Math.hypot(px[b] - px[a], pz[b] - pz[a]) || 1;
    tx[i] = (px[b] - px[a]) / l; tz[i] = (pz[b] - pz[a]) / l;
    il[i] = i < M - 1 && pr[i + 1] === pr[i] ? 1 / ((px[i + 1] - px[i]) ** 2 + (pz[i + 1] - pz[i]) ** 2 || 1) : -1;
  }
  // река и озёра
  const rx = [], rz = [], ry = [], lakes = [];
  for (let i = u16(); i--; ) (rx.push(i16() / 4), rz.push(i16() / 4), ry.push(u16() / 16));
  for (let i = u16(); i--; ) lakes.push({ x: i16() / 4, z: i16() / 4, r: i16(), y: u16() / 16 });
  // ---------- сетка поиска: клетка 32 м, дорога влияет на 46 м
  const G = 500, C = 32, R = 46, head = new Uint32Array(G * G + 1), span = (a, b) => [Math.max(0, Math.floor((Math.min(a, b) - R + S) / C)), Math.min(G - 1, Math.floor((Math.max(a, b) + R + S) / C))];
  const each = (f) => { for (let i = 0; i < M; i++) if (il[i] > 0) { const [a, b] = span(px[i], px[i + 1]), [c, d] = span(pz[i], pz[i + 1]); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) f(z * G + x, i); } };
  each((c) => head[c + 1]++);
  for (let i = 0; i < G * G; i++) head[i + 1] += head[i];
  const list = new Uint16Array(head[G * G]), fill = head.slice();
  each((c, i) => (list[fill[c]++] = i));
  const big = new Map(), near = (x, z) => big.get(Math.floor(x / 250) * 1000 + Math.floor(z / 250)); // крупные клетки: река, озёра, места
  const mark = (kind, v, x, z, r) => { for (let i = Math.floor((x - r) / 250); i <= Math.floor((x + r) / 250); i++) for (let j = Math.floor((z - r) / 250); j <= Math.floor((z + r) / 250); j++) { const k = i * 1000 + j; big.has(k) || big.set(k, { r: [], l: [], s: [] }); big.get(k)[kind].push(v); } };
  for (let i = 0; i < rx.length - 1; i++) mark("r", i, (rx[i] + rx[i + 1]) / 2, (rz[i] + rz[i + 1]) / 2, 60);
  for (const l of lakes) mark("l", l, l.x, l.z, l.r + 220);
  for (const s of info.sites) mark("s", s, s.x, s.z, s.r + 26);
  // ---------- дорога в точке: q.d до края полотна, q.y высота, q.i точка, q.bd и q.by мост
  const q = { d: 1e3, h: 1e3, y: 0, i: -1, k: 0, bd: 1e3, by: 0 };
  function road(x, z) {
    q.d = q.h = q.bd = 1e3; q.i = -1;
    const cx = Math.floor((x + S) / C), cz = Math.floor((z + S) / C);
    if (cx < 0 || cz < 0 || cx >= G || cz >= G) return q;
    let w = 0, h = 0, best = 1e9;
    for (let e = head[cz * G + cx], n = head[cz * G + cx + 1]; e < n; e++) {
      const i = list[e], ax = px[i], az = pz[i], ex = px[i + 1] - ax, ez = pz[i + 1] - az;
      let t = ((x - ax) * ex + (z - az) * ez) * il[i];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d2 = (x - ax - ex * t) ** 2 + (z - az - ez * t) ** 2;
      if (d2 > R * R) continue;
      const d = Math.sqrt(d2), y = py[i] + (py[i + 1] - py[i]) * t, e2 = d - HW[pk[i]];
      if (d2 < best) ((best = d2), (q.i = i), (q.k = pk[i]));
      if (pf[i] & pf[i + 1] & 1) { if (e2 < q.bd) ((q.bd = e2), (q.by = y)); continue; }
      if (e2 < q.d) q.d = e2;
      if (e2 < q.h && pk[i] !== 4) q.h = e2;
      const v = 1 / (d2 + 0.3) ** 2;
      w += v; h += v * y;
    }
    if (w) q.y = h / w;
    return q;
  }
  // ---------- шум
  const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 1911520717); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const noise = (x, z, k) => {
    const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * a * (a * (6 * a - 15) + 10), v = b * b * b * (b * (6 * b - 15) + 10);
    const g = (I, J, X, Z) => { const t = hash(I, J, k) * 6.2831853; return Math.cos(t) * X + Math.sin(t) * Z; };
    const p = g(i, j, a, b), r = g(i + 1, j, a - 1, b), s = g(i, j + 1, a, b - 1), t = g(i + 1, j + 1, a - 1, b - 1);
    return 1.5 * (p + (r - p) * u + (s - p) * v + (p - r - s + t) * u * v);
  };
  // ---------- земля. g.s уклон, g.city доля города, g.site площадка, g.wet у воды
  const g = { s: 0, city: 0, site: 0, wet: 0, d: 0 };
  const cw = (t) => [((-t + 2) * t - 1) * t * 0.5, ((3 * t - 5) * t * t + 2) * 0.5, ((-3 * t + 4) * t + 1) * t * 0.5, (t - 1) * t * t * 0.5], dw = (t) => [((-3 * t + 4) * t - 1) * 0.5, (9 * t - 10) * t * 0.5, ((-9 * t + 8) * t + 1) * 0.5, (3 * t - 2) * t * 0.5];
  function ground(x, z) {
    let u = (x + S) / D, v = (z + S) / D;
    u = u < 0 ? 0 : u > N - 1.001 ? N - 1.001 : u; v = v < 0 ? 0 : v > N - 1.001 ? N - 1.001 : v;
    const i = u | 0, j = v | 0, A = cw(u - i), B = cw(v - j), dA = dw(u - i), dB = dw(v - j);
    let y = 0, gx = 0, gz = 0;
    for (let b = -1; b < 3; b++) {
      const r = (j + b < 0 ? 0 : j + b > N - 1 ? N - 1 : j + b) * N;
      let h = 0, dh = 0;
      for (let a = -1; a < 3; a++) { const c = base[r + (i + a < 0 ? 0 : i + a > N - 1 ? N - 1 : i + a)]; h += c * A[a + 1]; dh += c * dA[a + 1]; }
      y += h * B[b + 1]; gx += dh * B[b + 1]; gz += h * dB[b + 1];
    }
    const s = (g.s = Math.hypot(gx, gz) / D), c = near(x, z);
    road(x, z);
    g.d = q.d;
    let soft = ss(1.5, 5, y) * ss(2, 34, Math.min(q.d, q.bd + 6));
    g.city = 0; g.site = 0; g.wet = 0;
    for (const t of info.city) { const e = Math.max(Math.abs(x - t.x) - t.w, Math.abs(z - t.z) - t.h); if (e < 300) g.city = Math.max(g.city, 1 - ss(0, 300, e)); }
    soft *= 1 - 0.85 * g.city; if (g.city && inT(x, z)) soft = 0;
    let site = null, sk = 0, rd = 1e3, rh = 0;
    if (c) {
      for (const l of c.l) { const e = Math.hypot(x - l.x, z - l.z) - l.r; soft *= ss(40, 200, e); g.wet = Math.max(g.wet, 1 - ss(70, 130, e)); }
      for (const n of c.r) { const ex = rx[n + 1] - rx[n], ez = rz[n + 1] - rz[n], t = Math.min(1, Math.max(0, ((x - rx[n]) * ex + (z - rz[n]) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - rx[n] - ex * t, z - rz[n] - ez * t); if (d < rd) ((rd = d), (rh = ry[n] + (ry[n + 1] - ry[n]) * t)); }
      for (const p of c.s) { const e = Math.hypot(x - p.x, z - p.z); if (e < p.r + 24) ((site = p), (sk = 1 - ss(p.r + 2, p.r + 24, e))); }
    }
    if (soft > 0) {
      const rough = ss(0.13, 0.55, s);
      let d = noise(x / 46, z / 46, 1) * 0.9 + noise(x / 17, z / 17, 2) * 0.22;
      if (rough > 0) { const a = 1 - Math.abs(noise(x / 88, z / 88, 3)), b = 1 - Math.abs(noise(x / 37, z / 37, 4)); d += rough * (a * a * 15 - 8 + (b * b - 0.6) * 6.5 * a + noise(x / 15, z / 15, 5) * 1.1); }
      y += d * soft;
    }
    if (site) { y = y + (site.y - y) * sk; g.site = sk; }
    if (q.d < R) { const w = Math.min(41, Math.max(7, 7 + 1.7 * Math.abs(y - q.y))); y = q.y + (y - q.y) * ss(2.6, 2.6 + w, q.d); }
    if (rd < 40) { const k = ss(11, 33, rd); y = Math.min(y, rh - 2.4 + (Math.max(y, rh + 1.4) - rh + 2.4) * k); g.wet = Math.max(g.wet, 1 - ss(24, 34, rd)); }
    return y;
  }
  // уровень воды: море 0, озёра и река выше
  function water(x, z) {
    const c = near(x, z);
    if (c) {
      for (const l of c.l) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.24) return l.y;
      for (const n of c.r) { const ex = rx[n + 1] - rx[n], ez = rz[n + 1] - rz[n], t = Math.min(1, Math.max(0, ((x - rx[n]) * ex + (z - rz[n]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - rx[n] - ex * t, z - rz[n] - ez * t) < 20) return ry[n] + (ry[n + 1] - ry[n]) * t; }
    }
    return 0;
  }
  function inT(x, z) { for (const t of info.towns) if (x > t.x0 && x < t.x1 && z > t.z0 && z < t.z1) return !0; return !1; }
  // густота леса после вызова ground
  function wood(x, z, y) {
    if (inT(x, z) || y < 3 || g.site > 0.02 || g.wet > 0.02) return 0;
    const n = noise(x / 420, z / 420, 6) * 0.75 + noise(x / 120, z / 120, 7) * 0.45;
    return ss(-0.2, 0.42, n + 0.22 * ss(40, 180, y)) * (1 - ss(420, 560, y + 60 * n)) * (1 - ss(0.62, 1, g.s)) * (1 - 0.93 * g.city);
  }
  // дерево клетки 12 × 12 м: место, высота, размер, порядок (кто остаётся вдали)
  function tree(i, j) {
    const a = hash(i, j, 21), b = hash(i, j, 22), x = (i + 0.15 + 0.7 * a) * 12, z = (j + 0.15 + 0.7 * b) * 12, c = hash(i, j, 23);
    if (c > 0.86) return null;
    const y = ground(x, z);
    if (Math.min(g.d, q.bd) < 4.5 || c > wood(x, z, y) * 0.86) return null;
    return [x, y, z, 0.72 + hash(i, j, 24) * 0.62, hash(i, j, 25)];
  }
  // куст клетки 9 × 9 м: опушки, луга, обочины
  function bush(i, j) {
    const c = hash(i, j, 41);
    if (c > 0.5) return null;
    const x = (i + hash(i, j, 42)) * 9, z = (j + hash(i, j, 43)) * 9, y = ground(x, z);
    if (inT(x, z) || y < 2.6 || y > 560 || Math.min(g.d, q.bd) < 3.6 || g.site > 0.02 || g.wet > 0.02 || g.s > 0.75) return null;
    const n = 0.1 + 0.55 * ss(0.05, 0.6, noise(x / 60, z / 60, 8)) + 0.2 * wood(x, z, y);
    return c < n * (1 - 0.6 * g.city) * 0.8 ? [x, y, z, 0.3 + hash(i, j, 44) * 0.6, hash(i, j, 45)] : null;
  }
  // валун клетки 24 × 24 м
  function rock(i, j) {
    const c = hash(i, j, 31);
    if (c > 0.5) return null;
    const x = (i + hash(i, j, 32)) * 24, z = (j + hash(i, j, 33)) * 24, y = ground(x, z);
    if (y < 1 || Math.min(g.d, q.bd) < 5 || g.site > 0.02 || g.city > 0.3 || c > 0.05 + 0.45 * ss(0.15, 0.6, g.s)) return null;
    return [x, y, z, 0.5 + hash(i, j, 34) ** 3 * 2.6, hash(i, j, 35)];
  }
  // ---------- плитка рельефа: 40 × 40 клеток, края опущены
  const K = 40;
  function tile(L, ix, iz) {
    const size = 250 * 2 ** L, c = size / K, x0 = ix * size - S, z0 = iz * size - S, n = K + 1, W = K + 3, h = new Float32Array(W * W), ra = new Float32Array((n * n + 4 * n) * 2), pos = new Float32Array((n * n + 4 * n) * 3), nor = new Int8Array((n * n + 4 * n) * 4), tuck = 0.16 + c * 0.02, H = size / 2;
    let lo = 1e9, hi = -1e9;
    for (let b = 0; b < W; b++)
      for (let a = 0; a < W; a++) {
        const x = x0 + (a - 1) * c, z = z0 + (b - 1) * c;
        let y = (h[b * W + a] = ground(x, z));
        if (!a || !b || a > n || b > n) continue;
        const e = (b - 1) * n + a - 1;
        ra[e * 2] = Math.min(60, q.d) + 8;
        ra[e * 2 + 1] = wood(x, z, y);
        if (q.h < (L ? c * 0.8 : 2.8)) y = L ? Math.min(y, q.y - tuck) : y - tuck;
        pos[e * 3] = (a - 1) * c - H; pos[e * 3 + 1] = y; pos[e * 3 + 2] = (b - 1) * c - H;
        y < lo && (lo = y); y > hi && (hi = y);
      }
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const m = (b + 1) * W + a + 1, X = h[m - 1] - h[m + 1], Z = h[m - W] - h[m + W], l = 127 / Math.hypot(X, 2 * c, Z), e = (b * n + a) * 4;
        nor[e] = X * l; nor[e + 1] = 2 * c * l; nor[e + 2] = Z * l;
      }
    const drop = 5 + c * 0.9;
    for (let s = 0; s < 4; s++)
      for (let e = 0; e < n; e++) {
        const f = s === 0 ? e : s === 1 ? K * n + e : s === 2 ? e * n : e * n + K, t = n * n + s * n + e;
        for (let m = 0; m < 3; m++) ((pos[t * 3 + m] = pos[f * 3 + m] - (m === 1 ? drop : 0)), (nor[t * 4 + m] = nor[f * 4 + m]));
        ra[t * 2] = ra[f * 2]; ra[t * 2 + 1] = ra[f * 2 + 1];
      }
    const trees = [], rocks = [], shrubs = [];
    if (!L && hi > 2) for (let j = Math.floor(z0 / 9); j * 9 < z0 + size; j++) for (let i = Math.floor(x0 / 9); i * 9 < x0 + size; i++) { const t = bush(i, j); t && t[0] >= x0 && t[0] < x0 + size && t[2] >= z0 && t[2] < z0 + size && shrubs.push(...t); }
    if (L < 3 && hi > 2) {
      const keep = [1, 0.46, 0.17][L];
      for (let j = Math.floor(z0 / 12); j * 12 < z0 + size; j++) for (let i = Math.floor(x0 / 12); i * 12 < x0 + size; i++) { if (L && hash(i, j, 25) > keep) continue; const t = tree(i, j); t && t[0] >= x0 && t[0] < x0 + size && t[2] >= z0 && t[2] < z0 + size && trees.push(t[0], t[1], t[2], t[3] * (L === 2 ? 1.18 : 1), t[4]); }
      if (L < 2) for (let j = Math.floor(z0 / 24); j * 24 < z0 + size; j++) for (let i = Math.floor(x0 / 24); i * 24 < x0 + size; i++) { const t = rock(i, j); t && (!L || t[3] > 1.3) && t[0] >= x0 && t[0] < x0 + size && t[2] >= z0 && t[2] < z0 + size && rocks.push(...t); }
    }
    return { L, ix, iz, lo: lo - drop, hi, pos, nor, ra, trees: new Float32Array(trees), rocks: new Float32Array(rocks), shrubs: new Float32Array(shrubs) };
  }
  return { base, N, S, D, HW, px, pz, py, pf, pk, pr, ps, pe, tx, tz, M, roads, rx, rz, ry, lakes, info, road, ground, water, wood, tree, rock, tile, hash, noise, q, g, K, head, list, G, C };
}
const BIG = (Fe[-1] = {
  ...Fe[0], id: -1, big: 1, real: 0, name: "Большой край", note: "Остров 16 × 16 км, три города, перевалы и побережье", seed: 77, water: 0, trees: 0, gr: null,
  fr: [180, 7200], far: 9000, hd: 0, dirt: [122, 104, 82], sunPos: [0.55, 0.62, -0.35], wat: ["#1c4654", 0.08, 0.94, 0.02],
});
const BigData = (() => {
  let buf = null, core = null, work = null, url = null;
  const wait = new Map();
  let n = 0;
  return {
    core() {
      if (!core) {
        buf = Uint8Array.from(atob("@@ASSET_w-island.bin@@"), (v) => v.charCodeAt(0)).buffer;
        core = bigCore(buf);
      }
      return core;
    },
    // расчёт плиток в фоне; если фоновый поток недоступен, плитки считаются по одной в кадре
    start() {
      if (work || work === 0) return;
      try {
        url = URL.createObjectURL(new Blob([`${bigCore.toString()};let c;onmessage=(e)=>{if(e.data.buf){c=bigCore(e.data.buf);return}const {id,L,x,z}=e.data,t=c.tile(L,x,z);t.id=id;postMessage(t,[t.pos.buffer,t.nor.buffer,t.ra.buffer,t.trees.buffer,t.rocks.buffer,t.shrubs.buffer])}`], { type: "text/javascript" }));
        work = new Worker(url);
        work.onmessage = (e) => { const f = wait.get(e.data.id); wait.delete(e.data.id); f?.(e.data); };
        work.onerror = () => { work = 0; for (const f of wait.values()) f(null); wait.clear(); };
        work.postMessage({ buf });
      } catch { work = 0; }
    },
    ask(L, x, z, done) {
      if (!work) return !1;
      wait.set(++n, done);
      work.postMessage({ id: n, L, x, z });
      return !0;
    },
    get busy() { return wait.size; },
    get background() { return !!work; },
  };
})();
// Общие материалы мира
function bigMats(town) {
  const noiseT = c_(), m = {};
  m.night = { value: 0 };
  m.ground = rn(new ye({ color: new Bt().setRGB(...BIG.dirt.map((c) => c / 255), Ye), roughness: 0.96 }), (w) => {
    puddle(w);
    w.vertexShader = "attribute vec2 ra;varying float vRoad,vWood;\n" + w.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoad=roadDist;vWood=ra.y;").replace("vRoad=roadDist;", "vRoad=ra.x;");
    for (const k of ["turfTex", "gravelTex", "roadNormals"]) w.uniforms[k] = { value: mountainMaps[k] };
    w.uniforms.dt = { value: noiseT };
    w.uniforms.uWet = be.wet;
    w.uniforms.uQ = be.q;
    // natureGround ищет строку vRoad=roadDist; чтобы передать нормаль
    w.vertexShader = w.vertexShader.replace("vRoad=ra.x;", "vRoad=roadDist;");
    natureGround(w, BIG);
    w.vertexShader = w.vertexShader.replace("vRoad=roadDist;", "vRoad=ra.x;");
    w.uniforms.uCity = { value: BigData.core().info.city.map((c) => new Le(c.x, c.z, c.w, c.h)) };
    w.uniforms.tMap = town ? town.u.map : { value: null }; w.uniforms.uTown = town ? town.u.box : { value: new Le() }; w.uniforms.uNight = m.night;
    w.fragmentShader = w.fragmentShader
      .replace("varying float vRoad;", "varying float vRoad,vWood;uniform vec4 uCity[3],uTown;uniform sampler2D tMap;uniform float uNight;vec3 gTw=vec3(0.);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gTw;")
      // дорога рисуется в земле только у грунтовок и площадок, вдали лес и снег видны цветом
      .replace(" land*=ao*", ` float ct=0.;for(int i=0;i<3;i++){vec2 e=abs(vFW.xz-uCity[i].xy)-uCity[i].zw;ct=max(ct,1.-smoothstep(-40.,160.,max(e.x,e.y)+(ma.r-.5)*160.));}
 vec3 yard=mix(vec3(.17,.165,.155),grass*1.1,smoothstep(.42,.58,ma.b*.5+er.r*.5))*(.75+.5*ag.r);land=mix(land,yard,ct*.9*(1.-smoothstep(.8,.6,gn.y)*.9));
 if(uTown.z>0.){vec2 tq=(vFW.xz-uTown.xy)*uTown.zw;if(tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.){
  vec4 m=(texture2D(tMap,tq)-.5)*16.;float fw=(fwidth(vFW.x)+fwidth(vFW.z))*.7+.015;
  vec3 lw=mix(vec3(.058,.090,.024),vec3(.120,.128,.044),clamp(ma.r*.5+er.r*.6,0.,1.))*clamp(tf*tf*7.,.35,1.9)*(.78+.4*ag.r);
  vec2 tt=abs(fract(vFW.xz/.8)-.5);float gt=smoothstep(.455,.49,max(tt.x,tt.y))*near;
  vec3 pv=vec3(.255,.243,.225)*(.80+.30*er.g+.10*ma.b)*(1.-.35*gt)*(1.+near*(ag.r-.5)*.22),as=vec3(.104,.107,.112)*(.78+.4*er.g)*(1.+near*((ag.r-.5)*.6+(ag.b-.5)*.3)),sn=mix(vec3(.24,.095,.062),vec3(.21,.11,.075),er.g)*(.9+.2*ag.r);
  land=mix(lw,pv,smoothstep(-fw,fw,m.g));land=mix(land,sn,smoothstep(-fw,fw,m.b));land=mix(land,as,smoothstep(-fw,fw,m.r));
  float kb=max(1.-smoothstep(.10,.10+fw,abs(m.r+.1)),(1.-smoothstep(.05,.05+fw,abs(m.g+.05)))*step(m.r,0.)*.7)*min(1.,.25/fw);land=mix(land,vec3(.36,.35,.33)*(.8+.3*er.g),kb);land*=mix(.58,1.,smoothstep(-.1,2.2,-m.a));gTw=vec3(1.,.76,.46)*land*exp(min(m.a,0.)*.42)*uNight*1.5;}}
 land=mix(land,vec3(.030,.044,.016)*(.55+.9*er.g),clamp(vWood*1.15,0.,1.)*smoothstep(190.,520.,vFogDepth)*.9);
 land=mix(land,vec3(.30,.27,.20)*(.7+.5*ag.r),smoothstep(3.4,1.3,vFW.y)*(1.-ct));
 {float sn=smoothstep(600.,690.,vFW.y+(er.r-.5)*90.+(ma.g-.5)*80.)*smoothstep(.55,.80,gn.y+(ag.g-.5)*.1);land=mix(land,vec3(.74,.79,.86)*(.86+.2*ag.r),sn);natB*=1.-.8*sn;}
 land*=ao*`);
  }, "bigground");
  const lift = (min) => `#include <begin_vertex>
vP=pv;{float L=distance((modelMatrix*vec4(position,1.)).xyz,cameraPosition);transformed.y+=min(.25,max(0.,L-25.)*.0016)+max(0.,L-250.)*.006;${min ? "if(L<780.)transformed.y-=40.;" : ""}}`;
  const pave = (min) => (w) => {
    puddle(w);
    w.uniforms.dt = { value: noiseT };
    w.uniforms.gravelTex = { value: mountainMaps.gravelTex };
    w.uniforms.uWet = be.wet;
    w.uniforms.uNight = m.night; w.uniforms.tMap = town ? town.u.map : { value: null }; w.uniforms.uTown = town ? town.u.box : { value: new Le() };
    w.vertexShader = "attribute vec4 pv;varying vec4 vP;\n" + w.vertexShader.replace("#include <begin_vertex>", lift(min));
    // pv: x поперёк, s вдоль, до перекрёстка, вид*100+полуширина; вид 5 и больше: городская улица
    w.fragmentShader = w.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vP;uniform sampler2D dt,gravelTex;uniform float uWet,uNight;uniform sampler2D tMap;uniform vec4 uTown;vec3 gPool=vec3(0.);")
      .replace("#include <map_fragment>", `float kd=floor(vP.w/100.+.001),hw=vP.w-kd*100.,x=vP.x,s=vP.y,ax=abs(x),far=1.-smoothstep(35.,130.,vFogDepth),nr=1.-smoothstep(12.,48.,vFogDepth);float town=step(4.5,kd);kd-=town*5.;
 vec3 a1=texture2D(dt,vFW.xz*.47).rgb,a2=texture2D(dt,vFW.xz*.061+.3).rgb,a3=texture2D(dt,vFW.xz*.017+.7).rgb,a4=vFogDepth<48.?texture2D(dt,vFW.xz*1.9).rgb:vec3(.5);
 vec3 col=vec3(.118,.120,.125)*(.78+.42*a2.b)*(1.+nr*((a4.r-.5)*.8+(a4.g-.5)*.4)+(a1.b-.5)*.22);
 float q1=abs(a2.r-.5+(a1.g-.5)*.16),qw=fwidth(q1)*1.4,cr=(1.-smoothstep(.003,.013+qw,q1))*min(1.,.016/(.013+qw))*smoothstep(.56,.74,a3.g);col*=1.-far*.6*cr;
 float fw=max(fwidth(x),.004);
 if(town>.5&&ax<hw){
  float w1=min(abs(ax-hw*.52+.78),abs(ax-hw*.52-.78));col*=1.-.20*exp(-w1*w1*7.)*(.35+a2.g)*(1.-.5*(1.-far));col*=1.-.30*smoothstep(hw-1.1,hw,ax)*(.35+a1.r);
  vec2 pc=vec2(s/13.,x/3.3+7.),pi=floor(pc),pf=fract(pc);float pr=fract(sin(dot(pi,vec2(41.7,19.3)))*917.3),p2=fract(pr*71.);
  if(pr>.74&&vFogDepth<${[60, 110, 200][be.tier]}.){vec2 pm=vec2(.10+.45*p2,.10+.3*fract(pr*37.));float pb=min(min(pf.x-pm.x,.95-pf.x)*13.,min(pf.y-pm.y,.90-pf.y)*3.3)+(a4.r-.5)*.05;col=mix(col,vec3(.085,.087,.092)*(.75+.9*p2)*(.85+.35*a4.g),smoothstep(-.02,.03,pb)*.85);col*=1.-.55*(1.-smoothstep(.035,.06+fw,abs(pb)))*min(1.,.05/fw)*vec3(1.);}
  if(nr>.01){float mi=floor(s/46.);vec2 mq=vec2((fract(s/46.)-.5)*46.,x-(mod(mi,2.)<.5?1.:-1.)*hw*.46);float ml=length(mq);if(ml<.47){vec2 g2=abs(fract(mq*7.)-.5);vec3 mc=vec3(.115,.108,.10)*(.7+.9*step(.28,max(g2.x,g2.y)));col=mix(col,ml>.37?vec3(.05,.05,.052):mc,nr);}
   float gs=(fract(s/27.)-.5)*27.;if(abs(gs)<.42&&ax>hw-.5&&ax<hw-.06)col=mix(col,vec3(.03)+.10*step(.5,fract(gs*8.)),nr);}}
 float jn=smoothstep(3.6,4.8,vP.z),W=.07+fw*.4;
 #define LN(c) (1.-smoothstep(W,W+fw+.02,abs(ax-(c))))
 float dash=step(fract(s/12.),.36),ln=LN(hw-.38);
 if(kd<.5)ln=max(ln,max(LN(.17),LN(4.75)*dash));else if(kd<1.5)ln=max(ln,max(LN(.17),LN(4.)*dash));else if(kd<2.5)ln=max(ln,LN(0.)*step(fract(s/9.),.42));else ln=max(ln,LN(0.));
 ln*=jn*step(ax,hw);
 if(town>.5){float zb=step(3.5,vP.z)*step(vP.z,6.4)*step(fract(x*.9+.25),.5)*step(ax,hw-.5);ln=max(ln*step(7.8,vP.z),zb);}
 col=mix(col,vec3(.62,.62,.58)*(.8+.3*a1.r),ln*smoothstep(.16,.44,a1.g*.55+a2.g*.5)*.85*(1.-smoothstep(300.,700.,vFogDepth)*.6));
 // обочина: щебень, в городе плитка с бордюром
 float ed=ax-hw+(1.-town)*((a1.g-.5)*.5+(a2.r-.5)*.5);
 if(ed>0.){vec3 gv=texture2D(gravelTex,vFW.xz*.24).rgb;vec3 sh=mix(vec3(dot(gv*gv,vec3(.4,.4,.2))),gv*gv,.25)*vec3(.74,.70,.64)*(.6+.8*a1.r);
  if(town>.5){vec2 t=abs(fract(vec2(s*.9,ax*.9))-.5);float gp=smoothstep(.44,.5,max(t.x,t.y))*far;sh=vec3(.265,.255,.24)*(.82+.3*a2.g)*(1.+nr*(a4.r-.5)*.3)*(1.-.35*gp);sh=mix(sh,vec3(.40,.39,.37)*(ed<.07?.62:1.),step(ed,.24));}
  col=mix(col,sh,smoothstep(0.,.1+fw,ed));}
 float pu=uWet*smoothstep(.535+town*.045,.6+town*.05,a2.g*.34+a3.b*.56+a1.b*.1)*(1.-smoothstep(60.,150.,vFogDepth))*step(ax,hw);
 col*=mix(1.,.56,uWet);gPu=max(pu,uWet*.34*step(ax,hw));
 if(town>.5&&vP.z<900.){float lk=floor(s/36.+.5),ls=s-lk*36.,sd=mod(lk,2.)<.5?1.:-1.,lx=x-sd*(hw-1.4);gPool=vec3(1.,.74,.46)*(exp(-(ls*ls*.016+lx*lx*.034))*1.5+.10)*smoothstep(6.,9.,vP.z+3.)*uNight*(.25+col*4.);}
 if(town>.5&&ax>hw&&uTown.z>0.){vec2 tq=(vFW.xz-uTown.xy)*uTown.zw;if(tq.x>0.&&tq.x<1.&&tq.y>0.&&tq.y<1.){float bd=(texture2D(tMap,tq).a-.5)*16.;col*=mix(.60,1.,smoothstep(-.1,2.,-bd));gPool+=vec3(1.,.76,.46)*col*exp(min(bd,0.)*.42)*uNight*3.6;}}
 diffuseColor.rgb=col;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gPool*.42;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(.93,.42,uWet);");
  };
  const pm = () => new ye({ color: 0xffffff, roughness: 0.9, polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  m.road = rn(pm(), pave(0), "bigroad");
  m.roadFar = rn(pm(), pave(1), "bigroadfar");
  m.water = rn(new ye({ color: BIG.wat[0], roughness: BIG.wat[1], metalness: 0.02 }), (k) => {
    k.uniforms.dt = { value: noiseT };
    k.fragmentShader = k.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D dt;").replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec2 q=vFW.xz;float far=exp(-vFogDepth*.006);
 vec2 a=texture2D(dt,q*.021+uT*vec2(.006,.004)).rg-.5,b=texture2D(dt,q.yx*.067-uT*vec2(.011,.007)).gb-.5,c=texture2D(dt,q*.19+uT*vec2(-.02,.017)).rb-.5;
 vec2 w=(a*.6+b*.5+c*.4)*.14*(.3+.7*far);normal=normalize((viewMatrix*vec4(normalize(vec3(w.x,1.,w.y)),0.)).xyz);
 float cv=clamp(dot(normalize(vViewPosition),normal),0.,1.);diffuseColor.rgb*=.75+.55*texture2D(dt,q*.0021).b;diffuseColor.rgb=mix(diffuseColor.rgb,fogColor*vec3(.36,.50,.60),pow(1.-cv,4.)*.7);}`);
  }, "bigwater");
  m.tree = natureTree(rn, 0);
  m.bush = natureTree(rn, 1);
  m.rock = [f_(), natureStone(rn)];
  m.steel = rn(new ye({ vertexColors: !0, roughness: 0.55, metalness: 0.15, side: Ge }));
  m.glow = new Mn({ vertexColors: !0 });
  // дома: окна, этажи, витрины и карнизы считает шейдер по размеру дома
  m.house = townMats(rn, noiseT, m.night, 1);
  {
    // коробка, карниз, козырёк первого этажа и надстройка; of: поправка в метрах
    const part = (x0, x1, y0, y1, o, t = 1) => { const b = new Ze(1, 1, 1).translate(0, 0.5, 0), p = b.attributes.position, a = []; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); a.push(Math.sign(X) * o[0], Y > 0.5 ? o[2] : o[1], Math.sign(Z) * o[0]); p.setXYZ(i, X * (X > 0 ? x1 : x0), Y > 0.5 ? y1 : y0, Z * x1); } b.setAttribute("of", new se(a, 3)); b.setAttribute("pt", new se(Array(p.count).fill(t), 1)); b.deleteAttribute("uv"); return b; };
    m.houseGeo = $e([part(1, 1, 0, 1, [0, -2.5, 0], 0), part(1, 1, 1, 1, [0.32, -0.28, 0.5]), part(1, 1, 0, 0, [0.5, 3.72, 3.92]), part(0.34, 0.34, 1, 1, [0, 0, 2.9])]);
    m.houseFar = $e([part(1, 1, 0, 1, [0, -2.5, 0], 0), part(1, 1, 1, 1, [0.32, -0.28, 0.5])]);
  }
  return m;
}
// Мир из секторов 1 × 1 км (дороги, дома, отбойники, места) и плиток рельефа с уровнями детализации.
var Big = class {
  constructor(T, lowTier, roam) {
    const c = (this.c = BigData.core());
    BigData.start();
    Object.assign(this, { T, big: 1, roam: !!roam, group: new qe(), lods: [], tiles: [], movers: [], alts: [], jumps: [], pass29: [], hash: new Map(), solids: new Map(), gr: T.grip, n: l_(T.seed), br: { x: 1e9, z: 1e9, tx: 1, tz: 0, L: 0, h0: 0, h1: 0, i: 1e9 } });
    Object.assign(this, { px: c.px, pz: c.pz, ph: c.py, tx: c.tx, tz: c.tz, M: c.M, len: c.M * 4, curv: new Float32Array(c.M), H: [0, 0, 0, 0, 0, 0, 0] });
    this.town = c.info.town ? new Towns(this) : null;
    this.mat = bigMats(this.town);
    this.glow33 = this.mat.glow;
    this.idx = [terrainIndex(c.K, 1), terrainIndex(c.K, 2)];
    this.nodes = new Map(); this.sectors = new Map(); this.props = new Map(); this.cells = new Map(); this.verts = new Map(); this.ready = []; this.frame = 0; this.stat = { load: 0, drop: 0 };
    const names = { f: "Заправка", g: "Мастерская", v: "Посёлок", o: "Смотровая" };
    this.sites = c.info.sites.map((s) => ({ kind: s.k === "c" ? "v" : s.k, city: s.k === "c", x: s.x, z: s.z, y: s.y, r: s.r, a: s.a, off: s.off, name: s.n }));
    this.streetData();
    this.stops = this.sites.map((s) => ({ x: s.x, z: s.z, n: s.kind === "v" && !s.city ? names.v + " " + s.name : s.name, kind: s.kind, site: s }));
    for (const q of this.town?.serves || []) this.stops.push({ x: q.x, z: q.z, n: q.n, kind: q.kind, own: 1 });
    // море, озёра, река
    const sea = (this.sea = new qt(new Ke(26000, 26000, 8, 8).rotateX(-Math.PI / 2), this.mat.water));
    sea.frustumCulled = !1;
    this.group.add(sea);
    for (const l of c.lakes) { const m = new qt(new ul(l.r * 1.24, 48).rotateX(-Math.PI / 2), this.mat.water); m.position.set(l.x, l.y, l.z); this.group.add(m); }
    {
      const p = [], ix = [], n = c.rx.length;
      for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = c.rx[b] - c.rx[a], dz = c.rz[b] - c.rz[a], l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) p.push(c.rx[i] - (dz / l) * 23 * s, c.ry[i], c.rz[i] + (dx / l) * 23 * s); i && ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
      const g = new Ce(); g.setAttribute("position", new se(p, 3)); g.setIndex(ix); g.computeVertexNormals();
      const w = this.mat.water.clone(); w.side = Ge; w.onBeforeCompile = this.mat.water.onBeforeCompile; w.customProgramCacheKey = () => "bigwaterr" + be.tier;
      this.group.add(new qt(g, w));
    }
    this.farRoads();
    this.group.matrixAutoUpdate = !1;
  }
  // городские улицы: ширина перекрёстков, расстояние до них, высота бордюра слева и справа
  streetData() {
    const c = this.c, cityAt = (x, z) => c.info.city.some((t) => Math.abs(x - t.x) < t.w + 60 && Math.abs(z - t.z) < t.h + 60);
    this.jhw = {}; this.jz = new Float32Array(c.M); this.curb = [new Float32Array(c.M), new Float32Array(c.M)];
    for (const r of c.roads) for (const id of [r.ja, r.jb]) id >= 0 && (this.jhw[id] = Math.max(this.jhw[id] || 0, c.HW[r.k]));
    this.isTown = c.roads.map((r) => (r.k === 1 || r.k === 2) && cityAt(c.px[r.i0 + (r.n >> 1)], c.pz[r.i0 + (r.n >> 1)]));
    c.roads.forEach((r, k) => { for (let i = r.i0; i < r.i0 + r.n; i++) { const z = (this.jz[i] = Math.min(r.ja < 0 ? 1e3 : c.ps[i] - this.jhw[r.ja], r.jb < 0 ? 1e3 : r.len - c.ps[i] - this.jhw[r.jb], 1e3)); this.curb[0][i] = this.curb[1][i] = this.isTown[k] && !(c.pf[i] & 1) ? un(4, 9, z) : 0; } });
    for (const s of this.sites) s.kind !== "o" && this.cutCurb(s.x + Math.sin(s.a) * (s.off - 9), s.z + Math.cos(s.a) * (s.off - 9), 11);
    this.town?.plan();
  }
  cutCurb(x, z, half) {
    const c = this.c, q = c.road(x, z), i = q.i;
    if (i < 0 || !this.isTown[c.pr[i]]) return;
    const sd = (x - c.px[i]) * -c.tz[i] + (z - c.pz[i]) * c.tx[i] > 0 ? 1 : 0, s0 = c.ps[i] + (x - c.px[i]) * c.tx[i] + (z - c.pz[i]) * c.tz[i];
    for (let j = i - 4; j <= i + 4; j++) if (c.pr[j] === c.pr[i] && Math.abs(c.ps[j] - s0) < half + 1.5) this.curb[sd][j] = 0;
  }
  rise(q, x, z) {
    const c = this.c, i = q.i, d = q.h;
    if (d <= 0 || d >= 3.5 || i < 0 || !this.isTown[c.pr[i]]) return 0;
    const a = this.curb[(x - c.px[i]) * -c.tz[i] + (z - c.pz[i]) * c.tx[i] > 0 ? 1 : 0], n = c.pr[i + 1] === c.pr[i] ? i + 1 : i, t = Lt(((x - c.px[i]) * c.tx[i] + (z - c.pz[i]) * c.tz[i]) / (c.ps[n] - c.ps[i] || 1), 0, 1);
    return 0.13 * Wt(a[i], a[n], t) * un(0, 0.3, d) * (1 - un(3.2, 3.5, d));
  }
  // ---------- опора и расстояния
  grid(x, z) {
    const s = 6.25, u = (x + 8000) / s, v = (z + 8000) / s, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = (I, J) => {
      const k = Math.floor(I / 64) * 4096 + Math.floor(J / 64);
      let q = this.lastV && this.lastK === k ? this.lastV : this.verts.get(k);
      if (!q) { if (this.verts.size > 48) this.verts.delete(this.verts.keys().next().value); this.verts.set(k, (q = new Float32Array(4096).fill(NaN))); }
      this.lastV = q; this.lastK = k;
      const e = (J & 63) * 64 + (I & 63);
      return q[e] === q[e] ? q[e] : (q[e] = this.c.ground(I * s - 8000, J * s - 8000));
    };
    const h1 = p(i + 1, j), h2 = p(i, j + 1);
    if (a + b <= 1) { const h = p(i, j); return h + (h1 - h) * a + (h2 - h) * b; }
    const h = p(i + 1, j + 1);
    return h + (h2 - h) * (1 - a) + (h1 - h) * (1 - b);
  }
  gh(x, z) { return this.grid(x, z); }
  h(x, z, y) {
    const q = this.c.road(x, z), d = q.h, ry = q.y + 0.035;
    if (q.bd < 2.2 && (y === undefined || y > q.by - 2.4)) return q.by + 0.035;
    const up = this.rise(q, x, z);
    if (d < 2) return ry + up;
    const g = this.grid(x, z);
    return (d < 3.4 ? Wt(ry, g, (d - 2) / 1.4) : g) + up;
  }
  dist(x, z) { const q = this.c.road(x, z); return Math.min(q.d, q.bd) + 8; }
  // твёрдое покрытие: асфальт дорог и городская площадь
  urban44(x, z) { const q = this.c.road(x, z); if (q.h < 0.4 || q.bd < 0.4 || (q.h < 3.3 && q.i >= 0 && this.isTown[this.c.pr[q.i]]) || this.town?.paved(x, z)) return !0; for (const p of this.props.values()) if (p.urban44?.(x, z)) return !0; return !1; }
  waterAt(x, z) { return this.c.water(x, z); }
  onBr() { return -1; }
  altAt() { return null; }
  near(x, z, i) { const q = this.c.road(x, z); return q.i < 0 ? i : q.i; }
  along(x, z, i) { return i * 4 + (x - this.px[i]) * this.tx[i] + (z - this.pz[i]) * this.tz[i]; }
  get net33() { return (this.net ||= this.graph()); }
  graph() {
    const c = this.c, X = [], Z = [], E = [], J = new Map(), node = (x, z) => (X.push(x), Z.push(z), E.push([]), X.length - 1), join = (a, b) => { const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]); E[a].push([b, d]); E[b].push([a, d]); };
    this.at33 = new Int32Array(c.M);
    for (const r of c.roads) {
      let last = -1;
      for (let i = 0; i < r.n; i++) {
        const e = i === 0 ? r.ja : i === r.n - 1 ? r.jb : -1, k = r.i0 + i;
        if (e < 0 && i % 2 && i !== r.n - 1) { this.at33[k] = last; continue; }
        let n;
        if (e >= 0) { n = J.get(e) ?? J.set(e, node(c.px[k], c.pz[k])).get(e); } else n = node(c.px[k], c.pz[k]);
        last >= 0 && last !== n && join(last, n);
        last = this.at33[k] = n;
      }
    }
    return { X, Z, E };
  }
  // деревья и валуны рядом с машиной считаются по клеткам, без ожидания картинки
  cellAt(i, j, out) {
    const k = i * 4096 + j;
    let l = this.cells.get(k);
    if (!l) {
      l = [];
      const t = this.c.tree(i, j);
      t && l.push({ x: t[0], z: t[2], r: 0.34 * t[3], m: Solid.MAT.tree, y0: t[1] - 1, y1: t[1] + 9 });
      if (!(i & 1) && !(j & 1)) { const r = this.c.rock(i / 2, j / 2); r && r[3] > 0.7 && l.push({ x: r[0], z: r[2], r: 0.85 * r[3], m: Solid.MAT.rock, y0: r[1] - 1, y1: r[1] + r[3] }); }
      if (this.cells.size > 900) { let n = 300; for (const q of this.cells.keys()) { this.cells.delete(q); if (!--n) break; } }
      this.cells.set(k, l);
    }
    for (const o of l) out.push(o);
  }
  // ---------- плитки рельефа
  node(L, x, z) {
    const k = ((L * 128 + x) * 128) + z;
    let n = this.nodes.get(k);
    if (!n) { const s = 250 * 2 ** L; n = { k, L, x, z, s, cx: (x + 0.5) * s - 8000, cz: (z + 0.5) * s - 8000, g: null, ask: 0, seen: 0, on: 0 }; this.nodes.set(k, n); }
    n.seen = this.frame;
    return n;
  }
  // расстояние до плитки от камеры и от точки, куда машина приедет через пару секунд
  far(n) { let d = 1e9; for (const p of this.eyes) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(p[0] - n.cx) - n.s / 2), Math.max(0, Math.abs(p[1] - n.cz) - n.s / 2)) + (p[2] || 0)); return d; }
  pick(n) {
    // возвращает true, если место закрыто готовой картинкой
    const d = this.far(n);
    if (n.L && d < n.s * this.fine) {
      const kids = [0, 1, 2, 3].map((i) => this.node(n.L - 1, n.x * 2 + (i & 1), n.z * 2 + (i >> 1)));
      for (const k of kids) k.g || this.want.push([this.far(k) / k.s - k.L * 0.05, k]);
      if (kids.every((k) => k.g)) { for (const k of kids) this.pick(k); return !0; }
    }
    if (n.g) { this.show.push(n); return !0; }
    this.want.push([-10 + d / n.s, n]);
    return !1;
  }
  build(n, t) {
    const g = (n.g = new qe()), m = this.mat, geo = new Ce();
    if (t.hi > -2.5) {
      geo.setAttribute("position", new De(t.pos, 3));
      geo.setAttribute("normal", new De(t.nor, 4, !0));
      geo.setAttribute("ra", new De(t.ra, 2));
      geo.setIndex(this.idx[(be.tier < 1 && n.L) || (be.tier < 2 && !n.L && this.town?.inside(n.cx, n.cz)) ? 1 : 0]); // в районе земля ровная
      geo.boundingSphere = new bigSphere(new D(0, (t.lo + t.hi) / 2, 0), Math.hypot(n.s * 0.71, (t.hi - t.lo) / 2));
      const q = new qt(geo, m.ground);
      q.position.set(n.cx, 0, n.cz);
      q.receiveShadow = n.L < 2;
      q.renderOrder = 1;
      g.add(q);
    }
    const ox = Math.floor((n.cx - n.s / 2) / 1000) * 1000, oz = Math.floor((n.cz - n.s / 2) / 1000) * 1000, e = new ze(), l = new Bt();
    const inst = (a, [G, M], rock, shadow) => {
      const c = a.length / 5;
      if (!c) return;
      const f = new Fr(G, M, c);
      let y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < c; i++) {
        const [x, y, z, s, r] = a.subarray(i * 5, i * 5 + 5), R = r * 6.3;
        e.position.set(x - ox, y - (rock ? 0.25 * s : 0.15), z - oz);
        e.rotation.set(rock ? R : 0, R, rock ? R * 0.6 : 0);
        e.scale.set(s, s * (rock ? 0.8 : 0.9 + (R % 0.5)), s);
        e.updateMatrix();
        f.setMatrixAt(i, e.matrix);
        f.setColorAt(i, l.setScalar(0.78 + ((R * 7) % 1) * 0.4));
        y < y0 && (y0 = y); y > y1 && (y1 = y);
      }
      f.boundingSphere = new bigSphere(new D(n.cx - ox, (y0 + y1) / 2 + 6, n.cz - oz), Math.hypot(n.s * 0.72, (y1 - y0) / 2 + 12));
      f.position.set(ox, 0, oz);
      f.castShadow = shadow;
      f.receiveShadow = rock;
      g.add(f);
    };
    inst(t.trees, m.tree, !1, n.L === 0);
    inst(t.rocks, m.rock, !0, n.L === 0);
    inst(t.shrubs, m.bush, !1, !1);
    g.visible = !1;
    g.updateMatrixWorld(!0);
    g.traverse((o) => (o.matrixAutoUpdate = !1));
    this.group.add(g);
    this.stat.load++;
  }
  drop(n) {
    this.group.remove(n.g);
    n.g.traverse((o) => { o.isInstancedMesh ? o.dispose() : o.isMesh && (o.geometry.index = null, o.geometry.dispose()); });
    n.g = null;
    this.nodes.delete(n.k);
    this.stat.drop++;
  }
  // каждый кадр: что нужно показать, что досчитать, что выбросить
  lod(a, b) { this.stream(a, b); }
  stream(a, b, hurry) {
    this.frame++;
    const k = [0.52, 0.75, 1][be.tier];
    this.fine = k;
    this.eyes = [[a.x, a.z, 0]];
    b && this.eyes.push([b.x, b.z, 0]);
    if (F && F.world === this) { const p = Me(); this.eyes.push([p.x + p.vx * 2.4, p.z + p.vz * 2.4, 60]); Foot.on && this.eyes.push([F.x, F.z, 60]); }
    this.show = []; this.want = [];
    const root = this.node(6, 0, 0);
    this.pick(root);
    // готовые плитки ставим понемногу, чтобы кадр не дёргался
    for (let i = hurry ? 99 : 2; i-- && this.ready.length; ) { const [n, t] = this.ready.shift(); n.ask = 0; if (t && !n.g && this.nodes.get(n.k) === n) this.build(n, t); }
    this.want.sort((x, y) => x[0] - y[0]);
    for (const [, n] of this.want) {
      if (n.ask || n.g) continue;
      if (hurry) { this.build(n, this.c.tile(n.L, n.x, n.z)); continue; }
      if (BigData.busy > 3) break;
      n.ask = 1;
      if (!BigData.ask(n.L, n.x, n.z, (t) => (t ? this.ready.push([n, t]) : (n.ask = 0)))) { n.ask = 0; this.build(n, this.c.tile(n.L, n.x, n.z)); break; }
    }
    const fogFar = te.fog ? te.fog.far * 1.06 : 1e9, vis = new Set();
    for (const n of this.show) { const on = Math.max(0, Math.hypot(a.x - n.cx, a.z - n.cz) - n.s * 0.71) < fogFar; on && vis.add(n); }
    for (const n of this.nodes.values()) if (n.g) n.g.visible = vis.has(n);
    // память: давно не нужные плитки уходят
    if (!(this.frame % 20)) {
      const old = [...this.nodes.values()].filter((n) => n.L < 5 && this.frame - n.seen > 90 && !n.ask);
      let extra = this.nodes.size - 150;
      old.sort((x, y) => x.seen - y.seen);
      for (const n of old) { if (!n.g) { this.nodes.delete(n.k); continue; } if (extra-- <= 0) break; this.drop(n); }
    }
    this.sea.position.set(Math.round(a.x / 500) * 500, 0, Math.round(a.z / 500) * 500);
    this.sea.updateMatrixWorld();
    this.sectorStep(a, b, hurry);
    this.town?.step(this.eyes, hurry);
    this.siteStep(a, hurry);
    const night = Math.max(lampK, 0);
    this.mat.night.value = night * 0.62;
    for (const q of this.lods) { let d = Math.hypot(q.x - a.x, q.z - a.z); b && (d = Math.min(d, Math.hypot(q.x - b.x, q.z - b.z))); q.m.visible = d - q.r < q.f * 1.2 && (!q.n || d >= q.n); }
  }
  // начальное место: прямой участок у квартала «Каменград»
  get home() {
    if (this._home) return this._home;
    const c = this.c, t = this.sites.find((s) => s.city);
    let b = 0, bd = 1e9;
    for (let i = 20; i < c.M - 20; i++) { if (c.pr[i - 18] !== c.pr[i] || c.pe[i] < 60 || c.pe[i - 16] < 40 || c.pk[i] > 1) continue; const d = Math.hypot(c.px[i] - t.x, c.pz[i] - t.z); d < bd && ((bd = d), (b = i)); }
    return (this._home = b);
  }
  slot(k) { return [this.home - Math.floor(k / 2) * 2, k % 2 ? 5.6 : 2.4]; }
  start() { const r = H.big; return !I?.online && r && Number.isFinite(r.x) && Number.isFinite(r.z) ? [r.x, r.z] : [this.px[this.home], this.pz[this.home]]; }
  // сразу подготовить место перед появлением машины
  settle(x, z) {
    const p = { x, z };
    for (let i = 0; i < 9; i++) { this.stream(p, null, 1); if (!this.want.length) break; }
    this.stream(p, null, 1);
  }
  // ---------- секторы 1 × 1 км
  sectorStep(a, b, hurry) {
    const L = 900, U = 1300, sx = Math.floor((a.x + 8000) / 1000), sz = Math.floor((a.z + 8000) / 1000), want = [];
    for (let i = sx - 2; i <= sx + 2; i++) for (let j = sz - 2; j <= sz + 2; j++) {
      if (i < 0 || j < 0 || i > 15 || j > 15) continue;
      const d = this.boxDist(i, j);
      if (d < L) { const s = this.sectors.get(i * 16 + j); (!s || s.todo) && want.push([d, i, j]); }
    }
    want.sort((x, y) => x[0] - y[0]);
    for (const [d, i, j] of want) {
      let s = this.sectors.get(i * 16 + j);
      if (!s) { s = { i, j, g: new qe(), solid: [], todo: null }; s.todo = bigSector(this, s); s.g.visible = !1; this.group.add(s.g); this.sectors.set(i * 16 + j, s); }
      const all = hurry || d < 120;
      do { if (s.todo.next().done) { s.todo = null; s.g.updateMatrixWorld(!0); s.g.traverse((o) => (o.matrixAutoUpdate = !1)); s.g.visible = !0; this.stat.load++; } } while (all && s.todo);
      if (!hurry) break;
    }
    if (this.frame % 15 && !hurry) return;
    // дальние секторы упрощаются: дорога через ряд, дома без козырьков
    for (const s of this.sectors.values()) { const far = this.boxDist(s.i, s.j) > [-1, 160, 420][be.tier]; if (s.far === far || s.todo) continue; s.far = far; for (const [m, a, b] of s.lod || []) if (!m.userData.own) m.geometry = far ? b : a; }
    for (const s of this.sectors.values()) { const far = this.boxDist(s.i, s.j) > [160, 260, 420][be.tier]; if (s.far2 === far || s.todo) continue; s.far2 = far; for (const [m, a, b] of s.lod || []) if (m.userData.own) m.geometry = far ? b : a; }
    for (const [k, s] of this.sectors) if (this.boxDist(s.i, s.j) > U) { this.freeSector(s); this.sectors.delete(k); }
  }
  boxDist(i, j) { const x = i * 1000 - 7500, z = j * 1000 - 7500; let d = 1e9; for (const p of this.eyes) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(p[0] - x) - 500), Math.max(0, Math.abs(p[1] - z) - 500))); return d; }
  freeSector(s) {
    this.group.remove(s.g);
    s.g.traverse((o) => { o.isInstancedMesh ? o.dispose() : o.isMesh && o.geometry.dispose(); });
    for (const [m, a, b] of s.lod || []) m.isInstancedMesh || (a.dispose(), b.dispose());
    for (const g of s.own || []) { for (const k in g.attributes) k !== "hs" && g.deleteAttribute(k); g.index = null; g.dispose(); }
    for (const o of s.solid) this.unput(o);
    this.stat.drop++;
  }
  unput(o) { const r = o.r || Math.hypot(o.hx, o.hz), c = (v) => Math.floor(v / 12); for (let i = c(o.x - r); i <= c(o.x + r); i++) for (let j = c(o.z - r); j <= c(o.z + r); j++) { const k = i * 1e3 + j, l = this.solids.get(k); if (!l) continue; const e = l.indexOf(o); e >= 0 && l.splice(e, 1); l.length || this.solids.delete(k); } }
  // ---------- места: посёлки, заправки, мастерские, смотровые, квартал
  siteStep(a, hurry) {
    for (const s of this.sites) {
      if (s.city && this.town) continue; // площадь строит район
      const d = Math.min(...this.eyes.map((p) => Math.hypot(p[0] - s.x, p[1] - s.z))), p = this.props.get(s);
      if (!p && d < 560) {
        const solids = new Map(), w = { T: { ...this.T, id: s.city ? 0 : (this.sites.indexOf(s) * 5) % 6, seed: 200 + this.sites.indexOf(s) * 3 }, sites: [s], stops: [], group: new qe(), lods: [], hash: new Map(), solids, h: (x, z) => this.h0(x, z), n: this.n, glow33: this.mat.glow, big: this };
        w.inst = Tl.prototype.inst; w.gh = w.h;
        places33(w);
        w.list = new Set([].concat(...solids.values()));
        for (const o of w.list) { const r = o.r || Math.hypot(o.hx, o.hz), c = (v) => Math.floor(v / 12); for (let i = c(o.x - r); i <= c(o.x + r); i++) for (let j = c(o.z - r); j <= c(o.z + r); j++) { const k = i * 1e3 + j; (this.solids.get(k) || this.solids.set(k, []).get(k)).push(o); } }
        for (const l of w.hash.values()) for (const t of l) this.cellExtra(w, t);
        this.group.add(w.group);
        w.group.updateMatrixWorld(!0);
        for (const q of w.lods) (q.f *= 1.7, q.own = w, this.lods.push(q));
        if (w.city44) ((w.h0 = w.h), (this.city = w), (this.movers = w.movers.concat(this.cars || [])));
        this.props.set(s, w);
        if (!hurry) break;
      } else if (p && d > 900) {
        this.group.remove(p.group);
        p.group.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          if (!o.isMesh) return;
          o.geometry !== this.mat.tree[0] && o.geometry.dispose();
          const m = o.material;
          if (m === this.mat.glow) return;
          m.map && !Object.values(mountainMaps).includes(m.map) && m.map.dispose();
          m.dispose();
        });
        for (const o of p.list) this.unput(o);
        this.lods = this.lods.filter((q) => q.own !== p);
        if (p === this.city) ((this.city = null), (this.movers = this.cars || []));
        this.props.delete(s);
      }
    }
  }
  cellExtra(w, t) { const o = { x: t[0], z: t[1], r: t[2], m: Solid.MAT.tree, y0: -1e9, y1: 1e9 }; w.list.add(o); const k = Math.floor(t[0] / 12) * 1e3 + Math.floor(t[1] / 12); (this.solids.get(k) || this.solids.set(k, []).get(k)).push(o); }
  h0(x, z) { return this.h(x, z); }
  get city44() { return this.city?.city44; }
  traffic44(t, p) {
    this.city?.traffic44(t, p);
    const dt = this.tT === undefined ? 0 : Lt(t - this.tT, 0, 0.05);
    this.tT = t;
    this.flow(dt, p);
    this.folk ||= new Folk53(this);
    WorldInteraction59.step(this,p,dt);
    this.folk.step(dt, p);
    President58.step(this, p, dt);
  }
  // ---------- машины на дорогах: едут по своей полосе, притормаживают в поворотах и перед машиной впереди
  flow(dt, p) {
    const on = H.traffic44 !== !1 && !I.online, N = on ? [4, 6, 8][be.tier] : 0, c = this.c;
    if (!this.cars) { this.cars = []; this.auto = []; this.joint = new Map(); c.roads.forEach((r, i) => { for (const [id, e] of [[r.ja, 0], [r.jb, 1]]) id >= 0 && (this.joint.get(id) || this.joint.set(id, []).get(id)).push([i, e]); }); }
    while (this.auto.length < N) {
      const k = this.auto.length, kinds = [0, 2, 4, 7, 1, 3, 5, 8], car = new Os(this, kinds[k % 8] % Qe.length, ["#df9535", "#2f4a63", "#7c8288", "#8a2f2b", "#e7e1d2", "#31463a", "#23272b", "#b28a4a"][k % 8], "", 0, 0, 2);
      car.mesh.traverse((o) => o.isSprite && (o.visible = !1));
      this.group.add(car.mesh);
      car.mesh.visible = !1;
      const o = { on: 0, x: 0, z: 0, hx: 1, hz: 2.3, s: 0, c: 1, m: Solid.MAT.wall, y0: -1e9, y1: 1e9, vx: 0, vz: 0 };
      this.cars.push(o);
      this.auto.push({ car, o, r: -1, d: 1, s: 0, v: 0, idx58:k });
      this.movers = (this.city ? this.city.movers : []).concat(this.cars);
    }
    const police=Police58.ensure(this,p);
    Police58.before(this,p,dt);
    const drivers=police?[...this.auto,police]:this.auto;
    for (const [k, a] of drivers.entries()) {
      const { car, o } = a, away = Math.hypot(car.x - p.x, car.z - p.z);
      const cab=k===0&&!a.police58?(this.cab51 ||= new CityCab51(this,a)):null;
      if (k >= N && !a.police58) { WorldInteraction59.cancel(this,a);cab?.reset(); o.on = 0; car.mesh.visible = !1; continue; }
      if (a.r < 0 || away > 560) { WorldInteraction59.cancel(this,a);cab?.reset(); if(!a.police58)Police58.recycle(this,a); a.police58?Police58.spawn(this,a,p):this.born(a, p);
        if(cab){
          const j=c.road(p.x,p.z).i,r=c.roads[c.pr[j]];
          if(r&&this.isTown[c.pr[j]]){
            const d=c.ps[j]<r.len/2?1:-1,i=j+3*d;
            if(c.pr[i]===c.pr[j]&&this.jz[i]>15){
              const h=c.HW[r.k],u=d*(r.k===1?h-2.7:h*.52);
              Object.assign(a,{r:c.pr[i],d,s:c.ps[i],v:5});
              Object.assign(car,{x:c.px[i]-c.tz[i]*u,z:c.pz[i]+c.tx[i]*u,y:c.py[i],yaw:Math.atan2(c.tx[i]*d,c.tz[i]*d)});
            }
          }
        }
         if (a.r < 0) { o.on = 0; car.mesh.visible = !1; continue; } }
      const road = c.roads[a.r], hw = c.HW[road.k], lane = road.k < 2 ? hw - 2.7 : hw * 0.52;
      const limit=Math.min(cab?cab.prepare(dt):Infinity,Police58.limit(this,a,p));
      // точка полосы впереди
      const spot = (s) => { const q = Lt(s, 0, road.len), g = road.i0, n = road.n; let i = Lt(Math.floor((q / road.len) * (n - 1)), 0, n - 2); while (i < n - 2 && c.ps[g + i + 1] < q) i++; while (i > 0 && c.ps[g + i] > q) i--; const e = g + i, f = Lt((q - c.ps[e]) / (c.ps[e + 1] - c.ps[e] || 1), 0, 1), x = Wt(c.px[e], c.px[e + 1], f), z = Wt(c.pz[e], c.pz[e + 1], f), tx = c.tx[e] * a.d, tz = c.tz[e] * a.d; const shift=cab?.stop?.road===a.r&&cab.stop.dir===a.d?Lt(1-Math.abs(cab.stop.s-a.s)/21,0,1):0, offset=Wt(lane,hw-1.25,shift);return [x - tz * offset, z + tx * offset, tx, tz]; };
      const look = 5 + a.v * 0.35, t = spot(a.s + a.d * look), f = spot(a.s + a.d * (12 + a.v * 1.3)), left = a.d > 0 ? road.len - a.s : a.s;
      let want = [25, 14, 15, 14, 9][road.k]*Police58.speed(this,a,dt), bend = 1 - (Math.sin(car.yaw) * f[2] + Math.cos(car.yaw) * f[3]);
      want = Math.min(want, 4.5 + 22 / (1 + 26 * bend));
      if (left < 30 && (a.d > 0 ? road.jb : road.ja) >= 0) want = Math.min(want, 7 + left * 0.35);
      // красный свет: плавно до линии «стоп»
      const red = this.town ? this.town.stop(a.d > 0 ? road.jb : road.ja, left, f[2], f[3]) : Infinity, halt = red > -2 && red < 60;
      if (halt) want = Math.min(want, red < 1 ? 0 : Math.sqrt(5.6 * (red - 0.8)));
      const fs = Math.sin(car.yaw), fc = Math.cos(car.yaw);
      let brake = halt ? 1 : 0;
      for (const q of [p, ...(p.foot ? [F] : []), ...Array.from(Qn.values(), (r) => r.car), ...drivers.filter((b) => b.o.on).map((b) => b.car), ...(this.folk?.crossers || [])]) {
        if (q === car || !Number.isFinite(q.x)) continue;
        const X = q.x - car.x, Z = q.z - car.z, l = X * fs + Z * fc, w = Math.abs(X * fc - Z * fs);
        if (l > 0 && w < 2.3 && l < 9 + a.v * 1.6) { const qv = Math.max(0, (q.vx || 0) * fs + (q.vz || 0) * fc); want = Math.min(want, qv + Math.max(0, l - 8) * 0.55); brake = 1; }
      }
      want=Math.min(want,limit,WorldInteraction59.limit(this,a,p,halt,drivers,dt));
      a.v += Lt(want - a.v, -9 * dt, 3.2 * dt);
      a.v < 0.05 && want < 0.1 && (a.v = 0);
      const turn = Math.atan2(t[0] - car.x, t[1] - car.z) - car.yaw, dy = Math.atan2(Math.sin(turn), Math.cos(turn));let step = a.v * dt;
      car.yaw += Lt(dy * 3.2, -1.5, 1.5) * dt * Math.min(1, a.v / 3);
      car.st = Lt(dy * 1.6, -1, 1);
      const x0 = car.x, z0 = car.z;
      if(a.police58&&step>0){
         const x=car.x+Math.sin(car.yaw)*step,z=car.z+Math.cos(car.yaw)*step;
         const prior=o.on;o.on=0;const block=Solid.blocked(this,x,z,car.yaw,car.id);o.on=prior;
         if(block.length){a.v=0;step=0;brake=1;}
      }
      car.x += Math.sin(car.yaw) * step; car.z += Math.cos(car.yaw) * step;
      a.s += a.d * step * Lt(Math.sin(car.yaw) * spot(a.s)[2] + Math.cos(car.yaw) * spot(a.s)[3], 0.3, 1);
      if (a.d > 0 ? a.s >= road.len - 3 : a.s <= 3) {
        const id = a.d > 0 ? road.jb : road.ja, opts = (this.joint.get(id) || []).filter(([r]) => r !== a.r && c.roads[r].k !== 4);
        if (opts.length) { const planned=cab?.stop?.path, best=opts.find(pair=>pair[0]===planned?.[0]);
          if(best)planned.shift();else if(cab)cab.stop=null;
          const [r,e]=Police58.route(this,a,opts)||best||opts[Math.floor(Math.random()*opts.length)]; a.r = r; a.d = e ? -1 : 1; a.s = e ? c.roads[r].len - 2 : 2; }
        else { a.d = -a.d; }
      }
      const h = this.h(car.x, car.z, car.y + 0.5), e = 1.4, mx = (this.h(car.x + e, car.z, h + 0.5) - this.h(car.x - e, car.z, h + 0.5)) / (2 * e), mz = (this.h(car.x, car.z + e, h + 0.5) - this.h(car.x, car.z - e, h + 0.5)) / (2 * e), l = Math.hypot(mx, 1, mz);
      Object.assign(car, { y: h, nx: -mx / l, ny: 1 / l, nz: -mz / l, vf: a.v, vx: (car.x - x0) / (dt || 1), vz: (car.z - z0) / (dt || 1), vy: 0, air: 0, gnd: !0, slide: 0, road: !0 });
      car.inp.b = brake || want < a.v - 1 ? 1 : 0;
      car.mesh.visible = !0;
      dt && car.pose(dt);
      cab?.draw(dt,p);
      Object.assign(o, { on: 1, x: car.x, z: car.z, s: Math.sin(car.yaw), c: Math.cos(car.yaw), vx: car.vx, vz: car.vz, y0: h - 1, y1: h + 1.5 });
    }
    Police58.after(this,p,dt);
  }
  // новая машина появляется на дороге поодаль от игрока
  born(a, p) {
    const c = this.c, runs = [];
    for (const s of this.sectors.values()) for (const q of s.runs || []) q[0].k !== 4 && q[0].len > 60 && runs.push(q);
    a.r = -1;
    for (let n = 0; n < 12 && runs.length; n++) {
      const [r, i0, i1] = runs[Math.floor(Math.random() * runs.length)], i = i0 + Math.floor(Math.random() * (i1 - i0)), d = Math.hypot(c.px[i] - p.x, c.pz[i] - p.z);
      if (d < 190 || d > 480 || c.pe[i] < 25 || this.auto.some((b) => b !== a && b.r >= 0 && Math.hypot(b.car.x - c.px[i], b.car.z - c.pz[i]) < 40)) continue;
      a.r = c.roads.indexOf(r); a.d = Math.random() < 0.5 ? 1 : -1; a.s = c.ps[i]; a.v = 10;
      const w = r.k < 2 ? c.HW[r.k] - 2.7 : c.HW[r.k] * 0.52;
      Object.assign(a.car, { x: c.px[i] - c.tz[i] * a.d * w, z: c.pz[i] + c.tx[i] * a.d * w, yaw: Math.atan2(c.tx[i] * a.d, c.tz[i] * a.d), y: c.py[i] });
      return;
    }
  }
  // ---------- вся сеть тонкой лентой: видна дальше 800 м
  farRoads() {
    const c = this.c, bins = new Map();
    for (const r of c.roads) {
      if (r.k === 4) continue;
      const st = 4;
      for (let i = 0; i < r.n - 1; i += st) {
        const a = r.i0 + i, b = r.i0 + Math.min(r.n - 1, i + st), k = Math.floor((c.px[a] + 8000) / 4000) * 4 + Math.floor((c.pz[a] + 8000) / 4000), q = bins.get(k) || bins.set(k, { p: [], v: [], ix: [] }).get(k), n = q.p.length / 3, w = c.HW[r.k] + 1;
        for (const e of [a, b]) for (const s of [-1, 1]) { q.p.push(c.px[e] - c.tz[e] * w * s, c.py[e] + 0.05, c.pz[e] + c.tx[e] * w * s); q.v.push(w * s, c.ps[e], 999, r.k * 100 + c.HW[r.k]); }
        q.ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      }
    }
    for (const q of bins.values()) {
      const g = new Ce(); g.setAttribute("position", new se(q.p, 3)); g.setAttribute("pv", new se(q.v, 4)); g.setAttribute("normal", new se(q.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(q.ix); g.computeBoundingSphere();
      const m = new qt(g, this.mat.roadFar); m.renderOrder = 1; this.group.add(m);
    }
  }
  dispose() {
    WorldInteraction59.dispose(this);President58.dispose(this); Police58.dispose(this);
    this.town?.clear(1); this.folk?.dispose(); this.cab51?.dispose();
    for (const a of this.auto || []) (this.group.remove(a.car.mesh), releaseVehicle(a.car.mesh));
    for (const s of this.sectors.values()) this.freeSector(s);
    for (const n of [...this.nodes.values()]) n.g && this.drop(n);
    Tl.prototype.dispose.call(this);
    const m = this.mat;
    for (const g of [m.tree[0], m.bush[0], m.rock[0], m.houseGeo, m.houseFar, ...Object.values(this.kit || {})]) g.dispose();
    for (const t of [m.ground, m.road, m.roadFar, m.water, m.tree[1], m.bush[1], m.rock[1], m.steel, m.house, m.glow]) t.dispose();
    this.nodes.clear(); this.sectors.clear(); this.props.clear(); this.ready.length = 0; this.dead = 1;
  }
};
const bigSphere = new Ke(1, 1).boundingSphere?.constructor || (() => { const g = new Ke(1, 1); g.computeBoundingSphere(); return g.boundingSphere.constructor; })();
// Содержимое сектора строится частями: за кадр одна часть
function* bigSector(w, s) {
  const c = w.c, x0 = s.i * 1000 - 8000, z0 = s.j * 1000 - 8000, inside = (x, z) => x >= x0 && x < x0 + 1000 && z >= z0 && z < z0 + 1000, cx = x0 + 500, cz = z0 + 500, HWD = c.HW, rng = Bn(s.i * 77 + s.j * 1301 + 9);
  const runs = [];
  for (const r of c.roads) {
    let a = -1;
    for (let i = r.i0; i < r.i0 + r.n; i++) { const e = inside(c.px[i], c.pz[i]); if (e && a < 0) a = i; if ((!e || i === r.i0 + r.n - 1) && a >= 0) { const b = e ? i : i; b > a && runs.push([r, a, Math.min(b, r.i0 + r.n - 1)]); a = -1; } }
  }
  s.runs = runs;
  const inCity = (x, z) => c.info.city.some((t) => Math.abs(x - t.x) < t.w + 60 && Math.abs(z - t.z) < t.h + 60);
  const solid = (f, ...a) => s.solid.push(Solid[f](w, ...a));
  const place = (m) => { m.position.set(cx, 0, cz); s.g.add(m); return m; };
  const geom = (p, n, v, ix) => { const g = new Ce(); g.setAttribute("position", new se(p, 3)); n && g.setAttribute("normal", new se(n, 3)); v && g.setAttribute(v.length / (p.length / 3) === 4 ? "pv" : "color", new se(v, v.length / (p.length / 3))); g.setIndex(ix); g.computeBoundingSphere(); return g; };
  // полотно с обочинами; мост: плита с боками
  {
    const p = [], n = [], v = [], ix = [], ix2 = [], dk = [], dn = [], dc = [], di = [], ends = new Map();
    for (const [r, a, b] of runs) {
      if (r.k === 4) continue;
      const hw = HWD[r.k], town = w.isTown[c.pr[a]], code = (r.k + (town ? 5 : 0)) * 100 + hw, X = town ? [-hw - 3.42, -hw - 3.3, -hw - 0.05, -hw, hw, hw + 0.05, hw + 3.3, hw + 3.42] : [-hw - 3.3, -hw - 2, -hw, 0, hw, hw + 2, hw + 3.3], Y = town ? [-0.8, 0.035, 0.035, 0.035, 0.035, 0.035, 0.035, -0.8] : [-0.8, -0.03, 0.035, 0.035, 0.035, -0.03, -0.8], K = X.length, st = p.length / 3; let last = a;
      for (let i = a; i <= b; i++) {
        const br = c.pf[i] & 1, up = (c.py[Math.min(b, i + 1)] - c.py[Math.max(a, i - 1)]) / (Math.hypot(c.px[Math.min(b, i + 1)] - c.px[Math.max(a, i - 1)], c.pz[Math.min(b, i + 1)] - c.pz[Math.max(a, i - 1)]) || 1);
        for (let m = 0; m < K; m++) {
          const x = c.px[i] - c.tz[i] * X[m], z = c.pz[i] + c.tx[i] * X[m];
          let y = c.py[i];
          if (!br) { const q = c.road(c.px[i] - c.tz[i] * Lt(X[m], -hw, hw), c.pz[i] + c.tx[i] * Lt(X[m], -hw, hw)); q.d < 900 && (y = q.y); if (town && (m === 1 || m === 2 || m === 5 || m === 6)) y += 0.13 * w.curb[m > 3 ? 1 : 0][i]; if (Math.abs(X[m]) > hw + 1 && c.road(x, z).d < -0.1) y -= 0.3 + Math.max(Y[m], 0); }
          p.push(x - cx, y + Y[m], z - cz);
          const l = Math.hypot(up, 1); n.push((-up * c.tx[i]) / l, 1 / l, (-up * c.tz[i]) / l);
          v.push(X[m], c.ps[i], w.jz[i], code);
        }
        // на ровной городской улице хватает каждой второй точки, у заездов и перекрёстков остаются все
        if (i === a) last = a;
        const flatRun = town && be.tier < 2 && i < b && i - last < 2 && w.jz[i] > 12 && [i - 1, i, i + 1].every((q) => w.curb[0][q] === 1 && w.curb[1][q] === 1);
        if (i > a && !flatRun) { const e = st + (i - a) * K, e0 = st + (last - a) * K; for (let m = 0; m < K - 1; m++) ix.push(e0 + m, e0 + 1 + m, e + m, e + m, e0 + 1 + m, e + 1 + m); last = i; }
        if (i === b || (i > a && (i - a) % 3 === 0)) { const e = st + (i - a) * K, f = st + Math.max(0, Math.ceil((i - a) / 3) - 1) * 3 * K; for (const [m, o] of town ? [[1, 3], [3, 4], [4, 6]] : [[0, 2], [2, 3], [3, 4], [4, 6]]) ix2.push(f + m, f + o, e + m, e + m, f + o, e + o); }
        if (i > a && br && c.pf[i - 1] & 1) {
          // боковины, низ и опоры
          const E = (q, side, y) => [c.px[q] - c.tz[q] * side * (hw + 2.1) - cx, c.py[q] + y, c.pz[q] + c.tx[q] * side * (hw + 2.1) - cz];
          const quad = (A, B, C2, D2, N) => { const e = dk.length / 3; dk.push(...A, ...B, ...C2, ...D2); for (let t = 0; t < 4; t++) { dn.push(...N); dc.push(0.42, 0.41, 0.39); } di.push(e, e + 1, e + 2, e, e + 2, e + 3); };
          for (const sd of [-1, 1]) { quad(E(i - 1, sd, -1.5), E(i, sd, -1.5), E(i, sd, 0.95), E(i - 1, sd, 0.95), [-c.tz[i] * sd, 0, c.tx[i] * sd]); const I2 = (q, y) => [c.px[q] - c.tz[q] * sd * (hw + 1.75) - cx, c.py[q] + y, c.pz[q] + c.tx[q] * sd * (hw + 1.75) - cz]; quad(I2(i - 1, 0), I2(i, 0), I2(i, 0.95), I2(i - 1, 0.95), [c.tz[i] * sd, 0, -c.tx[i] * sd]); quad(I2(i - 1, 0.95), I2(i, 0.95), E(i, sd, 0.95), E(i - 1, sd, 0.95), [0, 1, 0]); }
          quad(E(i - 1, -1, -1.5), E(i, -1, -1.5), E(i, 1, -1.5), E(i - 1, 1, -1.5), [0, -1, 0]);
          if (i % 4 === 0) for (const sd of [-1, 1]) { const X1 = c.px[i] - c.tz[i] * sd * hw * 0.6, Z1 = c.pz[i] + c.tx[i] * sd * hw * 0.6, yb = c.ground(X1, Z1) - 1, yt = c.py[i] - 1.4; for (let t = 0; t < 8; t++) { const A = (t * Math.PI) / 4, B = A + Math.PI / 4, P = (q, y) => [X1 + Math.cos(q) * 0.9 - cx, y, Z1 + Math.sin(q) * 0.9 - cz]; quad(P(A, yb), P(A, yt), P(B, yt), P(B, yb), [Math.cos(A + 0.39), 0, Math.sin(A + 0.39)]); } }
        }
      }
      for (const [e, id] of [[a === r.i0 ? a : -1, r.ja], [b === r.i0 + r.n - 1 ? b : -1, r.jb]]) if (e >= 0 && id >= 0) { const q = ends.get(id); (!q || q[1] < hw) && ends.set(id, [e, hw]); }
    }
    // круглая площадка на перекрёстке закрывает углы
    for (const [e, hw] of ends.values()) {
      const R = hw * 1.12 + 2, st = p.length / 3;
      for (let t = 0; t <= 20; t++) {
        const A = (t / 20) * Math.PI * 2, x = c.px[e] + (t ? Math.cos(A) * R : 0), z = c.pz[e] + (t ? Math.sin(A) * R : 0), q = c.road(x, z);
        p.push(x - cx, (q.d < 900 ? q.y : c.py[e]) + 0.02, z - cz); n.push(0, 1, 0); v.push(0, 0, 0, 90);
        t && ix.push(st, st + (t % 20) + 1, st + t); t && t % 2 === 0 && ix2.push(st, st + t, st + (t === 2 ? 20 : t - 2));
      }
    }
    if (ix.length) {
      const g = geom(p, n, v, ix), m = place(new qt(g, w.mat.road)), f = new Ce();
      for (const k in g.attributes) f.setAttribute(k, g.attributes[k]);
      f.setIndex(ix2); f.boundingSphere = g.boundingSphere;
      (s.lod ||= []).push([m, g, f]); m.userData.own = 1;
      m.receiveShadow = !0; m.renderOrder = 1;
    }
    if (di.length) { const m = place(new qt(geom(dk, dn, dc, di), w.mat.steel)); m.castShadow = m.receiveShadow = !0; }
  }
  yield;
  // отбойники, столбики, фонари
  {
    const p = [], n = [], col = [], ix = [], lamps = [], pegs = [];
    const quad = (A, B, C2, D2, N, t) => { const e = p.length / 3; p.push(...A, ...B, ...C2, ...D2); for (let k = 0; k < 4; k++) { n.push(...N); col.push(t, t, t * 1.03); } ix.push(e, e + 1, e + 2, e, e + 2, e + 3); };
    for (const [r, a, b] of runs) {
      const hw = HWD[r.k];
      for (const [bit, sd] of [[2, 1], [4, -1]]) {
        const off = hw + 1.3, P = (i, y, o = 0) => [c.px[i] - c.tz[i] * sd * (off + o) - cx, c.py[i] + y, c.pz[i] + c.tx[i] * sd * (off + o) - cz];
        let from = -1;
        for (let i = a; i <= b; i++) {
          const on = i < b && c.pf[i] & bit && c.pf[i + 1] & bit;
          if (on && !(c.pf[i] & c.pf[i + 1] & 1)) {
            const N = [c.tz[i] * sd, 0, -c.tx[i] * sd];
            quad(P(i, 0.46, 0.05), P(i + 1, 0.46, 0.05), P(i + 1, 0.61), P(i, 0.61), [N[0] * 0.9, -0.4, N[2] * 0.9], 0.5);
            quad(P(i, 0.61), P(i + 1, 0.61), P(i + 1, 0.78, 0.05), P(i, 0.78, 0.05), [N[0] * 0.9, 0.4, N[2] * 0.9], 0.62);
            const A = P(i, -0.3, 0.1), T = P(i, 0.72, 0.1), dx = c.tx[i] * 0.06, dz = c.tz[i] * 0.06;
            quad([A[0] - dx, A[1], A[2] - dz], [A[0] + dx, A[1], A[2] + dz], [T[0] + dx, T[1], T[2] + dz], [T[0] - dx, T[1], T[2] - dz], N, 0.34);
          }
          if (on && from < 0) from = i;
          if (from >= 0 && (!on || i - from >= 3)) { const e = on ? i : i; if (e > from) { const A = P(from, 0), B = P(e, 0), br = c.pf[from] & 1, o = br ? 0.55 : 0.05; solid("wall", A[0] + cx - c.tz[from] * sd * o, A[2] + cz + c.tx[from] * sd * o, B[0] + cx - c.tz[e] * sd * o, B[2] + cz + c.tx[e] * sd * o, br ? 0.18 : 0.07, br ? "wall" : "rail", Math.min(A[1], B[1]) - 1, Math.max(A[1], B[1]) + 1); } from = on ? i : -1; }
        }
      }
      const town = w.isTown[c.pr[a]];
      for (let i = a; i < b; i++) {
        if (c.pf[i] & 1 || (town ? w.jz[i] < 7 || w.jz[i + 1] < 7 : c.pe[i] < hw + 9)) continue;
        if (town) { const lk = Math.ceil(c.ps[i] / 36 - 1e-6), t = (lk * 36 - c.ps[i]) / (c.ps[i + 1] - c.ps[i] || 1); if (t < 1) { const sd = lk & 1 ? -1 : 1, o = hw + 0.5, x = Wt(c.px[i], c.px[i + 1], t) - c.tz[i] * sd * o, z = Wt(c.pz[i], c.pz[i + 1], t) + c.tx[i] * sd * o, y = Wt(c.py[i], c.py[i + 1], t); lamps.push([x, y, z, Math.atan2(c.tz[i] * sd, -c.tx[i] * sd)]); solid("round", x, z, 0.12, "post", y - 2, y + 7); } }
        else if (r.k !== 4 && i % 7 === 0) for (const [bit, sd] of [[2, 1], [4, -1]]) if (!(c.pf[i] & bit)) { const o = hw + 1.5; pegs.push([c.px[i] - c.tz[i] * sd * o, c.py[i] - 0.05, c.pz[i] + c.tx[i] * sd * o, Math.atan2(c.tx[i], c.tz[i])]); }
      }
    }
    if (ix.length) { const m = place(new qt(geom(p, n, col, ix), w.mat.steel)); m.castShadow = !0; }
    const kit = (w.kit ||= (() => {
      const t = (g, hex) => { const q = new Bt(hex).toArray(); return xe(g.index ? g.toNonIndexed() : g, () => q); };
      return {
        lamp: $e([t(new Jt(0.07, 0.12, 7.4, be.tier > 1 ? 8 : 6, 1, !0).translate(0, 3.7, 0), "#3f474d"), t(new Ze(0.1, 0.1, 1.9).translate(0, 7.35, 0.9), "#3f474d"), t(new Ze(0.3, 0.1, 0.7).translate(0, 7.33, 1.7), "#30363b")].map(Li)),
        far: t(new Jt(0.09, 0.12, 7.4, 3, 1, !0).translate(0, 3.7, 0), "#3f474d"),
        bulb: t($e([new Ke(0.24, 0.6).rotateX(Math.PI / 2).translate(0, 7.25, 1.7), new Ke(0.6, 0.06).rotateY(Math.PI / 2).translate(0.125, 7.28, 1.7), new Ke(0.6, 0.06).rotateY(-Math.PI / 2).translate(-0.125, 7.28, 1.7)]), "#ffe2ae"),
        peg: $e([t(new Ze(0.1, 1.05, 0.13).translate(0, 0.5, 0), "#e8e9e4"), t(new Ze(0.11, 0.2, 0.14).translate(0, 0.82, 0), "#1d2023"), t(new Ze(0.06, 0.12, 0.16).translate(0, 0.82, 0), "#e8641f")].map(Li)),
      };
    })());
    const inst = (g, m, l, sh) => { if (!l.length) return; const f = new Fr(g, m, l.length), e = new ze(); l.forEach(([x, y, z, a], i) => { e.position.set(x - cx, y, z - cz); e.rotation.set(0, a, 0); e.updateMatrix(); f.setMatrixAt(i, e.matrix); }); f.computeBoundingSphere(); f.castShadow = sh; place(f); w.detail && 0; return f; };
    { const f = inst(kit.lamp, w.mat.steel, lamps, !0); f && ((f.userData.own = 1), (s.lod ||= []).push([f, kit.lamp, kit.far])); }
    inst(kit.bulb, w.mat.glow, lamps, !1);
    inst(kit.peg, w.mat.steel, pegs, !1);
  }
  yield;
  // дома вдоль городских улиц
  const city = c.info.city.find((t) => Math.abs(cx - t.x) < t.w + 560 && Math.abs(cz - t.z) < t.h + 560);
  if (city) {
    const list = [], TONES = [["#cfcabf", "#d8d0bd", "#c3c8ca", "#c9bfae"], ["#a5735d", "#ad7a62", "#95685a", "#b9956f"], ["#d8c49c", "#b7c0bd", "#d9b38c", "#c9d0c0", "#cfc2a6"], ["#8fa3ad", "#6f8791", "#a39a8a"], ["#d9d6cf", "#c7c9c6", "#dcd2c2"]], spots = w.sites.filter((q) => Math.hypot(q.x - cx, q.z - cz) < 820);
    let work = 0;
    for (const [r, a, b] of runs) {
      if (r.k !== 1 && r.k !== 2) continue;
      for (const sd of [1, -1]) {
        let s0 = -1e9;
        for (let i = a; i < b; i++) {
          if (c.ps[i] < s0 || c.pe[i] < HWD[r.k] + 20 || c.pf[i] & 1) continue;
          const u = c.hash(i, sd, 51), v = c.hash(i, sd, 52), mid = 1 - Math.max(Math.abs(c.px[i] - city.x) / city.w, Math.abs(c.pz[i] - city.z) / city.h), W = 15 + 15 * u, Dp = 11 + 5 * v, o = HWD[r.k] + 4.6 + Dp / 2 + (v > 0.75 ? 4 : 0), x = c.px[i] - c.tz[i] * sd * o, z = c.pz[i] + c.tx[i] * sd * o, tx = c.tx[i], tz = c.tz[i];
          s0 = c.ps[i] + W * 0.5 + 9 + 14 * v;
          if (u > 0.93) continue;
          let bad = spots.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + W * 0.6 + 6);
          for (const [e, f] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) { if (bad) break; const X = x + tx * e * W * 0.56 - tz * sd * f * Dp * 0.56, Z = z + tz * e * W * 0.56 + tx * sd * f * Dp * 0.56, q = c.road(X, Z); if (q.d < 3 || (q.i >= 0 && c.pr[q.i] !== c.pr[i] && q.d < 9)) bad = !0; }
          if (w.town?.inside(x, z)) bad = !0;
          if (bad || list.some((q) => Math.hypot(q[0] - x, q[2] - z) < (q[3] + W) * 0.56 + 1)) continue;
          const n = Math.round((city.w > 2000 ? 2 + 3 * u + 9 * Math.max(0, mid) ** 1.3 * (0.5 + v) : city.w > 1300 ? 2 + 2.6 * u + 4 * Math.max(0, mid) : 1.4 + 2.2 * u)), k = c.hash(i, sd, 54), st = n > 8 ? [0, 3, 4, 0, 3][Math.floor(k * 4.99)] : n > 5 ? [0, 4, 2, 1, 0][Math.floor(k * 4.99)] : [1, 2, 4, 1, 2][Math.floor(k * 4.99)], H = townH(st, n + 1), y = Math.min(c.ground(x - tx * W * 0.4, z - tz * W * 0.4), c.ground(x + tx * W * 0.4, z + tz * W * 0.4), c.ground(x, z));
          const A = Math.atan2(tx, tz) + (sd * Math.PI) / 2, tone = TONES[st];
          list.push([x, y - 0.1, z, W, H, Dp, A, tone[Math.floor(c.hash(i, sd, 53) * (tone.length - 0.01))], st, Math.floor(c.hash(i, sd, 55) * 239)]);
          solid("box", x, z, W / 2, Dp / 2, A, "wall", y - 4, y + H);
          if (++work % 24 === 0) yield;
        }
      }
    }
    if (list.length) {
      // стиль и номер дома лежат рядом с общей коробкой, буферы коробки общие
      const hs = new Ds(new Float32Array(list.flatMap((q) => [q[8], q[9]])), 2), own = (g) => { const q = new Ce(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setAttribute("hs", hs); g.index && q.setIndex(g.index); q.boundingSphere = g.boundingSphere; return q; }, G = own(w.mat.houseGeo), G2 = own(w.mat.houseFar);
      const f = new Fr(G, w.mat.house, list.length), e = new ze(), t = new Bt();
      list.forEach(([x, y, z, W, H, Dp, A, hex], i) => { e.position.set(x - cx, y, z - cz); e.rotation.set(0, A, 0); e.scale.set(W, H, Dp); e.updateMatrix(); f.setMatrixAt(i, e.matrix); f.setColorAt(i, t.set(hex)); });
      f.computeBoundingSphere();
      f.castShadow = f.receiveShadow = !0;
      place(f);
      (s.lod ||= []).push([f, G, G2]);
      s.own = [G, G2];
      s.houses = list.length;
    }
  }
}
// ---------- мини-карта у машины: дороги вокруг, маршрут, места. Поворачивается вместе с машиной.
function bigLocal(c, cx, cy, k, rad, yaw, thick) {
  const e = Math.sin(yaw), i = Math.cos(yaw), X = (x, z) => cx - ((x - Me().x) * i - (z - Me().z) * e) * k, Y = (x, z) => cy - ((x - Me().x) * e + (z - Me().z) * i) * k, W = ne.c, far = rad / k;
  c.lineJoin = c.lineCap = "round";
  for (const pass of [0, 1])
    for (const s of ne.sectors.values())
      for (const [r, a, b] of s.runs || []) {
        c.beginPath();
        let on = 0;
        for (let n = a; n <= b + 1; n += 3) { const j = Math.min(n, b); if (Math.abs(W.px[j] - Me().x) + Math.abs(W.pz[j] - Me().z) > far * 1.7) { on = 0; if (j === b) break; continue; } c[on ? "lineTo" : "moveTo"](X(W.px[j], W.pz[j]), Y(W.px[j], W.pz[j])); on = 1; if (j === b) break; }
        c.lineWidth = (pass ? [7, 6, 4.5, 4.5, 3][r.k] : [11, 10, 8, 8, 6][r.k]) * thick;
        c.strokeStyle = pass ? (r.k === 4 ? "#c9a56c" : r.k < 2 ? "#ffffff" : "#d5dbe0") : "#0d1315";
        c.stroke();
      }
  if (Roam.route) {
    c.beginPath();
    Roam.route.n.slice(Math.max(0, Roam.near - 1), Roam.near + 90).forEach(([x, z], n) => c[n ? "lineTo" : "moveTo"](X(x, z), Y(x, z)));
    ((c.lineWidth = 6 * thick), (c.strokeStyle = "#2f9bff"), c.stroke());
  }
  return [X, Y];
}
function bigMini(c) {
  c.clearRect(0, 0, 240, 240);
  c.save();
  (c.beginPath(), c.arc(120, 120, 118, 0, 7), (c.fillStyle = "rgba(12,17,21,.68)"), c.fill(), c.clip());
  const k = 0.3, [X, Y] = bigLocal(c, 120, 150, k, 150, Me().yaw, 1), dot = (x, y, r, col) => { ((c.fillStyle = col), (c.strokeStyle = "#0d1315"), (c.lineWidth = 3), c.beginPath(), c.arc(x, y, r, 0, 7), c.fill(), c.stroke()); };
  for (const p of ne.stops) { const x = X(p.x, p.z), y = Y(p.x, p.z); Math.hypot(x - 120, y - 120) < 112 && dot(x, y, 8, KINDS[p.kind].c); }
  for (const r of Qn.values()) r.car.left || dot(X(r.car.x, r.car.z), Y(r.car.x, r.car.z), 8, r.car.color);
  const g = I.goal33;
  if (g && g.t === -1) { let x = X(g.x, g.z) - 120, y = Y(g.x, g.z) - 120, d = Math.hypot(x, y); d > 104 && ((x *= 104 / d), (y *= 104 / d)); dot(120 + x, 120 + y, 10, "#ff3d2e"); }
  c.restore();
  // север
  { const a = Me().yaw, x = 120 + Math.sin(a) * 104, y = 120 - Math.cos(a) * 104; ((c.font = "bold 22px sans-serif"), (c.textAlign = "center"), (c.textBaseline = "middle"), (c.lineWidth = 5), (c.strokeStyle = "#0d1315"), c.strokeText("С", x, y), (c.fillStyle = "#fff"), c.fillText("С", x, y)); }
  ((c.fillStyle = "#fff"), (c.strokeStyle = "#0d1315"), (c.lineWidth = 3), c.beginPath(), c.moveTo(120, 134), c.lineTo(132, 162), c.lineTo(120, 155), c.lineTo(108, 162), c.closePath(), c.fill(), c.stroke());
}
// экран в салоне
function bigNav(c, car, w, h) {
  ((c.fillStyle = "#0b161d"), c.fillRect(0, 0, w, h));
  bigLocal(c, w / 2, h * 0.66, 0.42, 300, car.yaw, 1.1);
  ((c.fillStyle = "#fff"), c.beginPath(), c.moveTo(w / 2, h * 0.66 - 16), c.lineTo(w / 2 + 11, h * 0.66 + 12), c.lineTo(w / 2, h * 0.66 + 5), c.lineTo(w / 2 - 11, h * 0.66 + 12), c.closePath(), c.fill());
}
// ---------- большая карта: рельеф один раз, дороги линиями поверх
let bigMap = null;
function bigPaint() {
  if (bigMap) return bigMap;
  const c = BigData.core(), n = 720, m = document.createElement("canvas"), q = (m.width = m.height = n, m.getContext("2d")), im = q.createImageData(n, n), N = c.N, B = c.base, at = (x, z) => { const u = Lt(x, 0, N - 1.001), v = Lt(z, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (B[k] * (1 - a) + B[k + 1] * a) * (1 - b) + (B[k + N] * (1 - a) + B[k + N + 1] * a) * b; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (1 - (i + 0.5) / n) * (N - 1), v = (1 - (j + 0.5) / n) * (N - 1), h = at(u, v), sx = at(u - 0.7, v) - at(u + 0.7, v), sz = at(u, v - 0.7) - at(u, v + 0.7), X = u * c.D - 8000, Z = v * c.D - 8000;
    let col;
    if (h < 0.3) col = mix([44, 92, 118], [66, 124, 146], Lt(1 + h / 14, 0, 1));
    else {
      const wood = Lt(c.noise(X / 420, Z / 420, 6) * 0.9 + 0.25, 0, 1);
      col = mix(mix([118, 138, 84], [72, 102, 58], h < 480 ? wood : 0), [150, 142, 130], un(300, 620, h));
      h > 610 && (col = mix(col, [236, 241, 246], un(610, 720, h)));
      for (const t of c.info.city) if (Math.abs(X - t.x) < t.w + 40 && Math.abs(Z - t.z) < t.h + 40) col = [158, 154, 146];
      const l = Lt(0.96 + (-sx * 0.9 + sz * 0.8) * 0.011, 0.5, 1.4);
      col = col.map((v) => v * l);
    }
    const o = (j * n + i) * 4;
    for (let k = 0; k < 3; k++) im.data[o + k] = col[k];
    im.data[o + 3] = 255;
  }
  q.putImageData(im, 0, 0);
  const P = (x) => ((8000 - x) / 16000) * n;
  ((q.fillStyle = q.strokeStyle = "#427c92"), (q.lineWidth = 3.4), q.beginPath());
  c.rx.forEach((x, i) => q[i ? "lineTo" : "moveTo"](P(x), P(c.rz[i])));
  q.stroke();
  for (const l of c.lakes) (q.beginPath(), q.arc(P(l.x), P(l.z), (l.r * 1.1 * n) / 16000, 0, 7), q.fill());
  m.stops = (ne.big ? ne.stops : []).map((s) => ({ x: s.x, z: s.z, n: s.n, kind: s.kind }));
  m.full = 1;
  return ne.big ? (bigMap = m) : m;
}
function bigRoads(q, mx, my, k) {
  const c = BigData.core(), st = k > 0.12 ? 1 : k > 0.05 ? 3 : 6, near = Lt(k / 0.2, 0, 1);
  q.lineJoin = q.lineCap = "round";
  for (const pass of [0, 1])
    for (const kind of [4, 3, 2, 1, 0]) {
      if (kind === 2 && k < 0.028 && !pass) continue;
      q.beginPath();
      for (const r of c.roads) { if (r.k !== kind) continue; for (let i = 0; ; i += st) { const e = r.i0 + Math.min(i, r.n - 1); q[i ? "lineTo" : "moveTo"](mx(c.px[e]), my(c.pz[e])); if (i >= r.n - 1) break; } }
      const w = Math.max([2.6, 2, 1.3, 1.6, 1][kind], c.HW[kind] * 2 * k) + near;
      q.lineWidth = pass ? w : w + 2;
      q.strokeStyle = pass ? ["#ffd27a", "#ffffff", "#eef0f0", "#f7e3c2", "#c79f63"][kind] : "#1b2226";
      q.stroke();
    }
  ((q.textAlign = "center"), (q.textBaseline = "middle"), (q.font = "700 15px M42, sans-serif"), (q.lineWidth = 5), (q.strokeStyle = "#0b0e13d0"), (q.fillStyle = "#fff"));
  if (k < 0.16) for (const t of c.info.city) (q.strokeText(t.n, mx(t.x), my(t.z)), q.fillText(t.n, mx(t.x), my(t.z)));
}
