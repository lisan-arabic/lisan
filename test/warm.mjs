// прогрев и смена качества без служебного режима
import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],JSON.stringify({q21:0,gq:1,ver:99,hn:9,aq:0}),{width:640,height:300},{hasTouch:true,isMobile:true,deviceScaleFactor:2});
console.log('качество после обновления',await p.evaluate(()=>[__g.S.gq,__g.S.aq,__g.S.q21,document.body.className]));
await p.evaluate(()=>{window.__noadapt=0;window.requestAnimationFrame=f=>window.__raf.call(window,f)});await p.evaluate(()=>(__g.S.steer23=1,document.querySelector('#go').click()));
const s=[];for(let i=0;i<80;i++){const r=await p.evaluate(()=>[document.querySelector('#wait').hidden,!!__g.race]);s.push(r.map(Number).join(''));if(r[0]&&r[1])break;await p.waitForTimeout(250)}
console.log('заставка/гонка',s.join(' '));await p.waitForTimeout(1500);console.log('время',await p.evaluate(()=>__g.race.t));
await p.evaluate(()=>{window.__noadapt=1;window.requestAnimationFrame=f=>0});
for(const q of [1,2,3,0]){await p.evaluate(q=>document.querySelectorAll('#gq button')[q].click(),q);await p.evaluate(()=>__g.step(1/60));await p.screenshot({path:`/tmp/w${q}.png`});console.log(q,await p.evaluate(()=>[__g.R.getPixelRatio(),__g.R.info.programs.length]))}
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
