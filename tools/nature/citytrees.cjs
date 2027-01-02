// Лист городских деревьев: сверху четыре дерева целиком, снизу четыре ветки с листвой. Всё из отдельных листьев.
// node citytrees.cjs <куда.webp> [просмотр.jpg]
const fs = require('fs'), path = require('path'), nc = require(process.env.CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
const { CITY_TREES, cityTree, crownLight } = new Function(fs.readFileSync(path.join(__dirname, '../../src/trees.js'), 'utf8') + ';return{CITY_TREES,cityTree,crownLight}')();
const S = 512, K = 3, N = S * K;
// цвет листа: тёмный и светлый; форма: длина, ширина
const LEAF = [{ a: [.050, .105, .022], b: [.135, .215, .050], l: .125, w: .8, n: 2300 }, { a: [.060, .110, .024], b: [.165, .225, .055], l: .14, w: .95, n: 2300 }, { a: [.085, .135, .035], b: [.200, .255, .075], l: .11, w: .72, n: 2300 }, { a: [.045, .095, .026], b: [.120, .195, .055], l: .125, w: .85, n: 2300 }];
function raster() {
  const col = new Float32Array(N * N * 3), zb = new Float32Array(N * N).fill(-1e9);
  const tri = (A, B, C, c) => { const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(N - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(N - 1, Math.ceil(Math.max(A[1], B[1], C[1]))), d = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(d) < 1e-6) return; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x + .5 - A[0]) * (C[1] - A[1]) - (y + .5 - A[1]) * (C[0] - A[0])) / d, v = ((B[0] - A[0]) * (y + .5 - A[1]) - (B[1] - A[1]) * (x + .5 - A[0])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const z = A[2] + u * (B[2] - A[2]) + v * (C[2] - A[2]), e = y * N + x; if (z > zb[e]) { zb[e] = z; col[e * 3] = c[0]; col[e * 3 + 1] = c[1]; col[e * 3 + 2] = c[2]; } } };
  const done = () => { const out = new Float32Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let n = 0, r = [0, 0, 0]; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const e = (y * K + j) * N + x * K + i; if (zb[e] > -1e8) { n++; for (let q = 0; q < 3; q++) r[q] += col[e * 3 + q]; } } const o = (y * S + x) * 4; if (n) for (let q = 0; q < 3; q++) out[o + q] = r[q] / n; out[o + 3] = n / (K * K); }
    // цвет растекается под прозрачные края, иначе светлая кайма
    for (let it = 0; it < 24; it++) { const c2 = out.slice(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; if (out[o] + out[o + 1] > 0) continue; let n = 0, r = [0, 0, 0]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const e = (Y * S + X) * 4; if (out[e] + out[e + 1] > 0) { n++; for (let q = 0; q < 3; q++) r[q] += out[e + q]; } } if (n) for (let q = 0; q < 3; q++) c2[o + q] = r[q] / n; } out.set(c2); }
    return out; };
  return { tri, done };
}
const hs = (x, y, z) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return q - Math.floor(q); }, no = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), L = (p, q, t) => p + (q - p) * t; return L(L(L(hs(X, Y, Z), hs(X + 1, Y, Z), a), L(hs(X, Y + 1, Z), hs(X + 1, Y + 1, Z), a), b), L(L(hs(X, Y, Z + 1), hs(X + 1, Y, Z + 1), a), L(hs(X, Y + 1, Z + 1), hs(X + 1, Y + 1, Z + 1), a), b), c); };
const mul = (v, k) => v.map((q) => q * k), add = (a, b) => a.map((q, i) => q + b[i]), norm = (v) => mul(v, 1 / (Math.hypot(...v) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// лист: ромб со сгибом по жилке
function leaf(R, pr, P, dir, nrm, L, c) { const s = norm(cross(dir, nrm)), w = L.w * L.l * .5, tip = add(P, mul(dir, L.l)), m = add(P, mul(dir, L.l * .42)), a = add(add(m, mul(s, w)), mul(nrm, w * .35)), b = add(add(m, mul(s, -w)), mul(nrm, w * .35)); R.tri(pr(P), pr(a), pr(tip), c); R.tri(pr(P), pr(tip), pr(b), mul(c, .8)); }
function limb(R, pr, A, B, ra, rb, c) { const d = norm(add(B, mul(A, -1))), s = [d[1], -d[0], 0], l = Math.hypot(...s) || 1, q = 6; for (let i = 0; i < q; i++) { const u = (i / q) * 2 - 1, v = ((i + 1) / q) * 2 - 1, k = .55 + .45 * Math.sqrt(1 - ((u + v) / 2) ** 2) + .1 * u, e = (P, r, t) => [P[0] + (s[0] / l) * r * t, P[1] + (s[1] / l) * r * t, P[2] + r * .5]; R.tri(pr(e(A, ra, u)), pr(e(B, rb, u)), pr(e(B, rb, v)), mul(c, k)); R.tri(pr(e(A, ra, u)), pr(e(B, rb, v)), pr(e(A, ra, v)), mul(c, k)); } }
const out = nc.createCanvas(S * 4, S * 2), g = out.getContext('2d'), img = g.createImageData(S * 4, S * 2);
const put = (o, X, Y) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (y * S + x) * 4, b = ((Y + y) * S * 4 + X + x) * 4; for (let q = 0; q < 3; q++) img.data[b + q] = Math.min(255, Math.pow(Math.max(0, o[a + q]) * 2.2, 1 / 2.2) * 255); img.data[b + 3] = o[a + 3] * 255; } };
for (let k = 0; k < 4; k++) {
  const t = cityTree(k), L = LEAF[k], { q, rnd } = t, sc = N / (q.H * 1.02), rs = () => rnd() * 2 - 1, ball = () => { for (;;) { const v = [rs(), rs(), rs()], d = Math.hypot(...v); if (d < 1 && d > .1) return mul(v, 1 / d); } };
  { const R = raster(), pr = (P) => [N / 2 + P[0] * sc, N - P[1] * sc, P[2]];
    for (const [A, B, ra, rb, tr] of t.limbs) { const c = k === 2 && !tr ? [.16, .12, .09] : q.bark; if (k === 2 && tr) for (let i = 0; i < 9; i++) { const P = add(mul(A, 1 - i / 9), mul(B, i / 9)), Q = add(mul(A, 1 - (i + 1) / 9), mul(B, (i + 1) / 9)); limb(R, pr, P, Q, ra, ra, rnd() < .25 ? [.05, .05, .045] : c); } else limb(R, pr, A, B, ra, rb, c); }
    for (const [x, y, z, r] of t.lumps) for (let i = 0; i < L.n * (r / q.r) ** 2; i++) { const v = ball(), d = r * (.3 + 1.0 * Math.sqrt(rnd())), P = [x + v[0] * d, y + v[1] * d * .86, z + v[2] * d]; if (no(P[0] * 1.5 + 9, P[1] * 1.5, P[2] * 1.5 + 5) * .65 + no(P[0] * 3.7, P[1] * 3.7 + 7, P[2] * 3.7) * .35 < .22 + .42 * (d / r - .3)) continue; const dir = norm([v[0] + rs() * .8, v[1] * .5 - (k === 2 ? .9 : .25) + rs() * .5, v[2] + rs() * .8]), n = norm([v[0] * .6 + rs() * .5, 1, v[2] * .6 + rs() * .5]), ao = crownLight(t, ...P) * (.55 + .45 * (d / r) ** 2) * (.8 + .25 * v[1]), m = rnd() ** 1.4; leaf(R, pr, P, dir, n, L, mul(L.a.map((a, j) => a + (L.b[j] - a) * m), ao)); }
    put(R.done(), k * S, 0); }
  { const R = raster(), W = 2, sc2 = N / W, pr = (P) => [N / 2 + P[0] * sc2, N / 2 - P[1] * sc2, P[2]]; // ветка 2 × 2 м
    const tw = []; for (let i = 0; i < 9; i++) { const a = i * 2.4 + rnd(), l = .5 + .36 * rnd(); tw.push([[0, 0, 0], [Math.cos(a) * l, Math.sin(a) * l * .9, rs() * .25]]); limb(R, pr, ...tw[i], .012, .005, mul(k === 2 ? [.16, .12, .09] : q.bark, .8)); }
    for (let i = 0; i < 800; i++) { const [, B] = tw[i % 9], e = .2 + .85 * Math.sqrt(rnd()), P = [B[0] * e + rs() * .17, B[1] * e + rs() * .17, B[2] * e + rs() * .2]; if (Math.hypot(P[0], P[1]) > .93 || no(P[0] * 5 + 3, P[1] * 5 + k * 9, 1) < .29) continue; const o = norm([P[0], P[1], .001]), m = rnd() ** 1.3, d = Math.hypot(P[0], P[1]); leaf(R, pr, P, norm([o[0] + rs() * .9, o[1] + rs() * .9 - (k === 2 ? .7 : .2), rs() * .4]), norm([rs() * .6, rs() * .6, 1]), L, mul(L.a.map((a, j) => a + (L.b[j] - a) * m), .78 + .3 * d)); }
    put(R.done(), k * S, S); }
}
g.putImageData(img, 0, 0);
const small = nc.createCanvas(S * 4, S * 2); small.getContext('2d').drawImage(out, 0, 0);
fs.writeFileSync(process.argv[2], out.toBuffer('image/webp', 82));
if (process.argv[3]) { const v = nc.createCanvas(1400, 700), c = v.getContext('2d'); c.fillStyle = '#9fb2c2'; c.fillRect(0, 0, 1400, 700); c.drawImage(out, 0, 0, 1400, 700); fs.writeFileSync(process.argv[3], v.toBuffer('image/jpeg', 90)); }
console.log(fs.statSync(process.argv[2]).size >> 10, 'КБ');
