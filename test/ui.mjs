import {open} from './lib.mjs';
const phone=process.argv[3]!='pc';
const {b,p,er}=await open(process.argv[2],'{"gq":2,"ver":99,"own":[0,9],"car":9,"color":7,"pts":4200,"cup":{"done":[0],"cur":null}}',phone?{width:844,height:390}:{width:1366,height:768},phone?{hasTouch:true,isMobile:true,deviceScaleFactor:1.5}:{});
const o='/tmp/ui';let n=0;const shot=async()=>{await p.evaluate(()=>{const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.R.render=()=>{};for(let i=0;i<50;i++)g.step(1/20);g.R.render=g.rr;g.step(1/60)});await p.waitForTimeout(700);await p.screenshot({path:`${o}${n++}.png`})};
await shot();await p.click('#su');await shot();await p.click('#setup .back');await p.click('#cti');await shot();await p.click('#stb button:nth-child(2)');await shot();await p.click('#cbk');await p.click('#gar');await shot();await p.click('#garage .back');await p.click('#crr');await shot();
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
