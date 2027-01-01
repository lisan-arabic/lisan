// голос и текст: напрямую, через сервер, в лобби, в горах и на прямой
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});const er=[];const MODE=process.argv[2]||'rtc';
const mk=async(name,car)=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5,permissions:['microphone']});const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(([n,car,m])=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;if(m=='relay')delete window.RTCPeerConnection;localStorage.pereval=JSON.stringify({name:n,car,own:[0,car],color:car,q21:1,ver:99,hn:9,steer23:1,gq:1,ctl:{st:2}})},[name,car,MODE]);
 await p.goto('file:///home/claude/p18/dist/Pereval.html');await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:90000,polling:250});
 await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;g.step(d)},33)});return p};
const A=await mk('Аня',8),B=await mk('Борис',3),w=n=>A.waitForTimeout(n);
const st=p=>p.evaluate(()=>JSON.stringify({мик:__talk.mic,сервер:__talk.relay,друзья:[...__talk.peers.values()].map(q=>({n:q.n,m:q.m,rtc:!!q.rtc,lvl:+q.lvl.toFixed(3),got:q.got||0}))}));
console.log('в меню скрыт',!(await A.isVisible('#talk')));await A.click('#on');await A.click('#mk');const code=await A.textContent('#lc');await B.click('#on');await B.fill('#cdi',code);await B.click('#jn');await w(2500);
console.log('в лобби виден',await A.isVisible('#talk'));await A.click('#tkm');await w(MODE=='rtc'?4500:9500);console.log('A',await st(A));console.log('B',await st(B),'говорят:',await B.textContent('#tkw'));
await A.click('#tkc');await A.fill('#tki','Привет <b>друг</b>');await A.press('#tki','Enter');await w(900);console.log('B видит:',await B.textContent('#tkl'),'значок',await B.textContent('#tkc i'));await A.click('#tkx');
await A.click('#st');await w(9000);console.log('гонка',await A.evaluate(()=>!!__g.race?.online),'A',await st(A),'B',await st(B));
await B.click('#tkm');await w(MODE=='rtc'?3500:9000);console.log('оба говорят A',await st(A),'B',await st(B),'приглушение мотора',await A.evaluate(()=>__duck));
await B.click('#tkc');await B.fill('#tki','Догоняй');for(const k of 'газ')await B.keyboard.type(k);await B.press('#tki','Enter');await w(500);console.log('панель закрылась',!(await B.isVisible('#tkp')));
for(const[p,n]of[[A,'1'],[B,'2']]){await p.evaluate(()=>{__g.R.render=__g.rr;__g.step(1/60)});await p.screenshot({path:`/tmp/tk${n}.png`});await p.evaluate(()=>{__g.R.render=()=>{}})}
await B.click('#tkc');await B.evaluate(()=>{__g.R.render=__g.rr;__g.step(1/60)});await B.screenshot({path:'/tmp/tk3.png'});await B.evaluate(()=>{__g.R.render=()=>{}});
await B.click('#tkf button');await w(400);console.log('заглушил',await B.evaluate(()=>[...__talk.peers.values()].map(q=>q.el?.muted)));await B.click('#tkx');
await A.click('#tkm');await w(1500);console.log('A выключил',await st(A),'B',await st(B));
await B.evaluate(()=>document.querySelector('#px').click());await w(6500);console.log('B вышел: микрофон',await B.evaluate(()=>__talk.mic),'кнопки',await B.isVisible('#talk'),'| у A друзей',await A.evaluate(()=>__talk.peers.size));
console.log('ERR',er);process.exit()
