const V='pereval-45-icon',F=['./','manifest.webmanifest','icon-192.png?v=red45','icon-512.png?v=red45','icon-180.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('pereval-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;const nav=e.request.mode=='navigate';
e.respondWith((async()=>{const c=await caches.open(V);try{const r=await fetch(e.request,nav?{cache:'no-cache'}:{});if(r.ok)c.put(nav?'./':e.request,r.clone());return r}catch{return(await c.match(nav?'./':e.request))||Response.error()}})())});
