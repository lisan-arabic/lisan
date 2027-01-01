const { boot, shot } = require('./run.cjs'), fs=require('fs');
(async () => { const [, , f, w, h, out, ...sp] = process.argv; let t=performance.now(); const q = await boot(f, { ls: { gq: 2, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1, ctl: { st: 2, gas: 1, gasc: 1 } }, w: +w, h: +h }), g = q.g; const R = g.R.render.bind(g.R); g.R.render = () => {}; console.log('загрузка',(performance.now()-t|0));
 t=performance.now(); q.W('#big48').click(); await q.wait(900); console.log('мир',(performance.now()-t|0), g.world?.T.name, __errs.slice(0,3));
 const W=g.world; console.log('узлов',W.nodes.size,'секторов',W.sectors.size,'стартX',g.me.x|0,g.me.z|0,'y',g.me.y.toFixed(2));
 for (let i = 0; i < 400 && !g.race.go; i++) g.step(1 / 60);
 const views = sp.length? sp.map(s=>s.split(',').map(Number)) : [[g.me.x,g.me.z,g.me.yaw]];
 let n=0; for (const [x,z,a] of views){ Roam_(x,z,a); g.R.render = R; g.step(1/60); g.R.render=()=>{}; const c=shot(); fs.writeFileSync(out+(n++)+'.jpg', c.toBuffer('image/jpeg',90)); console.log(n-1, g.me.x|0,g.me.z|0,g.me.y.toFixed(1), JSON.stringify(g.R.info.render)); }
 function Roam_(x,z,a){ __roam.begin({t:-1,x,z,a:a||0,v:{},k:0}); for(let i=0;i<30;i++) g.step(1/60); }
 console.log(__errs.slice(0,5)); process.exit(0); })();
