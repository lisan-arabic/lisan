import numpy as np,sys
from check import *
from collections import Counter
sel=eval(sys.argv[2]); h,it=decode(sys.argv[1],int(sys.argv[3]) if len(sys.argv)>3 else 0); O,D=rays(h); st=sel.get(5,0)
i=[x for x in it if x['k'] not in('glass','lens') and (x['s']==0 or x['n']==(st if x['s']==5 else sel.get(x['s'],0)) and (x['on'] is None or st in x['on']))]
o=0;P=[];T=[];w=[]
for j,x in enumerate(i): P.append(x['P']);T.append(x['T']+o);o+=len(x['P']);w.append(np.full(len(x['T']),j))
P,T,w=np.vstack(P),np.vstack(T),np.concatenate(w); t,q=rt.BVH(P,T).cast(O,D,50.); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); hit=q>=0; bk=hit.copy(); bk[hit]=np.einsum('ij,ij->i',n[q[hit]],D[hit])>0
c=Counter(); ex={}
for a,p in zip(q[bk],(O+D*t[:,None])[bk]):
    x=i[w[a]]
    if x['k'] in SKIN: k=(x['s'],x['n'],x['k'],x['z']); c[k]+=1; ex.setdefault(k,[]).append(p)
for k,v in c.most_common(8): print(k,v,np.round(np.median(ex[k],0),2))
if len(sys.argv)>4: # куда смотрят лучи
    c=Counter(); ex={}
    for a,p,d in zip(q[bk],(O+D*t[:,None])[bk],D[bk]):
        x=i[w[a]]
        if x['k'] in SKIN and (x['s'],x['n'])==(0,0): k=tuple(np.round(d,2)); c[k]+=1; ex.setdefault(k,[]).append(p)
    for k,v in c.most_common(8): e=np.array(ex[k]); print(k,v,np.round(e.min(0),2),np.round(np.median(e,0),2),np.round(e.max(0),2))
