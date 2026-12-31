// управление и звук: выбор руления, ползунок под пальцем, запись звука гонки
import {open} from './lib.mjs';import fs from 'fs';
const {b,c,p,er}=await open(process.argv[2],JSON.stringify({gq:1,ver:99,hn:9,own:[...Array(11).keys()],car:+(process.argv[3]||0)}),{width:914,height:411},{hasTouch:true,isMobile:true,deviceScaleFactor:1.3});
await p.click('#go');console.log('выбор виден',await p.isVisible('#cst'));await p.screenshot({path:'/tmp/c1.png'});await p.click('#cst [data-v="2"]');await p.waitForTimeout(300);
console.log('гонка',await p.evaluate(()=>!!__g.race),'руление',await p.evaluate(()=>__g.S.ctl.st));
const st=n=>p.evaluate(n=>{const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.R.render=()=>{};for(let i=0;i<n;i++)g.step(1/60);},n);await st(560);
const cdp=await c.newCDPSession(p);const T=(t,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t=='touchEnd'?[]:[{x,y,id:1}]});
await T('touchStart',250,250);await T('touchMove',290,255);await st(20);console.log('вправо',await p.evaluate(()=>__g.me.inp.s.toFixed(2)));await p.evaluate(()=>{__g.R.render=__g.rr;__g.step(1/60)});await p.screenshot({path:'/tmp/c2.png'});
await T('touchMove',150,255);await st(10);console.log('влево с края',await p.evaluate(()=>__g.me.inp.s.toFixed(2)));await T('touchMove',175,255);await st(3);console.log('чуть назад',await p.evaluate(()=>__g.me.inp.s.toFixed(2)));await T('touchEnd');await st(5);console.log('отпустил',await p.evaluate(()=>__g.me.inp.s.toFixed(2)));
await T('touchStart',846,340);await st(3);console.log('тормоз',await p.evaluate(()=>__g.me.inp.b));await T('touchEnd');
await p.evaluate(()=>{__g.R.render=()=>{};const m=__g.snd;m.start()});await p.waitForFunction(()=>__g.snd.v?.me?.on||(__g.step(1/60),0),0,{polling:100,timeout:60000}).catch(()=>console.log('нет голоса'));
const sr=await p.evaluate(async()=>{const m=__g.snd,c=m.c;await c.resume();window.REC=[];const n=c.createScriptProcessor(4096,1,1);n.onaudioprocess=e=>REC.push(e.inputBuffer.getChannelData(0).slice());m.m.connect(n);n.connect(c.destination);let l=performance.now();__g.keys.add('g');window.iv=setInterval(()=>{const t=performance.now();let d=Math.min(.1,(t-l)/1000);l=t;__g.step(d)},16);return c.sampleRate});
await p.waitForTimeout(4000);await p.evaluate(()=>__g.keys.add('b'));await p.waitForTimeout(1500);await p.evaluate(()=>__g.keys.delete('b'));await p.waitForTimeout(5000);
const a=await p.evaluate(()=>{clearInterval(iv);const n=REC.length*4096,o=new Int16Array(n);REC.forEach((r,i)=>r.forEach((v,k)=>o[i*4096+k]=Math.max(-1,Math.min(1,v))*32767));let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)});fs.writeFileSync('/tmp/rec.raw',Buffer.from(a,'base64'));console.log('частота',sr,await p.evaluate(()=>[__g.snd.work!=null,Object.keys(__g.snd.eng)]));
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
