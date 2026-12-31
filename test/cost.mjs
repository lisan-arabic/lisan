// цена кадра в программной отрисовке: сравнивает тяжесть, а не настоящие кадры телефона
import {open} from './lib.mjs';
const [,,file,q='2',tr='0',abl='1',w='960',h='432']=process.argv;
const {b,p,er}=await open(file,JSON.stringify({gq:+q,ver:99,hn:9}),{width:+w,height:+h},{hasTouch:true,isMobile:true,deviceScaleFactor:1});
for(const t of tr.split(',').map(Number))console.log('gq'+q,'t'+t,JSON.stringify(await p.evaluate(async([t,abl])=>{const g=__g,R=g.R,gl=R.getContext();R.setPixelRatio(1);R.setSize(innerWidth,innerHeight,false);g.rr=g.rr||R.render.bind(R);R.render=()=>{};
 let T=performance.now();g.offline({track:t,gm:0,laps:1,wx:0});const load=performance.now()-T;for(let i=0;i<420;i++)g.step(1/60);let S,C;const px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 R.render=(s,c)=>{if(c.isPerspectiveCamera&&c.fov>0&&c.aspect>1){S=s;C=c}g.rr(s,c)};T=performance.now();g.step(1/60);fin();const first=performance.now()-T;R.render=g.rr;for(let i=0;i<3;i++){g.step(1/60);fin()}
 const time=(f,n=6)=>{f();fin();const a=performance.now();for(let i=0;i<n;i++){f();fin()}return +((performance.now()-a)/n).toFixed(1)};
 const out={load:load|0,first:first|0,prog:R.info.programs.length,step:time(()=>g.step(1/60))};R.shadowMap.autoUpdate=false;const base=()=>g.rr(S,C);out.scene=time(base);
 if(abl){R.shadowMap.needsUpdate=true;const a=performance.now();R.shadowMap.needsUpdate=true;base();fin();out.shadowPass=+(performance.now()-a-out.scene).toFixed(1);
 const all=[];S.traverseVisible(o=>{(o.isMesh||o.isSprite||o.isPoints)&&all.push(o)});const cars=new Set;[g.me,...g.bots].forEach(c=>c.mesh.traverse(o=>cars.add(o)));const W=new Set;g.world.group.traverse(o=>W.add(o));const terr=new Set(g.world.tiles.map(q=>q.m));
 const groups={terrain:o=>terr.has(o),worldRest:o=>W.has(o)&&!terr.has(o),cars:o=>cars.has(o),other:o=>!W.has(o)&&!cars.has(o)};for(const k in groups){const l=all.filter(groups[k]);l.forEach(o=>o.visible=false);out['-'+k]=+(out.scene-time(base)).toFixed(1);l.forEach(o=>o.visible=true)}}
 return out},[t,+abl])));
if(er.length)console.log(er.filter(e=>!/resource/.test(e)).slice(0,3));await b.close();
