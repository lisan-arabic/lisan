import {chromium} from 'playwright-core';import './broker.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const er=[];const mk=async(vp,name,touch=true)=>{const c=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch});const p=await c.newPage();p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(n=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({name:n,car:n=='Аня'?1:2,color:n=='Аня'?2:3,track:1,laps:1,gm:1,pts:900})},name);
 await p.goto('file:///home/claude/p18/dist/Pereval.html');await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:90000,polling:250});
 await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;g.step(d)},33)});return p};
const shot=async(p,n)=>{await p.evaluate(()=>{const g=__g;g.R.render=g.rr;g.step(.016);});await p.screenshot({path:n});await p.evaluate(()=>{__g.R.render=()=>{}})};
const A=await mk({width:390,height:844},'Аня'),B=await mk({width:1366,height:768},'Борис',false);
for(const[p,t]of[[A,81.2],[B,77.5]])await p.evaluate(t=>{const d=__g.day();__g.S.dd={d,b:t}},t);
for(const p of[A,B]){await p.click('#crr');await p.click('#lbb');await p.waitForTimeout(1200);await p.click('#lbp');await p.waitForTimeout(800)}
const C=await mk({width:900,height:450},'Вика',false);await C.click('#crr');await C.click('#lbb');await C.waitForTimeout(1500);console.log('Вика видит:',await C.textContent('#lbl'),'|',await C.textContent('#lbs'));console.log('Аня видит:',await A.textContent('#lbl'),await A.isVisible('#lbp'));console.log('ERR',er);await b.close();process.exit()
