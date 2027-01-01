// node run.mjs : собирает движения, проверяет суставы и контакт, пишет позы для просмотра
import fs from 'fs';import {createRequire} from 'module';import {kometa} from './seat.mjs';
const T3=await import(process.env.THREE||'/home/claude/car/node_modules/three/build/three.module.js');
const dir=new URL('../../runtime/',import.meta.url),src=['HumanRig','ArmIK','FingerGrip','BodyDynamics','DriverController'].map(f=>fs.readFileSync(new URL(f+'.js',dir),'utf8')).join('\n');
const {HumanRig,DriverController}=new Function(src+';return {HumanRig,DriverController}')();
const T={V:T3.Vector3,Q:T3.Quaternion,M4:T3.Matrix4},data=JSON.parse(fs.readFileSync('/tmp/man.json'));data.bones.forEach(b=>b);
const R=HumanRig(T,data);R.sole=data.sole;const out=process.argv[2]||'/tmp/poses';fs.mkdirSync(out,{recursive:true});
function dump(d,name,wheel=0){const o={};R.B.forEach((b,i)=>{const q=d.P.q[i],p=d.P.p[i];o[b.name]=[q.x,q.y,q.z,q.w,p.x,p.y,p.z]});
 const P=[],F=[],N=72,M=10,ax=new T3.Vector3(...kometa.axis).normalize(),U=new T3.Vector3(1,0,0),W=new T3.Vector3().crossVectors(U,ax);if(W.y<0)W.negate();for(let i=0;i<N;i++){const a=i/N*Math.PI*2,e=U.clone().multiplyScalar(Math.cos(a+wheel)).addScaledVector(W,Math.sin(a+wheel)),r=kometa.rim(a);for(let j=0;j<M;j++){const b=j/M*Math.PI*2,v=new T3.Vector3(...kometa.hub).addScaledVector(e,r+Math.cos(b)*kometa.tube).addScaledVector(ax,Math.sin(b)*kometa.tube);P.push(v.toArray());const i2=(i+1)%N,j2=(j+1)%M;F.push([i*M+j,i2*M+j,i2*M+j2,i*M+j2])}}
 const box=(c,s)=>{const o=P.length;for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])P.push([c[0]+x*s[0],c[1]+y*s[1],c[2]+z*s[2]]);for(const f of[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])F.push(f.map(i=>i+o))};
 box(kometa.nitro.p,[.014,.014,.006]);box([0,.52,.40],[.006,.07,.006]);for(const k of['gas','brake'])box(kometa[k].c,[.03,.045,.004]);o._extra=[[P,F]];fs.writeFileSync(`${out}/${name}.json`,JSON.stringify(o))}
const d=DriverController(T,R,kometa),f=x=>Math.round(x*10)/10;
console.log('зазоры пальцев, мм',JSON.stringify(d.H.L.gaps),'углы',JSON.stringify(d.H.L.A.map(a=>a.map(f))));
const run=(sec,fn)=>{let t=0,w={miss:0,wrist:0,elbowMin:180,slip:0,jump:0,pen:0},prev={};while(t<sec){const s=fn(t);d.update(1/60,s);for(const k of['L','R']){const r=d.info[k],hh=d.H[k];w.miss=Math.max(w.miss,r.miss);w.wrist=Math.max(w.wrist,r.wrist);w.elbowMin=Math.min(w.elbowMin,r.elbow);
  const p=d.P.p[R.ix['wrist.'+k]].clone();if(prev[k]){w.jump=Math.max(w.jump,p.distanceTo(prev[k])*60)}prev[k]=p;
  if(hh.mode==='grip'&&!hh.slide&&hh.open<.02)for(let g=1;g<6;g++)for(let j=0;j<3;j++)w.pen=Math.min(w.pen,d.FG.gap(d.P,k,g,j,d.torus,j?.2:.55)*1000)}t+=1/60}return w};
const say=(n,w)=>console.log(n,JSON.stringify(Object.fromEntries(Object.entries(w).map(([k,v])=>[k,+v.toFixed(3)]))),'перехватов',d.info.regrips||0);
say('покой',run(1,()=>({wheel:0,speed:20})));dump(d,'neutral');const eye=new T3.Vector3(0,.075,.085).applyQuaternion(d.P.q[R.ix.head]).add(d.P.p[R.ix.head]);console.log('глаза',eye.toArray().map(x=>+x.toFixed(3)),'плечо',d.P.p[R.ix['upperarm01.L']].toArray().map(x=>+x.toFixed(3)),'колено',d.P.p[R.ix['lowerleg01.R']].toArray().map(x=>+x.toFixed(3)),JSON.stringify(d.info.legR),JSON.stringify(d.info.L));
say('руль 45',run(1.2,t=>({wheel:.79*Math.min(1,t*2),speed:20,lat:5})));dump(d,'turn45',.79);
say('руль 90',run(1.2,t=>({wheel:.79+.78*Math.min(1,t*2),speed:20,lat:7})));dump(d,'turn90',1.57);
let snap=0;say('руль 180',run(1.6,t=>{const w=1.57+1.57*Math.min(1,t*1.4);if(!snap&&(d.H.L.mode==='move'||d.H.R.mode==='move')&&(d.H.L.k%1>.4||d.H.R.k%1>.4)){snap=1;dump(d,'regrip',w)}return{wheel:w,speed:12,lat:8}}));dump(d,'turn180',3.14);
say('назад и в другую сторону',run(2.5,t=>({wheel:3.14-6.28*Math.min(1,t/2),speed:12})));say('ровно',run(1.5,t=>({wheel:-3.14+3.14*Math.min(1,t),speed:12})));
for(const [k,at] of [['nitro',.37],['gear',.38],['start',.57]]){d.event(k);let n=0;say(k,run(1.3,t=>{if(!n&&t>at){n=1;dump(d,k)}return{wheel:0,speed:20,gas:1}}))}
say('газ',run(.6,()=>({gas:1,long:6,speed:20})));dump(d,'gas');say('тормоз',run(.7,()=>({brake:1,long:-10,speed:20})));dump(d,'brake');console.log(JSON.stringify(d.info.legR),JSON.stringify(d.info.d));
