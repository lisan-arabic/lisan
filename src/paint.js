// ---------- Малярная: любой цвет кузова, дисков, суппортов и кожи, вид краски. Хранится в H.pt по машинам.
const Spray = (() => {
  H.pt && typeof H.pt === "object" ? 0 : (H.pt = {});
  const KIND = [["Глянец", 0], ["Металлик", 1], ["Сатин", 2], ["Мат", 3], ["Хром", 4], ["Хамелеон", 5], ["Перевал", 6]],
    AIM = [["b", "Кузов"], ["r", "Диски"], ["c", "Суппорты"], ["s", "Кожа салона"]], BASE = { b: "#b3140c", r: "#16171a", c: "#c8281c", s: "#2a2a2c" };
  let aim = "b", open = 0, hsv = [0, 1, 0.7];
  const get = (car, k) => H.pt[car]?.[k], hex = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, "0"); }; return "#" + f(5) + f(3) + f(1); },
    toHsv = (x) => { const n = parseInt(x.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), d = M - Math.min(r, g, b); return [d ? ((M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) / 6 : 0, M ? d / M : 0, M]; };
  function coat(m, col, kind, phys) {
    m.color.set(col);
    const set = (r, me, cc, cr = 0.03) => ((m.roughness = r), (m.metalness = me), "clearcoat" in m && ((m.clearcoat = cc), (m.clearcoatRoughness = cr)));
    "iridescence" in m && (m.iridescence = 0);
    if (kind === 1) (set(0.32, 0.62, 1), m.color.multiplyScalar(1.1));
    else if (kind === 2) set(0.46, 0.45, 0.12, 0.45);
    else if (kind === 3) set(0.8, 0.06, 0.002);
    else if (kind === 4) (set(0.045, 1, 0.3), m.color.lerp(new Bt("#ffffff"), 0.34));
    else if (kind === 5) { set(0.2, 0.75, 1); if (phys && "iridescence" in m) ((m.iridescence = 1), (m.iridescenceIOR = 2.1), (m.iridescenceThicknessRange = [240, 640])); else m.color.offsetHSL(0.07, 0.15, 0.04); }
    else if (kind === 6) { m.color.lerp(new Bt("#14060a"), 0.55); set(0.14, 0.92, 1, 0.01); if (phys && "iridescence" in m) ((m.iridescence = 1), (m.iridescenceIOR = 1.45), (m.iridescenceThicknessRange = [420, 420])); else m.color.multiplyScalar(1.5); }
    else (set(0.26, 0.05, 1), m.color.multiplyScalar(0.92));
    m.needsUpdate = !0;
  }
  // машина уже построена: перекрасить её материалы
  function apply(mesh, car) {
    const p = H.pt[car], u = mesh?.userData;
    if (!p || !u) return;
    p.b && u.paint && (coat(u.paint, p.b, p.bk ?? 0, 1), u.own && (u.own.mk = p.bk === 3 ? 0.12 : 1));
    const M = u.heroM;
    if (!M) return;
    if (u.tint) { const c = new Bt(); p.r && u.tint('rim', c.set(p.r)); p.c && u.tint('caliper', c.set(p.c)); p.s && u.tint('leather', c.set(p.s), 0.5); }
    p.r && coat(M.rim, p.r, p.rk ?? 1);
    p.c && coat(M.caliper, p.c, p.ck ?? 0);
    p.s && (M.leather.color.set(p.s).multiplyScalar(17), M.leather && M.soft);
  }
  const box = W("#paint37"), q = (s) => box.querySelector(s);
  function draw() {
    const hero = !!Nn?.userData.heroM;
    if (!hero) aim = "b";
    q(".aims").hidden = !hero;
    [...q(".aims").children].forEach((b, i) => b.setAttribute("aria-pressed", String(AIM[i][0] === aim)));
    const kind = get(H.car, aim + "k") ?? (aim === "r" ? 1 : 0);
    q(".kinds").hidden = aim === "s";
    [...q(".kinds").children].forEach((b, i) => b.setAttribute("aria-pressed", String(!!get(H.car, aim) && i === kind)));
    q(".sv").style.setProperty("--h", hex(hsv[0], 1, 1));
    const d = q(".sv i");
    ((d.style.left = hsv[1] * 100 + "%"), (d.style.top = (1 - hsv[2]) * 100 + "%"), (d.style.background = hex(...hsv)), (q(".hue").value = Math.round(hsv[0] * 360)));
  }
  const start = () => ((hsv = toHsv(get(H.car, aim) || (aim === "b" ? Xr[H.color] : BASE[aim]))), draw());
  function put(k, v) {
    if (trying) return;
    const p = (H.pt[H.car] ||= {});
    p[k] = v;
    fe();
    apply(Nn, H.car);
    draw();
  }
  let late = 0;
  const live = () => { clearTimeout(late); const p = (H.pt[H.car] ||= {}); p[aim] = hex(...hsv); apply(Nn, H.car); draw(); late = setTimeout(fe, 300); };
  for (const [k, n] of AIM) { const b = ee("button", 0, n); b.onclick = () => ((aim = k), start()); q(".aims").append(b); }
  for (const [n, k] of KIND) { const b = ee("button", 0, n); b.onclick = () => { if (k === 6 && !Orders.paint()) return jn("Откроется за три первых заказа", 2); get(H.car, aim) || ((H.pt[H.car] ||= {})[aim] = hex(...hsv)); put(aim + "k", k); }; q(".kinds").append(b); }
  const sv = q(".sv"), pick = (e) => { const r = sv.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (Di) ((x = (e.clientY - r.top) / r.height), (y = 1 - (e.clientX - r.left) / r.width)); ((hsv[1] = Lt(x, 0, 1)), (hsv[2] = 1 - Lt(y, 0, 1)), live()); };
  sv.onpointerdown = (e) => (sv.setPointerCapture(e.pointerId), pick(e));
  sv.onpointermove = (e) => e.buttons && pick(e);
  q(".hue").oninput = (e) => ((hsv[0] = e.target.value / 360), hsv[1] < 0.03 && (hsv[1] = 0.8), hsv[2] < 0.05 && (hsv[2] = 0.6), live());
  q(".back37").onclick = () => show(0);
  q(".stock").onclick = () => { const p = H.pt[H.car]; if (p) { delete p[aim]; delete p[aim + "k"]; Object.keys(p).length || delete H.pt[H.car]; } fe(); const a = Lu; Gi(); Lu = a; start(); };
  function show(on) { open = on; box.hidden = !on; document.body.classList.toggle("spray", !!on); on && start(); }
  // кнопка «все цвета» рядом с готовыми
  const b = ee("button"); b.type = "button"; b.className = "any"; b.setAttribute("aria-label", "Любой цвет и вид краски"); b.onclick = () => show(!open); b.append(ee("i"), "Покраска"); W("#quickPaint").prepend(b);
  W("#spr38").onclick = () => { W("#gar").click(); show(1); };
  return { apply, show, clear(car) { const p = H.pt[car]; p && (delete p.b, delete p.bk); } };
})();
window.__spray = Spray;
