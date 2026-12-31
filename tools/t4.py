import sys,json; sys.path.insert(0,'tools')
from p import P
u=P('src/update.js')
u.r("const SITE=/^https?:$/.test(location.protocol),","const APP=/PerevalApp/.test(navigator.userAgent),SITE=/^https?:$/.test(location.protocol)&&!APP,")
u.r("return { VER,","return { APP, SITE, VER,")
u.save()
p=P()
p.r('let n = location.origin + location.pathname + "?r=" + Dt.code,','''let n = Upd.SITE
      ? location.origin + location.pathname + "?r=" + Dt.code
      : ". Скачать игру: https://github.com/lisan-arabic/lisan/tree/pereval",''')
p.r('  try {\n    navigator.share\n','  try {\n    if (window.PerevalAndroid) return PerevalAndroid.share(t + n);\n    navigator.share && Upd.SITE\n')
p.r('    location.protocol != "file:" &&','    Upd.SITE &&')
p.r('window.__g = {','''// Кнопка «назад» на телефоне: закрывает экран, в гонке ставит паузу.
window.__back = () => {
  if (!W("#rpb").hidden) return (W("#rpb").click(), !0);
  if (!W("#ctl").hidden) return (W("#cbk").click(), !0);
  if (en === "race") {
    if (!W("#res").hidden) W("#rx").click();
    else (W("#pause").hidden ? W("#pz") : W("#pc")).click();
    return !0;
  }
  if (!W("#news").hidden) return (W("#nwk").click(), !0);
  const back = Ae(".scr:not([hidden]) .back")[0];
  return back ? (back.click(), !0) : !1;
};
window.__g = {''')
p.save()
json.dump({"v":20,"notes":["Игра теперь ставится на Android как обычное приложение, с иконкой","Кнопка «назад» закрывает экран, а в гонке ставит паузу"]},open('release.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
