"""True Qwen via local HTTP server and real city in Chromium. No voice/device mocks.
Requires built game, llama-cpp-python, verified GGUF, Chromium. Uses port 8753."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,sys,time,os
root=Path(__file__).resolve().parents[1]
proc=subprocess.Popen([sys.executable,str(root/'tools/npc53/server.py'),sys.argv[1]],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,env={**os.environ,'PEREVAL_NPC_THREADS':'4'})
try:
 assert proc.stdout.readline().startswith('http://127.0.0.1:8753')
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  p=b.new_page(viewport={'width':900,'height':450})
  err=[];p.on('pageerror',lambda e:err.append(str(e)));p.route('https://**/*',lambda r:r.abort())
  p.add_init_script("""window.__noadapt=1;window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({q21:1,gq:0,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:true,ctl:{st:2,gas:1,gasc:1}});""")
  p.goto('http://127.0.0.1:8753/',wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function("!!window.__g&&!document.querySelector('#boot')",polling=200,timeout=120000)
  p.evaluate("()=>{document.querySelector('#big48').click();__g.R.render=()=>{};__g.S.wx=0;}")
  p.wait_for_function("!!__g.world?.big",polling=200,timeout=120000)
  who=p.evaluate("""()=>{const g=__g;for(let i=0;i<300&&!g.race.go;i++)g.step(1/60);const w=g.world,m=g.me;
  __roam.begin({t:-1,x:2240,z:-4602,a:0,v:{},k:0});w.settle(2240,-4602);for(let i=0;i<90;i++)g.step(1/60);
  const actor=w.folk.list.find(a=>a.on&&a.res&&!a.customer58);Object.assign(m,{x:actor.x,z:actor.z,y:w.h(actor.x,actor.z)+.03,vf:0,vx:0,vz:0});
  const a=__npc.Mind53.candidates(w,m).find(c=>c.obj===actor);window.__chosenNpc=actor;__npc.Mind53.open(a);return{name:a.name,job:a.res.job,paused:__npc.Mind53.with(actor)};}""")
  print('NPC',who,flush=True);assert who['paused']
  p.locator('#jobs53 button').filter(has_text='Голос NPC:').click(force=True)
  for phrase in ['Меня зовут Роман','Мне не нужна работа. Как проходит твой день?','Помнишь, как меня зовут?']:
   t=time.monotonic();p.locator('#jobs53 input').fill(phrase);p.locator('#jobs53 form').evaluate('f=>f.requestSubmit()')
   p.wait_for_function("!document.querySelector('#jobs53 form button')?.disabled",polling=200,timeout=120000)
   lines=p.locator('#jobs53 .log').inner_text();reply=p.locator('#jobs53 .npc').last.inner_text()
   assert phrase in lines and reply.strip(),lines
   print('TURN',round(time.monotonic()-t,1),phrase,'=>',reply,flush=True)
  p.locator('#jobs53 button').filter(has_text='Закончить разговор').click(force=True)
  assert not p.evaluate("__npc.Mind53.with(__chosenNpc)")
  result=p.evaluate("""async()=>await __npc.Mind53.worldEvent({id:'test:driver1:1',kind:'road_blocked',actor:__chosenNpc,birth:__chosenNpc.birth53,current:()=>true,present:true})""")
  print('EVENT',result,flush=True)
  assert result['status']=='ok' and result['reply'] and p.evaluate("__npc.Mind53.with(__chosenNpc)")
  p.locator('#jobs53 button').filter(has_text='Закончить разговор').click(force=True)
  assert not err,err
  b.close()
finally:proc.terminate();proc.wait(timeout=10)
