import {chromium} from 'playwright-core';import './broker.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const er=[];const mk=async(vp,name,touch=true)=>{const c=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch});const p=await c.newPage();p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(n=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({name:n,car:n=='Аня'?1:2,color:n=='Аня'?2:3,track:1,laps:1,gm:1,pts:900})},name);
 await p.goto('file:///home/claude/p18/dist/Pereval.html');await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:90000,polling:250});
 await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;g.step(d)},33)});return p};
const shot=async(p,n)=>{await p.evaluate(()=>{const g=__g;g.R.render=g.rr;g.step(.016);});await p.screenshot({path:n});await p.evaluate(()=>{__g.R.render=()=>{}})};
const A=await mk({width:390,height:844},'Аня'),B=await mk({width:1366,height:768},'Борис',false);
await A.click('#on');await A.click('#mk');const code=await A.textContent('#lc');console.log('код',code);
await B.click('#on');await shot(B,'n_on.png');await B.fill('#cdi',code);await B.click('#jn');await B.waitForTimeout(2500);
console.log('A:',await A.textContent('#pl'),'|',await A.textContent('#li'));console.log('B:',await B.textContent('#pl'),'|',await B.textContent('#li'));await shot(A,'n_lob.png');
await A.click('#st');await A.waitForTimeout(7500);await B.keyboard.down('ArrowUp');await B.waitForTimeout(3500);
const st=p=>p.evaluate(()=>{const g=__g,r=[...g.rem.values()][0];return{t:+g.race?.t.toFixed(2),me:[g.me.x|0,g.me.z|0,g.me.vf|0],rem:r&&[r.car.x|0,r.car.z|0,r.car.vf|0,r.car.name]}});
console.log('A',JSON.stringify(await st(A)));console.log('B',JSON.stringify(await st(B)));await shot(A,'n_a.png');await shot(B,'n_b.png');
// финиш обоих
await Promise.all([A,B].map(p=>p.evaluate(()=>{__g.race.kt=1.5})));await A.waitForTimeout(6500);console.log(await A.textContent('#rt'),await B.textContent('#rt'));console.log('рез A',await A.textContent('#rl'),'| B',await B.textContent('#rl'));await shot(B,'n_res.png');
// ещё заезд
await A.click('#again');await B.click('#again');await A.waitForTimeout(2500);console.log('снова:',await A.textContent('#pl'),await A.isVisible('#st'));
// случайные
for(const p of[A,B]){await p.click('#lobby .back');await p.click('#on').catch(()=>{});await p.click('#rnd')}
await A.waitForTimeout(16000);console.log('случ A',JSON.stringify(await st(A)),'B',JSON.stringify(await st(B)));await A.waitForTimeout(3000);console.log('живы',await A.evaluate(()=>[...__g.rem.values()].map(r=>[r.car.left,(performance.now()-r.last)|0])),'трасса',await A.evaluate(()=>__g.race.track),await B.evaluate(()=>__g.race.track));
// обрыв
await B.close();await A.waitForTimeout(10500);console.log('после обрыва',await A.evaluate(()=>[...__g.rem.values()].map(r=>r.car.left)));
console.log('ERR',er);await b.close();process.exit()
