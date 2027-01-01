// снимки: node test/scene.mjs файл "карта,погода,доля_круга,секунда;..." [качество]
import {open} from './lib.mjs';
const list=process.argv[3].split(';').map(x=>x.split(',').map(Number));
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:+(process.argv[4]||1),ver:99,hn:9,steer23:1,own:[...Array(11).keys()],car:3,ctl:{st:2}}),{width:914,height:411},{hasTouch:true,isMobile:true,deviceScaleFactor:1.3});let n=0;
p.on('console',m=>/error|shader/i.test(m.text())&&!/resource/.test(m.text())&&console.log(m.text().slice(0,900)));
for(const [t,wx,part,sec] of list){console.log(t,wx,JSON.stringify(await p.evaluate(([t,wx,part,sec])=>{const g=__g,R=g.R;g.rr=g.rr||R.render.bind(R);R.render=(s,k)=>R.getRenderTarget()&&g.rr(s,k);g.offline({track:t,gm:1,laps:1,wx});for(let i=0;i<1200&&!g.race.go;i++)g.step(1/60);const m=g.me,w=m.world;m.place(Math.floor(w.M*part),0);if(sec!=null)g.race.t=sec;g.keys.add('g');for(let i=0;i<70;i++)g.step(1/60);g.keys.clear();let o;R.render=(s,k)=>{g.rr(s,k);if(k.isPerspectiveCamera&&k.fov>40)o=[R.info.render.calls,R.info.render.triangles]};g.step(1/60);return [o,m.tar,m.vf*3.6|0]},[t,wx,part,sec])));
await p.screenshot({path:`/tmp/sc${n++}.png`})}
console.log(er.filter(e=>!/resource/.test(e)));await b.close()
