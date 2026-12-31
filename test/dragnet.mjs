// прямая онлайн: друзья по коду (втроём), живые соперники
import {chromium} from 'playwright-core';import './broker.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding']});const er=[];
const mk=async(name,car)=>{const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(([n,car])=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({name:n,car,own:[0,car],color:car,q21:1,ver:99,hn:9,steer23:1,gq:1})},[name,car]);
 await p.goto('file:///home/claude/p18/dist/Pereval.html');await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:90000,polling:250});
 await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-l)/1000);l=n;const D=__drag.d;if(D&&window.auto){const m=D.me;if(!m.gone)__drag.Drag.press(D.t>=0||(D.t>-2&&m.f<.64)?1:0);else if(m.g<6&&m.f>m.S.opt[m.g-1]-window.auto)__drag.Drag.press(1);m.gone&&m.z>150&&__drag.Drag.nitro()}g.step(d)},33)});return p};
const P=[await mk('Аня',8),await mk('Борис',3),await mk('Вика',10)],[A,B,C]=P,w=n=>A.waitForTimeout(n);
await A.click('#drb');await A.click('#dfr');const code=await A.textContent('#lc');for(const p of [B,C]){await p.click('#on');await p.fill('#cdi',code);await p.click('#jn')}await w(2500);
console.log('лобби',await A.textContent('#pl'),'|',await B.textContent('#lm'));await A.click('#lw');await A.click('#lt');await w(1500);console.log('сменил',await B.textContent('#lm'));await A.click('#lw');
for(const [i,p] of P.entries())await p.evaluate(v=>{window.auto=v},[.02,.12,.05][i]);await A.click('#st');await w(11500);
const s=()=>Promise.all(P.map(p=>p.evaluate(()=>{const d=__drag.d;return d&&d.t.toFixed(2)+' '+d.list.map(r=>r.name+':'+(r.z|0)).join(' ')})));console.log('ход',await s());await w(11000);
for(const p of P)console.log(await p.textContent('#dwt'),await p.textContent('#dlb'));
await A.evaluate(()=>{__g.R.render=__g.rr});await A.waitForTimeout(300);await A.screenshot({path:'/tmp/dn.png'});await A.evaluate(()=>{__g.R.render=()=>{}});
for(const p of P)await p.click('#dag');await w(3500);console.log('снова',await A.textContent('#pl'),await A.textContent('#lm'));
for(const p of P)await p.click('#lobby .back');for(const p of P){await p.click('#drb');await p.click('#dli')}await w(14000);console.log('живые',await s());
await C.close();await w(7500);console.log('ушёл',await A.evaluate(()=>__drag.d?.list.map(r=>[r.name,!!r.left].join())));console.log('ERR',er);process.exit()
