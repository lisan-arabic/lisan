import {open} from './lib.mjs';
const F=process.argv[2];const st=`const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.R.render=()=>{};for(let i=0;i<50;i++)g.step(1/20);g.R.render=g.rr;g.step(1/60)`;
const base={gq:2,ver:99,own:[...Array(11).keys()],pts:4200,cup:{done:[0,1,2,3,4],cur:null}};
const {b,p,er}=await open(F,JSON.stringify(base),{width:844,height:390},{hasTouch:true,isMobile:true,deviceScaleFactor:1.2});
const cars=[8,10,4,7,9,2];
for(let t=0;t<6;t++){await p.evaluate(([t,c])=>{__g.S.color=[0,4,1,9,7,11][t];__g.S.track=t;__g.S.car=c;__g.load(t);document.querySelector('#cp').click();document.querySelector('#cx').click()},[t,cars[t]]);await p.evaluate(st);await p.waitForTimeout(900);await p.screenshot({path:`/tmp/m${t}.png`})}
await p.click('#su');await p.evaluate(()=>document.querySelector('#trs').scrollIntoView({block:'center'}));await p.evaluate(st);await p.waitForTimeout(900);await p.screenshot({path:'/tmp/m6.png'});
await p.click('#setup .back');await p.click('#cti');await p.click('#stb button:nth-child(2)');await p.evaluate(st);await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/m7.png'});
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
