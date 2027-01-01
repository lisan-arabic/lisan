import {createRequire} from 'module';const r=createRequire('/home/claude/p18/test/lib.mjs');let pw;try{pw=r('playwright')}catch{pw=r('playwright-core')}
const src=(await import('fs')).readFileSync('/home/claude/p18/test/lib.mjs','utf8');const ex=src.match(/executablePath:\s*([^,}]+)/)?.[1];
const b=await pw.chromium.launch({executablePath:ex?eval(ex):undefined,args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1200,height:540},deviceScaleFactor:2});
for(const s of process.argv[2].split(',')){await p.goto('file:///home/claude/ui/ui.html?s='+s);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);await p.screenshot({path:`/home/claude/ui/out/${s}.png`})}await b.close();
