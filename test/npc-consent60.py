"""Real Chromium first-run consent and ordinary game start; no model download."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':900,'height':440},has_touch=True,is_mobile=True)
    weights=[]; errors=[]
    p.on('request',lambda req: weights.append(req.url) if 'huggingface.co' in req.url or '@wllama' in req.url else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',lambda r:r.abort())
    p.add_init_script('''window.__noadapt=1;window.requestAnimationFrame=f=>0;localStorage.pereval=JSON.stringify({q21:1,gq:0,ver:99,hn:9,steer23:1,car:10,own:[10],pts:1000});''')
    p.goto(Path(sys.argv[1]).resolve().as_uri(),wait_until='domcontentloaded',timeout=120000)
    p.locator('#npcModel60').wait_for(timeout=120000)
    assert '1,1 ГБ' in p.locator('#npcModel60').inner_text()
    assert not weights
    p.get_by_role('button',name='Не сейчас',exact=True).click()
    assert p.evaluate('localStorage.perevalNpcModel60')=='later'
    assert not p.locator('#npcModel60').count()
    p.locator('#big48').evaluate('e=>e.click()')
    p.wait_for_function('!!__g.world?.big',timeout=120000,polling=200)
    assert not weights and not errors
    print('PASS: first-run consent, no model download, dismiss and start city, no page errors')
    b.close()
