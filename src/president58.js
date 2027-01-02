// President: no role flag in H/localStorage. Only an authenticated owner service
// can grant a short-lived owner session; the public MQTT game has no authority.
// Escort is a local gameplay system; it is NOT a synchronized multiplayer role.
const President58 = (() => {
  const ang = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let auth = null, gen = 0, lastStatus = "Подтверждение владельца отсутствует";
  // Только публичный ключ подписи. Секрет и проверка личности находятся
  // в закрытом кабинете владельца, не в игре и не в GitHub.
  const ownerSite="https://pereval-owner-access-61.caringdeck5.chatgpt.site";
  const ownerPublic=Object.freeze({"kty":"EC","x":"s7mtAZ200bTwk9Li9W9V0IxRFtZcU_lQ1o4L00Oot1Y","y":"6i5vTxmdyfKwNOc8vY_ZwgwBZCdHyz3Qt43KF90GpHg","crv":"P-256"});
  const CHALLENGE="perevalOwnerChallenge61", TICKET="perevalOwnerTicket61", TTL=8*60*60*1000;
  const readStore=k=>{try{return JSON.parse(sessionStorage.getItem(k)||"null")}catch{return null}};
  const writeStore=(k,v)=>{try{if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  let accessRequested=new URLSearchParams(location.search).get("owner")==="1", ownerNotice=false, pendingChallenge=readStore(CHALLENGE);
  const decode=s=>{if(typeof s!=="string"||!/^[A-Za-z0-9_-]+$/.test(s))throw Error("Неверный формат кода");return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4)),v=>v.charCodeAt(0))};
  // Билет привязан к неэкспортируемому приватному ключу браузера, а не
  // только к значению sessionStorage. Копирование кода не переносит право.
  async function deviceKey(value){
    if(!globalThis.indexedDB)throw Error("Для защищённого входа нужно разрешить локальное хранилище");
    const db=await new Promise((resolve,reject)=>{
      const op=indexedDB.open("perevalOwner61",1);
      op.onupgradeneeded=()=>op.result.createObjectStore("keys");
      op.onsuccess=()=>resolve(op.result);op.onerror=()=>reject(Error("Хранилище владельца недоступно"));
      op.onblocked=()=>reject(Error("Закройте другие вкладки игры и повторите"));
    });
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction("keys",value===undefined?"readonly":"readwrite"),store=tx.objectStore("keys");
      const ask=value===undefined?store.get("active"):value===null?store.delete("active"):store.put(value,"active");
      tx.oncomplete=()=>resolve(ask.result);tx.onerror=tx.onabort=()=>reject(Error("Не удалось сохранить ключ устройства"));
    })}finally{db.close()}
  }
  async function fingerprint(publicKey){
    const j=await crypto.subtle.exportKey("jwk",publicKey);
    return b64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([j.x,j.y]))));
  }
  async function beginChallenge(){
    if(!globalThis.crypto?.subtle)throw Error("Вход владельца требует защищённого браузера HTTPS");
    if(pendingChallenge&&Date.now()-pendingChallenge.at<10*60*1000&&Date.now()>=pendingChallenge.at&&/^[A-Za-z0-9_-]{43}$/.test(pendingChallenge.nonce)){
      const old=await deviceKey();if(old?.privateKey&&!old.privateKey.extractable&&await fingerprint(old.publicKey)===pendingChallenge.nonce)return pendingChallenge;
    }
    const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    pendingChallenge={nonce:await fingerprint(pair.publicKey),at:Date.now()};
    await deviceKey(pair);
    if(!writeStore(CHALLENGE,pendingChallenge))throw Error("Разрешите сохранение сеанса в браузере");return pendingChallenge;
  }
  async function verifyTicket(ticket,challenge,restore=false){
    if(typeof ticket!=="string"||ticket.length>1800||!challenge||!/^[-A-Za-z0-9_]{43}$/.test(challenge.nonce)||!Number.isFinite(challenge.at))throw Error("Начните новый вход владельца");
    const parts=ticket.trim().split(".");if(parts.length!==2)throw Error("Неверный код");
    const [body,sig]=parts,signature=decode(sig);
    if(signature.length!==64)throw Error("Неверная подпись");
    const key=await crypto.subtle.importKey("jwk",ownerPublic,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,signature,new TextEncoder().encode(body)))throw Error("Подпись владельца не подтверждена");
    const p=JSON.parse(new TextDecoder().decode(decode(body))),now=Date.now();
    if(p.v!==1||p.aud!=="pereval-owner61"||p.role!=="president"||p.nonce!==challenge.nonce||
       !Number.isFinite(p.iat)||!Number.isFinite(p.exp)||p.iat<challenge.at-120000||p.iat>now+30000||
       p.iat>challenge.at+10*60*1000||p.exp<=now||p.exp-p.iat!==TTL||
       (!restore&&now-challenge.at>10*60*1000))throw Error("Код истёк или выдан для другого входа");
    const pair=await deviceKey();
    if(!pair?.privateKey||pair.privateKey.extractable||await fingerprint(pair.publicKey)!==p.nonce)throw Error("Код выдан для другого устройства");
    const challengeBytes=crypto.getRandomValues(new Uint8Array(32)),proof=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},pair.privateKey,challengeBytes);
    if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},pair.publicKey,proof,challengeBytes))throw Error("Ключ устройства не подтверждён");
    return {account:"owner",expires:p.exp};
  }
  async function hostedLogin(raw,record=pendingChallenge,restore=false){
    const g=++gen;const ticket=String(raw||"").trim(),next=await verifyTicket(ticket,record,restore);
    if(g!==gen)return false;
    auth=next;pendingChallenge=null;writeStore(CHALLENGE,null);
    writeStore(TICKET,{ticket,challenge:record});
    lastStatus="Владелец подтверждён";accessRequested=false;ownerNotice=true;return true;
  }
  async function startup(){
    const hash=new URLSearchParams(location.hash.slice(1)),ticket=hash.get("owner61");
    if(ticket){
      try{const u=new URL(location.href);u.hash="";u.searchParams.delete("owner");history.replaceState(null,"",u.href)}catch{}
      try{await hostedLogin(ticket)}catch(e){lastStatus=e.message;accessRequested=true}
      return;
    }
    if(accessRequested)try{const u=new URL(location.href);u.searchParams.delete("owner");history.replaceState(null,"",u.href)}catch{}
    const saved=readStore(TICKET);
    if(saved)try{await hostedLogin(saved.ticket,saved.challenge,true)}catch{writeStore(TICKET,null)}
  }
  const states = new Map();
  const role = () => auth && auth.expires > Date.now() ? auth.account : null;
  const local = () => !!role() && navigator.onLine!==false && !!I?.tour && !I.online;
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  async function logout() {
    ++gen;auth=null;pendingChallenge=null;writeStore(CHALLENGE,null);writeStore(TICKET,null);lastStatus="Сессия закрыта";
    try{await deviceKey(null)}catch{}
  }
  // Нет обычной кнопки «Президент»/«Охрана». Вход открывает отдельная
  // ссылка или пять касаний номера версии. Знание входа прав не даёт.
  function panel() {
    const box = Shifts53.panel("Личный вход владельца", "president");
    const line = Shifts53.el(box,"p",lastStatus);
    if (I?.online) {Shifts53.el(box,"p","В общей сетевой игре роль недоступна.");return}
    if (role()) {
      Shifts53.el(box,"p","Сопровождение включено в одиночном мире.");
      Shifts53.btn(box,"Завершить сессию",async()=>{await logout();Shifts53.hide()});
      return;
    }
    Shifts53.el(box,"p","Подтверждение доступно исключительно зарегистрированному аккаунту владельца.");
    const open=Shifts53.btn(box,"Открыть закрытый кабинет",async()=>{
      open.disabled=true;try{const c=await beginChallenge();const u=new URL(ownerSite);u.searchParams.set("challenge",c.nonce);location.assign(u.href)}catch(e){line.textContent=e.message}finally{open.disabled=false}
    },"go");
    Shifts53.el(box,"p","В Android-приложении скопируйте код из кабинета и вернитесь сюда. В браузере нажмите «Вернуться в игру».");
    const input=Shifts53.el(box,"input","");input.type="text";input.autocomplete="off";input.spellcheck=false;input.placeholder="Код подтверждения";input.maxLength=1800;
    const go=Shifts53.btn(box,"Подтвердить код",async()=>{
      go.disabled=true;try{if(await hostedLogin(input.value)){input.value="";Shifts53.hide();jn("Владелец подтверждён. Охрана включена.",3)}}catch(e){line.textContent=e.message}finally{go.disabled=false}
    });
    Shifts53.btn(box,"Начать новый вход",()=>{pendingChallenge=null;writeStore(CHALLENGE,null);panel()});
  }
  let taps=0,tapAt=0;
  function hiddenEntry(){
    const now=Date.now();if(now-tapAt>1200)taps=0;tapAt=now;if(++taps<5)return;taps=0;accessRequested=true;
    const status=document.querySelector("#upt");if(status)status.textContent="Личный вход будет открыт в одиночном Большом крае.";
    jn("Личный вход при открытии Большого края",2.5);
  }
  document.querySelector("#upv")?.addEventListener("pointerup",hiddenEntry);
  void startup();
  function safePoint(w,x,z,y,pad=.35) {
    const h=w.h(x,z,y+0.6);
    return Number.isFinite(h) && Math.abs(h-y)<.85 && (w.waterAt?.(x,z)??-1e9)<h+.3 && !Solid.inside(w,x,z,pad);
  }
  function carPoint(w,p,side,extra=0,laneScale=.5) {
    const gap = 12+Math.min(10,Math.abs(p.vf||0)*.45)+extra, x=p.x+Math.sin(p.yaw)*gap*side,z=p.z+Math.cos(p.yaw)*gap*side;
    const c=w.c,q=c.road(x,z),i=q.i;
    if(i<0 || Math.min(q.d,q.bd)>14) return null;
    const dir=Math.sin(p.yaw)*c.tx[i]+Math.cos(p.yaw)*c.tz[i]>=0?1:-1;
    const rd=c.roads[c.pr[i]],lane=Math.max(1.3, c.HW[rd.k]*laneScale),tx=c.tx[i]*dir,tz=c.tz[i]*dir;
    return {x:c.px[i]-tz*lane,z:c.pz[i]+tx*lane,yaw:Math.atan2(tx,tz)};
  }
  function safeCar(w,car,p,x,z,yaw) {
    const h=w.h(x,z,car.y+0.5),ob=car.escortCollider;
    if(!Number.isFinite(h)||Math.abs(h-car.y)>1.3||(w.waterAt?.(x,z)??-1e9)>h+.3)return false;
    const q=w.c.road(x,z);
    if(q.i<0||Math.min(q.d,q.bd)>-.25||Math.hypot(p.x-x,p.z-z)<6.2)return false;
    if(w.auto?.some(a=>a.o?.on&&dist(a.car,{x,z})<5.7))return false;
    if(w.folk?.list?.some(a=>a.on&&dist(a,{x,z})<3))return false;
    const was=ob?.on;if(ob)ob.on=0;
    try{return !Solid.blocked(w,x,z,yaw,car.id).length;}finally{if(ob)ob.on=was;}
  }
  function register(w,o) {
    if(!w.movers?.includes(o))w.movers=[...(w.movers||[]),o];
  }
  function collider(car,on) {
    const [hw,front,back]=Solid.shell(car), o=car.escortCollider;
    Object.assign(o,{on:!!on,x:car.x,z:car.z,hx:hw,hz:(front+back)/2,s:Math.sin(car.yaw),c:Math.cos(car.yaw),vx:car.vx,vz:car.vz,y0:car.y-1,y1:car.y+1.5});
    register(car.world,o);
  }
  function born(w,p,side) {
    // Search several free road positions; never spawn inside a crossing, building,
    // police car or another escort. If none fit, retry rather than clipping.
    const targets=[];
    for(const extra of [0,4,8,12,-3,18,24])for(const lane of [.5,.32,.65]){
      const pos=carPoint(w,p,side,extra,lane);
      if(pos&&((pos.x-p.x)*Math.sin(p.yaw)+(pos.z-p.z)*Math.cos(p.yaw))*side>6.2)targets.push(pos);
    }
    if(!targets.length)return null;
    const car=new Os(w,12,"#080a0e","Охрана президента",[],0,2);
    car.mesh.traverse(o=>{if(o.isSprite)o.visible=false});
    car.escortCollider={on:0,m:Solid.MAT.wall};
    for(const to of targets){
      Object.assign(car,{x:to.x,z:to.z,y:w.h(to.x,to.z,p.y+1),yaw:to.yaw,vx:0,vz:0,vf:0});
      if(!safeCar(w,car,p,car.x,car.z,car.yaw))continue;
      w.group.add(car.mesh);car.mesh.visible=true;car.pose(.016);collider(car,true);return car;
    }
    releaseVehicle(car.mesh);return null;
  }
  function removeCar(car) { if(!car)return;car.escortCollider.on=0;const w=car.world;w.movers=w.movers?.filter(o=>o!==car.escortCollider)||[];releaseVehicle(car.mesh); }
  function steerCar(w,car,p,to,dt) {
    const oldX=car.x,oldZ=car.z,oldYaw=car.yaw,oldV=Math.max(0,car.vf||0);
    let v=0, yaw=oldYaw;
    if(to){
      const dx=to.x-car.x,dz=to.z-car.z,d=Math.hypot(dx,dz), target=Math.atan2(dx,dz), e=ang(target-oldYaw);
      // If leader slows or the target falls behind us, brake rather than crossing the leader.
      const lead=Math.max(0,(p.vx||0)*Math.sin(oldYaw)+(p.vz||0)*Math.cos(oldYaw));
      const along=dx*Math.sin(oldYaw)+dz*Math.cos(oldYaw);
      const aim=Lt(lead+along*1.15,0,33);
      v=oldV+Lt(aim-oldV,-8*dt,3.2*dt);
      yaw=oldYaw+Lt(e,-1.2*dt,1.2*dt)*Math.min(1,v/2);
      if(d<1.2){yaw=oldYaw;if(lead<.1)v=Math.max(0,oldV-8*dt);}
      // Respect signal while approaching same intersection.
      const q=w.c.road(car.x,car.z),i=q.i;
      if(i>=0&&w.town){
        const c=w.c,r=c.roads[c.pr[i]],dir=Math.sin(yaw)*c.tx[i]+Math.cos(yaw)*c.tz[i]>=0?1:-1,left=dir>0?r.len-c.ps[i]:c.ps[i],red=w.town.stop(dir>0?r.jb:r.ja,left,c.tx[i]*dir,c.tz[i]*dir);
        if(red>-1&&red<25)v=Math.min(v,red<1?0:Math.sqrt(5*(red-.8)));
      }
      const len=v*dt, steps=Math.max(1,Math.ceil(len/.22));
      for(let k=0;k<steps;k++){
        const x=car.x+Math.sin(yaw)*len/steps,z=car.z+Math.cos(yaw)*len/steps;
        if(!safeCar(w,car,p,x,z,yaw)){v=0;yaw=oldYaw;break}
        car.x=x;car.z=z;
      }
    } else v=0;
    car.yaw=yaw;car.y=w.h(car.x,car.z,car.y+.5);
    car.vx=(car.x-oldX)/(dt||1);car.vz=(car.z-oldZ)/(dt||1);car.vf=Math.hypot(car.vx,car.vz);car.yr=ang(yaw-oldYaw)/(dt||1);car.st=Lt(car.yr,-1,1);car.inp.b=car.vf<oldV-.01?1:0;
    car.air=0;car.gnd=true;car.road=true;car.nx=0;car.ny=1;car.nz=0;car.pose(Math.max(.001,dt));collider(car,true);
  }
  function threat(w,p) {
    // Only real approaching in-game cars; no inference from speech or identity.
    const cars=[...(w.auto||[]).filter(a=>a.o?.on).map(a=>a.car), ...Array.from(Qn.values(),o=>o.car)];
    return cars.find(a=>{
      if(!a||a===F)return false;
      const x=p.x-a.x,z=p.z-a.z,d=Math.hypot(x,z),v=Math.hypot(a.vx||0,a.vz||0);
      return d>1&&d<15&&v>5&&(x*(a.vx||0)+z*(a.vz||0))/(d*v)>.85;
    })||null;
  }
  function guardTarget(p,s,alert) {
    const f=alert?-2.4:-1.8,l=(alert?1.05:1.6)*s;
    return {x:p.x+Math.sin(p.yaw)*f+Math.cos(p.yaw)*l,z:p.z+Math.cos(p.yaw)*f-Math.sin(p.yaw)*l};
  }
  function spawnGuard(w,p,s) {
    const to=guardTarget(p,s,false);
    for(const [x,z] of [[to.x,to.z],[p.x+Math.cos(p.yaw)*s*2.2,p.z-Math.sin(p.yaw)*s*2.2],[p.x-Math.sin(p.yaw)*3+Math.cos(p.yaw)*s,p.z-Math.cos(p.yaw)*3-Math.sin(p.yaw)*s]]){
      if(safePoint(w,x,z,p.y))return{x,z,y:w.h(x,z,p.y+.5),yaw:p.yaw,speed:0,walker:new Walker(s>0?.35:.73),pose:new Human.Pose(),s};
    }
    return null;
  }
  function moveGuard(w,g,p,a,dt,others) {
    const goal=guardTarget(p,g.s,!!a),dx=goal.x-g.x,dz=goal.z-g.z,d=Math.hypot(dx,dz),want=Math.atan2(dx,dz),v=d<.5?0:Math.min(4.3,d*1.6);
    g.speed=0;
    if(v>0){
      const turn=ang(want-g.yaw);g.yaw+=Lt(turn,-7*dt,7*dt);
      for(const k of [0, .65,-.65,1.25,-1.25]){
        const t=g.yaw+k,step=v*dt*Math.max(.3,Math.cos(turn)),x=g.x+Math.sin(t)*step,z=g.z+Math.cos(t)*step;
        if(Math.hypot(x-p.x,z-p.z)<.85||others.some(o=>o!==g&&dist(o,{x,z})<.8)||!safePoint(w,x,z,g.y))continue;
        g.x=x;g.z=z;g.speed=step/(dt||1);g.yaw=t;break;
      }
    }else g.yaw+=Lt(ang(p.yaw-g.yaw),-5*dt,5*dt);
    g.y=w.h(g.x,g.z,g.y+.5);
    const look=a?Lt(ang(Math.atan2(a.x-g.x,a.z-g.z)-g.yaw),-1,1):0;
    g.walker.step(g.pose,Math.max(.001,dt),{x:g.x,y:g.y,z:g.z,yaw:g.yaw,v:g.speed,want,look,glance:!!a,full:1,ground:(X,Z)=>w.h(X,Z,g.y+.5)});
  }
  function state(w){if(!states.has(w))states.set(w,{cars:[null,null],guards:[],wait:0,alert:false});return states.get(w)}
  function step(w,p,dt){
    if(auth&&auth.expires<=Date.now()){auth=null;writeStore(TICKET,null);lastStatus="Сессия владельца истекла";}
    if(accessRequested&&I?.tour&&!I.online&&Shifts53.world===w&&Shifts53.view.hidden&&Math.abs(p.vf||0)<.7){accessRequested=false;panel()}
    if(ownerNotice&&local()){ownerNotice=false;jn("Владелец подтверждён. Охрана включена.",3)}
    if(!local()){dispose(w);return}
    dt=Lt(dt,0,.05);if(!dt)return;
    const s=state(w);s.wait-=dt;
    const walking=!!p.foot, a=threat(w,walking && Foot.S.st!=="walk" && Foot.S.st!=="go" ? F : p);
    if(!!a!==s.alert){s.alert=!!a;if(a)jn("Охрана: рядом приближается машина",2.5)}
    // The escort parks while its principal is on foot. Remains a collider.
    if(!walking){
      if(s.wait<=0){s.wait=1;s.cars.forEach((car,i)=>{
        if(car&&dist(car,p)>230){removeCar(car);s.cars[i]=null}
        if(!s.cars[i]&&Math.abs(p.vf||0)<9)s.cars[i]=born(w,p,i? -1:1);
      })}
      s.cars.forEach((car,i)=>{if(car)steerCar(w,car,p,carPoint(w,p,i?-1:1),dt)});
      if(s.crowd){s.crowd.begin();s.crowd.end()}s.guards=[];
      return;
    }
    for(const car of s.cars)if(car)steerCar(w,car,F,null,dt);
    if(Foot.S.st!=="walk" && Foot.S.st!=="go"){if(s.crowd){s.crowd.begin();s.crowd.end()}return;}
    if(!s.crowd){
      if(!s.loading){s.loading=true;Human.load().then(()=>{
        if(states.get(w)!==s||!local())return;
        s.crowd=new Human.Crowd(w.group,2,{top:be.tier?0:1,shadow:!!be.tier});
        for(let i=0;i<2;i++){const f=Human.OWN(),black=Human.lin("#101215");Object.assign(f,{top:Human.lin("#d0d0d0"),jacket:black,pants:black,accent:black,shoe:black,style:0,denim:0,sole:.08});s.crowd.dress(i,f)}
      }).catch(()=>{}).finally(()=>{s.loading=false})}
      return;
    }
    if(s.wait<=0){s.wait=1;for(const sign of [-1,1])if(!s.guards.some(g=>g.s===sign)){const g=spawnGuard(w,p,sign);if(g)s.guards.push(g)}}
    s.crowd.begin();
    for(const [i,g] of s.guards.entries()){
      moveGuard(w,g,p,a,dt,s.guards);g.pose.write(s.crowd.a,i);
      s.crowd.put("civil",dist(g,p)<10?0:1,i,g.x,g.y,g.z,g.walker.vy,1.04);
    }
    s.crowd.end();
  }
  function dispose(w) { const s=states.get(w);if(!s)return;states.delete(w);for(const car of s.cars)removeCar(car);s.crowd?.dispose(); }
  // Diagnostic readout for acceptance tests (no ability to grant role).
  function inspect(w){const s=states.get(w);return{account:role(),active:local(),cars:(s?.cars||[]).filter(Boolean).map(c=>({x:c.x,z:c.z,yaw:c.yaw,visible:c.mesh.visible,collider:!!c.escortCollider.on,registered:!!w.movers?.includes(c.escortCollider)})),guards:(s?.guards||[]).map(g=>({x:g.x,z:g.z,yaw:g.yaw,speed:g.speed})),alert:!!s?.alert,guardMeshes:s?.crowd?.sets?.civil?.reduce((n,q)=>n+(q?.m?.visible?q.m.count:0),0)||0}}
  return {step,dispose,inspect};
})();

window.__president58 = Object.freeze({inspect:President58.inspect});
