import sys,re; sys.path.insert(0,'tools')
from p import P
p=P()
u=lambda s:''.join(c if ord(c)<128 else '\\u%04X'%ord(c) for c in s)
def app(last,new,price):  # добавить варианты в конец списка
    a='        "%s",\n      ],\n      %s,'%(u(last),price)
    p.r(a,'        "%s",\n%s      ],\n      %s,'%(u(last),''.join('        "%s",\n'%x for x in new),price))
app('Бронза',['Пять лучей','Сетка','Двойные спицы','Турбина'],350)
app('Камуфляж',['Молния','Соты','Переход цвета','Брызги','Тонкие линии'],300)
app('Фиолетовый',['Красный','Белый','Оранжевый','Радуга'],600)
app('Металлик',['Хамелеон','Хром'],400)
p.r('["Гладкий", "С ноздрями", "С горбом", "Карбоновый"]','["Гладкий", "С ноздрями", "С горбом", "Карбоновый", "Нагнетатель"]')
p.r('["Заводское", "Губа", "Спортивное", "Гоночное"]','["Заводское", "Губа", "Спортивное", "Гоночное", "Двойное", "Утиный хвост"]')
p.r('["Тёплый", "Белый", "Жёлтый", "Голубой"]','["Тёплый", "Белый", "Жёлтый", "Голубой", "Розовый", "Зелёный"]')
p.r('"Золотой", "В цвет кузова"]','"Золотой", "В цвет кузова", "Синий", "Розовый", "Зелёный", "Хром"]')
p.r('["Заводской", "Двойной", "По центру"]','["Заводской", "Двойной", "По центру", "Боковой", "Четыре по центру"]')
p.r('''    ["Крыша", ["В цвет кузова", "Чёрная", "Белая"], 350],
''','''    ["Крыша", ["В цвет кузова", "Чёрная", "Белая"], 350],
    // 16 и дальше: внешний тюнинг версии 24
    ["Цвет наклеек", ["Сам", "Белый", "Чёрный", "Красный", "Золотой", "Голубой", "Зелёный", "Розовый"], 150],
    ["Пороги", ["Заводские", "Спортивные", "С подсветкой"], 350],
    ["Диффузор", ["Нет", "Спортивный", "Гоночный"], 400],
    ["На крыше", ["Заводская", "Плавник", "Воздухозаборник", "Фары"], 300],
    ["Суппорты", ["Красные", "Жёлтые", "Синие", "Зелёные", "Чёрные"], 200],
    ["Огонь нитро", ["Оранжевый", "Голубой", "Зелёный", "Фиолетовый", "Розовый"], 300],
    ["Дым шин", ["Белый", "Чёрный", "Красный", "Голубой", "Розовый", "Зелёный"], 250],
    ["Задние фонари", ["Заводские", "Тёмные", "Яркие"], 200],
    ["Парашют", ["Нет", "Красный", "Синий", "Шашки"], 700],
    ["Подсветка дисков", ["Нет", "Голубая", "Красная", "Зелёная", "Фиолетовая"], 450],
''')
p.r('Ru = ["#000", "#19d3ff", "#ff2bd6", "#5dff3a", "#ffb020", "#8a5bff"],','''Ru = ["#000", "#19d3ff", "#ff2bd6", "#5dff3a", "#ffb020", "#8a5bff", "#ff2a1c", "#eef4ff", "#ff7a14", "#ff2bd6"],
  STICK = [null, "#f3f1ea", "#101416", "#d6201a", "#e0a526", "#2aa9ee", "#35c24a", "#f24fb0"],
  CALIP = ["#c8281c", "#f0b414", "#1f63d8", "#27ae4a", "#15181a"],
  FLAMES = ["#ffa028", "#3aa8ff", "#4dff5c", "#a866ff", "#ff5fb8"],
  SMOKE = ["#e6e6e2", "#26282a", "#d8574a", "#6fc1ee", "#f08cc4", "#74d488"],
  RIMGLOW = [null, "#19d3ff", "#ff2a1c", "#4dff5c", "#9a5bff"],''')
# наклейки
p.r('else st=smoothstep(.52,.54,vN(vO*2.4));}','''else if(uS<5.5)st=smoothstep(.52,.54,vN(vO*2.4));
 else if(uS<6.5){float q=abs(fract(vO.z*.85)-.5)*4.-1.,d=abs(vO.y-.82-.13*q);st=max(step(d,.05),step(abs(d-.1),.012))*step(.45,abs(vNO.x));}
 else if(uS<7.5){vec2 h=vec2(vO.z,vO.y+vO.x*.6)*5.5;h.x*=1.1547;h.y+=mod(floor(h.x),2.)*.5;h=abs(fract(h)-.5);float d=abs(max(h.x*1.5+h.y,h.y*2.)-1.);st=(1.-smoothstep(.12,.17,d))*smoothstep(1.1,-1.2,vO.z);}
 else if(uS<8.5)st=smoothstep(1.3,-1.5,vO.z+.25*(vN(vO*2.)-.5));
 else if(uS<9.5)st=smoothstep(.0,.03,vN(vO*vec3(4.,8.,1.6))-.52+.16*vO.z*step(vO.z,.4)-.5*step(.4,vO.z)*(vO.z-.4));
 else{float q=fract((vO.y+vO.z*.16)*7.);st=step(q,.16)*step(.35,abs(vNO.x))*step(vO.y,1.05);}}''')
i=p.t.index('        value: new Bt(\n          r[1] == 4'); p.t=p.t[:i]+'        value: new Bt(\n          STICK[r[16]] || (r[1] == 4'+p.t[i+len('        value: new Bt(\n          r[1] == 4'):]
j=p.t.index('})(),\n        ),',i); p.t=p.t[:j]+'})()),\n        ),'+p.t[j+len('})(),\n        ),'):]
# диски
p.r('const count = [5, 11, 9, 6][t],\n      wide = [0.075, 0.034, 0.15, 0.1][t]','const count = [5, 11, 9, 6, 5, 18, 8, 14][t],\n      wide = [0.075, 0.034, 0.15, 0.1, 0.14, 0.02, 0.05, 0.075][t]')
p.r('for (const twin of t === 0 && !lite ? [-0.13, 0.13] : [0]) {','for (const twin of t === 0 && !lite ? [-0.13, 0.13] : t === 5 ? [-0.24, 0.24] : t === 6 ? [-0.1, 0.1] : [0]) {')
p.r('        g.computeVertexNormals();\n        parts.push(\n          xe(g.translate(n * 0.39, y * 0.38, 0).rotateY(a + twin), () => metal),','        g.computeVertexNormals();\n        t === 7 && g.rotateX(e * 0.75);\n        t === 5 && g.rotateY(twin * 1.7);\n        parts.push(\n          xe(g.translate(n * 0.39, y * 0.38, 0).rotateY(a + twin), () => metal),')
p.r('let c = [7, 14, 0, 5][t];','let c = [7, 14, 0, 5, 5, 22, 10, 16][t];')
p.r('[0.054, 0.029, 0, 0.096][t])\n            .rotateY(0.16 * l)','[0.054, 0.029, 0, 0.096, 0.13, 0.018, 0.04, 0.07][t])\n            .rotateX(t === 7 ? 0.7 : 0)\n            .rotateY(t === 5 ? (h % 2 ? 0.5 : -0.5) : 0.16 * l)')
p.r('let c = t == 1 ? 9 : t == 3 ? 5 : 6;','let c = [6, 9, 6, 5, 5, 14, 8, 12][t];')
p.r('t == 1 ? 0.045 : 0.09)','[0.09, 0.045, 0.09, 0.09, 0.13, 0.02, 0.045, 0.06][t])')
p.r("""      [0.78, 0.5, 0.16],
      [linear.r, linear.g, linear.b],""","""      [0.78, 0.5, 0.16],
      [linear.r, linear.g, linear.b],
      [0.03, 0.16, 0.62],
      [0.85, 0.12, 0.42],
      [0.06, 0.5, 0.12],
      [0.93, 0.94, 0.96],""")
# краска
p.r("""    (N.mk = r[4] == 1 ? 0.12 : 1));""","""    r[4] == 3 &&
      ((G.roughness = 0.22),
      (G.metalness = 0.7),
      be.tier || !s
        ? ((G.iridescence = 1), (G.iridescenceIOR = 2.1), (G.iridescenceThicknessRange = [260, 620]))
        : G.color.offsetHSL(0.06, 0.2, 0.05)),
    r[4] == 4 && ((G.roughness = 0.05), (G.metalness = 1), G.color.lerp(new Bt("#ffffff"), 0.5)),
    (N.mk = r[4] == 1 ? 0.12 : 1));""")
p.r('lampCol = ["#fff0cc", "#e6f0ff", "#ffc53a", "#7fb8ff"][r[12]]','lampCol = ["#fff0cc", "#e6f0ff", "#ffc53a", "#7fb8ff", "#ff7fc8", "#7dff9a"][r[12]]')
p.r('      ["#d9e9ff", "#6fb0ff"],\n    ].forEach','      ["#d9e9ff", "#6fb0ff"],\n      ["#ffe0f2", "#ff62b8"],\n      ["#e2ffe6", "#52f07a"],\n    ].forEach')
p.r('new ye({ color: "#7a0c08", emissive: "#ff1a08", emissiveIntensity: 0.5 }),','new ye({ color: ["#7a0c08", "#240504", "#ff2a18"][r[23]], emissive: "#ff1a08", emissiveIntensity: [0.5, 0.18, 1.7][r[23]] }),')
# выхлоп
p.r("""          : r[14] === 2
            ? [-0.1, 0.1]
            : [-0.714, 0.714];""","""          : r[14] === 2
            ? [-0.1, 0.1]
            : r[14] === 4
              ? [-0.24, -0.08, 0.08, 0.24]
              : r[14] === 3
                ? []
                : [-0.714, 0.714];""")
# капот, крыло
p.r("    const bY = lowY,\n      W = width(nose);","""    if (r[7] === 4) {
      const y0 = hoodY(0, mid),
        z = mid + 0.02;
      box(f, 0, y0 + 0.015, z, 0.5, 0.05, 0.62);
      box(v, 0, y0 + 0.1, z - 0.04, 0.32, 0.15, 0.42);
      for (let k = -3; k <= 3; k++) box(p, 0, y0 + 0.1, z - 0.04 + k * 0.058, 0.345, 0.165, 0.014);
      v.push(new Jt(0.075, 0.075, 0.05, 20).rotateX(Math.PI / 2).translate(0, y0 + 0.1, z + 0.2));
      box(K, 0, y0 + 0.235, z - 0.01, 0.36, 0.13, 0.3);
      for (const x of [-0.115, 0, 0.115]) v.push(new Jt(0.05, 0.05, 0.02, 18).rotateX(Math.PI / 2).translate(x, y0 + 0.235, z + 0.145));
    }
    const bY = lowY,
      W = width(nose);
    if (r[17]) {
      for (const side of [-1, 1]) {
        box(K, side * (beam + 0.03), sill - 0.015, 0, 0.15, 0.055, l.wb * 1.12);
        for (const q of [-1, 1]) box(K, side * (beam + 0.09), sill + 0.05, q * l.wb * 0.52, 0.02, 0.15, 0.16);
      }
    }
    if (r[18]) {
      const T = width(tail) * 0.72,
        z = tail - 0.02;
      box(K, 0, bY - 0.13, z - 0.02, T * 2, 0.035, 0.34);
      const fins = r[18] === 2 ? 7 : 4;
      for (let k = 0; k < fins; k++) {
        const x = ((k / (fins - 1)) * 2 - 1) * T * 0.82;
        K.push(new Ze(0.018, 0.15, 0.36).rotateX(0.16).translate(x, bY - 0.09, z - 0.05));
      }
      if (r[18] === 2) box(m, 0, bY - 0.07, z - 0.2, 0.16, 0.06, 0.02);
    }
    if (r[19] && !bare) {
      const top = roof + 0.07;
      if (r[19] === 1) K.push(new Bs(0.07, 0.17, 4).scale(0.35, 1, 1.9).rotateX(-0.5).translate(0, top + 0.05, rback + 0.16));
      if (r[19] === 2) {
        const z = rfront - 0.34;
        box(K, 0, top + 0.05, z, 0.42, 0.11, 0.5);
        box(f, 0, top + 0.055, z + 0.245, 0.36, 0.075, 0.03);
      }
      if (r[19] === 3) {
        const z = rfront - 0.12;
        box(f, 0, top + 0.05, z, capW * 1.5, 0.05, 0.08);
        for (let k = 0; k < 6; k++) box(y, (k / 5 - 0.5) * capW * 1.36, top + 0.075, z + 0.045, 0.13, 0.085, 0.03);
      }
    }
    if (r[24]) {
      const y0 = bY + 0.16,
        z = tail - 0.2;
      box([null, K, K, WH][r[24]], 0, y0, z, 0.3, 0.2, 0.22);
      box(v, 0, y0, z - 0.115, 0.17, 0.02, 0.02);
      for (const side of [-1, 1]) rod(f, [side * 0.16, y0 - 0.06, z], [side * 0.3, y0 - 0.1, tail + 0.12], 0.022);
    }
    if (r[14] === 3)
      for (const side of [-1, 1])
        for (const q of [0, 1])
          v.push(new Jt(0.045, 0.05, 0.5, 14).rotateX(Math.PI / 2 - 0.06).translate(side * (beam + 0.08), sill + 0.01 + q * 0.09, -0.2 - q * 0.05));""")
p.r("span = r[8] === 3 ? beam * 0.99 : high ? capW : W * 0.84,","span = r[8] === 3 || r[8] === 4 ? beam * 0.99 : high ? capW : W * 0.84,")
p.r("up = r[8] === 1 ? 0.03 : r[8] === 2 ? 0.17 : 0.33,","up = [0, 0.03, 0.17, 0.33, 0.3, 0.075][r[8]],")
p.r("depth = r[8] === 1 ? 0.13 : r[8] === 2 ? 0.2 : 0.3,","depth = [0, 0.13, 0.2, 0.3, 0.26, 0.26][r[8]],")
p.r("blade = r[8] === 1 ? d : K;","blade = r[8] === 1 || r[8] === 5 ? d : K;")
i=p.t.index("      if (r[8] > 1)\n        for (const side of [-1, 1]) {"); 
p.t=p.t.replace("      if (r[8] > 1)\n        for (const side of [-1, 1]) {","""      if (r[8] === 4) box(d, 0, base + up + 0.17, z - 0.1, span * 1.96, 0.024, 0.2);
      if (r[8] > 1 && r[8] < 5)
        for (const side of [-1, 1]) {""",1)
p.r("if (r[8] === 3) box(K, side * span, base + up, z - 0.05, 0.02, 0.17, depth * 1.12);","if (r[8] === 3 || r[8] === 4) box(K, side * span, base + up + (r[8] === 4 ? 0.07 : 0), z - 0.05, 0.02, r[8] === 4 ? 0.29 : 0.17, depth * 1.12);")
# неон, суппорты, подсветка дисков, огонь
p.r("""      (B.renderOrder = 2),
      c.add(B));
  }""","""      (B.renderOrder = 2),
      c.add(B));
    r[3] === 9 &&
      (B.onBeforeRender = () => B.material.color.setHSL((performance.now() / 5000) % 1, 1, 0.5));
  }
  if (r[17] === 2 && !open) {
    const strip = new qt(
      $e([-1, 1].map((side) => Li(new Ze(0.02, 0.022, l.wb * 1.1).translate(side * (beam + 0.1), sill - 0.045, 0)))),
      new Mn({ color: r[3] ? Ru[r[3]] : "#19d3ff", fog: !1 }),
    );
    h.add(strip);
  }""")
p.r("let E = new qt(P_, u.calip);","let E = new qt(P_, r[20] ? Fn(new ye({ color: CALIP[r[20]], roughness: 0.35, metalness: 0.2 })) : u.calip);")
p.r("""      (Q.position.set(P * (l.w + wide * 0.7), l.wr, B),""","""      if (r[25]) {
        const ring = new qt(
          new Oe(l.wr * (road ? 0.72 : 0.62), 0.012, 6, s ? 20 : 40).rotateY(Math.PI / 2),
          new Mn({ color: RIMGLOW[r[25]], fog: !1 }),
        );
        ring.position.x = P * (road ? 0.128 : 0.175);
        Q.add(ring);
      }
      (Q.position.set(P * (l.w + wide * 0.7), l.wr, B),""")
p.r("let P = new qt(D_, B_());","let P = new qt(D_, B_(r[21]));")
p.r("""  B_ = () =>
    bp ||
    (bp = new Mn({
      color: "#ffa028",""","""  B_ = (k = 0) =>
    (bp ||= {})[k] ||
    (bp[k] = new Mn({
      color: FLAMES[k],""")
# вкладки гаража
p.r("""  [5, 6, 7, 8, 9, 10, 15, 14, 2],
  [4, 1, 0, 13, 11, 12, 3],""","""  [5, 6, 7, 8, 9, 17, 18, 19, 10, 15, 14, 2, 24],
  [4, 1, 16, 0, 13, 25, 20, 12, 23, 11, 3, 21, 22],""")
p.r("if (H.car === 2 && h > 4 && ![11, 12, 13].includes(h) && h !== 10) continue;","if (H.car === 2 && (h === 17 || h === 18 || h === 19 || h === 24 || (h > 4 && h < 10) || h === 14 || h === 15)) continue;")
p.r("""      h == 3 && f && (b.style.boxShadow = "inset 0 -4px " + Ru[f]);""","""      const dye = { 3: Ru, 16: STICK, 20: CALIP, 21: FLAMES, 22: SMOKE, 25: RIMGLOW }[h]?.[f];
      dye && (f || h > 16) && (b.style.boxShadow = "inset 0 -5px " + dye);""")
p.save()
