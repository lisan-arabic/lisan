// Голос NPC: отдельный канал. Слушает одну реплику, отправляет её как обычный текст,
// читает ответ, затем снова слушает. Передача друзьям при этом приостановлена.
let npcVoiceSerial53=0;
function NpcVoice53({valid,ask,info,mic,audio,busy,view}){
 const recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 const native=globalThis.PerevalAndroid;
 const hasNative=typeof native?.npcListen==="function";
 const hasNativeVoice=typeof native?.npcSpeak==="function";
 const synth=globalThis.speechSynthesis;
 let enabled=false,closed=false,rec=null,timer=0,speaking=false,finishSpeech=null,speechTimer=0,seq=0,listening=false;
 let output=true;try{output=localStorage.getItem("perevalNpcAudio")!=="off"}catch{}
 let consent=false;
 const status=t=>{if(!closed&&valid())info.textContent=t};
 const draw=()=>{
   mic.textContent="Микрофон NPC: "+(enabled?(listening?"слушаю":"вкл"):"выкл");
   mic.setAttribute("aria-pressed",String(enabled));
   audio.textContent="Голос NPC: "+(output?"вкл":"выкл");
   audio.setAttribute("aria-pressed",String(output));
   mic.classList.toggle("on",enabled);audio.classList.toggle("on",output);
 };
 function stopRec(){
   clearTimeout(timer);timer=0;listening=false;seq=++npcVoiceSerial53;
   if(rec){const r=rec;rec=null;r.onresult=r.onend=r.onerror=r.onstart=null;try{r.abort()}catch{}}
   if(hasNative)try{native.npcStopListen()}catch{}
   draw();
 }
 function release(){Talk.suspendForNPC(false)}
 function off(){
   enabled=false;stopRec();if(!speaking)release();draw();
 }
 function stopSpeech(){
   clearTimeout(speechTimer);
   if(speaking){try{hasNativeVoice?native.npcStopSpeak():synth?.cancel()}catch{}}
   finishSpeech?.();finishSpeech=null;speaking=false;
 }
 function pause(){stopRec();}
 function resume(){
   if(!enabled||closed||!valid()||busy()||speaking||listening||timer)return;
   timer=setTimeout(()=>{timer=0;start()},350);
 }
 function receive(text){
   if(!enabled||closed||!valid())return;
   const value=String(text||"").trim().slice(0,800);
   stopRec();
   if(value){status("Вы: "+value);Promise.resolve(ask(value)).catch(()=>off());}
   else resume();
 }
 function error(message){
   off();status(message||"Распознавание речи недоступно. Введите текст.");
 }
 function start(){
   if(!enabled||closed||!valid()||document.hidden||busy()||speaking||listening)return;
   const id=seq=++npcVoiceSerial53;
   if(hasNative){
     try{
       listening=true;draw();status("Слушаю… Говорите по-русски.");
       native.npcListen(id);return;
     }catch{error("Android не смог включить микрофон. Введите текст.");return}
   }
   if(!recognition){error("Этот браузер не поддерживает распознавание. Откройте игру в Chrome или в новой версии APK.");return}
   try{
     const r=rec=new recognition();r.lang="ru-RU";r.interimResults=false;r.continuous=false;
     listening=true;draw();status("Слушаю… Говорите по-русски.");
     r.onresult=e=>{if(rec===r&&id===seq)receive(e.results?.[e.resultIndex||0]?.[0]?.transcript)};
     r.onend=()=>{if(rec!==r||id!==seq)return;rec=null;listening=false;draw();resume()};
     r.onerror=e=>{
       if(rec!==r||id!==seq)return;
       if(e.error==="no-speech"){stopRec();resume();return}
       error(e.error==="not-allowed"?"Разрешите микрофон в браузере. Пока можно писать.":"Распознавание не сработало. Повторите или введите текст.");
     };
     r.start();
   }catch{error("Не удалось запустить микрофон. Введите текст.")}
 }
 function toggle(){
   if(enabled){off();status("Микрофон NPC выключен.");return}
   if(!valid()||closed)return;
   if(!hasNative&&!recognition){error("Голосовой ввод здесь недоступен. Используйте Chrome или текст.");return}
   if(!consent){
     if(!confirm("Микрофон NPC распознаёт русскую речь и отправляет её в выбранный сервис распознавания устройства, если это требуется. Пока он включён, друзья не получают ваш микрофон. Включить?"))return;
     consent=true;
   }
   enabled=true;Talk.suspendForNPC(true);draw();
   start();resume();
 }
 function toggleAudio(){
   output=!output;try{localStorage.setItem("perevalNpcAudio",output?"on":"off")}catch{}
   if(!output){stopSpeech();resume()}draw();
   if(output&&!hasNativeVoice&&!synth)status("Озвучка недоступна на этом устройстве. Ответы будут текстом.");
 }
 function say(text){
   stopRec();stopSpeech();
   if(!output||closed||!valid())return Promise.resolve();
   if(!hasNativeVoice&&(!synth||!globalThis.SpeechSynthesisUtterance)){status("Озвучка недоступна: ответ показан текстом.");return Promise.resolve()}
   // При озвучке не транслируем синтезированный голос NPC друзьям.
   Talk.suspendForNPC(true);speaking=true;
   return new Promise(resolve=>{
     const id=seq=++npcVoiceSerial53;
     const end=()=>{if(!speaking)return;speaking=false;clearTimeout(speechTimer);finishSpeech=null;if(!enabled)release();resolve()};
     finishSpeech=end;
     speechTimer=setTimeout(()=>{status("Озвучка прервана.");stopSpeech()},45000);
     try{
       if(hasNativeVoice){native.npcSpeak(id,text);return}
       const msg=new SpeechSynthesisUtterance(text);msg.lang="ru-RU";msg.rate=.95;msg.pitch=.93;
       const voices=synth.getVoices?.()||[],ru=voices.find(v=>/^ru[-_]/i.test(v.lang))||voices.find(v=>v.lang==="ru");
       if(ru)msg.voice=ru;
       msg.onend=()=>{if(finishSpeech===end)end()};msg.onerror=()=>{if(finishSpeech===end){status("Не удалось озвучить ответ. Текст сохранён.");end()}};
       synth.speak(msg);
     }catch{status("Не удалось озвучить ответ. Текст сохранён.");end()}
   });
 }
 const nativeEvent=(id,type,text)=>{
   if(id!==seq||closed)return;
   if(type==="result")receive(text);
   else if(type==="listen-error"){if(text==="no-speech"){stopRec();resume()}else error(text||"Распознавание недоступно.")}
   else if(type==="spoken"||type==="speak-error"){if(type==="speak-error")status("Не удалось озвучить ответ. Текст сохранён.");finishSpeech?.();}
 };
 const visibility=()=>{if(document.hidden){off();stopSpeech();status("Микрофон выключен: игра неактивна.")}};
 document.addEventListener("visibilitychange",visibility);
 if(hasNative||hasNativeVoice)globalThis.__npcVoiceEvent=nativeEvent;
 const observer=globalThis.MutationObserver&&new MutationObserver(()=>{if(!valid())close()});
 if(observer&&view)observer.observe(view,{childList:true,attributes:true,attributeFilter:["hidden"]});
 const close=()=>{
   if(closed)return;closed=true;off();stopSpeech();observer?.disconnect();document.removeEventListener("visibilitychange",visibility);globalThis.removeEventListener?.("pagehide",close);
   if(globalThis.__npcVoiceEvent===nativeEvent)delete globalThis.__npcVoiceEvent;
 };
 globalThis.addEventListener?.("pagehide",close);
 draw();return {toggle,toggleAudio,say,pause,resume,close,interruptSpeech(){stopSpeech();resume()},interrupt(){off();stopSpeech()}};
}

// Разговор с жителями: явно обозначенный офлайн-режим и настоящая языковая модель.
// При включённой модели вся реплика передаётся ей, без предварительного подбора заготовок.
// Вывод модели не является кодом: игровые действия ограничены списком intents.
const Mind53=(()=>{
 const file="https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf",
 legacyFile="https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",
 SIZE=1107409472,PART=67108864,STORE="npc-qwen-53",RUNTIME="npc-qwen-runtime-60",
 // SHA-256 каждого блока получен из файла, целиком проверенного по LFS SHA-256:
 // b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897.
 // Проверка по блокам не требует выделять 1,1 ГБ непрерывной памяти на телефоне.
 PART_HASHES=["5abcd533151a14d21e1aba6552f4a38a6031d5cd8afcf2bd3067b999eb81ef0e", "feef28fcae420ef0b8b51e1ddade8c9c0952bddb3d1c9cda5b91cd608367bcc3", "f62ee3db73d1d1fc24d2247645509efc092ed0199164630f423bf17c43604c44", "83db00577466313488ee772ab4ff049dba64078e8c07d5367f4a681b288ef583", "8ef37de760f0064f2fc9ba3e93de23868e30fd31fde2047af74f6c7e7920fc0f", "a7797ff808bb492097066ecc943aad732b5f942011dc08cfc28b2d293f7e289b", "451d6400f2433cb552324088891b762d1664d56cc2a77c4c6574f4591f7094c3", "e7b09055ad48ecf4b85a852978a994e7ac26d0f169e805ebbd99ad2c6588875d", "eda2028518b13fcac5be444d7b288390c06e8d6404040d4fef751ff14e5ec329", "71428e0364c67b7fc90ee82f265407ff76f55d9e975aeadda40b3eafbfb339f7", "9432115f85e89683a42535c404701feb15a52223d46dca2d1f5cd5e46e711e6f", "9dfcde0709ac9cbf228b7458603c25b41e9381cc578b692078201d9f76d1bab8", "a391d22c599e4a83203054adf21478e5f6063ecabb33375919bdf378878d221d", "fc2806f785cea0fdb50802f43d81441a59ad86b5bd777f658a120ec83144cf7d", "a5133254caf23b88fc7338dd03560a58dbc2aed93820dbdb460d98b2a21e4afb", "eaedd6a6e41fcda6ffa028b51ce4f92e72e9bceb1196294a6696ba08b941053b", "ad3f3660b2ae0229596b3091be8ac24403dfd2e86c19954cdb87865f4b2c7d58"],
 cdn="https://cdn.jsdelivr.net/npm/@wllama/", pc=location.origin==="http://127.0.0.1:8753";
 const places={s:"автомагазин",w:"мойка",v:"посёлок",o:"смотровая",f:"заправка",g:"мастерская"};
 const intents=["chat","follow","wait","cancel","resume","work",...Object.keys(places),"p",...City53.SHOP.map((_,i)=>"shop"+i)];
 const MAX_TEXT=800, MAX_REPLY=650;
 let engine,loading,stopLoad=null,request=0,talking=null,ambient=0,busy=false,progress="",automatic=false,remote=null;
 let backgroundJob=null,worldEventContext=null;const seenEvents=new Map();
 const memory=new Map(),S=Shifts53,C=City53;
 let voiceSession=null;
 function closeVoice(){voiceSession?.close();voiceSession=null;}
 // Mobile WebViews/Safari share RAM with the 3D renderer. The 1.1 GB weights
 // alone are not the peak memory, and a killed renderer cannot run a timeout.
 function mobileClient(){
   const n=globalThis.navigator||{},ua=String(n.userAgent||"");
   return !!globalThis.PerevalAndroid||n.userAgentData?.mobile===true||/Android|iOS/i.test(String(n.userAgentData?.platform||""))||/Android|iPhone|iPad|iPod|Mobile/i.test(ua)||
     (/Mac/i.test(String(n.platform||ua))&&Number(n.maxTouchPoints)>1)||
     (Number(n.maxTouchPoints)>1&&globalThis.matchMedia?.("(pointer: coarse) and (hover: none)")?.matches===true);
 }
 const localAllowed=()=>!mobileClient()&&!(navigator.deviceMemory&&navigator.deviceMemory<8);
 const ready=()=>pc||!!remote||(localAllowed()&&!!engine);
 const serverMode=()=>pc||!!remote;
 function reset(){closeVoice();request++;talking=null;worldEventContext=null;seenEvents.clear();ambient=Date.now()+30000}
 // с кем можно говорить: человек, его место и номер появления (после замены прохожего номер другой)
 function candidates(w,p){
   const list=[],folk=w.folk,cab=w.cab51;
   function add(obj,res,walk=false){
     if(!obj||!res)return;
     const dist=Math.hypot(obj.x-p.x,obj.z-p.z);
     if(dist<=28)list.push({obj,res,name:res.name,walk,person:res,dist,birth:obj.birth53});
   }
   if(folk?.shown)for(const a of folk.list)if(a.on&&a.res)add(a,a.res,!a.driver59);
   if(cab?.a.car.mesh.visible)add(cab.a.car,C.guest("Тимур","Таксист"));
   if(cab?.walk&&cab.stop)add(cab.walk,cab.stop.type==="food"?C.guest("Саид","Продавец кофе"):C.guest(cab.stop.job?.person.name||cab.rider?.person.name||"Амир","Пассажир"));
   for(const q of w.stops||[])if(places[q.kind]){const post=w.big?q.post53:null;if(!w.big||post)add(post||q,C.staff(q))}
   return list.sort((a,b)=>a.dist-b.dist);
 }
 const same=(w,p)=>talking&&candidates(w,p).some(a=>a.person===talking.person&&a.birth===talking.birth&&a.dist<(talking.obj.ai53==="follow"?28:a.res.staff?23:19));
 function nearest(w,p){
   if(S.page!=="talk"){closeVoice();if(S.page!=="brain"){worldEventContext=null;talking=null;}}
   if(S.page==="talk"&&talking&&!same(w,p)){closeVoice();talking=null;request++;S.hide();jn("Собеседник ушёл",1.6)}
   return candidates(w,p).find(a=>a.dist<(a.res.staff?19:15));
 }
 const withObj=(a)=>S.page==="talk"&&talking?.obj===a&&a.ai53!=="follow";
 const hashBlob=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer())),v=>v.toString(16).padStart(2,"0")).join("");
 const verified=async(blob,hash,size)=>!!blob&&(size===undefined||blob.size===size)&&await hashBlob(blob)===hash;
 const abortCheck=signal=>{if(signal?.aborted)throw new DOMException("Остановлено","AbortError")};
 async function resource(url,hash,signal){
   let cache=null,blob=null;
   try{cache=await globalThis.caches?.open(RUNTIME);blob=await(await cache?.match(url))?.blob()}catch{}
   abortCheck(signal);
   if(!await verified(blob,hash)){
     const response=await fetch(url,{credentials:"omit",signal});if(!response.ok)throw Error("Не загрузился модуль");
     blob=await response.blob();if(!await verified(blob,hash))throw Error("Проверка модуля не пройдена");
     try{await cache?.put(url,new Response(blob))}catch{}
   }
   abortCheck(signal);
   return URL.createObjectURL(new Blob([blob],{type:url.endsWith(".wasm")?"application/wasm":"text/javascript"}));
 }
 // Загрузка отдельными проверяемыми блоками. Уже проверенные куски остаются при отмене;
 // старые части 53/59 используются только если совпадают по SHA-256.
 async function model(update,signal){
   if(!localAllowed())throw Error("Локальная модель отключена для защиты памяти устройства.");
   const show=(n,verb="Загрузка")=>update(progress=verb+" · "+Math.floor(n/SIZE*100)+" % ("+Math.round(n/1e6)+" из "+Math.round(SIZE/1e6)+" МБ)");
   if(!globalThis.caches)throw Error("В этом браузере нет безопасного постоянного кэша. Откройте игру по HTTPS.");
   const cache=await caches.open(STORE);
   const free=await navigator.storage?.estimate?.().catch(()=>null);
   const parts=[],key=i=>legacyFile+"?part="+i,N=PART_HASHES.length;
   if(N!==Math.ceil(SIZE/PART))throw Error("Неверный список контрольных сумм");
   let have=0;
   for(let i=0;i<N;i++){
     abortCheck(signal);
     const len=Math.min(PART,SIZE-i*PART);
     const b=await(await cache.match(key(i)))?.blob();
     if(await verified(b,PART_HASHES[i],len)){parts[i]=b;have+=len;show(have,"Проверка кэша")}
     else {parts[i]=null;if(b)await cache.delete(key(i))}
   }
   const left=SIZE-have;
   if(left&&free?.quota&&free.quota-free.usage<left+64*1024*1024)throw Error("Не хватает места: освободите ещё около "+Math.ceil((left+64*1024*1024)/1e6)+" МБ");
   if(left)navigator.storage?.persist?.().catch?.(()=>{});
   for(let i=0;i<N;i++){
     if(parts[i])continue;
     abortCheck(signal);
     const a=i*PART,len=Math.min(PART,SIZE-a),r=await fetch(file,{credentials:"omit",signal,headers:{Range:"bytes="+a+"-"+(a+len-1)}});
     if(r.status!==206){try{await r.body?.cancel()}catch{}throw Error(r.ok?"Сервер не отдаёт файл частями":"Не удалось получить модель")}
     const range=r.headers.get("Content-Range");
     if(range&&range!=="bytes "+a+"-"+(a+len-1)+"/"+SIZE){try{await r.body?.cancel()}catch{}throw Error("Неверный диапазон модели")}
     const g=r.body.getReader(),out=[];let n=0;
     try{for(;;){abortCheck(signal);const{done,value}=await g.read();if(done)break;n+=value.length;if(n>len)throw Error("Слишком большой блок модели");out.push(value);show(have+n)}}catch(e){try{await g.cancel()}catch{}throw e}
     const b=new Blob(out);
     if(!await verified(b,PART_HASHES[i],len))throw Error("Блок "+(i+1)+" не прошёл SHA-256; повторите загрузку");
     abortCheck(signal);
     await cache.put(key(i),new Response(b));parts[i]=await(await cache.match(key(i))).blob();have+=len;
   }
   abortCheck(signal);const blob=new Blob(parts);if(blob.size!==SIZE)throw Error("Неполная загрузка");return blob;
 }
 const PREF="perevalNpcModel60";
 const pref=()=>{try{return localStorage.getItem(PREF)||""}catch{return ""}};
 const choose=v=>{try{localStorage.setItem(PREF,v)}catch{}};
 function compatibility(){
   if(!localAllowed())return mobileClient()?"На телефоне тяжёлая локальная модель отключена во избежание вылетов. Можно общаться в ограниченном режиме или подключить свой сервер ИИ.":"Недостаточно оперативной памяти для 3D-игры вместе с локальной моделью (нужно не менее 8 ГБ по данным браузера).";
   if(!globalThis.crypto?.subtle||!globalThis.WebAssembly||!globalThis.caches)return "Нужен современный браузер с WebAssembly, SHA-256 и постоянным кэшем.";
   return "";
 }
 async function load(update=()=>{}){
   if(serverMode())return;
   const issue=compatibility();
   if(issue)throw Error(issue);
   if(engine)return;
   if(loading)return loading;
   const stopper=stopLoad=new AbortController;
   loading=(async()=>{
     const urls=[];let br;
     try{
       const part=async(path,hash)=>{const u=await resource(cdn+path,hash,stopper.signal);urls.push(u);return u};
       const mod=await part("wllama@4.1.0/esm/index.min.js","2ecbe275d43cfcfb853d431dc4a988bfb39252410b4d647f51db867aa7d117c7");
       const {Wllama}=await import(mod);abortCheck(stopper.signal);
       const fast=typeof WebAssembly.Suspending==="function";
       const wasm=fast?await part("wllama@4.1.0/esm/wasm/wllama.wasm","4479bbad00e1d88b434c846313ceac3e47b4fb96107e691546e78ea3d99f62f5"):await part("wllama-compat@4.1.0/wasm/wllama.wasm","2e2607e958db4acb1938fdda61bced292eefbde8d79bb6e3293db2392be8cd3d");
       br=new Wllama({default:wasm});
       if(!fast)br.setCompat({wasm,worker:await part("wllama-compat@4.1.0/wasm/wllama.js","38a3626b134c49d81ec9e1f96b58d63613afd23b7e76e8e2677cd59fb6d76212")});
       const blob=await model(update,stopper.signal);
       update(progress="Запуск проверенной модели…");abortCheck(stopper.signal);
       await br.loadModel([blob],{n_threads:globalThis.crossOriginIsolated?Math.max(1,Math.min(4,Math.floor((navigator.hardwareConcurrency||2)/2))):1,n_ctx:2048,n_batch:256});
       abortCheck(stopper.signal);
       engine=br;br=null;
     }finally{try{await br?.exit()}catch{}urls.forEach(u=>URL.revokeObjectURL(u));loading=null;stopLoad=null;progress=""}
   })();return loading;
 }
 async function unload(){stopLoad?.abort();const e=engine;engine=null;try{await e?.exit?.()}catch{}}
 // Понятное согласие один раз: загрузка не блокирует старт игры; последующие запуски
 // автоматически проверяют сохранённые блоки и запускают одну модель для всех NPC.
 let setupCard=null,setupStatus=null,setupButton=null,setupLater=null;
 function setupNotice(){
   if(setupCard||!document.createElement||!document.body)return;
   const card=setupCard=document.createElement("section");card.id="npcModel60";card.setAttribute("role","region");card.setAttribute("aria-label","Подготовка нейросети NPC");
   Object.assign(card.style,{position:"fixed",zIndex:"5000",left:"50%",top:"max(12px, env(safe-area-inset-top))",transform:"translateX(-50%)",width:"min(92vw, 460px)",boxSizing:"border-box",padding:"14px",borderRadius:"12px",background:"#192229",color:"#f4f6f7",border:"1px solid #52636b",boxShadow:"0 6px 24px #0008",font:"14px system-ui",textAlign:"left"});
   const h=document.createElement("strong");h.textContent="Живые разговоры с NPC";
   setupStatus=document.createElement("p");setupStatus.setAttribute("aria-live","polite");
   const desc=setupStatus;desc.style.margin="8px 0";desc.textContent="Бесплатная локальная модель, около 1,1 ГБ. Загрузку лучше выполнять по Wi-Fi. Текст обрабатывается на устройстве; короткая история хранится локально до суток, её можно удалить. На слабом телефоне ИИ может быть медленным.";
   const btn=document.createElement("button");setupButton=btn;btn.textContent="Загрузить ИИ";btn.type="button";
   const later=setupLater=document.createElement("button");later.textContent="Не сейчас";later.type="button";
   for(const b of [btn,later])Object.assign(b.style,{padding:"10px 12px",border:"1px solid #5a6a73",borderRadius:"8px",background:"#293b42",color:"white",marginRight:"8px",font:"inherit"});
   const close=()=>{card.remove();setupCard=setupStatus=setupButton=setupLater=null};
   btn.onclick=()=>{if(loading){choose("off");stopLoad?.abort();close();return}choose("on");prepare(true)};
   later.onclick=()=>{if(!loading&&!ready())choose("later");close()};
   card.append(h,desc,btn,later);document.body.append(card);
 }
 function prepare(showCard=false){
   if(serverMode()||engine||loading||!localAllowed())return;
   if(showCard)setupNotice();
   const report=t=>{if(setupStatus)setupStatus.textContent=t;if(S.page==="brain")S.view.querySelector("p").textContent=t};
   if(setupButton)setupButton.textContent="Остановить загрузку";if(setupLater)setupLater.textContent="Скрыть";
   load(report).then(()=>{
     report("Модель загружена. Первый ответ может занять время.");
     if(setupLater)setupLater.textContent="Закрыть";if(setupButton){setupButton.textContent="Готово";setupButton.onclick=()=>{setupCard?.remove();setupCard=setupStatus=setupButton=setupLater=null}}
     jn("Нейросеть NPC включена",2);
   }).catch(e=>{
     report(e.name==="AbortError"?"Загрузка остановлена. Проверенные части сохранены.":"ИИ не запущен: "+(e.message||"ошибка")+". Доступен ограниченный офлайн-разговор.");
     if(setupLater)setupLater.textContent="Не сейчас";if(setupButton){setupButton.textContent="Повторить";setupButton.onclick=()=>{choose("on");prepare(true)}}
     if(!setupCard)jn("Не удалось запустить ИИ NPC. Настройки в диалоге.",3);
   });
 }
 function startup(){
   // Old consent is not a reason to reload an unsafe model after an update.
   // Keep the verified disk cache and preferences; never allocate it on mobile.
   if(!localAllowed()){void unload();return}
   if(serverMode()||engine||loading)return;
   if(pref()==="on"){const issue=compatibility();if(issue){setupNotice();if(setupStatus)setupStatus.textContent=issue+" ИИ не запущен."}else prepare(true);}
   else if(!pref()){setupNotice();const issue=compatibility();if(issue&&setupStatus)setupStatus.textContent=issue+" Можно играть в ограниченном офлайн-режиме."}
 }
 // История принадлежит устойчивому ID NPC (а не временной 3D-модели).
 const HISTORY_KEY="perevalNpcHistory60",HISTORY_TTL=86400000;
 function savedHistory(){
   try{
     const obj=JSON.parse(localStorage.getItem(HISTORY_KEY)||"{}");
     if(!obj||typeof obj!=="object"||Array.isArray(obj))return {};
     return Object.fromEntries(Object.entries(obj).filter(([id,v])=>id.length<100&&v&&Number.isFinite(v.at)&&Date.now()-v.at>=0&&Date.now()-v.at<HISTORY_TTL&&Array.isArray(v.lines)).sort((a,b)=>b[1].at-a[1].at).slice(0,32));
   }catch{return {}}
 }
 function state(a){
   const id=String(a.res.id);
   if(!memory.has(id)){
     if(memory.size>=80)memory.delete(memory.keys().next().value);
     const old=savedHistory()[id]?.lines||[];
     memory.set(id,old.filter(v=>Array.isArray(v)&&[0,1].includes(v[0])&&typeof v[1]==="string").slice(-8).map(v=>[v[0],v[1].slice(0,800)]));
   }
   return memory.get(id);
 }
 function remember(a,lines){
   if(serverMode())return;
   try{
     const id=String(a.res.id),saved=savedHistory();
     delete saved[id];if(lines.length)saved[id]={at:Date.now(),lines:lines.slice(-8)};
     const entries=Object.entries(saved).sort((a,b)=>b[1].at-a[1].at).slice(0,32);
     localStorage.setItem(HISTORY_KEY,JSON.stringify(Object.fromEntries(entries)));
   }catch{}
 }
 const schemaFor=allowed=>({type:"object",properties:{reply:{type:"string"},action:{type:"string",enum:allowed}},required:["reply","action"],additionalProperties:false});
 function persona(a){
   const r=a.res,m=C.mem(r.id),n=C.news[0];
   return "Ты "+r.name+", "+r.job+". "+C.phase()+", "+Say53.doing(r)+". "+Say53.mood(r)+". "+
     (m.n?"Игрок "+m.n+". ":"")+(r.last?"Недавнее дело: "+r.last+". ":"")+(n?"Новость: "+n.text+". ":"")+
     (a.obj?.ai53?"Текущее поручение: "+a.obj.ai53+". ":"");
 }
 function allowedFor(a,onlyChat){
   if(Array.isArray(onlyChat))return onlyChat;
   if(onlyChat)return ["chat"];
   const available=new Set((S.world?.stops||[]).map(s=>s.kind)),shops=new Set((S.world?.folk?.doors||[]).map(d=>d.id)),jobs=S.dialogueFacts?.();
   return ["chat","cancel","work",...(a.walk&&!a.obj?.customer58?["follow","wait","resume"]:[]),...(jobs?.available?.some(j=>j.kind==="p")?["p"]:[]),...Object.keys(places).filter(k=>available.has(k)),...C.SHOP.map((_,i)=>shops.has(i)?"shop"+i:null).filter(Boolean)];
 }
 function context(a,onlyChat,event){
   const jobs=S.dialogueFacts?.();
   const actions=["chat: вопрос, беседа или отказ (по умолчанию)"];
   if(Array.isArray(onlyChat)){
     if(onlyChat.includes("wait"))actions.push("wait: ждать");
     if(onlyChat.includes("resume"))actions.push("resume: вернуться");
   }else if(!onlyChat){
     actions.push("cancel: отменить просьбу","work: вакансии");
     if(a.walk&&!a.obj?.customer58)actions.push("follow: игрок просит идти ЗА НИМ","wait: просит остаться","resume: отпускает к делам");
     if(jobs?.available?.some(j=>j.kind==="p"))actions.push("p: где полицейский пост");
     const available=new Set((S.world?.stops||[]).map(s=>s.kind));
     actions.push(...Object.entries(places).filter(([k])=>available.has(k)).map(([k,n])=>k+": путь к "+n));
     const shops=new Set((S.world?.folk?.doors||[]).map(d=>d.id));
     actions.push(...C.SHOP.map((q,i)=>shops.has(i)?"shop"+i+": "+q[1]:null).filter(Boolean));
   }
   const facts=onlyChat?"":jobs?(jobs.online?" Онлайн без зарплат и полиции.":" Вакансии: "+jobs.available.map(j=>j.title+" от "+j.wage+" ₽").join(", ")+". "+(jobs.current?"Работа игрока: "+jobs.current.title+", "+jobs.current.rank+". ":"Игрок не трудоустроен. ")+(jobs.available.some(j=>j.kind==="p")?"Штрафы 120 ₽ за скорость, 180 ₽ за красный. ":"")+"Роль президента выдаёт только сервер."):"";
   const prices=onlyChat?"":C.SHOP.map((q,i)=>q[4]+" "+C.price(i)+"₽"+(C.biz(i)[1]===0?" (нет)":"")).join(", ");
   const examples=onlyChat?"":" «Что думаешь?» chat; «Составь компанию» follow; «Не ходи за мной» cancel; «Останься тут» wait; «Иди по делам» resume; «Где участок?» p.";
   return persona(a)+(a.obj?.customer58?" Ты занят обслуживанием.":"")+(event?" Событие: "+event:"")+facts+(prices?" Цены: "+prices+".":"")+
     " Ответь коротко по-русски, одним естественным предложением. Учти историю, отрицания, смену плана. Только chat без явной просьбы. Не выдумывай факты или права, не говори о выполненном действии. "+
     actions.join("; ")+". "+examples+" JSON reply,action. /no_think";
 }
 function messagesFor(a,lines,onlyChat=false,event=null){
   // Последнее сообщение передаётся целиком, история обрезается целыми парами.
   let budget=1100,history=[];
   for(let i=lines.length-1;i>=0&&history.length<6;i--){
     const [npc,content]=lines[i],v=String(content).slice(0,MAX_TEXT);
     if(budget-v.length<0&&history.length)break;
     budget-=v.length;history.unshift({role:npc?"assistant":"user",content:v});
   }
   while(history[0]?.role==="assistant")history.shift();
   return [{role:"system",content:context(a,onlyChat,event)},...history];
 }
 async function infer(a,lines,onlyChat=false,signal,event=null){
   const allowed=allowedFor(a,onlyChat),messages=messagesFor(a,lines,onlyChat,event);
   let res;
   if(serverMode()){
     const headers={"Content-Type":"application/json"};if(remote)headers.Authorization="Bearer "+remote.token;
     const r=await fetch(remote?.url||"/npc",{method:"POST",headers,credentials:"omit",body:JSON.stringify({messages,allowed}),signal});
     if(!r.ok)throw Error("Сервер нейросети недоступен");res=await r.json();
   }else{
     if(!localAllowed()||!engine)throw Error("Локальная нейросеть недоступна на этом устройстве");
     const r=await engine.createChatCompletion({messages,temperature:.15,max_tokens:96,abortSignal:signal,chat_template_kwargs:{enable_thinking:false},response_format:{type:"json_schema",json_schema:{name:"npc",schema:schemaFor(allowed),strict:true}}});
     res=JSON.parse(r.choices[0].message.content);
   }
   if(!res||!intents.includes(res.action)||typeof res.reply!=="string"||!/[а-яё]/i.test(res.reply)||res.reply.length>MAX_REPLY||/[<>\u3400-\u9fff]/.test(res.reply))throw Error("Модель вернула некорректный ответ");
   if(!allowed.includes(res.action)){if(onlyChat===true)return {action:"chat",reply:res.reply.trim()};throw Error("Модель предложила недоступное действие")}
   if(onlyChat===true)return {action:"chat",reply:res.reply.trim()};
   // Движок принимает только разрешённое намерение; модель никогда не получает права на код, деньги, роли или координаты.
   if(!Array.isArray(onlyChat)&&!a.walk&&["follow","wait","resume"].includes(res.action))return {action:"chat",reply:"Я не могу сейчас уйти со своего места. Могу подсказать дорогу или поговорить."};
   const shop=/^shop(\d+)$/.exec(res.action);
   return {action:shop?"shop":res.action,id:shop?+shop[1]:undefined,reply:res.reply.trim()};
 }
 // Ограничиваем ожидание даже когда браузерный движок игнорирует AbortSignal.
 // Отключаем слишком медленный локальный движок, но сохраняем проверенный кэш.
 async function boundedInfer(a,lines,allowed,ctrl,event,ms){
   let timer;
   const limit=new Promise((_,reject)=>{timer=setTimeout(()=>{
     ctrl.abort();const error=Error("Модель не успела ответить");error.code="NPC_TIMEOUT";
     if(!serverMode()){choose("off");void unload();jn("Локальный ИИ слишком медленный. Доступен офлайн-разговор.",4)}
     reject(error);
   },ms)});
   try{return await Promise.race([infer(a,lines,allowed,ctrl.signal,event),limit])}finally{clearTimeout(timer)}
 }
 function think(a,lines,event,isValid,chatOnly=false){
   const ctrl=new AbortController();let timer;
   const job=(async()=>{
     if(backgroundJob)await backgroundJob.catch(()=>{});
     if(busy)throw Error("Нейросеть ещё обрабатывает предыдущую реплику");
     abortCheck(ctrl.signal);if(!isValid())throw Error("Разговор завершён");busy=true;
     try{return await boundedInfer(a,lines,chatOnly,ctrl,event,serverMode()?60000:20000)}finally{busy=false}
   })().finally(()=>clearTimeout(timer));
   return Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>{ctrl.abort();reject(Error("Модель не успела ответить"))},serverMode()?65000:25000)})]);
 }
 // Контракт Dot: настоящие события игрового мира, единственный актёр, одно
 // обращение на ID события. Текст модели не определяет физику и не меняет права.
 const eventKinds={road_blocked:"Игрок перекрыл проезд, водитель безопасно вышел и подошёл.",road_cleared:"Игрок освободил дорогу, водитель может вернуться к машине.",greeting:"Ты заметил обращение находящегося рядом игрока."};
 const eventPrompt={road_blocked:"Вежливо попроси освободить дорогу.",road_cleared:"Поблагодари и попрощайся.",greeting:"Поздоровайся и спроси, чем помочь."};
 async function worldEvent(ev){
   const status=s=>({status:s});if(!ev||typeof ev.id!=="string"||!/^[a-zA-Z0-9_.:-]{1,100}$/.test(ev.id)||!Object.hasOwn(eventKinds,ev.kind)||typeof ev.current!=="function")return status("invalid");
   if(I?.online||!S.world)return status("unavailable");
   const w=S.world,p=Me(),a=candidates(w,p).find(x=>x.obj===ev.actor&&x.birth===ev.birth&&x.dist<=12);
   const current=()=>{try{return S.world===w&&!I?.online&&document.hidden!==true&&ev.current()===true&&candidates(w,Me()).some(x=>x.obj===a?.obj&&x.birth===a?.birth&&x.dist<=12)}catch{return false}};
   if(!a||!current())return status("stale");
   if(seenEvents.has(ev.id))return status("duplicate");
   if(!ready())return status("unavailable");
   if(busy||backgroundJob||S.page==="talk"||S.page==="brain"||!S.view.hidden)return status("busy");
   seenEvents.set(ev.id,true);if(seenEvents.size>128)seenEvents.delete(seenEvents.keys().next().value);
   const fact=eventKinds[ev.kind],epoch=request,ctrl=new AbortController();

   // Не изменяем движение NPC: Dot получает рекомендацию, сам проверяет сцену.
   busy=true;
   try{
     const allowed=ev.kind==="road_blocked"?["chat","wait"]:ev.kind==="road_cleared"?["chat","resume"]:["chat"];
     const r=await boundedInfer(a,[[0,eventPrompt[ev.kind]+" Одна короткая фраза."]],allowed,ctrl,fact,8000);
     if(!current()||epoch!==request||ctrl.signal.aborted||!S.view.hidden)return status("stale");
     if(ev.present!==false){
       // Открываем разговор только если игрок не занят другим интерфейсом.
       open(a,{reply:r.reply,fact});
     }
     return {status:"ok",reply:r.reply,action:r.action};
   }catch{return status("failed")}finally{busy=false}
 }
 function stop(a){
   if(a.walk){a.obj.ai53=null;a.obj.wait53=0}
   if(I.goal33?.npc53)Roam.goal(null);
 }
 const gone=(q)=>Math.hypot(q.x-Me().x,q.z-Me().z);
 // действие из списка. Возвращает {note, say}: строка под перепиской и, если нужно, точная реплика вместо сказанной
 function apply(a,act,id){
   if(act==="cancel"){stop(a);return {note:"Просьба отменена"}}
   if(act==="work")return {note:"",jobs:1};
   if(places[act]||act==="shop"||act==="p"){
     if(H.job||S.active||I.goal33?.job)return {note:"",say:"Сначала закончи заказ, потом покажу дорогу."};
     let q=null;
     if(act==="shop"){const d=(S.world.folk?.doors||[]).filter(v=>v.id===id).sort((x,y)=>gone(x)-gone(y))[0];if(d)q={x:d.x,z:d.z,n:C.label(id)[0].toUpperCase()+C.label(id).slice(1)}}
     else if(act==="p")q=S.places?.().filter(v=>v.kind==="p").sort((x,y)=>gone(x)-gone(y))[0];
     else q=S.world.stops.filter(v=>v.kind===act).sort((x,y)=>gone(x)-gone(y))[0];
     if(!q)return {note:"",say:act==="shop"?"Поблизости такой вывески не видел. Лучше искать в центре Каменграда.":"Здесь такого нет."};
     if(gone(q)<16)return {note:"",say:"Так вот же, рядом: "+q.n+"."};
     S.gps(q,"npc53");return {note:"Маршрут · "+q.n,say:"Отметил на карте: "+q.n+", "+Roam.dist(gone(q))+" по прямой."+(act==="shop"&&C.biz(id)[1]<1?" Правда, там сейчас пусто.":"")};
   }
   if(act==="chat"||!["follow","wait","resume"].includes(act))return {note:""};
   if(!a.walk||a.obj?.customer58)return {note:"",say:"Не могу сейчас отойти: у меня дело. Что ещё подсказать?"};
   a.obj.ai53=act==="resume"?null:act;a.obj.re=0;
   if(act!=="wait"){a.obj.hold=0;a.obj.wait53=0}
   return {note:act==="follow"?"Идёт за вами по тротуарам и переходам":act==="wait"?"Ожидает":"Пошёл по своим делам"};
 }
 function open(a,opening=null){
   if(!a||!S.world||!candidates(S.world,Me()).some(x=>x.obj===a.obj&&x.birth===a.birth&&x.dist<(a.res.staff?23:19)))return;
   closeVoice();
   talking=a;worldEventContext=opening?.fact||null;const token=++request,m=C.mem(a.res.id),view=S.panel(a.name+" · "+a.res.job,"talk"),lines=state(a);
   if(a.walk&&a.obj.ai53!=="follow")a.obj.wait53=Date.now()+2000;
   if(opening?.reply){lines.push([1,opening.reply]);lines.splice(0,Math.max(0,lines.length-20));}
   m.t++;
   const mode=S.el(view,"p",ready()?"ИИ · свободный разговор":!localAllowed()?"Безопасный режим · офлайн ограничен":loading?"ИИ загружается · офлайн ограничен":"ИИ не включён · офлайн ограничен");
   const log=S.el(view,"div","","log"),info=S.el(view,"p",Say53.doing(a.res)+"."),form=S.el(view,"form",""),input=S.el(form,"input","");
   input.placeholder="Скажите своими словами…";input.maxLength=MAX_TEXT;
   const send=S.btn(form,"Сказать",null,"go");send.type="submit";
   const draw=()=>{log.replaceChildren();for(const [npc,msg] of lines.slice(-8))S.el(log,"p",(npc?a.name:"Вы")+" · "+msg,npc?"npc":"");};
   const valid=()=>request===token&&S.page==="talk"&&talking===a&&a.obj.birth53===a.birth&&!!same(S.world,Me());
   let turn=0,pending=false;
   const speak=async text=>{if(valid())await voice.say(text)};
   draw();
   const cancel=()=>{
     if(!valid())return;
     turn++;pending=false;send.disabled=false;
     stop(a);voice.interrupt();
     info.textContent="Просьба отменена. Можно задать новый вопрос.";
     lines.push([0,"Отменить просьбу"],[1,"Просьба отменена."]);draw();
   };
   const ask=async raw=>{
     const text=String(raw||"").trim().slice(0,MAX_TEXT);
     if(!valid()||!text||pending)return;
     // Имя хранится только после явного представления, без догадки модели.
     const introduced=/^\s*(?:меня зовут|моё имя|мое имя|зови меня)\s+([а-яёa-z-]{2,20})[.!?]?\s*$/i.exec(text);
     if(introduced)m.n=introduced[1][0].toUpperCase()+introduced[1].slice(1);
     input.value="";const before=lines.slice(),serial=++turn;pending=true;send.disabled=true;lines.push([0,text]);draw();
     let r;
     let modelOn=ready();
     mode.textContent=modelOn?"ИИ · свободный разговор":!localAllowed()?"Безопасный режим · офлайн ограничен":loading?"ИИ загружается · офлайн ограничен":"ИИ не включён · офлайн ограничен";
     try{
       if(modelOn){
         info.textContent=a.name+" думает…";
         try{r=await think(a,lines,worldEventContext,()=>valid()&&serial===turn,!!introduced)}
         catch(e){
           if(e.code!=="NPC_TIMEOUT")throw e;
           modelOn=false;mode.textContent="ИИ не успел · офлайн ограничен";
           r=Say53.reply(a.res,a.walk,text,before);
           // При смене режима не исполняем догадку о действии.
           if(r.action!=="chat")r={action:"chat",reply:"ИИ не успел ответить. Повторите просьбу в ограниченном режиме."};
         }
       }else{
         r=Say53.reply(a.res,a.walk,text,before);r.id=Say53.goal(text)?.id;
       }
       if(!valid()||serial!==turn)return;
       const effect=apply(a,r.action,r.id);
       const answer=effect.say||r.reply||"Не знаю, как помочь.";
       lines.push([1,answer]);lines.splice(0,Math.max(0,lines.length-20));remember(a,lines);draw();
       info.textContent=effect.note||(modelOn?"Ответ нейросети":"Офлайн · ограниченное понимание");
       if(effect.jobs)S.btn(info,"Показать вакансии",S.list,"go");
       await speak(answer);
       if(r.action==="resume"&&valid()&&serial===turn){a.obj.wait53=0;closeVoice();talking=null;worldEventContext=null;request++;S.hide();}
     }catch(e){
       if(!valid()||serial!==turn)return;
       // Не маскируем сбой ИИ случайной репликой и не исполняем догадку.
       info.textContent=(e?.message||"Не удалось получить ответ")+". Попробуйте ещё раз или выберите офлайн-режим.";
       if(lines.at(-1)?.[0]===0&&lines.at(-1)?.[1]===text)lines.pop();draw();
     }finally{
       if(valid()&&serial===turn){pending=false;send.disabled=false;voice.resume();}
     }
   };
   form.onsubmit=e=>{e.preventDefault();if(!pending&&input.value.trim()){voice.pause();ask(input.value.trim())}};
   const row=S.el(view,"div","","chips");
   const mic=S.btn(row,"Микрофон NPC: выкл",null),audio=S.btn(row,"Голос NPC: вкл",null);
   mic.type=audio.type="button";
   const voice=voiceSession=NpcVoice53({valid,ask,info,mic,audio,busy:()=>pending,view});
   if(opening?.reply){info.textContent=opening.silent?"NPC обратился к вам · офлайн ограничен":"NPC обратился к вам";if(!opening.silent)void speak(opening.reply)}
   mic.onclick=()=>voice.toggle();audio.onclick=()=>voice.toggleAudio();
   for(const q of ["Как дела?","Что нового?",a.walk?"Пойдём со мной":"Сколько платят?","Есть работа?"])S.btn(row,q,()=>{if(!pending){voice.pause();ask(q)}});
   S.btn(row,"Отменить просьбу",cancel);
   S.btn(row,"Прервать озвучку",()=>voice.interruptSpeech());
   S.btn(row,"Закончить разговор",()=>{if(a.walk&&a.obj.ai53!=="follow")a.obj.wait53=0;closeVoice();talking=null;worldEventContext=null;request++;S.hide()});
   S.btn(row,"Забыть разговор",()=>{cancel();lines.length=0;delete m.n;try{const saved=savedHistory();delete saved[String(a.res.id)];localStorage.setItem(HISTORY_KEY,JSON.stringify(saved))}catch{}draw();info.textContent="История и имя удалены."});
   if(a.res.staff&&I.offer43&&!W("#srv43").hidden)S.btn(row,W("#act43").textContent,()=>{closeVoice();S.hide();W("#act43").click()},"go");
   S.btn(row,ready()||!localAllowed()?"Настройки ИИ":loading?"Загрузка ИИ":"Включить настоящий ИИ",brain,ready()?"":"go");
   // Закрытие через обычную панель работы, выход из машины или смену собеседника.
   const close=view.querySelector("header button");if(close){const old=close.onclick;close.onclick=e=>{if(a.walk&&a.obj.ai53!=="follow")a.obj.wait53=0;closeVoice();talking=null;worldEventContext=null;request++;old?.(e)}}
 }
 // включение модели: отдельный экран, загрузка только по нажатию игрока
 function brain(){
   closeVoice();
   const back=talking,view=S.panel("Нейросеть","brain");
   const info=S.el(view,"p",remote?"Сервер подключён · свободный разговор":pc?"Используется модель на компьютере. Текст диалога отправляется только на этот сервер.":engine?"Включена. Отвечает на свободные разговоры, на слабом телефоне думает долго.":progress||"Жители отвечают и без неё. С нейросетью разговор свободнее, но медленнее. Загрузка около 1,1 ГБ с Hugging Face и jsDelivr, лучше по Wi-Fi. Нужны свободная память и новый браузер. Переписка остаётся на устройстве. Это проба.");
   if(!serverMode()&&!localAllowed())info.textContent=compatibility();
   if(pc){S.el(view,"p","Модель запускается на компьютере через tools/npc53/Start.cmd. Для Android/iPhone нужна доступная браузерная модель или собственный сервер.");}
   else if(remote){
     S.el(view,"p","Подключён сервер: "+new URL(remote.url).host+". Текст отправляется туда, звук не отправляется этим каналом.");
     S.btn(view,"Отключить сервер",()=>{remote=null;brain()});
     const auto=S.btn(view,"ИИ в разговорах прохожих · "+(automatic?"вкл":"выкл"),()=>{automatic=!automatic;auto.textContent="ИИ в разговорах прохожих · "+(automatic?"вкл":"выкл")});
   }
   else if(!localAllowed()){S.el(view,"p","Локальный ИИ на этом устройстве не запускается. Текст и, если поддерживается, голос работают в ограниченном режиме.");}
   else if(engine){
     const auto=S.btn(view,"Нейросеть в разговорах прохожих · "+(automatic?"вкл":"выкл"),()=>{automatic=!automatic;auto.textContent="Нейросеть в разговорах прохожих · "+(automatic?"вкл":"выкл")});
     S.btn(view,"Выключить",async()=>{choose("off");await unload();brain()});
   }else if(loading)S.btn(view,"Остановить загрузку",()=>{choose("off");stopLoad?.abort();info.textContent="Остановлено. Скачанное сохранено."});
   else S.btn(view,"Загрузить и включить",async e=>{
     if(!confirm("Загрузить около 1,1 ГБ для бесплатного локального ИИ? Лучше использовать Wi-Fi."))return;choose("on");e.target.disabled=true;info.textContent="Подготовка…";
     const job=load(msg=>{if(S.page==="brain")S.view.querySelector("p").textContent=msg});
     brain();
     try{await job;if(S.page==="brain")brain();else jn("Нейросеть включена",2)}
     catch(err){const text=err.name==="AbortError"?"Остановлено. Скачанное сохранено.":"Не получилось: "+(err.message||"ошибка")+". Жители отвечают без нейросети.";console.warn("Нейросеть",err);if(S.page==="brain"){brain();S.view.querySelector("p").textContent=text}else jn("Нейросеть не включилась",2)}
   },"go");
   if(!serverMode()&&!engine&&!loading&&globalThis.caches)caches.has(STORE).then(y=>{if(y&&S.page==="brain"&&!loading)S.btn(view,"Удалить скачанное",async()=>{choose("off");await caches.delete(STORE);await caches.delete(RUNTIME);brain()})}).catch(()=>{});
   if(!pc&&!remote){
     S.el(view,"p","Мощный ИИ на своём компьютере/сервере (не нужно загружать модель на телефон). Требуются HTTPS-адрес и ключ доступа, который выдаёт владелец сервера. Введённый ключ хранится только в этой сессии.");
     const url=S.el(view,"input","");url.placeholder="https://ваш-сервер/npc";url.setAttribute("aria-label","Адрес сервера ИИ");url.maxLength=500;url.autocomplete="off";
     const key=S.el(view,"input","");key.type="password";key.placeholder="Ключ доступа";key.setAttribute("aria-label","Ключ доступа");key.maxLength=250;key.autocomplete="off";
     const connect=S.btn(view,"Подключить свой сервер",async()=>{
       if(connect.disabled)return;
       let endpoint;try{endpoint=new URL(url.value.trim());if(endpoint.protocol!=="https:"||endpoint.username||endpoint.password||endpoint.hash||endpoint.search||endpoint.pathname!=="/npc")throw Error()}catch{info.textContent="Нужен HTTPS-адрес вида https://сервер/npc.";return}
       const token=key.value.trim();if(!token){info.textContent="Введите ключ доступа.";return}
       if(!confirm("Текст разговора, роль NPC и нужные факты города будут отправляться на сервер "+endpoint.host+". Подключить?"))return;
       connect.disabled=true;info.textContent="Проверяю подключение…";
       try{
         const r=await fetch(endpoint.href,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},credentials:"omit",body:JSON.stringify({ping:true}),signal:AbortSignal.timeout(10000)});
         if(!r.ok||(await r.json()).ready!==true)throw Error("Нет подтверждения от сервера");
         if(S.page!=="brain"||!connect.isConnected)return;
         remote={url:endpoint.href,token};key.value="";brain();
       }catch(e){info.textContent="Не удалось подключиться. Проверьте HTTPS, ключ и разрешённый адрес игры."}
       finally{connect.disabled=false}
     },"go");
   }
   if(back&&S.world&&candidates(S.world,Me()).some(x=>x.person===back.person&&x.birth===back.birth))S.btn(view,"Назад к разговору",()=>open(back));
 }
 // беседа двух прохожих словами модели, если игрок это включил; обычные беседы ведёт Folk53
 async function idle(w,p,free){
   if(!automatic||busy||backgroundJob||!ready()||!free||Date.now()<ambient)return;
   const q=w.folk?.pairs[0];if(!q)return;
   const near=candidates(w,p),a=near.find(x=>x.obj===q.a),b=near.find(x=>x.obj===q.b);if(!a||!b)return;
   ambient=Date.now()+55000;q.t=40;
   backgroundJob=(async()=>{
     try{
       const line=(await boundedInfer(a,[[0,"Начни беседу с собеседником "+b.name+" о "+["работе","погоде","дороге","городе"][Math.floor(Math.random()*4)]]],true,new AbortController(),null,8000)).reply;
       if(a.obj.chat!==q||S.page==="talk")return;
       q.t=12;w.folk.say(a.obj,line,6);
     }catch{q.t=0}
   })();
   try{await backgroundJob}finally{backgroundJob=null}
 }
 return {reset,nearest,with:withObj,idle,open,candidates,ready,load,model,messagesFor,startup,worldEvent,localAllowed,get talking(){return talking},set test(e){engine=e}};
})();
window.__npc={City53,Say53,Mind53,Shifts53,Paths53};

// Запуск после появления меню. Автоматически только с ранее данным согласием.
if(document.createElement&&document.querySelector&&document.readyState) {const waitNpcStartup=()=>{if(document.querySelector("#boot")||!window.__g){setTimeout(waitNpcStartup,650);return}Mind53.startup()};setTimeout(waitNpcStartup,650);}
