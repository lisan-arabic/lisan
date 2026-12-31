// Проверяет страницу так, как её видит приложение: тот же адрес, та же подпись браузера.
import {chromium} from 'playwright-core';import fs from 'fs';import {execSync} from 'child_process';
execSync('unzip -p dist/Pereval.apk assets/game.html > /tmp/game.html');const html=fs.readFileSync('/tmp/game.html');
const up=process.argv[2]&&fs.readFileSync(process.argv[2]+'/version.json'),upH=process.argv[2]&&fs.readFileSync(process.argv[2]+'/Pereval.html');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 PerevalApp'});let upOn=false;
await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.host=='appassets.androidplatform.net')return u.pathname=='/'?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):r.fulfill({status:404,body:''});if(upOn&&u.host=='raw.githubusercontent.com')return r.fulfill({body:u.pathname.endsWith('json')?up:upH,headers:{'access-control-allow-origin':'*'}});return r.abort()});
const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));await p.addInitScript(()=>{window.__shared=[];window.PerevalAndroid={share:t=>__shared.push(t)};window.__noadapt=1;window.requestAnimationFrame=()=>0});
const ready=()=>p.waitForFunction(()=>window.__g&&!document.querySelector('#boot'),0,{polling:200,timeout:60000});
await p.goto('https://appassets.androidplatform.net/');await ready();const v=()=>p.textContent('#upv');console.log('запуск',await v(),'защищённая страница',await p.evaluate(()=>isSecureContext));
const back=()=>p.evaluate(()=>window.__back());console.log('назад в меню',await back());await p.click('#cti');console.log('из настроек',await back(),await p.isVisible('#menu'));await p.click('#gar');console.log('из гаража',await back(),await p.isVisible('#menu'));
await p.evaluate(()=>{const g=__g;g.R.render=()=>{};g.offline({track:0,gm:0,laps:1,wx:0});for(let i=0;i<500;i++)g.step(1/60)});console.log('в гонке пауза',await back(),await p.isVisible('#pause'),'снова',await back(),await p.isVisible('#pause'));
await p.evaluate(()=>{__g.S.pts=777;document.querySelector('#px').click()});await p.click('#on');await p.click('#mk');await p.click('#shr');console.log('позвать',await p.evaluate(()=>__shared));await back();
await p.evaluate(()=>localStorage.pereval=JSON.stringify(__g.S));
if(up){upOn=true;await p.reload();await ready();await p.waitForTimeout(9000);await ready();console.log('само обновилось внутри приложения',await v(),'очки целы',await p.evaluate(()=>__g.S.pts))}
console.log('ERR',er);await b.close();
