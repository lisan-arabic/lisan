// Смены, выплаты, разговор без модели и с подставной моделью. node npc.cjs файл папка
const { boot, shot } = require('./run.cjs'), fs = require('fs');
(async () => {
  const [, , f, out] = process.argv, old = { q21: 1, gq: 1, ver: 99, hn: 9, steer23: 1, car: 10, own: [10], k38: 1, gas48: 1, pts: 1000, fuel43: true, traffic44: true, work53: { paid: 110, count: 1, jobs: { s: 110 } }, folk53: [], eco53: 'x', ctl: { st: 2, gas: 1, gasc: 1 } };
  const q = await boot(f, { ls: old, w: 900, h: 420 }), g = q.g; g.R.render = () => {}; g.S.wx = 0; q.W('#big48').click(); await q.wait(700); for (let i = 0; i < 300 && !g.race.go; i++) g.step(1 / 60);
  const W = g.world, m = g.me, { City53: C, Say53: Y, Mind53: M, Shifts53: S } = __npc, H = g.S; let fails = 0; const ok = (n, t, v) => { t || fails++; console.log(t ? 'да ' : 'НЕТ', n, v ?? ''); };
  m.step = () => {}; const real = Date.now; let shift = 0; Date.now = () => real() + shift;
  const run = (n = 20) => { for (let i = 0; i < n; i++) g.step(1 / 60); }, put = (x, z) => { __roam.begin({ t: -1, x, z, a: 0, v: {}, k: 0 }); W.settle(x, z); Object.assign(m, { x, z, y: W.h(x, z) + 0.03, vx: 0, vz: 0, vf: 0 }); run(24); };
  const box = () => S.view, B = (t) => box().querySelectorAll('button').find((b) => b.textContent.startsWith(t)), tap = (t) => { const b = B(t); b && b.onclick?.({ target: b }); return !!b; }, P = () => H.pts;
  ok('старое сохранение принято', P() === 1000 && H.work53.jobs.s === 110 && H.work53.done && !Array.isArray(H.folk53) && H.eco53.v === 1);
  const pour = (n) => { const b = B('Держать'); b.onpointerdown(); return new Promise((r) => { const t = setInterval(() => { if (parseFloat(box().querySelector('.big53').textContent) >= n) { clearInterval(t); b.onpointerup(); r(); } }, 5); }); };
  // ---------- шесть ролей: правильные ответы, одна выплата, повторные нажатия не платят
  const roles = { s: 'Продавец', f: 'Заправщик', g: 'Механик', w: 'Мойщик', v: 'Курьер', o: 'Инспектор' };
  for (const k in roles) {
    const q0 = W.stops.find((s) => s.kind === k && (k !== 'f' && k !== 'g' || /Центр/.test(s.n))); put(q0.x, q0.z); run(30);
    S.list(); ok(roles[k] + ': вакансия есть', box().textContent.includes(roles[k])); S.hire(q0); const a = S.active; ok(roles[k] + ': принят', a?.base === q0); const p0 = P(), n0 = H.work53.count, tot = C.total();
    tap(k === 'o' ? 'Начать' : k === 'v' ? 'Получить' : 'Принять');
    if (k === 'v' || k === 'o') { ok(roles[k] + ': вдали от цели не платят', !B('Передать') && !B('Отметить'), a.point.n); put(a.point.x, a.point.z); S.active || ok('смена не потеряна', 0); (q.W('#jobs53').querySelectorAll('button')[0]).onclick(); const b = B(k === 'o' ? 'Отметить' : 'Передать'); ok(roles[k] + ': у цели кнопка есть', !!b); b?.onclick(); b?.onclick(); b?.onclick(); }
    else for (let i = 0; i < 12 && a.stage === 'task'; i++) {
      const st = a.steps[a.index], idx = a.index;
      if (!st.act) { if (!a._w) { a._w = 1; const w = st[2]; B(w).onclick(); ok(roles[k] + ': ошибка не платит', P() === p0 && a.errors === 1 && a.index === idx); } const b = B(a.correct); b.onclick(); b.onclick(); b.onclick(); ok(roles[k] + ': двойное нажатие не пропускает шаг', a.index <= idx + 1, a.index); }
      else if (st.act === 'shelf') { tap('Готово'); ok('пустой набор не проходит', a.index === idx); for (const x of st.want) tap(x); tap('Готово'); }
      else if (st.act === 'pour') { await pour(st.n - 6); tap('Готово'); ok('недолив не проходит', a.index === idx && a.stage === 'task'); await pour(st.n); const v = box().querySelector('.big53').textContent; tap('Готово'); ok('налил нужное', a.stage === 'paid', v); }
      else if (st.act === 'bolts') { tap('болт 2'); ok('болт не по порядку', a.errors > 1 && a.index === idx); for (const n of [1, 4, 2, 5, 3]) ok('болт ' + n, tap('болт ' + n)); }
      else if (st.act === 'wash') for (const x of [...st.dirt]) tap(x);
    }
    const inc = P() - p0; ok(roles[k] + ': заплатили один раз', inc > 0 && H.work53.count === n0 + 1 && a.stage === 'paid', '+' + inc + ' ₽, ' + (H.work53.done[k] || 0)); ok(roles[k] + ': деньги из кассы города', Math.abs(C.total() + inc - tot) < 1, `${tot} → ${C.total()}`);
    // уволиться и сразу наняться: новый клиент только после перерыва
    const p1 = P(); tap('Сменить'); put(q0.x, q0.z); S.hire(q0); ok(roles[k] + ': перерыв не обойти', !B('Принять') && !B('Получить') && !B('Начать')); shift += 7000; S.active && (q.W('#jobs53').querySelectorAll('button')[0]).onclick(); tap(k === 'o' ? 'Начать' : k === 'v' ? 'Получить' : 'Принять'); tap('Закончить смену'); ok(roles[k] + ': отмена без денег', P() === p1 && !S.active && !I33()); run(20);
  }
  function I33() { return g.race.goal33?.work53; }
  // заказ такси и смена вместе не идут
  { const q0 = W.stops.find((s) => s.kind === 's'); put(q0.x, q0.z); S.hire(q0); W.cab51.offer = W.cab51.queue[0]; W.cab51.jobClick(); ok('во время смены такси не берётся', !W.cab51.myJob); S.hide(); H.job = { id: 1 }; run(20); ok('заказ закрывает смену', !S.active); H.job = null; }
  S.list(); tap('Жизнь города'); ok('экран города', /кофейня/i.test(box().textContent) && /₽/.test(box().textContent), box().textContent.slice(0, 160)); S.hide();
  // ---------- разговор без модели
  put(2240, -4602); for (let i = 0; i < 60; i++) g.step(1 / 60); const F = W.folk;
  const near = () => F.list.filter((a) => a.on && a.res && !a.path).sort((x, y) => Math.hypot(x.x - m.x, x.z - m.z) - Math.hypot(y.x - m.x, y.z - m.z))[0];
  const meet = () => { const a = near(); const i = W.c.road(a.x, a.z).i, sd = a.sd ? 1 : -1; Object.assign(m, { x: a.x + W.c.tz[i] * sd * 7, z: a.z - W.c.tx[i] * sd * 7 }); run(20); const t = M.candidates(W, m).find((v) => v.obj === a); M.open(t); return t; };
  let t = meet(); ok('собеседник открыт', S.page === 'talk' && M.talking?.obj === t.obj, box().querySelector('strong').textContent);
  const say = async (x) => { const i = box().querySelector('input'); i.value = x; box().querySelector('form').onsubmit({ preventDefault() {} }); await q.wait(5); return [...box().querySelectorAll('.npc')].pop()?.textContent; };
  const talk = ['Привет!', 'Ассаляму алейкум', 'Как тебя зовут?', 'Меня зовут Джабраил', 'Как меня зовут?', 'Как дела?', 'Кем ты работаешь?', 'Сколько зарабатываешь?', 'Сколько стоит кофе?', 'Ты куда идёшь?', 'Что нового?', 'Какая погода?', 'Расскажи шутку', 'Нравится моя машина?', 'Есть работа?', 'Где ближайшая пекарня?', 'Покажи заправку', 'Хочу пить чай', 'Почему небо синее?', 'абракадабра', 'Спасибо', 'Ты бот?', 'Нет, я передумал, не хочу туда идти', 'Пока!'];
  for (const x of talk) console.log('   ', x, '→', await say(x));
  ok('имя запомнил', C.mem(t.res.id).n === 'Джабраил' && JSON.parse(q.store.get('pereval')) && 1);
  await say('Покажи заправку'); ok('маршрут поставлен', g.race.goal33?.npc53 && /Заправка/.test(g.race.goal33.n), g.race.goal33?.n); await say('Не надо, отмена'); ok('отмена снимает маршрут', !g.race.goal33);
  // ---------- идёт следом через улицы
  await say('Пойдём со мной'); ok('идёт следом', t.obj.ai53 === 'follow'); S.hide(); { const a = t.obj, d0 = Math.hypot(a.x - m.x, a.z - m.z); let cross = 0; put(m.x - 60, -4602); for (let i = 0; i < 60 * 130; i++) { shift += 1000 / 60; F.step(1 / 60, m); W.flow(1 / 60, m); cross += !!a.cross; } const d1 = Math.hypot(a.x - m.x, a.z - m.z); ok('догнал игрока', a.on && a.res === t.res && d1 < 16, `${d0.toFixed(0)} → ${d1.toFixed(0)} м, по зебре ${cross}`); a.ai53 = null; }
  // ---------- смена персонажа и ушедший собеседник
  t = meet(); await say('Привет'); { const a = t.obj, r0 = a.res; F.release(a); a.on = 0; a.birth53++; run(20); ok('ушёл: окно закрыто', S.page !== 'talk' && !M.talking); }
  let calls = 0, mode = 'ok'; const fake = { createChatCompletion: async (o) => { calls++; fake.last = o; if (mode === 'slow') await q.wait(400); if (mode === 'bad') return { choices: [{ message: { content: 'hello' } }] }; return { choices: [{ message: { content: JSON.stringify({ action: mode === 'hack' ? 'follow' : 'chat', reply: 'Ответ модели про горы.' }) } }] }; } };
  M.test = fake; t = meet(); ok('ответ модели', /Ответ модели/.test((await say('Что думаешь о горах вокруг?'), await q.wait(20), [...box().querySelectorAll('.npc')].pop().textContent)), fake.last.messages[0].content.length + ' знаков: ' + fake.last.messages[0].content); ok('подсказка влезает в сервер', fake.last.messages[0].content.length <= 4500);
  const c0 = calls; await say('Сколько стоит хлеб?'); ok('в режиме ИИ цены переданы в контексте модели', calls === c0+1 && fake.last.messages[0].content.includes('Цены по состоянию города')); mode = 'bad'; await say('Расскажи что-нибудь интересное?'); await q.wait(20); ok('плохой ответ модели не подменяется заготовкой', /не удалось|некорректный|json|Unexpected|JSON/i.test(box().textContent) && !/hello.*Ответ модели/.test(box().textContent));
  mode = 'slow'; { const lines = box().querySelectorAll('.npc').length; say('Какой сегодня день интересный?'); await q.wait(30); const a = t.obj; F.release(a); a.on = 0; a.birth53++; await q.wait(600); ok('ушедший не отвечает', S.page !== 'talk' || box().querySelectorAll('.npc').length === lines); run(20); ok('окно закрылось', S.page !== 'talk'); }
  mode = 'slow'; t = meet(); say('Расскажи о себе подробнее друг'); await q.wait(20); const r2 = near(); S.hide(); M.open(t); const prior=box().querySelectorAll('.npc').length; await q.wait(500); ok('старый ответ не попал в новое окно', box().querySelectorAll('.npc').length===prior); M.test = null; S.hide();
  // ---------- докачка модели кусками
  { const store = new Map(), SIZE = 1107409472; let got = [], fail = 3; class Big { constructor(p) { this.size = p.reduce((a, b) => a + (b.size ?? b.length), 0); } } const B0 = globalThis.Blob; globalThis.Blob = Big; const R0 = globalThis.Response; globalThis.Response = class { constructor(b) { this.b = b; } async blob() { return this.b; } };
    globalThis.caches = { open: async () => ({ match: async (k) => store.get(k), put: async (k, r) => void store.set(k, r) }), has: async () => true, delete: async () => true };
    globalThis.fetch = async (u, o) => { const [a, b] = /bytes=(\d+)-(\d+)/.exec(o.headers.Range).slice(1).map(Number); got.push(a); if (got.length === fail) throw Error('обрыв'); let d = 0; return { status: 206, ok: true, body: { getReader: () => ({ read: async () => (d++ ? { done: true } : { value: { length: b - a + 1 }, done: false }) }) } }; };
    let e1 = ''; try { await M.model(() => {}); } catch (e) { e1 = e.message; } const had = got.length - 1; got = []; fail = 0; let pr = ''; const b = await M.model((s) => (pr = s)); ok('докачка с места обрыва', e1 === 'обрыв' && b.size === SIZE && got[0] === 67108864 * had && got.length === 17 - had, `${had} + ${got.length} кусков, ${pr}`); got = []; await M.model(() => {}); ok('второй раз не качает', !got.length); globalThis.Blob = B0; globalThis.Response = R0; }
  if (out) { S.list(); }
  console.log('ошибки', fails, __errs.slice(0, 5)); process.exit(0);
})().catch((e) => { console.error('СБОЙ', e); process.exit(1); });
