import sys; sys.path.insert(0,'tools')
from p import P
u=open('../race/src/update.js',encoding='utf8').read().split('\n',1)[1]
u=u.replace('export const VER','const VER').replace('export async function','async function').replace('export const booted','const booted')
open('src/update.js','w',encoding='utf8').write('''// Обновления. На сайте меняется сама страница. В файле новая версия
// хранится в браузере и запускается вместо старой (загрузчик в build.py).
const Upd = (() => {
'''+u.strip()+'''
return { VER, NOTES, check, apply, booted };
})();
''')
p=P()
p.r('window.__g = {','''// ---------- обновления игры
H.upa = H.upa === 0 ? 0 : 1;
let upNew = null,
  upBusy = false,
  upAt = 0;
const upText = (t) => pe("#upt", t);
function upUI() {
  pe("#upv", "Версия " + Upd.VER);
  Ae("#upa button").forEach((b, i) =>
    b.setAttribute("aria-pressed", String(i == H.upa)),
  );
  const b = W("#upb"),
    c = W("#upc"),
    label = upNew
      ? upBusy
        ? "Обновляю…"
        : "Обновить до версии " + upNew.v
      : "Проверить обновление";
  b.hidden = !upNew;
  b.textContent = c.textContent = label;
  b.disabled = c.disabled = upBusy;
  upNew &&
    !upBusy &&
    upText("Что нового: " + (upNew.notes.join(". ") || "исправления") + ".");
}
async function upCheck(hand) {
  if (upBusy) return;
  if (!hand && ((!H.upa && upNew) || (upAt && performance.now() - upAt < 6e4)))
    return;
  upAt = performance.now();
  hand && upText("Проверяю…");
  const r = await Upd.check();
  if (r.st == "new") upNew = r;
  else if (hand)
    upText(
      r.st == "same"
        ? "У тебя самая новая версия."
        : r.st == "claude"
          ? "На этой странице игра всегда новая: просто открой её заново."
          : "Не получилось проверить. Нужен интернет, или обновления ещё не выложены.",
    );
  upUI();
  upAuto();
}
// Само обновляется только в главном меню, посреди заезда никогда.
function upAuto() {
  upNew &&
    !upNew.bad &&
    H.upa &&
    !upBusy &&
    en == "menu" &&
    !Dt &&
    !W("#menu").hidden &&
    upGo();
}
async function upGo() {
  if (!upNew || upBusy || en != "menu") return;
  upBusy = true;
  upUI();
  try {
    fe();
    await Upd.apply(upNew);
  } catch (e) {
    upBusy = false;
    upNew.bad = 1;
    upUI();
    upText(
      "Не получилось обновить: " +
        (e.message || "нет связи") +
        ". Игра работает как раньше.",
    );
  }
}
W("#upb").onclick = upGo;
W("#upc").onclick = () => (upNew ? upGo() : upCheck(true));
Ae("#upa button").forEach(
  (b, i) =>
    (b.onclick = () => {
      H.upa = i;
      fe();
      upUI();
    }),
);
W("#nwk").onclick = () => {
  W("#news").hidden = true;
};
function upStart() {
  Upd.booted();
  if (H.ver && H.ver < Upd.VER) {
    for (const n of Upd.NOTES) W("#nwl").append(ee("li", 0, n));
    pe("#nwt", "Игра обновлена, версия " + Upd.VER);
    W("#news").hidden = false;
  }
  H.ver = Upd.VER;
  fe();
  upUI();
  setTimeout(() => upCheck(), window.__UPD ? 300 : 3500);
  setInterval(() => upCheck(), 18e5);
}
window.__g = {''')
p.r('''      requestAnimationFrame(Fm));
    let n = new''','''      requestAnimationFrame(Fm),
      upStart());
    let n = new''')
p.r('''    /netlify\\.app$|localhost/.test(location.hostname) &&''','''    !/claude/.test(location.hostname) &&
    location.protocol != "file:" &&''')
p.r('color: "#2b2622", roughness: 0.9','color: "#4b453f", roughness: 0.9')
p.save()
h=P('src/layout.html')
h.r('<button class="big" id="crs"','<h3>Обновление игры</h3><p class="sub"><span id="upv"></span>. <span id="upt" role="status"></span></p><button class="big" id="upc" style="flex:none;min-height:48px">Проверить обновление</button><div class="seg" id="upa"><button>По кнопке</button><button>Обновлять само</button></div><button class="big" id="crs"')
h.r('<div class="row" style="order:-1"><button class="big y" id="go">','<button class="big y" id="upb" style="order:-2;flex:none" hidden></button><div class="row" style="order:-1"><button class="big y" id="go">')
h.r('<div class="sheet" id="pause" hidden>','<div class="sheet" id="news" hidden><div><h2 id="nwt" style="font-size:26px"></h2><ul id="nwl"></ul><button class="big y" id="nwk" style="flex:none">Понятно</button></div></div>\n<div class="sheet" id="pause" hidden>')
h.save()
