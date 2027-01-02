// 59: real, local city reactions. The world owns movement and consequences.
// Optional language subscribers may provide a line, never arbitrary actions.
const WorldInteraction59=(()=>{
 const sessions=new WeakMap(),listeners=new Set();let serial=0,latest=null;
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ang=x=>Math.atan2(Math.sin(x),Math.cos(x)),smooth=x=>{x=Lt(x,0,1);return x*x*(3-2*x)};
 const solo=w=>w?.big&&I?.tour&&!I.online;
 const state=w=>{let s=sessions.get(w);if(!s){s={active:null,clock:0,focus:null,linger:0,opened:null,events:[],pending:[],model:[],stats:{horns:0,audioHorns:0,exits:0,approaches:0,returns:0,cancels:0,autoTalks:0}};sessions.set(w,s)}return s};
 // An actual in-game horn through the existing master audio path, no microphone.
 function horn(car,p){
   const ac=ms.c;if(!ac||ac.state!=="running"||!ms.m)return false;
   try{
     const now=ac.currentTime,g=ac.createGain(),filter=ac.createBiquadFilter(),pan=ac.createStereoPanner?.();
     filter.type="lowpass";filter.frequency.value=1300;filter.Q.value=.7;filter.connect(g);
     if(pan){const dot=(car.x-p.x)*Math.cos(p.yaw||0)-(car.z-p.z)*Math.sin(p.yaw||0);pan.pan.value=Lt(dot/14,-.85,.85);g.connect(pan);pan.connect(ms.m)}else g.connect(ms.m);
     const v=.11*Math.max(.12,1-d(car,p)/45);
     g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(v,now+.045);g.gain.setValueAtTime(v,now+.28);g.gain.exponentialRampToValueAtTime(.0001,now+.42);
     for(const hz of [365,475]){const o=ac.createOscillator();o.type="triangle";o.frequency.value=hz;o.connect(filter);o.start(now);o.stop(now+.44);o.onended=()=>o.disconnect()}
     setTimeout(()=>{try{filter.disconnect();g.disconnect();pan?.disconnect()}catch{}},600);return true;
   }catch{return false}
 }
 function publish(w,q,kind,defaultLine){
   const st=state(w);if(latest?.world===w)latest=null;
   const a=q.actor, id="world:"+a.birth53+":"+(++serial),event=Object.freeze({id,kind,npcId:String(a.res.id),name:a.res.name,profession:a.res.job,language:"ru",facts:Object.freeze({blocking:kind==="driver_request",waitingSeconds:Math.round(q.waited||0),position:Object.freeze({x:a.x,z:a.z})}),allowed:Object.freeze(["speak"]),expiresAt:Date.now()+30000});
   latest={world:w,q,event};st.events.push(event);if(st.events.length>12)st.events.shift();
   for(const fn of listeners){try{fn(event)}catch(e){console.warn("Событие города",e)}}
   const entry={q,event,birth:a.birth53,kind:({driver_request:"road_blocked",driver_clear:"road_cleared",pedestrian_greeting:"greeting"})[kind],line:defaultLine,next:st.clock,deadline:st.clock+32,running:false};
   st.pending.push(entry);return entry;
 }
 // GPT owns language and UI. The world supplies real actor identity and an
 // independent, re-evaluated predicate; a generated response cannot move a car.
 function eventCurrent(w,e){
   const a=e.q.actor,p=Me(),s=sessions.get(w);
   if(!s||!s.pending.includes(e)||s.clock>e.deadline||!solo(w)||!a.on||!a.res||a.birth53!==e.birth||d(a,p)>12)return false;
   if(e.kind==="greeting")return p.foot&&Foot.S.st==="walk"&&d(a,p)<4.8&&!a.path&&!a.cross&&!a.customer58;
   if(s.active!==e.q||e.q.a.v>.2)return false;
   if(e.kind==="road_blocked")return e.q.phase==="talk"&&blockedStill(w,e.q,p);
   return e.q.phase==="return"&&!blockedStill(w,e.q,p);
 }
 function offlineLine(w,e){
   if(!eventCurrent(w,e))return;
   const a=e.q.actor;
   if(e.line)w.folk.say(a,e.line,4.5);
   if(e.kind!=="road_cleared"&&!Shifts53.page){
     const c=Mind53.candidates(w,Me()).find(v=>v.obj===a&&v.birth===e.birth);
     if(c)Mind53.open(e.kind==="road_blocked"?{...c,walk:false}:c,{reply:e.line,silent:true});
   }
 }
 function dispatch(w,s){
   for(const e of s.pending.slice()){
     const remove=()=>{const i=s.pending.indexOf(e);if(i>=0)s.pending.splice(i,1)};
     if(!eventCurrent(w,e)||s.clock>e.deadline){remove();continue}
     if(e.kind==="greeting")e.q.actor.wait53=Date.now()+900;
     if(e.running||s.clock<e.next)continue;
     const record=status=>{s.model.push({id:e.event.id,kind:e.kind,status});if(s.model.length>30)s.model.shift()};
     if(typeof Mind53.worldEvent!=="function"){record("unavailable");offlineLine(w,e);remove();continue}
     e.running=true;
     const ev={id:e.event.id,kind:e.kind,actor:e.q.actor,birth:e.birth,current:()=>eventCurrent(w,e),present:e.kind!=="road_cleared"};
     Promise.resolve().then(()=>Mind53.worldEvent(ev)).then(r=>{
       const status=r?.status||"failed";record(status);
       if(!eventCurrent(w,e)||!s.pending.includes(e)){remove();return}
       if(status==="busy"){e.running=false;e.next=s.clock+.85;return}
       if(status==="ok"&&typeof r.reply==="string"&&r.reply.trim()){
         // GPT opened/voiced the presentation. For clearance, a short bubble
         // is enough; the driver's return may never wait for inference.
         if(e.kind==="road_cleared")w.folk.say(e.q.actor,r.reply.trim().slice(0,280),4.5);
       }else if(["unavailable","failed","invalid"].includes(status))offlineLine(w,e);
       remove();
     }).catch(()=>{record("failed");if(s.pending.includes(e))offlineLine(w,e);remove()});
   }
 }
 const subscribe=fn=>{if(typeof fn!=="function")throw TypeError("listener");listeners.add(fn);return()=>listeners.delete(fn)};
 function reply(id,text){
   const r=latest;if(!r||r.event.id!==id||Date.now()>r.event.expiresAt||typeof text!=="string"||!text.trim())return false;
   const {world,q}=r;
   if(!solo(world)||!q.actor.on)return false;
   if(r.event.kind==="pedestrian_greeting"){if(Mind53.talking?.obj!==q.actor||Shifts53.page!=="talk")return false;}
   else if(state(world).active!==q||!["talk","return"].includes(q.phase))return false;
   world.folk.say(q.actor,text.trim().slice(0,280),5);return true;
 }
 function lineClear(w,p,a,b){
   const len=d(a,b),n=Math.ceil(len/.6);for(let i=1;i<=n;i++){const k=i/n;if(!safe(w,p,{x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k},a.y,.27))return false}return true
 }
 function inPlayerCar(p,x,z,pad=.42){
   const car=F;if(!car||!Number.isFinite(car.x))return false;
   const [hw,f,b]=Solid.shell(car),X=x-car.x,Z=z-car.z,cs=Math.cos(car.yaw),sn=Math.sin(car.yaw),side=X*cs-Z*sn,fore=X*sn+Z*cs;
   return Math.abs(side)<hw+pad&&fore<f+pad&&fore>-b-pad;
 }
 function safe(w,p,q,y,pad=.30){
   const h=w.h(q.x,q.z,y+.65);
   return Number.isFinite(h)&&Math.abs(h-y)<.8&&(w.waterAt?.(q.x,q.z)??-1e9)<h+.3&&!inPlayerCar(p,q.x,q.z,pad)&&!Solid.inside(w,q.x,q.z,pad);
 }
 // Only the first directly obstructed lane vehicle can react; red/yellow,
 // pedestrians crossing a zebra, driving convoy/police and actual taxi jobs win.
 function blocker(w,a,p,halt,drivers){
   if(halt||!w.isTown[a.r]||a.police58||a.idx58===0||a.detain58>0)return null;
   const road=w.c.roads[a.r];if(!road||a.s<14||road.len-a.s<14)return null;
   const car=a.car,fs=Math.sin(car.yaw),fc=Math.cos(car.yaw);
   const see=q=>{const X=q.x-car.x,Z=q.z-car.z,l=X*fs+Z*fc,side=Math.abs(X*fc-Z*fs);return l>3.7&&l<18&&side<(q.foot?1.25:2.25)&&Math.abs((q.y??car.y)-car.y)<1.8?l:Infinity};
   let target=p,near=see(p);
   if(p.foot&&d(p,F)<18&&see(F)<near){near=see(F);target=F}
   if(!Number.isFinite(near)||Math.hypot(target.vx||0,target.vz||0)>1.2||Math.abs(target.vf||0)>1.2)return null;
   const roadPoint=w.c.road(target.x,target.z);if(roadPoint.i<0||roadPoint.d>-.15||w.c.pr[roadPoint.i]!==a.r)return null;
   for(const b of drivers)if(b!==a&&b.o.on&&see(b.car)<near-.5)return null;
   if(w.folk?.crossers?.some(q=>!q.driver59&&see(q)<near))return null;
   return target;
 }
 function canExit(w,a,p){
   if(!w.folk?.crowd||!Human.ready||!Hero.ready(a.car.id)||a.v>.12||d(a.car,p)>19)return false;
   const police=Police58.state(w);if(police?.cases.some(c=>c.actor===a&&c.state==="pursuit"))return false;
   // Drivers wait inside if another vehicle/person obstructs the door.
   const car=a.car,side=Solid.shell(car)[0]+.65,t={x:car.x+Math.cos(car.yaw)*side,z:car.z-Math.sin(car.yaw)*side};
   return safe(w,p,t,car.y, .25);
 }
 function limit(w,a,p,halt,drivers,dt){
   if(!solo(w))return Infinity;
   const st=state(w);if(st.active?.a===a)return 0;
   if(a.police58||a.idx58===0||!a.o.on)return Infinity;
   const record=(a.reaction59 ||= {wait:0,beeps:0,cool:0});
   record.cool=Math.max(0,record.cool-dt);
   const t=blocker(w,a,p,halt,drivers);
   if(!t||record.cool>0){record.wait=0;record.beeps=0;return Infinity}
   if(a.v<.8){
     record.wait+=dt;
     if(!st.active&&record.wait>=1.5+record.beeps*3.5&&record.beeps<2){record.beeps++;st.stats.horns++;if(horn(a.car,p))st.stats.audioHorns++;jn("Водитель сигналит: освободите дорогу",1.6)}
     if(!st.active&&record.wait>7.5&&canExit(w,a,p))begin(w,a,p,record);
   }else record.wait=0;
   return st.active?.a===a?0:Infinity;
 }
 function door(u,x){const v=u.door.swing;u.door.g.rotation.set((v.x||0)*x,(v.y||0)*x,(v.z||0)*x);u.ajar?.(x>.001)}
 function begin(w,a,p,record){
   const st=state(w),car=a.car,old=car.mesh,detail=Cu(car.id,car.color,w.T.id,0,1),u=detail.userData;
   if(!u.door||!u.man?.C){releaseVehicle(detail);record.cool=10;return}
   w.group.add(detail);old.visible=false;car.mesh=detail;car.pose(.016);detail.updateMatrixWorld(true);
   const b=u.door.box, mid=(b.min.z+b.max.z)*.5, v=new D(b.max.x+.64,0,mid-.1);
   const outside=u.body.localToWorld(v),out={x:outside.x,z:outside.z,y:w.h(outside.x,outside.z,car.y+.7)};
   if(!safe(w,p,out,car.y,.30)){car.mesh=old;old.visible=true;releaseVehicle(detail);record.cool=8;return}
   const name=["Саид","Рустам","Марат","Ильяс","Аслан","Денис","Юсуф","Руслан"][a.idx58%8];
   // Separate identity per traffic slot, even when first names repeat.
   const res=(a.driverRes59 ||= {...City53.guest(name,"Водитель"),id:"traffic59:"+a.idx58,seed:.15+(a.idx58%8)*.095});
   const actor=w.folk.driver59slot;
   Object.assign(actor,{res,seed:res.seed,active59:true,on:0,birth53:(actor.birth53||0)+1,x:car.x,y:car.y,z:car.z,yaw:car.yaw,sp:0,h:1,ph:0,cool:Infinity,ai53:null});
   u.man.g.visible=false;
   const pose=new Human.Pose(),seat=new Human.Pose(),stand=new Human.Pose();
   seat.from(u.man.C.P).local();
   stand.rest().begin().add("idle",0,1).end();
   const q=st.active={a,car,old,detail,u,actor,res,pose,seat,stand,out,phase:"exit",time:0,age:0,clear:0,waited:record.wait,stuck:0,record,goal:null};
   st.stats.exits++;seatProgress(w,q,0);
 }
 function seatProgress(w,q,t){
   const {car,u,actor,seat,stand,pose,out}=q;
   const move=smooth((t-.65)/1.65),rotate=smooth((t-1.3)/.85),opening=smooth(t/.65)*(1-smooth((t-2.33)/.6));
   door(u,opening);
   u.pilot.updateWorldMatrix(true,false);
   const hip=u.pilot.localToWorld(new D(...seat.r));
   actor.x=Wt(hip.x,out.x,move);actor.z=Wt(hip.z,out.z,move);
   const g=w.h(actor.x,actor.z,car.y+.8);actor.y=g;
   actor.yaw=car.yaw+Math.PI*.5*rotate;
   // Actual pose moves through the open doorway, and unfolds from seated to standing.
   pose.l.set(stand.l);pose.mix(seat,()=>1-move);
   pose.r[0]=pose.r[2]=0;pose.r[1]=Wt(hip.y-g,stand.r[1],move);
   pose.fk();
 }
 function chooseGoal(w,q,p){
   const origin=p.foot?p:F, yaw=origin.yaw||0, h=origin.y, candidates=[];
   for(const side of [1,-1])for(const off of [1.9,2.6,3.3]){
     candidates.push({x:origin.x+Math.cos(yaw)*off*side,z:origin.z-Math.sin(yaw)*off*side,y:h});
     if(p.foot)candidates.push({x:origin.x+Math.sin(yaw)*off*side,z:origin.z+Math.cos(yaw)*off*side,y:h})
   }
   return candidates.filter(t=>safe(w,p,t,q.actor.y,.28)&&d(q.out,t)<24).sort((a,b)=>d(a,q.actor)-d(b,q.actor))[0]||null;
 }
 function walk(w,q,p,to,dt){
   const a=q.actor,dx=to.x-a.x,dz=to.z-a.z,len=Math.hypot(dx,dz);
   if(len<.28){a.sp=0;return true}
   const yaw=Math.atan2(dx,dz),turn=ang(yaw-a.yaw);
   a.sp=0;a.yaw+=Lt(turn,-7*dt,7*dt);
   const pace=Math.min(1.65,len*3)*Math.max(.25,Math.cos(turn));
   for(const offset of [0,.65,-.65,1.25,-1.25]){
     const t=a.yaw+offset,step=pace*dt,x=a.x+Math.sin(t)*step,z=a.z+Math.cos(t)*step;
     const cand={x,z};if(d(cand,p)<.95||!safe(w,p,cand,a.y,.28))continue;
     a.x=x;a.z=z;a.y=w.h(x,z,a.y+.6);a.yaw=t;a.sp=step/Math.max(dt,.001);q.stuck=0;return false
   }
   q.stuck+=dt;return false
 }
 function turnTo(a,p,dt){ const y=Math.atan2(p.x-a.x,p.z-a.z);a.yaw+=Lt(ang(y-a.yaw),-5*dt,5*dt); }
 function notify(w,q,p,text,kind){
   publish(w,q,kind,text);
 }
 function closeDriver(w,actor){if(Mind53.talking?.obj!==actor)return;Shifts53.hide();if(typeof Mind53.worldEvent==="function")Mind53.nearest(w,Me());else Mind53.reset()}
 function finish(w,q,completed=true){
   const st=state(w);if(st.active!==q)return;
   const {car,old,detail,u,actor,record}=q;
   door(u,0);car.mesh=old;old.visible=true;car.pose(.016);releaseVehicle(detail);
   closeDriver(w,actor)
   actor.on=0;actor.active59=false;actor.res=null;actor.ai53=null;actor.sp=0;
   record.wait=record.beeps=0;record.cool=16;st.active=null;st.stats[completed?"returns":"cancels"]++;
   if(latest?.q===q)latest=null;
 }
 function cancel(w,a){
   const st=sessions.get(w);if(st?.active&&(!a||st.active.a===a))finish(w,st.active,false);
   if(a)delete a.reaction59;
 }
 function blockedStill(w,q,p){return !!blocker(w,q.a,p,false,w.auto||[])}
 function step(w,p,dt){
   if(!solo(w)){dispose(w);return}
   const st=state(w);st.clock+=dt;
   const q=st.active;
   if(q){
     q.age+=dt;q.time+=dt;
     const a=q.actor;
     if(d(q.car,p)>60||!q.a.o.on||q.a.r<0){finish(w,q,false);return}
     q.clear=blockedStill(w,q,p)?0:q.clear+dt;
     if(q.phase==="exit"){
       seatProgress(w,q,Math.min(2.95,q.time));
       if(q.time>=2.95){a.on=1;a.x=q.out.x;a.z=q.out.z;a.y=q.out.y;q.phase=q.clear>1.2?"return":"approach";q.time=0;q.goal=chooseGoal(w,q,p);}
     }else if(q.phase==="approach"){
       if(q.clear>1.2||q.stuck>4||q.time>20||d(a,p)>23){q.phase="return";q.time=0;q.stuck=0;}
       else{
         if(!q.goal||!safe(w,p,q.goal,a.y,.28)||d(q.goal,p)>5)q.goal=chooseGoal(w,q,p);
         if(q.goal&&walk(w,q,p,q.goal,dt)){
           a.sp=0;turnTo(a,p,dt);q.phase="talk";q.time=0;st.stats.approaches++;
           const msg=["Извините, освободите, пожалуйста, полосу. Мне нужно проехать.","Пожалуйста, отойдите с дороги, я не могу проехать.","Подскажите, сможете освободить дорогу? Я уже жду."][q.a.idx58%3];
           notify(w,q,p,msg,"driver_request");
         } else if(!q.goal)q.stuck+=dt;
       }
     }else if(q.phase==="talk"){
       a.sp=0;a.ai53="wait";turnTo(a,p,dt);
       if(q.clear>1.2||q.time>28||d(a,p)>10){
         q.phase="return";q.time=0;q.stuck=0;a.ai53=null;
         closeDriver(w,a)
         if(q.clear>1.2)notify(w,q,p,"Спасибо, теперь можно проехать.","driver_clear");
       }
     }else if(q.phase==="return"){
       if(walk(w,q,p,q.out,dt)){
         a.on=0;q.phase="enter";q.time=0;seatProgress(w,q,2.95);
       }else if(q.stuck>12||q.time>45){
         // Do not teleport a nearby driver through obstacles: stand and wait.
         a.sp=0;q.stuck=0;q.time=0;
       }
     }else if(q.phase==="enter"){
       seatProgress(w,q,Math.max(0,2.95-q.time));
       if(q.time>=2.95)finish(w,q);
     }
   }
   dispatch(w,st);
   // Approach detection: exactly one focused, available pedestrian, not a crowd
   // and not during driving, crossing, an existing dialogue or another UI.
   if(!p.foot||Foot.S.st!=="walk"||Shifts53.page||Math.abs(p.vf)>1.0){st.focus=null;st.linger=0;return}
   if(st.opened&&(!st.opened.obj.on||st.opened.obj.birth53!==st.opened.birth||d(st.opened.obj,p)>4.8))st.opened=null;
   const cs=Mind53.candidates(w,p).filter(c=>{
     const a=c.obj;if(!a.on||!c.walk||a.driver59||a.customer58||a.ai53||a.cross||a.path||a.chat||a.rest58||a===st.opened?.obj||c.dist<.85||c.dist>3)return false;
     const x=a.x-p.x,z=a.z-p.z;return (x*Math.sin(p.yaw)+z*Math.cos(p.yaw))/c.dist>.50&&lineClear(w,p,p,a);
   });
   const c=cs[0];if(!c){st.focus=null;st.linger=0;return}
   if(st.focus?.obj!==c.obj||st.focus?.birth!==c.birth){st.focus=c;st.linger=0;return}
   st.linger+=dt;
   if(st.linger>=.48){
     st.opened={obj:c.obj,birth:c.birth};st.focus=null;st.linger=0;st.stats.autoTalks++;
     c.obj.wait53=Date.now()+2500;
     publish(w,{actor:c.obj,phase:"talk"},"pedestrian_greeting","Здравствуйте! Чем могу помочь?");dispatch(w,st);
   }
 }
 function draw(w,folk,a,dt,p){
   const q=sessions.get(w)?.active;if(!q||q.actor!==a||!a.active59||!folk.crowd)return false;
   if(q.phase==="enter"||q.phase==="exit"){
     const C=folk.crowd;
     if(folk.worn[a.k]!==a.seed){C.dress(a.k,Human.outfit(a.seed));folk.worn[a.k]=a.seed}
     q.pose.write(C.a,a.k);C.put("civil",d(a,p)<8?0:1,a.k,a.x,a.y,a.z,a.yaw,1,1);
   }else{folk.show(a.k,a,1,dt,p)}
   return true
 }
 function dispose(w){const s=sessions.get(w);if(!s)return;if(s.active)finish(w,s.active,false);sessions.delete(w)}
 function inspect(w){
   const s=sessions.get(w),q=s?.active;return {stats:{...s?.stats},model:s?.model.slice()||[],event:latest?.world===w?latest.event:null,active:q?{phase:q.phase,x:q.actor.x,z:q.actor.z,y:q.actor.y,carX:q.car.x,carZ:q.car.z,carSpeed:q.a.v,door:q.u.door.g.rotation.toArray().slice(0,3),on:q.actor.on,idx:q.a.idx58,actorId:q.actor.res?.id}:null};
 }
 return {limit,step,draw,cancel,dispose,subscribe,reply,inspect,get current(){return latest?.event||null}};
})();
window.PerevalWorldEvents=WorldInteraction59;
