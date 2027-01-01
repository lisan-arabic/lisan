// видео водителя прямо из игры: node test/manvid.mjs файл папка ; кадры 30/с, потом ffmpeg
import {open} from './lib.mjs';import fs from 'fs';
const [,,F,D='/tmp/vid']=process.argv;fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D,{recursive:true});
const {b,p,er}=await open(F,JSON.stringify({gq:2,ver:99,hn:9,steer23:1,own:[0,10],car:10,color:0,ctl:{st:2,gb:1,mi:0}}),{width:960,height:540},{deviceScaleFactor:1});
await p.addStyleTag({content:'#hud{visibility:hidden!important}'});
await p.evaluate(()=>{const g=__g,R=g.R;g.rr=R.render.bind(R);window.V=null;g.fast=(n,f)=>{const q=R.render;R.render=(s,k)=>R.getRenderTarget()&&g.rr(s,k);for(let i=0;i<n;i++){f&&f(i);g.step(1/60)}R.render=q};R.render=(s,k)=>{const C=g.race&&g.me.mesh;if(window.V&&C&&k.isPerspectiveCamera&&!window.MIR){V[7]&&C.userData.man.head(true);const u=C.userData.body;C.updateMatrixWorld(true);const P=C.position.constructor;k.fov=V[6]||34;k.near=.03;k.clearViewOffset();k.position.copy(new P(V[0],V[1],V[2]).applyMatrix4(u.matrixWorld));k.up.set(0,1,0).transformDirection(u.matrixWorld);k.lookAt(new P(V[3],V[4],V[5]).applyMatrix4(u.matrixWorld));k.updateProjectionMatrix();k.updateMatrixWorld()}return g.rr(s,k)};
 g.offline({track:0,gm:0,laps:3,wx:0});g.S.view=1;g.fast(2)});
// план: время, камера, что делает игрок
const W=[.06,.93,-.06,.34,.62,.36,62],SD=[-.30,.80,.50,.36,.58,.04,58,1],FT=[.10,.62,.42,.38,.27,.80,60];
let n=0;const log=[];
async function seg(sec,v,plan,slow=1){const N=Math.round(sec*24*slow);for(let i=0;i<N;i++){const t=i/24/slow;const r=await p.evaluate(([v,t,keys,dt])=>{const g=__g;window.V=v;for(const k of['g','b','l','r','n','u'])keys.includes(k)?g.keys.add(k):g.keys.delete(k);g.step(dt/2);g.step(dt/2);const m=g.me.mesh.userData.man.C;return[g.me.vf,g.me.gear,m.busy||'',m.H.L.mode,m.H.R.mode,m.info.L.miss,m.info.R.miss,m.info.regrips||0]},[v,t,plan(t),1/24/slow]);log.push(r);await p.screenshot({path:`${D}/${String(n++).padStart(5,'0')}.jpg`,type:'jpeg',quality:90})}}
const at=f=>p.evaluate(f=>{const g=__g;window.V=null;for(let i=0;i<1500&&!g.race.go;i++)g.fast(1);g.me.place(Math.floor(g.me.world.M*f),0);g.me.nitro=1;g.keys.clear();g.fast(6)},f);
const auto=q=>t=>{const k=q(t);return k};
await seg(1.5,W,()=>[]);
await at(.02);let sh=0;const up=(t,k)=>{if(t>1.1*(sh+1)&&sh<4){sh++;return[...k,'u']}return k};
await seg(4.6,W,t=>up(t,['g']));
await at(.25);await seg(3.4,null,t=>t>.7&&t<1.0?['g','l']:t>1.5&&t<1.85?['g','r']:['g']);
await at(.02);await seg(2.6,null,t=>t>.5&&t<1.7?['g','n']:['g']);
await at(.02);await seg(3.2,SD,t=>t<1.4?['g']:t<2.5?['b']:['g']);
await seg(2.6,FT,t=>t<.9?['g']:t<1.8?['b']:['g']);
await at(.30);await seg(1.1,W,t=>t<.42?['g','r']:t<.9?['g','l']:['g'],3);
await at(.02);await seg(.95,W,t=>t>.12&&t<.8?['g','n']:['g'],3);
console.log(n,'кадров',er.filter(e=>!/resource|ERR_/.test(e)).slice(0,3),JSON.stringify({maxMiss:Math.max(...log.map(r=>Math.max(r[5],r[6]))),gears:[...new Set(log.map(r=>r[1]))],busy:[...new Set(log.map(r=>r[2]))],regrips:log.at(-1)[7]}));await b.close();
