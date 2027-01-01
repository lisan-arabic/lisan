// Сравнительная цена кадра (программная видеокарта): node test/gpu.mjs файл gq
import {open} from './lib.mjs';
const [,,file,gq='0',race='0,3']=process.argv;
const {b,p,er}=await open(file,JSON.stringify({gq:+gq,ver:99,own:[0,10],car:10,k38:1}),{width:873,height:393},{hasTouch:true,isMobile:true,deviceScaleFactor:2.75});
const m=(n)=>p.evaluate(n=>{const g=__g,R=g.R,gl=R.getContext(),px=new Uint8Array(4);let calls=0,tri=0;const rr=R.render.bind(R);R.render=(s,k)=>{rr(s,k);calls+=R.info.render.calls;tri+=R.info.render.triangles};const fl=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);for(let i=0;i<2;i++)g.step(1/30);fl();calls=tri=0;const a=performance.now();for(let i=0;i<n;i++)g.step(1/30);fl();const ms=(performance.now()-a)/n;R.render=rr;return{ms:Math.round(ms),calls:calls/n|0,tri:tri/n|0,px:[R.domElement.width,R.domElement.height]}},n);
console.log('гараж gq'+gq,JSON.stringify(await m(4)));
for(const t of race.split(',').map(Number)){await p.evaluate(t=>{const g=__g,R=g.R,rr=R.render.bind(R);R.render=()=>{};g.offline({track:t,gm:0,laps:1,wx:0});for(let i=0;i<300;i++)g.step(1/60);R.render=rr},t);console.log('трасса',t,JSON.stringify(await m(4)))}
console.log(er.filter(e=>!/resource|ERR_/.test(e)).slice(0,3));await b.close();
