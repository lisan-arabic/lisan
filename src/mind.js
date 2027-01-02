// Локальная модель. Вывод не является кодом. Игровые действия ограничены списком.
const Mind53=(()=>{
 const file="https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",
 cdn="https://cdn.jsdelivr.net/npm/@wllama/", pc=location.origin==="http://127.0.0.1:8753";
 const people=["Иса","Зелим","Хасан","Аслан","Самир","Муса","Денис","Марат"];
 const places={s:"автомагазин",w:"мойка",v:"посёлок",o:"смотровая",f:"заправка",g:"мастерская"};
 const intents=["chat","follow","wait","cancel","resume","work",...Object.keys(places)];
 let engine,loading,request=0,talking=null,ambient=0,busy=false,progress="",current,automatic=false;
 const memory=new WeakMap(),S=Shifts53;
 function reset(){request++;talking=null;current=null;ambient=Date.now()+30000}
 function candidates(w,p){
   const list=[],folk=w.folk,cab=w.cab51;
   function add(obj,name,walk=false,person=obj){
     if(!obj)return;
     const dist=Math.hypot(obj.x-p.x,obj.z-p.z);
     if(dist<=28)list.push({obj,name,walk,person,dist,birth:obj.birth53});
   }
   if(folk?.mesh.visible)for(const a of folk.list)if(a.on&&!(cab?.walk&&a.k===(folk.officer?.k===folk.n-1?folk.n-2:folk.n-1)))
     add(a,a===folk.officer?"Полицейский":people[a.k%people.length],true);
   if(cab?.a.car.mesh.visible)add(cab.a.car,"Таксист Тимур",false,cab.driver);
   if(cab?.walk&&cab.stop)add(cab.walk,cab.stop.type==="food"?"Продавец":"Пассажир",false,cab.stop);
   for(const q of w.stops||[])if(places[q.kind])add(q,({s:"Продавец",w:"Мойщик",v:"Диспетчер",o:"Инспектор",f:"Заправщик",g:"Механик"})[q.kind],false,q);
   return list.sort((a,b)=>a.dist-b.dist);
 }
 function nearest(w,p){
   const arr=candidates(w,p);current=arr;
   if(S.page==="talk"&&talking&&!arr.some(a=>a.person===talking.person&&a.birth===talking.birth&&a.dist<19)){talking=null;request++;S.hide()}
   return arr.find(a=>a.dist<15);
 }
 function hold(a,p){
   if(!a.ai53&&!a.wait53)return false;
   const dist=Math.hypot(a.x-p.x,a.z-p.z);
   if(!Number.isFinite(dist)||dist>58){a.ai53=null;return false}
   if(talking?.obj===a&&S.page==="talk"&&a.ai53!=="follow")return true;
   if(a.ai53==="wait"||a.wait53>Date.now())return true;
   if(a.ai53==="follow"){
     const c=S.world.c;
     const delta=(p.x-a.x)*c.tx[a.i]+(p.z-a.z)*c.tz[a.i];
     if(Math.abs(delta)<3||S.world.jz[a.i]<9||S.world.curb[a.sd][a.i]<.7)return true;
     a.d=Math.sign(delta);return false;
   }
   return false;
 }
 async function resource(url,hash){
   const response=await fetch(url,{credentials:"omit"});if(!response.ok)throw Error("Не загрузился модуль");
   const blob=await response.blob();
   const sum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer())),v=>v.toString(16).padStart(2,"0")).join("");
   if(sum!==hash)throw Error("Проверка модуля не пройдена");
   return URL.createObjectURL(new Blob([blob],{type:url.endsWith(".wasm")?"application/wasm":"text/javascript"}));
 }
 async function load(update){
   if(engine||pc)return;
   if(loading)return loading;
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
       const cache=globalThis.caches?await caches.open("npc-qwen-53").catch(()=>null):null;
       let blob=await (await cache?.match(file))?.blob();
       if(blob?.size!==1107409472){
         const r=await fetch(file,{credentials:"omit"});if(!r.ok)throw Error("Не удалось получить модель");
         const reader=r.body.getReader();let size=0;
         const stream=new ReadableStream({async pull(ctrl){const {done,value}=await reader.read();if(done){ctrl.close();return}size+=value.length;update(progress="Модель · "+Math.floor(size/11074095)+"%");ctrl.enqueue(value)}});
         blob=await new Response(stream).blob();
         if(blob.size!==1107409472)throw Error("Неполная загрузка");
         if(cache)await cache.put(file,new Response(blob)).catch(()=>{});
       }
       update(progress="Запуск модели…");
       await br.loadModel([blob],{n_threads:1,n_ctx:1536,n_batch:128});
       engine=br;
     }finally{urls.forEach(u=>URL.revokeObjectURL(u));loading=null;progress=""}
   })();return loading;
 }
 function state(a){
   let log=memory.get(a.person);
   if(!log||log.birth!==a.birth||log.name!==a.name){log={birth:a.birth,name:a.name,lines:[]};memory.set(a.person,log)}
   return log.lines;
 }
 const schema={type:"object",properties:{action:{type:"string",enum:intents},reply:{type:"string"}},required:["action","reply"],additionalProperties:false};
 async function infer(a,lines,onlyChat=false){
   const names=Object.entries(places).map(([k,n])=>k+"="+n).join(", ");
   const prompt="Ты "+a.name+" в игре Перевал. Говори только по-русски, кратко и естественно. Ответь в JSON с action и reply. "+(onlyChat?"Только chat.":"chat=беседа, cancel=игрок передумал или отказался, уточни его желание. work=показать вакансии. "+(a.walk?"follow=следовать за игроком по тротуару, wait=ждать, resume=продолжить патруль. ":"")+"Для навигации выбери код места, даже если до этого шли вместе. Заправиться = f. Коды: "+names+". Если неясно, задай вопрос. Не обещай недоступных действий.")+" До 15 слов.";
   const messages=[{role:"system",content:prompt},...lines.slice(-5).map(([me,content])=>({role:me?"assistant":"user",content:content.slice(0,240)}))];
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
 function stop(a){
   if(a.walk){a.obj.ai53=null;a.obj.wait53=0}
   if(I.goal33?.npc53)Roam.goal(null);
 }
 function apply(a,act){
   if(act==="cancel"){stop(a);return "Просьба отменена"}
   if(act==="chat")return "";
   if(act==="work")return "work";
   if(places[act]){
     const q=S.world.stops.filter(q=>q.kind===act).sort((x,y)=>Math.hypot(x.x-F.x,x.z-F.z)-Math.hypot(y.x-F.x,y.z-F.z))[0];
     if(!q||H.job||S.active||I.goal33?.job)return "Нет свободного маршрута";
     S.gps(q,"npc53");return "Маршрут · "+q.n;
   }
   if(!a.walk)return "Этот собеседник не может идти за машиной";
   a.obj.ai53=act==="resume"?null:act;
   if(act==="follow"||act==="resume"){a.obj.still=0;a.obj.wait53=0;}
   return act==="follow"?"Идёт по тротуару до перекрёстка":act==="wait"?"Ожидает":"Продолжает путь";
 }
 function open(a){
   if(!a)return;
   talking=a;const token=++request,view=S.panel(a.name,"talk"),lines=state(a);
   if(a.walk)a.obj.wait53=Date.now()+2000;
   const log=S.el(view,"div",""),info=S.el(view,"p",progress),form=S.el(view,"form",""),input=S.el(form,"input","");
   input.placeholder="Скажите своими словами…";input.maxLength=240;
   const send=S.btn(form,"Отправить",null,"go");send.type="submit";
   const draw=()=>{log.replaceChildren();for(const [npc,msg] of lines.slice(-4))S.el(log,"p",(npc?a.name:"Вы")+" · "+msg)};
   const valid=()=>request===token&&S.page==="talk"&&talking===a;
   draw();
   const speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
   if(speech){
     S.btn(form,"Продиктовать",e=>{
       e.preventDefault();if(!valid()||busy)return;
       if(!confirm("Диктовка использует распознавание речи браузера. Он может отправить звук своему сервису. Включить микрофон?"))return;
       try{
         const mic=new speech();mic.lang="ru-RU";mic.interimResults=false;mic.continuous=false;
         mic.onresult=r=>{if(valid()){input.value=r.results[0][0].transcript.slice(0,240);info.textContent="Проверьте текст и нажмите «Отправить»."}};
         mic.onerror=()=>info.textContent="Диктовка недоступна. Введите текст.";
         mic.start();info.textContent="Слушаю…";
       }catch{info.textContent="Введите текст с клавиатуры."}
     }).type="button";
   }
   const auto=S.btn(view,automatic?"Разговоры рядом · вкл":"Разговоры рядом · выкл",()=>{automatic=!automatic;auto.textContent="Разговоры рядом · "+(automatic?"вкл":"выкл")});
   S.btn(view,"Остановить просьбу",()=>{stop(a);request++;S.hide();jn("Просьба отменена",2)});
   if(!engine&&!pc){
     form.hidden=true;auto.hidden=true;
     info.textContent="Qwen3 1.7B · загрузка около 1,1 ГБ с Hugging Face и jsDelivr. Нужны свободная память и стабильная сеть. Переписка остаётся на устройстве.";
     const start=S.btn(view,"Загрузить и включить",async()=>{
       start.disabled=true;info.textContent="Подготовка…";
       try{await load(msg=>info.textContent=msg);if(valid())open(a)}
       catch(e){info.textContent="Модель не запустилась. Проверьте сеть, свободную память и обновление браузера.";start.disabled=false;console.warn(e)}
     },"go");return;
   }
   form.onsubmit=async e=>{
     e.preventDefault();const text=input.value.trim();if(!valid()||!text||send.disabled)return;

     const refusal=/(^|[\s,.!])(передумал[аи]?|не хочу|не надо|не ид[иё]м|отмен[аи]|не следуй|не поеду|не пойду)(?=$|[\s,.!?])/i.test(text);
     if(refusal)stop(a);
     if(busy){info.textContent=refusal?"Просьба отменена.":"Собеседник занят. Попробуйте чуть позже.";return}
     input.value="";lines.push([0,text]);draw();send.disabled=busy=true;info.textContent=refusal?"Просьба отменена. Собеседник отвечает…":"Собеседник отвечает…";
     try{


       const loc=[["f",/заправ|бензин|азс|топлив/i],["g",/ремонт|почини|мастерск|сервис/i],["s",/магазин|запчаст/i],["w",/мойк|помыть/i],["o",/смотров/i],["v",/пос[её]л/i]].find(e=>e[1].test(text));
       const goal=loc&&/где|куда|ближайш|покаж|найд|маршрут|довез|добра|проеха|путь/i.test(text);
       const r=goal&&!refusal?{action:loc[0],reply:""}:await infer(a,lines);
       if(!valid()||a.obj.birth53!==a.birth||!current?.some(x=>x.person===a.person&&x.dist<=19))return;
       const effect=apply(a,refusal?"cancel":r.action);
       if(refusal&&r.action!=="cancel"&&r.action!=="chat")r.reply="Хорошо, не идём. Что ты хочешь сделать?";
       else if(refusal&&!r.reply.includes("?"))r.reply+=" Что предпочитаешь?";
       if(effect.startsWith("Маршрут"))r.reply="Отметил на карте. "+effect+".";
       if(effect.startsWith("Нет свободного"))r.reply="Сейчас маршрут недоступен. Поищем другое место?";
       if(effect.startsWith("Этот собеседник"))r.reply="Не могу сейчас отойти. Что ещё подсказать?";
       lines.push([1,r.reply]);lines.splice(0,Math.max(0,lines.length-8));draw();
       info.textContent=effect==="work"?"":effect;
       if(effect==="work")S.btn(view,"Показать вакансии",S.list,"go");
     }catch(e){info.textContent=refusal?"Просьба отменена. Как поступим дальше?":"Нет ответа. Попробуйте спросить иначе.";console.warn(e)}
     finally{send.disabled=busy=false}
   };
 }
 async function idle(w,p,free){
   if(!automatic||busy||(!pc&&!engine)||!free||Date.now()<ambient||!current)return;
   const a=current.find(x=>x.walk),b=a&&current.find(x=>x!==a&&Math.hypot(a.obj.x-x.obj.x,a.obj.z-x.obj.z)<5);
   if(!b)return;
   const t=request;ambient=Date.now()+55000;busy=true;
   try{
     const line=(await infer(a,[[0,"Начни беседу с собеседником "+b.name+" о "+["работе","погоде","дороге","городе"][Math.floor(Math.random()*4)]]],true)).reply;
     if(t!==request||!current?.some(v=>v.person===a.person))return;
     jn(a.name+" · "+line,4);
     const reply=(await infer(b,[[0,line]],true)).reply;
     if(t===request&&current?.some(v=>v.person===b.person))jn(b.name+" · "+reply,4);
   }catch{}finally{busy=false}
 }
 return {reset,nearest,hold,idle,open};
})();
