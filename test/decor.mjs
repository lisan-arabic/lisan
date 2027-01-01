import {open} from './lib.mjs';
const tr=(process.argv[3]||'0').split(',').map(Number);
const {b,p,er}=await open(process.argv[2],'{"gq":1}',{width:914,height:411},{hasTouch:true,isMobile:true,deviceScaleFactor:1.3});let n=0;
for(const t of tr){console.log(t,JSON.stringify(await p.evaluate(t=>{const g=__g,R=g.R;g.rr=g.rr||R.render.bind(R);R.render=()=>{};g.offline({track:t,gm:0,laps:1,wx:0});for(let i=0;i<30;i++)g.step(1/60);let out;
 R.render=(s,k)=>{g.rr(s,k);if(k.isPerspectiveCamera)out=[R.info.render.calls,R.info.render.triangles]};g.step(1/60);return out},t)));
await p.screenshot({path:`/tmp/dc${n++}.png`});
await p.evaluate(()=>{const g=__g,R=g.R;R.render=(s,k)=>{if(k.isPerspectiveCamera&&s.children.length>5){const m=g.me.mesh.position,c=k.clone();c.position.set(m.x,m.y+2.2,m.z);const q=new m.constructor(0,0,1).applyQuaternion(g.me.mesh.quaternion);const side=new m.constructor(q.z,0,-q.x);c.lookAt(m.x+side.x*9+q.x*7,m.y+1.2,m.z+side.z*9+q.z*7);g.me.mesh.visible=false;c.updateMatrixWorld();g.rr(s,c);g.me.mesh.visible=true}else g.rr(s,k)};g.step(1/60);});
await p.screenshot({path:`/tmp/dd${n-1}.png`})}
console.log('ERR',er);await b.close()
