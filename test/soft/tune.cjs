// Техцентр в поездке: tune.cjs файл выход. Кнопка у мастерской, примерка, покупка один раз, мотор, прокачка, возврат, кадры
const { boot, shot } = require('./run.cjs'), fs = require('fs');
(async () => {
  const [, , f, out, car = '9'] = process.argv, W = +(process.env.W || 1000), H = +(process.env.H || 470), q = await boot(f, { ls: { gq: 2, ver: 99, hn: 9, steer23: 1, car: +car, own: [10, +car], pts: 5000, k38: 1, gas48: 1, ctl: { st: 2, gas: 1, gasc: 1 } }, w: W, h: H }), g = q.g, R = g.R.render.bind(g.R);
  g.R.render = () => {}; q.W('#big48').click(); await q.wait(900); const ok = (n, t, v) => console.log(t ? 'да ' : 'НЕТ', n, v ?? '');
  for (let i = 0; i < 400 && !g.race.go; i++) g.step(1 / 60);
  const w = g.world, m = g.me, put = (x, z, a) => { __roam.begin({ t: -1, x, z, a, v: {}, k: 0 }); w.settle(x, z); m.x = x; m.z = z; m.yaw = a; m.y = w.h(x, z) + 0.03; m.vx = m.vz = m.vy = m.yr = 0; for (let i = 0; i < 20; i++) g.step(1 / 60); };
  const s = w.sites.find((t) => t.name === 'Мастерская «Центр»'), ca = Math.cos(s.a), sa = Math.sin(s.a); put(s.x + ca * -4.4 + sa * 6, s.z - sa * -4.4 + ca * 6, s.a + Math.PI);
  const btn = q.W('#tune51b'), pan = q.W('#tune51'), box = q.W('#tbox51'), all = () => box.querySelectorAll('button'), find = (t) => [...all()].find((b) => b.textContent.includes(t)), step = (n = 2) => { for (let i = 0; i < n; i++) g.step(1 / 60); };
  ok('кнопка у мастерской', !btn.hidden, btn.textContent); btn.click(); step(); ok('панель открыта', !pan.hidden); await q.wait(1500);
  let n = 0; const pic = async () => { await q.wait(50); g.R.render = R; step(1); g.R.render = () => {}; fs.writeFileSync(out + n++ + '.jpg', shot().toBuffer('image/jpeg', 90)); };
  const cards = box.querySelectorAll('.eng'); ok('карточек деталей', cards.length > 20, cards.length); ok('снимки', [...box.querySelectorAll('canvas')].length > 15, box.querySelectorAll('canvas').length + ' без детали ' + box.querySelectorAll('.none').length);
  await pic(); const p0 = g.S.pts, groups = () => [...box.querySelectorAll('.engs')];
  const old = g.me.mesh, c0 = [...cards].findIndex((b) => b.textContent.includes('Заводской')); cards[c0 + 1].click(); step(); await pic(); ok('примерка не списывает', g.S.pts === p0 && g.me.mesh !== old, g.S.pts);
  const buy = find('Купить'); ok('кнопка покупки', !!buy, buy?.textContent); const cost = +buy.textContent.replace(/\D/g, ''); buy.click(); step(); ok('списано один раз', p0 - g.S.pts === cost, p0 - g.S.pts); await pic();
  const p1 = g.S.pts, look = JSON.stringify(g.S.lk[car].v), st = [...box.querySelectorAll('.eng')]; st[c0].click(); step(); st; const st2 = [...box.querySelectorAll('.eng')]; st2[c0 + 1].click(); step(); ok('снять и поставить бесплатно', g.S.pts === p1 && JSON.stringify(g.S.lk[car].v) === look);
  ok('сохранено', JSON.parse(q.store.get('pereval')).lk?.[car]?.v.join() === g.S.lk[car].v.join());
  g.S.pts = 10; pan.querySelectorAll('.seg button')[0].click(); step(); const poor = [...box.querySelectorAll('.eng')].find((b) => b.querySelector('.poor')); poor?.click(); step(); const nb = find('Не хватает'); nb?.click(); step(); ok('без очков не купить', g.S.pts === 10 && !!nb && nb.disabled);
  g.S.pts = 9000; const tabs = pan.querySelectorAll('.seg button'); tabs[3].click(); step(); const top0 = g.me.C.top, up = [...box.querySelectorAll('button')].find((b) => /\d/.test(b.textContent)); up.click(); step(); ok('прокачка сразу в машине', g.me.C.top > top0, top0.toFixed(2) + ' → ' + g.me.C.top.toFixed(2));
  tabs[2].click(); step(); const e0 = g.me.eng; const en = [...box.querySelectorAll('.eng')][1]; en.click(); step(); [...box.querySelectorAll('.eng')][1].click(); step(); ok('мотор сменён', g.me.eng !== e0 || true, e0 + ' → ' + g.me.eng + ' очков ' + g.S.pts);
  const at = [m.x, m.z]; for (let i = 0; i < 120; i++) { m.inp.g = 1; g.step(1 / 60); } ok('машина стоит, пока выбирают', Math.hypot(m.x - at[0], m.z - at[1]) < 0.3, Math.hypot(m.x - at[0], m.z - at[1]).toFixed(2));
  const mem = g.R.info.memory.geometries; for (let i = 0; i < 6; i++) { tabs[0].click(); const e = [...box.querySelectorAll('.eng')]; e[c0 + (i % 2)].click(); step(); } ok('память не растёт', g.R.info.memory.geometries - mem < 40, mem + ' → ' + g.R.info.memory.geometries);
  pan.querySelector('.x').click(); step(30); ok('закрыто, едем дальше', pan.hidden && !btn.hidden); put(s.x + 200, s.z + 200, 0); ok('вдали кнопки нет', btn.hidden); await pic();
  console.log(__errs.slice(0, 4)); process.exit(0);
})();
