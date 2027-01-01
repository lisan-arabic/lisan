// свободный заезд: езда по дорогам, через тоннель, время шагов и рывки
import {open} from './lib.mjs';const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:1,ver:99,hn:9,steer23:1,car:3,own:[0,3]}),{width:844,height:390},{deviceScaleFactor:1});
await p.evaluate(()=>{document.querySelector('#tour27').click()});await p.waitForTimeout(500);
const r=await p.evaluate(async()=>{const g=__g,R=g.R.render.bind(g.R);g.R.render=()=>{};const out=[];const keys=g.keys;let worst=0,log=[];
 for(let hop=0;hop<3;hop++){const tr0=g.race.track;let n=0,stuck=0,pi=0;
  // едем к восточным воротам по дороге-ответвлению
  while(g.race.track===tr0&&n<14000){const m=g.me,w=g.world,a=w.alts.filter(q=>q.roam)[1];let k=0,bd=1e9;for(let i=0;i<a.px.length;i++){const d=Math.hypot(a.px[i]-m.x,a.pz[i]-m.z);if(d<bd){bd=d;k=i}}
   let tx,tz;if(bd<14){const j=Math.min(a.px.length-1,k+4);tx=a.px[j];tz=a.pz[j];if(j>a.px.length-3){tx=m.x+20;tz=0}}else{const j=(m.i+5)%w.M;tx=w.px[j];tz=w.pz[j]}
   let e=Math.atan2(tx-m.x,tz-m.z)-m.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));for(const c of ['l','r','b','g'])keys.delete(c);if(e>.08)keys.add('l');if(e<-.08)keys.add('r');if(Math.abs(m.vf)<Math.max(7,17-Math.abs(e)*16))keys.add('g');else if(Math.abs(m.vf)>20)keys.add('b');
   const t=performance.now();g.step(1/60);const q=performance.now()-t;if(q>worst)worst=q;if(q>60)log.push([hop,n,Math.round(q)]);if(Math.abs(m.vf)<.6)stuck++;n++;if(n%600==0)await new Promise(r=>setTimeout(r,30))}
  out.push({из:tr0,в:g.race.track,сек:(n/60).toFixed(0),стоял:(stuck/60).toFixed(1),x:g.me.x|0,z:g.me.z|0})}
 g.R.render=R;g.step(1/60);return{out,worst:Math.round(worst),log:log.slice(0,8)}});console.log(JSON.stringify(r,null,1));await p.screenshot({path:'/tmp/ro.png'});console.log(er.filter(e=>!/resource/.test(e)).slice(0,4));await b.close()
