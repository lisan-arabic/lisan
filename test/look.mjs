import {open} from './lib.mjs';
const [,,file,out,what='mt',gq='3']=process.argv;
const {b,p,er}=await open(file,JSON.stringify({gq:+gq,own:[0,1,2,3,4,5],pts:99999}));
if(what.includes('m')){for(let i=0;i<6;i++){await p.evaluate(i=>{const g=__g;for(let k=0;k<25;k++)g.step(1/60)},i);await p.screenshot({path:`${out}_car${i}.png`});await p.click('#cx')}}
if(what.includes('t'))for(const t of (process.argv[6]||'0,1,2,3,4,5').split(',').map(Number)){await p.evaluate(t=>{const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.R.render=()=>{};g.offline({track:t,gm:0,laps:1,wx:0});for(let i=0;i<220;i++)g.step(1/60);g.keys.add('g');for(let i=0;i<150;i++)g.step(1/60);g.R.render=g.rr;for(let i=0;i<6;i++)g.step(1/60)},t);await p.screenshot({path:`${out}_t${t}.png`})}
console.log('ERR',[...new Set(er)]);await b.close();
