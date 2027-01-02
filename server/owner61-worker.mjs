const GAME="https://lisan-arabic.github.io/lisan/pereval/play/";
const AUD="pereval-owner61";
const SESSION_MS=8*60*60*1000;
const nonceOK=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{43}$/.test(x);
const enc=new TextEncoder();
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json;charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
const text=(msg,status)=>new Response(msg,{status,headers:{"Content-Type":"text/plain;charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
// Hosted dispatch owns sign-in. Only the exact enrolled account, not arbitrary
// authenticated visitors or access by service credentials, can receive a ticket.
function isOwner(req,env){
 const id=req.headers.get("oai-authenticated-user-id"),email=req.headers.get("oai-authenticated-user-email");
 return !!id&&!!email&&typeof env.OWNER_EMAIL==="string"&&email.trim().toLowerCase()===env.OWNER_EMAIL.trim().toLowerCase();
}
function page(challenge){
 const cspNonce=b64(crypto.getRandomValues(new Uint8Array(18)));
 const content=challenge?'<p>Подтвердите вход в одиночный мир. Код действует только для начатого на вашем устройстве входа.</p><button id="issue">Подтвердить вход</button><div id="result" hidden><p>В браузере можно вернуться в игру. Для установленного Android-приложения скопируйте код и вставьте в окно входа.</p><textarea id="code" rows="4" readonly aria-label="Код подтверждения"></textarea><button id="copy">Скопировать код</button><a id="back" hidden>Вернуться в игру</a></div><p id="status" role="status"></p>':'<p>Откройте игру по ссылке владельца, зайдите в «Большой край» и начните вход.</p><a href="'+GAME+'?owner=1">Открыть игру</a>';
 const html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Перевал — вход владельца</title><style> *{box-sizing:border-box}body{margin:0;background:#14191c;color:#e9eff2;font:16px/1.55 system-ui;min-height:100vh;display:grid;place-items:center;padding:24px}main{width:min(100%,480px);background:#1f292e;border:1px solid #3d4a50;border-radius:18px;padding:26px}h1{font-size:25px;line-height:1.2;margin:0 0 16px}p{color:#c8d3d9}button,a{display:block;width:100%;padding:13px;margin:12px 0;background:#a93647;color:white;border:0;border-radius:10px;text-decoration:none;font:600 16px system-ui;text-align:center;cursor:pointer}button:disabled{opacity:.6}textarea{width:100%;padding:10px;background:#10181b;color:#fff;border:1px solid #53636a;border-radius:8px;resize:vertical;word-break:break-all} [hidden]{display:none!important}</style><main><h1>Перевал · личный вход</h1>'+content+'</main>'+(challenge?'<script nonce="'+cspNonce+'">const nonce='+JSON.stringify(challenge)+',game='+JSON.stringify(GAME)+';const $=id=>document.getElementById(id);$("issue").onclick=async()=>{$("issue").disabled=true;$("status").textContent="Подтверждение…";try{const r=await fetch("/issue",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nonce})});if(!r.ok)throw Error("Вход не подтверждён");const o=await r.json();$("code").value=o.ticket;$("result").hidden=false;$("back").href=game+"#owner61="+encodeURIComponent(o.ticket);$("back").hidden=false;$("status").textContent="Владелец подтверждён."; }catch(e){$("status").textContent=e.message;$("issue").disabled=false}};$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("code").value);$("status").textContent="Код скопирован."}catch{$("code").select();$("status").textContent="Скопируйте выделенный код."}}</script>':'')+'</html>';
 return new Response(html,{headers:{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'nonce-"+cspNonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(!isOwner(req,env))return text("Доступ разрешён только зарегистрированному владельцу игры.",403);
 if(req.method==="GET"&&url.pathname==="/"){const challenge=url.searchParams.get("challenge");return page(nonceOK(challenge)?challenge:null)}
 if(req.method!=="POST"||url.pathname!=="/issue")return text("Not found",404);
 if(req.headers.get("origin")!==url.origin||req.headers.get("content-type")?.split(";")[0]!=="application/json")return json({error:"Forbidden"},403);
 try{
   const raw=await req.text();if(raw.length>512)return json({error:"Bad request"},400);
   const {nonce}=JSON.parse(raw);if(!nonceOK(nonce))return json({error:"Bad request"},400);
   const now=Date.now(),payload={v:1,aud:AUD,role:"president",nonce,iat:now,exp:now+SESSION_MS};
   const key=await crypto.subtle.importKey("jwk",JSON.parse(env.OWNER_SIGNING_JWK),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
   const body=b64(enc.encode(JSON.stringify(payload)));
   const sig=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,enc.encode(body));
   return json({ticket:body+"."+b64(sig)});
 }catch{return json({error:"Cannot confirm owner"},400)}
}};
