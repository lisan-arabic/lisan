"""Real compiled city + dialog DOM. LLM, recognition and synthesis use test doubles;
this is not a real voice-quality or LLM-quality test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys, json
path=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Pereval.html').resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    p=b.new_page(viewport={'width':900,'height':430},has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',lambda r:r.abort())
    p.add_init_script("""localStorage.perevalNpcModel60="off";window.__noadapt=1;window.requestAnimationFrame=f=>0;
      localStorage.pereval=JSON.stringify({q21:1,gq:0,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,pts:1000,fuel43:true,traffic44:true,ctl:{st:2,gas:1,gasc:1}});
      window.__spoken=[];window.__recognizers=[];window.__llm=[];
      class R {constructor(){__recognizers.push(this)}start(){this.started=true}abort(){this.aborted=true}}
      Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:R});
      Object.defineProperty(window,'webkitSpeechRecognition',{configurable:true,value:R});
      Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(t){this.text=t}}});
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'ru-RU'}],speak(u){__spoken.push(u.text);setTimeout(()=>u.onend?.(),5)},cancel(){}}});
      window.confirm=()=>true;
    """)
    p.goto(path.as_uri(),wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.querySelector('#boot')&&window.__g",timeout=120000,polling=200)
    p.evaluate("()=>{document.querySelector('#big48').click();__g.R.render=()=>{};__g.S.wx=0;}")
    p.wait_for_timeout(1000)
    facts=p.evaluate("""()=>{
      for(let i=0;i<300&&!__g.race.go;i++)__g.step(1/60);
      const g=__g,w=g.world,m=g.me,M=__npc.Mind53,S=__npc.Shifts53;
      __roam.begin({t:-1,x:2240,z:-4602,a:0,v:{},k:0});w.settle(2240,-4602);
      for(let i=0;i<90;i++)g.step(1/60);
      const post=S.places().find(q=>q.kind==='p');
      const actor=w.folk.list.find(a=>a.on&&a.res&&!a.customer58&&Math.hypot(a.x-post.x,a.z-post.z)>30);
      if(!actor)throw Error('No walking NPC');
      Object.assign(m,{x:actor.x,z:actor.z,y:w.h(actor.x,actor.z)+.03,vf:0,vx:0,vz:0});
      const a=M.candidates(w,m).find(c=>c.obj===actor);
      if(!a)throw Error('No dialog candidate');
      window.__reply={action:'p',reply:'Обратитесь на полицейский пост.'};
      M.test={async createChatCompletion(o){__llm.push(o);return{choices:[{message:{content:JSON.stringify(__reply)}}]}}};
      M.open(a);return {name:a.name,post:{x:post.x,z:post.z},jobs:S.dialogueFacts().available.length};
    }""")
    assert facts['jobs']>1,facts
    print('real city context:',facts,flush=True)
    p.locator('#jobs53 input').fill('Подскажи, пожалуйста, куда мне обратиться, если нужна помощь полиции?')
    p.locator('#jobs53 form').evaluate('f=>f.requestSubmit()')
    p.wait_for_function("window.__llm.length===1 && __spoken.length===1",timeout=10000)
    result=p.evaluate("""()=>({prompt:__llm[0].messages[0].content,goal:__g.race.goal33,spoken:__spoken[0]})""")
    assert 'Полицейский' in result['prompt'] and 'Роль президента выдаёт только сервер' in result['prompt'] and len(result['prompt'])<=4500,result
    assert result['goal']['npc53'] and result['goal']['x']==facts['post']['x'] and result['goal']['z']==facts['post']['z'],result
    assert 'Отметил на карте' in result['spoken'],result
    p.get_by_role('button',name='Микрофон NPC: выкл').click(force=True)
    p.wait_for_function("__recognizers.length>0&&__recognizers.at(-1).started")
    p.evaluate("""()=>{__reply={action:'chat',reply:'Сегодня я занят работой.'};__recognizers.at(-1).onresult({resultIndex:0,results:[[{transcript:'У тебя сегодня много работы?'}]]})}""")
    p.wait_for_function("__llm.length===2&&__spoken.length===2")
    assert p.evaluate("__llm.at(-1).messages.at(-1).content==='У тебя сегодня много работы?'&&__llm.at(-1).messages.some(m=>m.content.includes('помощь полиции'))")
    assert p.locator('#jobs53 .npc').last.inner_text().endswith('Сегодня я занят работой.')
    p.locator('#jobs53 button').filter(has_text='Микрофон NPC:').click(force=True)
    assert p.evaluate("__recognizers.at(-1).aborted")
    p.locator('#jobs53 button').filter(has_text='Голос NPC:').click(force=True)
    p.evaluate("()=>{__reply={action:'chat',reply:'Тихий текстовый ответ.'};}")
    p.locator('#jobs53 input').fill('Ответь текстом')
    p.locator('#jobs53 form').evaluate('f=>f.requestSubmit()')
    p.wait_for_function("__llm.length===3&&document.querySelector('#jobs53 .log').textContent.includes('Тихий текстовый ответ.')")
    assert p.evaluate("__spoken.length===2&&__talk.friendsAudio")
    assert not errors,errors
    print('PASS: job facts, police GPS, full Russian history, recognition submit, spoken reply, independent mute, real DOM, no page errors',flush=True)
    b.close()
