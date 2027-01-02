// Обновления. На сайте меняется сама страница. В файле новая версия
// хранится в браузере и запускается вместо старой (загрузчик в build.py).
const Upd = (() => {
const VER=__VER__,NOTES=__NOTES__;
const APP=/PerevalApp/.test(navigator.userAgent),SITE=/^https?:$/.test(location.protocol)&&!APP,CLAUDE=/claude/.test(location.hostname);
const SRC=()=>window.__UPD||(SITE?[new URL('./',location.href).href]:['https://pereval-gonki.netlify.app/','https://raw.githubusercontent.com/lisan-arabic/lisan/pereval/']);
const get=async(u,ms)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error(r.status);return await r.text()}finally{clearTimeout(t)}};
async function check(){if(CLAUDE)return{st:'claude'};let best=null,ok=false;await Promise.all(SRC().map(async s=>{try{const j=JSON.parse(await get(s+'version.json',8000));if(!Number.isInteger(j.v)||j.v<1||j.v>1e6)return;ok=true;if(!best||j.v>best.v)best={v:j.v,src:s,sha:/^[0-9a-f]{64}$/.test(j.sha)?j.sha:'',notes:(Array.isArray(j.notes)?j.notes:[]).filter(n=>typeof n=='string').slice(0,8).map(n=>n.slice(0,120))}}catch{}}));
 return!ok?{st:'off'}:best.v>VER?{st:'new',...best}:{st:'same'}}
const db=()=>new Promise((r,x)=>{const q=indexedDB.open('pereval',1);q.onupgradeneeded=()=>q.result.createObjectStore('app');q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
// Большой файл: ждём, пока байты идут, и бросаем только после 40 секунд тишины
const big=async(u,on)=>{const c=new AbortController;let t;const wait=()=>{clearTimeout(t);t=setTimeout(()=>c.abort(),40000)};wait();try{const r=await fetch(u+'?t='+Date.now(),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error(r.status);if(!r.body?.getReader)return await r.text();const d=new TextDecoder,g=r.body.getReader(),p=[];let n=0,o=0;for(;;){const{done,value}=await g.read();if(done)break;wait();p.push(d.decode(value,{stream:!0}));n+=value.length;if(n-o>4e5){o=n;on?.(n/1048576)}}p.push(d.decode());return p.join('')}finally{clearTimeout(t)}};
async function apply(u,on){if(SITE){try{const g=await navigator.serviceWorker?.getRegistration();await g?.update()}catch{}try{for(const k of await caches.keys())if(k.startsWith('pereval-'))await caches.delete(k)}catch{}location.reload();return}
 on?.(0);const h=await big(u.src+'Pereval.html',on);if(h.length<2e5||!h.includes('<!--PEREVAL '+u.v+'-->'))throw Error('файл не тот');if(!u.sha||!crypto.subtle)throw Error('нельзя проверить файл');const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(h));if([...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')!==u.sha)throw Error('файл скачался с ошибкой');
 const b=await db();await new Promise((r,x)=>{const t=b.transaction('app','readwrite');t.objectStore('app').put({v:u.v,h},'app');t.oncomplete=r;t.onerror=()=>x(t.error)});b.close();localStorage.perevalUp=u.v;localStorage.perevalTry=0;location.reload()}
const booted=()=>{try{localStorage.perevalTry=0}catch{}};
return { APP, SITE, VER, NOTES, check, apply, booted };
})();
