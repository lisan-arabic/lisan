// City law is local to solo simulation. Remote MQTT peers are not authenticated;
// never sanction a remote player or trust a packet as evidence.
const Police58=(()=>{
 const records=new WeakMap(), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const laws={speed:["Превышение скорости",120],red:["Проезд на красный",180]};
 const data=H.law58=H.law58&&typeof H.law58==="object"?H.law58:{};
 for(const k of ["fines","paid","detentions","npcDetentions"])data[k]=Math.max(0,Math.floor(Number(data[k])||0));
 const states=new WeakMap(),root=document.createElement("div");
 root.id="police58";root.hidden=true;root.setAttribute("aria-live","polite");W("#hud").append(root);
 const local=w=>!!w?.big&&!!I?.tour&&!I.online;
 const state=w=>states.get(w);
 const active=w=>local(w)&&state(w)?.car;
 function sign(text,back="#162a4b"){
   const c=document.createElement("canvas");c.width=320;c.height=64;const g=c.getContext("2d");
   g.fillStyle=back;g.fillRect(0,0,320,64);g.fillStyle="#fff";g.font="bold 28px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(text,160,32);
   const map=new Ln(c);map.colorSpace=Ye;const m=new Ls(new Is({map,transparent:true,depthWrite:false}));m.scale.set(4,0.8,1);return m;
 }
 function recruitment(w,p){
   if(!local(w)||!p||!w.c)return null;
   const sites=w.stops.filter(s=>s.site?.city);
   if(!sites.length)return null;
   const near=sites.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b),c=w.c;
   let best=-1,bd=1e9;
   // Nearest actual city road with space clear of intersections; do not assume
   // a city map marker is located directly on a road.
   for(let k=0;k<c.roads.length;k++){
     const r=c.roads[k];if(!w.isTown[k]||r.k===4||r.len<36)continue;
     for(let j=r.i0+2;j<r.i0+r.n-2;j+=2){const d=Math.hypot(c.px[j]-near.x,c.pz[j]-near.z);if(w.jz[j]>12&&d<bd){best=j;bd=d}}
   }
   if(best<0)return null;
   const j=best,k=c.pr[j],r=c.roads[k],l=r.k<2?c.HW[r.k]-2.7:c.HW[r.k]*.52;
   return {kind:"p",id:"police-"+k,n:"Полицейский пост · "+near.n,x:c.px[j]-c.tz[j]*l,z:c.pz[j]+c.tx[j]*l,road:k};
 }
 function ensure(w,p){
   if(!local(w)){dispose(w);return null}
   let st=state(w);
   if(st)return st.car;
   const car=new Os(w,7,"#e7eaf2","Полиция",0,0,2);
   car.mesh.traverse(o=>{if(o.isSprite)o.visible=false});car.mesh.visible=false;w.group.add(car.mesh);
   const marker=sign("ПОЛИЦИЯ");w.group.add(marker);marker.visible=false;
   const o={on:0,x:0,z:0,hx:.95,hz:2.3,s:0,c:1,m:Solid.MAT.wall,y0:-1e9,y1:1e9,vx:0,vz:0};
   const lamps=[new qt(new Ze(.38,.11,.22),new Mn({color:0x23467f})),new qt(new Ze(.38,.11,.22),new Mn({color:0x7f242a}))];
   for(let i=0;i<2;i++){lamps[i].position.set((i?1:-1)*.23,1.57,0);car.mesh.add(lamps[i]);}
   const post=sign("ПОЛИЦЕЙСКИЙ ПОСТ");post.scale.set(5.5,1.1,1);w.group.add(post);post.visible=false;
   const a={car,o,r:-1,d:1,s:0,v:0,police58:true,lamps};
   st={car:a,marker,post,postWatch:0,postAt:null,time:0,cases:[],serial:0,case:null,lock:0,hold:0,notice:0};
   states.set(w,st);w.cars.push(o);w.movers=(w.city?.movers||[]).concat(w.cars);
   return a;
 }
 function spawn(w,a,p){
   const c=w.c,q=c.road(p.x,p.z),i=q.i,r=c.roads[c.pr[i]];
   if(r&&w.isTown[c.pr[i]]){
      const dir=Math.sin(p.yaw||0)*c.tx[i]+Math.cos(p.yaw||0)*c.tz[i]>=0?1:-1;
      const spots=[];for(const rr of c.roads){if(!w.isTown[c.pr[rr.i0]]||rr.k===4)continue;
         for(let j=rr.i0+2;j<rr.i0+rr.n-2;j+=3){
           if(w.jz[j]<20)continue;const d=Math.hypot(p.x-c.px[j],p.z-c.pz[j]);if(d<34||d>115)continue;
           const d0=rr===r?dir:1,off=(rr.k<2?c.HW[rr.k]-2.7:c.HW[rr.k]*.52)*d0;
           const x=c.px[j]-c.tz[j]*off,z=c.pz[j]+c.tx[j]*off;
           if(w.auto.some(b=>b.o.on&&dist(b.car,{x,z})<16)||Solid.inside(w,x,z,1.3))continue;
           spots.push({j,d:d0,x,z,score:d+(rr===r?0:20)+(rr===r&&(c.ps[j]-c.ps[i])*dir>0?55:0)});
         }
      }
      spots.sort((u,v)=>u.score-v.score);const s=spots[0];
      if(s){a.r=c.pr[s.j];a.d=s.d;a.s=c.ps[s.j];a.v=7;Object.assign(a.car,{x:s.x,z:s.z,y:w.h(s.x,s.z),yaw:Math.atan2(c.tx[s.j]*s.d,c.tz[s.j]*s.d)});return}
   }
   w.born(a,p);
 }
 function observe(w,st,target,actor,dt){
   if(!target||target.foot||!Number.isFinite(target.vf)||!st.car.o.on||dist(st.car.car,target)>145||target.ghost>0)return;
   if(actor?.police58)return;
   const c=w.c,q=c.road(target.x,target.z),i=q.i,road=c.roads[c.pr[i]];
   if(!road||!w.isTown[c.pr[i]]||q.d>1)return;
   let m=records.get(target);if(!m)records.set(target,m={speed:0,cool:0,prev:null});
   if(m.cool>st.time)return;
   if(st.time-(m.seen??st.time)>.3){m.speed=0;m.prev=null}m.seen=st.time;
   const speed=Math.abs(target.vf),limit=road.k===4?9:road.k===0?25:road.k===2?15:14;
   m.speed= speed>limit+2.7 ? m.speed+dt : Math.max(0,m.speed-dt*2);
   const dir=Math.sin(target.yaw)*c.tx[i]+Math.cos(target.yaw)*c.tz[i]>=0?1:-1;
   const s=c.ps[i]+(target.x-c.px[i])*c.tx[i]+(target.z-c.pz[i])*c.tz[i],left=dir>0?road.len-s:s,id=dir>0?road.jb:road.ja,stop=w.town?.stop(id,left,c.tx[i]*dir,c.tz[i]*dir)??Infinity;
   const red=Number.isFinite(stop)&&townLight(id,Math.abs(c.tx[i])>Math.abs(c.tz[i])?1:0)===0;
   const crossed=red&&m.prev?.id===id&&m.prev.road===c.pr[i]&&m.prev.stop>=0&&stop<0&&stop>-10&&speed>2;
   m.prev={id,stop,road:c.pr[i]};
   const reason=crossed?"red":m.speed>1.4?"speed":null;
   if(!reason||st.cases.some(k=>k.target===target&&k.state!=="closed"))return;
   m.speed=0;m.cool=st.time+25;
   const tc={caseId:++st.serial,n:"Нарушитель · "+laws[reason][0],reason,target,actor,state:"pursuit",created:st.time,stop:0,assigned:false,
     get x(){return this.target.x},get z(){return this.target.z}};
   st.cases.push(tc);
   if(target===F)jn("Полиция: "+laws[reason][0]+". Остановитесь у обочины.",3);
 }
 function select(st){
   for(const q of st.cases)if(q.state==="pursuit"&&(st.time-q.created>=120||q.actor&&!q.actor.o.on))q.state="expired";
   st.cases=st.cases.filter(q=>!["closed","expired"].includes(q.state));
   // Player may be pursued only on locally measured evidence; NPC cases don't evict it.
   st.case=st.cases.find(q=>q.target===F)||st.cases.find(q=>!q.assigned)||null;
 }
 function before(w,p,dt){
   const st=state(w);if(!st)return;
   st.time+=dt;st.lock=Math.max(0,st.lock-dt);
   for(const a of w.auto)if(a.detain58>0)a.detain58=Math.max(0,a.detain58-dt);
   if(!p.foot)observe(w,st,p,null,dt);
   for(const a of w.auto)if(a.o.on)observe(w,st,a.car,a,dt);
   select(st);
 }
 function after(w,p,dt){
   const st=state(w);if(!st)return;
   const a=st.car,tc=st.case;
   for(const q of st.cases){
     if(q.state==="detained"){if(st.time>=q.release){q.state="closed";if(q.actor)q.actor.detain58=0}continue}
     const target=q.target,person=target===F&&p.foot?p:target;
     if(!q.assigned&&a.o.on&&dist(a.car,person)<12&&Math.abs(person.vf)<.65&&a.v<1.4){
       q.stop+=dt;if(q.stop>=2)detention(st,q);
     }else q.stop=0;
   }
   const flashing=tc&&tc.state==="pursuit";
   a.lamps[0].material.color.setHex(flashing&&Math.floor(st.time*6)%2===0?0x65caff:0x23467f);
   a.lamps[1].material.color.setHex(flashing&&Math.floor(st.time*6)%2===1?0xff6760:0x7f242a);
   if((st.postWatch-=dt)<=0){st.postWatch=2;st.postAt=recruitment(w,p);}
   const post=st.postAt;st.post.visible=!!post&&dist(post,p)<100;if(st.post.visible)st.post.position.set(post.x,w.h(post.x,post.z)+3,post.z);
   st.marker.visible=!!a.o.on&&dist(a.car,p)<100;
   if(st.marker.visible){st.marker.position.set(a.car.x,a.car.y+2.5,a.car.z);st.marker.material.color.setHex(tc&&tc.state==="pursuit"?(Math.floor(st.time*5)%2?0x96b9ff:0xff9999):0xffffff);}
   root.hidden=!(st.lock>0||tc?.target===F&&tc.state==="pursuit");
   if(!root.hidden)root.textContent=st.lock>0?"Задержание · "+Math.ceil(st.lock)+" с · "+(tc?laws[tc.reason][0]:"проверка"):"Полиция: "+laws[tc.reason][0]+" · остановитесь · "+Math.round(dist(a.car,p))+" м";
 }
 function detention(st,q){
   if(q.state!=="pursuit")return false;
   q.state="detained";q.completed=true;q.release=st.time+8;
   if(q.target===F){const fine=Math.min(Math.max(0,H.pts||0),laws[q.reason][1]);H.pts-=fine;City53.eco.c+=fine;City53.eco.g+=fine;data.fines++;data.paid+=fine;data.detentions++;st.lock=8;fe();jn("Нарушение оформлено · штраф "+fine+" ₽ · задержание 8 с",3);}
   else {q.actor.detain58=8;const r=City53.res[1+(Math.max(0,q.actor.idx58||1)%Math.max(1,City53.res.length-1))];const fine=Math.min(r.cash,laws[q.reason][1]);r.cash-=fine;City53.eco.c+=fine;data.npcDetentions++;City53.eco.r=City53.res.map(x=>x.cash);fe();}
   return true;
 }
 function speed(w,a,dt){
   const st=state(w);if(!st)return 1;
   if(a.police58)return st.case?.state==="pursuit"?1.9:1;
   if(a.idx58!==2||!w.isTown[a.r])return 1;
   // one individual occasionally chooses a faster driving style; the offense is measured later
   return st.time%90>18&&st.time%90<32?1.65:1;
 }
 function limit(w,a,p){
   const st=state(w);if(!st)return Infinity;
   if(a.police58){
     const q=st.case;if(!q)return Infinity;
     const t=q.target===F?p:q.target,d=dist(a.car,t);
     if(q.state==="detained")return 0;
     if(d<23)return Math.max(0,Math.abs(t.vf||0)+Math.max(0,d-8)*.52);
     return Infinity;
   }
   if(a.detain58>0)return 0;
   const q=st.cases.find(k=>k.actor===a&&k.state==="pursuit");if(!q)return Infinity;
   const unit=q.assigned?p:st.car.car;
   const d=dist(a.car,unit);return d<20?0:d<50?5.5:Infinity;
 }
 function route(w,a,opts){
   const st=state(w),q=st?.case;if(!a.police58||!q||q.state!=="pursuit")return null;
   const target=q.target===F?Me():q.target,c=w.c,i=c.road(target.x,target.z).i,goal=c.pr[i];
   if(!c.roads[goal])return null;
   const immediate=opts.find(x=>x[0]===goal);if(immediate)return immediate;
   const end=c.roads[goal],goals=new Set([end.ja,end.jb].filter(x=>x>=0)),open=[],seen=new Set();
   for(const opt of opts){const r=c.roads[opt[0]],id=opt[1]?r.ja:r.jb; if(id>=0)open.push({id,first:opt,cost:r.len});}
   while(open.length){open.sort((a,b)=>a.cost-b.cost);const p=open.shift();if(seen.has(p.id))continue;seen.add(p.id);if(goals.has(p.id))return p.first;
     for(const [r,e] of w.joint.get(p.id)||[]){const rr=c.roads[r],id=e?rr.ja:rr.jb;if(id>=0&&rr.k!==4&&!seen.has(id))open.push({id,first:p.first,cost:p.cost+rr.len})}
   }
   return null;
 }
 function assign(w,p){const st=state(w);if(!local(w)||!st)return null;const q=st.cases.find(q=>q.actor&&q.state==="pursuit"&&!q.assigned);if(!q)return null;q.assigned=true;return q}
 function detain(w,q,p){const st=state(w);if(!local(w)||!st||!st.cases.includes(q)||!q.actor||!q.assigned||Shifts53.active?.base.kind!=="p"||dist(q.target,p)>9||Math.abs(q.target.vf)>.65||Math.abs(p.vf)>.65)return false;return detention(st,q)}
 function completed(q){return !!(q?.assigned&&q.completed&&["detained","closed"].includes(q.state))}
 function recycle(w,a){const st=state(w);if(st)for(const q of st.cases)if(q.actor===a&&q.state==="pursuit")q.state="expired";records.delete(a.car);a.detain58=0}
 function locked(w){return local(w)&&state(w)?.lock>0}
 function dispose(w){const st=state(w);if(!st)return;w.group.remove(st.car.car.mesh,st.marker,st.post);releaseVehicle(st.car.car.mesh);for(const m of [st.marker,st.post]){m.material.map.dispose();m.material.dispose()}w.cars=w.cars.filter(o=>o!==st.car.o);w.movers=(w.city?.movers||[]).concat(w.cars);states.delete(w);root.hidden=true}
 return {ensure,spawn,before,after,route,speed,limit,recruitment,assign,detain,completed,recycle,locked,dispose,state};
})();
window.WorldPolice58=Police58;
