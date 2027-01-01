const {open}=await import('/home/claude/p18/test/lib.mjs');
const L=[['r0',0,0,.3],['r1',1,0,.35],['r2',2,0,.3],['r3',3,0,.3],['r4',4,0,.3],['r5',5,0,.3]];
const car=+(process.argv[2]||8);
const {b,p,er}=await open('/home/claude/p18/dist/Pereval.html',JSON.stringify({gq:3,ver:99,hn:9,steer23:1,own:[0,8,10],car,k38:1,pt:{8:{b:'#3b4046',bk:1}},ctl:{st:2}}),{width:1200,height:540},{deviceScaleFactor:2});
await p.evaluate(()=>{document.querySelectorAll('#app>*:not(canvas)').forEach(e=>e.style.opacity=0)});
for(const [n,tr,wx,fr] of L){
 await p.evaluate(([tr,wx,fr])=>{const g=__g,R=g.R;g.rr=g.rr||R.render.bind(R);R.render=()=>{};g.offline({track:tr,gm:0,laps:1,wx});g.S.view=0;for(let i=0;i<1500&&!g.race.go;i++)g.step(1/60);g.me.place(Math.floor(g.me.world.M*fr),0);g.keys.add('g');for(let i=0;i<110;i++)g.step(1/60);R.render=g.rr;g.step(1/60)},[tr,wx,fr]);
 await p.screenshot({path:`bg/${n}.png`});
 // обложка региона: камера выше и сбоку
 await p.evaluate(()=>{const g=__g,R=g.R,C=g.me.mesh;R.render=(s,k)=>{if(k.isPerspectiveCamera&&!R.getRenderTarget()){C.updateMatrixWorld();const P=C.position.constructor;k.fov=42;k.clearViewOffset();k.position.copy(new P(-4.2,1.9,7.5).applyMatrix4(C.matrixWorld));k.up.set(0,1,0);k.lookAt(new P(.6,1.5,0).applyMatrix4(C.matrixWorld));k.updateProjectionMatrix();k.updateMatrixWorld()}g.rr(s,k)};g.step(1/60);R.render=g.rr});
 await p.screenshot({path:`bg/${n}c.png`});}
console.log(er.filter(e=>!/resource|ERR_/.test(e)).slice(0,3));await b.close();
