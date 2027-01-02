// Рабочие места существуют только у остановок, отмеченных в текущем мире.
const Shifts53=(()=>{
 const roles={
  s:["Продавец",95,[["Пробил колесо, нужно доехать до сервиса","Ремкомплект","Баллон нитро","Канистра"],["Кончился бензин","Канистра","Баллон нитро","Ремкомплект"],["Нужен запас ускорения для заезда","Баллон нитро","Канистра","Ремкомплект"]]],
  f:["Заправщик",80,[["Клиент просит бензин","АИ-95","Дизель","Омыватель"],["Подъехал дизельный фургон","Дизель","АИ-95","Масло"]]],
  g:["Механик",125,[["Разряжен аккумулятор","Пусковое устройство","Манометр","Домкрат"],["Шина теряет давление","Манометр","Масляный фильтр","Сканер ошибок"],["Горит лампа неисправности двигателя","Сканер ошибок","Домкрат","Пылесос"]]],
  w:["Мойщик",90,[["На кузове песок","Смыть водой","Нанести воск","Протереть насухо"],["На кузове осталась пена","Ополоснуть","Нанести воск","Отполировать"]]],
  v:["Курьер",130],o:["Инспектор маршрута",145],p:["Полицейский",160]
 };
 for(const [id,row] of City53.SHOP.entries())roles["r"+id]=[row[6],Math.max(75,Math.min(130,75+Math.round(row[5]/5)))];
 const player=()=>Me(),pick=a=>a[Math.floor(Math.random()*a.length)],dist=q=>Math.hypot(q.x-player().x,q.z-player().z);
 const near=q=>!!q&&dist(q)<=(q.shopId!==undefined?7:Math.max(10,q.site?.r||0))&&Math.abs(player().vf)<1;
 const key=q=>q.id||`${q.kind}:${Math.round(q.x*10)}:${Math.round(q.z*10)}`;
 const bank=q=>q.shopId??(q.kind==="p"?"c":q.kind);
 const whole=v=>Number.isFinite(+v)?Math.max(0,Math.floor(+v)):0;
 const ledger=H.work53=H.work53&&typeof H.work53==="object"?H.work53:{};
 ledger.paid=whole(ledger.paid);ledger.count=whole(ledger.count);
 const cooldown=ledger.cooldown=Object.fromEntries(Object.entries(ledger.cooldown||{}).filter(([k,v])=>typeof k==="string"&&Number.isFinite(v)&&v>Date.now()&&v<Date.now()+60000).slice(-80));
 for(const k of ["jobs","done"]){const o=ledger[k]&&typeof ledger[k]==="object"?ledger[k]:{};ledger[k]={};for(const q in roles)if(whole(o[q]))ledger[k][q]=whole(o[q])}
 // разряд растёт от числа выполненных поручений в этой профессии
 const ranks=[[0,"стажёр",1],[3,"работник",1.1],[8,"опытный",1.25],[16,"мастер",1.45]];
 const rank=k=>{const n=ledger.done[k]||0,i=ranks.filter(r=>n>=r[0]).length-1;return {name:ranks[i][1],k:ranks[i][2],n,next:ranks[i+1]?.[0]}};
 const wage=k=>Math.round(roles[k][1]*rank(k).k*City53.bonus(k[0]==="r"?+k.slice(1):k));
 const jobsites=new Map();
 let world=null,session=null,shift=null,mode="",next=0,target=null;
 function police(){return typeof WorldPolice58!=="undefined"?WorldPolice58:null}
 function places(){
   for(const d of world.folk?.doors||[])if(City53.SHOP[d.id])jobsites.set(d.key,{id:d.key,kind:"r"+d.id,shopId:d.id,x:d.x,z:d.z,n:City53.label(d.id),p:d.p});
   const post=police()?.recruitment(world,player());if(post)jobsites.set(key(post),post);
   return [...world.stops.filter(q=>roles[q.kind]),...jobsites.values()].filter(q=>roles[q.kind]);
 }
 // Осмысленная сводка для NPC, только настоящие доступные вакансии.
 function dialogueFacts(){
   if(!world||I?.online)return {available:[],online:!!I?.online};
   const available=[...new Set(places().map(q=>q.kind))].filter(k=>roles[k]).map(k=>({kind:k,title:roles[k][0],wage:wage(k),rank:rank(k).name}));
   const k=shift?.base?.kind||ledger.employment?.kind;
   const current=roles[k]?{title:roles[k][0],rank:rank(k).name,completed:rank(k).n,stage:shift?.stage||"arrive"}:null;
   return {available,current,online:false};
 }
 const root=document.createElement("div");root.id="jobs53";
 const bar=document.createElement("div"),box=document.createElement("section");
 root.append(bar,box);W("#hud").append(root);box.hidden=true;
 for(const type of ["keydown","keyup","pointerdown","touchstart","touchend","click"])root.addEventListener(type,e=>e.stopPropagation());
 const el=(par,tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;par.append(e);return e};
 const btn=(par,text,fn,cls)=>{const b=el(par,"button",text,cls);b.onclick=fn;return b};
 const hide=()=>{box.hidden=true;mode="";box.replaceChildren()};
 function panel(title,kind="work"){
   hide();box.hidden=false;mode=kind;
   const header=el(box,"header","");el(header,"strong",title);btn(header,"Закрыть",hide);box.scrollTop=0;
   return box;
 }
 const jobs=btn(bar,"Работа",()=>shift?show():list());
 const chat=btn(bar,"Диалог",()=>Mind53.open(target));chat.hidden=true;
 const line=(s)=>el(box,"p",s);
 function gps(point,tag="work53"){
   if(!point)return;
   Roam.goal({x:point.x,z:point.z,t:I.track,n:point.n||"Место работы",[tag]:true});
 }
 function list(){
   panel("Работа · "+rub51(H.pts));
   line("Получено за смены "+rub51(ledger.paid)+" · такси "+rub51(H.cabIncome51||0));
   btn(box,"Жизнь города · цены и товар",city);
   if(H.job||world.cab51?.myJob||I.online){line("Для смены завершите заказ и откройте одиночную свободную поездку.");return}
   if(world.big&&world.cab51?.offer&&H.traffic44!==false){
     const cab=world.cab51;
     btn(box,"Таксист · принять заказ за "+rub51(cab.offer.fare),()=>{cab.jobClick();hide()},"go");
   }
   const vacancies=places().sort((a,b)=>dist(a)-dist(b));
   if(ledger.employment&&!vacancies.some(q=>key(q)===ledger.employment.id)&&Number.isFinite(ledger.employment.x)&&Number.isFinite(ledger.employment.z))btn(box,"Вернуться к месту работы · "+String(ledger.employment.n||""),()=>{gps(ledger.employment);hide()});
   const select=el(box,"select","");select.setAttribute("aria-label","Профессия");
   for(const k of ["",...new Set(vacancies.map(q=>q.kind))])el(select,"option",k?roles[k][0]:"Все профессии").value=k;
   const rows=el(box,"div","");let limit=40;
   function fill(){
     rows.replaceChildren();const choices=vacancies.filter(s=>!select.value||s.kind===select.value);
     for(const q of choices.slice(0,limit)){
       const [name]=roles[q.kind],pay=wage(q.kind),r=rank(q.kind);
       const b=btn(rows,name+" · "+q.n,()=>{
         panel(name+" · "+q.n);line("Оплата за выполненное поручение от "+rub51(pay)+(City53.bonus(bank(q))>1?", сейчас не хватает людей, поэтому больше":"")+". Сменить работу можно без штрафа.");
         line("Разряд · "+r.name+(r.next?" · до следующего ещё "+(r.next-r.n):""));
         btn(box,"Устроиться",()=>hire(q),"go");
       },"vac");el(b,"small",Roam.dist(dist(q))+" · от "+rub51(pay));
     }
     if(choices.length>limit)btn(rows,`Ещё вакансии (${limit} из ${choices.length})`,()=>{limit+=40;fill()});
   }
   select.onchange=()=>{limit=40;fill()};fill();
   if(world.big)line("Такси доступно у дороги при включённом трафике. Вакансии витрин открываются при посещении кварталов. Профессия и разряд сохраняются, незаконченные задания не оплачиваются.");
 }
 function hire(q){
   if(!q||!roles[q.kind]||H.job||world.cab51?.myJob||I.online||shift&&!['paid','arrive'].includes(shift.stage))return;
   const found=places().find(v=>key(v)===key(q));if(!found)return;
   shift={base:found,point:found,stage:"arrive",started:Date.now(),pay:wage(found.kind),ready:cooldown[key(found)]||0};
   ledger.employment={id:key(found),kind:found.kind,n:found.n,x:found.x,z:found.z};fe();gps(found);show();next=0;
 }
 function releaseCustomer(t){if(t?.customer)world?.folk?.cancelCustomer(t.customer);if(t?.case&&!police()?.completed(t.case))t.case.assigned=false;}
 function quit(){if(I.goal33?.work53)Roam.goal(null);releaseCustomer(shift);shift=null;delete ledger.employment;fe();hide();next=0}
 function grade(task,answer){
   if(task!==shift||!near(task.point)||task.stage!=="task")return;
   if(task.index>=task.steps.length)return;
   if(answer!==task.correct){task.errors++;task.notice="Клиент просит проверить ещё раз.";show();return}
   step(task);
 }
 function step(task){
   task.index++;task.notice="";
   if(task.index>=task.steps.length)return pay(task);
   show();
 }
 function build(t){
   const kind=t.base.kind,role=roles[kind];t.errors=0;t.index=0;t.pay=wage(kind);t.notice="";
   if(kind==="p"){
     const live=police()?.assign(world,player());t.stage="patrol";t.dwell=0;t.check=0;t.case=live||null;
     if(live){t.point=live;t.points=[live];gps(live);return;}
     const c=world.c,p=t.base,candidates=[];
     if(c)for(const [i,r] of c.roads.entries()){if(!world.isTown[i])continue;for(let j=r.i0+3;j<r.i0+r.n-3;j+=4){const d=Math.hypot(c.px[j]-p.x,c.pz[j]-p.z);if(d>55&&d<330)candidates.push({x:c.px[j],z:c.pz[j],n:"Патрульный пункт",d});}}
     candidates.sort((a,b)=>a.d-b.d);const points=[];for(const q of candidates){if(points.every(v=>Math.hypot(v.x-q.x,v.z-q.z)>70)){points.push(q);if(points.length===3)break;}}
     if(points.length!==3){t.stage="arrive";t.notice="Не найден безопасный маршрут из трёх контрольных пунктов. Выберите другой пост.";return;}
     t.points=points.map((q,i)=>({...q,n:`Патруль ${i+1}/3`}));t.point=t.points[0];gps(t.point);return;
   }
   if(t.base.shopId!==undefined){
     t.stage="customer";t.customer=null;t.notice="";t.waiting=0;requestCustomer(t);return;
   }
   if(!role[2]){
     const others=world.stops.filter(q=>q!==t.base&&dist(q)>90).sort((a,b)=>dist(a)-dist(b));
     if(!others.length){jn("Нет доступных пунктов назначения.",2);return}
     t.point=pick(others.slice(0,5));t.stage="drive";
     t.pay+=Math.round(Math.min(450,dist(t.point)*.10));gps(t.point);return;
   }
   const row=pick(role[2]),n=pick([2,3,4]),price=pick([40,60,80,100]),litres=pick([10,15,20,25,30]);
   const follow={
     s:["Покупатель берёт "+n+" шт. по "+rub51(price)+". Внесено 500 ₽. Сколько сдачи?",rub51(500-n*price),rub51(500-(n-1)*price),rub51(500-(n+1)*price)],
     f:["В баке "+litres+" л. Требуется довести до 50 л.",(50-litres)+" л",(55-litres)+" л",(45-litres)+" л"],
     g:["Работа выполнена. Что дальше?","Проверить результат","Сразу списать оплату","Заменить все детали"],
     w:["Чем высушить кузов после ополаскивания?","Чистой микрофиброй","Щёткой для дисков","Жёстким скребком"]
   };
   const act={s:{act:"shelf"},f:{act:"pour",n:50-litres},g:{act:"bolts"},w:{act:"wash"}}[kind];
   t.steps=kind==="f"?[row,follow[kind],act]:[row,act,follow[kind]];t.order=[];t.stage="task";
 }
 function requestCustomer(t){if(!world.folk)return;const a=world.folk.customer(t.base);if(a){t.customer=a;t.customerBirth=a.birth53;t.customerRes=a.res;t.notice="";} }
 function isCustomer(t){const a=t?.customer;return !!(a?.on&&a.res===t.customerRes&&a.birth53===t.customerBirth&&a.customer58?.id===t.base.id);}
 function retailTask(t){
   if(t!==shift||!near(t.base)||!isCustomer(t)||!t.customer.customer58.arrived)return;
   const id=t.base.shopId,price=City53.price(id),product=City53.SHOP[id][4],other=City53.SHOP.filter((_,i)=>i!==id).map(x=>x[4]);
   if(City53.biz(id)[1]<1||t.customer.res.cash<price){t.notice="Нет товара или клиенту не хватает денег.";show();return;}
   t.quote=price;t.index=0;t.steps=[[`${t.customer.res.name}: Мне нужен товар — ${product}. Выберите товар со склада.`,product,pick(other.slice(0,5)),pick(other.slice(5))],
     [`Цена товара ${rub51(price)}. Клиент внёс ${rub51(price+50)}. Сколько сдачи?`,rub51(50),rub51(10),rub51(100)]];
   t.order=[];t.stage="task";show();
 }
 function patrolConfirm(t){
   if(t!==shift||t.stage!=="patrol"||!near(t.point)||t.dwell<1.5||t.check>=t.points.length)return;
   if(t.case){if(!police()?.detain(world,t.point,player())||!police()?.completed(t.point)){t.notice="Подойдите к остановившемуся нарушителю. Задержание должно быть подтверждено патрулём.";show();return;}t.check=t.points.length;}
   else t.check++;
   t.dwell=0;
   if(t.check>=t.points.length)return pay(t);
   t.point=t.points[t.check];gps(t.point);show();
 }
 // ---------- действия руками: полка, пистолет, болты, мойка. Каждое заканчивается только правильным результатом
 const acts={
  shelf(t,a){
    const all=["Ремкомплект","Канистра","Баллон нитро","Масло","Щётки","Фильтр"];
    a.want||=all.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).slice(0,3).map(x=>x[1]);a.got||=[];
    el(box,"strong","Соберите заказ с полки: "+a.want.join(", ").toLowerCase());
    const g=el(box,"div","","grid53");
    for(const x of all){const b=btn(g,x,()=>{a.got.includes(x)?a.got.splice(a.got.indexOf(x),1):a.got.push(x);b.className=a.got.includes(x)?"on":""},a.got.includes(x)?"on":"")}
    return ()=>a.got.length===3&&a.want.every(x=>a.got.includes(x))?"":(a.got=[],"Это не тот набор. Соберите заново.");
  },
  pour(t,a){
    a.v||=0;el(box,"strong","Налейте "+a.n+" л. Держите кнопку, отпустите вовремя");
    const out=el(box,"p","0 л","big53"),b=btn(box,"Держать · лить","","pour53");let timer=0;
    const draw=()=>{out.textContent=a.v.toFixed(1)+" л из "+a.n},end=()=>{clearInterval(timer);timer=0};draw();
    b.onpointerdown=()=>{end();timer=setInterval(()=>{if(!b.isConnected||t!==shift||!near(t.point))return end();a.v=Math.min(60,a.v+.35);draw()},50)};
    b.onpointerup=b.onpointercancel=b.onpointerleave=end;
    return ()=>{end();if(Math.abs(a.v-a.n)<=1.5)return "";if(a.v<a.n)return {soft:"Ещё не хватает "+(a.n-a.v).toFixed(1)+" л."};a.v=0;return "Перелили. Слили лишнее, налейте заново."};
  },
  bolts(t,a){
    a.i||=0;const order=[0,3,1,4,2],cell=[1,5,8,6,3];
    el(box,"strong","Затяните колесо крест-накрест, начните с верхнего болта");
    const g=el(box,"div","","wheel53");
    for(let c=0;c<9;c++){const k=cell.indexOf(c);if(k<0){el(g,"span",c===4?"колесо":"");continue}
      const done=order.indexOf(k)<a.i,b=btn(g,done?"затянут":"болт "+(k+1),()=>{if(done)return;if(order[a.i]===k){a.i++;t.notice="";a.i===5?step(t):show()}else{t.errors++;t.notice="Не по порядку: теперь болт "+(order[a.i]+1)+".";show()}},done?"on":"")}
    return null;
  },
  wash(t,a){
    const all=["Капот","Крыша","Левый бок","Правый бок","Багажник","Колёса"];a.dirt||=all.filter((_,i)=>i%2===0||Math.random()<.5);
    el(box,"strong","Смойте грязь: осталось "+a.dirt.length);
    const g=el(box,"div","","grid53");
    for(const x of all){const d=a.dirt.includes(x);btn(g,x+(d?" · грязь":" · чисто"),()=>{if(!d)return;a.dirt.splice(a.dirt.indexOf(x),1);a.dirt.length?show():step(t)},d?"dirt":"on")}
    return null;
  }
 };
 function pay(t){
   if(!t||t!==shift||!near(t.point)||!["task","drive","patrol"].includes(t.stage)||H.job||I.online)return;
   if(t.stage==="task"&&t.index!==t.steps.length)return;
   if(t.stage==="patrol"&&(t.check!==t.points.length||(t.case&&!police()?.completed(t.point))))return;
   const k=t.base.kind,inc=t.pay+(t.errors===0?15:0),was=rank(k).name,source=bank(t.base);
   if(City53.payroll(source)<inc){t.notice="Недостаточно средств у работодателя. Выплата ожидает пополнения кассы.";show();return;}
   if(t.base.shopId!==undefined){
     if(!isCustomer(t)||!t.customer.customer58.arrived||!City53.buy(t.customer.res,t.base.shopId,t.quote)){releaseCustomer(t);t.customer=null;t.stage="customer";t.notice="Заказ отменён: клиент ушёл или товар закончился. Зарплата не начислена.";show();return;}
   }
   if(City53.pay(source,inc)!==inc)throw Error("Ошибка баланса работодателя");
   t.stage="paid";t.ready=Date.now()+6000;cooldown[key(t.base)]=t.ready;
   const ks=Object.keys(cooldown);if(ks.length>80)delete cooldown[ks[0]];
   if(k==="v"&&City53.known(t.point.kind)){const b=City53.biz(t.point.kind);b[1]=Math.min(40,b[1]+8)}
   releaseCustomer(t);t.customer=null;t.point=t.base;
   H.pts+=inc;ledger.jobs[k]=(ledger.jobs[k]||0)+inc;ledger.done[k]=(ledger.done[k]||0)+1;ledger.count++;ledger.paid+=inc;City53.snapshot();fe();
   if(I.goal33?.work53)Roam.goal(null);
   panel("Заработано "+rub51(inc));line("Баланс "+rub51(H.pts)+" · "+roles[k][0]+" за всё время "+rub51(ledger.jobs[k]));
   {const r=rank(k);line(r.name!==was?"Новый разряд · "+r.name+", платят больше":"Разряд · "+r.name+(r.next?" · до следующего ещё "+(r.next-r.n):""))}
   btn(box,"Продолжить смену",()=>{gps(t.base);hide()});btn(box,"Сменить работу",()=>{quit();list()})
 }
 function show(){
   const t=shift;if(!t)return list();
   const [name]=roles[t.base.kind];panel(name+" · "+t.base.n);
   if(!near(t.point)){
     line("Остановитесь у цели · "+t.point.n+" · "+Roam.dist(dist(t.point)));
     btn(box,"Показать маршрут",()=>{gps(t.point);hide()},"go");
   }else if(t.stage==="drive"){
     btn(box,t.base.kind==="o"?"Отметить проверку":"Передать посылку",()=>pay(t),"go");
   }else if(t.stage==="patrol"){
     line(t.notice||(t.case?"Нарушение: "+t.case.reason : "Контрольный пункт "+(t.check+1)+" из "+t.points.length)+". Остановитесь и дождитесь проверки места.");
     if(t.check>=t.points.length)btn(box,"Получить оплату",()=>pay(t),"go");
     else {const b=btn(box,t.case?"Задержать нарушителя":"Отметить патрульный пункт",()=>patrolConfirm(t),"go");b.disabled=t.dwell<1.5;b.id="patrol58check";}
   }else if(t.stage==="customer"){
     line(t.notice||(isCustomer(t)?(t.customer.customer58.arrived?`${t.customer.res.name} подошёл к магазину.`:`${t.customer.res.name} идёт по тротуарам к магазину.`):"Ожидание покупателя на улице. Клиенты заходят лично."));
     const b=btn(box,"Обслужить покупателя",()=>retailTask(t),"go");b.disabled=!isCustomer(t)||!t.customer.customer58.arrived;b.id="retail58serve";
   }else if(t.stage==="task"){
     const index=t.index,now=t.steps[index];if(!now){line(t.notice||"Работа закончена, можно получить оплату.");btn(box,"Получить оплату",()=>pay(t),"go");btn(box,"Закончить смену",quit);return;}
     line(t.notice||"Клиент · "+(index+1)+" из "+t.steps.length);
     if(now.act){
       const check=acts[now.act](t,now);
       if(check)btn(box,"Готово",()=>{if(t!==shift||t.index!==index||!near(t.point))return;const bad=check();if(!bad)return step(t);if(bad.soft)t.notice=bad.soft;else{t.errors++;t.notice=bad}show()},"go");
       btn(box,"Закончить смену",quit);return;
     }
     const [question,...answers]=now;t.correct=answers[0];el(box,"strong",question);
     for(const a of (t.order[index] ||= answers.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0])))btn(box,a[1],()=>{if(t.index===index)grade(t,a[1])});
   }else if(t.ready>Date.now()){line("Перерыв между заказами. Вернитесь через несколько секунд.")}
   else { if(t.notice)line(t.notice);btn(box,t.base.kind==="p"?"Начать патруль":t.base.kind==="o"?"Начать объезд":t.base.kind==="v"?"Получить посылку":"Принять клиента",()=>{if(t!==shift||!near(t.base)||t.ready>Date.now()||!["arrive","paid"].includes(t.stage))return;build(t);show()},"go"); }
   btn(box,"Закончить смену",quit);
 }
 // что происходит в городе: цены, запас и люди на работе
 function city(){
   panel("Жизнь города");const C=City53;
   const on=C.res.filter(r=>r.body&&r.at==="street").length,working=C.res.filter(r=>r.at==="in"&&r.errand?.kind==="work").length,resting=C.res.filter(r=>r.at==="in"&&r.errand?.kind==="rest").length;
   line(`Жителей: ${C.res.length} · на видимых улицах ${on} · в рабочей смене ${working} · отдыхают ${resting}. Остальные в пути или заняты делами вне видимого квартала.`);
   line("Цена растёт, когда товар кончается, и падает, когда его много.");
   for(const n of C.news.slice(0,3))line("• "+n.text[0].toUpperCase()+n.text.slice(1));
   const t=el(box,"div","","market");
   C.SHOP.forEach((q,i)=>{const b=C.biz(i);el(t,"span",C.label(i)[0].toUpperCase()+C.label(i).slice(1));el(t,"small",(b[1]?rub51(C.price(i)):"пусто")+" · товара "+b[1]+(C.busyAt.get(i)>0?" · открыто":""))});
   btn(box,"Назад",list);
 }
 function tick(w,p,dt){
   if(world!==w||session!==I){releaseCustomer(shift);hide();shift=null;world=w;session=I;next=0;target=null;jobsites.clear();Mind53.reset()}
   if(shift?.stage==="patrol")shift.dwell=near(shift.point)?Math.min(4,(shift.dwell||0)+dt):0;
   if((next-=dt)>0)return;next=.24;
   if(!shift&&ledger.employment&&!I.online&&!H.job&&!world.cab51?.myJob){const base=places().find(q=>key(q)===ledger.employment.id&&q.kind===ledger.employment.kind);if(base)shift={base,point:base,stage:"arrive",pay:wage(base.kind),ready:cooldown[key(base)]||0};}
   if(shift?.stage==="customer"){
     const t=shift;if(!isCustomer(t)){t.customer=null;t.waiting=(t.waiting||0)+.24;if(t.waiting>1&&near(t.base)){t.waiting=0;requestCustomer(t);}}
     const b=box.querySelector('#retail58serve');if(b){const disabled=!isCustomer(t)||!t.customer.customer58.arrived;if(disabled!==b.disabled&&mode==='work')show();else b.disabled=disabled;}
   }
   if(shift?.stage==="task"&&shift.base.shopId!==undefined&&!isCustomer(shift)){shift.customer=null;shift.stage="customer";shift.notice="Покупатель ушёл. Ждём нового.";if(mode==="work")show();}
   if(shift?.stage==="patrol"){
     const t=shift,b=box.querySelector('#patrol58check');if(b)b.disabled=t.dwell<1.5;
     if(t.case&&!police()?.completed(t.case)&&t.case.state!=="pursuit"){t.case.assigned=false;t.case=null;t.stage="arrive";t.point=t.base;t.notice="Вызов закрыт. Начните новое патрульное задание.";if(mode==="work")show();}
     else if(t.case&&(t.routeClock=(t.routeClock||0)+.24)>2.4&&dist(t.point)>10&&isFinite(t.point.x)&&isFinite(t.point.z)){t.routeClock=0;if(I.goal33?.work53&&Math.hypot(I.goal33.x-t.point.x,I.goal33.z-t.point.z)>12)gps(t.point);}
   }
   const stopped=Math.abs(player().vf)<1;
   bar.hidden=!stopped; if(!stopped&&!box.hidden)hide();
   if(shift&&(H.job||I.online))quit();
   jobs.textContent=!shift?"Работа":roles[shift.base.kind][0]+" · "+(near(shift.point)?"Смена":Roam.dist(dist(shift.point)));
   target=Mind53.nearest(w,p);if(target?.obj?.driver59)target={...target,walk:false};chat.hidden=!target;chat.textContent=target?.name||"Диалог";
   Mind53.idle(w,p,box.hidden);
 }
 return {tick,panel,btn,el,hide,gps,hire,list,places,dialogueFacts,get active(){return shift},get page(){return mode},get world(){return world},get view(){return box}};
})();
