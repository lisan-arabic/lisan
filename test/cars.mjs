// node cars.mjs file out '[[car,color,[look]],...]' view
import {open} from './lib.mjs';
const list=JSON.parse(process.argv[4]),view=+(process.argv[5]||0);
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:3,own:[...Array(11).keys()],pts:99999,ver:99}),{width:1400,height:760});
await p.addStyleTag({content:'#menu,#logo,#quickPaint,#showTools{opacity:0!important}'});
await p.evaluate(()=>{document.querySelector('#zoomCar').click();document.querySelector('#autoCar').click()});
let k=0;for(const [c,col,look] of list){await p.evaluate(([c,col,look,view])=>{const S=__g.S;S.color=col;S.lk[c]={v:look||[],o:{}};S.car=c;document.querySelector('#cp').click();document.querySelector('#cx').click();document.querySelector('#preset').click;window.__v=window.__v||0;while(window.__v%4!=view){document.querySelector('#preset').click();window.__v++}
 if(view){document.querySelector('#preset').click();document.querySelector('#preset').click();document.querySelector('#preset').click();document.querySelector('#preset').click()}
 for(let i=0;i<3;i++)__g.step(1/60)},[c,col,look,view]);await p.screenshot({path:`${process.argv[3]}_${k++}.png`,clip:{x:390,y:60,width:1010,height:660}})}
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
