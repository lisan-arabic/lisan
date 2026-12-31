// гараж 24: картинки деталей, моторы, новый внешний тюнинг
import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:2,ver:99,hn:9,own:[...Array(11).keys()],car:9,color:7,pts:9000}),{width:844,height:390},{hasTouch:true,isMobile:true,deviceScaleFactor:1.5});
const f=(n=6)=>p.evaluate(n=>{for(let i=0;i<n;i++)__g.step(1/60)},n);const s=async n=>{await f();await p.screenshot({path:`/tmp/t${n}.png`})};
await p.click('#gar');await s(0);await p.click('#gtb button:nth-child(2)');await s(1);await p.evaluate(()=>document.querySelector('#garage').scrollTo(0,520));await s(2);
const e=p.locator('.eng').nth(7);await e.click();console.log('касание',await e.textContent(),await p.evaluate(()=>__g.S.pts));await p.locator('.eng').nth(7).click();console.log('куплен',await p.evaluate(()=>[__g.S.pts,JSON.stringify(__g.S.eng)]));
const L=[[9,'0:4,1:6,3:6,16:4,17:2,18:2,19:0,25:2,24:1,8:4,7:4'],[8,'0:5,1:9,3:9,16:1,17:1,18:1,7:4,14:3,20:1,8:5'],[0,'0:7,1:7,3:5,16:5,17:1,19:3,18:1,24:3'],[3,'0:6,1:8,4:3,16:7,17:2,18:2,19:2,25:1'],[10,'0:7,4:4,1:10,16:3,17:2,18:2,8:3,25:4'],[6,'0:5,4:3,1:9,16:6,19:1,18:1,8:2,23:2']];let i=3;
for(const [c,q] of L)for(const back of [0,1]){await p.evaluate(([c,q,back])=>{const v=Array(26).fill(0);q.split(',').forEach(x=>{const[a,b]=x.split(':');v[a]=+b});__g.S.car=c;__g.S.lk[c]={v,o:{}};__g.load(__g.S.track);document.querySelector('#g1').click();document.querySelector('#g2').click();window.__spin?.(back?3.9:.7)},[c,q,back]);await s(i++)}
console.log(er.filter(e=>!/resource/.test(e)).slice(0,4));await b.close();
