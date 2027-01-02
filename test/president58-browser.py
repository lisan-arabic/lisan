"""Tests actual built game in Chromium + test-only owner service signing key.
The production signing key is never used. The fixture replaces only the public key
and service URL in a temporary HTML, then exercises the real signed ticket path.
Requires Chromium + Python Playwright, no paid APIs.
Usage: python3 test/president58-browser.py
"""
import json, pathlib, socket, subprocess, tempfile, os, time, re, urllib.parse
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='pereval-owner-test-') as tmp:
    prefix=tmp+'/key'
    subprocess.run(['node','server/owner58.mjs','generate',prefix],cwd=ROOT,check=True)
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    origin='http://127.0.0.1:'+str(port)
    # Test-only static site and public key; original build remains untouched.
    fixture=pathlib.Path(tmp)/'site';fixture.mkdir()
    html=(ROOT/'dist/site/index.html').read_text()
    html=re.sub(r'const ownerPublic=Object\.freeze\(\{[^}]+\}\);','const ownerPublic=Object.freeze('+pathlib.Path(prefix+'.public.json').read_text()+');',html,count=1)
    html=re.sub(r'const ownerSite="[^"]+";','const ownerSite="'+origin+'/owner-test.html";',html,count=1)
    (fixture/'index.html').write_text(html)
    env=dict(os.environ,PORT=str(port),PEREVAL_SITE=str(fixture),OWNER_ORIGIN=origin)
    proc=subprocess.Popen(['node','server/owner58.mjs'],cwd=ROOT,env=env)
    try:
        time.sleep(.4)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage'])
            page=browser.new_page(viewport={'width':900,'height':450})
            page.route('https://**/*',lambda r:r.abort()); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            def issue(route):
                nonce=urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query)['challenge'][0]
                code=subprocess.check_output(['node','--input-type=module','-e',"""
import worker from './server/owner61-worker.mjs'; import fs from 'node:fs';
const [path,nonce,origin]=process.argv.slice(1);
const res=await worker.fetch(new Request(origin+'/issue',{method:'POST',headers:{'origin':origin,'content-type':'application/json','oai-authenticated-user-id':'test','oai-authenticated-user-email':'owner@example.test'},body:JSON.stringify({nonce})}),{OWNER_EMAIL:'owner@example.test',OWNER_SIGNING_JWK:fs.readFileSync(path,'utf8')});
if(!res.ok)process.exit(1);console.log((await res.json()).ticket);
""",prefix+'.private.json',nonce,origin],cwd=ROOT,text=True).strip()
                route.fulfill(status=200,content_type='text/html',body='<a id="back" href="'+origin+'/#owner61='+urllib.parse.quote(code)+'">Вернуться в игру</a>')
            page.route(origin+'/owner-test.html?*',issue)
            page.add_init_script("""localStorage.perevalNpcModel60="off";window.__noadapt=1;window.__raf=window.requestAnimationFrame;window.__caf=0;window.requestAnimationFrame=f=>0;if(!localStorage.pereval)localStorage.pereval=JSON.stringify({q21:1,gq:1,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,traffic44:false,ctl:{st:2,gas:1,gasc:1},president:true,role:'president'});""")
            def city():
                page.wait_for_function("!document.querySelector('#boot') && !!window.__g",timeout=120_000,polling=200)
                page.evaluate("()=>{__g.rr=__g.R.render.bind(__g.R);__g.R.render=()=>{};document.querySelector('#big48').click()}")
                page.wait_for_function("!!__g.world?.big",timeout=120000,polling=200)
                page.evaluate("""()=>{__roam.begin({t:-1,x:2090,z:-4602,a:-1.57,v:{},k:0});__g.race.t=20;for(let i=0;i<60;i++)__g.step(1/60)}""")
                page.wait_for_timeout(1000);page.evaluate("()=>{for(let i=0;i<80;i++)__g.step(1/60)}")
            print('goto',origin,flush=True);page.goto(origin,wait_until='domcontentloaded',timeout=120_000);city()
            assert page.evaluate("()=>__president58.inspect(__g.world).account") is None
            assert page.evaluate("()=>__president58.inspect(__g.world).cars.length")==0
            assert page.locator('#president58').count()==0
            # Hidden entrance creates a nonextractable device key and uses the
            # normal hosted sign-in navigation. Test service uses real ECDSA.
            print('open hidden auth',flush=True);page.evaluate("()=>{for(let i=0;i<5;i++)document.querySelector('#upv').dispatchEvent(new PointerEvent('pointerup'));for(let i=0;i<20;i++)__g.step(1/60)}")
            page.get_by_role('button',name='Открыть закрытый кабинет').click(force=True)
            page.locator('#back').wait_for(timeout=15000);page.locator('#back').click()
            city()
            page.wait_for_function("()=>__president58.inspect(__g.world).account==='owner'",timeout=10000,polling=200)
            page.evaluate("()=>{for(let i=0;i<120;i++)__g.step(1/60)}")
            initial=page.evaluate("()=>({info:__president58.inspect(__g.world),p:{x:__g.me.x,z:__g.me.z,yaw:__g.me.yaw}})")
            print('initial authenticated car convoy:',initial,flush=True)
            assert len(initial['info']['cars'])==2,initial
            assert page.locator('#president58').count()==0
            assert all(c['visible'] and c['collider'] and c['registered'] for c in initial['info']['cars'])
            ticket=page.evaluate("sessionStorage.getItem('perevalOwnerTicket61')")
            # Different isolated browser context gets the same signed token, but lacks the device key.
            other=browser.new_page(viewport={'width':900,'height':450})
            other.route('https://**/*',lambda r:r.abort())
            other.add_init_script("sessionStorage.setItem('perevalOwnerTicket61',"+json.dumps(ticket)+");localStorage.perevalNpcModel60='off';window.requestAnimationFrame=f=>0;")
            other.goto(origin,wait_until='domcontentloaded',timeout=120000)
            other.wait_for_function("!!window.__president58",timeout=120000)
            other.wait_for_function("sessionStorage.getItem('perevalOwnerTicket61')===null",timeout=10000)
            assert other.evaluate("__president58.inspect(null).account") is None
            print("copied signed ticket rejected without device key",flush=True)
            other.close()
            import math
            p=initial['p'];proj=[(c['x']-p['x'])*math.sin(p['yaw'])+(c['z']-p['z'])*math.cos(p['yaw']) for c in initial['info']['cars']]
            assert max(proj)>6 and min(proj)<-6,proj
            page.evaluate("()=>{if(!__npc.Shifts53.view.hidden)__npc.Shifts53.hide();__g.keys.add('g');for(let i=0;i<90;i++)__g.step(1/60);__g.keys.delete('g');__g.keys.add('b');for(let i=0;i<160;i++)__g.step(1/60);__g.keys.delete('b')}")
            after=page.evaluate("()=>({info:__president58.inspect(__g.world),p:{x:__g.me.x,z:__g.me.z,vf:__g.me.vf}})")
            print('after driving:',after,flush=True)
            assert math.hypot(after['p']['x']-p['x'],after['p']['z']-p['z'])>1,after
            assert any(math.hypot(c['x']-d['x'],c['z']-d['z'])>1 for c,d in zip(initial['info']['cars'],after['info']['cars'])),after
            page.evaluate("()=>{__foot.act();for(let i=0;i<250;i++)__g.step(1/60)}")
            page.wait_for_timeout(1000)
            page.evaluate("()=>{for(let i=0;i<120;i++)__g.step(1/60)}")
            guard=page.evaluate("()=>({info:__president58.inspect(__g.world),foot:__foot.S.st})")
            print('on foot:',guard,flush=True)
            assert guard['foot']=='walk',guard
            assert len(guard['info']['guards'])==2 and guard['info']['guardMeshes']==2,guard
            page.keyboard.down('w');page.evaluate("()=>{for(let i=0;i<120;i++)__g.step(1/60)}");page.keyboard.up('w')
            afterguard=page.evaluate("()=>__president58.inspect(__g.world)")
            print('after walking:',afterguard,flush=True)
            assert any(math.hypot(c['x']-d['x'],c['z']-d['z'])>.2 for c,d in zip(guard['info']['guards'],afterguard['guards']))
            alert=page.evaluate("""()=>{
              const w=__g.world,p=__foot.man,c=w.c;
              __g.S.traffic44=true; w.flow(.05,p);
              // Position a real autonomous car 12 m along the existing road;
              // the ordinary flow update moves it toward the player.
              const i=c.road(p.x+12,p.z).i,r=c.roads[c.pr[i]],a=w.auto[1];
              const d=Math.sign((p.x-c.px[i])*c.tx[i]+(p.z-c.pz[i])*c.tz[i])||1;
              const lane=r.k<2?c.HW[r.k]-2.7:c.HW[r.k]*.52;
              Object.assign(a,{r:c.pr[i],s:c.ps[i],d,v:11});
              Object.assign(a.car,{x:c.px[i]-c.tz[i]*d*lane,z:c.pz[i]+c.tx[i]*d*lane,y:c.py[i],yaw:Math.atan2(c.tx[i]*d,c.tz[i]*d),vx:c.tx[i]*d*11,vz:c.tz[i]*d*11});
              w.traffic44((w.tT||0)+.05,p);
              const state=__president58.inspect(w);
              return {state,car:{x:a.car.x,z:a.car.z,vx:a.car.vx,vz:a.car.vz},p:{x:p.x,z:p.z}};
            }""")
            print('moving traffic threat:',alert,flush=True)
            assert alert['state']['alert'],alert
            page.evaluate("()=>{const w=__g.world;__g.race.online=true;w.traffic44((w.tT||0)+.05,__foot.man)}")
            disabled=page.evaluate("()=>__president58.inspect(__g.world)")
            assert not disabled['active'] and not disabled['cars'] and not disabled['guards'],disabled
            page.evaluate("()=>{__g.race.online=false;__foot.man.vf=0;__g.me.vf=0;for(let i=0;i<5;i++)document.querySelector('#upv').dispatchEvent(new PointerEvent('pointerup'));for(let i=0;i<20;i++)__g.step(1/60)}")
            page.get_by_role('button',name='Завершить сессию').click(force=True)
            page.wait_for_timeout(400)
            page.evaluate("()=>{for(let i=0;i<10;i++)__g.step(1/60)}")
            assert page.evaluate("()=>__president58.inspect(__g.world).cars.length+__president58.inspect(__g.world).guards.length")==0
            assert not errors,errors
            browser.close()
    finally:
        proc.terminate();proc.wait(timeout=8)
