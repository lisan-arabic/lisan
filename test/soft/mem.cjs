// Память: пять раз туда-обратно между островом и регионами, потом без фонового потока
const { boot } = require('./run.cjs');
(async () => { const q = await boot(process.argv[2], { ls: { gq: 1, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1 }, w: 800, h: 370 }), g = q.g, W = q.W; const R = g.R.render.bind(g.R); if (process.argv[3] === 'без потока') globalThis.Worker = class { constructor() { throw Error('нет'); } };
  const go = async (b) => { W(b).click(); await q.wait(500); for (let i = 0; i < 120; i++) { g.step(1 / 60); i % 10 || await new Promise((r) => setImmediate(r)); } };
  if (process.argv[3] === 'без потока') { await go('#big48'); const w = g.world; let worst = 0; g.R.render = () => {}; for (let i = 0; i < 900; i++) { g.me.x += 0.9; const t = performance.now(); w.lod({ x: g.me.x, z: g.me.z }, null); worst = Math.max(worst, performance.now() - t); } console.log('без фонового потока: худший кадр подгрузки', worst.toFixed(1), 'мс, плиток', w.nodes.size); }
  else for (let i = 0; i < 4; i++) { await go('#big48'); const a = g.R.info.memory; console.log('остров', i, 'геометрий', a.geometries, 'текстур', a.textures); await go('#tour27'); console.log('  регион: геометрий', a.geometries, 'текстур', a.textures, 'программ', g.R.info.programs.length); }
  console.log(__errs.slice(0, 3)); process.exit(0); })();
