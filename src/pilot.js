// ---------- Водитель 47: вид газа, педаль с силой, P R N D, ручник, круиз, ограничитель, парковка, осмотр пальцем.
const Pilot = (() => {
  let press = null, ga = 0, sel = "D", cruise = 0, park = 0, held = 0, armed = 0, look = 0, lookId = null, lookX = 0, lookBack = 0, foot = 0, open = 0, rear = 0, cut = 0;
  const KMH = 1 / 3.6, LIM = [0, 60, 90, 120], free = () => !!I?.tour,
    // 0 сам, 1 педаль, 2 педаль с силой, 3 помощник
    mode = () => (free() ? Zt.gasc : Zt.gas), pedal = () => mode() > 0, lever = () => pedal() && !Zt.td && Zt.rev === 1 && !Ot && I?.gm !== 4, ORDER = "PRND";
  const pressures=new Map();
  const strip = W("#prnd"), say = (t) => jn(t, 1.4);
  function reset(all) { pressures.clear();press=null;ga=foot=0;lookId=null;look=lookBack=cruise=armed=0;lift();if(all){sel="D";park=held=0;}paint(); }
  function paint() {
    strip.hidden = !lever() || Zt.gb === 1;
    strip.classList.toggle("open", open > 0 || !F || Math.abs(F.vf) < 3.4);
    for (const b of strip.children) b.setAttribute("aria-pressed", String(b.textContent === sel));
    W("#hbk").hidden = !(!Zt.td && ti);
    W("#sp").classList.toggle("cr", !!cruise);
    pe("#crs47", cruise ? "круиз " + Math.round(cruise * 3.6) : park ? "парковка" : "");
    const q = W("#qk47");
    q.hidden = !free();
    const [a, c, p, l] = q.children;
    a.textContent = pedal() ? "Газ: педаль" : "Газ: сам";
    c.textContent = cruise ? "Круиз: выкл." : "Круиз"; c.setAttribute("aria-pressed", String(!!cruise));
    p.setAttribute("aria-pressed", String(!!park));
    l.textContent = Zt.lim ? "До " + LIM[Zt.lim] + " км/ч" : "Без предела";
  }
  function shift(k) {
    if (!F || k === sel) return;
    if ((k === "R" && F.vf > 1.5) || (k === "D" && F.vf < -1.5) || (k === "P" && Math.abs(F.vf) > 1.5)) return say("Сначала остановись");
    sel = k; cruise = 0; held = k === "P" ? 1 : 0;
    ms.tap?.(); navigator.vibrate?.(12); paint();
  }
  // рычаг: на ходу видна только выбранная буква, касание раскрывает остальные
  function lever48(b) {
    if (!b) return;
    if (!strip.classList.contains("open") && b.textContent === sel) { open = 2.6; return paint(); }
    shift(b.textContent); open = Math.min(open, 0.5);
  }
  // шаг передачи: «+» и «−», клавиши, геймпад. В автомате двигает P R N D, в ручном R, N, 1…5
  function gear(d) {
    if (!F) return;
    if (!lever()) return void (F.wantG = d);
    if (Zt.gb !== 1) return shift(ORDER[Lt(ORDER.indexOf(sel) + d, 0, 3)]);
    if (sel === "D" && (d > 0 || (F.gear || 1) > 1)) return void (F.wantG = d);
    shift("RND"[Lt("RND".indexOf(sel) + d, 0, 2)]);
  }
  const label = () => (!lever() ? (F.vf < -0.6 ? "R" : String(F.gear || 1)) : sel !== "D" ? sel : Zt.gb === 1 ? String(F.gear || 1) : "D" + (F.gear || 1));
  function setCruise(on) { cruise = on && F && F.vf > 20 * KMH ? F.vf : 0; if (on && !cruise) say("Круиз работает от 20 км/ч"); paint(); }
  W("#sp").addEventListener("click", () => free() && en === "race" && setCruise(!cruise));
  { const [a, c, p, l] = W("#qk47").children;
    a.onclick = () => { Zt.gasc = Zt.gasc ? 0 : Zt.gasw || 1; reset(1); fe(); js(); paint(); };
    c.onclick = () => setCruise(!cruise);
    p.onclick = () => { park = park ? 0 : 1; cruise = 0; paint(); };
    l.onclick = () => { Zt.lim = (Zt.lim + 1) % 4; fe(); paint(); }; }
  // сила нажатия: где палец на педали
  function force(ev) {
    if (mode() !== 2) return;
    const r = W("#gs").getBoundingClientRect(), v = Di ? (ev.clientX - r.left) / r.width : (r.bottom - ev.clientY) / r.height;
    if(!r.width||!r.height)return;
    pressures.set(ev.pointerId,Lt((v-0.06)/0.84,0,1));pressure();
  }
  function pressure(){press=pressures.size?Math.max(...pressures.values()):null;W("#gs").style.setProperty("--v",((press??0)*100).toFixed(0)+"%");}
  const lift = () => { pressures.clear();pressure(); };
  function release(id){pressures.delete(id);pressure();if(id===lookId){lookId=null;lookBack=.9;}}
  // до ближайшей преграды по ходу, метры
  function ahead() {
    const s = Math.sin(F.yaw), c = Math.cos(F.yaw);
    for (let d = 3; d < 26; d += 1) if (Solid.inside(ne, F.x + s * d, F.z + c * d, 0.9)) return d - 2.4;
    return 99;
  }
  function apply(t, n, gas, pad) {
    const m = mode(), up = [1.5, 3.4, 30][Zt.gs], K = t;
    // нога давит на тормоз за четверть секунды, а не мгновенно
    foot = K.b ? Math.min(1, Math.max(foot, 0.3) + n * 3.2) : 0;
    K.ba = K.b ? (pad?.b || [0.5, 0.75, 1][Zt.bs] * foot) : 1;
    K.ga = 1; K.nu = K.rev = 0; K.rv = 0; K.nr = 0; K.hold = 0; K.pk = 0;
    K.hb = Jr("k") ? 1 : 0;
    if (Zt.td || Ot || !free() && !pedal()) return;
    let want = m === 2 && press !== null ? Math.pow(press, [1.7, 1.25, 0.9][Zt.gs]) : pad?.g ? pad.g : gas ? 1 : 0;
    const v = F.vf;
    if (m === 3 && free()) {
      // помощник: тронься сам, дальше он держит скорость и тормозит перед преградой
      if (gas) armed = 1;
      if (K.b || K.hb) armed = 0;
      if (armed && !gas) {
        const d = ahead(), top = Math.min((LIM[Zt.lim] || 50) * KMH * (1 - 0.45 * Math.abs(F.st)), Math.sqrt(Math.max(0, d - 1.5) * 11));
        want = Lt((top - v) * 0.35, 0, 0.75);
        if (v > top + 1.6 || d < 2) ((K.b = 1), (K.ba = Lt((v - top) * 0.16, 0.25, 1)), (K.nr = 1));
      }
    }
    if (cruise) { if (K.b || K.hb || sel !== "D") setCruise(0); else if (!want) want = Lt((cruise - v) * 0.4 + 0.12, 0, 1); }
    if (free() && Zt.lim && m !== 3) { const L = LIM[Zt.lim] * KMH; want *= Lt((L - v) * 0.6, 0, 1); }
    if (park) { K.pk = 1; want *= Lt((10 * KMH - Math.abs(v)) * 0.9, 0, 0.5); }
    // Газ и тормоз остаются независимыми жестами, но тормоз имеет приоритет тяги.
    // Особенно важно в R: физика заднего хода иначе ускоряла машину при торможении.
    if(K.b||K.hb){want=0;K.g=K.n=0;}
    ga = want > ga ? Math.min(want, ga + n * up) : want;
    if (m === 0 && !want) return void paintSoon(n);
    K.g = ga > 0.02 || K.n ? 1 : 0;
    K.ga = K.n ? 1 : Math.max(0.02, ga);
    if (lever()) {
      K.nr = 1;
      if (sel === "R" && K.g) ((K.rv = 1), (K.g = 0), (K.n = 0));
      if (sel === "N" || sel === "P") ((K.nu = 1), (K.rev = ga), (K.g = K.n = 0));
      // держит машину после остановки, пока снова не нажат газ
      if ((K.b || K.hb) && Math.abs(v) < 0.5) held = Zt.ha || K.hb || K.b ? 1 : 0;
      if (K.g || K.rv) held = 0;
      else if (!Zt.ha && !K.b && !K.hb && sel !== "P") held = 0;
      K.hold = held || sel === "P" ? 1 : 0;
    }
    paintSoon(n);
  }
  let pt = 0;
  const paintSoon = (n) => { (open = Math.max(0, open - n)); (pt -= n) < 0 && ((pt = 0.25), strip.hidden || strip.classList.toggle("open", open > 0 || Math.abs(F.vf) < 3.4), pe("#crs47", cruise ? "круиз " + Math.round(cruise * 3.6) : park ? "парковка" : "")); };
  // осмотр: палец по свободному месту справа поворачивает камеру
  addEventListener("pointermove", (ev) => { if (ev.pointerId !== lookId) return; const x = um(ev); look = Lt(look - (x - lookX) * [0.0045, 0.0075, 0.012][Zt.cs], -3.1, 3.1); lookX = x; lookBack = 0; });
  // Очистка при системном жесте, сворачивании приложения, потере захвата и меню.
  for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) addEventListener(k, (ev) => release(ev.pointerId));
  document.addEventListener("visibilitychange", () => { if(document.hidden)cancelDrive59(); });
  return {
    mode, pedal, lever, apply, force, release, reset, paint, shift,
    sticky: (id) => mode() === 2 && gs.get(id) === "g",
    grab(ev) { if (en !== "race" || lookId !== null || !F) return; lookId = ev.pointerId; lookX = um(ev); },
    lever48, gear, label,
    // удержал «назад»: камера впереди машины и смотрит назад; кадр меняется сразу
    back: () => { const b = !!Jr("w") || !!(!Ot && $u()?.buttons[11]?.pressed); b !== !!rear && ((rear = b ? 1 : 0), (cut = 1)); return b; },
    jump: () => { const c = cut; cut = 0; return c; },
    home() { sel = "D"; held = cruise = 0; paint(); },
    look(n) { if (this.back()) return Math.PI; if (lookId === null && look) { if ((lookBack -= n) < 0) { look *= Math.exp(-5 * n); Math.abs(look) < 0.01 && (look = 0); } } return look; },
    get state() { return { foot, sel, cruise, park, held, ga, press, look }; },
  };
})();
window.__pilot = Pilot;
