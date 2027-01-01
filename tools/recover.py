"""Восстановить src из готового Pereval.html (если исходники не положили): python3 tools/recover.py файл.html"""
import sys,re,json,base64,pathlib
R=pathlib.Path(__file__).resolve().parent.parent; rd=lambda n:(R/n).read_text(encoding='utf8')
p=open(sys.argv[1],encoding='utf8').read(); v=int(re.search(r'<!--PEREVAL (\d+)-->',p)[1])
rel=None
p=p.replace('<!--PEREVAL %d-->'%v,'',1).replace('<script type="text/plain" id="app-js">','<script type="module">',1)
i=p.rindex('<script>(async()=>{const V='); p=p[:i]+p[p.index('</script>',i)+9:]
names=set(re.findall(r'@@ASSET_([a-zA-Z0-9.]+)@@',''.join(rd('src/'+f) for f in('game.js','layout.html','style.css','parts.js','drag.js','engine.js','talk.js','cabin.js','world.js','hero.js'))))
for n in sorted(names):
    b=base64.b64encode((R/'assets'/n).read_bytes()).decode(); assert b in p,n; p=p.replace(b,'@@ASSET_%s@@'%n)
a=p.index('<script type="module">')+22; z=p.rindex('</script>'); js=p[a:z].replace('<\\/script','</script'); html=p[:a]+'@@JS@@'+p[z:]
ven=rd('vendor/three.js')+';'; assert js.startswith(ven),'движок изменён'; js=js[len(ven):]
m=re.search(r'const VER=(\d+),NOTES=(\[.*?\]);',js); notes=json.loads(m[2]); js=js.replace(m[0],'const VER=__VER__,NOTES=__NOTES__;',1)
fs=['update.js','engine.js','game.js','parts.js','drag.js','talk.js','cabin.js','world.js','hero.js']; cut=[0]
for f in fs[1:]:
    h=rd('src/'+f)[:60]; assert js.count(h)==1,(f,js.count(h)); cut.append(js.index(h))
cut.append(len(js))
css0=rd('src/style.css'); k=css0[:80]; s=html.index(k); e=html.index('</style>',s); css=html[s:e]; html=html[:s]+'@@CSS@@'+html[e:]
out={f:js[cut[i]:cut[i+1]] for i,f in enumerate(fs)}; out['style.css']=css; out['layout.html']=html
for f,t in out.items():
    print(f,len(rd('src/'+f)),'->',len(t)); (R/'src'/f).write_text(t,encoding='utf8')
(R/'release.json').write_text(json.dumps({'v':v,'notes':notes},ensure_ascii=False,indent=1),encoding='utf8')
