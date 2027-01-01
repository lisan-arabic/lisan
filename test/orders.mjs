// заказы: три первых от погрузки до награды, повтор без двойной оплаты, сохранение, экраны
import {open} from './lib.mjs';
const file=process.argv[2],W=+process.argv[3]||820,Hh=+process.argv[4]||380;
const {b,p,er}=await open(file,JSON.stringify({gq:1,ver:99,hn:9,steer23:1,car:10,own:[10],ctl:{st:2,rev:0}}),{width:W,height:Hh},{hasTouch:true,isMobile:true,deviceScaleFactor:1.3});
const shot=n=>p.screenshot({path:`/tmp/o${n}.png`});
const calm=()=>p.evaluate(()=>{const g=__g,R=g.R;if(!g.rr){g.rr=R.render.bind(R)}R.render=(s,k)=>R.getRenderTarget()&&g.rr(s,k)});
const real=()=>p.evaluate(()=>{const g=__g;if(g.rr)g.R.render=g.rr;for(let i=0;i<3;i++)g.step(1/60)});
// водитель: едет по линии навигатора, у места тормозит
const drive=(until,auto)=>p.evaluate(async([until,auto])=>{const g=__g,K=g.keys,o=__orders;let n=0,stuck=0,rev=0;for(let i=0;i<400&&!g.race.go;i++)g.step(1/60);const s0=g.S.job?.s;let min=100;
 const go=()=>until==='end'?g.S.job:until==='stage'?g.S.job&&g.S.job.s===s0:n<until;
 while(go()&&n<40000){const m=g.me,r=__roam.route;for(const c of 'lrbg')K.delete(c);const j=g.S.job,q=j&&o.spot(o.find(j.id).st[j.s]),here=j&&o.find(j.id).st[j.s].t===g.race.track,d=here&&q?Math.hypot(m.x-q[0],m.z-q[1]):1e9;
  let tx,tz;if(r&&d>12){const k=Math.min(r.n.length-1,__roam.near+3+(m.vf>12?1:0));[tx,tz]=r.n[k];if(r.h&&__roam.near>r.n.length-6){tx=Math.sign(r.h)*600;tz=0}}else if(here)[tx,tz]=q;else{tx=m.x+Math.sin(m.yaw)*9;tz=m.z+Math.cos(m.yaw)*9}
  let e=Math.atan2(tx-m.x,tz-m.z)-m.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));
  const vmax=d<5?0:d<26?5+d*.25:Math.abs(e)>.5?6:13;
  if(rev>0){rev--;K.add('b');K.add(e>0?'r':'l')}else{if(e>.06)K.add('l');if(e<-.06)K.add('r');if(d<5&&auto){K.add('g');if(!g.race.hold46&&!document.querySelector('#jhold').hidden)document.querySelector('#jhold').click()}else if(d<5){if(m.vf>.4)K.add('b')}else if(m.vf<vmax)K.add('g');else if(m.vf>vmax+2)K.add('b');
   if(Math.abs(m.vf)<.6&&d>5){if(++stuck>70){stuck=0;rev=80}}else stuck=0}
  g.step(1/60);if(j)min=Math.min(min,j.c);n++;if(n%600===0)await new Promise(r=>setTimeout(r,10))}
 for(const c of 'lrbg')K.delete(c);return{шагов:n,этап:g.S.job?.s??'сдан',груз:Math.round(min),очки:g.S.pts,регион:g.race.track,итог:[...document.querySelectorAll('#jend li')].map(l=>l.textContent)}},[until,auto]);
await real();await p.evaluate(()=>__g.R&&0);await shot('menu');
await p.evaluate(()=>document.querySelector('#ord46').click());await p.waitForTimeout(200);await shot('list');
const fit=await p.evaluate(()=>({nav:[...document.querySelectorAll('#nav35 button')].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect();return[b.textContent,Math.round(r.left),Math.round(r.right)]}),мелкие:[...document.querySelectorAll('#orders button')].filter(b=>b.offsetHeight<44).length}));console.log(JSON.stringify(fit));
const take=async i=>{await p.evaluate(i=>{document.querySelector('#ord46').click();document.querySelectorAll('#orders article')[i].querySelector('.of button').click()},i);await p.waitForFunction(()=>__g.race,0,{polling:200});await p.waitForTimeout(700)};
for(const i of [0,1,2]){
 await take(i);await calm();console.log('начало',i,JSON.stringify(await p.evaluate(()=>({job:__g.S.job,track:__g.race.track,d:(()=>{const q=__orders.spot(__orders.find(__g.S.job.id).st[0]);return Math.round(Math.hypot(q[0]-__g.me.x,q[1]-__g.me.z))})(),left:Math.round(__roam.left())}))));
 if(i===0){await drive(400,0);await real();await shot('drive')}
 await calm();console.log(' 1',JSON.stringify(await drive('stage',i===1)));
 if(i===1){ // выход и возврат посреди заказа
  await p.evaluate(()=>{document.querySelector('#px').click()});const a=await p.evaluate(()=>JSON.parse(localStorage.pereval).job);await p.evaluate(()=>{document.querySelector('#ord46').click();[...document.querySelectorAll('#orders article.on .go')][0].click()});await p.waitForTimeout(900);console.log(' после выхода',JSON.stringify([a,await p.evaluate(()=>[__g.S.job,__g.race.goal33])]))}
 await calm();console.log(' 2',JSON.stringify(await drive('end',0)));await real();await shot('end'+i);
 await p.evaluate(()=>document.querySelector('#jgo').click());await p.evaluate(()=>document.querySelector('#px').click());
}
console.log('краска',await p.evaluate(()=>__orders.paint()));
await take(0);await calm();console.log('повтор',JSON.stringify(await drive('end',0)));await p.evaluate(()=>document.querySelector('#jnext').click());await shot('list2');
console.log('ошибки',er.filter(e=>!/ERR_/.test(e)).slice(0,5));await b.close();
