import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],'{"gq":3,"ver":99,"car":0,"color":0,"lk":{"0":{"v":[0,0,0,0,2],"o":{}}}}',{width:1100,height:1100});
await p.addStyleTag({content:'#app>*:not(canvas){visibility:hidden!important}'});
await p.evaluate(()=>document.querySelector('#gar').click());
for(const [name,v] of [['k',0],['w',1]]){await p.evaluate(v=>{const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.R.render=(s,c)=>{if(!s.children.some(o=>o.userData?.wheels))return;s.children.forEach(o=>{if(o.isMesh)o.visible=false;if(o.userData?.shade){o.userData.shade.visible=false;o.userData.glow.forEach(q=>q.visible=false)}});const C=s.fog.color.clone();C.setRGB(v,v,v);s.background=C;c.clearViewOffset();c.position.set(3.7,1.25,6.3);c.fov=40;c.aspect=1;c.lookAt(-0.05,0.95,0.3);c.updateProjectionMatrix();g.rr(s,c)};g.step(.001)},v);await p.waitForTimeout(100);await p.screenshot({path:`/tmp/car_${name}.png`})}
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
