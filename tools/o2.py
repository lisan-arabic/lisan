import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# снег без зелени и мягче цвет
p.r('vec3 k=mix(clamp(tf*2.52,.42,1.7),','vec3 k=mix(mix(vec3(1.),clamp(${e.snow ? "vec3(dot(tf,vec3(.3,.55,.15)))" : "tf"}*2.52,.42,1.7),.78),')
p.r('n > 0 && bakeSky(2);','n > 0 && bakeSky(1);')
p.r('(Ou += n) > (Ee < 2 ? 40 : 10) && tm());','(Ou += n) > 10 && Ee > 1 && tm());')
p.r('[0.9, 2, 3.4][be.tier]','[0.7, 1.3, 3.4][be.tier]')
# лёгкая краска
p.r('''    G = Fn(
      new dl({
        color: t,
        roughness: 0.34,
        metalness: 0.46,
        clearcoat: 1,
        clearcoatRoughness: 0.045,
      }),''','''    G = Fn(
      be.tier
        ? new dl({
            color: t,
            roughness: 0.34,
            metalness: 0.46,
            clearcoat: 1,
            clearcoatRoughness: 0.045,
          })
        : new ye({ color: t, roughness: 0.2, metalness: 0.4 }),''')
# чёткость
p.r('[1, 1.35, 2][Ee]','[1.5, 1.75, 2][Ee]')
p.r('ui = Math.min(so(), Ee == 1 ? 1.2 : 2)','ui = Math.min(so(), [1.25, 1.5, 2][Ee])',2)
p.r('''      Il < 1 ||
''','''      Il < 0.5 ||
''')
p.r('let e = Ee == 0 ? 0.6 : 0.85;','let e = Ee ? 1.15 : Yr < 28 ? 0.7 : 0.95;')
p.r('++Nu > 9 &&','++Nu > 16 &&')
p.r('var Qp = () =>','''// С версии 21 обработка картинки другая: старый автоматический выбор больше не подходит.
H.q21 || ((H.q21 = 1), delete H.aq, matchMedia("(pointer:coarse)").matches && (H.gq = 0));
var Qp = () =>''')
# смена качества пересобирает обработку
p.r('  let n = Ee > 1 ? 2048 : 1024;\n','''  if (shadeTier !== Ee) {
    shadeTier = Ee;
    const seen = new Set();
    for (const s of [te, showroom])
      s.traverse((o) => {
        for (const m of [].concat(o.material || [], o.customDepthMaterial || []))
          seen.has(m) || (seen.add(m), (m.needsUpdate = !0));
      });
  }
  let n = Ee > 1 ? 2048 : 1024;
''')
p.r('function Dm() {','let shadeTier = Ee;\nfunction Dm() {')
# прогрев
p.r('''  try {
    he.compile(te, Xt);
  } catch {}
''','''  warmUp(s);
''')
p.r('function sm(n, t,','''// Прогрев: вся обработка готовится под заставкой, чтобы не было рывков на старте.
let warming = 0;
const waitBox = W("#wait");
function warmUp(online) {
  if (window.__noadapt) {
    try {
      he.compile(te, Xt);
    } catch {}
    return;
  }
  const my = ++warmId,
    from = performance.now();
  warming = 1;
  waitBox.hidden = !1;
  he.setRenderTarget(Ee > 1 ? Wo : null);
  let ready;
  try {
    ready = he.compileAsync(te, Xt);
  } catch {}
  he.setRenderTarget(null);
  Promise.race([
    Promise.resolve(ready).catch(() => {}),
    new Promise((r) => setTimeout(r, 5000)),
  ]).then(() => {
    if (my !== warmId) return;
    warming = 0;
    if (online && I) I.t += (performance.now() - from) / 1e3;
    // первые кадры отправляют текстуры в видеопамять, их тоже прячем
    let left = 3;
    const hide = () =>
      my === warmId && (left-- > 0 ? requestAnimationFrame(hide) : (waitBox.hidden = !0));
    hide();
  });
}
let warmId = 0;
// Сначала показать заставку, потом делать тяжёлую работу.
function heavy(f) {
  if (window.__noadapt) return f();
  waitBox.hidden = !1;
  requestAnimationFrame(() => setTimeout(() => {
    try {
      f();
    } finally {
      warming || (waitBox.hidden = !0);
    }
  }, 20));
}
function sm(n, t,''')
p.r('W("#prs").onclick = () => Qs(ju);','W("#prs").onclick = () => heavy(() => Qs(ju));')
p.r('        : Qs(ju);\n','        : heavy(() => Qs(ju));\n')
p.r('  if (ys(H.car)) return Qs();','  if (ys(H.car)) return heavy(Qs);')
p.r('''    Wp = 0;
    return;
  }
''','''    Wp = 0;
    return;
  }
  if (warming) {
    Wp = 0;
    return;
  }
  // Экран на 120 Гц: рисуем каждый второй кадр, телефон меньше греется.
  if (ti && Wp && en === "race" && n - Wp < 9.5) return;
''')
p.save()
f='src/layout.html';s=open(f).read();a='<div id="boot" class="d">';assert a in s
s=s.replace(a,'<div id="wait" class="d" hidden><div><i></i><span>Готовлю трассу…</span></div></div>'+a);open(f,'w').write(s)
f='src/style.css';s=open(f).read();s+='''
#wait { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; background: #0d1114; }
#wait[hidden] { display: none; }
#wait > div { display: grid; justify-items: center; gap: 14px; }
#wait span { color: var(--dim); font: 500 15px system-ui; }
#wait i { width: 190px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #0000, #ffc24d, #0000) 0 0/60% 100% no-repeat #ffffff1c; animation: load 1.1s infinite linear; }
/* на телефоне большие размытые тени букв перерисовываются дорого */
.touch #hud * { text-shadow: 0 1px 2px #000a; filter: none; }
.touch #hud, .touch #hud > * { backdrop-filter: none; }
'''
open(f,'w').write(s)
