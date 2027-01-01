// посадка «Кометы»: те же числа, что в игре
const t=20*Math.PI/180;
export const kometa={hip: [0.36, 0.232, -0.09], back: 0.55,curl:[-.03,.05,.08,.08,.05],hub:[.36,.64,.28],axis:[0,Math.sin(t),-Math.cos(t)],rim:a=>{const r=.168*(1+.054*Math.cos(4*a+Math.PI)),x=Math.cos(a)*r*1.04,y=Math.sin(a)*r*.98;return Math.hypot(x,y<-.14?-.14:y)},tube:.0155,grip:.05,up:1.12,down:1.3,
 gas:{c:[.28,.315,.752],tilt:.49},brake:{c:[.40,.315,.752],tilt:.49},rest:{c:[.50,.30,.74],tilt:.62},gear:{p:[.03,.565,.27]},start:{p:[0,.452,.183],n:[0,.96,-.28]},nitro:{p:[.165,.69,.455],n:[0,.25,-.97]}};
