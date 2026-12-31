import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# --- чёткость
p.r('''      be.tier
        ? new dl({
            color: t,''','''      be.tier || !s
        ? new dl({
            color: t,''')
p.r('[1.5, 1.75, 2][Ee]','2')
p.r('[1250000, 2100000, 3800000][Ee]','[2400000, 2700000, 3800000][Ee]')
p.r('[1.25, 1.5, 2][Ee]','[1.75, 1.75, 2][Ee]',2)
p.r('''function yi() {
''','''// В меню и гараже одна машина, поэтому там полная чёткость экрана.
let menuCut = 1,
  half = 0;
const wantPx = () =>
  en === "race"
    ? ui
    : Math.max(
        1.5,
        Math.min(
          devicePixelRatio || 1,
          3,
          Math.sqrt(4200000 / Math.max(1, innerWidth * innerHeight)),
        ) * menuCut,
      );
function yi() {
''')
p.r('    he.setPixelRatio(ui),','    he.setPixelRatio((pxNow = wantPx())),')
p.r('(Qu.uniforms.k.value = Ve * ui * 0.75)','(Qu.uniforms.k.value = Ve * pxNow * 0.75)')
p.r('let menuCut = 1,','let pxNow = 0,\n  menuCut = 1,')
p.r('  let t = Wp ? Math.max(0, Math.min(0.25,','  pxNow !== wantPx() && yi();\n  let t = Wp ? Math.max(0, Math.min(0.25,')
p.r('  if (ti && Wp && en === "race" && n - Wp < 9.5) return;','  if (ti && Wp && en === "race" && n - Wp < (half ? 28 : 9.5)) return;')
p.r('''      W("#fps").hidden || pe("#fps", Math.round(Yr) + " \\u043A/\\u0441"),''','''      W("#fps").hidden ||
        pe(
          "#fps",
          Math.round(Yr) + " \\u043A/\\u0441 \\xB7 " + pxNow.toFixed(2) + " \\xB7 " + Ee + (half ? "\\xBD" : ""),
        ),
      en === "race" ||
        document.hidden ||
        window.__noadapt ||
        !rotationEnabled ||
        (Yr < 19
          ? ++menuSlow > 4 && menuCut > 0.6 && ((menuCut -= 0.15), (menuSlow = 0))
          : (menuSlow = 0)),''')
p.r('  half = 0;\n','  menuSlow = 0,\n  half = 0;\n')
p.r('''    if (Yr < 50) {
''','''    if (half) return;
    else if (Yr < 50) {
''')
p.r('let e = Ee ? 1.15 : Yr < 28 ? 0.7 : 0.95;','let e = Math.min(so(), 1.3);')
p.r('(H.aq = Ee - 1), fe(), Yr < 30 && Bm(Ee - 1));','(H.aq = Ee - 1), fe(), Yr < 30 && Bm(Ee - 1)),\n        // Лучше ровные 30 кадров, чем рваные 40 или мутная картинка.\n        ui <= e + 0.05 && Yr < 42 && ++halfN > 3 && (half = 1);')
p.r('  menuSlow = 0,\n','  menuSlow = 0,\n  halfN = 0,\n')
p.r('''  waitBox.hidden = !1;
  he.setRenderTarget(Ee > 1''','''  waitBox.hidden = !1;
  half = halfN = 0;
  he.setRenderTarget(Ee > 1''')
# порядок рисования: небо и земля после машин, закрытые точки не считаются
p.r('qs.frustumCulled = !1;','qs.frustumCulled = !1;\nqs.renderOrder = 9;')
p.r('((et.receiveShadow = !0),\n            r.add(et),','((et.receiveShadow = !0),\n            (et.renderOrder = 1),\n            r.add(et),')
# --- друзья
p.r('''        this.lbc?.(t.slice(this.lb.length), e);
        return;
      }
''','''        this.lbc?.(t.slice(this.lb.length), e);
        return;
      }
      for (const [prefix, cb] of this.ears)
        if (t.startsWith(prefix)) return void cb(t.slice(prefix.length), e);
''')
p.r('''        (this.seen = new Map()),
        (this.on''','''        (this.seen = new Map()),
        (this.ears = new Map()),
        (this.on''')
p.r('''    lbSend(t, e) {''','''    // Подписка вне комнаты: ящик игрока и поиск по нику.
    hear(prefix, cb) {
      (this.start(), this.ears.set(prefix, cb), this.c.forEach((i) => i.sub(prefix + "#")));
    }
    deaf(prefix) {
      this.ears.delete(prefix) && this.c?.forEach((i) => i.uns(prefix + "#"));
    }
    post(t, e, keep) {
      this.c?.forEach((i) => i.pub(t, e == null ? "" : JSON.stringify(e), keep));
    }
    lbSend(t, e) {''')
p.r('''ce.st = (n) => {
  (''','''ce.st = (n) => {
  n && Pals.up();
  (''')
p.r('''    W("#oe").textContent = ""));
};''','''    W("#oe").textContent = ""),
    Pals.open());
};''') if '''    W("#oe").textContent = ""));
};''' in p.t else p.r('''    (W("#oe").textContent = ""));
};''','''    (W("#oe").textContent = ""),
    Pals.open());
};''')
p.r('    vs());\n}\nW("#mk").onclick','    Pals.draw(),\n    vs());\n}\nW("#mk").onclick')
p.r('addEventListener("pagehide", () => {\n','''// ---------- Друзья по нику.
// Почта игрока: u/<код>/<от кого>/<что>. Заявки хранятся на сервере, пока друг не зайдёт.
const Pals = (() => {
  const ROOT = "perevalgo/v5/",
    isPid = (x) => /^[A-Z0-9]{10}$/.test(x || ""),
    key = (n) => xs(n).normalize("NFKC").toLowerCase().replaceAll("ё", "е").replace(/\\s+/g, "_"),
    named = () => !!H.name,
    tag = (pid) => "#" + pid.slice(0, 3),
    seen = new Map(),
    found = new Map();
  let asks = new Map(),
    looking = null,
    lookT = 0,
    note = "",
    ready = 0,
    invite = null,
    lastInvite = 0;
  H.pals = (Array.isArray(H.pals) ? H.pals : [])
    .filter((f) => f && isPid(f.i) && f.i !== H.pid)
    .slice(0, 50)
    .map((f) => ({ i: f.i, n: xs(f.n), ok: f.ok ? 1 : 0 }));
  H.find = H.find === 0 ? 0 : 1;
  const pal = (i) => H.pals.find((f) => f.i === i),
    mail = (to, what, body, keep) =>
      ce.post(ROOT + "u/" + to + "/" + H.pid + "/" + what, body, keep),
    clear = (from, what) => ce.post(ROOT + "u/" + H.pid + "/" + from + "/" + what, null, !0),
    me = () => ({ n: xs(H.name), c: H.car, r: Math.round(rating(wu(Qe[H.car], to(H.car)))) }),
    busy = () => (en === "race" ? 1 : 0),
    online = (i) => performance.now() - (seen.get(i)?.t ?? -1e9) < 22e3;
  function card() {
    const k = named() && H.find ? key(H.name) : "";
    if (H.nkey && H.nkey !== k) ce.post(ROOT + "n/" + H.nkey + "/" + H.pid, null, !0);
    k && ce.post(ROOT + "n/" + k + "/" + H.pid, me(), !0);
    H.nkey !== k && ce.ok && ((H.nkey = k), fe());
  }
  function letter(path, e) {
    const [from, what] = path.split("/");
    if (!isPid(from) || from === H.pid || !e || typeof e !== "object") return;
    const f = pal(from);
    if (what === "f") {
      clear(from, "f");
      if (f) ((f.ok = 1), (f.n = xs(e.n)), mail(from, "y", me(), !0));
      else if (asks.size < 20) asks.set(from, xs(e.n));
      (fe(), badge(), draw());
    } else if (what === "y") {
      clear(from, "y");
      f && ((f.ok = 1), (f.n = xs(e.n)), fe(), mail(from, "p", 1), draw());
    } else if (!f || !f.ok) return;
    else if (what === "p") mail(from, "o", { ...me(), b: busy() });
    else if (what === "o") {
      seen.set(from, { t: performance.now(), b: e.b ? 1 : 0 });
      f.n = xs(e.n);
      draw();
    } else if (what === "i" && /^[A-Z0-9]{5}$/.test(e.code || "")) {
      if (en !== "menu" || (Dt && !Dt.pub) || performance.now() - lastInvite < 1500) return;
      lastInvite = performance.now();
      invite = e.code;
      W("#inw").textContent = f.n + " зовёт в гонку!";
      W("#inv").hidden = !1;
    }
  }
  function up() {
    if (!ready) return;
    (card(), ping());
  }
  function start() {
    if (ready) return;
    ready = 1;
    ce.hear(ROOT + "u/" + H.pid + "/", letter);
    ce.ok && up();
  }
  const ping = () => H.pals.forEach((f) => f.ok ? mail(f.i, "p", { t: 1 }) : mail(f.i, "f", me(), !0));
  const showing = () => !W("#online").hidden || (!W("#lobby").hidden && Dt && !Dt.pub);
  let beat = 0;
  setInterval(() => {
    if (!ready || document.hidden || !showing()) return;
    if (beat++ % 4 == 0) H.pals.forEach((f) => f.ok && mail(f.i, "p", { t: 1 }));
    draw();
  }, 2000);
  function add(i, n) {
    if (!pal(i)) {
      if (H.pals.length >= 50) return void ((note = "В списке уже 50 друзей."), draw());
      H.pals.push({ i, n, ok: 0 });
    }
    mail(i, "f", me(), !0);
    (fe(), draw());
  }
  function accept(i) {
    const n = asks.get(i);
    asks.delete(i);
    const f = pal(i);
    f ? (f.ok = 1) : H.pals.push({ i, n, ok: 1 });
    (mail(i, "y", me(), !0), mail(i, "p", { t: 1 }), fe(), badge(), draw());
  }
  function drop(i) {
    H.pals = H.pals.filter((f) => f.i !== i);
    (ce.post(ROOT + "u/" + i + "/" + H.pid + "/f", null, !0), fe(), draw());
  }
  function call(i, button) {
    if (!Dt || Dt.pub) nc(Vs(5), !0);
    const code = Dt.code,
      send = () => Dt?.code === code && mail(i, "i", { code });
    (send(), setTimeout(send, 2500));
    called.set(i, performance.now());
    draw();
  }
  const called = new Map();
  function search() {
    const q = W("#fnq").value.trim();
    if (!named()) return void ((note = "Сначала впиши свой ник выше, чтобы друг понял, кто его зовёт."), draw());
    if (q.length < 2) return void ((note = "Впиши ник друга, хотя бы 2 буквы."), draw());
    looking && ce.deaf(looking);
    found.clear();
    note = "Ищу…";
    looking = ROOT + "n/" + key(q) + "/";
    ce.hear(looking, (i, e) => {
      if (!isPid(i) || i === H.pid || !e || typeof e !== "object" || found.size > 11) return;
      found.set(i, { n: xs(e.n), c: Jn(e.c, Qe.length - 1) ? e.c : 0 });
      note = "";
      draw();
    });
    clearTimeout(lookT);
    lookT = setTimeout(() => {
      found.size ||
        ((note = ce.ok
          ? "Такого ника нет. Друг должен один раз зайти в раздел «Онлайн» и вписать этот ник."
          : "Нет связи с сервером. Проверь интернет или VPN."),
        draw());
    }, 5000);
    draw();
  }
  const row = (name, sub, dot, ...buttons) => {
    const li = ee("li"),
      t = ee("span", "who", name);
    t.append(ee("small", 0, sub));
    li.append(ee("i", dot), t, ...buttons);
    return li;
  };
  const btn = (text, f, cls = "") => {
    const b = ee("button", cls, text);
    b.onclick = f;
    return b;
  };
  let last = "";
  function draw() {
    const rows = [],
      sig = [];
    const push = (id, make) => (sig.push(id), rows.push(make));
    const lobby = !W("#lobby").hidden;
    if (!lobby)
      for (const [i, n] of asks)
        push("a" + i + n, () =>
          row(n, "хочет дружить " + tag(i), "ask", btn("Принять", () => accept(i), "y"), btn("Нет", () => (asks.delete(i), badge(), draw()))),
        );
    const list = [...H.pals].sort((a, b) => online(b.i) - online(a.i) || b.ok - a.ok);
    for (const f of list) {
      const on = online(f.i),
        b = seen.get(f.i)?.b,
        inRoom = performance.now() - (called.get(f.i) ?? -1e9) < 8000;
      if (lobby && !on) continue;
      const sub = !f.ok ? "заявка отправлена" : on ? (b ? "сейчас в гонке" : "в сети") : "не в сети";
      push([f.i, f.n, sub, inRoom].join(), () =>
        row(f.n, sub, on ? (b ? "race" : "on") : "",
          ...(f.ok && on && !b ? [btn(inRoom ? "Позвал" : "Позвать", () => call(f.i), inRoom ? "" : "y")] : []),
          ...(lobby ? [] : [btn("×", (e) => {
            const t = e.currentTarget;
            t.dataset.sure ? drop(f.i) : ((t.dataset.sure = 1), (t.textContent = "Удалить?"));
          }, "x")]),
        ),
      );
    }
    const s = sig.join("|") + lobby;
    if (s !== last) {
      last = s;
      W(lobby ? "#lfr" : "#frl").replaceChildren(...rows.map((f) => f()));
    }
    W("#lfh").hidden = !(lobby && rows.length);
    lobby && !Dt?.pub ? 0 : W("#lfr").replaceChildren();
    W("#frh").hidden = !!(H.pals.length || asks.size);
    pe("#fnn", note);
    const fs2 = [...found].map(([i, f]) => i + f.n + (pal(i) ? 1 : 0)).join("|");
    if (fs2 !== lastFound) {
      lastFound = fs2;
      W("#fnl").replaceChildren(
        ...[...found].map(([i, f]) =>
          row(f.n, Qe[f.c].name + " " + tag(i), "", pal(i) ? ee("em", 0, "добавлен") : btn("Добавить", () => add(i, f.n), "y")),
        ),
      );
    }
    W("#fvis").textContent = H.find ? "Меня можно найти по нику: да" : "Меня можно найти по нику: нет";
  }
  let lastFound = "";
  const badge = () => W("#on").classList.toggle("dot", asks.size > 0);
  W("#fnb").onclick = search;
  W("#fnq").onkeydown = (e) => e.key === "Enter" && search();
  W("#nm").addEventListener("change", () => (card(), draw()));
  W("#fvis").onclick = () => ((H.find = H.find ? 0 : 1), fe(), card(), draw());
  W("#iny").onclick = () => {
    W("#inv").hidden = !0;
    const code = invite;
    if (!code || en !== "menu") return;
    (Ql(), ys(H.car) || ((H.car = Math.max(...H.own)), fe(), Gi(), ln()));
    nc(code, !1);
  };
  W("#inn").onclick = () => (W("#inv").hidden = !0);
  // Есть ник и друзья: тихо подключаемся из меню, чтобы приглашения доходили.
  setTimeout(() => named() && H.pals.length && start(), 3000);
  return {
    up,
    draw,
    open() {
      (start(), (last = ""), (lastFound = "?"), draw(), ping());
    },
    get asks() {
      return asks;
    },
  };
})();
window.__pals = Pals;
addEventListener("pagehide", () => {
''')
p.save()
f='src/layout.html';s=open(f).read()
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('<label for="nm">Как тебя зовут в игре</label>','<label for="nm">Твой ник в игре</label>')
r('placeholder="Имя"></div>','placeholder="Ник"></div>')
r('<label for="cdi">Или войди по коду друга</label>','<h3>Друзья</h3><p class="sub" id="frh">Найди друга по нику и добавь. Потом его можно звать в гонку одной кнопкой.</p><ul id="frl" class="pals"></ul><div class="row"><input id="fnq" maxlength="14" autocomplete="off" aria-label="Ник друга" placeholder="Ник друга"><button class="big" id="fnb" style="flex:none">Найти</button></div><p class="sub" id="fnn" role="status"></p><ul id="fnl" class="pals"></ul><button class="big" id="fvis" style="flex:none;min-height:44px"></button><label for="cdi">Или войди по коду друга</label>')
r('<ul id="pl"></ul>','<ul id="pl"></ul><h3 id="lfh" hidden>Друзья в сети</h3><ul id="lfr" class="pals"></ul>')
r('<div class="sheet" id="news" hidden>','<div class="sheet" id="inv" hidden><div><h2 id="inw" style="font-size:26px"></h2><button class="big y" id="iny" style="flex:none">Поехали</button><button class="big" id="inn" style="flex:none">Не сейчас</button></div></div><div class="sheet" id="news" hidden>')
open(f,'w').write(s)
open('src/style.css','a').write('''
.pals { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.pals li { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 6px 8px 6px 14px; border-radius: 13px; background: #ffffff0d; }
.pals .who { flex: 1; min-width: 0; font: 600 16px system-ui; overflow: hidden; text-overflow: ellipsis; }
.pals small { display: block; color: var(--dim); font: 500 13px system-ui; }
.pals i { width: 10px; height: 10px; border-radius: 50%; flex: none; background: #5b676d; }
.pals i.on { background: #4fd07a; } .pals i.race { background: #ffc24d; } .pals i.ask { background: #56b7ff; }
.pals button { min-height: 44px; min-width: 44px; padding: 0 14px; border-radius: 11px; border: 0; background: #ffffff17; color: inherit; font: 600 15px system-ui; }
.pals button.y { background: #ffc24d; color: #14181a; }
.pals em { font: 500 13px system-ui; color: var(--dim); padding-right: 8px; }
#on.dot::before { content: ""; position: absolute; top: 10px; right: 10px; width: 12px; height: 12px; border-radius: 50%; background: #ff5a3d; z-index: 2; }
''')
