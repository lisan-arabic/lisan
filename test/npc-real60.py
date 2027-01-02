"""Real Qwen weights + wllama + Chromium + actual city UI.
Usage: python test/npc-real60.py /path/qwen17.gguf /path/wllama /path/chromium
Runtime directory contains wllama@4.1.0/esm/... and wllama-compat@4.1.0/wasm/...
Test-only local mirror serves exact verified bytes, no model mocks and no paid API.
Speech synthesis/recognition and physical devices are deliberately NOT emulated here.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
import threading, tempfile, sys, time, re, json, os
ROOT=Path(__file__).resolve().parents[1]
model,rt,chrome=map(Path,sys.argv[1:4])
html=(ROOT/'dist/site/index.html').read_text()
size=model.stat().st_size
class Mirror(BaseHTTPRequestHandler):
 def log_message(self,*x):pass
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/':
   buf=html.replace('https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf',origin+'/model').replace('https://cdn.jsdelivr.net/npm/@wllama/',origin+'/runtime/').encode()
   self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Length',str(len(buf)));self.end_headers();self.wfile.write(buf);return
  if path=='/model':
   r=re.fullmatch(r'bytes=(\d+)-(\d+)',self.headers.get('Range',''))
   if not r:return self.send_error(400)
   a,b=map(int,r.groups());n=b-a+1
   if a<0 or b>=size or a>b:return self.send_error(416)
   self.server.model_requests+=1
   self.send_response(206);self.send_header('Content-Type','application/octet-stream');self.send_header('Content-Length',str(n));self.send_header('Content-Range',f'bytes {a}-{b}/{size}');self.end_headers()
   with model.open('rb') as f:
    f.seek(a)
    while n:
     chunk=f.read(min(n,1024*1024));self.wfile.write(chunk);n-=len(chunk)
   return
  if path.startswith('/runtime/'):
   p=(rt/path.removeprefix('/runtime/')).resolve()
   if not p.is_relative_to(rt.resolve()) or not p.is_file():return self.send_error(404)
   data=p.read_bytes();self.send_response(200);self.send_header('Content-Type','application/wasm' if p.suffix=='.wasm' else 'text/javascript');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
  self.send_error(404)
httpd=ThreadingHTTPServer(('127.0.0.1',0),Mirror);httpd.model_requests=0
origin=f'http://127.0.0.1:{httpd.server_port}'
threading.Thread(target=httpd.serve_forever,daemon=True).start()
try:
 with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
  b=pw.chromium.launch_persistent_context(d,executable_path=str(chrome),viewport={'width':900,'height':450},args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  p=b.pages[0];errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:print('LOG',m.text[:300],flush=True) if m.type=='error' else None)
  p.route('https://**/*',lambda r:r.abort())
  b.add_init_script("""window.__noadapt=1;window.requestAnimationFrame=f=>0;if(!localStorage.pereval)localStorage.pereval=JSON.stringify({q21:1,gq:0,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:true,ctl:{st:2,gas:1,gasc:1}});""")
  p.goto(origin,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function("!document.querySelector('#boot')&&window.__g",timeout=120000,polling=200)
  p.get_by_role('button',name='Загрузить ИИ').wait_for(timeout=20000)
  assert httpd.model_requests==0,'download before consent'
  t=time.monotonic();p.get_by_role('button',name='Загрузить ИИ').click()
  for _ in range(160):
   if p.evaluate("window.__npc.Mind53.ready()"):break
   status=p.locator('#npcModel60 p').inner_text()
   print('PREP',round(time.monotonic()-t,1),status,flush=True)
   if 'ИИ не запущен' in status:raise AssertionError(status)
   p.wait_for_timeout(1500)
  assert p.evaluate("window.__npc.Mind53.ready()")
  print('READY',round(time.monotonic()-t,1),httpd.model_requests,flush=True)
  p.get_by_role('button',name='Готово').click()
  p.evaluate("""()=>{document.querySelector('#big48').click();__g.R.render=()=>{};__g.S.wx=0;}""")
  p.wait_for_function("!!__g.world?.big",timeout=120000,polling=200)
  who=p.evaluate("""()=>{const g=__g;for(let i=0;i<300&&!g.race.go;i++)g.step(1/60);
  const w=g.world,m=g.me;__roam.begin({t:-1,x:2240,z:-4602,a:0,v:{},k:0});w.settle(2240,-4602);
  for(let i=0;i<90;i++)g.step(1/60);
  const actor=w.folk.list.find(a=>a.on&&a.res&&!a.customer58);
  if(!actor)throw Error("no resident");
  Object.assign(m,{x:actor.x,z:actor.z,y:w.h(actor.x,actor.z)+.03,vf:0,vx:0,vz:0});
  const cand=__npc.Mind53.candidates(w,m).find(c=>c.obj===actor);
  window.__chosenNpc=actor;__npc.Mind53.open(cand);return {name:cand.name,job:cand.res.job,birth:actor.birth53,paused:__npc.Mind53.with(actor)};}""")
  print('NPC',who,flush=True);assert who['paused']
  # Disable voice output only for this test; actual native speech device not available.
  p.locator('#jobs53 button').filter(has_text='Голос NPC:').click(force=True)
  for phrase in ['Меня зовут Роман','Мне не нужна работа. Как проходит день?','Помнишь, как меня зовут?','Я передумал, иди по своим делам.']:
   t=time.monotonic();p.locator('#jobs53 input').fill(phrase);p.locator('#jobs53 form').evaluate('f=>f.requestSubmit()')
   p.wait_for_function("!document.querySelector('#jobs53 form button')?.disabled || !document.querySelector('#jobs53 form')",timeout=140000,polling=200)
   lines=p.locator('#jobs53 .log').inner_text() if p.locator('#jobs53 .log').count() else 'разговор завершён'
   print('TURN',round(time.monotonic()-t,1),phrase,lines[-500:],p.locator('#jobs53 section').inner_text()[-300:] if p.locator('#jobs53 section').count() else '',flush=True)
   if p.locator('#jobs53 .log').count():assert phrase in lines and p.locator('#jobs53 .npc').count()>0,lines
  print('NPC after',p.evaluate("({action:__chosenNpc.ai53,paused:__npc.Mind53.with(__chosenNpc)})"),flush=True)
  before=httpd.model_requests
  p.reload(wait_until='domcontentloaded')
  p.wait_for_function("!!window.__npc?.Mind53.ready()",timeout=240000,polling=200)
  print('RELOAD',httpd.model_requests,before,'no new model bytes',flush=True)
  assert httpd.model_requests==before
  print('PAGE_ERRORS',errors,flush=True)
  b.close()
finally:httpd.shutdown()
