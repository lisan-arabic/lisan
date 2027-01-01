// снимки эталонного участка из игры: node test/nature.mjs файл папка [какие]
import {open} from './lib.mjs';import fs from 'fs';
const [,,F,D='/tmp/nat',pick,gq='3']=process.argv;fs.mkdirSync(D,{recursive:true});
const {b,p,er}=await open(F,JSON.stringify({gq:+gq,ver:99,hn:9,own:[0,8,10],car:+(process.env.CAR||8),k38:1,pt:{8:{b:'#8c1a14',bk:1}},ctl:{st:2}}),{width:1920,height:1080},{deviceScaleFactor:1});
await p.evaluate(()=>{document.querySelectorAll('#app>*:not(canvas)').forEach(e=>e.style.opacity=0);const g=__g,R=g.R;g.rr=R.render.bind(R);window.V=null});
// имя, погода, доля круга, камера (в осях машины) и цель, угол
const L=[['1-ot-pervogo-lica',0,.12,'cab'],['2-obryv',0,null,[4.6,1.3,6.2,-.6,1.6,0,40],'rock'],['3-skaly',0,null,'rockcam','rock'],['4-les',0,null,'forest'],['5-panorama',0,.62,[-9,5.5,-13,6,3,20,58]],['6-dozhd',1,.3,[3.4,1.2,-6.4,-.4,1.0,3,44]],['7-tuman',5,.66,[-3.6,1.5,-8,1,1.4,6,48]],['8-zakat',3,.3,[-3.8,1.1,6.4,.4,1.2,0,42]],['0-doroga',0,.3,null]];
for(const [n,wx,fr,V,at] of L){if(pick&&!pick.split(',').includes(n[0]))continue;
 const info=await p.evaluate(([wx,fr,V,at])=>{const g=__g,R=g.R;R.render=()=>{};g.offline({track:0,gm:0,laps:1,wx});g.S.view=V==='cab'?1:V==='cap'?2:0;for(let i=0;i<1500&&!g.race.go;i++)g.step(1/60);const W=g.me.world;let f=fr;
 const st=(x,z)=>Math.hypot(W.gh(x+4,z)-W.gh(x-4,z),W.gh(x,z+4)-W.gh(x,z-4))/8;let T=null;
 if(at==='rock'||V==='forest'){let best=-1;for(let i=0;i<W.M;i+=2)if(Math.hypot(W.px[i]-W.br.x,W.pz[i]-W.br.z)>90)for(const s of[-1,1])for(const d of[24,34,48]){const x=W.px[i]-W.tz[i]*d*s,z=W.pz[i]+W.tx[i]*d*s,q=at==='rock'?(d<40?st(x,z):0):W.gh(x,z)<2?-9:.3-st(x,z)-Math.abs(W.dist(x,z)-24)*.01+((i*7)%13)*.01;if(q>best){best=q;f=i/W.M;T=[x,W.gh(x,z),z]}}}
 if(wx===3)g.race.t=(95);g.me.place(Math.floor(W.M*f),0);at||V==='forest'?g.keys.delete('g'):g.keys.add('g');for(let i=0;i<(V==='cab'||V==='cap'?150:at||V==='forest'?60:110);i++)g.step(1/60);
 const sunset=wx===5;R.render=(s,k)=>{if(V&&V!=='cab'&&V!=='cap'&&k.isPerspectiveCamera&&!R.getRenderTarget()){const C=g.me.mesh;C.updateMatrixWorld();const P=C.position.constructor,m=C.matrixWorld;k.clearViewOffset();k.up.set(0,1,0);
  if(V==='rockcam'){const q=C.position.clone().lerp(new P(...T),.45);q.y=W.gh(q.x,q.z)+2.2;k.position.copy(q);k.lookAt(T[0],T[1]+3,T[2]);k.fov=42}
  else if(V==='forest'){const q=C.position.clone().lerp(new P(...T),.25);q.y=W.gh(q.x,q.z)+1.7;k.position.copy(q);k.lookAt(T[0],T[1]+4,T[2]);k.fov=56}
  else{k.fov=V[6];k.position.copy(new P(V[0],V[1],V[2]).applyMatrix4(m));const gy=W.gh(k.position.x,k.position.z)+.7;k.position.y=Math.max(k.position.y,gy);k.lookAt(new P(V[3],V[4],V[5]).applyMatrix4(m))}
  k.updateProjectionMatrix();k.updateMatrixWorld()}g.rr(s,k)};g.step(1/60);g.step(1/60);R.render=g.rr;return [f,R.info.render.calls,R.info.render.triangles]},[wx,fr,V,at]);
 console.log(n,info.join(' '));await p.screenshot({path:`${D}/${n}.png`})}
console.log(er.filter(e=>!/resource|ERR_/.test(e)).slice(0,3).join('\n').slice(0,900));await b.close();
