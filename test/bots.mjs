import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],'{"gq":1}');
for(const t of (process.argv[3]||'0,1,2,3,4,5').split(',').map(Number))console.log(t,JSON.stringify(await p.evaluate(t=>{const g=__g;g.R.render=()=>{};g.offline({track:t,gm:0,laps:1,wx:0});let n=0,bad=0;for(let i=0;i<60*200&&g.bots.some(b=>!b.fin);i++){const q=g.bots.map(b=>b.ghost||0);g.step(1/60);g.bots.forEach((b,k)=>{n+=(b.ghost||0)>q[k]?1:0;if(!isFinite(b.x+b.y+b.vf))bad++})}return{fin:g.bots.map(b=>+(b.fin||0).toFixed(1)),hp:g.bots.map(b=>b.hp|0),resp:n,bad,len:g.world.len}},t)));
console.log('ERR',er);await b.close();
