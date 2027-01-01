// ---------- Оформление 42: разделы гаража внизу и точки на самой машине
const Ui42 = (() => {
  const bar = ee("div"), body = document.body, tabs = [["‹ Назад", "x"], ["Осмотр", "l"], ["Производительность", 0], ["Двигатель", 1], ["Кузов", 2], ["Внешний вид", 3], ["Покраска", "p"], ["Салон", "s"]];
  bar.id = "bar42"; bar.hidden = !0; bar.setAttribute("role", "tablist");
  let cur = "l";
  const mark = () => [...bar.children].forEach((b, i) => b.setAttribute("aria-pressed", String(tabs[i][1] === cur))),
    go = (k) => {
      if (k === "x") return W("#garage .back").click();
      if (k === "p") return Spray.show(1);
      if (k === "s") return W("#inside29").click();
      cur = k;
      body.classList.toggle("look42", k === "l");
      k === "l" || Ae("#gtb button")[k].click();
      mark();
    };
  for (const [n, k] of tabs) { const b = ee("button", 0, n); b.type = "button"; b.onclick = () => go(k); bar.append(b); }
  W("#app").append(bar);
  // точки: дверь, капот, багажник, фары, двигатель, колесо, стекло
  const box = W("#heroTools"), extra = [["Диски", 3], ["Стёкла", 3]].map(([n, k]) => { const b = ee("button", 0, n); b.type = "button"; b.dataset.h = ""; b.onclick = () => go(k); box.append(b); return b; }),
    v = new D(), all = [...box.children];
  const spots = (u) => { const q = Hero.pivots(H.car); if (!q) return null; const w = u.wheels.find((a) => a.s > 0 && a.z > 0)?.h.position; return [[q.doorL[0] + 0.06, q.doorL[1] + 0.02, q.doorL[2] - 0.75], [0, q.hood[1] + 0.05, q.hood[2] + 0.55], [0, q.hatch[1] + 0.06, q.hatch[2] - 0.35], null, null, [w.x + 0.1, w.y, w.z], [q.doorL[0] - 0.22, q.doorL[1] + 0.42, q.doorL[2] - 0.7]]; };
  function frame() {
    const on = en === "menu" && !W("#garage").hidden && fn / Ve > 1.15;
    if (bar.hidden === on) { bar.hidden = !on; on ? go("l") : body.classList.remove("look42"); }
    if (!on || cur !== "l" || box.hidden || !Nn) return;
    const p = spots(Nn.userData);
    if (!p) return;
    Nn.updateMatrixWorld(); Xt.updateMatrixWorld();
    const cx = Xt.position;
    all.forEach((b, i) => {
      if (!p[i]) { b.style.transform = `translate(${fn - 150}px,${Ve * 0.34 + (i - 3) * 50}px)`; return; }
      v.set(...p[i]);
      // сторона машины, которую видно
      if (i === 0 || i > 4) { const a = v.clone().applyMatrix4(Nn.matrixWorld).distanceTo(cx); v.x *= -1; const c = v.clone().applyMatrix4(Nn.matrixWorld).distanceTo(cx); a < c && (v.x *= -1); }
      v.applyMatrix4(Nn.matrixWorld).project(Xt);
      b.style.transform = `translate(${((v.x + 1) / 2) * fn}px,${((1 - v.y) / 2) * Ve}px)`;
    });
  }
  return { frame, get wide() { return body.classList.contains("look42"); } };
})();
