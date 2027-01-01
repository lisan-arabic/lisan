// заказ вместе: трое в комнате, третий на прошлой версии. node test/orders_net.mjs новая.html старая.html
import {chromium} from 'playwright-core';import './broker.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const er=[];const mk=async(file,name,i)=>{const c=await b.newContext({viewport:{width:820,height:380}});const p=await c.newPage();p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(([n,i])=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({q21:1,gq:1,ver:99,hn:9,steer23:1,name:n,car:10,own:[10],color:i,track:0,ctl:{st:2},pts:300})},[name,i]);
 await p.goto('file://'+file);await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:120000,polling:250});
 await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;g.step(d)},50)});return p};
const J=(p,s)=>p.evaluate(s=>document.querySelector(s).click(),s);
const A=await mk(process.argv[2],'Аня',1),B=await mk(process.argv[2],'Борис',2),C=await mk(process.argv[3],'Старый',3);
await J(A,'#on');await J(A,'#mk');const code=await A.textContent('#lc');
for(const p of[B,C]){await J(p,'#on');await p.fill('#cdi',code);await J(p,'#jn')}
await A.waitForTimeout(3500);await J(A,'#free43');await A.waitForTimeout(1500);console.log('комната',await A.textContent('#pl'));
await J(A,'#st');await A.waitForFunction(()=>__g.race?.go,0,{timeout:60000,polling:300});await A.waitForTimeout(2500);
const job=p=>p.evaluate(()=>[__g.race?.tour,__g.race?.job46&&{s:__g.race.job46.s,c:__g.race.job46.c},document.querySelector('#job46 span')?.textContent,__g.S.pts,__g.S.job??null]);
await A.evaluate(()=>{document.querySelector('#omap').click();document.querySelectorAll('#orders article')[0].querySelector('.of button').click()});await A.waitForTimeout(1200);
console.log('зовёт',await B.textContent('#jcall span'),await B.isVisible('#jcall'));await B.evaluate(()=>{__g.R.render=__g.rr;__g.step(.016)});await B.screenshot({path:'/tmp/jcall.png'});await B.evaluate(()=>{__g.R.render=()=>{}});await J(B,'#jyes');await A.waitForTimeout(1200);
console.log('A',JSON.stringify(await job(A)),'B',JSON.stringify(await job(B)),'C',JSON.stringify(await C.evaluate(()=>[__g.race?.tour,__g.rem.size])));
const stage=async(p,dx)=>{const s=await p.evaluate(()=>__g.race.job46?.s);await p.evaluate(dx=>{const o=__orders,j=__g.race.job46,q=o.spot(o.find(j.id).st[j.s]),m=__g.me;m.x=q[0]+dx;m.z=q[1];m.y=m.world.h(m.x,m.z)+.1;m.vx=m.vz=0;m.vf=0},dx);await p.evaluate(()=>{if(!document.querySelector('#jhold').hidden)document.querySelector('#jhold').click()});for(let i=0;i<40;i++){await p.waitForTimeout(300);if(await p.evaluate(s=>__g.race.job46?.s!==s,s))return 1;await p.evaluate(()=>{const b=document.querySelector('#jhold');if(!b.hidden&&!__g.race.hold46)b.click()})}return 0};
console.log('A этапы',await stage(A,-2),await stage(A,-2));console.log('B этап',await stage(B,2));await A.waitForTimeout(800);console.log('A видит',JSON.stringify(await job(A)));
console.log('A конец',await stage(A,-2),JSON.stringify(await job(A)),await A.textContent('#jend ul'));
console.log('B конец',await stage(B,2),await stage(B,2),JSON.stringify(await job(B)),await B.textContent('#jend ul'));await A.waitForTimeout(1500);console.log('A после друга',JSON.stringify(await job(A)));
// повтор вместе: денег больше нет
await A.evaluate(()=>{document.querySelector('#jnext').click();document.querySelectorAll('#orders article')[0].querySelector('.of button').click()});await A.waitForTimeout(1000);await J(B,'#jgo');await J(B,'#jyes');
await A.close();await B.waitForTimeout(1500);console.log('хозяин вышел, B дальше',await stage(B,2),JSON.stringify(await job(B)));
console.log('ERR',er);await b.close();process.exit()
