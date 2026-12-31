import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],'{"gq":1,"own":[0,1,2,3,4,5]}');
for(const c of [0,3,4])console.log('car',c,JSON.stringify(await p.evaluate(c=>{const g=__g;g.R.render=()=>{};g.S.car=c;g.offline({track:0,gm:0,laps:3,wx:0});const m=g.me,w=g.world;
 for(let i=0;i<60*6&&!g.race.go;i++)g.step(1/60);
 // плоская дорога
 const W=Object.create(w);W.h=()=>0;W.gh=()=>0;W.dist=()=>0;W.hash=new Map;W.br={x:1e6,z:1e6,tx:0,tz:1,L:1};W.altAt=()=>null;m.world=W;const go=(t,inp,f)=>{for(let i=0;i<t*60;i++){Object.assign(m.inp,inp);m.off=0;m.x=m.x;for(let k=0;k<2;k++)m.step(1/120);f?.(i/60)}};
 m.x=m.z=0;m.y=0;m.yaw=0;m.vx=m.vz=m.vy=0;m.respawn=()=>{};let t100=0;go(9,{s:0,g:1,b:0,n:0},t=>{if(!t100&&m.vf>27.8)t100=t});const top=m.vf*3.6;const z0=m.z;let ts=0;go(4,{g:0,b:1},t=>{if(!ts&&m.vf<.3)ts=[t,m.z-z0]});
 const res={t100,top:top|0,brake:ts};
 for(const v of [15,25,35]){m.x=m.z=0;m.yaw=m.yr=m.st=0;m.vx=0;m.vz=v;let mx=0;go(2.5,{s:1,g:1,b:0},()=>mx=Math.max(mx,m.slide));res['turn'+v]={v:+m.vf.toFixed(1),yr:+m.yr.toFixed(2),slip:+m.slide.toFixed(1),mx:+mx.toFixed(1),lat:+(m.vf*m.yr).toFixed(0),roll:+m.roll.toFixed(3)}}
 m.x=m.z=0;m.yaw=m.yr=m.st=0;m.vx=0;m.vz=30;go(1.2,{s:1,g:1,b:1});const sl=m.slide;let rec=0;go(2,{s:0,g:1,b:0},t=>{if(!rec&&m.slide<1)rec=t});res.drift=[+sl.toFixed(1),rec];return res},c)));
console.log(er);await b.close();
