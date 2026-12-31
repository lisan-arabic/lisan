import {open} from './lib.mjs';
const [,,file,out,cars='0',col='0',views='0,2']=process.argv;
const {b,p,er}=await open(file,JSON.stringify({gq:3,own:[0,1,2,3,4,5],pts:99999,color:+col}),{width:1400,height:760});
await p.addStyleTag({content:'#menu,#logo,#quickPaint,#showTools{opacity:0!important}'});
await p.evaluate(()=>{document.querySelector('#zoomCar').click();document.querySelector('#autoCar').click()});
for(const c of cars.split(',').map(Number)){await p.evaluate(c=>{let n=0;while(__g.S.car!==c&&n++<8)document.querySelector('#cx').click()},c);
for(let v=0,n=0;v<4;v++){if(views.split(',').includes(String(v))){await p.evaluate(()=>{for(let i=0;i<3;i++)__g.step(1/60)});await p.screenshot({path:`${out}_${c}${v}.png`,clip:{x:390,y:60,width:1010,height:660}})}await p.evaluate(()=>document.querySelector('#preset').click())}}
console.log(er);await b.close();
