// ---------- «Курьеры перевала»: заказы на дорогах открытого мира.
// Ход заказа хранится в H.job (один игрок) или в I.job46 (комната), история и рекорды в H.jobs.
const Orders = (() => {
  // места регионов и длина дорог между ними: считано по дорожной сети игры (test/orders_table.mjs).
  // Строка длин: нижний треугольник таблицы 11×11, последние два места: выезды в соседние регионы (x=490 и x=-490).
  const MAP = [[[[0,0],[105,-8],[9,101],[-185,14],[-9,-121],[-124,-397],[219,-45],[116,276],[-222,225]],[112,108,162,198,310,231,128,177,236,244,493,542,601,609,365,242,130,292,439,304,669,338,390,230,461,466,831,516,459,511,352,467,588,850,641,372,530,418,580,728,593,957,289,805,929,507,619,538,309,554,692,749,768,495,1037]],[[[0,0],[186,-15],[-2,191],[-185,14],[-6,-200],[-110,270],[137,-220],[173,171],[-103,110]],[198,203,305,198,396,287,213,299,416,308,357,459,154,305,570,583,431,722,678,370,876,378,280,180,467,579,334,697,343,449,144,146,454,160,823,324,507,309,599,705,603,754,458,574,744,507,705,592,309,617,610,936,772,451,1014]],[[[0,0],[170,0],[39,179],[-123,10],[-10,-149],[-45,-230],[-219,300],[303,141],[-238,-33]],[181,194,256,132,313,253,159,257,353,216,310,407,504,364,151,510,691,528,430,646,794,448,267,457,580,521,671,958,277,458,398,145,362,509,440,725,521,340,596,653,594,744,1031,299,798,643,824,765,512,728,669,807,1092,367,1165]],[[[0,0],[177,-15],[10,127],[-163,13],[-15,-186],[176,-161],[-332,73],[264,159],[-286,-246]],[188,135,241,174,362,228,198,286,333,275,393,220,461,474,199,395,584,447,222,497,696,508,319,545,681,605,539,903,570,668,622,396,432,568,384,987,522,333,574,695,619,553,917,381,1001,533,721,585,359,634,834,188,1041,522,1054]],[[[0,0],[89,-7],[10,135],[-189,-4],[-6,-79],[-109,54],[282,191],[-292,-270],[243,-316]],[95,144,179,201,296,264,84,132,228,214,249,344,229,118,297,460,365,543,661,495,709,552,600,686,425,468,536,963,544,517,688,669,460,752,636,809,642,547,726,843,678,891,667,1146,483,520,615,585,324,514,436,980,424,970,1162]],[[[0,0],[158,8],[7,89],[-130,9],[-13,-180],[171,-300],[-165,252],[317,205],[-326,-156]],[169,95,191,138,306,174,192,276,287,245,513,598,608,563,322,412,505,317,491,604,925,479,320,484,617,596,918,753,443,611,476,305,550,668,684,922,524,365,529,662,641,962,842,367,967,578,746,612,440,685,940,810,1057,271,1102]]];
  const road = (t, a, b) => (a === b ? 0 : (a < b && ([a, b] = [b, a]), MAP[t][1][(a * (a - 1)) / 2 + b]));
  const CITY = { bake: [21, 36, "Пекарня"], hotel: [-21, -36, "Гостиница"] };
  const P = (t, i, a, n) => ({ t, i, a, n });
  const BASE = [
    { id: "m1", name: "Утренний рейс", cargo: "Свежая выпечка", pay: 400, rule: "Без спешки. Синяя линия ведёт по дороге.", st: [P(0, "bake", "load", "Пекарня"), P(0, 6, "drop", "Кафе на заправке"), P(0, "hotel", "drop", "Гостиница")] },
    { id: "f1", name: "Хрупкий груз", cargo: "Детали мотора", pay: 500, care: 400, rule: "Сильные удары снижают премию.", st: [P(0, 0, "load", "Склад у депо"), P(1, 7, "drop", "Мастерская")] },
    { id: "n1", name: "Ночная смена", cargo: "Ночная почта", pay: 600, fast: 400, rule: "Чем быстрее, тем больше премия.", st: [P(4, 0, "load", "Депо"), P(4, 5, "pass", "Посёлок Тихий Бор"), P(4, 6, "pass", "Заправка"), P(4, 8, "drop", "Смотровая")] },
  ];
  const ACT = { load: "Погрузка", drop: "Сдача", pass: "Отметка" };
  const S = (H.jobs = H.jobs && typeof H.jobs === "object" ? H.jobs : {});
  S.paid && typeof S.paid === "object" || (S.paid = {});
  S.best && typeof S.best === "object" || (S.best = {});
  S.n = Math.max(0, S.n | 0);
  const firstDone = () => BASE.filter((o) => S.paid[o.id]).length, paint = () => firstDone() >= 3;
  const ring = (a, b) => { const n = Fe.length, f = (b - a + n) % n; return f <= n - f ? f : f - n; };
  // длина маршрута по дорогам с учётом переездов между регионами
  function leg(p, q) {
    const a = typeof p.i === "string" ? 5 : p.i, b = typeof q.i === "string" ? 5 : q.i, h = ring(p.t, q.t), town = (a !== p.i ? 100 : 0) + (b !== q.i ? 100 : 0);
    if (!h) return a === b ? 90 : road(p.t, a, b) + town;
    const s = Math.sign(h), out = s > 0 ? 9 : 10, inn = s > 0 ? 10 : 9;
    let d = road(p.t, a, out) + road(q.t, inn, b) + town, t = p.t;
    for (let k = 1; k < Math.abs(h); k++) ((t = (t + s + Fe.length) % Fe.length), (d += road(t, 9, 10)));
    return d;
  }
  const length = (o) => (o.len ||= o.st.slice(1).reduce((s, q, i) => s + leg(o.st[i], q), 0));
  const par = (o) => length(o) / 14 + o.st.length * 7;
  const day = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
  // заказы дня: одинаковые у всех друзей, меняются каждый день
  const GOODS = ["Мёд с гор", "Лекарства", "Почта", "Фрукты", "Книги", "Ковры", "Запчасти", "Сыр", "Посуда", "Саженцы"];
  const placeName = (t, i) => ["Депо", "Западный пост", "Южный пост", "Восточный пост", "Северный пост", t ? "Посёлок " + TOWNS[t] : "Кавказ-Сити", "Заправка", "Мастерская", "Смотровая"][i];
  function daily(d = day()) {
    const out = [];
    for (let k = 0; k < 3; k++) {
      const r = Bn(d * 7 + k * 131), pick = (n) => Math.floor(r() * n), t = pick(Fe.length), dir = r() < 0.5 ? 1 : -1, far = (n) => (t + dir * n + Fe.length) % Fe.length;
      const places = [0, 1, 2, 3, 4, 6, 7, 8].sort(() => r() - 0.5), q = places.slice(0, 4), cargo = GOODS[pick(GOODS.length)];
      const at = (tt, i, a) => P(tt, i, a, placeName(tt, i));
      const o = [
        { name: "Срочная доставка", fast: 300, rule: "Премия за время.", st: [at(t, q[0], "load"), at(t, q[1], "drop"), at(t, q[2], "drop")] },
        { name: "Бережная доставка", care: 350, rule: "Береги груз от ударов.", st: [at(t, q[0], "load"), at(t, q[3], "pass"), at(far(1), q[1], "drop")] },
        { name: "Дальний рейс", care: 400, fast: 400, need: 8, rule: "Через два перевала: и быстро, и бережно.", st: [at(t, q[0], "load"), at(far(1), q[1], "pass"), at(far(2), q[2], "drop")] },
      ][k];
      o.id = "d" + d + "-" + k;
      o.cargo = cargo;
      o.daily = 1;
      o.pay = Math.round((200 + length(o) * 0.16) / 10) * 10;
      out.push(o);
    }
    return out;
  }
  // забываем оплаченные заказы прошлых дней, чтобы память не росла
  for (const k in S.paid) if (k[0] === "d" && +k.slice(1, 9) < day() - 1) (delete S.paid[k], delete S.best[k]);
  const find = (id) => {
    const o = BASE.find((q) => q.id === id);
    if (o || !/^d\d{8}-[0-2]$/.test(id || "")) return o;
    return daily(+id.slice(1, 9))[+id.slice(10)];
  };
  const okJob = (j) => j && typeof j === "object" && find(j.id) && Number.isInteger(j.s) && j.s >= 0 && j.s < find(j.id).st.length && Number.isFinite(j.c) && Number.isFinite(j.t);
  okJob(H.job) || delete H.job;
  const clock = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  const km = (m) => (m < 950 ? Math.round(m / 10) * 10 + " м" : (m / 1000).toFixed(1).replace(".", ",") + " км");
  const job = () => (I?.online ? I.job46 : H.job) || null;

  // ---------- место остановки: площадка у входа, а не центр здания
  function spot(p) {
    if (p.t === ne.T.id && ne.stops) {
      const city = ne.city44, c = CITY[p.i];
      const at = (s, x, z) => { const ca = Math.cos(s.a), sa = Math.sin(s.a); return [s.x + ca * x + sa * z, s.z - sa * x + ca * z]; };
      if (c) return city ? at(city, c[0], c[1]) : null;
      const s = ne.stops[p.i];
      if (!s) return null;
      if (!s.site) return [s.x, s.z];
      return s.site.city ? at(s.site, 0, 66) : at(s.site, 0, s.kind === "v" ? s.site.r + 7 : 11);
    }
    return MAP[p.t][0][typeof p.i === "string" ? 5 : p.i];
  }

  // ---------- круг на земле и ящики рядом
  const mark = new qe(), ringMat = new hn({
    transparent: !0, depthWrite: !1, side: Ge, polygonOffset: !0, polygonOffsetFactor: -4, polygonOffsetUnits: -10, uniforms: { t: be.t, k: { value: 0 } },
    vertexShader: "varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 u;uniform float t,k;void main(){float r=length(u),a=atan(u.x,u.y)/6.28318+.5;float e=smoothstep(.86,.89,r)*(1.-smoothstep(.96,.99,r)),p=smoothstep(.68,.7,r)*(1.-smoothstep(.8,.82,r))*step(a,k);
float d=step(.5,fract(a*12.+t*.08));float f=(1.-smoothstep(.0,1.,r))*.1;gl_FragColor=vec4(mix(vec3(1.),vec3(.95,.05,.08),p),max(max(e*(.35+.6*d),p),f));
#include <colorspace_fragment>
}`,
  });
  const disk = new qt(new Ke(11, 11, 10, 10).rotateX(-Math.PI / 2), ringMat), beam = new qt(new Jt(0.5, 0.5, 26, 12, 1, !0), new Mn({ color: 0xffffff, transparent: !0, opacity: 0.16, depthWrite: !1, fog: !1 })), crates = new qe();
  disk.renderOrder = 2;
  beam.position.y = 13;
  {
    const wood = new ye({ color: 0x8a6a45, roughness: 0.85 }), band = new ye({ color: 0x2b3036, roughness: 0.6 });
    for (const [x, y, z, s, a] of [[0, 0, 0, 0.9, 0.1], [1.05, 0, 0.15, 0.8, -0.25], [0.45, 0.9, 0.05, 0.7, 0.4]]) {
      const g = new qe(), b = new qt(new Ze(s, s, s), wood);
      b.castShadow = !0;
      g.add(b);
      for (const k of [-0.32, 0.32]) g.add(new qt(new Ze(s * 1.02, s * 0.09, s * 1.02).translate(0, k * s, 0), band));
      g.position.set(x, y + s / 2, z);
      g.rotation.y = a;
      crates.add(g);
    }
  }
  mark.add(disk, beam, crates);
  mark.visible = !1;
  te.add(mark);
  let placed = null;
  function put(p, x, z) {
    const key = p.t + ":" + x.toFixed(1) + ":" + z.toFixed(1) + p.a;
    if (placed !== key) {
      placed = key;
      const q = disk.geometry.attributes.position, y0 = ne.h(x, z);
      for (let i = 0; i < q.count; i++) q.setY(i, ne.h(x + q.getX(i), z + q.getZ(i)) - y0 + 0.07);
      q.needsUpdate = !0;
      disk.geometry.computeBoundingSphere();
      mark.position.set(x, y0, z);
      const g = Roam.net(ne), [i] = Roam.closest(g, x, z), dx = x - g.X[i], dz = z - g.Z[i], L = Math.hypot(dx, dz), ux = L > 1 ? dx / L : 0.8, uz = L > 1 ? dz / L : 0.6;
      crates.position.set(ux * 6.3, ne.h(x + ux * 6.3, z + uz * 6.3) - y0, uz * 6.3);
      crates.visible = p.a !== "pass";
    }
  }

  // ---------- ход заказа
  const box = W("#job46"), txt = box.querySelector("b"), sub = box.querySelector("span"), bar = box.querySelector("i"), hold = W("#jhold");
  let px = 0, pz = 0, live = 0, drawT = 0, saveT = 0, stop = 0, was = null;
  const keep = () => { I?.online || fe(); };
  function goal(p) {
    const q = spot(p);
    if (!q) return;
    Roam.goal({ t: p.t, x: q[0], z: q[1], n: ACT[p.a] + ": " + p.n, job: 1 });
  }
  function step(dt) {
    const j = job(), o = j && find(j.id);
    if (!o) return off();
    const p = o.st[j.s], here = p.t === I.track, q = spot(p);
    // удар виден по резкой потере скорости
    const hit = Math.hypot(F.vx - px, F.vz - pz);
    (px = F.vx), (pz = F.vz);
    if (live && j.s > 0 && hit > 2.2 && hit < 60) {
      const a = j.c;
      j.c = Math.max(0, j.c - (hit - 2) * (o.care ? 3.2 : 1.6));
      if (a - j.c > 3) (jn("Груз: " + Math.round(j.c) + "%", 1.4), Team.say());
    }
    live = 1;
    j.s > 0 && (j.t += dt);
    if (was !== j.id + j.s + I.track) ((was = j.id + j.s + I.track), (j.w = 0), goal(p));
    else if (!I.goal33) goal(p);
    mark.visible = here && !!q;
    let d = 1e9;
    if (here && q) (put(p, ...q), (d = Math.hypot(F.x - q[0], F.z - q[1])));
    const inz = d < 5.6, slow = Math.abs(F.vf) < 1.2;
    inz || ((I.hold46 = 0), (j.w = 0));
    if (inz && p.a === "pass") done(j, o, p);
    else if (inz && slow) { j.w = (j.w || 0) + dt; if (j.w >= 2) done(j, o, p); }
    else if (inz) j.w = 0;
    ringMat.uniforms.k.value = Math.min(1, (j.w || 0) / 2);
    (saveT -= dt) < 0 && ((saveT = 4), keep());
    if ((drawT -= dt) < 0) {
      drawT = 0.12;
      box.hidden = !1;
      pe("#job46 b", `${o.name} · ${j.s + 1} из ${o.st.length}`);
      pe("#job46 span", [j.s > 0 && o.care ? "Груз " + Math.round(j.c) + "%" : "", j.s > 0 ? clock(j.t) + (o.fast ? " из " + clock(par(o)) : "") : o.cargo, Team.line()].filter(Boolean).join(" · "));
      bar.style.width = (o.care && j.s > 0 ? j.c : ((j.s + (j.w || 0) / 2) / o.st.length) * 100) + "%";
      bar.className = o.care && j.s > 0 && j.c < 50 ? "low" : "";
      hold.hidden = !(inz && p.a !== "pass");
      const label = I.hold46 || slow ? ACT[p.a] + " " + Math.round(Math.min(1, (j.w || 0) / 2) * 100) + "%" : "Остановиться";
      hold.textContent !== label && (hold.textContent = label);
    }
  }
  hold.onclick = () => { I && (I.hold46 = I.hold46 ? 0 : 1); };
  function off() {
    if (!box.hidden) box.hidden = hold.hidden = !0;
    mark.visible = !1;
    live = 0;
    was = null;
    I && (I.hold46 = 0);
    I?.goal33?.job && Roam.goal(null);
  }
  function done(j, o, p) {
    I.hold46 = j.w = 0;
    ms.tap?.();
    navigator.vibrate?.(30);
    if (++j.s < o.st.length) {
      jn(p.a === "load" ? "Груз в машине" : p.a === "pass" ? "Отметка есть" : "Сдано", 1.8);
      Roam.save();
      keep();
      Team.say();
      return;
    }
    // заказ выполнен: одна запись, одна награда
    const best = S.best[o.id], first = !S.paid[o.id], rec = !best || j.t < best, unlocked = paint();
    const care = o.care ? Math.round((o.care * j.c) / 100) : 0, k = par(o), fast = o.fast ? Math.round(o.fast * Lt((k * 1.6 - j.t) / (k * 0.6), 0, 1)) : 0;
    const mates = Team.finished(j.run), team = first && mates ? Math.round(o.pay * 0.25) : 0, big = first ? Math.round((o.pay + care + fast) * ((Qe[F.id].cargo || 1) - 1)) : 0, sum = first ? o.pay + care + fast + team + big : 0;
    S.paid[o.id] = 1;
    S.n++;
    rec && (S.best[o.id] = +j.t.toFixed(1));
    H.pts += sum;
    I.online ? (I.job46 = null) : delete H.job;
    fe();
    Team.end(j, o, first && !mates);
    off();
    Roam.save();
    result(o, j, { first, rec, best, care, fast, team, big, sum, fresh: !unlocked && paint() });
  }
  function result(o, j, r) {
    const el = W("#jend"), list = el.querySelector("ul");
    pe("#jend h2", o.name + ": сдано");
    list.replaceChildren();
    const row = (a, b) => { const li = ee("li"); li.append(ee("span", "", a), ee("b", "", b)); list.append(li); };
    if (r.first) {
      row("Доставка", "+" + rub51(o.pay));
      r.big && row("Большой кузов", "+" + rub51(r.big));
      o.care && row("Сохранность груза " + Math.round(j.c) + "%", "+" + rub51(r.care));
      o.fast && row("Премия за время", "+" + rub51(r.fast));
      r.team && row("Ехали вместе", "+" + rub51(r.team));
      row("Заработано", "+" + rub51(r.sum));
    } else row("Награда за этот заказ уже получена", "");
    row("Время", clock(j.t) + (r.rec ? (r.best ? " · новый рекорд" : "") : " · рекорд " + clock(r.best)));
    r.fresh && row("Открыта краска «Перевал»", "Гараж → Покраска");
    el.hidden = !1;
    I.hold46 = 1;
  }
  const shut = () => { W("#jend").hidden = !0; I && (I.hold46 = 0); };
  W("#jgo").onclick = shut;
  W("#jnext").onclick = () => { shut(); show(1); };

  // ---------- начало
  function begin(o, run) {
    const j = { id: o.id, s: 0, c: 100, t: 0, run };
    if (I?.online) { I.job46 = j; was = null; Roam.plan(); return; }
    H.job = j;
    fe();
    shut();
    Ql();
    if (!ys(H.car)) H.car = H.own[0];
    heavy(() => {
      const p = o.st[0], keepV = H.roam?.v, keepK = H.roam?.k;
      if (en === "race") Ku();
      Qs({ tour: !0, track: p.t, gm: 0, laps: 1 });
      // ставим машину на дорогу за 70–90 метров до погрузки, носом к ней
      const g = Roam.net(ne), q = spot(p), end = Roam.closest(g, ...q)[0];
      let b = -1, D = 1e9;
      for (let i = 0; i < g.X.length; i++) { const e = Math.abs(Math.hypot(g.X[i] - q[0], g.Z[i] - q[1]) - (ne.city44 && typeof p.i === "string" ? 95 : 70)); if (e < D && e < 30 && g.E[i].length === 2) { const way = Roam.path(g, i, end); if (way && way.length > 4 && way.length < 90) ((D = e), (b = i)); } if (D < 1) break; }
      let x, z, a;
      if (b < 0) ((x = g.X[end]), (z = g.Z[end]), (a = F.yaw));
      else { const way = Roam.path(g, b, end), k = way[Math.min(3, way.length - 1)]; ((x = g.X[b]), (z = g.Z[b]), (a = Math.atan2(g.X[k] - x, g.Z[k] - z))); }
      Roam.begin({ t: p.t, x, z, a, v: keepV, k: keepK });
      was = null;
      jn(o.name, 2);
    });
  }
  const resume = () => { shut(); const t = H.roam?.t; Ql(); heavy(() => { en === "race" && Ku(); Qs({ tour: !0, gm: 0, laps: 1, track: t }); Roam.begin(); }); };
  function cancel() { if (I?.online) { Team.drop(); I.job46 = null; } else (delete H.job, fe()); I && off(); show(1); }

  // ---------- список заказов
  const pane = W("#orders"), grid = pane.querySelector(".og");
  function card(o) {
    const c = ee("article"), j = job(), on = j?.id === o.id, paid = S.paid[o.id], lock = (o.daily && firstDone() < 3) || (o.need && S.n < o.need);
    c.append(ee("h3", "", o.name), ee("p", "oc", o.cargo + " · " + km(length(o)) + " по дорогам"));
    const ol = ee("ol");
    let t = -1;
    for (const p of o.st) { const li = ee("li", p.a, p.n); p.t !== t && li.append(ee("small", "", Fe[p.t].name)); t = p.t; ol.append(li); }
    c.append(ol, ee("p", "or", o.rule));
    const f = ee("div", "of"), pay = ee("span"), b = ee("button", lock ? "" : "go", "");
    pay.append(ee("b", "", paid ? "Награда получена" : "до " + rub51(o.pay + (o.care || 0) + (o.fast || 0))), ee("small", "", S.best[o.id] ? "рекорд " + clock(S.best[o.id]) : paid ? "" : o.fast ? "норма " + clock(par(o)) : ""));
    b.type = "button";
    b.textContent = lock ? (o.need && firstDone() >= 3 ? `После ${o.need} доставок (${S.n})` : "После трёх первых заказов") : on ? "Продолжить" : I?.online ? "Предложить друзьям" : paid ? "На рекорд" : "Взять заказ";
    b.disabled = !!lock;
    b.onclick = () => { pane.hidden = !0; if (I?.online) return on ? 0 : Team.ask(o); on ? (en === "race" ? 0 : resume()) : begin(o); };
    f.append(pay, b);
    if (on) { c.classList.add("on"); const x = ee("button", "", "Отменить"); x.type = "button"; x.onclick = cancel; f.append(x); }
    c.append(f);
    return c;
  }
  function show(on) {
    pane.hidden = !on;
    if (!on) return;
    pe("#osum", (paint() ? "Краска «Перевал» открыта" : `Первые заказы: ${firstDone()} из 3. Награда: краска «Перевал»`) + " · доставок " + S.n);
    grid.replaceChildren(...BASE.map(card), ...daily().map(card));
    grid.scrollLeft = 0;
  }
  W("#ord46").onclick = () => show(1);
  W("#obk").onclick = () => show(0);
  W("#omap").onclick = () => { Roam.close(); show(1); };

  // ---------- вместе: сообщения "o" в комнате свободной поездки. Старые версии их не знают и просто пропускают.
  const Team = (() => {
    let mates = new Map(), offer = null, wait = null;
    const run = () => I?.job46?.run, call = W("#jcall"), name = (id) => Qn.get(id)?.car?.name || Dt?.p.get(id)?.nm || "Друг";
    const send = (m) => I?.online && I.tour && ce.send("o", m);
    const hide = () => { offer = null; call.hidden = !0; };
    return {
      ask(o) { const r = ce.id.slice(0, 4) + Math.floor(performance.now()).toString(36); mates = new Map(); begin(o, r); send({ k: "ask", id: o.id, run: r }); jn("Заказ предложен друзьям", 2); },
      net(from, m) {
        if (!I?.online || !I.tour || !m || typeof m !== "object" || typeof m.run !== "string" || !/^[\w-]{1,20}$/.test(m.run)) return;
        if (m.k === "ask" && find(m.id) && !I.job46) {
          offer = { id: m.id, run: m.run, from };
          call.querySelector("span").textContent = name(from) + " зовёт: " + find(m.id).name;
          call.hidden = !1;
        } else if (m.k === "st" && Number.isInteger(m.s) && m.s >= 0 && m.s < 12) {
          if (m.run === run() || wait?.run === m.run) mates.set(from, { s: m.s, c: Lt(+m.c || 0, 0, 100) | 0, end: !!m.end });
          // друг доехал позже: доплата за совместную поездку один раз
          if (m.end && wait?.run === m.run) { H.pts += wait.sum; fe(); jn(name(from) + " доехал · +" + rub51(wait.sum) + " за колонну", 2.6); wait = null; }
          if (m.hey && m.run === run()) this.say();
        } else if (m.k === "no") mates.delete(from);
      },
      yes() { const q = offer; hide(); if (q && I?.online && !I.job46) { mates = new Map(); begin(find(q.id), q.run); send({ k: "st", run: q.run, s: 0, c: 100, hey: 1 }); } },
      hide,
      say() { const j = I?.job46; j && send({ k: "st", run: j.run, s: j.s, c: Math.round(j.c) }); },
      drop() { const j = I?.job46; j && send({ k: "no", run: j.run }); },
      end(j, o, later) { if (!I.online) return; send({ k: "st", run: j.run, s: o.st.length - 1, c: Math.round(j.c), end: 1 }); wait = later && S.paid[o.id] ? { run: j.run, sum: Math.round(o.pay * 0.25) } : null; },
      finished: (r) => !!r && [...mates.values()].some((m) => m.end),
      line: () => (I?.online ? [...mates].slice(0, 3).map(([id, m]) => name(id) + (m.end ? " ✓" : " " + (m.s + 1))).join(", ") : ""),
    };
  })();
  W("#jyes").onclick = () => Team.yes();
  W("#jno").onclick = () => Team.hide();
  return { step, off, show, begin, find, daily, spot, par, length, paint, Team, get open() { return !pane.hidden; }, shut, BASE, job };
})();
window.__orders = Orders;
