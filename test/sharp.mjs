// чёткость гаража и гонки на экране как у телефона 2400x1080
import {open} from './lib.mjs';
const {b,p,er}=await open(process.argv[2],JSON.stringify({gq:0,ver:99,hn:9,own:[0]}),{width:914,height:411},{hasTouch:true,isMobile:true,deviceScaleFactor:2.625});
const st=n=>p.evaluate(n=>{const g=__g;g.rr=g.rr||g.R.render.bind(g.R);g.R.render=()=>{};for(let i=0;i<n;i++)g.step(1/30);g.R.render=g.rr;window.__raf(t=>0);dispatchEvent(new Event('resize'));g.step(1/60)},n);
await p.click('#gar');await st(40);console.log('гараж',await p.evaluate(()=>__g.R.getPixelRatio()));await p.screenshot({path:'/tmp/g1.png'});
await p.evaluate(()=>__g.offline({track:0,gm:0,laps:1,wx:0}));await st(300);console.log('гонка',await p.evaluate(()=>__g.R.getPixelRatio()));await p.screenshot({path:'/tmp/g2.png'});
console.log(er.filter(e=>!/resource/.test(e)));await b.close();
