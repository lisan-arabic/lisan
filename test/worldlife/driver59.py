"""Real built-game mobile Chromium scenario. Controlled initial positions, actual traffic/NPC state updates.
No simulated language model, no microphone. Test driver obstruction, door, walking, reply and return."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
mobile=os.environ.get("WORLD59_MOBILE_PLATFORM","")
mode="offline" if mobile else os.environ.get("WORLD59_MODE","base")
agents={"android":"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/132.0.0.0 Mobile Safari/537.36","iphone":"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1","ipad":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15"}
path=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Pereval.html').resolve()
with sync_playwright() as play:
 b=play.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={"width":900,"height":450},has_touch=mode!="model",is_mobile=mode!="model",**({"user_agent":agents[mobile]} if mobile else {}))
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 network=[]
 p.route('https://**/*',lambda r:(network.append(r.request.url),r.abort()))
 if mobile:
  p.add_init_script("Object.defineProperty(navigator,'deviceMemory',{get:()=>8});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});"+("Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'});" if mobile=="ipad" else ""))
 init="""localStorage.perevalNpcModel60="off";window.__noadapt=1;window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({q21:1,gq:1,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:true,ctl:{st:2,gas:1,gasc:1}});"""
 if mobile:init=init.replace('perevalNpcModel60="off"','perevalNpcModel60="on"')+'localStorage.perevalNpcAudio="off";'
 p.add_init_script(init)
 p.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000);print('opened',flush=True)
 p.wait_for_function("!!window.__g&&!document.querySelector('#boot')",polling=200,timeout=120000);print('booted',flush=True)
 if mobile:
  p.wait_for_timeout(950)
  startup=p.evaluate("""async()=>{const M=__npc.Mind53;let loadBlocked=false,modelBlocked=false;try{await M.load()}catch(e){loadBlocked=e.message.includes("телефоне")}try{await M.model()}catch(e){modelBlocked=e.message.includes("отключена")}M.test={createChatCompletion(){throw Error("unexpected inference")},exit(){}};const unexpectedReady=M.ready();M.startup();return {allowed:M.localAllowed(),ready:unexpectedReady,loadBlocked,modelBlocked,notice:!!document.querySelector("#npcModel60"),pref:localStorage.perevalNpcModel60}}""")
  print('MOBILE STARTUP',mobile,startup,flush=True)
  assert startup=={"allowed":False,"ready":False,"loadBlocked":True,"modelBlocked":True,"notice":False,"pref":"on"}
 p.locator('#big48').click(force=True)
 p.wait_for_function('!!__g.world?.big',polling=200,timeout=120000)
 p.evaluate("""()=>{const g=__g;window.keepRender59=g.R.render.bind(g.R);g.R.render=()=>{};g.race.t=20;for(let i=0;i<60;i++)g.step(1/60);__roam.begin({t:-1,x:2240,z:-4602,a:-1.57,v:{},k:0});g.world.settle(2240,-4602);for(let i=0;i<60;i++)g.step(1/60)}""")
 p.wait_for_function("!!__g.world?.folk?.crowd",polling=200,timeout=120000);print('city ready',flush=True)
 p.evaluate("mode=>{window.contractMode59=mode;const M=__npc.Mind53;window.contractTrace59=[];window.infer59=[];if(mode==='base')return;if(typeof M.worldEvent!=='function')throw Error('Missing GPT contract');const f=M.worldEvent;M.worldEvent=async e=>{const entry={id:e.id,kind:e.kind,birth:e.birth,actorReal:__g.world.folk.list.includes(e.actor),current:e.current(),ev:e};contractTrace59.push(entry);const r=await f(e);entry.status=r.status;return r};if(mode==='model')M.test={async createChatCompletion(o){infer59.push(o.messages[0].content);return {choices:[{message:{content:JSON.stringify({action:'chat',reply:'Тестовая реплика интеграции.'})}}]}}}}",mode)
 result=p.evaluate("""async()=>{
   const g=__g,W=g.world,E=PerevalWorldEvents,c=W.c,F=g.me;
   const roads=c.roads.map((r,k)=>({r,k})).filter(({r,k})=>W.isTown[k]&&r.len>130&&r.k!==4);
   const {r,k}=roads.sort((a,b)=>Math.hypot(c.px[a.r.i0]-2240,c.pz[a.r.i0]+4600)-Math.hypot(c.px[b.r.i0]-2240,c.pz[b.r.i0]+4600))[0];
   const spot=s=>{let i=r.i0;while(i<r.i0+r.n-2&&c.ps[i+1]<s)i++;const f=(s-c.ps[i])/(c.ps[i+1]-c.ps[i]||1),l=r.k<2?c.HW[r.k]-2.7:c.HW[r.k]*.52;
     return{x:c.px[i]+(c.px[i+1]-c.px[i])*f-c.tz[i]*l,z:c.pz[i]+(c.pz[i+1]-c.pz[i])*f+c.tx[i]*l,y:c.py[i],yaw:Math.atan2(c.tx[i],c.tz[i])}}
   function place(o,s,v=0){const q=spot(s);Object.assign(o,q,{vf:v,vx:Math.sin(q.yaw)*v,vz:Math.cos(q.yaw)*v,ghost:0});o.pose?.(.016)}
   const a=W.auto[1];if(!a)throw Error('traffic missing');
   // All other cars are placed far from this incident on real road samples.
   for(const m of W.auto)if(m!==a){let kk=c.roads.findIndex((rr,ix)=>W.isTown[ix]&&rr.len>160&&Math.hypot(c.px[rr.i0]-spot(52).x,c.pz[rr.i0]-spot(52).z)>120&&Math.hypot(c.px[rr.i0]-spot(52).x,c.pz[rr.i0]-spot(52).z)<450);if(kk>=0){let rr=c.roads[kk],i=rr.i0+6,v=c.HW[rr.k]*.52;Object.assign(m,{r:kk,s:c.ps[i],d:1,v:4});Object.assign(m.car,{x:c.px[i]-c.tz[i]*v,z:c.pz[i]+c.tx[i]*v,y:c.py[i],yaw:Math.atan2(c.tx[i],c.tz[i]),vf:4});m.o.on=1}}
   const pol=WorldPolice58.state(W)?.car;if(pol){pol.o.on=0;pol.r=-1}
   function run(n){for(let i=0;i<n;i++){g.race.t+=.05;W.traffic44(g.race.t,F)}}
   // unobstructed car must not honk
   place(F,102);place(a.car,40,3);Object.assign(a,{r:k,s:40,d:1,v:3});run(20);
   const pre=E.inspect(W).stats.horns;
   place(F,62);place(a.car,49,5);Object.assign(a,{r:k,s:49,d:1,v:5});
   const seen=[],events=[],off=E.subscribe(e=>events.push(e));
   const S=__npc.Shifts53;if(contractMode59==="model")S.panel("Чужое меню","world59-test");
   for(let i=0;i<700;i++){run(1);const v=E.inspect(W);if(v.active&&!seen.some(x=>x.phase===v.active.phase))seen.push(v.active);if(v.active?.phase==='talk')break}
   await new Promise(r=>setTimeout(r,40));
   const busyPreserved=contractMode59!=="model"||S.page==="world59-test"&&contractTrace59.some(e=>e.status==="busy");
   if(contractMode59==="model"){S.hide();for(let i=0;i<30;i++){run(1);if(i%3===0)await new Promise(r=>setTimeout(r,1));}}
   await new Promise(r=>setTimeout(r,50));
   const q=E.inspect(W),evt=events.find(e=>e.kind==='driver_request');
   window.testDriver59={a,F,W,E,run,spot,place,off};
   return {pre,stats:q.stats,active:q.active,seen,events,doorOpened:seen.some(x=>x.phase==='exit'),busyPreserved,modelStatus:q.model,actualTalk:__npc.Mind53.talking?.obj?.res?.id===q.active?.actorId,modelReplyAccepted:contractMode59==='model'?S.page==='talk'&&S.view.textContent.includes('Тестовая реплика интеграции.'):evt?E.reply(evt.id,'Проверка передачи реплики от адаптера.'):false};
 }""")
 print('DRIVER',json.dumps(result,ensure_ascii=False),flush=True)
 # Render one actual frame of the scene if the driver has approached.
 if result['active'] and result['active']['phase']=='talk':
   p.evaluate("()=>{__npc.Shifts53.hide();const i=PerevalWorldEvents.inspect(__g.world).active;__g.R.render=(scene,cam)=>{if(scene.children.length>8){cam.position.set(i.x-8,i.y+4.1,(i.z+i.carZ)*.5+4);cam.up.set(0,1,0);cam.lookAt((i.x+i.carX)*.5,i.y+1.1,(i.z+i.carZ)*.5);cam.updateMatrixWorld(true)}window.keepRender59(scene,cam)};__g.step(1/60);__g.R.render=()=>{}}")
   p.screenshot(path="/tmp/pereval-driver59-talk.png")
 result2=p.evaluate("""async()=>{
  const {W,E,run,spot,place,a,F,off}=window.testDriver59;
  const q=E.inspect(W),id=q.event?.id;
  if(contractMode59==="base")place(F,110);else{place(F,62);F.x+=Math.cos(F.yaw)*5.5;F.z-=Math.sin(F.yaw)*5.5;F.pose(.016)}const stages=[];
  for(let i=0;i<1000;i++){run(1);if(i%5===0)await new Promise(r=>setTimeout(r,1));const v=E.inspect(W);if(v.active&&!stages.includes(v.active.phase))stages.push(v.active.phase);if(!v.active&&v.stats.returns)break}
  const before={x:a.car.x,z:a.car.z};run(70);
  const after=E.inspect(W),moved=Math.hypot(a.car.x-before.x,a.car.z-before.z);
  off();const old=contractTrace59.find(e=>e.kind==='road_blocked');const stale=old?await __npc.Mind53.worldEvent(old.ev):null;return {contractStale:old?!old.ev.current()&&stale.status==='stale':null,model:after.model,stats:after.stats,active:after.active,stages,moved,staleRejected:id?!E.reply(id,'late'):null};
 }""")
 print('RETURN',json.dumps(result2,ensure_ascii=False),flush=True)
 # A physical on-foot character approaches an already rendered resident.
 result3=p.evaluate("""async()=>{
  const g=__g,W=g.world,E=PerevalWorldEvents,foot=__foot,p=foot.man;
  // Set controlled initial foot pose in the actual character; test the real dialogue callbacks.
  foot.S.st='walk'; g.me.vf=0;
  const candidates=W.folk.list.filter(a=>a.on&&a.res&&!a.driver59&&!a.path&&!a.ai53&&!a.cross&&!a.chat&&!a.customer58&&!a.rest58);
  for(const a of candidates){
   if(!Number.isFinite(a.x+a.z))continue;
   const road=W.c.road(a.x,a.z),i=road.i;
   for(const side of [1,-1]){
    const x=a.x+W.c.tx[i]*2*side,z=a.z+W.c.tz[i]*2*side,y=W.h(x,z);
    if(W.folk.blocked(x,z))continue;
    Object.assign(p,{x,z,y,yaw:Math.atan2(a.x-x,a.z-z),vx:0,vz:0,vf:0});
    const xx=a.x,zz=a.z;
    for(let n=0;n<16&&!__npc.Mind53.talking;n++){E.step(W,p,.05);if(n%2===0)await new Promise(r=>setTimeout(r,1));}
    await new Promise(r=>setTimeout(r,40));
    if(__npc.Mind53.talking?.obj===a){for(let n=0;n<60;n++)W.folk.step(.05,p);
     const e=E.inspect(W).event;return {opened:true,name:a.res.name,stopDistance:Math.hypot(a.x-xx,a.z-zz),event:e,model:E.inspect(W).model,reply:contractMode59==='model'?__npc.Shifts53.view.textContent.includes('Тестовая реплика интеграции.'):e?E.reply(e.id,'Проверка приветствия.'):false};}
   }
  }
  return {opened:false,stats:E.inspect(W).stats};
 }""")
 print('PEDESTRIAN',json.dumps(result3,ensure_ascii=False),flush=True)
 if mobile:
  actual=p.evaluate("""async()=>{const S=__npc.Shifts53;const view=S.view;const before=view.textContent;const form=view.querySelector("form");const input=form.querySelector("input");input.value="Привет!";form.requestSubmit();await new Promise(r=>setTimeout(r,100));return {before,after:view.textContent,ready:__npc.Mind53.ready(),onPage:S.page}}""")
  print('MOBILE CHAT',json.dumps(actual,ensure_ascii=False),flush=True)
  assert "Здравствуйте! Чем могу помочь?" in actual["before"] and "Безопасный режим" in actual["after"] and "Привет!" in actual["after"] and actual["onPage"]=="talk" and actual["ready"] is False
  downloads=[u for u in network if "huggingface" in u.lower() or "wllama" in u.lower()]
  print("MODEL NETWORK REQUESTS",len(downloads),flush=True)
  assert not downloads

 trace=p.evaluate("()=>({trace:contractTrace59.map(({ev,...e})=>e),inference:infer59.length})")
 print('CONTRACT',json.dumps(trace,ensure_ascii=False),flush=True)
 print('ERRORS',errors,flush=True)
 if mode!='base':
  assert result['actualTalk'] and result2['contractStale'] and all(e['actorReal'] for e in trace['trace'])
  assert any(e['kind']=='road_cleared' for e in trace['trace']) and any(e['kind']=='greeting' for e in trace['trace'])
  if mode=='model':
   assert result['busyPreserved'] and trace['inference']==3
   assert any(e['status']=='ok' and e['kind']=='greeting' for e in trace['trace'])
   trial=[e for e in trace['trace'] if e['kind']=='road_blocked']
   assert len({e['id'] for e in trial})==1 and any(e['status']=='busy' for e in trial) and any(e['status']=='ok' for e in trial)
  else:
   assert any(e['status']=='unavailable' for e in trace['trace'])
 assert not errors and result['stats']['horns']>result['pre'] and result['active'] and result['active']['phase']=='talk' and result['modelReplyAccepted'] and result2['stats']['returns']>=1 and not result2['active'] and result2['moved']>1 and result2['staleRejected'] and result3['opened'] and result3['stopDistance']<.5 and result3['reply']
 b.close()
