// открытый мир: места, карта, навигатор в другой регион, память места
import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:1,ver:99,hn:9,steer23:1,car:0,own:[0],ctl:{st:2}}),{width:914,height:411},{hasTouch:true,isMobile:true,deviceScaleFactor:1.3});
p.on('console',m=>/shader|error/i.test(m.text())&&!/resource/.test(m.text())&&console.log(m.text().slice(0,700)));
const shot=n=>p.screenshot({path:`/tmp/g${n}.png`});
await p.evaluate(()=>document.querySelector('#tour27').click());await p.waitForTimeout(900);
console.log(JSON.stringify(await p.evaluate(()=>{const g=__g,R=g.R;g.rr=R.render.bind(R);R.render=(s,k)=>R.getRenderTarget()&&g.rr(s,k);for(let i=0;i<900&&!g.race.go;i++)g.step(1/60);for(let i=0;i<30;i++)g.step(1/60);const w=g.me.world,n=__roam.net(w);
 // все места должны быть достижимы
 return{места:w.sites.map(s=>[s.kind,s.x|0,s.z|0,+s.y.toFixed(1),+(w.h(s.x,s.z)-s.y).toFixed(1)]),узлов:n.X.length,пути:w.stops.map(s=>{const a=__roam.closest(n,g.me.x,g.me.z)[0],q=__roam.path(n,a,__roam.closest(n,s.x,s.z)[0]);return q?q.length:null})}})));
// снимки мест
for(const [i,k] of ['f','g','v','o'].entries()){await p.evaluate(k=>{const g=__g,w=g.me.world,s=w.sites.find(q=>q.kind===k);if(!s)return;g.me.place(s.i,0);g.R.render=(sc,c)=>{if(g.R.getRenderTarget()||!c.isPerspectiveCamera)return g.rr(sc,c);const q=c.clone(),d=s.r*1.15+9;q.position.set(s.x+Math.sin(s.a+.5)*d,s.y+(k=='v'?9:5),s.z+Math.cos(s.a+.5)*d);q.lookAt(s.x,s.y+1.5,s.z);q.updateMatrixWorld();g.rr(sc,q)};const R0=g.R.render;g.R.render=()=>{};for(let j=0;j<60;j++)g.step(1/60);g.R.render=R0;for(let j=0;j<3;j++)g.step(1/60);g.R.render=()=>{}},k);await shot(i)}
// карта и цель в соседнем регионе
await p.evaluate(()=>{const g=__g;g.R.render=g.rr;g.me.place(20,0);for(let i=0;i<5;i++)g.step(1/60);document.querySelector('#map').click()});await p.waitForTimeout(200);await shot(4);
await p.evaluate(()=>{document.querySelectorAll('#wmr button')[(__g.race.track+1)%6].click()});const c=await p.locator('#wmc').boundingBox();await p.mouse.click(c.x+c.width*.5,c.y+c.height*.2);await p.mouse.click(c.x+c.width*.3,c.y+c.height*.35);await p.waitForTimeout(200);await shot(5);
console.log('цель',JSON.stringify(await p.evaluate(()=>[__g.race.goal33,__roam.left()|0])));await p.click('#wmx');
console.log('едем',JSON.stringify(await p.evaluate(async()=>{const g=__g,K=g.keys;g.R.render=()=>{};let n=0,stuck=0,cross=0,tr=g.race.track,plan=0,worst=0;const t0=g.race.goal33;while(g.race.goal33&&n<30000){const m=g.me,r=__roam.route;for(const c of 'lrbg')K.delete(c);if(r){const j=Math.min(r.n.length-1,__roam.near+3+(m.vf>12?1:0)),[tx,tz]=r.n[j];let e=Math.atan2(tx-m.x,tz-m.z)-m.yaw;if(r.h&&j>=r.n.length-2)e=Math.atan2(Math.sign(r.h)*20,-m.z)-m.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));if(e>.08)K.add('l');if(e<-.08)K.add('r');if(Math.abs(m.vf)<Math.max(6,18-Math.abs(e)*16))K.add('g');else if(Math.abs(m.vf)>20)K.add('b')}
 const q=performance.now();g.step(1/60);worst=Math.max(worst,performance.now()-q);if(Math.abs(m.vf)<.6)stuck++;if(g.race.track!==tr){cross++;tr=g.race.track}n++;if(n%600==0)await new Promise(r=>setTimeout(r,20))}for(const c of 'lrbg')K.delete(c);return{доехал:!g.race.goal33,сек:n/60|0,стоял:stuck/60|0,переездов:cross,до:t0&&Math.hypot(t0.x-g.me.x,t0.z-g.me.z)|0,рывок:worst|0}})));
// GPS на дороге
await p.evaluate(()=>{const g=__g,w=g.me.world,s=w.stops[2];g.me.place(30,0);__roam.goal({t:g.race.track,x:s.x,z:s.z,n:s.n});g.R.render=g.rr;g.keys.add('g');for(let i=0;i<50;i++)g.step(1/60);g.keys.clear()});await shot(6);
// обслуживание
console.log('мастерская',JSON.stringify(await p.evaluate(()=>{const g=__g;g.R.render=()=>{};const w=g.me.world,s=w.sites.find(q=>q.kind==='g'),m=g.me;__roam.goal(null);m.x=s.x+Math.sin(s.a)*6;m.z=s.z+Math.cos(s.a)*6;m.y=w.h(m.x,m.z)+.05;m.vx=m.vz=m.vy=0;m.yaw=s.a;g.race.done33=null;m.setHp(40);m.nitro=0;for(let i=0;i<150;i++)g.step(1/60);return[m.hp,g.race.track,g.S.roam&&[g.S.roam.t,g.S.roam.x]]})));
const keep=await p.evaluate(()=>{const g=__g;document.querySelector('#px').click();return [g.S.roam.t,g.S.roam.x,g.S.roam.z]});await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('#tour27').click());await p.waitForTimeout(900);console.log('вернулся',keep,await p.evaluate(()=>[__g.race.track,+__g.me.x.toFixed(1),+__g.me.z.toFixed(1),document.querySelector('#lapw').textContent]));
console.log(er.filter(e=>!/resource/.test(e)));await b.close()
