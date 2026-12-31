import {open} from './lib.mjs';
const [,,file,tiers='1,2,3',tr='0,3,4']=process.argv;
for(const q of tiers.split(',')){const {b,p,er}=await open(file,`{"gq":${q}}`,{width:800,height:360},{hasTouch:true,isMobile:true,deviceScaleFactor:2.5});
for(const t of tr.split(',').map(Number))console.log('gq'+q,'t'+t,JSON.stringify(await p.evaluate(t=>{const g=__g,R=g.R;g.rr=g.rr||R.render.bind(R);R.render=()=>{};const T0=performance.now();g.offline({track:t,gm:0,laps:1,wx:0});const load=performance.now()-T0;for(let i=0;i<400;i++)g.step(1/60);
 const a=performance.now();for(let i=0;i<600;i++)g.step(1/60);const cpu=(performance.now()-a)/600;
 const ps=[];R.render=(s,k)=>{g.rr(s,k);ps.push([k.isPerspectiveCamera?k.fov|0:'o',R.info.render.calls,R.info.render.triangles])};for(let i=0;i<4;i++)g.step(1/60);R.render=g.rr;
 let car=0,cm=0;g.me.mesh.traverse(o=>{if(o.isMesh){cm++;car+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3|0}});let bc=0,bm=0;g.bots[0].mesh.traverse(o=>{if(o.isMesh){bm++;bc+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3|0}});
 return{load:load|0,cpu:+cpu.toFixed(2),px:[R.domElement.width,R.domElement.height],ps,car,cm,bc,bm,geo:R.info.memory}},t)));
if(er.length)console.log('ERR',er);await b.close()}
