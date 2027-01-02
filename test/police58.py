"""Browser integration scenario. Real compiled game, SwiftShader, controlled initial road placements, no mocked law outcomes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys,os
file=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Pereval.html').resolve()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROME","/tmp/chromium"),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page=b.new_page(viewport={"width":900,"height":450},has_touch=True,is_mobile=True)
    err=[]
    page.on('pageerror',lambda e:err.append(str(e)))
    page.route('https://**/*',lambda r:r.abort())
    page.add_init_script("""localStorage.pereval=JSON.stringify({q21:1,gq:1,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:true,ctl:{st:2,gas:1,gasc:1}});localStorage.perevalNpcModel60="off";window.__noadapt=1;window.requestAnimationFrame=f=>0;""")
    page.goto(file.as_uri(),wait_until="domcontentloaded",timeout=120000)
    print("opened",flush=True)
    page.wait_for_function("!!window.__g && !document.querySelector('#boot')",polling=200,timeout=120000)
    print("booted",flush=True)
    page.locator("#big48").evaluate("e=>e.click()")
    page.wait_for_function("!!__g.world?.big",polling=200,timeout=120000)
    print("city started",flush=True)
    page.evaluate("()=>{__g.R.render=()=>{};__g.race.t=20;for(let i=0;i<60;i++)__g.step(1/60)}")
    print("city stepped",flush=True)
    result=page.evaluate("""phase => {
      const g=__g, W=g.world, P=WorldPolice58, player=g.me;
      g.R.render=()=>{};
      __roam.begin({t:-1,x:2240,z:-4602,a:-Math.PI/2,v:{},k:0});W.settle(2240,-4602);
      const c=W.c;
      // Flow is stepped many times faster than wall clock. Advance the traffic
      // signal clock by simulated time as well; otherwise a red light stays red
      // for the entire 60 s chase even though the simulation elapses.
      const wallNow=Date.now, originalFlow=W.flow.bind(W);
      let simClock=Math.floor(wallNow()/26000)*26000+phase*1000;
      Date.now=()=>simClock;
      W.flow=(dt,p)=>{simClock+=dt*1000;return originalFlow(dt,p)};
      function run(n,dt=.05){for(let j=0;j<n;j++)W.flow(dt,player)}
      run(20);
      const st=P.state(W), a=st.car;
      if(!a.o.on)throw Error('patrol missing');
      const patrol0=[a.car.x,a.car.z];run(60);const patrolDistance=Math.hypot(a.car.x-patrol0[0],a.car.z-patrol0[1]);
      // Place the actual game player and police on the same sufficiently long city road.
      const roads=c.roads.map((r,k)=>({r,k})).filter(({r,k})=>W.isTown[k]&&r.len>120&&r.k!==4);
      const {r,k}=roads.sort((a,b)=>Math.hypot(c.px[a.r.i0]-2240,c.pz[a.r.i0]+4600)-Math.hypot(c.px[b.r.i0]-2240,c.pz[b.r.i0]+4600))[0];
      const spot=(s)=>{let i=r.i0;while(i<r.i0+r.n-2&&c.ps[i+1]<s)i++;const t=(s-c.ps[i])/(c.ps[i+1]-c.ps[i]||1),x=c.px[i]+(c.px[i+1]-c.px[i])*t,z=c.pz[i]+(c.pz[i+1]-c.pz[i])*t,l=r.k<2?c.HW[r.k]-2.7:c.HW[r.k]*.52;
        return{x:x-c.tz[i]*l,z:z+c.tx[i]*l,y:c.py[i],yaw:Math.atan2(c.tx[i],c.tz[i])}};
      function put(obj,s,v){Object.assign(obj,spot(s),{vf:v,vx:Math.sin(spot(s).yaw)*v,vz:Math.cos(spot(s).yaw)*v,ghost:0});}
      // Other traffic off for reproducibility; the real police car still patrols.
      g.S.traffic44=false;run(2);
      put(player,85,0);Object.assign(a,{r:k,s:42,d:1,v:7});put(a.car,42,7);run(20);
      const noFalse=st.cases.length===0;
      // Speed is provided as an initial actual vehicle state, then sustained by moving down the road.
      const base=g.S.pts, n0=g.S.law58.detentions;
      for(let i=0;i<36;i++){put(player,85+i*.52,27);W.flow(.05,player)}
      const detected=st.cases.some(q=>q.target===player&&q.reason==='speed');
      const before=Math.hypot(a.car.x-player.x,a.car.z-player.z);
      put(player,106,0);
      for(let i=0;i<800&&!P.locked(W);i++)W.flow(.05,player);
      const after=Math.hypot(a.car.x-player.x,a.car.z-player.z);
      const detained=P.locked(W), paid=g.S.pts===base-120&&g.S.law58.detentions===n0+1;
      run(165);const unlocked=!P.locked(W);run(25);const exactlyOnce=g.S.pts===base-120&&g.S.law58.detentions===n0+1;
      // NPC traffic offender: observed by the same real patrol, then slows when pursued.
      g.S.traffic44=true;run(4);const npc=W.auto[2],npcInitial=g.S.law58.npcDetentions,playerCash=g.S.pts;
      // Initial controlled scenario on the same road; other cars remain live.
      put(player,24,0);Object.assign(a,{r:k,s:55,d:1,v:12});put(a.car,55,12);
      for(let i=0;i<37;i++){Object.assign(npc,{r:k,s:85+i*.52,d:1,v:27});put(npc.car,npc.s,27);npc.o.on=1;W.flow(.05,player)}
      const npcCase=st.cases.find(q=>q.actor===npc&&q.state==='pursuit');
      const npcDetected=!!npcCase;let npcDistance=npcCase?Math.hypot(a.car.x-npc.car.x,a.car.z-npc.car.z):null;
      for(let i=0;i<1200&&npcCase?.state==='pursuit';i++)W.flow(.05,player);
      const npcDetained=!!npcCase?.completed&&g.S.law58.npcDetentions===npcInitial+1,npcNoPlayerFine=g.S.pts===playerCash,npcFinalDistance=Math.hypot(a.car.x-npc.car.x,a.car.z-npc.car.z),npcV=npc.v,policeV=a.v,policeR=a.r,npcR=npc.r;
      // Detect a real red light stop-line crossing, not yellow. Keep test clock fixed at
      // a red phase of an actual loaded intersection and use a different driver.
      g.S.traffic44=false;run(190);
      const redRoad=c.roads.map((rr,kk)=>({rr,kk})).find(v=>W.isTown[v.kk]&&v.rr.len>65&&W.town.signal.has(v.rr.jb));
      let redDetected=false;
      if(redRoad){
       const rr=redRoad.rr,kk=redRoad.kk,id=rr.jb,axis=Math.abs(c.tx[rr.i0+rr.n-2])>Math.abs(c.tz[rr.i0+rr.n-2])?1:0,stop=rr.len-W.jhw[id]-8.5;
       const real=Date.now,t=real(),phase=(t/1000+id*7.3+(axis?13:0))%26;
       Date.now=()=>t+((18-phase+26)%26)*1000;
       const pos=(obj,s,v)=>{let ii=rr.i0;while(ii<rr.i0+rr.n-2&&c.ps[ii+1]<s)ii++;
        const f=(s-c.ps[ii])/(c.ps[ii+1]-c.ps[ii]||1),l=rr.k<2?c.HW[rr.k]-2.7:c.HW[rr.k]*.52,yaw=Math.atan2(c.tx[ii],c.tz[ii]);
        Object.assign(obj,{x:c.px[ii]+(c.px[ii+1]-c.px[ii])*f-c.tz[ii]*l,z:c.pz[ii]+(c.pz[ii+1]-c.pz[ii])*f+c.tx[ii]*l,y:c.py[ii],yaw,vf:v,vx:Math.sin(yaw)*v,vz:Math.cos(yaw)*v,ghost:0});};
       Object.assign(a,{r:kk,s:stop-25,d:1,v:7});pos(a.car,stop-25,7);
       // Wait for previous offense observation cooldown, otherwise no new fine.
       st.time+=30;
       pos(player,stop-2,7);W.flow(.05,player);pos(player,stop+2,7);W.flow(.05,player);
       redDetected=st.cases.some(q=>q.target===player&&q.reason==='red'&&q.state==='pursuit');
       Date.now=real;
      }
      const out={redDetected,npcDetected,npcDetained,npcNoPlayerFine,npcDistance,npcState:npcCase?.state,npcFinalDistance,npcV,policeV,policeR,npcR,patrolDistance,noFalse,detected,before,after,detained,paid,unlocked,exactlyOnce,road:k,caseStates:st.cases.map(q=>[q.reason,q.state]),policeCollider:a.o.on};
      Date.now=wallNow;W.flow=originalFlow;return out;
    }""",float(os.environ.get("PEREVAL_TEST_PHASE","0")))
    print(json.dumps(result,ensure_ascii=False),flush=True)
    print("page errors",err,flush=True)
    assert not err and result['patrolDistance']>3 and all(result[k] for k in ['noFalse','detected','detained','paid','unlocked','exactlyOnce','policeCollider','npcDetected','npcDetained','npcNoPlayerFine','redDetected']),result
    b.close()
