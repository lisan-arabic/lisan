import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],'{"gq":2,"hn":2,"own":[0,1,2,3,4,5],"car":3,"color":1,"pts":5000}',{width:844,height:390},{hasTouch:true,isMobile:true,deviceScaleFactor:2});
await p.evaluate(()=>{for(let i=0;i<4;i++)__g.step(1/60)});await p.screenshot({path:'/tmp/h0.png'});
await p.evaluate(()=>{const g=__g;g.rr=g.R.render.bind(g.R);g.R.render=()=>{};g.offline({track:0,gm:0,laps:1,wx:0});for(let i=0;i<60*4;i++)g.step(1/60);document.documentElement.classList.remove('fly');g.R.render=g.rr;for(let i=0;i<4;i++)g.step(1/60)});await p.waitForTimeout(500);await p.screenshot({path:'/tmp/h1.png'});
await p.evaluate(()=>{const g=__g;g.R.render=()=>{};g.offline({track:3,gm:0,laps:1,wx:1});for(let i=0;i<60*7;i++)g.step(1/60);g.R.render=g.rr;for(let i=0;i<4;i++)g.step(1/60)});await p.waitForTimeout(500);await p.screenshot({path:'/tmp/h2.png'});
await p.evaluate(()=>{const g=__g;g.R.render=()=>{};g.S.two=1;});
console.log(er);await b.close();
