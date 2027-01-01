// голос и текст: напрямую, через сервер, в лобби, в горах и на прямой
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});const er=[];const MODE=process.argv[2]||'rtc';
const mk=async(name,car)=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5,permissions:['microphone']});const p=await c.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(([n,car,m])=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;if(m=='relay')delete window.RTCPeerConnection;localStorage.pereval=JSON.stringify({name:n,car,own:[0,car],color:car,q21:1,ver:99,hn:9,steer23:1,gq:1,ctl:{st:2}})},[name,car,MODE]);
 await p.goto('file:///home/claude/p18/dist/Pereval.html');await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:90000,polling:250});
 await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;g.step(d)},33)});return p};
const A=await mk('Аня',8),B=await mk('Борис',3),w=n=>A.waitForTimeout(n);
const st=p=>p.evaluate(()=>JSON.stringify({мик:__talk.mic,сервер:__talk.relay,друзья:[...__talk.peers.values()].map(q=>({n:q.n,m:q.m,rtc:!!q.rtc,lvl:+q.lvl.toFixed(3),got:q.got||0}))}));
console.log('в меню скрыт',!(await A.isVisible('#talk')));await A.click('#drb');await A.click('#dfr');const code=await A.textContent('#lc');await B.click('#on');await B.fill('#cdi',code);await B.click('#jn');await w(2500);
await A.evaluate(()=>{__g.R.render=__g.rr;__g.step(1/60)});await A.screenshot({path:'/tmp/ts0.png'});await A.evaluate(()=>{__g.R.render=()=>{}});await A.click('#tkm');await w(4000);await A.click('#st');await w(7000);
console.log('режим',await A.evaluate(()=>[document.body.className,__g.mode]),'A',await st(A),'B',await st(B));await B.evaluate(()=>{});
await A.click('#tkc');await A.fill('#tki','Готов?');await A.press('#tki','Enter');await w(500);
for(const[p,n]of[[A,'1'],[B,'2']]){await p.evaluate(()=>{__g.R.render=__g.rr;__g.step(1/60)});await p.screenshot({path:`/tmp/ts${n}.png`});await p.evaluate(()=>{__g.R.render=()=>{}})}
await w(16000);await B.evaluate(()=>{__g.R.render=__g.rr;__g.step(1/60)});await B.screenshot({path:'/tmp/ts3.png'});console.log('ERR',er);process.exit()
