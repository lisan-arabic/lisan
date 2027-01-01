// чистые кадры игры под макеты: node bg.mjs список
const {open}=await import('/home/claude/p18/test/lib.mjs');
const S={ // имя: [машина, краска, вид краски, час, камера, цель, угол, поворот машины]
 a1:[8,'#3b4046',1,9,[4.9,1.0,5.9],[-.42,.42,0],23.500], a2:[8,'#3b4046',1,10,[8.0,1.0,.4],[0,.44,0],27],
 b1:[10,'#0d2a4a',1,22,[3.0,.55,4.9],[.25,.55,.2],30], b2:[10,'#0d2a4a',1,22,[5.2,1.5,-5.4],[-.35,-.15,0],29],
 c1:[8,'#101214',0,19.4,[2.2,.72,4.0],[.95,.62,1.2],24], c2:[8,'#101214',0,7.2,[7.8,1.0,2.2],[0,.34,0],23], a3:[8,'#3b4046',1,9,[1.9,2.0,3.6],[0,.75,1.2],30], k1:[8,'#3b4046',1,20.2,[2.7,.75,4.6],[.35,.62,.6],22]};
const want=process.argv[2].split(',');
const {b,p,er}=await open('/home/claude/p18/dist/Pereval.html',JSON.stringify({gq:3,ver:99,own:[0,8,10],car:8,k38:1}),{width:1200,height:540},{deviceScaleFactor:2});
for(const k of want){const [car,col,kind,hour,pos,at,fov]=S[k];
await p.evaluate(([car,col,kind,hour,pos,at,fov])=>{const g=__g;window.__hour=hour;for(let i=0;i<14&&g.S.car!==car;i++)document.querySelector('#cx').click();__spray.clear(car);g.S.pt[car]={b:col,bk:kind};document.querySelector('#cx').click();document.querySelector('#cp').click();document.querySelectorAll('#app>*:not(canvas)').forEach(e=>e.style.visibility='hidden');
const R=g.R;g.rr=g.rr||R.render.bind(R);R.render=()=>{};for(let i=0;i<30;i++)g.step(1/30);__hall.bake.call();R.render=(s,c)=>{if(c.isPerspectiveCamera){c.clearViewOffset();c.position.set(...pos);c.fov=fov;c.lookAt(...at);c.updateProjectionMatrix();c.updateMatrixWorld()}g.rr(s,c)};const R2=R.render;R.render=g.rr;__hall.bake();R.render=R2;g.step(1/60)},[car,col,kind,hour,pos,at,fov]);
await p.waitForTimeout(300);await p.screenshot({path:`/home/claude/ui/bg/${k}.png`});}
console.log(er.filter(e=>!/resource|ERR_/.test(e)).slice(0,3));await b.close();
