// Разговор с жителями. Без загрузки отвечает Say53 (src/say.js); по желанию игрока подключается локальная модель.
// Вывод модели не является кодом: игровые действия ограничены списком intents.
const Mind53=(()=>{
 const file="https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",SIZE=1107409472,PART=67108864,STORE="npc-qwen-53",
 cdn="https://cdn.jsdelivr.net/npm/@wllama/", pc=location.origin==="http://127.0.0.1:8753";
 const places={s:"автомагазин",w:"мойка",v:"посёлок",o:"смотровая",f:"заправка",g:"мастерская"};
 const intents=["chat","follow","wait","cancel","resume","work",...Object.keys(places)];
 // на эти вопросы отвечает сама игра: модель не знает цен, имён и чужих кошельков
 const facts=new Set(["call","know","name","pay","price","where","last","job","work","time","ai","angry","go","sorry","rude"]);
 let engine,loading,stopLoad=null,request=0,talking=null,ambient=0,busy=false,progress="",automatic=false;
 const memory=new WeakMap(),S=Shifts53,C=City53;
 const ready=()=>pc||!!engine;
 function reset(){request++;talking=null;ambient=Date.now()+30000}
 // с кем можно говорить: человек, его место и номер появления (после замены прохожего номер другой)
 function candidates(w,p){
   const list=[],folk=w.folk,cab=w.cab51;
   function add(obj,res,walk=false){
     if(!obj||!res)return;
     const dist=Math.hypot(obj.x-p.x,obj.z-p.z);
     if(dist<=28)list.push({obj,res,name:res.name,walk,person:res,dist,birth:obj.birth53});
   }
   if(folk?.mesh.visible)for(const a of folk.list)if(a.on&&a.res)add(a,a.res,true);
   if(cab?.a.car.mesh.visible)add(cab.a.car,C.guest("Тимур","Таксист"));
   if(cab?.walk&&cab.stop)add(cab.walk,cab.stop.type==="food"?C.guest("Саид","Продавец кофе"):C.guest(cab.stop.job?.person.name||cab.rider?.person.name||"Амир","Пассажир"));
   for(const q of w.stops||[])if(places[q.kind]){const post=w.big?q.post53:null;if(!w.big||post)add(post||q,C.staff(q))}
   return list.sort((a,b)=>a.dist-b.dist);
 }
 const same=(w,p)=>talking&&candidates(w,p).some(a=>a.person===talking.person&&a.birth===talking.birth&&a.dist<(talking.obj.ai53==="follow"?28:a.res.staff?23:19));
 function nearest(w,p){
   if(S.page==="talk"&&talking&&!same(w,p)){talking=null;request++;S.hide();jn("Собеседник ушёл",1.6)}
   return candidates(w,p).find(a=>a.dist<(a.res.staff?19:15));
 }
 const withObj=(a)=>S.page==="talk"&&talking?.obj===a&&a.ai53!=="follow";
 async function resource(url,hash){
   const response=await fetch(url,{credentials:"omit"});if(!response.ok)throw Error("Не загрузился модуль");
   const blob=await response.blob();
   const sum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer())),v=>v.toString(16).padStart(2,"0")).join("");
   if(sum!==hash)throw Error("Проверка модуля не пройдена");
   return URL.createObjectURL(new Blob([blob],{type:url.endsWith(".wasm")?"application/wasm":"text/javascript"}));
 }
 // Модель хранится кусками по 64 МБ: оборвалась связь, докачка продолжится с последнего куска
 async function model(update,signal){
   const show=n=>update(progress="Загрузка · "+Math.floor(n/SIZE*100)+" % ("+Math.round(n/1e6)+" из "+Math.round(SIZE/1e6)+" МБ)");
   const pull=async(r,base)=>{const g=r.body.getReader(),out=[];let n=0;for(;;){const{done,value}=await g.read();if(done)break;out.push(value);n+=value.length;show(base+n)}return new Blob(out)};
   const cache=globalThis.caches?await caches.open(STORE).catch(()=>null):null;
   const whole=await(await cache?.match(file))?.blob();if(whole?.size===SIZE)return whole;
   const free=await navigator.storage?.estimate?.().catch(()=>null);
   if(cache){
     const parts=[],key=i=>file+"?part="+i,N=Math.ceil(SIZE/PART);
     for(let i=0;i<N;i++){const b=await(await cache.match(key(i)))?.blob(),len=Math.min(PART,SIZE-i*PART);parts.push(b?.size===len?b:null)}
     const left=parts.reduce((a,b,i)=>a+(b?0:Math.min(PART,SIZE-i*PART)),0);
     if(left&&free?.quota&&free.quota-free.usage<left*1.05)throw Error("Не хватает места: нужно ещё "+Math.ceil(left/1e6)+" МБ");
     navigator.storage?.persist?.().catch?.(()=>{});
     for(let i=0;i<N;i++){
       if(parts[i])continue;
       const a=i*PART,len=Math.min(PART,SIZE-a),r=await fetch(file,{credentials:"omit",signal,headers:{Range:"bytes="+a+"-"+(a+len-1)}});
       if(r.status!==206)throw Error(r.ok?"Сервер не отдаёт файл частями":"Не удалось получить модель");
       const b=await pull(r,a);if(b.size!==len)throw Error("Связь оборвалась");
       await cache.put(key(i),new Response(b));
       parts[i]=await(await cache.match(key(i))).blob();
     }
     const blob=new Blob(parts);if(blob.size!==SIZE)throw Error("Неполная загрузка");return blob;
   }
   const r=await fetch(file,{credentials:"omit",signal});if(!r.ok)throw Error("Не удалось получить модель");
   const blob=await pull(r,0);if(blob.size!==SIZE)throw Error("Неполная загрузка");return blob;
 }
 async function load(update){
   if(engine||pc)return;
   if(loading)return loading;
   if(!globalThis.crypto?.subtle||!globalThis.WebAssembly)throw Error("Это устройство не поддерживает нейросеть");
   const stopper=stopLoad=new AbortController;
   loading=(async()=>{
     const urls=[];
     try{
       const part=async(path,hash)=>{const u=await resource(cdn+path,hash);urls.push(u);return u};
       const mod=await part("wllama@4.1.0/esm/index.min.js","2ecbe275d43cfcfb853d431dc4a988bfb39252410b4d647f51db867aa7d117c7");
       const {Wllama}=await import(mod);
       const fast=typeof WebAssembly.Suspending==="function";
       const wasm=fast?await part("wllama@4.1.0/esm/wasm/wllama.wasm","4479bbad00e1d88b434c846313ceac3e47b4fb96107e691546e78ea3d99f62f5"):await part("wllama-compat@4.1.0/wasm/wllama.wasm","2e2607e958db4acb1938fdda61bced292eefbde8d79bb6e3293db2392be8cd3d");
       const br=new Wllama({default:wasm});
       if(!fast)br.setCompat({wasm,worker:await part("wllama-compat@4.1.0/wasm/wllama.js","38a3626b134c49d81ec9e1f96b58d63613afd23b7e76e8e2677cd59fb6d76212")});
       const blob=await model(update,stopper.signal);
       update(progress="Запуск модели…");
       await br.loadModel([blob],{n_threads:1,n_ctx:1536,n_batch:128});
       engine=br;
     }finally{urls.forEach(u=>URL.revokeObjectURL(u));loading=null;stopLoad=null;progress=""}
   })();return loading;
 }
 async function unload(){const e=engine;engine=null;try{await e?.exit?.()}catch{}}
 function state(a){
   let log=memory.get(a.person);
   if(!log)memory.set(a.person,log={lines:[]});
   return log.lines;
 }
 const schema={type:"object",properties:{action:{type:"string",enum:intents},reply:{type:"string"}},required:["action","reply"],additionalProperties:false};
 // кто говорит и что с ним сейчас: модель получает это из игры
 function persona(a){
   const r=a.res,m=C.mem(r.id),n=C.news[0];
   return ("Ты "+r.name+", "+r.job.toLowerCase()+", живёшь на острове Большой край. Сейчас: "+Say53.doing(r)+". Самочувствие: "+Say53.mood(r)+". Время: "+C.phase()+". "+(m.n?"Собеседника зовут "+m.n+". ":"")+(m.t>1?"Вы уже знакомы. ":"")+(n?"Новость: "+n.text+". ":"")).slice(0,420);
 }
 async function infer(a,lines,onlyChat=false){
   const names=Object.entries(places).map(([k,n])=>k+"="+n).join(", ");
   const prompt=persona(a)+"Говори только по-русски, кратко и естественно. Ответь в JSON с action и reply. "+(onlyChat?"Только chat.":"chat=беседа, cancel=игрок передумал, work=показать вакансии. "+(a.walk?"follow=идти за игроком, wait=ждать, resume=идти по делам. ":"")+"Места: "+names+". Если неясно, спроси. Не обещай недоступных действий.")+" До 15 слов.";
   const messages=[{role:"system",content:prompt.slice(0,1040)},...lines.slice(-5).map(([me,content])=>({role:me?"assistant":"user",content:content.slice(0,240)}))];
   let res;
   if(pc){
     const r=await fetch("/npc",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages}),signal:AbortSignal.timeout(60000)});
     if(!r.ok)throw Error("Ошибка сервера");res=await r.json();
   }else{
     const r=await engine.createChatCompletion({messages,temperature:.42,max_tokens:90,chat_template_kwargs:{enable_thinking:false},response_format:{type:"json_schema",json_schema:{name:"npc",schema,strict:true}}});
     res=JSON.parse(r.choices[0].message.content);
   }
   if(!intents.includes(res.action)||typeof res.reply!=="string"||!/[а-яё]/i.test(res.reply)||/[a-z\u3400-\u9fff<>]/i.test(res.reply))throw Error("Повторите вопрос по-русски");
   return {action:res.action,reply:res.reply.slice(0,240)};
 }
 // ответ модели ждём недолго; сама она досчитает в фоне, до тех пор busy не даёт новый запрос
 function think(a,lines){
   busy=true;const job=infer(a,lines).finally(()=>{busy=false});
   return Promise.race([job,new Promise((_,x)=>setTimeout(()=>x(Error("Долго думает")),pc?45000:25000))]);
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
   if(places[act]||act==="shop"){
     if(H.job||S.active||I.goal33?.job)return {note:"",say:"Сначала закончи заказ, потом покажу дорогу."};
     let q=null;
     if(act==="shop"){const d=(S.world.folk?.doors||[]).filter(v=>v.id===id).sort((x,y)=>gone(x)-gone(y))[0];if(d)q={x:d.x,z:d.z,n:C.label(id)[0].toUpperCase()+C.label(id).slice(1)}}
     else q=S.world.stops.filter(v=>v.kind===act).sort((x,y)=>gone(x)-gone(y))[0];
     if(!q)return {note:"",say:act==="shop"?"Поблизости такой вывески не видел. Лучше искать в центре Каменграда.":"Здесь такого нет."};
     if(gone(q)<16)return {note:"",say:"Так вот же, рядом: "+q.n+"."};
     S.gps(q,"npc53");return {note:"Маршрут · "+q.n,say:"Отметил на карте: "+q.n+", "+Roam.dist(gone(q))+" по прямой."+(act==="shop"&&C.biz(id)[1]<1?" Правда, там сейчас пусто.":"")};
   }
   if(act==="chat"||!["follow","wait","resume"].includes(act))return {note:""};
   if(!a.walk)return {note:"",say:"Не могу сейчас отойти. Что ещё подсказать?"};
   a.obj.ai53=act==="resume"?null:act;a.obj.re=0;
   if(act!=="wait"){a.obj.hold=0;a.obj.wait53=0}
   return {note:act==="follow"?"Идёт за вами по тротуарам и переходам":act==="wait"?"Ожидает":"Пошёл по своим делам"};
 }
 function open(a){
   if(!a)return;
   talking=a;const token=++request,m=C.mem(a.res.id),view=S.panel(a.name+" · "+a.res.job,"talk"),lines=state(a);
   if(a.walk&&a.obj.ai53!=="follow")a.obj.wait53=Date.now()+2000;
   m.t++;
   const log=S.el(view,"div","","log"),info=S.el(view,"p",ready()?"Нейросеть включена":Say53.doing(a.res)+"."),form=S.el(view,"form",""),input=S.el(form,"input","");
   input.placeholder="Скажите своими словами…";input.maxLength=240;
   const send=S.btn(form,"Сказать",null,"go");send.type="submit";
   const draw=()=>{log.replaceChildren();for(const [npc,msg] of lines.slice(-4))S.el(log,"p",(npc?a.name:"Вы")+" · "+msg,npc?"npc":"")};
   const valid=()=>request===token&&S.page==="talk"&&talking===a&&a.obj.birth53===a.birth&&!!same(S.world,Me());
   draw();
   const ask=async text=>{
     if(!valid()||!text||send.disabled)return;
     const refusal=Say53.refusal(text);if(refusal)stop(a);
     input.value="";const before=lines.slice();lines.push([0,text]);draw();
     let r=Say53.reply(a.res,a.walk,text,before);
     const goal=Say53.goal(text);
     if(ready()&&!busy&&!refusal&&!goal&&r.action==="chat"&&!facts.has(m.l)){
       send.disabled=true;info.textContent=a.name+" думает…";
       try{const v=await think(a,lines);if(v.action!=="cancel"||Say53.refusal(text))r=v}catch(e){console.warn("Диалог",e.message)}
       send.disabled=false;
       if(!valid())return;
     }
     const effect=apply(a,refusal?"cancel":r.action,goal?.id);
     if(effect.say)r.reply=effect.say;
     lines.push([1,r.reply]);lines.splice(0,Math.max(0,lines.length-8));draw();
     info.textContent=effect.note||(ready()?"":Say53.doing(a.res)+".");
     if(effect.jobs)S.btn(info,"Показать вакансии",S.list,"go");
   };
   form.onsubmit=e=>{e.preventDefault();ask(input.value.trim())};
   const row=S.el(view,"div","","chips"),quick=["Как дела?","Что нового?",a.walk?"Пойдём со мной":"Сколько платят?",a.walk?"Ты куда идёшь?":"Где ближайшая смотровая?","Есть работа?"];
   for(const q of quick)S.btn(row,q,()=>ask(q));
   if(a.res.staff&&I.offer43&&!W("#srv43").hidden)S.btn(row,W("#act43").textContent,()=>{S.hide();W("#act43").click()},"go");
   if(a.walk)S.btn(row,"Отменить просьбу",()=>ask("Отмена"));
   const speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
   if(speech)S.btn(row,"Продиктовать",()=>{
     if(!valid()||busy)return;
     if(!confirm("Диктовка использует распознавание речи браузера. Он может отправить звук своему сервису. Включить микрофон?"))return;
     try{
       const mic=new speech();mic.lang="ru-RU";mic.interimResults=false;mic.continuous=false;
       mic.onresult=r=>{if(valid()){input.value=r.results[0][0].transcript.slice(0,240);info.textContent="Проверьте текст и нажмите «Сказать»."}};
       mic.onerror=()=>info.textContent="Диктовка недоступна. Введите текст.";
       mic.start();info.textContent="Слушаю…";
     }catch{info.textContent="Введите текст с клавиатуры."}
   });
   if(!pc)S.btn(row,"Нейросеть · "+(engine?"вкл":loading?"загрузка":"выкл"),brain);
 }
 // включение модели: отдельный экран, загрузка только по нажатию игрока
 function brain(){
   const back=talking,view=S.panel("Нейросеть","brain");
   const info=S.el(view,"p",engine?"Включена. Отвечает на свободные разговоры, на слабом телефоне думает долго.":progress||"Жители отвечают и без неё. С нейросетью разговор свободнее, но медленнее. Загрузка около 1,1 ГБ с Hugging Face и jsDelivr, лучше по Wi-Fi. Нужны свободная память и новый браузер. Переписка остаётся на устройстве. Это проба.");
   if(navigator.deviceMemory&&navigator.deviceMemory<4)S.el(view,"p","На этом устройстве мало памяти, игра может закрыться.");
   if(engine){
     const auto=S.btn(view,"Нейросеть в разговорах прохожих · "+(automatic?"вкл":"выкл"),()=>{automatic=!automatic;auto.textContent="Нейросеть в разговорах прохожих · "+(automatic?"вкл":"выкл")});
     S.btn(view,"Выключить",async()=>{await unload();brain()});
   }else if(loading)S.btn(view,"Остановить загрузку",()=>{stopLoad?.abort();info.textContent="Остановлено. Скачанное сохранено."});
   else S.btn(view,"Загрузить и включить",async e=>{
     e.target.disabled=true;info.textContent="Подготовка…";
     const job=load(msg=>{if(S.page==="brain")S.view.querySelector("p").textContent=msg});
     brain();
     try{await job;if(S.page==="brain")brain();else jn("Нейросеть включена",2)}
     catch(err){const text=err.name==="AbortError"?"Остановлено. Скачанное сохранено.":"Не получилось: "+(err.message||"ошибка")+". Жители отвечают без нейросети.";console.warn("Нейросеть",err);if(S.page==="brain"){brain();S.view.querySelector("p").textContent=text}else jn("Нейросеть не включилась",2)}
   },"go");
   if(!engine&&!loading&&globalThis.caches)caches.has(STORE).then(y=>{if(y&&S.page==="brain"&&!loading)S.btn(view,"Удалить скачанное",async()=>{await caches.delete(STORE);brain()})}).catch(()=>{});
   if(back&&S.world&&candidates(S.world,Me()).some(x=>x.person===back.person&&x.birth===back.birth))S.btn(view,"Назад к разговору",()=>open(back));
 }
 // беседа двух прохожих словами модели, если игрок это включил; обычные беседы ведёт Folk53
 async function idle(w,p,free){
   if(!automatic||busy||!ready()||!free||Date.now()<ambient)return;
   const q=w.folk?.pairs[0];if(!q)return;
   const near=candidates(w,p),a=near.find(x=>x.obj===q.a),b=near.find(x=>x.obj===q.b);if(!a||!b)return;
   ambient=Date.now()+55000;busy=true;q.t=40;
   try{
     const line=(await infer(a,[[0,"Начни беседу с собеседником "+b.name+" о "+["работе","погоде","дороге","городе"][Math.floor(Math.random()*4)]]],true)).reply;
     if(a.obj.chat!==q)return;
     q.t=12;w.folk.say(a.obj,line,6);
     const reply=(await infer(b,[[0,line]],true)).reply;
     if(b.obj.chat===q){w.folk.say(b.obj,reply,6);q.lines=[];q.t=6}
   }catch{q.t=0}finally{busy=false}
 }
 return {reset,nearest,with:withObj,idle,open,candidates,ready,load,model,get talking(){return talking},set test(e){engine=e}};
})();
window.__npc={City53,Say53,Mind53,Shifts53,Paths53};
