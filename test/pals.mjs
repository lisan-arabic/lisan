// друзья по нику: поиск, заявка офлайн, приём, приглашение
import {chromium} from 'playwright-core';import './broker.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling']});const er=[];
const mk=async(name,c)=>{c=c||await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>er.push(name+':'+e.message));
 await p.addInitScript(n=>{window.__noadapt=1;window.__BROKERS=['ws://127.0.0.1:9001','ws://127.0.0.1:9002'];window.requestAnimationFrame=f=>0;if(!localStorage.pereval)localStorage.pereval=JSON.stringify({name:n,q21:1,ver:99,hn:9})},name);
 await p.goto('file:///home/claude/p18/dist/Pereval.html');await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:90000,polling:250});p.C=c;return p};
const w=(p,n)=>p.waitForTimeout(n),tx=(p,s)=>p.textContent(s),sv=p=>p.evaluate(()=>JSON.stringify(__g.S.pals));
let A=await mk('Аня'),B=await mk('Борис К');await B.click('#on');await w(B,7000);const C=B.C;await B.close();
await A.click('#on');await A.fill('#fnq','нетакого');await A.click('#fnb');await w(A,5500);console.log('нет:',await tx(A,'#fnn'));
await A.fill('#fnq','борис к');await A.click('#fnb');await w(A,1000);console.log('нашла офлайн:',await tx(A,'#fnl'));await A.click('#fnl button');await w(A,500);console.log('список:',await tx(A,'#frl'));
B=await mk('Борис К',C);await B.click('#on');await w(B,1500);console.log('заявка у Бориса:',await tx(B,'#frl'));await B.screenshot({path:'/tmp/f1.png'});await B.click('#frl button.y');await w(A,2500);
console.log('A',await tx(A,'#frl'),'| B',await tx(B,'#frl'));await A.evaluate(()=>document.querySelector('#frl').scrollIntoView({block:'center'}));await A.screenshot({path:'/tmp/f2.png'});
await B.click('#online .back');await A.click('#frl button.y');await w(B,1500);console.log('приглашение:',await B.isVisible('#inv'),await tx(B,'#inw'));await B.screenshot({path:'/tmp/f3.png'});await B.click('#iny');await w(A,2500);console.log('лобби A',await tx(A,'#pl'),'| друзья в лобби',await tx(A,'#lfr'));await A.screenshot({path:'/tmp/f4.png'});
await A.click('#st');await w(A,3000);console.log('гонка',await A.evaluate(()=>!!__g.race?.online),await B.evaluate(()=>!!__g.race?.online));
await w(B,7000);await B.close();const B2=await mk('Борис К',C);await w(B2,5500);console.log('после перезапуска заявок',await B2.evaluate(()=>__pals.asks.size),await sv(B2),await sv(A));
console.log('ERR',er);await b.close();process.exit()
