import re,base64,sys
h=open('dist/orig17.html',encoding='utf8').read()
for v,n in re.findall(r'var (\w+) = "data:audio/mpeg;base64,@@ASSET_(\d\d\.mp3)@@"',open('src/game.js',encoding='utf8').read()):
    m=re.search(r'var '+v+r'\s*=\s*"data:audio/mpeg;base64,([A-Za-z0-9+/=]+)"',h)
    if m: open('assets/'+n,'wb').write(base64.b64decode(m[1]))
    print(n,bool(m))
