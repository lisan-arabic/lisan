"""Run the real game HTML in Chromium, no network / no substitute game model.
Usage: python test/worldlife/career.py /absolute/path/to/Pereval.html
Coordinates are setup only; customers move via actual scene simulation ticks.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json, os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':900,'height':430},has_touch=True,is_mobile=True)
    errs=[]
    p.on('pageerror',lambda e:(errs.append(str(e)),print('PAGEERROR',e,flush=True)))
    p.route('https://**/*',lambda r:r.abort())
    p.add_init_script('''let seed=711;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);localStorage.perevalNpcModel60="off";window.__noadapt=1;window.__raf=requestAnimationFrame;window.requestAnimationFrame=f=>0;if(!localStorage.pereval)localStorage.pereval=JSON.stringify({q21:1,gq:0,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:true,work53:{paid:110,count:1,jobs:{s:110}},ctl:{st:2,gas:1,gasc:1}});''')
    print('launch OK',flush=True)
    p.goto(Path(sys.argv[1]).resolve().as_uri(),wait_until='domcontentloaded',timeout=120000)
    print('HTML opened',flush=True)
    p.wait_for_function("!document.querySelector('#boot')&&window.__g",timeout=100000,polling=200)
    print('booted',flush=True)
    p.evaluate('''()=>{document.querySelector('#big48').click();__g.R.render=()=>{};__g.S.wx=0;}''')
    p.wait_for_timeout(1000)
    p.evaluate('''()=>{for(let i=0;i<300&&!__g.race.go;i++)__g.step(1/60);const g=__g,w=g.world,m=g.me;__roam.begin({t:-1,x:2240,z:-4602,a:0,v:{},k:0});w.settle(2240,-4602);Object.assign(m,{x:2240,z:-4602,y:w.h(2240,-4602)+.03,vf:0,vx:0,vz:0});m.step=()=>{};for(let i=0;i<90;i++)g.step(1/60)}''')
    p.wait_for_timeout(400)
    print('boot',p.evaluate('''()=>({go:__g.race.go,doors:__g.world.folk?.doors?.length,npc:__g.world.folk?.list.filter(a=>a.on).length,places:__npc.Shifts53.places().filter(q=>q.shopId!==undefined).length,police:__npc.Shifts53.places().filter(q=>q.kind==='p').length,old:__g.S.work53.jobs.s})'''),flush=True)
    print('career test',json.dumps(p.evaluate('''()=>{
        const g=__g,w=g.world,m=g.me,f=w.folk,S=__npc.Shifts53,C=__npc.City53,H=g.S;
        const B=t=>S.view.querySelectorAll('button')&&[...S.view.querySelectorAll('button')].find(b=>b.textContent.startsWith(t));
        const tap=t=>{const b=B(t);if(!b)throw Error('button missing '+t+' UI '+S.view.textContent.slice(0,120));b.click()};
        let ok=[];const check=(n,c,v=null)=>{ok.push([n,!!c,v]);if(!c)throw Error(n+' '+JSON.stringify(v));};
        function put(q){Object.assign(m,{x:q.x,z:q.z,y:w.h(q.x,q.z)+.03,vf:0,vx:0,vz:0});for(let i=0;i<36;i++)g.step(1/60)}
        const candidates=S.places().filter(q=>q.shopId!==undefined).sort((a,b)=>Math.hypot(m.x-a.x,m.z-a.z)-Math.hypot(m.x-b.x,m.z-b.z));
        check('real vacancies',candidates.length>0,candidates.length);
        let q,t;for(const place of candidates.slice(0,15)){
          put(place);S.hire(place);t=S.active;tap('Принять клиента');
          // Wait through actual game-world movement; no artificial served customer injection.
          for(let i=0;i<2000&&(!t.customer||!t.customer.customer58?.arrived);i++){f.step(1/15,m);S.tick(w,m,1/15);}
          if(t.customer?.customer58?.arrived){q=place;break;}tap('Закончить смену');
        }
        check('physical customer arrival',!!q,t?.customer?.res?.name);
        const npc=t.customer.res,stock=C.biz(q.shopId)[1],cash=npc.cash,total=C.total(),bal=H.pts,done=H.work53.count;
        for(let i=0;i<6;i++)S.tick(w,m,.1);tap('Обслужить покупателя');check('customer order opened',t.stage==='task',S.view.textContent.slice(0,140));const wrong=t.steps[0][2];tap(wrong);check('wrong item no payout',H.pts===bal&&t.index===0);
        tap(t.correct);const final=B(t.correct);final.click();final.click();final.click();
        const inc=H.pts-bal;check('one payout',t.stage==='paid'&&H.work53.count===done+1&&inc>0,inc);
        check('inventory and client wallet',C.biz(q.shopId)[1]===stock-1&&npc.cash===cash-t.quote,[stock,C.biz(q.shopId)[1],cash,npc.cash,t.quote]);
        check('balanced accounting',C.total()+inc===total,[total,C.total(),inc]);
        check('saved employment and salary',JSON.parse(localStorage.pereval).work53.employment.id===q.id&&JSON.parse(localStorage.pereval).work53.paid===H.work53.paid);
        tap('Сменить работу');
        // Physical patrol locations, no payout before three visited checkpoints.
        const post=S.places().find(v=>v.kind==='p');check('police recruitment exists',!!post,post?.n);
        g.S.traffic44=false;put(post);S.hire(post);tap('Начать патруль');const patrol=S.active;
        if(!patrol.case){
          check('three distinct patrol locations',patrol.points.length===3&&patrol.points.every((v,i)=>patrol.points.every((w,j)=>i===j||Math.hypot(v.x-w.x,v.z-w.z)>70)));
          const p0=H.pts,c0=H.work53.count;
          for(let i=0;i<3;i++){
            const at=patrol.point;put(at);const job=document.querySelector('#jobs53>div button');job.click();const early=B('Отметить патрульный пункт');if(early)early.click();check('dwell disallows early checkpoint '+i,patrol.check===i);
            for(let j=0;j<20;j++)S.tick(w,m,.1);const okBtn=B('Отметить патрульный пункт');check('checkpoint physically available '+i,!!okBtn&&!okBtn.disabled);okBtn.click();okBtn.click();
            if(i<2)check('no early salary '+i,H.pts===p0&&H.work53.count===c0);
          }
          check('patrol pays only once',patrol.stage==='paid'&&H.pts>p0&&H.work53.count===c0+1,H.pts-p0);tap('Сменить работу');
        }else {check('actual case assignment',!!patrol.case.caseId);tap('Закончить смену');}
        // World simulation runs with all real actors. Validate stable IDs and state snapshot.
        C.snapshot();const persisted=H.eco53.people;check('persistent residents',persisted.length===C.res.length&&persisted.some(r=>r.pos)&&persisted.every(r=>Number.isFinite(r.hunger)),persisted.length);
        check('no duplicate actors',new Set(f.list.filter(a=>a.on).map(a=>a.res.id)).size===f.list.filter(a=>a.on).length);
        return ok;
    }'''),ensure_ascii=False),flush=True)
    print('pageerrors:',errs,flush=True)
    assert not errs
    b.close()
