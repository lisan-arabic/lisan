// кадры на ходу: node ride.mjs file out tiers tracks "x"
import {open} from './lib.mjs';
const [,,file,out,gq='3',tr='0,1,2,3,4,5',secs='9',view='0',wx='0',car='0']=process.argv;
const {b,p,er}=await open(file,JSON.stringify({gq:+gq,own:[0,1,2,3,4,5],hn:2,car:+car,color:3}),{width:1000,height:500});
for(const t of tr.split(',').map(Number)){await p.evaluate(([t,secs,view,wx])=>{window.__post=1;const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.S.view=view;g.offline({track:t,gm:0,laps:1,wx});g.R.render=()=>{};g.S.view=view;
 for(let i=0;i<600&&!g.race.go;i++)g.step(1/60);
 // едем за ботом: рулим к точке впереди
 for(let i=0;i<secs*60;i++){const m=g.me,w=g.world,k=(m.i+Math.round((8+m.vf*.5)/4))%w.M,a=Math.atan2(w.px[k]-m.x,w.pz[k]-m.z)-m.yaw,s=Math.atan2(Math.sin(a),Math.cos(a));['l','r','g','b'].forEach(x=>g.keys.delete(x));if(m.vf<24)g.keys.add('g');if(s>.06)g.keys.add('l');if(s<-.06)g.keys.add('r');if(i==secs*60-4)g.R.render=g.rr;g.step(1/60)}},[t,+secs,+view,+wx]);await p.screenshot({path:`${out}_${t}.png`})}
console.log('ERR',[...new Set(er)]);await b.close();
