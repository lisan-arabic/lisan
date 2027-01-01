// столкновения: машина летит в каждую преграду на разных скоростях и частоте кадров и не должна оказаться внутри или с другой стороны
import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:1,ver:99,hn:9,steer23:1,car:10,own:[10],ctl:{st:2},traffic44:false}),{width:667,height:320});
await p.evaluate(()=>document.querySelector('#city44').click());await p.waitForTimeout(1500);
const out=await p.evaluate(async()=>{const g=__g;g.R.render=()=>{};for(let i=0;i<400&&!g.race.go;i++)g.step(1/60);for(const q of g.bots||[])q.out=1;const m=g.me,w=m.world,S=__solid,res=[];
 // по одной преграде каждого вида рядом с городом и по всей карте
 const all=new Set();for(const l of w.solids.values())for(const o of l)all.add(o);
 const kind=(n,f)=>[n,[...all].filter(f)];
 const M=S.MAT,sets=[kind('дом',o=>o.hz>5&&o.hx>5),kind('стоящая машина',o=>o.hz>1.9&&o.hz<2.2&&o.hx<1),kind('отбойник',o=>o.m===M.rail&&o.hz>1.2),kind('фонарь',o=>o.r&&o.r<.2&&o.m===M.post),kind('башня',o=>o.r>5)];
 const trees=[...w.hash.values()].flat().filter(t=>t[2]!==.5&&t[2]<.6&&Math.abs(t[0])<380&&Math.abs(t[1])<380).map(t=>({x:t[0],z:t[1],r:t[2]}));sets.push(['дерево',trees]);
 const fps=[15,30,60],kmh=[5,30,60,120,200,300];
 for(const [name,list] of sets){let bad=0,n=0,rest=0,maxin=0,hits=0;const pick=list.filter((_,i)=>i%Math.max(1,Math.ceil(list.length/6))===0).slice(0,6);
  for(const o of pick)for(const v of kmh)for(const f of fps)for(const side of [0,1,2]){
   // подход: поперёк короткой стороны, углом, задним ходом
   const base=(o.r?1.1:Math.atan2(o.s,o.c)+Math.PI/2)+[0,.45,0][side],R=(o.r||o.hx)+2.9+(side===1?1.4:0),dx=Math.sin(base),dz=Math.cos(base);
   m.x=o.x-dx*R;m.z=o.z-dz*R;if(S.blocked(w,m.x,m.z,base,m.id).length)continue;
   m.yaw=side===2?base+Math.PI:base;m.y=w.h(m.x,m.z)+.02;m.vx=dx*v/3.6;m.vz=dz*v/3.6;m.vy=0;m.yr=0;m.st=0;m.ghost=0;m.hp=100;m.up.set(0,1,0);m.inp={s:0,g:0,b:0,n:0};
   const sub=Math.ceil(1/f/.0112);let inside=0,cross=0;
   for(let k=0;k<f*1.2;k++)for(let q=0;q<sub;q++){const x0=m.x,z0=m.z;m.step(1/f/sub);if(Math.hypot(m.x-x0,m.z-z0)>6)break;
     if(Math.abs(m.y-w.h(o.x,o.z))<1.2&&S.versus(m,o.r?{...o}:o))inside=Math.max(inside,S.hit.d);
     // центр машины перешёл за ось преграды там, где она есть
     const X=m.x-o.x,Z=m.z-o.z;if(o.r?Math.hypot(X,Z)<o.r:Math.abs(X*o.c-Z*o.s)<o.hx&&Math.abs(X*o.s+Z*o.c)<o.hz)cross=1}
   n++;maxin=Math.max(maxin,inside);if(cross||inside>.12)bad++;if(Math.hypot(m.vx,m.vz)<v/3.6*.9)hits++;rest=Math.max(rest,Math.hypot(m.vx,m.vz)/(v/3.6))}
  res.push([name,'преград '+list.length,'подходов '+n,'с потерей скорости '+hits,'внутрь глубже 12 см или насквозь '+bad,'макс. вход '+maxin.toFixed(3)+' м'])}
 return res});
for(const r of out)console.log(r.join(' · '));
// дороги, въезды и места свободны во всех регионах
for(let t=0;t<6;t++){await p.evaluate(t=>{document.querySelector('#px').click();__g.S.roam={t,x:0,z:0,a:0,v:{}};document.querySelector('#tour27').click()},t);await p.waitForTimeout(1300);
 console.log('регион',t,JSON.stringify(await p.evaluate(()=>{const w=__g.me.world,n=__roam.net(w),S=__solid,bad=[];n.X.forEach((x,i)=>{if(Math.abs(x)>400)return;const e=n.E[i][0];if(!e)return;const yaw=Math.atan2(n.X[e[0]]-x,n.Z[e[0]]-n.Z[i]),b=S.blocked(w,x,n.Z[i],yaw);b.length&&bad.push([x|0,n.Z[i]|0,b[0]])});
  const sp=w.stops.map((s,i)=>{const q=__orders.spot({t:w.T.id,i});return S.blocked(w,q[0],q[1],0).length?s.n:0}).filter(Boolean);return{узлов:n.X.length,перекрыто:bad.length,примеры:bad.slice(0,5),'места заняты':sp}})))}
console.log('ошибки',er.filter(e=>!/ERR_/.test(e)).slice(0,6));await b.close();
