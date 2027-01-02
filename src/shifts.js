// Рабочие места существуют только у остановок, отмеченных в текущем мире.
const Shifts53=(()=>{
 const roles={
  s:["Продавец",95,[["Пробил колесо, нужно доехать до сервиса","Ремкомплект","Баллон нитро","Канистра"],["Кончился бензин","Канистра","Баллон нитро","Ремкомплект"],["Нужен запас ускорения для заезда","Баллон нитро","Канистра","Ремкомплект"]]],
  f:["Заправщик",80,[["Клиент просит бензин","АИ-95","Дизель","Омыватель"],["Подъехал дизельный фургон","Дизель","АИ-95","Масло"]]],
  g:["Механик",125,[["Разряжен аккумулятор","Пусковое устройство","Манометр","Домкрат"],["Шина теряет давление","Манометр","Масляный фильтр","Сканер ошибок"],["Горит лампа неисправности двигателя","Сканер ошибок","Домкрат","Пылесос"]]],
  w:["Мойщик",90,[["На кузове песок","Смыть водой","Нанести воск","Протереть насухо"],["На кузове осталась пена","Ополоснуть","Нанести воск","Отполировать"]]],
  v:["Курьер",130],o:["Инспектор маршрута",145]
 };
 const pick=a=>a[Math.floor(Math.random()*a.length)],dist=q=>Math.hypot(q.x-F.x,q.z-F.z);
 const near=q=>dist(q)<=Math.max(10,q.site?.r||0)&&Math.abs(F.vf)<1;
 const ledger=H.work53 ||= {paid:0,count:0,jobs:{}};
 let world=null,session=null,shift=null,mode="",next=0,target=null,until=0;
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
   if(H.job||world.cab51?.myJob||I.online){line("Для смены завершите заказ и откройте одиночную свободную поездку.");return}
   if(world.big&&world.cab51?.offer&&H.traffic44!==false){
     const cab=world.cab51;
     btn(box,"Таксист · принять заказ за "+rub51(cab.offer.fare),()=>{cab.jobClick();hide()},"go");
   }
   const places=world.stops.filter(q=>roles[q.kind]).sort((a,b)=>dist(a)-dist(b));
   const select=el(box,"select","");select.setAttribute("aria-label","Профессия");
   for(const k of ["",...new Set(places.map(q=>q.kind))])el(select,"option",k?roles[k][0]:"Все профессии").value=k;
   const rows=el(box,"div","");
   function fill(){
     rows.replaceChildren();
     for(const q of places.filter(s=>!select.value||s.kind===select.value)){
       const [name,pay]=roles[q.kind];
       const b=btn(rows,name+" · "+q.n,()=>{
         panel(name+" · "+q.n);line("Оплата за выполненное поручение от "+rub51(pay)+". Сменить работу можно без штрафа.");
         btn(box,"Устроиться",()=>hire(q),"go");
       },"vac");el(b,"small",Roam.dist(dist(q))+" · от "+rub51(pay));
     }
   }
   select.onchange=fill;fill();
   if(world.big)line("Такси доступно у дороги при включённом трафике. Для подачи остановитесь рядом с заявкой.");
 }
 function hire(q){
   if(!world.stops.includes(q)||!roles[q.kind]||H.job||world.cab51?.myJob||I.online)return;
   shift={base:q,point:q,stage:"arrive",started:Date.now(),pay:roles[q.kind][1]};
   gps(q);show();next=0;
 }
 function quit(){if(I.goal33?.work53)Roam.goal(null);shift=null;hide();next=0}
 function grade(task,answer){
   if(task!==shift||!near(task.point)||task.stage!=="task")return;
   if(answer!==task.correct){task.errors++;task.notice="Клиент просит проверить ещё раз.";show();return}
   task.index++;task.notice="";
   if(task.index>=task.steps.length)return pay(task);
   show();
 }
 function build(t){
   const kind=t.base.kind,role=roles[kind];t.errors=0;t.index=0;t.pay=role[1];t.notice="";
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
   t.steps=[row,follow[kind]];t.order=[];t.stage="task";
 }
 function pay(t){
   if(!t||t!==shift||!near(t.point)||!["task","drive"].includes(t.stage)||H.job||I.online)return;
   if(t.stage==="task"&&t.index!==t.steps.length)return;
   const key=t.base.kind,inc=t.pay+(t.errors===0?15:0);
   t.stage="paid";t.point=t.base;t.ready=Date.now()+6000;
   H.pts+=inc;ledger.jobs[key]=(ledger.jobs[key]||0)+inc;ledger.count++;ledger.paid+=inc;fe();
   if(I.goal33?.work53)Roam.goal(null);
   panel("Заработано "+rub51(inc));line("Баланс "+rub51(H.pts)+" · "+roles[key][0]+" за всё время "+rub51(ledger.jobs[key]));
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
   }else if(t.stage==="task"){
     const [question,...answers]=t.steps[t.index];t.correct=answers[0];line(t.notice||"Клиент · "+(t.index+1)+" из 2");el(box,"strong",question);
     const index=t.index;
     for(const a of (t.order[index] ||= answers.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0])))btn(box,a[1],()=>{if(t.index===index)grade(t,a[1])});
   }else if(t.ready>Date.now()){line("Перерыв между заказами. Вернитесь через несколько секунд.")}
   else btn(box,t.base.kind==="o"?"Начать объезд":t.base.kind==="v"?"Получить посылку":"Принять клиента",()=>{if(t!==shift||!near(t.base)||t.ready>Date.now())return;build(t);show()},"go");
   btn(box,"Закончить смену",quit);
 }
 function tick(w,p,dt){
   if(world!==w||session!==I){hide();shift=null;world=w;session=I;next=0;target=null;Mind53.reset()}
   if((next-=dt)>0)return;next=.24;
   const stopped=Math.abs(p.vf)<1;
   bar.hidden=!stopped; if(!stopped&&!box.hidden)hide();
   if(shift&&(H.job||I.online))quit();
   jobs.textContent=!shift?"Работа":roles[shift.base.kind][0]+" · "+(near(shift.point)?"Смена":Roam.dist(dist(shift.point)));
   target=Mind53.nearest(w,p);chat.hidden=!target;chat.textContent=target?.name||"Диалог";
   Mind53.idle(w,p,box.hidden);
 }
 return {tick,panel,btn,el,hide,gps,hire,list,get active(){return shift},get page(){return mode},get world(){return world},get view(){return box}};
})();
