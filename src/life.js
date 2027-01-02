
// Один местный экипаж. Пешеходы используют два места в общей сетке прохожих.
class CityCab51 {
  constructor(w,a) {
    this.w=w; this.a=a; this.driver={cash:35,trips:0,food:0};
    this.stalls=new Map(); this.events=[];  this.labels=[];
    for(let i=0;i<2;i++){
      const c=document.createElement("canvas");c.width=512;c.height=80;
      const map=new Ln(c); map.colorSpace=Ye;
      const m=new Ls(new Is({map,transparent:true,depthWrite:false}));
      m.visible=false; w.group.add(m);this.labels.push(m);
    }
  }
  label(i,text,x,y,z,d){
    const m=this.labels[i];m.visible=!!text && d<52;
    if(!m.visible)return;
    const map=m.material.map,c=map.image;
    if(m.name!==text){
      m.name=text;
      const g=c.getContext("2d");g.clearRect(0,0,512,80);
      g.font="bold 38px sans-serif";g.textAlign="center";
      const width=Math.min(504,g.measureText(text).width+46);
      g.fillStyle="rgba(12,22,31,.89)";g.beginPath();g.roundRect(256-width/2,6,width,68,20);g.fill();
      g.fillStyle=i?"#fff":"#9affda";g.fillText(text,256,53,460);map.needsUpdate=true;
    }
    const h=Lt(.041*d,.46,1.48);m.scale.set(h*6.4,h,1);m.position.set(x,y,z);
  }
  reset(){
    if(this.rider){
      const dest=this.rider.dest;
      this.away.push({...this.rider,due:this.clock+Math.hypot(this.a.car.x-dest.x,this.a.car.z-dest.z)/12+4});
    }
    if(this.bar)this.bar.style.display="none";
    this.stop=null;this.rider=null;this.walk=null;this.retry=0;
    this.labels.forEach(m=>m.visible=false);
  }
  // Заявки появляются независимо от движения такси. Выбор зависит от простоя,
  // расстояния до клиента, затрат на дорогу, голода и свободных денег.
  initTown(){
    const w=this.w,c=w.c;
    this.points=[];
    c.roads.forEach((r,k)=>{
      if(!w.isTown[k])return;
      for(let i=r.i0+2;i<r.i0+r.n-2;i+=3){
        if(w.jz[i]<18)continue;
        for(const dir of [-1,1])if(w.curb[dir>0?1:0][i]>.95)
          this.points.push({road:k,dir,i,s:c.ps[i],x:c.px[i],z:c.pz[i]});
      }
    });
    this.clock=0;this.hunger=Math.random()*.65;this.queue=[];this.away=[];this.until=0;
    this.people=Array.from({length:64},(_,i)=>({name:["Адам","Юсуф","Иса","Амир","Руслан","Артур","Ильяс","Хасан"][i%8],cash:1000+Math.floor(Math.random()*4000),home:this.pick(this.points)}));
  }
  pick(arr){return arr[Math.floor(Math.random()*arr.length)]}
  spawn(person,from){
    if(!from||this.queue.some(j=>j.person===person)||this.rider?.person===person||this.myJob?.person===person||this.away.some(j=>j.person===person))return;
    const dist=q=>Math.hypot(q.x-from.x,q.z-from.z);
    const range=Math.random()<.15?18000:300+Math.random()*1300;
    const dest=this.pick(this.points.filter(q=>dist(q)>75&&dist(q)<range&&q.road!==from.road||q.road===from.road&&q.dir===from.dir&&(q.s-from.s)*q.dir>55));
    if(!dest)return;
    const fare=35+Math.round(dist(dest)*.22);
    if(person.cash>=fare)this.queue.push({person,from,dest,fare,created:this.clock});
  }
  route(target){
    const a=this.a,w=this.w,c=w.c,roads=c.roads;
    if(a.r===target.road&&a.d===target.dir&&(target.s-a.s)*a.d>5)return [];
    const start=a.d>0?roads[a.r].jb:roads[a.r].ja;
    const end=target.dir>0?roads[target.road].ja:roads[target.road].jb;
    if(start<0||end<0)return null;
    const seen=new Map([[start,null]]),todo=[start];
    for(let i=0;i<todo.length&&!seen.has(end);i++){
      const id=todo[i];
      for(const [road,e] of w.joint.get(id)||[]){
        const r=roads[road],next=e?r.ja:r.jb;
        if(next<0||r.k===4||seen.has(next)||id===start&&road===a.r)continue;
        seen.set(next,{id,road});todo.push(next);
      }
    }
    if(!seen.has(end))return null;
    const result=[target.road];
    for(let k=end;k!==start;){const q=seen.get(k);result.unshift(q.road);k=q.id}
    return result[0]===a.r?null:result;
  }
  plan(){
    const a=this.a,w=this.w,b=a.car,near=q=>Math.hypot(q.x-b.x,q.z-b.z);
    const front=this.points.filter(q=>q.road===a.r&&q.dir===a.d&&(q.s-a.s)*a.d>22&&near(q)<170);
    if(!this.rider&&front.length&&Math.random()<.65)this.spawn(this.pick(this.people),this.pick(front));
    const choices=this.rider?[{type:"drop",point:this.rider.dest,score:1}]:
      this.queue.map(j=>({type:"pickup",job:j,point:j.from,score:30+Math.random()*16+(this.clock-j.created)*.15+Math.min(18,j.fare/15)-near(j.from)*.12}));
    if(!this.rider&&this.driver.cash>=12&&front.length)
      choices.push({type:"food",point:this.pick(front),score:this.hunger*67+Math.random()*10-8});
    for(const choice of choices.sort((x,y)=>y.score-x.score)){
      const point=choice.point,path=this.route(point);
      if(!path)continue;
      const key=point.road+":"+point.dir;
      if(!this.stalls.has(key))this.stalls.set(key,{cash:0,stock:[6,6,6],sales:0});
      const shop=this.stalls.get(key);
      if(choice.type==="food"&&!shop.stock.some(Boolean))continue;
      this.stop={...point,path,type:choice.type,t:0,wait:3+Math.random()*2,job:choice.job,shop};
      return;
    }
  }
  prepare(dt){
    const a=this.a;
    if(!this.people)this.initTown();
    this.clock+=dt;
    for(let i=this.away.length-1;i>=0;i--){
      const job=this.away[i];if(job.due>this.clock)continue;
      this.away.splice(i,1);
      job.person.cash-=job.fare;job.person.home=job.dest;
      this.driver.cash+=job.fare;this.driver.trips++;
      this.events.push({type:"drop",road:job.dest.road,fare:job.fare,background:true});
      if(this.events.length>12)this.events.shift();
    }
    this.hunger=Math.min(1,this.hunger+dt/130);
    if(this.w.folk?.patrol?.mesh.visible){
      this.patrolSeconds=(this.patrolSeconds||0)+dt;
      if(this.patrolSeconds>=60){this.patrolSeconds-=60;this.patrolPay=(this.patrolPay||0)+75;}
    }
    if(this.clock>=this.until){
      this.until=this.clock+2+Math.random()*6;
      this.queue=this.queue.filter(j=>j===this.stop?.job||this.clock-j.created<220);
      for(let i=0;i<(this.clock<1?14:2);i++){const person=this.pick(this.people);this.spawn(person,person.home)}
    }
    if(!this.stop&&this.clock>=(this.retry||0)){this.retry=this.clock+2;this.plan()}
    const q=this.stop;
    if(!q||q.road!==a.r||q.dir!==a.d)return Infinity;
    const d=(q.s-a.s)*a.d;
    if(d< -1.5){this.stop=null;return Infinity;}
    if(d<.65&&a.v<.45){
      q.t+=dt;
      if(q.t>=q.wait){
        const drv=this.driver;
        if(q.type==="pickup"){
          this.rider={...q.job,meter:0};this.queue=this.queue.filter(j=>j!==q.job);this.retry=0;
        }else if(q.type==="drop"){
          const fare=this.rider.fare;this.rider.person.cash-=fare;this.rider.person.home=this.rider.dest;this.receipt="Оплата · "+rub51(fare);this.showFor=3;
          drv.cash+=fare;drv.trips++;this.rider=null;q.fare=fare;
          this.retry=0;
        }else{
          const shop=q.shop,prices=[12,18,25],items=["вода","кофе","выпечка"];
          const preferred=be.wet.value>.4?1:Math.random()<.5?0:2;
          const k=[preferred,1,0,2].find(k=>shop.stock[k]>0&&drv.cash>=prices[k]);
          if(k!==undefined){
            shop.stock[k]--;shop.sales++;shop.cash+=prices[k];drv.cash-=prices[k];drv.food++;q.item=items[k];
            this.hunger=0;this.receipt=items[k]+" · −"+rub51(prices[k]);
          }else this.receipt="Нет товара";
          this.showFor=3;
        }
        this.events.push({type:q.type,road:a.r,s:q.s,item:q.item,fare:q.fare});
        if(this.events.length>12)this.events.shift();
        this.stop=null;return Infinity;
      }
    }
    return d<.65?0:Math.sqrt(5.4*(d-.45));
  }
  draw(dt,p){
    const {w,a,stop:q}=this,c=w.c,b=a.car;
    if(this.rider)this.rider.meter+=a.v*dt;
    this.showFor=Math.max(0,(this.showFor||0)-dt);
    const d=Math.hypot(p.x-b.x,p.z-b.z);
    this.label(0,this.showFor?this.receipt:this.rider?"Такси · занят":q?.type==="food"?"Такси · перерыв":"Такси",b.x,b.y+2.45,b.z,d);
    this.labels[1].visible=false;
    if(this.bar)this.bar.style.display="flex";
    this.playerStep(p);this.walk=null;
    if(!q||q.road!==a.r||q.dir!==a.d||q.type==="drop"&&!q.t)return;
    const j=q.i,sg=a.d,tx=c.tx[j]*sg,tz=c.tz[j]*sg,hw=c.HW[c.roads[a.r].k];
    const out=q.type==="drop",vendor=q.type==="food",u=Lt(q.t/1.85,0,1);
    const door=out?1-u:vendor?Math.min(u,Lt((q.wait-q.t)/1.25,0,1)):u;
    if(!vendor&&!out&&u===1)return;
    const edge=hw+1.2,side=Wt(edge,hw-1.35,door),along=out?u*2.2-.8:vendor?.65:-.8;
    const x=c.px[j]-tz*side+tx*along,z=c.pz[j]+tx*side+tz*along;
    const dist=Math.hypot(x-p.x,z-p.z);if(dist<1.65||dist>120)return;
    const y=w.h(x,z);
    this.walk={x,y,z,yaw:Math.atan2(tx,tz)+(out||vendor&&q.t>q.wait-1.25?-1:1)*Math.PI/2,ph:door*11,move:door>0&&door<1};
    this.label(1,vendor?(q.t>1.8?"Заказ принят":"Кофе и выпечка"):out?"Спасибо!":q.job.person.name+" · такси",x,y+2.19,z,dist);
  }
  controls(){
    const bar=document.createElement("div");
    bar.style.cssText="pointer-events:auto;position:absolute;bottom:28%;left:50%;transform:translateX(-50%);display:flex;gap:4px;z-index:8";
    W("#hud").append(bar);this.bar=bar;
    for(const [key,fn] of [["work",()=>this.jobClick()],["shop",()=>this.shopClick()],["speak",()=>this.converse()]]){
      const b=document.createElement("button");b.style.cssText="background:#10202beb;color:white;padding:8px 11px;font:600 13px sans-serif;border-radius:9px;max-width:36vw;line-height:1.25";b.hidden=true;
      b.onclick=fn;bar.append(b);this[key]=b;
    }
    this.local=location.origin==="http://127.0.0.1:8751";
  }
  jobClick(){
    const job=this.myJob;
    if(!job){
      const j=this.offer;
      if(!j||j===this.stop?.job||!this.queue.includes(j))return;
      this.queue.splice(this.queue.indexOf(j),1);
      this.myJob=j;this.offer=null;
    }else if(this.dist<10&&Math.abs(this.player.vf)<1){
      if(!job.inCar){job.inCar=true;jn(job.person.name+" в машине",2)}
      else{
        job.person.cash-=job.fare;job.person.home=job.dest;
        H.pts+=job.fare;H.cabIncome51=(H.cabIncome51||0)+job.fare;fe();
        this.myJob=null;jn("Такси · +"+rub51(job.fare)+" · баланс "+rub51(H.pts),3);
      }
    }else if(confirm("Отменить поездку без оплаты?"))this.myJob=null;
  }
  shopClick(){
    const t=this.seller;
    if(!t||t.stock[1]<1||H.pts<18||Math.abs(this.player.vf)>1)return;
    H.pts-=18;t.stock[1]--;t.cash+=18;t.sales++;H.coffee51=(H.coffee51||0)+1;fe();
    jn("Кофе · −18 ₽ · куплено "+H.coffee51,2);
  }
  playerStep(p){
    if(!this.bar)this.controls();
    this.player=p;
    const slow=Math.abs(p.vf)<1,dist=q=>Math.hypot(q.x-p.x,q.z-p.z);
    const q=this.stop;
    this.seller=q?.type==="food"&&dist(q)<15&&slow?q.shop:null;
    this.shop.hidden=!this.seller;
    if(this.seller){this.shop.textContent=this.seller.stock[1]?"Кофе · 18 ₽":"Кофе закончился";this.shop.disabled=H.pts<18||!this.seller.stock[1]}
    if(!this.myJob){
      if(this.clock>=(this.refresh||0)){
        this.refresh=this.clock+3;
        if(!this.queue.some(j=>dist(j.from)<150&&j!==q?.job)){
          const from=this.pick(this.points.filter(x=>dist(x)<130&&dist(x)>18));
          if(from)this.spawn(this.pick(this.people),from);
        }
      }
      this.offer=this.queue.filter(j=>j!==q?.job&&dist(j.from)<180).sort((x,y)=>dist(x.from)-dist(y.from))[0];
      this.work.hidden=!slow||!this.offer||!!H.job;
      if(!this.work.hidden)this.work.textContent="Такси · "+rub51(this.offer.fare)+" · "+Math.round(dist(this.offer.from))+" м";
    }else{
      this.work.hidden=false;
      const j=this.myJob,t=j.inCar?j.dest:j.from,ang=Math.atan2(t.x-p.x,t.z-p.z)-p.yaw;
      this.dist=dist(t);
      this.work.textContent=this.dist<10?(slow?(j.inCar?"Высадить · +"+rub51(j.fare):"Забрать · "+j.person.name):"Остановитесь"):
       (j.inCar?"Высадка ":"Подача ")+"↑↗→↘↓↙←↖"[(Math.round(ang*4/Math.PI)%8+8)%8]+" "+Math.round(this.dist)+" м";
    }
    if(this.local)this.dialogueStep(p,slow);
  }
  async ask(role,history){
    const r=await fetch("/npc",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role,history}),signal:AbortSignal.timeout(25000)});
    if(!r.ok)throw Error("Модель недоступна");
    const reply=(await r.json()).reply;
    if(!/[а-яё]/i.test(reply)||/[a-z\u3400-\u9fff]/i.test(reply))throw Error("Нет ответа на русском");
    return reply.slice(0,220);
  }
  dialogueStep(p,slow){
    const w=this.w,folk=w.folk,people=[];
    if(folk)for(const x of folk.list)if(x.on)people.push([x,x===folk.officer?"Полицейский":"Прохожий "+this.people[x.k].name]);
    if(this.a.car.mesh.visible)people.push([this.a.car,"Таксист Тимур"]);
    if(this.walk)people.push([this.walk,this.stop?.type==="food"?"Продавец кофе":"Пассажир"]);
    const dist=x=>Math.hypot(x.x-p.x,x.z-p.z);
    this.near=people.filter(([x])=>dist(x)<13).sort(([a],[b])=>dist(a)-dist(b))[0];
    this.speak.hidden=!slow||!this.near||this.busy;
    if(!this.speak.hidden)this.speak.textContent="Разговор · "+this.near[1];
    if(!this.busy&&this.clock>(this.chatAt||8)){
      this.chatAt=this.clock+25+Math.random()*30;
      const pair=people.find(([a])=>dist(a)<28&&people.some(([b])=>a!==b&&Math.hypot(a.x-b.x,a.z-b.z)<5));
      if(!pair)return;
      const other=people.find(([b])=>pair[0]!==b&&Math.hypot(pair[0].x-b.x,pair[0].z-b.z)<5);
      this.exchange(pair,other);
    }
  }
  async exchange([a,n],[b,m]){
    this.busy=true;
    try{
      const topic=this.pick(["погода","дорога","работа","цена кофе","город"]);
      const line=await this.ask(n,[[0,"Начни короткий разговор. Тема — "+topic+"."]]);
      if(!this.bar.isConnected)return;
      jn(n+" · "+line,4);
      const reply=await this.ask(m,[[0,line]]);
      await new Promise(done=>setTimeout(done,3400));
      if(this.bar.isConnected)jn(m+" · "+reply,4);
    }catch{}finally{this.busy=false}
  }
  async converse(){
    if(this.busy||!this.near)return;
    const [npc,role]=this.near,words=prompt(role+" · что сказать?");
    if(!words?.trim())return;
    const history=npc.chat51 ||= [];
    history.push([0,words.slice(0,240)]);this.busy=true;
    try{
      const line=await this.ask(role,history.slice(-5));history.push([1,line]);history.splice(0,Math.max(0,history.length-6));
      if(this.bar.isConnected)jn(role+" · "+line,7);
    }catch{jn("Не удалось получить ответ на русском",2)}finally{this.busy=false}
  }
  dispose(){this.bar?.remove();for(const m of this.labels){this.w.group.remove(m);m.material.map.dispose();m.material.dispose();}}
}
