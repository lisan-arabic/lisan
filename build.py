"""Сборка: python build.py. Нужен только Python 3.9+.
dist/Pereval.html  файл для телефона и ноутбука, работает без интернета
dist/site/         папка для сайта (установка как приложение, автообновление)
dist/artifact.html страница для публикации внутри Claude"""
from pathlib import Path
import base64, hashlib, json, os, re, shutil

root = Path(__file__).resolve().parent
rel = json.loads(Path(os.environ.get("REL", root / "release.json")).read_text(encoding="utf8"))
VER = rel["v"]


def read(name):
    return (root / name).read_text(encoding="utf8")


def asset(m):
    return base64.b64encode((root / "assets" / m[1]).read_bytes()).decode()


js = read("vendor/three.js") + ";" + read("src/update.js") + read("src/collide.js") + read("src/engine.js") + read("src/game.js") + read("src/nature.js") + read("src/parts.js") + read("src/drag.js") + read("src/talk.js") + read("src/cabin.js") + read("src/world.js") + read("src/trees.js") + read("src/town.js") + read("src/life.js") + read("src/people.js") + read("src/say.js") + read("src/shifts.js") + read("src/mind.js") + read("src/big.js") + read("src/police58.js") + read("src/president58.js") + read("src/world-interaction59.js") + read("src/tune.js") + read("src/orders.js") + read("src/pilot.js") + "".join(read(".claude/skills/human-character-motion/runtime/%s.js" % n) for n in ("HumanRig", "ArmIK", "FingerGrip", "BodyDynamics", "DriverController", "Locomotion")) + read("src/driver.js") + read("src/human.js") + read("src/walker.js") + read("src/foot.js") + read("src/hero.js") + read("src/hall.js") + read("src/paint.js") + read("src/ui42.js")
js = js.replace("__VER__", str(VER)).replace("__NOTES__", json.dumps(rel["notes"], ensure_ascii=False))
js = js.replace("</script", "<\\/script")
html = read("src/layout.html").replace("@@CSS@@", read("src/style.css") + read("src/ui42.css") + read("src/hud48.css") + read("src/shift53.css") + read("src/foot56.css") + read("src/police58.css"))
page = html.replace("@@JS@@", js)
page = re.sub(r"@@ASSET_([a-zA-Z0-9.-]+)@@", asset, page)
assert "@@ASSET_" not in page

# Загрузчик файла: сначала смотрит, нет ли скачанной новой версии.
loader = (
    "<script>(async()=>{const V=%d;try{const u=+localStorage.perevalUp||0,n=+localStorage.perevalTry||0;"
    "if(u>V&&n<2){localStorage.perevalTry=n+1;const a=await new Promise((r,x)=>{setTimeout(x,15000);"
    "const q=indexedDB.open('pereval',1);q.onupgradeneeded=()=>q.result.createObjectStore('app');q.onerror=()=>x();"
    "q.onsuccess=()=>{const g=q.result.transaction('app').objectStore('app').get('app');"
    "g.onsuccess=()=>{q.result.close();r(g.result)};g.onerror=()=>x()}});"
    "if(a&&a.v===u&&a.h){document.open();document.write(a.h);document.close();return}}}catch{}"
    "const s=document.createElement('script');s.type='module';"
    "s.textContent=document.getElementById('app-js').textContent;document.body.append(s)})()</script>" % VER
)
solo = page.replace('<script type="module">', '<script type="text/plain" id="app-js">', 1)
solo = solo.replace("</script></body>", "</script>" + loader + "</body>", 1)
solo = solo.replace('<html lang="ru">', '<html lang="ru"><!--PEREVAL %d-->' % VER, 1)
assert 'id="app-js"' in solo and loader in solo

dist = root / "dist"
site = dist / "site"
site.mkdir(parents=True, exist_ok=True)


def write(path, text):
    path.write_bytes(text.encode("utf8"))


write(dist / "Pereval.html", solo)
write(dist / "artifact.html", page)
write(site / "Pereval.html", solo)
write(site / "index.html", page.replace("<!--PWA-->", '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">'))
for n in (180, 192, 512):
    shutil.copyfile(root / f"assets/icon-{n}.png", site / f"icon-{n}.png")
write(site / "manifest.webmanifest", json.dumps({
    "name": "Перевал: гонки по горам", "short_name": "Перевал", "lang": "ru",
    "start_url": "./", "scope": "./", "display": "fullscreen", "orientation": "landscape",
    "background_color": "#14191c", "theme_color": "#14191c",
    "icons": [
        {"src": "icon-192.png?v=red45", "sizes": "192x192", "type": "image/png"},
        {"src": "icon-512.png?v=red45", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "icon-512.png?v=red45", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ]}, ensure_ascii=False))
write(site / "sw.js", """const V='pereval-%d',F=['./','manifest.webmanifest','icon-192.png?v=red45','icon-512.png?v=red45','icon-180.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('pereval-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;const nav=e.request.mode=='navigate';
e.respondWith((async()=>{const c=await caches.open(V);try{const r=await fetch(e.request,nav?{cache:'no-cache'}:{});if(r.ok)c.put(nav?'./':e.request,r.clone());return r}catch{return(await c.match(nav?'./':e.request))||Response.error()}})())});
""" % VER)
write(site / "version.json", json.dumps({**rel, "sha": hashlib.sha256(solo.encode("utf8")).hexdigest()}, ensure_ascii=False))
write(site / "_headers", "/version.json\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-store\n/Pereval.html\n  Access-Control-Allow-Origin: *\n")
print("OK", dist / "Pereval.html", len(solo.encode()) // 1024, "KB, версия", VER)
