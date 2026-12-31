import {open} from './lib.mjs';
const {b,p}=await open(process.argv[2],'{"gq":1,"ver":99}');
for(const t of process.argv[3].split(',').map(Number))for(let k=0;k<+process.argv[4];k++)console.log(t,JSON.stringify(await p.evaluate(([t,k])=>{const g=__g;g.R.render=()=>{};g.S.car=k%2;g.S.up[k%2]=Array(8).fill(k%3*2);g.offline({track:t,gm:0,laps:1,wx:k%2});const ev=[];const hist=new Map;for(let i=0;i<60*180&&g.bots.some(b=>!b.fin);i++){const q=g.bots.map(b=>[b.ghost||0,b.x|0,b.z|0,b.i,b.vf,b.pit|0,b.wet||0,b.stuck,!!b.cut]);g.step(1/60);g.bots.forEach((b,n)=>{if((b.ghost||0)>q[n][0])ev.push([b.C.id,...q[n].slice(1).map(v=>typeof v=='number'?+v.toFixed(1):v),'t'+g.race.t.toFixed(0)])})}return{fin:g.bots.map(b=>b.fin|0),br:g.world.br.i,M:g.world.M,ev}},[t,k])));
await b.close();
