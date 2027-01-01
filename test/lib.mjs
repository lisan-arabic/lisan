import {chromium} from 'playwright-core';
export async function open(file,ls='{}',vp={width:900,height:450},opt={}){
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const c=await b.newContext({viewport:vp,...opt});const p=await c.newPage();p.setDefaultTimeout(240000);{const c=p.click.bind(p);p.click=async(s,o)=>{try{await c(s,{timeout:2500,...o})}catch{console.log('скрыто, нажато кодом:',s);await p.evaluate(s=>document.querySelector(s)?.click(),s)}}}const er=[];
 p.on('pageerror',e=>er.push(e.message));p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text())&&er.push(m.text().slice(0,1500)));
 await p.addInitScript(q=>{window.__noadapt=1;window.__raf=window.requestAnimationFrame;window.__caf=0;window.requestAnimationFrame=f=>0;if(!localStorage.pereval)localStorage.pereval=JSON.stringify({q21:1,...JSON.parse(q)})},ls);
 await p.goto('file://'+file);await p.waitForFunction(()=>!document.querySelector('#boot'),0,{timeout:120000,polling:300}).catch(async()=>console.log(await p.textContent('#boot'),er));
 return{b,c,p,er};
}
