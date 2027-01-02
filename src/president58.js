// President: no role flag in H/localStorage. Only an authenticated owner service
// can grant a short-lived owner session; the public MQTT game has no authority.
// Escort is a local gameplay system; it is NOT a synchronized multiplayer role.
const President58 = (() => {
  const api = "/api/pereval-owner/";
  const ang = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let auth = null, queried = false, checking = false, at = 0, gen = 0, button, lastStatus = "Подтверждение владельца отсутствует";
  const states = new Map();
  const role = () => auth && auth.expires > Date.now() ? auth.account : null;
  const local = () => !!role() && navigator.onLine!==false && !!I?.tour && !I.online;
  async function call(path, data) {
    if (!["http:", "https:"].includes(location.protocol)) throw Error("Требуется сервер подтверждения владельца");
    const opts = { method: data === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) };
    if (data !== undefined) { opts.headers = { "Content-Type": "application/json" }; opts.body = JSON.stringify(data); }
    const r = await fetch(api + path, opts);
    const o = await r.json();
    if (!r.ok) throw Error(o.enrolled === false ? "Владелец ещё не зарегистрирован на сервере" : "Подтверждение отклонено");
    return o;
  }
  function accept(o) {
    auth = o.verified === true && o.role === "president" && typeof o.account === "string" && /^[A-Za-z0-9_.-]{1,80}$/.test(o.account) &&
      Number.isFinite(o.expires) && o.expires > Date.now() && o.expires <= Date.now() + 16 * 60 * 1000 ? { account: o.account, expires: o.expires } : null;
    lastStatus = auth ? "Владелец подтверждён сервером" : o.enrolled === false ? "На сервере ещё нет регистрации владельца" : "Войдите ключом зарегистрированного владельца";
  }
  async function refresh() {
    if (checking) return;
    checking = true; queried = true; at = Date.now() + 15000;
    const g = gen;
    try { const o = await call("status"); if (g === gen) accept(o); }
    catch { if (g === gen) { auth = null; lastStatus = "Сервер владельца недоступен. Роль не выдана."; } }
    finally { checking = false; }
  }
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  async function loginFile(file) {
    if (!file || file.size > 4096) throw Error("Выберите приватный ключ владельца JSON");
    if (!globalThis.crypto?.subtle) throw Error("Для ключа требуется HTTPS или localhost");
    const jwk = JSON.parse(await file.text()), g = ++gen;
    auth = null;
    if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.d) throw Error("Нужен приватный ключ P-256");
    // Key material remains in the browser; only a single-use signature goes to server.
    const key = await globalThis.crypto.subtle.importKey("jwk", jwk, {name:"ECDSA",namedCurve:"P-256"}, false, ["sign"]);
    const c = await call("challenge", {});
    if (typeof c.nonce !== "string" || c.challenge !== "PEREVAL_OWNER_V1:" + c.nonce) throw Error("Некорректный ответ сервера");
    const proof = await globalThis.crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(c.challenge));
    const o = await call("verify",{nonce:c.nonce,signature:b64(proof)});
    if (g !== gen) return false;
    accept(o); queried = true; at = Date.now() + 15000;
    return !!role();
  }
  async function logout() {
    ++gen; auth = null; lastStatus = "Сессия закрыта"; at = Date.now() + 15000;
    try { await call("logout",{}); } catch {}
  }
  function panel() {
    const box = Shifts53.panel("Президент · подтверждение", "president");
    const line = Shifts53.el(box,"p",lastStatus);
    if (I?.online) Shifts53.el(box,"p","В публичном онлайне роль отключена: там нет подтверждённых аккаунтов.");
    if (role()) {
      Shifts53.el(box,"p","Аккаунт: " + role());
      Shifts53.btn(box,"Выйти из аккаунта",async()=>{await logout();panel()});
    } else {
      Shifts53.el(box,"p","Файл ключа создаёт владелец при регистрации. Никогда не публикуйте и не отправляйте этот файл другим людям.");
      const input = Shifts53.el(box,"input",""); input.type = "file"; input.accept = ".json,application/json"; input.setAttribute("aria-label","Приватный ключ владельца");
      const go = Shifts53.btn(box,"Подтвердить ключ",async()=>{go.disabled=true;line.textContent="Подтверждение…";try{if(await loginFile(input.files?.[0]))panel();else line.textContent=lastStatus}catch(e){line.textContent=e.message}finally{go.disabled=false}});
      Shifts53.btn(box,"Проверить сессию", async()=>{await refresh();if(Shifts53.page==="president")panel()});
    }
  }
  function mount() {
    const bar = document.querySelector("#jobs53>div");
    if (!bar || button?.parentNode === bar) return;
    button = Shifts53.btn(bar,"Президент",()=>{panel();if(!queried)refresh().then(()=>{if(Shifts53.page==="president")panel()})});
    button.id = "president58";
  }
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
    mount();if(button)button.textContent=local()?"Охрана":"Президент";
    if(auth&&Date.now()>at&&!checking)refresh();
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
  return {step,dispose,inspect,refresh,loginFile,logout};
})();

window.__president58 = Object.freeze({inspect:President58.inspect});
