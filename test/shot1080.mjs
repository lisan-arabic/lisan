// отдельные кадры 1920x1080: node test/shot1080.mjs файл качество папка g|m|r
import {open} from './lib.mjs';import fs from 'fs';
const [,,F,Q='3',D='/tmp/s35',ONLY='mg']=process.argv;fs.mkdirSync(D,{recursive:true});
const {b,p,er}=await open(F,JSON.stringify({gq:+Q,ver:99,hn:9,steer23:1,name:'Джабраил',pts:4200,own:[0,10],car:+(process.env.CAR||10),color:+(process.env.COL||0),cup:{done:[0,1,2],cur:null},ctl:{st:2}}),{width:1920,height:1080},{deviceScaleFactor:1});
p.on('console',m=>/shader|error/i.test(m.text())&&!/resource/.test(m.text())&&console.log(m.text().slice(0,1500)));
if(process.env.HOUR)await p.evaluate(h=>{window.__hour=h;__hall.bake()},+process.env.HOUR);
await p.evaluate(()=>{const g=__g,R=g.R;g.rr=R.render.bind(R);g.R.render=()=>{};for(let i=0;i<40;i++)g.step(1/20);R.render=g.rr;g.step(1/60)});
if(ONLY.includes('m'))await p.screenshot({path:`${D}/menu.png`});
if(ONLY.includes('g')){await p.evaluate(()=>document.querySelector('#gar').click());await p.waitForTimeout(500);await p.addStyleTag({content:'.scr,#showTools,#quickPaint,#hub,#carbar,#logo,#hud,#heroTools{visibility:hidden!important}'});
await p.evaluate(()=>{const g=__g,R=g.R;window.V=null;R.render=(s,k)=>{if(window.V&&k.isPerspectiveCamera&&g.car&&s===g.car.parent){const P=g.car.position.constructor;k.clearViewOffset();k.near=.03;k.fov=V[6]||30;k.position.set(V[0],V[1],V[2]);k.up.set(0,1,0);k.lookAt(new P(V[3],V[4],V[5]));k.updateProjectionMatrix();k.updateMatrixWorld()}return g.rr(s,k)}});
const views={front:[0,.95,7.2,0,.56,0,27],f34:[4.3,1.15,5.5,.05,.5,.15,29],side:[8.3,.85,0,0,.56,0,30],r34:[4.2,1.35,-5.6,0,.58,-.1,29],rear:[0,1.05,-7.2,0,.6,0,27],head:[1.55,.92,3.5,.62,.50,1.9,24],wheel:[2.7,.55,2.2,.92,.36,1.35,24],tail:[1.7,1.0,-4.0,.35,.58,-2.1,28],top:[3.2,4.6,3.2,0,.5,0,34],cab:[.36,.95,-.14,.20,.68,.6,64],cabw:[-.30,.98,-.18,.32,.58,.45,66],seats:[-.02,1.0,.78,0,.5,-.35,60]};
const list=(process.env.V||Object.keys(views).join()).split(',').filter(k=>k!=='open');for(const k of list){await p.evaluate(v=>{V=v;__g.step(1/60)},views[k]);await p.screenshot({path:`${D}/${k}.png`})}
if(!process.env.V||/open/.test(process.env.V)){await p.evaluate(()=>{for(const k in __hero.want)__hero.want[k]=1;for(let i=0;i<200;i++)__hero.tick(1/60)});for(const [k,v] of Object.entries({open:[4.4,2.3,5.0,0,.75,0,34],door:[2.9,1.35,.9,.25,.55,.1,36],engine:[1.5,2.0,-3.0,0,.72,-1.1,30]})){await p.evaluate(v=>{V=v;__g.step(1/60)},v);await p.screenshot({path:`${D}/${k}.png`})}}}
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
