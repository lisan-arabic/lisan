import sys,re; sys.path.insert(0,'tools')
from p import P
h=P('src/layout.html')
ICON={
'flag':'<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>',
'net':'<circle cx="8" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M2 20c0-4 2.600-6 6-6s6 2 6 6M15.500 14.200c3.500-.4 6 1.500 6.500 4.800"/>',
'cup':'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 1.500 6 4.500 6M17 5h4c0 4-1.500 6-4.500 6M12 14v4M8 21h8M9.500 18h5"/>',
'tool':'<path d="M14.500 6.500a4.500 4.500 0 0 0 5.800 5.800L12 20.600a2.200 2.200 0 0 1-3.200-3.200zM14.500 6.500A4.500 4.500 0 0 1 18 3l-2 4 1.500 1.500L21 6.500"/>',
'day':'<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6M19 5l1.500 1.500"/>',
'gear':'<circle cx="12" cy="12" r="3.300"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>',
'eye':'<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
'pad':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M3.200 10.500h6.500M14.300 10.500h6.500M12 14.500V21"/>',
'snd':'<path d="M4 9.500v5h4l5 4.500V5L8 9.500zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8.500 8.500 0 0 1 0 11"/>',
'star':'<path d="M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300 7.600 14 3 9.600l6.300-.8z"/>',
'out':'<path d="M12 3a9 9 0 1 0 9 9M12 3v5M12 3l3 2.500M12 3L9 5.500"/><path d="M16 8l5-5M17 3h4v4"/>',
'drift':'<path d="M3 19c6 0 5-7 10-7s5-6 8-6M3 14c4 0 4-5 8-5M18 3l3 3-3 3"/>',
'clock':'<circle cx="12" cy="12" r="9"/><path d="M12 6.500V12l4 2.500"/>',
'sun':'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>',
'rain':'<path d="M7 14.500a4 4 0 0 1 .3-8 5.500 5.500 0 0 1 10.300 1.700A3.300 3.300 0 0 1 17.500 14.500zM8 17.500l-1 3M12.500 17.500l-1 3M17 17.500l-1 3"/>',
'bolt':'<path d="M7 13.500a4 4 0 0 1 .3-8 5.500 5.500 0 0 1 10.300 1.700A3.300 3.300 0 0 1 18 13.500M13 10l-3 5h4l-3 6"/>',
'set':'<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M5 9l2 2M19 9l-2 2M6 21.500h12"/>',
'dice':'<rect x="4" y="4" width="16" height="16" rx="3.500"/><circle cx="8.700" cy="8.700" r="1"/><circle cx="15.300" cy="15.300" r="1"/><circle cx="12" cy="12" r="1"/>',
'one':'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
'eng':'<path d="M6 9h3l2-3h5v3h2l3 3v5h-3l-2 2H8l-2-2H3v-6h3zM9 4h7"/>',
'car':'<path d="M3 16v-3.500l3-1 2.500-5h7L18.500 11l2.500 1.500V16zM3 16h18"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>',
'brush':'<path d="M20 4L10.500 13.500M8 13c-3 0-3.500 3-3.500 4.500S3 20 3 20c4 1 8 0 8-3.500 0-2-1.500-3.500-3-3.500z"/>'}
ic=lambda n:f'<svg class="ic" aria-hidden="true"><use href="#i-{n}"/></svg>'
sprite='<svg width="0" height="0" style="position:absolute" aria-hidden="true">'+''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">{v}</symbol>' for k,v in ICON.items())+'</svg>'
sprite=re.sub(r'(\d\.\d)00\b',r'\1',sprite)
h.r('<div id="boot" class="d">Строю горы…</div>',sprite+'<div id="boot" class="d"><div><b>ПЕРЕВАЛ</b><i></i><span>Строю горы…</span></div></div>')
# --- главное меню
i=h.t.index('<section class="scr" id="menu" hidden>'); j=h.t.index('<section class="scr" id="ctl" hidden>')
old=h.t[i:j]
g=lambda a,b:old[old.index(a):old.index(b,old.index(a))+len(b)]
cp=g('<button class="ar" id="cp"','</button>'); cx=g('<button class="ar" id="cx"','</button>')
stats=g('<div id="stats">','</u></s></div></div>')
kb='<p class="sub" id="kb"></p>'+g('<p class="sub" id="ios"','</p>')
menu=f'''<section class="scr" id="menu" hidden>
<button class="tl upd" id="upb" hidden></button>
<button class="tl go" id="go">Старт</button>
<button class="tl trk" id="su"><span class="art" id="sua"></span><span class="tt"><b>Трасса и режим</b><small id="sum"></small></span></button>
<div class="duo">
<button class="tl c1" id="on">{ic('net')}<b>Онлайн</b><small>с друзьями и случайно</small></button>
<button class="tl c2" id="crr">{ic('cup')}<b>Карьера</b><small id="crn"></small><i class="bar"><u id="crb"></u></i></button>
<button class="tl c3" id="gar">{ic('tool')}<b>Гараж</b><small>прокачка и дизайн</small></button>
<button class="tl c4" id="dayb">{ic('day')}<b>Гонка дня</b><small>одна трасса для всех</small></button>
</div>{kb}</section>
<div id="hub" hidden><span class="chip"><b class="pts"></b> очков</span><button id="cti" aria-label="Настройки">{ic('gear')}</button></div>
<div id="carbar" hidden>{cp}<div class="mid"><div class="cl1"><div id="cn" class="d"></div><span id="cls" class="d"></span><p id="cc"></p></div><p id="cd"></p><p id="pk"></p>{stats}</div>{cx}</div>
'''
h.t=h.t[:i]+menu+h.t[j:]
# --- настройки по вкладкам
i=h.t.index('<section class="scr" id="ctl" hidden>'); j=h.t.index('</section>',i)+10
c=h.t[i:j]
def cut(a,b):
    x=c.index(a); y=c.index(b,x+1); return c[x:y]
gfx=cut('<h3>Графика</h3>','<h3>Звук</h3>')
snd=cut('<h3>Звук</h3>','<h3>Вождение одной')
one=cut('<h3>Вождение одной','<h3 class="tco">Чем рулить')
steer=cut('<h3 class="tco">Чем рулить','<h3>Карта в гонке')
maps=cut('<h3>Карта в гонке','<h3 class="tco">Размер кнопок')
btns=cut('<h3 class="tco">Размер кнопок','<h3>Призрак лучшего')
ghost=cut('<h3>Призрак лучшего','<h3>Обновление игры')
upd=cut('<h3>Обновление игры','<button class="big" id="crs"')
tail=c[c.index('<button class="big" id="crs"'):]
crs=tail[:tail.index('<button class="big y" id="cbk"')]
cred=tail[tail.index('<p class="sub">Звуки'):tail.index('</section>')]
new=f'''<section class="scr" id="ctl" hidden><h2>Настройки</h2><div class="tabs" id="stb"><button>{ic('eye')}Картинка</button><button>{ic('pad')}Руль</button><button>{ic('snd')}Звук</button><button>{ic('star')}Игра</button></div>
<div class="set">{gfx}</div><div class="set" hidden>{steer}{btns}{one}{crs}</div><div class="set" hidden>{snd}{cred}</div><div class="set" hidden>{maps}{ghost}{upd}</div><button class="big y" id="cbk" style="flex:none">Готово</button></section>'''
h.t=h.t[:i]+new+h.t[j:]
h.r('id="gtb"><button>Мощность</button><button>Кузов</button><button>Стиль</button></div>',f'id="gtb"><button>{ic("eng")}Мощность</button><button>{ic("car")}Кузов</button><button>{ic("brush")}Стиль</button></div>')
h.r('class="seg" id="gtb"','class="tabs" id="gtb"')
for a,b in [('Обычная','sun'),('Дождь','rain'),('Гроза','bolt'),('Закат','set'),('Случайная','dice')]:
    h.r(f'<button>{a}</button>',f'<button>{ic(b)}{a}</button>',h.t.count(f'<button>{a}</button>'))
h.r('<button>Один</button><button>Вдвоём на экране</button>',f'<button>{ic("one")}Один</button><button>{ic("net")}Вдвоём на экране</button>')
h.save()

p=P()
p.r('  W("#showTools").hidden = W("#quickPaint").hidden = n !== "menu";','''  W("#showTools").hidden = W("#quickPaint").hidden = n !== "garage";
  W("#hub").hidden = W("#carbar").hidden = n !== "menu";
  if (en === "menu") document.body.classList.toggle("studio", n === "garage");''')
p.r('if (en !== "menu" || !Nn || orbitDrag) return;','if (en !== "menu" || !Nn || orbitDrag) return;\n  dragFar = 0;')
# --- машина стоит на трассе
i=p.t.index('function vM(n) {\n  if (!Nn) return;'); j=p.t.index('// Keep global materials, wheel buffers',i)
p.t=p.t[:i]+'''let dragFar = 0,
  menuShade = 0,
  menuTime = 0;
// В меню машина стоит на выбранной трассе, в гараже в студии.
function placeCar(live) {
  const D0 = Nn.userData;
  if (D0.live === live && Nn.parent) return;
  D0.live = live;
  menuTime = 0;
  if (!live) {
    showroom.add(Nn);
    Nn.position.set(0, 0, 0);
    Nn.quaternion.identity();
    D0.shade.position.y = 0.009;
    D0.own.k.value = D0.own.rb.value = 0;
    return;
  }
  const w = ne,
    k = 8,
    x = w.px[k] - w.tz[k] * 1.2,
    z = w.pz[k] + w.tx[k] * 1.2,
    yaw = Math.atan2(w.tx[k], w.tz[k]) + 0.16,
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    at = (side, front) =>
      w.h(x + s * front + c * side, z + c * front - s * side),
    slope = (at(0, 1.4) - at(0, -1.4)) / 2.8,
    bank = (at(0.9, 0) - at(-0.9, 0)) / 1.8,
    up = new D(-(slope * s + bank * c), 1, -(slope * c - bank * s)).normalize(),
    ahead = new D(s, 0, c),
    right = new D().crossVectors(up, ahead).normalize();
  ahead.crossVectors(right, up);
  Nn.position.set(x, (at(0.8, 1.3) + at(-0.8, 1.3) + at(0.8, -1.3) + at(-0.8, -1.3)) / 4, z);
  Nn.quaternion.setFromRotationMatrix(new ve().makeBasis(right, up, ahead));
  Nn.userData.yaw = yaw;
  D0.shade.position.y = 0.065;
  D0.own.rb.value = 1;
  te.add(Nn);
  menuShade = 0;
  zu && Cp(Nn, x, Nn.position.y, z, !0);
}
function vM(n) {
  if (!Nn) return;
  const live = W("#garage").hidden;
  placeCar(live);
  menuTime += n;
  if (rotationEnabled && !orbitDrag && performance.now() > spinResume)
    Lu += n * (live ? 0.05 : 0.095);
  const wide = fn / Ve > 1.15,
    sidebar = wide ? Math.min(390, fn * 0.46) : 0,
    model = Nn.userData.modelIndex,
    zoom = [1.025, 1.17, 0.98, 0.99, 1.34, 1.43, 0.92, 0.98, 1, 0.92, 0.92][model],
    swoop = hs ? 0 : Math.exp(-menuTime * 2.1),
    radius =
      (live ? 0.94 : inspectionZoom) *
      zoom *
      (wide
        ? Math.max(8.3, (8.75 * Ve) / (fn - sidebar))
        : Math.max(10, (8.7 * Ve) / fn)) *
      (1 + swoop * 0.55),
    center = model === 5 ? -0.33 : 0;
  Xt.near = 0.25;
  if (live) {
    const q = Nn.position,
      a = Lu + (Nn.userData.yaw || 0) - swoop * 0.7,
      X = q.x + Math.sin(a) * radius,
      Z = q.z + Math.cos(a) * radius,
      lift = zoom * (1.55 + 0.35 * Math.sin(menuTime * 0.23)) + swoop * 3;
    Xt.position.set(X, Math.max(q.y + lift, ne.h(X, Z) + 1.1), Z);
    Xt.fov = 40;
    Xt.up.set(0, 1, 0);
    Xt.lookAt(q.x, q.y + zoom * 1.05, q.z);
    Xt.setViewOffset(fn, Ve, -sidebar * 0.5, Ve * (wide ? 0.09 : 0.25), fn, Ve);
  } else {
    Xt.position.set(
      Math.sin(Lu) * radius,
      zoom * 2.82,
      center + Math.cos(Lu) * radius,
    );
    Xt.fov = 39;
    Xt.lookAt(0, zoom * 1.02, center);
    Xt.setViewOffset(fn, Ve, -sidebar * 0.5, wide ? 0 : Ve * 0.25, fn, Ve);
  }
  Xt.updateProjectionMatrix();
  if (!live) return;
  be.t.value += n;
  bn.uniforms.v.value.set(0, 0, 0);
  ne.lod(Xt.position, null);
  Jp({ x: Nn.position.x, y: Nn.position.y, z: Nn.position.z, yaw: Nn.userData.yaw }, Nn);
  qs.position.copy(Xt.position);
  Ee == 1 && menuShade++ % 40 == 0 && (he.shadowMap.needsUpdate = !0);
}
'''+p.t[j:]
p.r('  Nn.position.set(0, 0, 0);\n  Nn.userData.shade.position.y = 0.009;\n  Nn.userData.own.k.value = 0;\n  Nn.userData.own.rb.value = 0;\n  showroom.add(Nn);\n','  placeCar(W("#garage").hidden);\n')
p.r('''  } else if (Nn) {
    faceLamps(Nn, Xt);''','''  } else if (Nn?.userData.live) faceLamps(Nn, Xt);
  else if (Nn) {
    faceLamps(Nn, Xt);''')
# --- карточки трасс
p.r('Fe.forEach((n, t) => {\n  let e = ee("button", 0, n.name);','''const icon = (name) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  s.setAttribute("class", "ic");
  s.setAttribute("aria-hidden", "true");
  u.setAttribute("href", "#i-" + name);
  s.append(u);
  return s;
};
// Картинка трассы: её небо, земля, горы и настоящая форма круга.
function trackArt(n) {
  const T = Fe[n],
    rgb = (c, k = 1) => `rgb(${c.map((v) => (v * k) | 0).join()})`,
    P = T.pts.map(([x, y]) => [100 + x * 0.115, 52 + y * 0.115]),
    M = P.length,
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => v.toFixed(1));
  let d = "M" + mid(P[M - 1], P[0]);
  for (let i = 0; i < M; i++)
    d += "Q" + P[i].map((v) => v.toFixed(1)) + " " + mid(P[i], P[(i + 1) % M]);
  const rnd = Bn(T.seed);
  const ridge = (base, amp) => {
    let s = "M0 100";
    for (let x = 0; x <= 200; x += 12.5) s += "L" + x + " " + (base - rnd() * amp).toFixed(1);
    return s + "L200 100Z";
  };
  return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk${n}" x2="0" y2="1"><stop stop-color="${T.sky[0]}"/><stop offset=".75" stop-color="${T.sky[1]}"/></linearGradient></defs><path fill="url(#sk${n})" d="M0 0H200V100H0z"/><path fill="${rgb(T.rock, T.night ? 0.35 : 0.85)}" d="${ridge(58, 30)}"/><path fill="${rgb(T.low, T.night ? 0.4 : 0.9)}" d="${ridge(80, 16)}"/><path d="${d}Z" fill="none" stroke="#0009" stroke-width="8" stroke-linejoin="round"/><path d="${d}Z" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/><circle cx="${P[0][0]}" cy="${P[0][1]}" r="5" fill="#ffc24d" stroke="#0008"/></svg>`;
}
Fe.forEach((n, t) => {
  let e = ee("button");
  e.innerHTML = trackArt(t);
  e.append(ee("span", 0, n.name));''')
p.r('  let e = ee("button", 0, n[0]);\n  ((e.onclick = () => {\n    ((H.gm = t)','  let e = ee("button", 0, n[0]);\n  e.prepend(icon(["flag", "out", "drift", "clock"][t]));\n  ((e.onclick = () => {\n    ((H.gm = t)')
p.r('  (pe("#mdn", Ys[H.gm][1]),','''  if (W("#sua").dataset.t !== String(H.track)) {
    W("#sua").dataset.t = H.track;
    W("#sua").innerHTML = trackArt(H.track);
  }
  W("#crb").style.width = (H.cup.done.length / ro.length) * 100 + "%";
  {
    const k = classOf(rating(n)),
      b = W("#cls");
    b.textContent = k + " " + rating(n);
    b.className = "d k" + k;
  }
  (pe("#mdn", Ys[H.gm][1]),''')
p.r('''        powerText(n) +
          " · машина " +
          (H.car + 1) +''','''        "" +
          (H.car + 1) +''')
p.r('W("#gar").onclick = () => {','''W("#dayb").onclick = () => W("#lbb").onclick();
let setTab = 0;
const showSet = () => {
  Ae("#stb button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === setTab)));
  Ae("#ctl .set").forEach((b, i) => (b.hidden = i !== setTab));
};
Ae("#stb button").forEach((b, i) => (b.onclick = () => ((setTab = i), showSet(), (W("#ctl").scrollTop = 0))));
showSet();
// Отклик на нажатия.
document.addEventListener("pointerdown", (ev) => {
  const b = ev.target.closest?.("button");
  b && !b.disabled && en === "menu" && ms.tap(b.matches("#go,#sgo,.y,.buy"));
});
W("#gar").onclick = () => {''')
p.r('    turbo(level, spin) {','''    tap(strong) {
      if (!this.ready || !this.vol) return;
      const c = this.c,
        o = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime;
      o.type = strong ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(strong ? 190 : 620, t);
      o.frequency.exponentialRampToValueAtTime(strong ? 520 : 880, t + (strong ? 0.16 : 0.05));
      g.gain.setValueAtTime([0, 0.02, 0.04, 0.06][this.vol] * (strong ? 0.8 : 1), t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + (strong ? 0.2 : 0.08));
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.22);
    }
    turbo(level, spin) {''')
p.r('W("#boot").textContent =\n','W("#boot span").textContent =\n') if 'W("#boot").textContent =\n' in p.t else None
p.save()
c=P('src/style.css')
c.t+='''
/* ---------- живое меню ---------- */
#boot > div { display: grid; justify-items: center; gap: 14px; }
#boot b { font: 400 44px "Russo One", system-ui; letter-spacing: .08em; }
#boot span { color: var(--dim); font: 500 14px system-ui; }
#boot i { width: 190px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #0000, #ffc24d, #0000) 0 0/60% 100% no-repeat #ffffff1c; animation: load 1.1s infinite linear; }
@keyframes load { from { background-position: -80% 0; } to { background-position: 180% 0; } }
.ic { width: 22px; height: 22px; flex: none; }
.wide .scr { width: min(400px, 47%); background: linear-gradient(90deg, #0b1218f2 62%, #0b1218c9 86%, #0b121800); box-shadow: none; padding-right: calc(46px); }
.wide .scr#menu { width: min(410px, 47%); background: linear-gradient(90deg, #0b1218e0, #0b12189c 62%, #0b121800); padding: calc(60px + var(--st)) 34px calc(10px + var(--sb)) calc(18px + var(--sl)); gap: 9px; box-shadow: none; }
.wide .studio #garage, .wide body.studio #garage { background: linear-gradient(90deg, #0b1218f7 80%, #0b121800); }
.scr:not([hidden]) > * { animation: rise .42s cubic-bezier(.2, .9, .3, 1) both; }
.scr > :nth-child(2) { animation-delay: .04s; } .scr > :nth-child(3) { animation-delay: .08s; }
.scr > :nth-child(4) { animation-delay: .12s; } .scr > :nth-child(5) { animation-delay: .16s; }
.scr > :nth-child(n + 6) { animation-delay: .2s; }
@keyframes rise { from { opacity: 0; transform: translateX(-26px); } }
#carbar:not([hidden]) { animation: up .5s cubic-bezier(.2, .9, .3, 1) both; }
@keyframes up { from { opacity: 0; transform: translateY(30px); } }
.tl { position: relative; display: flex; align-items: center; gap: 10px; overflow: hidden; text-align: left; border-radius: 14px; background: #1a2731e6; border: 1px solid #ffffff1f; color: #f5f7f6; padding: 9px 13px; transition: transform .14s, border-color .14s, filter .14s; font-size: 16px; flex: none; }
.tl:hover { border-color: #ffffff66; transform: translateX(3px); }
.tl:active { transform: scale(.965); filter: brightness(1.25); }
.tl b { font-weight: 400; }
.tl small { font: 500 12px/1.2 system-ui; color: #dbe4e6c9; }
.tl.go { justify-content: center; min-height: 56px; font-size: 24px; letter-spacing: .03em; color: #20160a; background: linear-gradient(100deg, #ffd873, #ff9d2e 60%, #ff7a3c); border: 0; box-shadow: 0 6px 22px #ff8a2b55; }
.tl.go::after { content: ""; position: absolute; inset: 0; background: linear-gradient(105deg, #0000 38%, #ffffff8c 50%, #0000 62%) -120% 0/60% 100% no-repeat; animation: shine 3.6s infinite; }
@keyframes shine { 55%, to { background-position: 260% 0; } }
.tl.go:disabled { background: #2a3840; color: #b9c5c8; box-shadow: none; opacity: 1; }
.tl.go:disabled::after { display: none; }
.tl.upd { justify-content: center; background: #1e6b52; }
.trk { min-height: 74px; padding: 0; }
.trk .art { position: absolute; inset: 0; }
.trk .art svg { width: 100%; height: 100%; display: block; }
.trk::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, #0a1015e8, #0a101599 45%, #0a101500 80%); }
.trk .tt { position: relative; z-index: 1; padding: 8px 14px; display: grid; gap: 3px; max-width: 68%; }
.duo { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
.duo .tl { display: grid; grid-template-columns: auto 1fr; column-gap: 10px; row-gap: 1px; min-height: 66px; align-content: center; padding: 8px 12px; }
.duo .ic { grid-row: 1/3; width: 30px; height: 30px; align-self: center; }
.duo .tl::before { content: ""; position: absolute; right: -22px; top: -22px; width: 80px; height: 80px; border-radius: 50%; background: currentColor; opacity: .1; }
.c1 { background: linear-gradient(125deg, #1d4f86, #16314f) !important; } .c1 .ic { color: #8fd0ff; }
.c2 { background: linear-gradient(125deg, #8a5a14, #473017) !important; } .c2 .ic { color: #ffd77a; }
.c3 { background: linear-gradient(125deg, #7a2a22, #3c1c1e) !important; } .c3 .ic { color: #ff9f8c; }
.c4 { background: linear-gradient(125deg, #1c6a55, #153a35) !important; } .c4 .ic { color: #7fe9c5; }
.bar { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: #0005; }
.bar u { display: block; height: 100%; background: #ffc24d; }
.wide #logo { top: calc(14px + var(--st)); }
.wide #logo h1 { font-size: 30px; font-style: italic; }
#hub { position: fixed; z-index: 3; right: calc(14px + var(--sr)); top: calc(12px + var(--st)); display: flex; gap: 9px; align-items: center; }
#hub[hidden], #carbar[hidden] { display: none; }
.chip { background: #0b1218d9; border: 1px solid #ffffff24; border-radius: 30px; padding: 9px 16px; font: 500 13px system-ui; }
.chip b { font: 400 17px "Russo One", system-ui; color: #ffc24d; }
#cti { width: 46px; height: 46px; border-radius: 50%; background: #0b1218d9; border: 1px solid #ffffff24; display: grid; place-items: center; transition: transform .4s; padding: 0; }
#cti:hover, #cti:active { transform: rotate(70deg); }
#carbar { position: fixed; z-index: 2; display: flex; align-items: center; gap: 10px; left: calc(min(410px, 47%) + 4px); right: calc(14px + var(--sr)); bottom: calc(12px + var(--sb)); max-width: 640px; margin: auto; background: #0b1218d9; border: 1px solid #ffffff1f; border-radius: 18px; padding: 9px 11px; }
#carbar .ar { border-radius: 50%; background: #ffffff17; border: 1px solid #ffffff2e; transition: transform .14s; }
#carbar .ar:active { transform: scale(.88); background: #ffc24d; color: #1b1408; }
#carbar p { margin: 0; font-size: 12.5px; color: #c9d4d8; }
#carbar #pk { color: #ffd38b; font-size: 12.5px; }
.cl1 { display: flex; align-items: center; gap: 9px; }
.cl1 #cc { margin-left: auto; }
#carbar #cn { font-size: 23px; }
#cls { font-size: 13px; padding: 3px 9px; border-radius: 7px; color: #10181d; background: #b9c4c9; }
#cls.kC { background: #86d99a; } #cls.kB { background: #74bdff; } #cls.kA { background: #ffb546; } #cls.kS { background: linear-gradient(100deg, #ff7ad1, #ffb546); }
#carbar #stats { gap: 9px; margin-top: 5px; font-size: 11.5px; }
#carbar #stats s { height: 5px; margin-top: 3px; border-radius: 5px; background: #ffffff26; overflow: hidden; }
#carbar #stats u { background: linear-gradient(90deg, #ff8f2e, #ffdc85); }
.tabs { display: flex; gap: 6px; position: sticky; top: calc(-16px - var(--st)); z-index: 2; background: #0d151b; padding: 6px 0; }
.tabs button { flex: 1; min-width: 0; display: grid; justify-items: center; gap: 3px; padding: 8px 2px; border-radius: 12px; background: #ffffff0d; border: 1px solid #ffffff14; font-size: 12.5px; color: #c4cfd3; }
.tabs [aria-pressed="true"] { background: linear-gradient(150deg, #ffd06b, #ff9d2e); color: #1e1509; border-color: #ffe0a0; }
.set { display: grid; gap: 10px; }
.set h3 { margin: 8px 0 -2px; color: #f1f4f3; }
.seg { background: #ffffff0a; border: 1px solid #ffffff14; border-radius: 13px; padding: 4px; }
.seg button { background: none; border-radius: 10px; transition: background .15s, transform .12s; }
.seg button:active { transform: scale(.95); }
.seg [aria-pressed="true"] { background: linear-gradient(150deg, #ffd06b, #ff9d2e); color: #1e1509; }
.seg button .ic { display: block; margin: 2px auto 4px; }
.big { border-radius: 13px; }
.scr h2 { font-style: italic; font-size: 28px; }
#mds button { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 6px 12px; text-align: left; font-size: 15px; }
#mds .ic { margin: 0 !important; width: 26px; height: 26px; }
#trs { background: none; border: 0; padding: 0; gap: 8px; }
#trs button { position: relative; padding: 0; min-height: 84px; overflow: hidden; border: 2px solid #ffffff1c; border-radius: 13px; background: #16212a; }
#trs button svg { position: absolute; inset: 0; width: 100%; height: 100%; }
#trs button span { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 5px 5px; font-size: 12px; color: #fff; background: linear-gradient(#0000, #000c); }
#trs [aria-pressed="true"] { border-color: #ffc24d; box-shadow: 0 0 0 2px #ffc24d55; }
#trs .lk { opacity: 1; text-decoration: none; }
#trs .lk svg { filter: grayscale(1) brightness(.45); }
#trs .lk::after { content: ""; position: absolute; left: calc(50% - 11px); top: 26px; width: 22px; height: 17px; border-radius: 4px; background: #e8edf0; box-shadow: inset 0 0 0 6px #e8edf0, 0 -9px 0 -5px #e8edf0; clip-path: none; }
.up { background: #ffffff0a; border: 1px solid #ffffff14; border-radius: 13px; padding: 10px 12px; margin-bottom: 7px; }
.buy { border-radius: 11px; background: linear-gradient(150deg, #ffd06b, #ff9d2e); }
.buy:not(:disabled):active { transform: scale(.93); }
.scr .back, #cbk { position: sticky; bottom: calc(-10px - var(--sb)); z-index: 2; box-shadow: 0 -10px 18px #0b1218; background-color: #1c2a33; }
#cbk { background-color: #ffc24d; }
#pl li { background: #ffffff0a; border: 0; border-radius: 11px; margin-bottom: 5px; padding: 10px 12px; }
#lc { font-size: 38px; letter-spacing: .14em; color: #ffc24d; }
.studio #quickPaint { left: calc(50% + min(200px, 23.5%)); }
.studio #quickPaint button { width: 28px; height: 28px; }
.studio #quickPaint button:nth-child(n + 7) { display: block; }
.wide .studio #cols { display: none; }
.low .duo .tl { min-height: 54px; padding: 5px 10px; }
.low .duo .ic { width: 25px; height: 25px; }
.low .tl.go { min-height: 48px; font-size: 21px; }
.low .trk { min-height: 58px; }
.low .scr#menu { padding-top: calc(50px + var(--st)); gap: 7px; }
.low #menu #kb { display: none; }
.low .wide #logo { top: calc(9px + var(--st)); }
.low #carbar { padding: 6px 9px; bottom: calc(8px + var(--sb)); }
.low #carbar #cd { display: none; }
.low #carbar #cn { font-size: 19px; }
html:not(.wide) #carbar { left: 12px; right: 12px; bottom: 58%; }
html:not(.wide) #carbar #cd, html:not(.wide) #carbar #pk { display: none; }
@media (prefers-reduced-motion: reduce) {
  .scr:not([hidden]) > *, #carbar:not([hidden]), .tl.go::after, #boot i { animation: none; }
}
'''
c.save()
