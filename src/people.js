// ---------- 53: жители Большого края. Имена, работа, нужды, деньги и память.
// Деньги ходят по кругу: житель платит лавке, лавка платит зарплату и складу, склад и город платят своим людям.
// Сумма в игре не меняется сама по себе (проверка test/soft/folk.cjs), кроме денег, которые приносит или уносит игрок.
const City53 = (() => {
  // порядок первых двенадцати тот же, что у вывесок TOWN_SIGNS
  const SHOP = [
    ["КОФЕ", "кофейня", "в кофейню", "в кофейне", "кофе", 18, "Бариста", /кофе|кафе/],
    ["ПЕКАРНЯ", "пекарня", "в пекарню", "в пекарне", "хлеб", 25, "Пекарь", /пекарн|хлеб|булк|выпечк|поесть|покушать|перекус|голод/],
    ["АПТЕКА", "аптека", "в аптеку", "в аптеке", "витамины", 90, "Аптекарь", /аптек|лекарств|витамин/],
    ["ЦВЕТЫ", "цветочная лавка", "в цветочную лавку", "в цветочной лавке", "цветы", 120, "Флорист", /цвет(ы|оч)|букет/],
    ["КНИГИ", "книжный", "в книжный", "в книжном", "книгу", 80, "Продавец книг", /книг|книжн/],
    ["ПРОДУКТЫ", "продуктовый", "в продуктовый", "в продуктовом", "продукты", 70, "Продавец", /продукт|продовольств/],
    ["ОБУВЬ", "обувной", "в обувной", "в обувном", "ботинки", 240, "Сапожник", /обув|ботинк|кроссовк/],
    ["БАРБЕР", "барбершоп", "в барбершоп", "в барбершопе", "стрижку", 100, "Барбер", /барбер|стриж|стричь|парикмах/],
    ["ОПТИКА", "оптика", "в оптику", "в оптике", "очки", 200, "Оптик", /оптик|очки/],
    ["ЧАЙНАЯ", "чайная", "в чайную", "в чайной", "чай", 15, "Чайханщик", /чай(?![а-я])|чайн|чайхан|попить чаю/],
    ["СПОРТ", "спортивный", "в спортивный", "в спортивном", "мяч", 150, "Продавец спорттоваров", /спорт|мяч/],
    ["ИГРУШКИ", "магазин игрушек", "в магазин игрушек", "в магазине игрушек", "игрушку", 90, "Продавец игрушек", /игруш/],
  ];
  const WORK = { s: ["Продавец запчастей", "в автомагазине"], w: ["Мойщик", "на мойке"], f: ["Заправщик", "на заправке"], g: ["Механик", "в мастерской"], v: ["Диспетчер", "на доставке"], o: ["Инспектор маршрута", "на маршруте"] };
  const FREE = [["Курьер", "d"], ["Водитель фургона", "d"], ["Грузчик", "d"], ["Кладовщик", "d"], ["Учитель", "c"], ["Врач", "c"], ["Дворник", "c"], ["Строитель", "c"], ["Электрик", "c"]];
  const NAMES = "Адам,Иса,Зелим,Хасан,Аслан,Самир,Муса,Денис,Марат,Юсуф,Амир,Руслан,Артур,Ильяс,Рустам,Магомед,Ахмед,Ибрагим,Умар,Али,Халид,Сулейман,Шамиль,Ислам,Арби,Беслан,Казбек,Салман,Висхан,Анзор,Алихан,Заур,Джамал,Рашид,Карим,Олег,Сергей,Павел,Турпал,Якуб".split(",");
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233 + 4.1) * 43758.5453; return v - Math.floor(v); }, num = (v, d, a = 0, b = 1e7) => (Number.isFinite(+v) ? Lt(Math.round(+v), a, b) : d);
  // ---------- сохранение: H.eco53
  const old = H.eco53 && typeof H.eco53 === "object" ? H.eco53 : {}, eco = (H.eco53 = { v: 1, b: {}, r: [], d: num(old.d, 6000), c: num(old.c, 4000), g: num(old.g, 0, -1e7) });
  for (const id of [...SHOP.keys(), "s", "w", "f", "g"]) { const q = old.b?.[id]; eco.b[id] = Array.isArray(q) ? [num(q[0], 1500), num(q[1], 20, 0, 40), num(q[2], 0)] : [1500, 14 + Math.floor(rnd(String(id).charCodeAt(0), 3) * 22), 0]; }
  // Сохраняем только данные расписания, не объекты сетки и скелета.
  const loc = q => q && Number.isFinite(q.x) && Number.isFinite(q.z) && Math.abs(q.x)<16000 && Math.abs(q.z)<16000 ? {x:q.x,z:q.z} : null;
  const unit = (v,d) => typeof v === "number" && Number.isFinite(v) ? Lt(v,0,1) : d;
  const res = NAMES.map((name, i) => {
    const cop = !i, shop = !cop && i <= 24 ? (i - 1) % 12 : -1, free = FREE[(i * 4) % FREE.length], svc = i > 24 && i < 29 ? "swfg"[i - 25] : "";
    const state=old.people?.[i]||{},biz=cop ? "c" : svc || (shop < 0 ? free[1] : shop),raw=state.errand;
    const e=raw&&["work","eat","buy","service","rest","walk"].includes(raw.kind)&&(
      raw.kind==="work"?raw.id===biz:raw.kind==="eat"||raw.kind==="buy"?!!SHOP[raw.id]:raw.kind==="service"?["s","w","f","g"].includes(raw.id):raw.id===null)
      ? {kind:raw.kind,id:raw.id,sec:num(raw.sec,0,0,120),paid:num(raw.paid,0,0,1000)} : null;
    return { id: i, name, cop, seed: +(0.03 + rnd(i, 1) * 0.94).toFixed(4), job: cop ? "Патрульный" : svc ? WORK[svc][0] : shop < 0 ? free[0] : SHOP[shop][6], biz, cash: num(old.r?.[i], 300 + Math.floor(rnd(i, 2) * 700)), talk: rnd(i, 5), joke: rnd(i, 6) > 0.6, hunger: unit(state.hunger,rnd(i, 7)*.7), tired: unit(state.tired,rnd(i, 8)*.6), duty: unit(state.duty,rnd(i, 9)), alone: unit(state.alone,rnd(i, 10)), at: state.at==="in"&&e?"in":state.at==="free"?"free":"away", until: num(state.remaining,1+rnd(i,11)*40,0,600), errand:e, debt:num(state.debt,0,0,400), pos:loc(state.pos), exit:loc(state.exit), home:loc(state.home), workplace:loc(state.workplace), last:typeof state.last==="string"?state.last.slice(0,60):"" };
  });
  eco.r = res.map((r) => r.cash);
  const memo = (H.folk53 = H.folk53 && typeof H.folk53 === "object" && !Array.isArray(H.folk53) ? H.folk53 : {}); // память о разговорах: ключ жителя -> {t разговоров, r отношение, n имя игрока, l тема}
  const news = [], orders = new Map(), busyAt = new Map();
  let clock = 0, tick = 0, level = 60;
  for(const r of res)if(r.at==="in"&&r.errand?.kind==="work")busyAt.set(r.biz,(busyAt.get(r.biz)||0)+1);
  for(const id in eco.b){const o=old.orders?.[id];if(o&&num(o.n,0,0,40)>0)orders.set(id,{n:num(o.n,0,0,40),t:num(o.t,0,0,300)});}
  function snapshot(){
    eco.r=res.map(r=>r.cash);eco.orders=Object.fromEntries([...orders].map(([k,o])=>[k,{n:o.n,t:Math.max(0,o.t)}]));
    eco.people=res.map(r=>({at:r.at,remaining:Math.max(0,r.until-clock),errand:r.errand?{kind:r.errand.kind,id:r.errand.id,sec:r.errand.sec||0,paid:r.errand.paid||0}:null,
      hunger:r.hunger,tired:r.tired,duty:r.duty,alone:r.alone,debt:r.debt,last:r.last,pos:loc(r.body||r.pos),exit:loc(r.exit),home:loc(r.home),workplace:loc(r.workplace)}));
  }
  const biz = (id) => eco.b[id], known = (id) => id in eco.b;
  const label = (id, k = 1) => (SHOP[id] ? SHOP[id][k] : { s: ["", "автомагазин", "в автомагазин", "в автомагазине"], w: ["", "мойка", "на мойку", "на мойке"], f: ["", "заправка", "на заправку", "на заправке"], g: ["", "мастерская", "в мастерскую", "в мастерской"], d: ["", "склад", "на склад", "на складе"], c: ["", "город", "по городу", "в городе"] }[id][k]);
  const tell = (text, id) => { news.unshift({ text, id, at: clock }); news.length > 12 && news.pop(); };
  // цена зависит от запаса: мало товара, дороже до четверти, полный склад, дешевле
  const price = (id) => Math.max(1, Math.round(SHOP[id][5] * (1.25 - 0.4 * (biz(id)[1] / 40))));
  const need = (id) => known(id) && biz(id)[1] < 9;
  function buy(r, id, quoted) {
    const b = biz(id), p = Number.isSafeInteger(quoted)&&quoted>0 ? quoted : price(id);
    if (b[1] < 1 || r.cash < p) return 0;
    const tax = Math.round(p * 0.1);
    r.cash -= p; b[0] += p - tax; eco.c += tax; b[1]--; b[2]++;
    return p;
  }
  // услуги для тех, у кого есть машина и деньги: запчасти, мойка, бензин, ремонт
  const SERVE = { s: ["запчасти", 130], w: ["мойку машины", 50], f: ["бензин", 75], g: ["ремонт", 140] };
  const service = (r, id) => { const p = SERVE[id][1], b = biz(id); if (r.cash < p * 2 || (id === "s" && b[1] < 1)) return 0; const tax = Math.round(p * 0.1); r.cash -= p; b[0] += p - tax; eco.c += tax; b[2]++; (id === "s" || id === "f") && b[1] > 0 && b[1]--; return p; };
  // касса полная, платят больше; касса пустая, меньше
  function wage(r, sec) {
    const due = Math.round(sec * 1.1 * Lt((known(r.biz) ? biz(r.biz)[0] / 1300 : eco[r.biz] / 3500), 0.45, 1.35)) + r.debt, from = known(r.biz) ? biz(r.biz)[0] : eco[r.biz], sum = Math.min(due, Math.max(0, from));
    known(r.biz) ? (biz(r.biz)[0] -= sum) : (eco[r.biz] -= sum);
    r.cash += sum; r.debt = Math.min(400, due - sum);
    r.debt > 20 && tell(label(r.biz, 3)[0].toUpperCase() + label(r.biz, 3).slice(1) + " задерживают зарплату", r.biz);
    return sum;
  }
  function restock(dt) {
    for (const id of Object.keys(eco.b)) {
      const b = biz(id), o = orders.get(id);
      if (o) { if ((o.t -= dt) <= 0) { orders.delete(id); b[1] = Math.min(40, b[1] + o.n); SHOP[id] && tell(label(id, 3)[0].toUpperCase() + label(id, 3).slice(1) + " разгрузили товар", id); } continue; }
      if (b[1] >= 11) continue;
      const n = 26, cost = Math.round((SHOP[id]?.[5] || 60) * 0.45 * n), part = Math.min(1, b[0] / cost), k = Math.floor(n * part);
      if (k < 4) continue;
      const sum = Math.round(cost * (k / n)); b[0] -= sum; eco.d += sum; orders.set(id, { n: k, t: 55 + rnd(clock, id === "s" ? 1 : 2) * 60 });
      SHOP[id] && b[1] < 4 && tell(label(id, 3)[0].toUpperCase() + label(id, 3).slice(1) + " почти пусто, ждут доставку", id);
    }
  }
  // излишки уходят людям: премии от лавок и склада, помощь города тем, у кого пусто
  function share() {
    const staff = (id) => res.filter((r) => r.biz === id);
    for (const r of res) if (r.cash > 1100) { const k = Math.round((r.cash - 1100) * 0.12); r.cash -= k; eco.c += k; } // налог с больших накоплений
    for (const id of [...Object.keys(eco.b), "d"]) {
      const have = id === "d" ? eco.d : biz(id)[0], top = id === "d" ? 4500 : 2200, l = staff(/^\d+$/.test(id) ? +id : id);
      if (have <= top) continue;
      if (!l.length) { const k = Math.floor((have - top) * 0.35); biz(id)[0] -= k; eco.c += k; continue; }
      const one = Math.floor(((have - top) * 0.35) / l.length); if (!one) continue;
      for (const r of l) r.cash += one; id === "d" ? (eco.d -= one * l.length) : (biz(id)[0] -= one * l.length);
      one > 60 && tell(label(id, 3)[0].toUpperCase() + label(id, 3).slice(1) + " выдали премию", id);
    }
    if (eco.c > 6000) { const one = Math.floor((eco.c - 6000) * 0.15 / res.length); eco.c -= one * res.length; for (const r of res) r.cash += one; one > 15 && tell("город раздал жителям надбавку", "c"); }
    const poor = res.filter((r) => r.cash < 60);
    for (const r of poor) if (eco.c > 800) { eco.c -= 90; r.cash += 90; }
    // бедная лавка получает поддержку из городской казны
    for (const id of Object.keys(eco.b)) if (biz(id)[0] < 350) { const k = Math.min(400, Math.floor(Math.max(0, eco.c - 1200) * 0.25)), v = Math.min(300, Math.floor(Math.max(0, eco.d - 3500) * 0.2)); eco.c -= k; eco.d -= v; biz(id)[0] += k + v; }
    if (eco.d > 5000 && eco.c < 3000) { const k = Math.floor((eco.d - 5000) * 0.3); eco.d -= k; eco.c += k; }
  }
  // ---------- чего житель хочет сейчас. near: лавки, до которых можно дойти пешком
  function choose(r, near) {
    const open = (ids) => ids.filter((id) => biz(id)[1] > 0 && r.cash >= price(id) && (!near || near.has(id))), pick = (l) => l[Math.floor(Math.random() * l.length)], dark = lampK > 0.5;
    const food = open([0, 1, 9, 5]), goods = open([2, 3, 4, 5, 6, 7, 8, 10, 11]), list = [["walk", null, 0.34 + Math.random() * 0.3]];
    r.cop || (list.push(["work", r.biz, (dark ? 0.5 : 1) * r.duty + Math.random() * 0.15]), list.push(["rest", null, r.tired * (dark ? 1.35 : 0.85)]));
    food.length && list.push(["eat", pick(food), r.hunger * 1.05]);
    goods.length && r.cash > 260 && list.push(["buy", pick(goods), 0.3 + Math.random() * 0.45 + Math.min(0.2, r.cash / 6000)]);
    const wheel = ["s", "w", "f", "g"].filter((id) => r.cash > SERVE[id][1] * 3);
    wheel.length && !r.cop && list.push(["service", pick(wheel), 0.2 + Math.random() * 0.45 + Math.min(0.25, r.cash / 5000)]);
    const best = list.sort((a, b) => b[2] - a[2])[0];
    return { kind: best[0], id: best[1] };
  }
  // дошёл: что из этого вышло и сколько времени займёт
  function arrive(r, e) {
    r.at = "in"; r.errand = e;
    if (e.kind === "work") { e.sec = 35 + Math.random() * 45; busyAt.set(r.biz, (busyAt.get(r.biz) || 0) + 1); }
    else if (e.kind === "eat" || e.kind === "buy") { e.sec = 8 + Math.random() * 14; e.paid = buy(r, e.id); e.kind === "eat" && e.paid && (r.hunger = 0); e.paid || (r.last = "пустая полка"); }
    else if (e.kind === "service") { e.sec = 12 + Math.random() * 18; e.paid = service(r, e.id); }
    else e.sec = 25 + Math.random() * 40;
    r.until = clock + e.sec;
  }
  function finish(r) {
    const e = r.errand;
    if (r.at === "in" && e) {
      if (e.kind === "work") { e.sum = wage(r, e.sec); r.duty = 0; r.tired = Math.min(1, r.tired + 0.3); busyAt.set(r.biz, Math.max(0, (busyAt.get(r.biz) || 1) - 1)); r.last = "смена, " + rub51(e.sum); }
      else if (e.paid) r.last = (SHOP[e.id]?.[4] || SERVE[e.id][0]) + " за " + rub51(e.paid);
      else if (e.kind === "rest") r.tired = 0;
    }
    r.errand = null; r.at = "free"; r.from = e?.id ?? null;
  }
  // раз в секунду, для всех, кого нет на улице рядом с игроком
  function step(dt, observer) {
    clock += dt; if ((tick += dt) < 1) return;
    const t = tick; tick = 0;
    for (const r of res) {
      r.hunger = Math.min(1, r.hunger + t / 190); r.duty = Math.min(1, r.duty + t / 150); r.tired = Math.min(1, r.tired + t / 420); r.alone = Math.min(1, r.alone + t / 160);
      if (r.body || clock < r.until) continue;
      if (r.at === "in") { finish(r); if(r.exit)r.pos={...r.exit}; }
      else if (r.pos && observer && Math.hypot(r.pos.x-observer.x,r.pos.z-observer.z)<130) continue; // участок видим: пусть дойдёт сам
      else if (r.at === "away") { arrive(r, r.errand || choose(r)); if(r.errand?.kind==="work"&&r.workplace)r.pos={...r.workplace}; if(r.errand?.kind==="rest"&&r.home)r.pos={...r.home}; }
      else { r.errand = choose(r); r.at = "away"; r.until = clock + 20 + Math.random() * 50; }
    }
    restock(t);
    if ((level -= t) < 0) { level = 60; share(); }
    snapshot();
  }
  const total = () => res.reduce((a, r) => a + r.cash, 0) + Object.values(eco.b).reduce((a, b) => a + b[0], 0) + eco.d + eco.c;
  // ---------- игрок: покупки идут лавке, зарплата из кассы, нехватку закрывает склад (eco.g считает деньги игрока)
  function sale(id, sum) { if (known(id)) { biz(id)[0] += sum; biz(id)[1] = Math.max(0, biz(id)[1] - 1); eco.g += sum; } }
  function payroll(id){const b=biz(id);return Math.max(0,b?b[0]-100:0)+Math.max(0,eco.d-500)+Math.max(0,eco.c-300);}
  function pay(id, sum) {
    if(!Number.isSafeInteger(sum)||sum<0||payroll(id)<sum)return 0;
    const b=biz(id),a=b?Math.min(sum,Math.max(0,b[0]-100)):0;
    const c=id==="c"?Math.min(sum-a,Math.max(0,eco.c-300)):Math.max(0,sum-a-Math.max(0,eco.d-500)),d=sum-a-c;
    if(b)b[0]-=a;eco.d-=d;eco.c-=c;eco.g-=sum;return sum;
  }
  const bonus = (id) => (known(id) && !(busyAt.get(id) > 0) ? 1.15 : 1);
  // ---------- память о разговорах
  const ok = (m) => m && typeof m === "object" && !Array.isArray(m);
  const mem = (key) => { if (!ok(memo[key])) { const k = Object.keys(memo); k.length > 70 && delete memo[k[0]]; memo[key] = { t: 0, r: 0 }; } const m = memo[key]; m.t = num(m.t, 0); m.r = num(m.r, 0, -5, 5); typeof m.n === "string" ? (m.n = m.n.slice(0, 20)) : delete m.n; typeof m.l === "string" ? (m.l = m.l.slice(0, 24)) : delete m.l; return m; };
  // сотрудники у остановок по всему краю: имя и внешность постоянные
  const crew = new Map();
  const staff = (q) => { const key = q.kind + Math.round(q.x) + "_" + Math.round(q.z); if (!crew.has(key)) { const h = Math.abs(Math.round(q.x * 7 + q.z * 13)); crew.set(key, { id: key, name: NAMES[1 + (h % 39)], job: WORK[q.kind]?.[0] || "Сотрудник", biz: q.kind, staff: 1, seed: +(0.03 + rnd(h % 997, 4) * 0.94).toFixed(4), joke: h % 3 === 0, cash: 500, hunger: 0.3, tired: 0.3, duty: 0, debt: 0, stop: q }); } return crew.get(key); };
  const guest = (name, job) => { const key = "g" + name + job; if (!crew.has(key)) crew.set(key, { id: key, name, job, biz: "c", staff: 1, seed: 0.5, cash: 200, hunger: 0.4, tired: 0.3, duty: 0, debt: 0 }); return crew.get(key); };
  const phase = () => { const d = Zn == 6 && I ? dayCycle(Math.max(0, I.t)) : null; return lampK > 0.5 ? "ночь" : d && d.n > 0.3 ? "вечер" : "день"; };
  return { SHOP, WORK, SERVE, res, eco, news, step, choose, arrive, finish, total, price, buy, wage, label, need, known, biz, sale, pay, payroll, snapshot, bonus, mem, staff, guest, phase, busyAt, orders, share, get clock() { return clock; } };
})();

// ---------- Дорожки для пешеходов: тротуары, углы перекрёстков и зебры городских улиц
class Paths53 {
  constructor(w) {
    this.w = w; const c = (this.c = w.c), J = new Map();
    c.roads.forEach((r, k) => { if (r.k !== 4) for (const [id, e] of [[r.ja, 0], [r.jb, 1]]) id >= 0 && (J.get(id) || J.set(id, []).get(id)).push([k, e]); });
    this.adj = new Map(); // узел -> [[узел, цена, вид]], узел = дорога*4 + конец*2 + сторона
    const link = (a, b, cost, kind) => { for (const [p, q] of [[a, b], [b, a]]) (this.adj.get(p) || this.adj.set(p, []).get(p)).push([q, cost, kind]); };
    c.roads.forEach((r, k) => { if (!w.isTown[k]) return; for (const sd of [0, 1]) link(k * 4 + sd, k * 4 + 2 + sd, r.len, "walk"); for (const e of [0, 1]) if ((e ? r.jb : r.ja) >= 0 && !(c.pf[this.idx(k, this.stopS(k, e))] & 1)) link(k * 4 + e * 2, k * 4 + e * 2 + 1, c.HW[r.k] * 2 + 9, "cross"); });
    // соседние улицы на перекрёстке по кругу: левый тротуар одной встречается с правым следующей
    for (const l of J.values()) {
      const arms = l.map(([k, e]) => { const r = c.roads[k], i = e ? r.i0 + r.n - 1 : r.i0, j = e ? i - 3 : i + 3, x = c.px[j] - c.px[i], z = c.pz[j] - c.pz[i]; return { k, e, a: Math.atan2(z, x) }; }).sort((p, q) => p.a - q.a);
      if (arms.length > 1) arms.forEach((p, n) => { const q = arms[(n + 1) % arms.length]; if (p !== q && w.isTown[p.k] && w.isTown[q.k]) { const A = p.k * 4 + p.e * 2 + (p.e ? 0 : 1), B = q.k * 4 + q.e * 2 + (q.e ? 1 : 0), u = this.at(A, 2), v = this.at(B, 2), d = Math.hypot(u[0] - v[0], u[1] - v[1]); d < 60 && link(A, B, d, "corner"); } });
    }
  }
  idx(k, s) { const c = this.c, r = c.roads[k]; let i = r.i0 + Lt(Math.floor((s / r.len) * (r.n - 1)), 0, r.n - 2); while (i < r.i0 + r.n - 2 && c.ps[i + 1] < s) i++; while (i > r.i0 && c.ps[i] > s) i--; return i; }
  // место зебры у конца улицы
  stopS(k, e) { const r = this.c.roads[k], id = e ? r.jb : r.ja, m = Math.min((id < 0 ? 1 : this.w.jhw[id] + 5), r.len * 0.45); return e ? r.len - m : m; }
  point(k, s, sd, off) { const c = this.c, i = this.idx(k, s), f = Lt((s - c.ps[i]) / (c.ps[i + 1] - c.ps[i] || 1), 0, 1), q = (c.HW[c.roads[k].k] + off) * (sd ? 1 : -1); return [Wt(c.px[i], c.px[i + 1], f) - c.tz[i] * q, Wt(c.pz[i], c.pz[i + 1], f) + c.tx[i] * q, i]; }
  at(n, off) { return this.point(n >> 2, this.stopS(n >> 2, (n >> 1) & 1), n & 1, off); }
  // угол: где сходятся линии двух тротуаров
  corner(a, b, off) {
    const c = this.c, A = this.at(a, off), B = this.at(b, off), ta = [c.tx[A[2]], c.tz[A[2]]], tb = [c.tx[B[2]], c.tz[B[2]]], det = ta[0] * tb[1] - ta[1] * tb[0];
    if (Math.abs(det) > 0.3) { const t = ((B[0] - A[0]) * tb[1] - (B[1] - A[1]) * tb[0]) / det, x = A[0] + ta[0] * t, z = A[1] + ta[1] * t; if (Math.hypot(x - A[0], z - A[1]) < 34 && Math.hypot(x - B[0], z - B[1]) < 34) return [[x, z], [B[0], B[1]]]; }
    return [[B[0], B[1]]];
  }
  // ближайшая точка тротуара
  snap(x, z, max = 26) { const c = this.c, q = c.road(x, z), i = q.i; if (i < 0 || q.d > max) return null; const k = c.pr[i]; if (!this.w.isTown[k]) return null; const s = Lt(c.ps[i] + (x - c.px[i]) * c.tx[i] + (z - c.pz[i]) * c.tz[i], this.stopS(k, 0), this.stopS(k, 1)); return { k, s, sd: (x - c.px[i]) * -c.tz[i] + (z - c.pz[i]) * c.tx[i] > 0 ? 1 : 0 }; }
  // маршрут от места на тротуаре до цели: список узлов, [] если цель на том же тротуаре, null если пути нет
  route(from, to, limit = 1400) {
    if (from.k === to.k && from.sd === to.sd) return [];
    const dist = new Map(), prev = new Map(), open = [], put = (n, d, p) => { if (d < (dist.get(n) ?? limit)) { dist.set(n, d); prev.set(n, p); open.push([d, n]); } };
    for (const e of [0, 1]) put(from.k * 4 + e * 2 + from.sd, Math.abs(from.s - this.stopS(from.k, e)), -1);
    const end = new Map([0, 1].map((e) => [to.k * 4 + e * 2 + to.sd, Math.abs(to.s - this.stopS(to.k, e))]));
    let best = null, top = limit;
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) open[i][0] < open[m][0] && (m = i);
      const [d, n] = open[m]; open[m] = open[open.length - 1]; open.pop();
      if (d > dist.get(n) || d >= top) continue;
      if (end.has(n) && d + end.get(n) < top) { top = d + end.get(n); best = n; }
      for (const [q, cost] of this.adj.get(n) || []) put(q, d + cost, n);
    }
    if (best === null) return null;
    const out = []; for (let n = best; n !== -1; n = prev.get(n)) out.unshift(n);
    return out;
  }
  kind(a, b) { return this.adj.get(a)?.find((q) => q[0] === b)?.[2]; }
}

// ---------- Жители на улице рядом с игроком
class Folk53 extends Walkers {
  constructor(w) {
    super(w, 6); // пассажир, 4 сотрудника и один водитель реакции
    this.driver59slot={k:this.n+5,on:0,driver59:true,active59:false,h:1};this.list.push(this.driver59slot);
    this.ways = new Paths53(w); this.doors = []; this.staff = []; this.crossers = []; this.tags = []; this.pairs = []; this.free = this.n;
    for (const r of City53.res) if(r.body){r.pos={x:r.body.x,z:r.body.z};r.body=null;r.at="away";r.until=City53.clock+15;}
    for (let i = 0; i < 3; i++) { const c = document.createElement("canvas"); c.width = 640; c.height = 132; const map = new Ln(c); map.colorSpace = Ye; const m = new Ls(new Is({ map, transparent: true, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 6; w.group.add(m); this.tags.push({ m, t: 0, who: null, text: "" }); }
  }
  // двери лавок по вывескам построенного квартала
  venues() {
    const t = this.w.town, l = t?.on ? t.signs53 : null;
    if (l === this.signRef && (l?.length || 0) === this.signN) return;
    this.signRef = l; this.signN = l?.length || 0; this.doors = [];
    for (const [x, z, n, nx, nz] of l || []) { if (!City53.SHOP[n]) continue; const X = x + nx * 0.7, Z = z + nz * 0.7, p = this.ways.snap(X, Z, 11); p && this.doors.push({ id: n, x: X, z: Z, p, key:`retail:${n}:${Math.round(X*10)}:${Math.round(Z*10)}` }); }
  }
  say(who, text, t = 3.4) { let q = this.tags.find((g) => g.who === who) || this.tags.find((g) => g.t <= 0) || this.tags.reduce((a, b) => (a.t < b.t ? a : b)); q.who = who; q.t = t; q.text = text; }
  drawTags(dt, p) {
    for (const q of this.tags) {
      q.t -= dt; const a = q.who, d = a ? Math.hypot(a.x - p.x, a.z - p.z) : 1e3;
      q.m.visible = q.t > 0 && d < 46 && a.on !== 0; if (!q.m.visible) { q.t <= 0 && (q.who = null); continue; }
      if (q.m.name !== q.text) {
        q.m.name = q.text; const map = q.m.material.map, c = map.image, g = c.getContext("2d"), lines = [""];
        g.clearRect(0, 0, 640, 132); g.font = "600 36px sans-serif"; g.textAlign = "center";
        for (const word of q.text.split(" ")) { const l = lines.length - 1, v = (lines[l] + " " + word).trim(); g.measureText(v).width > 590 && lines[l] && lines.length < 2 ? lines.push(word) : (lines[l] = v); }
        const W0 = Math.min(632, Math.max(...lines.map((l) => g.measureText(l).width)) + 44), H0 = lines.length * 46 + 22, y = 132 - H0;
        g.fillStyle = "rgba(12,22,31,.9)"; g.beginPath(); g.roundRect(320 - W0 / 2, y, W0, H0 - 2, 20); g.fill(); g.fillStyle = "#fff"; lines.forEach((l, i) => g.fillText(l, 320, y + 46 + i * 46, 600)); map.needsUpdate = true;
      }
      const h = Lt(0.062 * d, 0.56, 2.1); q.m.scale.set(h * 4.85, h, 1); q.m.position.set(a.x, (a.y || 0) + 1.95 + h * 0.5, a.z);
    }
  }
  // кто выходит на улицу: сначала патрульный, потом те, кто закончил дела в ближайшей лавке, потом любой свободный
  born(a, p, far) {
    const w = this.w, c = w.c, R = City53.res;
    this.release(a); a.on = 0;
    let r = R[0].body || !this.crowd ? null : R[0], door = null;
    // Закончивший работу выходит именно из той двери, в которую вошёл.
    if (!r) for (const q of R) { if(q.body||q.cop||q.at==="in"||!q.exit)continue;const d=this.doors.find(v=>Math.hypot(v.x-q.exit.x,v.z-q.exit.z)<1&&Math.hypot(v.x-p.x,v.z-p.z)>9&&Math.hypot(v.x-p.x,v.z-p.z)<120);if(d){r=q;door=d;break;} }
    if(!r){const list=R.filter(q=>!q.body&&!q.cop&&q.at!=="in"&&q.pos&&Math.hypot(q.pos.x-p.x,q.pos.z-p.z)>=far&&Math.hypot(q.pos.x-p.x,q.pos.z-p.z)<125&&this.ways.snap(q.pos.x,q.pos.z,20));r=list[0];}
    if (!r) { const l = R.filter((q) => !q.body && !q.cop && q.at !== "in" && (!q.pos || Math.hypot(q.pos.x-p.x,q.pos.z-p.z)>500)); r = l[Math.floor(Math.random() * l.length)]; }
    if (!r) return;
    const base = { on: 1, res: r, birth53: (a.birth53 || 0) + 1, ai53: null, wait53: 0, off: 1.45 + Math.random() * 1.15, v: (1.15 + Math.random() * 0.4) * MotionKit.persona(r.seed).pace, ph: Math.random() * 6, seed: r.seed, path: null, plan: null, goal: null, land: null, cross: 0, enter: 0, hold: 0, wt: 0, chat: null, push: 0, sp: 0, y: 0, cool: 6 + Math.random() * 20, still: 0 };
    if (door) { r.exit=null; Object.assign(a, base, { k0: door.p.k, s: door.p.s, sd: door.p.sd, x: door.x, z: door.z }); const q = this.ways.point(a.k0, a.s, a.sd, a.off); a.path = [[q[0], q[1]]]; a.yaw = Math.atan2(q[0] - a.x, q[1] - a.z); }
    else if(r.pos&&Math.hypot(r.pos.x-p.x,r.pos.z-p.z)<125&&this.ways.snap(r.pos.x,r.pos.z,20)){
      const at=this.ways.snap(r.pos.x,r.pos.z,20);Object.assign(a,base,{k0:at.k,s:at.s,sd:at.sd});const q=this.ways.point(at.k,at.s,at.sd,a.off);a.x=q[0];a.z=q[1];a.yaw=Math.random()*6.28;
    } else {
      const runs = []; for (const s of w.sectors.values()) for (const q of s.runs || []) if (w.isTown[c.pr[q[1]]] && q[2] - q[1] > 6) runs.push(q);
      let hit = null;
      for (let n = 0; n < 16 && runs.length && !hit; n++) { const [, i0, i1] = runs[Math.floor(Math.random() * runs.length)], i = i0 + Math.floor(Math.random() * (i1 - i0)), sd = Math.random() < 0.5 ? 1 : 0, d = Math.hypot(c.px[i] - p.x, c.pz[i] - p.z); if (d > (n < 11 ? 80 : 125) || d < far || w.curb[sd][i] < 0.9) continue; hit = [i, sd]; }
      if (!hit) return;
      Object.assign(a, base, { k0: c.pr[hit[0]], s: c.ps[hit[0]], sd: hit[1] }); const q = this.ways.point(a.k0, a.s, a.sd, a.off); a.x = q[0]; a.z = q[1]; a.yaw = Math.random() * 6.28;
    }
    const carry=r.errand; r.body = a; r.at = "street"; r.pos={x:a.x,z:a.z}; if(!r.home)r.home={...r.pos};this.errand(a, p, carry);
  }
  release(a) { const r = a.res; if (r && r.body === a) { r.pos={x:a.x,z:a.z};r.body = null; if (r.at === "street") { r.at = "away"; r.until = City53.clock + 15 + Math.random() * 40; } else if(r.at==="in"&&r.errand?.kind==="rest")r.exit=null; } a.res = null; a.chat && this.unpair(a.chat); a.ai53 = null;a.customer58=null;a.rest58=0; }
  // Клиент на кассе — тот же житель, который физически проходит по сети тротуаров.
  customer(place){
    const door=this.doors.find(d=>d.key===place.id);if(!door)return null;
    const price=City53.price(door.id),candidates=this.list.filter(a=>!a.driver59&&a.on&&a.res&&!a.res.cop&&!a.path&&!a.chat&&!a.ai53&&!a.rest58&&!a.customer58&&!Mind53.with(a)&&a.res.cash>=price&&Math.hypot(a.x-door.x,a.z-door.z)<150).sort((a,b)=>Math.hypot(a.x-door.x,a.z-door.z)-Math.hypot(b.x-door.x,b.z-door.z));
    for(const a of candidates){const goal={...door.p},route=this.ways.route({k:a.k0,s:a.s,sd:a.sd},goal,250);if(!route)continue;
      a.customer58={id:door.key,shop:door.id,arrived:false};a.goal=goal;a.plan=route;a.door=null;a.enter=0;a.hold=0;a.res.errand={kind:"buy",id:door.id};return a;}
    return null;
  }
  cancelCustomer(a){if(!a?.customer58)return;a.customer58=null;if(a.on&&a.res){a.hold=2;a.goal=a.plan=null;a.door=null;}}
  errand(a, p, kind) {
    const r = a.res, near = new Map();
    for (const d of this.doors) { const l = Math.hypot(d.x - a.x, d.z - a.z); if (l < 330 && !(near.get(d.id)?.l < l)) near.set(d.id, { d, l }); }
    const e = (r.errand = kind || City53.choose(r, near)); a.goal = a.plan = null; a.door = null;
    const here = { k: a.k0, s: a.s, sd: a.sd };
    if(e.kind==="rest"&&r.home){const to=this.ways.snap(r.home.x,r.home.z,20),way=to&&this.ways.route(here,to,550);if(way){a.goal=to;a.plan=way;return;}}
    let door = e.id !== null && near.get(e.id)?.d;
    if(e.kind==="work"&&r.workplace){const same=this.doors.find(d=>Math.hypot(d.x-r.workplace.x,d.z-r.workplace.z)<1);if(same)door=same;}
    if(!door&&["work","service"].includes(e.kind)&&typeof e.id==="string")for(const q of this.w.stops||[]){if(q.kind!==e.id||Math.hypot(q.x-a.x,q.z-a.z)>240)continue;const post=this.post(q);if(!post)continue;const to=this.ways.snap(post.x,post.z,24);if(to){door={id:e.id,x:post.x,z:post.z,p:to};break;}}
    if (door) { const way = this.ways.route(here, door.p); if (way) { a.goal = { ...door.p }; a.plan = way; a.door = door; if(e.kind==="work"&&!r.workplace)r.workplace={x:door.x,z:door.z};return; } }
    // Без доступного места работы житель гуляет; видимое действие не засчитывает фиктивную смену.
    for (let n = 0; n < 5; n++) { const t = Math.random() * 6.28, l = 70 + Math.random() * 190, to = this.ways.snap(a.x + Math.cos(t) * l, a.z + Math.sin(t) * l, 40), way = to && this.ways.route(here, to); if (way) { a.goal = to; a.plan = way; return; } }
    a.hold = 4;
  }
  // игрок заехал во двор или в поле: ближайший к нему тротуар
  edge(p) {
    const w = this.w, c = w.c; let best = 120 ** 2, hit = -1;
    for (const s of w.sectors.values()) for (const [, a, b] of s.runs || []) if (w.isTown[c.pr[a]]) for (let i = a; i <= b; i++) { const d = (c.px[i] - p.x) ** 2 + (c.pz[i] - p.z) ** 2; if (d < best) { best = d; hit = i; } }
    if (hit < 0) return null;
    const k = c.pr[hit]; return { k, s: Lt(c.ps[hit], this.ways.stopS(k, 0), this.ways.stopS(k, 1)), sd: (p.x - c.px[hit]) * -c.tz[hit] + (p.z - c.pz[hit]) * c.tx[hit] > 0 ? 1 : 0 };
  }
  // можно ли выходить на зебру: свет для машин этой улицы и сами машины
  clear(a, k, e, p) {
    const c = this.c0, r = c.roads[k], id = e ? r.jb : r.ja, [x, z, i] = this.ways.point(k, a.s, a.sd, -c.HW[r.k]), axis = Math.abs(c.tx[i]) > Math.abs(c.tz[i]) ? 1 : 0, T = this.w.town;
    if (T?.on && T.signal?.has(id)) { const t = Date.now() / 1000; if (townLight(id, axis, t) !== 0 || townLight(id, axis, t + (c.HW[r.k] * 2 + 3) / 2.4) === 2) return false; }
    for (const q of [...(p.foot ? [F] : [p]), ...(this.w.auto || []).filter((m) => m.r >= 0 && m.o.on).map((m) => m.car), ...Array.from(Qn.values(), (m) => m.car)]) { if (!Number.isFinite(q.x)) continue; const X = x - q.x, Z = z - q.z, d = Math.hypot(X, Z), v = Math.hypot(q.vx || 0, q.vz || 0); if (d < (a.wt > 20 ? 2.4 : 5) || (v > 1.2 && d < 9 + v * 3.6 && (X * (q.vx || 0) + Z * (q.vz || 0)) / (d * v || 1) > 0.5)) return false; }
    return true;
  }
  unpair(q) { for (const m of [q.a, q.b]) m.chat === q && ((m.chat = null), (m.cool = 30 + Math.random() * 40)); this.pairs = this.pairs.filter((v) => v !== q); }
  // два жителя встретились: остановились и говорят о своих делах
  chats(dt, p) {
    for (const q of [...this.pairs]) {
      const gone = [q.a, q.b].some((m) => !m.on || m.chat !== q || m.ai53) || Math.hypot(q.a.x - q.b.x, q.a.z - q.b.z) > 7;
      if (gone) { this.unpair(q); continue; }
      if (q.t < 0.25 && q.lines[0]) q.talk = q.lines[0][0] ? q.b : q.a; // жест раньше слова
      if ((q.t -= dt) > 0) continue;
      const line = q.lines.shift();
      if (!line) { for (const m of [q.a, q.b]) m.res.alone = 0; this.unpair(q); continue; }
      const who = line[0] ? q.b : q.a; q.t = 2 + line[1].length * 0.045; q.talk = who; Math.hypot(who.x - p.x, who.z - p.z) < 46 && this.say(who, line[1], q.t + 0.3);
    }
    if (this.pairs.length > 1) return;
    const l = this.list.filter((a) => !a.driver59 && a.on && a.res && !a.chat && !a.path && !a.ai53 && a.cool <= 0 && !(a.wait53 > Date.now()) && !(Mind53.with(a)));
    for (const a of l) for (const b of l) {
      if (a.k >= b.k || a.k0 !== b.k0 || a.sd !== b.sd || Math.hypot(a.x - b.x, a.z - b.z) > 4.4) continue;
      if (Math.random() > (a.res.talk + b.res.talk) * 0.5 + 0.4) { a.cool = b.cool = 12; continue; }
      const q = { a, b, t: 0.4, lines: Say53.pair(a.res, b.res) }; a.chat = b.chat = q; this.pairs.push(q); return;
    }
  }
  move(a, p, dt) {
    const c = this.c0, W = this.ways, r = a.res, dx = a.x - p.x, dz = a.z - p.z, near = Math.hypot(dx, dz), fast = Math.hypot(p.vx || 0, p.vz || 0), now = Date.now();
    a.cool -= dt; let want = a.v, face = null;
    // машина на тротуаре или рядом: отходит к домам
    const danger = p.foot ? near < 0.85 : near < 7 + fast * 0.25 && (fast > 1 || near < 3.4) && this.w.c.road(p.x, p.z).d > -1.6;
    if (danger && !a.path) a.push = Math.min(4.6 - a.off, a.push + dt * 4.5); else a.push = Math.max(0, a.push - dt * 0.6);
    if (fast > 7 && near < 5.5 && a.cool < 20 && !a.scare) { a.scare = 1; this.say(a, Say53.scare(r), 2.4); const m = City53.mem(r.id); m.r = Math.max(-5, m.r - 1); m.s = 1; } else if (near > 25) a.scare = 0;
    if (!p.foot && near < 1.9 && fast > 1.5) { this.release(a); a.on = 0; return; }
    const talking = Mind53.with(a);
    if(a.customer58&&a.ai53){this.cancelCustomer(a);this.errand(a,p);}
    if(a.customer58?.arrived){a.sp=0;a.yaw+=Lt(Math.atan2(-dx,-dz)-a.yaw,-dt,dt);return;}
    if(a.rest58){a.sp=0;if(City53.clock>=a.rest58){City53.finish(r);r.at="street";a.rest58=0;this.errand(a,p);}return;}
    if (a.ai53 === "follow") {
      if (near > 190) { a.ai53 = null; this.say(a, "Не успеваю за тобой!", 3); this.errand(a, p); }
      else if ((a.re = (a.re || 0) - dt) < 0 && !a.path) { a.re = 1.2; const to = W.snap(p.x, p.z, 30) || this.edge(p), here = { k: a.k0, s: a.s, sd: a.sd }, way = to && near > 5 ? W.route(here, to, 500) : null; a.goal = way ? to : null; a.plan = way; a.door = null; }
      want = near > 22 ? 3 : near > 10 ? 2 : 1.5; if (near < 5 && !a.path) { a.goal = a.plan = null; }
    }
    if (!a.path && (talking || a.ai53 === "wait" || a.wait53 > now)) { want = 0; face = Math.atan2(-dx, -dz); }
    else if (a.chat) { const o = a.chat.a === a ? a.chat.b : a.chat.a, l = Math.hypot(o.x - a.x, o.z - a.z); want = 0; if (l > 1.25) { const d = (o.x - a.x) * c.tx[W.idx(a.k0, a.s)] + (o.z - a.z) * c.tz[W.idx(a.k0, a.s)]; Math.abs(d) > 0.5 && (a.s += Math.sign(d) * 0.55 * dt); a.off += Lt(o.off - a.off, -0.25, 0.25) * dt; } face = Math.atan2(o.x - a.x, o.z - a.z); }
    else if (a.hold > 0 && !a.path) { a.hold -= dt; want = 0; if (a.hold <= 0 && !a.goal) this.errand(a, p); }
    let sp = 0;
    if (want > 0) {
      if (a.path) {
        // угол, зебра или дорожка к двери
        const t = a.path[0], X = t[0] - a.x, Z = t[1] - a.z, l = Math.hypot(X, Z); sp = a.cross ? Math.max(want, near < 14 && fast > 3 ? 3.2 : 2.2) : want;
        if (l <= sp * dt + 0.02) { a.x = t[0]; a.z = t[1]; a.path.shift(); if (!a.path.length) { a.path = null; a.cross = 0; if (a.land) { const q = a.land; a.land = null; a.k0 = q >> 2; a.sd = q & 1; a.s = W.stopS(a.k0, (q >> 1) & 1); } else if (a.enter) { const e = r.errand; a.enter = 0; City53.arrive(r, e); r.at = "in"; r.pos={x:a.x,z:a.z};r.exit={...r.pos};r.body = null; a.res = null; a.on = 0; return; } } }
        else { a.x += (X / l) * sp * dt; a.z += (Z / l) * sp * dt; }
        face = l > 0.05 ? Math.atan2(X, Z) : a.yaw;
      } else if (a.goal) {
        const n = a.plan?.[0], to = n === undefined ? a.goal.s : W.stopS(n >> 2, (n >> 1) & 1), d = to - a.s;
        if (Math.abs(d) <= want * dt + 0.05) {
          a.s = to;
          if (n !== undefined) {
            const m = a.plan[1];
            if (m === undefined) a.plan.shift();
            else {
              const kind = W.kind(n, m);
              if (kind === "walk") a.plan.shift();
              else if (kind === "corner") { a.path = W.corner(n, m, a.off); a.land = m; a.plan.shift(); }
              else if (kind === "cross") { if (this.clear(a, n >> 2, (n >> 1) & 1, p)) { const q = W.at(m, a.off); a.path = [[q[0], q[1]]]; a.land = m; a.cross = 1; a.wt = 0; a.plan.shift(); } else { a.wt = (a.wt || 0) + dt; const q = W.at(m, a.off); face = Math.atan2(q[0] - a.x, q[1] - a.z); } }
              else this.errand(a, p);
            }
          } else if (a.ai53 === "follow") a.goal = null;
          else if(a.customer58){a.goal=null;a.customer58.arrived=true;a.sp=0;return;}
          else if(!a.door&&r.errand?.kind==="rest"){a.goal=null;City53.arrive(r,r.errand);a.rest58=r.until;a.sp=0;return;}
          else if (a.door) { a.path = [[a.door.x, a.door.z]]; a.enter = 1; }
          else { a.goal = null; a.hold = 3 + Math.random() * 9; r.errand = null; }
        } else { sp = want; a.s += Math.sign(d) * sp * dt; }
      } else if (!a.hold && a.ai53 !== "follow") a.hold = 1;
    }
    if (!a.path) {
      const q = W.point(a.k0, a.s, a.sd, a.off + a.push), i = q[2], l = Math.hypot(q[0] - a.x, q[1] - a.z), max = (Math.max(sp, 1.4) * 1.3 + 0.8) * dt;
      if (l > 6) { a.x = q[0]; a.z = q[1]; } else if (l > 1e-4) { const k = Math.min(1, max / l); a.x += (q[0] - a.x) * k; a.z += (q[1] - a.z) * k; if (!sp && l > 0.3) sp = Math.min(1.6, max / dt); }
      if (face === null && sp) { const d = a.plan?.length || a.goal ? Math.sign((a.plan?.[0] === undefined ? a.goal?.s ?? a.s + 1 : W.stopS(a.plan[0] >> 2, (a.plan[0] >> 1) & 1)) - a.s) || 1 : 1; face = Math.atan2(c.tx[i] * d, c.tz[i] * d); }
    }
    if (face !== null) { const t = Math.atan2(Math.sin(face - a.yaw), Math.cos(face - a.yaw)); a.yaw += Lt(t, -7 * dt, 7 * dt); }
    a.sp = sp;
  }
  // место сотрудника у остановки: рядом, не на дороге, не в стене
  post(q) {
    if (q.post53 !== undefined) return q.post53;
    // пока площадка не построена, стены неизвестны
    const w = this.w; if (q.site ? !w.props?.has(q.site) : !w.town?.ready(q.x, q.z)) return null;
    const spot = (x, z, yaw = Math.atan2(q.x - x, q.z - z)) => (q.post53 = { x, z, y: w.h(x, z), yaw, stop: q, res: City53.staff(q), on: 1, staff: 1, birth53: 1 });
    // магазин: у витрины под вывеской; мойка: сбоку от въезда, а не в тоннеле
    if (!q.site) for (const [X, Z, n, nx, nz] of w.town.signs53 || []) if (Math.hypot(X - q.x, Z - q.z) < 26) { if (q.kind === "s" && (n === 16 || n === 21)) return spot(X + nx * 2.2 - nz * 2, Z + nz * 2.2 + nx * 2, Math.atan2(nx, nz)); if (q.kind === "w" && n === 20 && Z > q.z) return spot(X + nx * 1.6 + nz * 4.1, Z + nz * 1.6 - nx * 4.1, Math.atan2(nx, nz)); }
    const base = Math.max(4.5, Math.min(7, (q.site?.r || 7) * 0.6));
    for (const R of [base, base + 2, base + 4]) for (let n = 0; n < 12; n++) { const t = (q.site?.a || 0) + Math.PI + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * 0.52, x = q.x + Math.sin(t) * R, z = q.z + Math.cos(t) * R; if (w.c.road(x, z).d < 1.2) continue; if (this.blocked(x, z)) continue; const y = w.h(x, z); if (Math.abs(y - w.h(q.x, q.z)) > 1.2) continue; return spot(x, z); }
    return (q.post53 = null);
  }
  blocked(x, z) { const w = this.w; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of w.solids?.get((Math.floor(x / 12) + i) * 1e3 + Math.floor(z / 12) + j) || []) { const X = x - o.x, Z = z - o.z; if (o.r ? Math.hypot(X, Z) < o.r + 0.7 : Math.abs(X * (o.c ?? 1) - Z * (o.s ?? 0)) < (o.hx || 0) + 0.7 && Math.abs(X * (o.s ?? 0) + Z * (o.c ?? 1)) < (o.hz || 0) + 0.7) return true; } return false; }
  step(dt, p) {
    const w = this.w, c = (this.c0 = w.c), o = this.o, city = c.info.city.some((t) => Math.abs(p.x - t.x) < t.w + 200 && Math.abs(p.z - t.z) < t.h + 200);
    City53.step(dt,p);
    // сотрудники ближайших остановок есть и за городом
    if ((this.look = (this.look || 0) - dt) < 0) { this.look = 0.6; this.venues(); this.staff = (w.stops || []).filter((q) => City53.WORK[q.kind] && Math.hypot(q.x - p.x, q.z - p.z) < 130).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 4).map((q) => this.post(q)).filter(Boolean); }
    const show = city || this.staff.length > 0; this.shown = this.mesh.visible = show;
    if (show && !this.requested) { this.requested = true; Human.load().then(() => { if (!this.closed) { this.crowd = new Human.Crowd(w.group, this.n + 6, { top: be.tier ? 0 : 1, shadow: be.tier > 0 }); this.worn = []; this.acts = []; } }).catch((e) => console.warn("Люди", e)); }
    const crowd = this.crowd; if (crowd) { this.feet3 = 0; crowd.begin(); this.mesh.visible = false; }
    this.crossers.length = 0;
    const act = city ? this.n * (1 - 0.45 * Lt(lampK, 0, 1)) * (1 - 0.4 * be.wet.value) : 0, hide = (k) => { o.position.set(0, -500, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(0.001); o.updateMatrix(); this.mesh.setMatrixAt(k, o.matrix); };
    const put = (k, a, size) => { if (crowd) return this.show(k, a, size, dt, p); o.position.set(a.x, a.y, a.z); o.rotation.set(0, a.yaw, 0); o.scale.setScalar(size); o.updateMatrix(); this.mesh.setMatrixAt(k, o.matrix); this.pa.setXYZ(k, (a.ph || 0) % 628.32, a.sp || a.move ? 1 : 0, a.seed ?? a.res?.seed ?? 0.5); };
    this.officer = null;
    for (const a of this.list) {
      if(a.driver59){
        if(!WorldInteraction59.draw(w,this,a,dt,p))hide(a.k);
        else if(a.active59)this.crossers.push({x:a.x,z:a.z,vx:0,vz:0,driver59:true});
        continue;
      }
      if (a.k >= act && !a.ai53 && !Mind53.with(a)) { if (a.on && Math.hypot(a.x - p.x, a.z - p.z) > 30) { this.release(a); a.on = 0; } }
      else if (!a.on || Math.hypot(a.x - p.x, a.z - p.z) > (a.ai53 === "follow" ? 210 : 130)) { a.on && this.release(a); a.on = 0; (a.next = (a.next || 0) - dt) < 0 && ((a.next = this.warm > 90 ? 0.5 : 0), this.born(a, p, this.warm > 90 ? 45 : 8)); }
      if (a.on) this.move(a, p, dt);
      if (!a.on) { hide(a.k); continue; }
      if (a.cross) this.crossers.push({ x: a.x, z: a.z, vx: 0, vz: 0 });
      a.ph += (a.sp * dt * 6.2832) / 1.45;
      if (!a.y || (w.frame + a.k) % 3 === 0) a.y = w.h(a.x, a.z);
      put(a.k, a, a.h);
      if (a.res.cop) this.officer = a;
    }
    this.chats(dt, p); this.drawTags(dt, p);
    const actor = w.cab51?.walk; actor ? put(this.n, { ...actor, seed: 0.49 }, 1) : hide(this.n);
    for (let i = 0; i < 4; i++) { const a = this.staff[i]; if (!a) { hide(this.n + 1 + i); continue; } const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < 30) { const t = Math.atan2(p.x - a.x, p.z - a.z), q = Math.atan2(Math.sin(t - a.yaw), Math.cos(t - a.yaw)); a.yaw += Lt(q, -2.5 * dt, 2.5 * dt); } d < 1.7 && !p.foot ? hide(this.n + 1 + i) : put(this.n + 1 + i, a, 0.98); }
    this.warm = (this.warm || 0) + 1;
    crowd ? crowd.end() : (this.mesh.instanceMatrix.needsUpdate = this.pa.needsUpdate = !0);
  }
  // человек k: одежда по зерну, походка по скорости, беседа, взгляд на игрока
  show(k, a, size, dt, p) {
    const C = this.crowd, s = (this.acts[k] ||= { P: new Human.Pose(), g: Math.random(), t: Math.random() * 9, m: 0, c: 0, n: k, yaw: a.yaw, lean: 0, look: 0 }), cop = a.res?.cop ? 1 : 0, seed = a.seed ?? a.res?.seed ?? 0.5, id = cop ? -1 : seed, d = Math.hypot(a.x - p.x, a.z - p.z);
    if (this.worn[k] !== id) { this.worn[k] = id; C.dress(k, cop ? Human.COP : Human.outfit(seed)); s.walk = cop ? "walk" : ["walk", "walk2", "walk3"][Math.floor(seed * 97) % 3]; C.tex.needsUpdate = !0; }
    const sp = a.staff ? 0 : a.sp ?? (a.move ? 1.1 : 0), q = Human.clips, lod = d < 8 ? 0 : d < 24 ? 1 : 2, every = d < 30 ? 1 : d < 60 ? 2 : 3;
    const me = (s.me = s.id === id && s.me ? s.me : new Walker(cop ? 0.37 : seed, { clip: s.walk })); s.id = id; s.dt = (s.dt || 0) + dt; s.t += dt;
    const mind = Mind53.with(a), q2 = a.chat, other = q2 ? (q2.a === a ? q2.b : q2.a) : null, talk = (q2 || (a.ai53 && a.ai53 !== "follow") || mind) && !sp ? 1 : 0, mine = q2 ? q2.talk === a : mind ? this.tags.some((g) => g.who === a && g.t > 0.3) || !s.c : talk;
    // жест начинается чуть раньше слова и гаснет, когда договорил
    s.say = Lt((s.say || 0) + Lt((talk && mine ? 1 : 0) - (s.say || 0), -dt * 2.2, dt * 4), 0, 1); s.c = talk;
    if (!s.ok || (this.w.frame + k) % every === 0) {
      s.ok = 1; const near = d < 7 ? Math.atan2(p.x - a.x, p.z - a.z) : null, to = other ? Math.atan2(other.x - a.x, other.z - a.z) : near, e = to === null ? 0 : Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)), who = me.who, tt = s.t + seed * 40;
      // слушает: кивает неровно; говорит: иногда отводит голову
      const nd = talk && !mine ? 0.15 * Math.max(0, Math.sin(tt * 5.2)) * (Math.sin(tt * 0.9) > 0.35 ? 1 : 0) : 0, off = mine && talk && Math.sin(tt * 0.7) > 0.72 ? 0.45 * who.side : 0;
      const look = to !== null && Math.abs(e) < 1.5 ? Lt(e, -1, 1) + off : sp ? 0 : 0.55 * Math.sin(tt * 0.23) * Math.max(0, Math.sin(tt * 0.61));
      // полные стопы только у трёх ближних
      const full = d < 9 && (a.driver59 || s.full || this.feet3 < 3) ? 1 : 0; s.full = full; full && this.feet3++;
      me.step(s.P, Math.min(0.1, s.dt), { x: a.x, y: a.y, z: a.z, yaw: a.yaw, v: sp, want: a.yaw, look, glance: to !== null, nod: nd, size: size * (cop ? 1.05 : 1.03), talk: s.say > 0.01 ? [seed > 0.5 ? "talk" : "talk2", s.t / q.talk.T, s.say * s.say * (3 - 2 * s.say) * (0.42 + 0.16 * who.calm)] : null, slow: 1, full, ground: (X, Z) => this.w.h(X, Z) });
      s.P.write(C.a, k); s.dt = 0;
    }
    C.put(cop ? "cop" : "civil", lod, k, a.x, a.y, a.z, me.vy, size * (cop ? 1.05 : 1.03));
  }
  dispose() { this.crowd?.dispose(); for (const a of this.list) this.release(a); for (const t of this.tags) { this.w.group.remove(t.m); t.m.material.map.dispose(); t.m.material.dispose(); } super.dispose(); }
}
