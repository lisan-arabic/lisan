import {open} from './lib.mjs';import fs from 'fs';
const [,,F,D='/tmp/s35r']=process.argv;fs.mkdirSync(D,{recursive:true});
const {b,p,er}=await open(F,JSON.stringify({gq:3,ver:99,hn:9,steer23:1,own:[0,10],car:10,color:0,ctl:{st:2}}),{width:1920,height:1080},{deviceScaleFactor:1});
await p.addStyleTag({content:'#hud{visibility:hidden!important}'});
await p.evaluate(()=>{const g=__g,R=g.R;g.rr=R.render.bind(R);window.V=null;R.render=(s,k)=>{const C=g.race&&g.me.mesh;if(V&&C&&k.isPerspectiveCamera&&!window.SK){C.updateMatrixWorld();const P=C.position.constructor;k.fov=V[6]||34;k.clearViewOffset();k.position.copy(new P(V[0],V[1],V[2]).applyMatrix4(C.matrixWorld));k.up.set(0,1,0);k.lookAt(new P(V[3],V[4],V[5]).applyMatrix4(C.matrixWorld));k.updateProjectionMatrix();k.updateMatrixWorld()}return g.rr(s,k)}});
for(const [n,tr,wx,sec,fr,V,view] of [['road_f34',0,0,null,.12,[3.5,1.15,5.0,0,.5,.1,32],0],['road_r34',0,3,null,.3,[3.4,1.35,-5.3,0,.55,0,32],0],['road_rain',1,1,null,.2,[-3.6,1.0,4.9,0,.5,.1,32],0],['road_night',0,6,150,.12,null,0],['road_cab',0,0,null,.12,null,1]]){
 await p.evaluate(([tr,wx,sec,fr,view])=>{window.V=null;const g=__g,R=g.R.render;g.R.render=(s,k)=>g.R.getRenderTarget()&&g.rr(s,k);g.offline({track:tr,gm:0,laps:1,wx});g.S.view=view;for(let i=0;i<1500&&!g.race.go;i++)g.step(1/60);g.me.place(Math.floor(g.me.world.M*fr),0);if(sec)g.race.t=sec;g.keys.add('g');for(let i=0;i<110;i++)g.step(1/60);g.R.render=R},[tr,wx,sec,fr,view]);
 await p.evaluate(v=>{window.V=v;__g.step(1/60)},V);await p.screenshot({path:`${D}/${n}.png`})}
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
