"""Real compiled game + Chromium mobile CDP touches. No Android handset emulation claim."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,sys

file=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Pereval.html').resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':900,'height':440},has_touch=True,is_mobile=True,device_scale_factor=1)
    err=[];p.on('pageerror',lambda e:(err.append(str(e)),print('PAGEERROR',e,flush=True)))
    p.route('https://**/*',lambda r:r.abort())
    p.add_init_script('''localStorage.perevalNpcModel60="off";window.__noadapt=1;window.requestAnimationFrame=()=>0;localStorage.pereval=JSON.stringify({q21:1,gq:0,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:false,ctl:{st:2,gas:2,gasc:2,gs:2,bs:2,rev:1,gb:0,hd:0}});''')
    p.goto(file.as_uri(),wait_until='domcontentloaded',timeout=100000)
    p.wait_for_function('!!window.__g&&!document.querySelector("#boot")',timeout=100000,polling=200)
    print('booted',flush=True)
    p.evaluate('''()=>{document.querySelector('#big48').click();__g.R.render=()=>{};__g.S.wx=0;}''')
    p.wait_for_function('!!__g.world?.big',timeout=100000,polling=200)
    p.evaluate('''()=>{let g=__g,w=g.world;__roam.begin({t:-1,x:2240,z:-4602,a:-Math.PI/2,v:{},k:0});w.settle(2240,-4602);g.race.t=20;g.race.go=true;Object.assign(g.me,{vx:0,vz:0,vf:0});for(let i=0;i<48;i++)g.step(1/60);}''')
    print('city ready',flush=True)
    c=p.context.new_cdp_session(p)
    def send(t,pts=[]):
        c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'id':i,'x':x,'y':y} for i,x,y in pts]})
    def run(count=15):
        return p.evaluate('''count=>{const g=__g;for(let i=0;i<count;i++)g.step(1/60);let t=g.me.inp;return {g:t.g,b:t.b,n:t.n,rv:t.rv,raw:t.raw,ga:t.ga,v:g.me.vf,p:__pilot.state,i:g.input,foot:__foot.input,walk:__foot.S.st,speed:__foot.man.vf,cy:__foot.S.cy,sx:scrollX,sy:scrollY}}''',count)
    def rect(s,fy=.5,fx=.5):
        return p.evaluate('''([s,fy,fx])=>{let r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width*fx,r.top+r.height*fy]}''',[s,fy,fx])
    def point(i,xy): return (i,*xy)
    def tap(selector):
        q=point(90,rect(selector));send('touchStart',[q]);send('touchEnd',[q]);p.wait_for_timeout(100)
    def check(n,cond,data=None):
        print(json.dumps([n,bool(cond),data],ensure_ascii=False),flush=True)
        assert cond,n
    gas=point(1,rect('#gs',.22)); brake=point(2,rect('#bk'))
    steer=point(3,rect('#jst')); steer2=(3,steer[1]-48,steer[2])
    camxy=p.evaluate('''()=>{for(let x=innerWidth*.58;x<innerWidth*.9;x+=15)for(let y=innerHeight*.32;y<innerHeight*.52;y+=8)if(document.elementFromPoint(x,y)?.id==='pad')return[x,y];return null;}''')
    assert camxy, 'camera drag empty area'
    camera=point(4,camxy);camera2=(4,camxy[0]+52,camxy[1])
    z=run(30);check('no automatic acceleration',not z['g'] and not z['rv'],z)
    send('touchStart',[camera]);send('touchMove',[(4,gas[1],gas[2])]);r=run(12);check('camera finger crossing accelerator never drives',r['p']['look']!=0 and not r['g'] and r['p']['press'] is None,r)
    send('touchEnd');run(3)
    send('touchStart',[gas]);send('touchStart',[gas,steer]);send('touchMove',[gas,steer2]);send('touchStart',[gas,steer2,camera]);send('touchMove',[gas,steer2,camera2]);r=run(24)
    check('three simultaneous independent real touches',r['g']==1 and abs(r['raw'])>.3 and abs(r['p']['look'])>.2 and r['p']['press']>.6,r)
    # Chromium ends the listed touch IDs; empty list ends all active touches.
    send('touchEnd',[gas]);r=run(6)
    check('release gas does not cancel steering or look',not r['g'] and r['p']['press'] is None and abs(r['raw'])>.3,r)
    send('touchCancel');r=run(6);check('touch cancel clears all leased actions',r['i']['steerPointer'] is None and not r['i']['touches'] and r['p']['press'] is None,r)
    # Two fingers gas/brake; throttle pressure exists, brake wins physical traction.
    send('touchStart',[gas,brake]);r=run(15);check('brake overrides accelerator and nitro',r['b']==1 and not r['g'] and not r['rv'] and not r['n'],r)
    send('touchMove',[(1,gas[1],gas[2]),(2,gas[1],gas[2])]);r=run(12);check('slid brake remains brake',r['b']==1 and not r['g'],r)
    send('touchEnd');run(20)
    p.evaluate("()=>{Object.assign(__g.me,{vx:0,vz:0,vf:0})}");run(2)
    tap('#prnd button:nth-child(2)')
    send('touchStart',[gas]);r=run(18);check('R selector drives reverse with gas',r['p']['sel']=='R' and r['rv']==1 and r['v']<0,r)
    send('touchStart',[gas,brake]);r=run(20);check('R brake blocks reverse drive',r['b']==1 and not r['rv'] and not r['g'],r)
    send('touchEnd');run(6)
    p.evaluate('''()=>{let m=__g.me;Object.assign(m,{vx:0,vz:0,vf:0});__pilot.shift('D');}''')
    send('touchStart',[gas,steer]);send('touchMove',[gas,steer2]);run(5);p.evaluate("document.querySelector('#pz').click()");r=run(2)
    check('pause cancels all steering and pedal leases',not r['i']['touches'] and r['i']['steerPointer'] is None and r['p']['press'] is None,r)
    send('touchEnd');p.evaluate("document.querySelector('#pc').click()");r=run(6);check('resume does not stick gas or steering',not r['g'] and abs(r['raw'])<.01,r)
    p.evaluate('''()=>{const m=__g.me;Object.assign(m,{vx:0,vz:0,vf:0,air:0});for(let i=0;i<20;i++)__g.step(1/60)}''')
    p.wait_for_function('!!__foot.mesh',timeout=45000,polling=200)
    run(15);tap('#f56go');r=run(245);check('real exit vehicle to walking',r['walk']=='walk',r)
    # Walk and turn camera (the pointers must remain independently leased).
    walkxy=p.evaluate('''()=>{const r=document.querySelector('#foot56').getBoundingClientRect();return[r.left+r.width*.19,r.top+r.height*.72]}''')
    lookxy=[720,190];w1=point(10,walkxy);w2=(10,walkxy[0],walkxy[1]-44);l1=point(11,lookxy);l2=(11,lookxy[0]+60,lookxy[1])
    send('touchStart',[w1]);send('touchMove',[w2]);send('touchStart',[w2,l1]);send('touchMove',[w2,l2]);r=run(25)
    check('foot joystick and camera independently move actual person',r['foot']['move'] is not None and r['foot']['look'] is not None and r['foot']['y']>.6 and r['speed']>.25,r)
    send('touchEnd',[w2]);r=run(12);check('release foot joystick keeps camera lease',r['foot']['move'] is None and r['foot']['look'] is not None,r)
    send('touchCancel');r=run(30);check('cancel foot input stops movement',r['foot']['move'] is None and r['foot']['look'] is None and r['speed']<.1 and r['sx']==0 and r['sy']==0,r)
    tap('#f56r');check('run toggle works',p.evaluate('__foot.S.run===1'))
    p.evaluate("document.querySelector('#pz').click()");check('no page errors',not err,err)
    b.close()
