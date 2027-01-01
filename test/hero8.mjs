// эталон в восьми ракурсах: гараж (перед, зад, бок, 45°, двери), салон, ночь, дождь, движение
import {open} from './lib.mjs';
const Q=+(process.argv[3]||3),only=process.argv[4];
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:Q,ver:99,hn:9,steer23:1,own:[0,10],car:+(process.env.CAR||10),color:+(process.env.COL||0),ctl:{st:2}}),{width:900,height:420},{deviceScaleFactor:1.5});
p.on('console',m=>/shader|error/i.test(m.text())&&!/resource/.test(m.text())&&console.log(m.text().slice(0,1200)));
console.log(await p.evaluate(()=>[__hero.ready]));
await p.evaluate(()=>{document.querySelector('#gar').click()});await p.waitForTimeout(700);
await p.addStyleTag({content:'.scr,#heroTools,#showTools,#quickPaint,#hub,#carbar,#logo,#hud{visibility:hidden!important}'});
await p.evaluate(()=>{const g=__g,R=g.R;g.rr=R.render.bind(R);window.V=null;R.render=(s,k)=>{const C=g.race?g.me.mesh:g.car;if(V&&C&&k.isPerspectiveCamera&&!R.getRenderTarget()){C.updateMatrixWorld();const P=C.position.constructor,c=k.clone();c.fov=V[6]||34;c.aspect=900/420;c.clearViewOffset();c.position.copy(new P(V[0],V[1],V[2]).applyMatrix4(C.matrixWorld));c.lookAt(new P(V[3],V[4],V[5]).applyMatrix4(C.matrixWorld));c.updateProjectionMatrix();c.updateMatrixWorld();return g.rr(s,c)}return g.rr(s,k)}});
const shot=async(n,v)=>{await p.evaluate(v=>{V=v;__g.step(1/60)},v);await p.screenshot({path:`/tmp/h${n}.png`})};
if(!only||only=='g'){const views=[[0,1,7.4,0,.5,0],[0,1.1,-7.4,0,.5,0],[7.6,.9,0,0,.5,0],[4.4,1.7,5.2,0,.45,.2],[-4.2,1.6,-5,0,.45,-.2]];for(const [i,v] of views.entries())await shot(i,v);
await p.evaluate(()=>{for(const k in __hero.want)__hero.want[k]=1;for(let i=0;i<160;i++)__hero.tick(1/60)});await shot(5,[4.6,2.5,4.8,0,.5,0]);await shot(6,[1.6,.9,2.9,1,.35,1.3,30]);await shot(7,[-2.2,1.25,.9,0,.6,.5,50])}
if(!only||only=='r'){for(const [n,wx,sec] of [[8,0,null],[9,6,150],[10,1,null]]){await p.evaluate(([wx,sec])=>{V=null;const g=__g,R=g.R.render;g.R.render=(s,k)=>g.R.getRenderTarget()&&g.rr(s,k);g.offline({track:0,gm:0,laps:1,wx});g.S.view=0;for(let i=0;i<1200&&!g.race.go;i++)g.step(1/60);g.me.place(Math.floor(g.me.world.M*.12),0);if(sec)g.race.t=sec;g.keys.add('g');for(let i=0;i<90;i++)g.step(1/60);g.R.render=R},[wx,sec]);
 await shot(n,[3.4,1.3,5.2,0,.5,0,44]);}
 await p.evaluate(()=>{V=null;__g.S.view=1;for(let i=0;i<30;i++)__g.step(1/60)});await p.screenshot({path:'/tmp/h11.png'})}
if(only=='u'){await p.evaluate(()=>{V=null});await p.addStyleTag({content:'.scr,#heroTools,#showTools,#quickPaint,#hub,#heroTools{visibility:visible!important}'});await p.evaluate(()=>document.querySelector('#heroTools button').click());await p.evaluate(()=>document.querySelectorAll('#heroTools button')[3].click());await p.evaluate(()=>{for(let i=0;i<60;i++)__g.step(1/60)});await p.screenshot({path:'/tmp/u0.png'});await p.click('#inside29');await p.evaluate(()=>{for(let i=0;i<30;i++)__g.step(1/60)});await p.screenshot({path:'/tmp/u1.png'});await p.evaluate(()=>{document.querySelector('#inside29').click()})}
console.log(er.filter(e=>!/resource/.test(e)));await b.close()
