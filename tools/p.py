import sys
class P:
    def __init__(s,f='src/game.js'): s.f=f; s.t=open(f,encoding='utf8').read()
    def r(s,a,b,n=1):
        c=s.t.count(a)
        if c!=n: print('!! count',c,'need',n,':',a[:90].replace('\n','\\n')); sys.exit(1)
        s.t=s.t.replace(a,b); return s
    def cut(s,a,b,new):
        i=s.t.index(a); j=s.t.index(b,i); assert s.t.count(a)==1,('dup',a[:60]); s.t=s.t[:i]+new+s.t[j:]; return s
    def save(s): open(s.f,'w',encoding='utf8').write(s.t)
