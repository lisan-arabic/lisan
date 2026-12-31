// сила машин и время круга: каждая машина сама, ботом, на трёх картах
import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],'{"gq":1,"ver":99,"own":[0,1,2,3,4,5,6,7,8,9,10]}');
for(const [name,up] of [['сток',0],['макс',5]])console.log(name,JSON.stringify(await p.evaluate(up=>{const g=__g;g.R.render=()=>{};const out={};
 for(let c=0;c<11;c++){g.S.car=c;g.S.up[c]=Array(8).fill(up);const row=[];for(const t of [0,1,4]){g.offline({track:t,gm:0,laps:1,wx:0});const me=g.me;let i=0;const w=g.world;
  // ведём машину игрока так же, как бот: руль к точке впереди, скорость по кривизне
  for(;i<60*200&&!me.fin;i++){if(g.race.go){const v=Math.max(0,me.vf),k=(me.i+Math.round((7+v*.52)/4))%w.M,a=Math.atan2(w.px[k]-me.x,w.pz[k]-me.z)-me.yaw,s=Math.atan2(Math.sin(a),Math.cos(a));let x=99;for(let U=1;U<Math.round(v*1.5/4)+3;U++){const cv=Math.abs(w.curv[(me.i+U)%w.M]);x=Math.min(x,Math.sqrt(3.1*me.C.grip*w.gr/Math.max(cv,.002))+Math.max(0,U*4-12)*.32)}for(const z of 'lrgbn')g.keys.delete(z);if(s>.05)g.keys.add('l');if(s<-.05)g.keys.add('r');if(v<x)g.keys.add('g');if(v>x+2.5)g.keys.add('b')}g.step(1/60)}
  row.push(+(me.fin||999).toFixed(0))}out[document.querySelector('#x')?0:c]=row.join('/')+' боты '+g.bots.map(q=>q.C.id).join(',')}
 return out},up),null,1));
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
