const { boot, shot } = require('./run.cjs');
(async()=>{const [,,f]=process.argv;const q=await boot(f,{ls:{gq:1,ver:99,hn:9,steer23:1,car:10,own:[10],k38:1,gas48:1,ctl:{st:2,gas:1,gasc:1}},w:960,h:440}),g=q.g;const R=g.R.render.bind(g.R);g.R.render=()=>{};q.W('#big48').click();await q.wait(900);for(let i=0;i<200&&!g.race.go;i++)g.step(1/60);
const W=g.world,T={};const M=W.mat;const nm=new Map([[M.ground,'земля'],[M.road,'дорога'],[M.roadFar,'дальние дороги'],[M.water,'вода'],[M.tree[1],'деревья'],[M.rock[1],'камни'],[M.house,'дома'],[M.steel,'металл'],[M.glow,'свет']]);
const old=new Map();const A=[];g.R.render=R;
const hook=(o)=>{o.onAfterRender=function(r,s,c){const e=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count,n=(Math.min(e,o.geometry.drawRange.count)/3)*(o.isInstancedMesh?o.count:1);const k=(nm.get(o.material)||(o.parent&&W.group===o.parent?'мир':'прочее'))+(o.isInstancedMesh?'':'');T[k]=(T[k]||0)+n;T['#'+k]=(T['#'+k]||0)+1;};};
let sc=W.group;while(sc.parent)sc=sc.parent;sc.traverse(o=>o.isMesh&&hook(o));g.step(1/60);console.log(T);process.exit(0)})()
