// Своя математика мастерской: тонкая пластина, контуры, триангуляция, лучи. Сборка: native/build.sh
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include <float.h>
typedef double D; typedef long double LD;
#define MX(a,b) ((a)>(b)?(a):(b))
#define MN(a,b) ((a)<(b)?(a):(b))

// ---------- наименьшие квадраты с ленточной матрицей: строки по m ненулевых
int band_lsq(int n,int bw,int rows,int m,const int*ix,const D*cf,const D*rhs,D*x){
  int W=bw+1; D*A=calloc((size_t)n*W,8); if(!A)return 1; memset(x,0,8*n);
  for(int r=0;r<rows;r++){const int*I=ix+(size_t)r*m;const D*C=cf+(size_t)r*m;for(int a=0;a<m;a++){if(C[a]==0)continue;x[I[a]]+=C[a]*rhs[r];for(int b=0;b<m;b++){if(C[b]==0||I[b]>I[a])continue;int d=I[a]-I[b];if(d>bw){free(A);return 2;}A[(size_t)I[a]*W+(bw-d)]+=C[a]*C[b];}}}
  for(int i=0;i<n;i++)A[(size_t)i*W+bw]+=1e-12;
  // Холецкий по строкам
  for(int i=0;i<n;i++){D*ai=A+(size_t)i*W;int j0=MX(0,i-bw);
    for(int j=j0;j<i;j++){D*aj=A+(size_t)j*W;int k0=MX(j0,j-bw);D s=ai[bw-(i-j)];const D*p=ai+bw-i+k0,*q=aj+bw-j+k0;int c=j-k0;D t=0;
      #pragma omp simd reduction(+:t)
      for(int k=0;k<c;k++)t+=p[k]*q[k];
      ai[bw-(i-j)]=(s-t)*aj[bw];}
    D s=ai[bw];for(int k=j0;k<i;k++){D v=ai[bw-(i-k)];s-=v*v;}if(!(s>0)){free(A);return 3;}ai[bw]=1/sqrt(s);}
  for(int i=0;i<n;i++){D*ai=A+(size_t)i*W;D s=x[i];for(int k=MX(0,i-bw);k<i;k++)s-=ai[bw-(i-k)]*x[k];x[i]=s*ai[bw];}
  for(int i=n-1;i>=0;i--){D*ai=A+(size_t)i*W;x[i]*=ai[bw];D v=x[i];for(int k=MX(0,i-bw);k<i;k++)x[k]-=ai[bw-(i-k)]*v;}
  free(A);return 0;}

void nearest(const D*P,int n,const D*Q,int m,D*out){
  #pragma omp parallel for
  for(int i=0;i<m;i++){D b=1e300;for(int j=0;j<n;j++){D x=P[2*j]-Q[2*i],y=P[2*j+1]-Q[2*i+1],d=x*x+y*y;if(d<b)b=d;}out[i]=sqrt(b);}}

// ---------- контуры: общая раскладка отрезков. e: n отрезков (x0,y0,x1,y1), wa, wb вклад в обмотку
typedef struct{D t,x,y;}SP; typedef struct{SP*p;int n,c;}SPL;
static void push(SPL*l,D t,D x,D y){if(l->n==l->c){l->c=l->c?l->c*2:4;l->p=realloc(l->p,l->c*sizeof(SP));}l->p[l->n++]=(SP){t,x,y};}
static int csp(const void*a,const void*b){D x=((SP*)a)->t-((SP*)b)->t;return x<0?-1:x>0;}
typedef struct{int a,b,wa,wb;}ED; static int ced(const void*a,const void*b){const ED*p=a,*q=b;return p->a!=q->a?(p->a<q->a?-1:1):p->b!=q->b?(p->b<q->b?-1:1):0;}
static D*VX;static int vn,vc;static int*HT;static int hm;
static unsigned hk(long long i,long long j){return (unsigned)((i*73856093LL)^(j*19349663LL))&hm;}
#define EPS 2e-9
static int vid(D x,D y){long long i=floor(x/1e-8),j=floor(y/1e-8);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){unsigned h=hk(i+a,j+b);while(HT[h]>=0){int v=HT[h];if(fabs(VX[2*v]-x)<EPS&&fabs(VX[2*v+1]-y)<EPS)return v;h=(h+1)&hm;}}
  if(vn==vc){vc*=2;VX=realloc(VX,16*vc);}VX[2*vn]=x;VX[2*vn+1]=y;unsigned h=hk(i,j);while(HT[h]>=0)h=(h+1)&hm;HT[h]=vn;return vn++;}
static int inside(int a,int b,int op){int A=a>0,B=b>0;switch(op){case 0:return A||B;case 1:return A&&B;case 2:return A&&!B;case 3:return (a!=0);case 4:return (a&1)!=0;}return 0;}
// ответ: направленные отрезки, материал слева. возвращает число; выход выделяет сам, забрать ov_get
static D*OUT;static int*OE;static int on_;
int overlay(const D*e,const int*wa,const int*wb,int n,int op){
  SPL*L=calloc(n,sizeof(SPL)); D x0=1e300,y0=1e300,x1=-1e300,y1=-1e300; for(int i=0;i<n;i++)for(int k=0;k<4;k+=2){x0=MN(x0,e[4*i+k]);x1=MX(x1,e[4*i+k]);y0=MN(y0,e[4*i+k+1]);y1=MX(y1,e[4*i+k+1]);}
  int G=MN(400,MX(1,(int)sqrt(n*2.)));D gx=(x1-x0)/G+1e-12,gy=(y1-y0)/G+1e-12;int*cnt=calloc(G*G+1,4);
  #define CELLS(i,BODY){int i0=(int)((MN(e[4*i],e[4*i+2])-EPS*2-x0)/gx),i1=(int)((MX(e[4*i],e[4*i+2])+EPS*2-x0)/gx),j0=(int)((MN(e[4*i+1],e[4*i+3])-EPS*2-y0)/gy),j1=(int)((MX(e[4*i+1],e[4*i+3])+EPS*2-y0)/gy);i0=MX(0,i0);j0=MX(0,j0);i1=MN(G-1,i1);j1=MN(G-1,j1);for(int p=i0;p<=i1;p++)for(int q=j0;q<=j1;q++){int c=p*G+q;BODY}}
  for(int i=0;i<n;i++)CELLS(i,cnt[c+1]++;) for(int i=0;i<G*G;i++)cnt[i+1]+=cnt[i]; int*cl=malloc(4*(cnt[G*G]+1)),*at=malloc(4*(G*G+1));memcpy(at,cnt,4*(G*G+1));for(int i=0;i<n;i++)CELLS(i,cl[at[c]++]=i;)
  int*seen=malloc(4*n);for(int i=0;i<n;i++)seen[i]=-1;
  for(int i=0;i<n;i++){D ax=e[4*i],ay=e[4*i+1],bx=e[4*i+2],by=e[4*i+3],dx=bx-ax,dy=by-ay,l=sqrt(dx*dx+dy*dy);if(l<1e-12)continue;
    CELLS(i,for(int z=cnt[c];z<cnt[c+1];z++){int j=cl[z];if(j<=i||seen[j]==i)continue;seen[j]=i;D cx=e[4*j];D cy=e[4*j+1];D ex=e[4*j+2];D ey=e[4*j+3];
      if(MX(cx,ex)<MN(ax,bx)-EPS||MN(cx,ex)>MX(ax,bx)+EPS||MX(cy,ey)<MN(ay,by)-EPS||MN(cy,ey)>MX(ay,by)+EPS)continue;
      D fx=ex-cx;D fy=ey-cy;D m=sqrt(fx*fx+fy*fy);if(m<1e-12)continue;
      D s1=(dx*(cy-ay)-dy*(cx-ax))/l;D s2=(dx*(ey-ay)-dy*(ex-ax))/l;D r1=(fx*(ay-cy)-fy*(ax-cx))/m;D r2=(fx*(by-cy)-fy*(bx-cx))/m;int hit=0;
      if(fabs(s1)<EPS){D t=((cx-ax)*dx+(cy-ay)*dy)/(l*l);if(t*l>-EPS&&t*l<l+EPS){push(L+i,t,cx,cy);hit=1;}}
      if(fabs(s2)<EPS){D t=((ex-ax)*dx+(ey-ay)*dy)/(l*l);if(t*l>-EPS&&t*l<l+EPS){push(L+i,t,ex,ey);hit=1;}}
      if(fabs(r1)<EPS){D t=((ax-cx)*fx+(ay-cy)*fy)/(m*m);if(t*m>-EPS&&t*m<m+EPS){push(L+j,t,ax,ay);hit=1;}}
      if(fabs(r2)<EPS){D t=((bx-cx)*fx+(by-cy)*fy)/(m*m);if(t*m>-EPS&&t*m<m+EPS){push(L+j,t,bx,by);hit=1;}}
      if(!hit&&((s1>0)!=(s2>0))&&((r1>0)!=(r2>0))){D t=r1/(r1-r2);D u=s1/(s1-s2);D x=ax+dx*t;D y=ay+dy*t;push(L+i,t,x,y);push(L+j,u,x,y);}
    })}
  vc=n*3+16;VX=malloc(16*vc);vn=0;hm=1;while(hm<n*12+64)hm*=2;HT=malloc(4*hm);memset(HT,255,4*hm);hm--;
  int ec=n*3+16,en=0;ED*E=malloc(ec*sizeof(ED));
  for(int i=0;i<n;i++){vid(e[4*i],e[4*i+1]);}
  for(int i=0;i<n;i++){int a=vid(e[4*i],e[4*i+1]),b=vid(e[4*i+2],e[4*i+3]);if(L[i].n>1)qsort(L[i].p,L[i].n,sizeof(SP),csp);int p=a;for(int k=0;k<=L[i].n;k++){int q=k<L[i].n?vid(L[i].p[k].x,L[i].p[k].y):b;if(q==p)continue;if(en==ec){ec*=2;E=realloc(E,ec*sizeof(ED));}int s=p<q?1:-1;E[en++]=s>0?(ED){p,q,wa[i],wb[i]}:(ED){q,p,-wa[i],-wb[i]};p=q;}free(L[i].p);}
  free(L);free(cnt);free(cl);free(at);free(seen);free(HT);
  qsort(E,en,sizeof(ED),ced);int m=0;for(int i=0;i<en;i++){if(m&&E[m-1].a==E[i].a&&E[m-1].b==E[i].b){E[m-1].wa+=E[i].wa;E[m-1].wb+=E[i].wb;}else E[m++]=E[i];}int k=0;for(int i=0;i<m;i++)if(E[i].wa||E[i].wb)E[k++]=E[i];en=k;
  OE=malloc(8*(en+1));on_=0;char*keep=calloc(en+1,1);
  // ускорение лучей: полосы по y и по x
  int S=MX(1,MN(2000,en/4));int*sc[2],*sl[2];D lo[2]={x0-1e-9,y0-1e-9},st[2]={(x1-x0+2e-9)/S,(y1-y0+2e-9)/S};
  for(int ax=0;ax<2;ax++){sc[ax]=calloc(S+2,4);for(int ps=0;ps<2;ps++){if(ps){for(int i=0;i<S;i++)sc[ax][i+1]+=sc[ax][i];sl[ax]=malloc(4*(sc[ax][S]+1));}for(int i=en-1;i>=0;i--){D a=VX[2*E[i].a+ax],b=VX[2*E[i].b+ax];int u=MX(0,MN(S-1,(int)((MN(a,b)-lo[ax])/st[ax]))),v=MX(0,MN(S-1,(int)((MX(a,b)-lo[ax])/st[ax])));for(int q=u;q<=v;q++)if(!ps)sc[ax][q]++;else sl[ax][--sc[ax][q]]=i;}}}
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<en;i++){D ax=VX[2*E[i].a],ay=VX[2*E[i].a+1],bx=VX[2*E[i].b],by=VX[2*E[i].b+1],mx=(ax+bx)/2,my=(ay+by)/2;int w=0,v=0;int vert=fabs(by-ay)>=fabs(bx-ax);
    int axs=vert?1:0;D c=vert?my:mx;int q=MX(0,MN(S-1,(int)((c-lo[axs])/st[axs])));
    for(int z=sc[axs][q];z<sc[axs][q+1];z++){int j=sl[axs][z];if(j==i)continue;D p0=VX[2*E[j].a],q0=VX[2*E[j].a+1],p1=VX[2*E[j].b],q1=VX[2*E[j].b+1];
      if(vert){if((q0<=my)==(q1<=my))continue;D x=p0+(p1-p0)*(my-q0)/(q1-q0);if(x>mx){int s=q1>q0?1:-1;w+=s*E[j].wa;v+=s*E[j].wb;}}
      else{if((p0<=mx)==(p1<=mx))continue;D y=q0+(q1-q0)*(mx-p0)/(p1-p0);if(y>my){int s=p1<p0?1:-1;w+=s*E[j].wa;v+=s*E[j].wb;}}}
    // w: обмотка справа от отрезка по лучу (сторона +x или +y); другая сторона = w + свой вклад
    int up=vert?(by>ay):(bx<ax);int s=up?1:-1;int w2=w+s*E[i].wa,v2=v+s*E[i].wb;int inP=inside(w,v,op),inM=inside(w2,v2,op);if(inP==inM)continue;
    // слева от a->b: для up (вверх) слева -x; для vert=0,up (влево) слева -y
    int leftIn=up?inM:inP;keep[i]=leftIn?1:2;}
  for(int i=0;i<en;i++)if(keep[i]){OE[2*on_]=keep[i]==1?E[i].a:E[i].b;OE[2*on_+1]=keep[i]==1?E[i].b:E[i].a;on_++;}
  free(keep);free(E);for(int a=0;a<2;a++){free(sc[a]);free(sl[a]);}
  return on_;}
int ov_nv(){return vn;}
void ov_get(D*v,int*e){memcpy(v,VX,16*vn);memcpy(e,OE,8*on_);free(VX);free(OE);}
// сборка колец: ring[i] номер кольца для шага, порядок в ord, возвращает число колец
int rings(const D*v,int nv,const int*e,int ne,int*ord,int*start){
  int*hd=malloc(4*(nv+1)),*nx=malloc(4*ne);memset(hd,255,4*(nv+1));char*us=calloc(ne,1);for(int i=ne-1;i>=0;i--){nx[i]=hd[e[2*i]];hd[e[2*i]]=i;}
  int o=0,r=0;for(int i=0;i<ne;i++){if(us[i])continue;start[r++]=o;int c=i;while(1){us[c]=1;ord[o++]=e[2*c];int b=e[2*c+1];D dx=v[2*e[2*c]]-v[2*b],dy=v[2*e[2*c]+1]-v[2*b+1];int best=-1;D ba=1e9;for(int j=hd[b];j>=0;j=nx[j]){if(us[j]&&j!=i)continue;D ux=v[2*e[2*j+1]]-v[2*b],uy=v[2*e[2*j+1]+1]-v[2*b+1];D an=-atan2(dx*uy-dy*ux,dx*ux+dy*uy);if(an<=1e-12)an+=2*M_PI;if(an<ba){ba=an;best=j;}}if(best<0||best==i)break;c=best;}}
  start[r]=o;free(hd);free(nx);free(us);return r;}
void pip(const D*e,int n,const D*q,int m,char*out){ // чётность пересечений
  #pragma omp parallel for
  for(int i=0;i<m;i++){int c=0;D x=q[2*i],y=q[2*i+1];for(int j=0;j<n;j++){D a=e[4*j+1],b=e[4*j+3];if((a<=y)!=(b<=y)&&e[4*j]+(e[4*j+2]-e[4*j])*(y-a)/(b-a)>x)c^=1;}out[i]=c;}}

// ---------- триангуляция с обязательными отрезками и ровными треугольниками внутри
typedef struct{int v[3],n[3];char c[3];char in;}TR; static TR*T;static int tn,tc;static D*P;static int pn,pc;static int*VT;static int last;
static LD ori(int a,int b,D x,D y){return ((LD)P[2*a]-x)*((LD)P[2*b+1]-y)-((LD)P[2*a+1]-y)*((LD)P[2*b]-x);}
static LD ori3(int a,int b,int c){return ori(a,b,P[2*c],P[2*c+1]);}
static int incirc(int a,int b,int c,int d){LD ax=(LD)P[2*a]-P[2*d],ay=(LD)P[2*a+1]-P[2*d+1],bx=(LD)P[2*b]-P[2*d],by=(LD)P[2*b+1]-P[2*d+1],cx=(LD)P[2*c]-P[2*d],cy=(LD)P[2*c+1]-P[2*d+1];LD A=ax*ax+ay*ay,B=bx*bx+by*by,C=cx*cx+cy*cy;return ax*(by*C-B*cy)-ay*(bx*C-B*cx)+A*(bx*cy-by*cx)>1e-22L;}
static int nt(){if(tn==tc){tc*=2;T=realloc(T,tc*sizeof(TR));}return tn++;}
static void lk(int t,int o,int w){if(t<0)return;for(int k=0;k<3;k++)if(T[t].n[k]==o){T[t].n[k]=w;return;}}
static int ki(int t,int o){for(int k=0;k<3;k++)if(T[t].n[k]==o)return k;return -1;}
// ребро k треугольника против вершины k. переворот
static void flip(int t,int k){int u=T[t].n[k],j=ki(u,t);int a=T[t].v[k],b=T[t].v[(k+1)%3],c=T[t].v[(k+2)%3],d=T[u].v[j];int tab=T[t].n[(k+2)%3],tca=T[t].n[(k+1)%3];char cab=T[t].c[(k+2)%3],cca=T[t].c[(k+1)%3];
  int jb=0;for(int q=0;q<3;q++)if(T[u].v[q]==b)jb=q;int jc=0;for(int q=0;q<3;q++)if(T[u].v[q]==c)jc=q;int ubd=T[u].n[jc],ucd=T[u].n[jb];char cbd=T[u].c[jc],ccd=T[u].c[jb];char in=T[t].in;
  T[t]=(TR){{a,b,d},{ubd,u,tab},{cbd,0,cab},in};T[u]=(TR){{a,d,c},{ucd,tca,t},{ccd,cca,0},in};lk(ubd,u,t);lk(tca,t,u);VT[a]=t;VT[b]=t;VT[d]=t;VT[c]=u;}
static int STK[1<<16];
static void legal(int p,int*s,int n){while(n){int t=s[--n];int k=-1;for(int q=0;q<3;q++)if(T[t].v[q]==p)k=q;if(k<0)continue;int u=T[t].n[k];if(u<0||T[t].c[k])continue;int j=ki(u,t);int d=T[u].v[j];if(incirc(T[t].v[0],T[t].v[1],T[t].v[2],d)){flip(t,k);if(n<65000){s[n++]=t;s[n++]=u;}}}}
// поиск; stop=1 не пересекать обязательные рёбра. возвращает треугольник, *e ребро, на котором лежит точка, или -1
static int loc(D x,D y,int t,int stop,int*ed){*ed=-1;for(int it=0;it<4*tn+100;it++){int mv=0;int r=it%3;*ed=-1;for(int z=0;z<3;z++){int k=(z+r)%3;LD o=ori(T[t].v[(k+1)%3],T[t].v[(k+2)%3],x,y);if(o<-1e-20L){if(stop&&T[t].c[k])return -1;if(T[t].n[k]<0)return -1;t=T[t].n[k];mv=1;break;}if(o<=1e-20L)*ed=k;}if(!mv)return t;}return -1;}
static int addp(D x,D y){if(pn==pc){pc*=2;P=realloc(P,16*pc);VT=realloc(VT,4*pc);}P[2*pn]=x;P[2*pn+1]=y;return pn++;}
static void insert(int p,int t,int ed){if(ed<0){int a=T[t].v[0],b=T[t].v[1],c=T[t].v[2];TR o=T[t];int u=nt(),w=nt();T[t]=(TR){{p,a,b},{o.n[2],u,w},{o.c[2],0,0},o.in};T[u]=(TR){{p,b,c},{o.n[0],w,t},{o.c[0],0,0},o.in};T[w]=(TR){{p,c,a},{o.n[1],t,u},{o.c[1],0,0},o.in};lk(o.n[0],t,u);lk(o.n[1],t,w);VT[p]=t;VT[a]=t;VT[b]=t;VT[c]=u;int s[1<<12];s[0]=t;s[1]=u;s[2]=w;memcpy(STK,s,12);legal(p,STK,3);}
  else{int u=T[t].n[ed];char cc=T[t].c[ed];TR o=T[t];int a=o.v[ed],b=o.v[(ed+1)%3],c=o.v[(ed+2)%3];int w=nt();o=T[t];T[t]=(TR){{p,a,b},{o.n[(ed+2)%3],-1,w},{o.c[(ed+2)%3],cc,0},o.in};T[w]=(TR){{p,c,a},{o.n[(ed+1)%3],t,-1},{o.c[(ed+1)%3],0,cc},o.in};lk(o.n[(ed+1)%3],t,w);VT[p]=t;VT[a]=t;VT[b]=t;VT[c]=w;STK[0]=t;STK[1]=w;int n=2;
    if(u>=0){int j=ki(u,t);TR q=T[u];int d=q.v[j];/* u: d, c, b */int z=nt();q=T[u];T[u]=(TR){{p,b,d},{-1,z,t},{0,0,cc},q.in};/* ребро b-d против c */int jc=0,jb=0;for(int i=0;i<3;i++){if(q.v[i]==c)jc=i;if(q.v[i]==b)jb=i;}T[u].n[0]=q.n[jc];T[u].c[0]=q.c[jc];T[z]=(TR){{p,d,c},{q.n[jb],w,u},{q.c[jb],cc,0},q.in};lk(q.n[jb],u,z);T[t].n[1]=u;T[w].n[2]=z;T[t].c[1]=cc;VT[d]=u;STK[n++]=u;STK[n++]=z;}legal(p,STK,n);}}
static int findedge(int a,int b,int*k){int t=VT[a],s=t;do{for(int q=0;q<3;q++)if(T[t].v[q]==a){if(T[t].v[(q+1)%3]==b){*k=(q+2)%3;return t;}if(T[t].v[(q+2)%3]==b){*k=(q+1)%3;return t;}int nx=T[t].n[(q+1)%3];t=nx;break;}}while(t>=0&&t!=s);return -1;}
static int segm(int a,int b){for(int guard=0;guard<100000;guard++){int k;int t=findedge(a,b,&k);if(t>=0){T[t].c[k]=1;int u=T[t].n[k];if(u>=0)T[u].c[ki(u,t)]=1;return 0;}
    // найти треугольник у a, через который уходит отрезок
    t=VT[a];int s=t,kk=-1;do{int q=0;for(q=0;q<3;q++)if(T[t].v[q]==a)break;int p1=T[t].v[(q+1)%3],p2=T[t].v[(q+2)%3];LD o1=ori3(a,b,p1),o2=ori3(a,b,p2);if(o1<0&&o2>0){kk=q;break;}
      if(o1==0&&((LD)(P[2*p1]-P[2*a])*(P[2*b]-P[2*a])+(LD)(P[2*p1+1]-P[2*a+1])*(P[2*b+1]-P[2*a+1]))>0&&p1!=b){segm(a,p1);return segm(p1,b);}
      t=T[t].n[(q+1)%3];}while(t>=0&&t!=s);
    if(kk<0)return 1;
    // идти вдоль, переворачивать первое возможное выпуклое ребро
    int done=0;int k0=kk;for(int step=0;step<10000;step++){int u=T[t].n[k0];if(u<0)return 2;if(T[t].c[k0])return 3;int j=ki(u,t);int A=T[t].v[k0],B=T[t].v[(k0+1)%3],C=T[t].v[(k0+2)%3],E_=T[u].v[j];
      if(E_!=b&&ori3(a,b,E_)==0){segm(a,E_);return segm(E_,b);}
      if(ori3(A,B,E_)>1e-24L&&ori3(A,E_,C)>1e-24L){ // выпуклый
        // переворот полезен, если новое ребро A-E не пересекает отрезок или случайно
        LD oa=A==a?0:ori3(a,b,A),oe=E_==b?0:ori3(a,b,E_);if((oa>=0&&oe>=0)||(oa<=0&&oe<=0)||rand()%3==0||step==0&&rand()%2){flip(t,k0);done=1;break;}}
      // дальше через u
      if(E_==b){if(!done){/* последний: начать заново со случайностью */}break;}LD oe=ori3(a,b,E_);int jb=0,jc=0;for(int i=0;i<3;i++){if(T[u].v[i]==B)jb=i;if(T[u].v[i]==C)jc=i;}int nk=oe>0?( /* E слева: выход через ребро B-E, против C */ jc):jb;t=u;k0=nk;}
  }return 4;}
static D CC[2];
static D badness(int t,D amax,D cosm,int*why){D ax=P[2*T[t].v[0]],ay=P[2*T[t].v[0]+1],bx=P[2*T[t].v[1]],by=P[2*T[t].v[1]+1],cx=P[2*T[t].v[2]],cy=P[2*T[t].v[2]+1];D ar=((bx-ax)*(cy-ay)-(by-ay)*(cx-ax))/2;D a2=(bx-cx)*(bx-cx)+(by-cy)*(by-cy),b2=(ax-cx)*(ax-cx)+(ay-cy)*(ay-cy),c2=(bx-ax)*(bx-ax)+(by-ay)*(by-ay);D sh=MN(a2,MN(b2,c2));D r2=a2*b2*c2/(16*ar*ar+1e-300);D q=r2/sh;*why=0;if(ar>amax){*why=1;return ar/amax+10;}if(q>cosm&&!(sh<2.25e-4&&q<40)){*why=2;return q;}return 0;}
// pts: nin точек, seg; area<=0 без доводки. возврат числа треугольников, получить tri_get
int triang(const D*pts,int nin,const int*seg,int ns,D area,D minang,int*remap){
  srand(7);pc=nin*3+64;P=malloc(16*pc);VT=malloc(4*pc);pn=0;tc=pc*3;T=malloc(tc*sizeof(TR));tn=0;D x0=1e300,y0=1e300,x1=-1e300,y1=-1e300;for(int i=0;i<nin;i++){x0=MN(x0,pts[2*i]);x1=MX(x1,pts[2*i]);y0=MN(y0,pts[2*i+1]);y1=MX(y1,pts[2*i+1]);}D w=MX(x1-x0,y1-y0)*20+1,cx=(x0+x1)/2,cy=(y0+y1)/2;
  for(int i=0;i<nin;i++)addp(pts[2*i],pts[2*i+1]);int s0=addp(cx-w,cy-w),s1=addp(cx+w,cy-w),s2=addp(cx,cy+w);T[tn++]=(TR){{s0,s1,s2},{-1,-1,-1},{0,0,0},0};VT[s0]=VT[s1]=VT[s2]=0;
  int*od=malloc(4*nin);for(int i=0;i<nin;i++)od[i]=i;for(int i=nin-1;i>0;i--){int j=rand()%(i+1),q=od[i];od[i]=od[j];od[j]=q;}
  for(int i=0;i<nin;i++)remap[i]=i;
  for(int z=0;z<nin;z++){int i=od[z],ed;int t=loc(P[2*i],P[2*i+1],tn-1,0,&ed);if(t<0){free(od);return -1;}int dup=-1;for(int k=0;k<3;k++){int v=T[t].v[k];if(fabs(P[2*v]-P[2*i])<1e-11&&fabs(P[2*v+1]-P[2*i+1])<1e-11)dup=v;}if(dup>=0){remap[i]=dup;continue;}insert(i,t,ed);}free(od);
  int bad=0;for(int i=0;i<ns;i++){int a=remap[seg[2*i]],b=remap[seg[2*i+1]];if(a!=b&&segm(a,b))bad++;}
  // восстановить Делоне после вставки отрезков
  for(int ps=0;ps<6;ps++){int ch=0;for(int t=0;t<tn;t++)for(int k=0;k<3;k++){int u=T[t].n[k];if(u<0||T[t].c[k])continue;int j=ki(u,t),A=T[t].v[k],B=T[t].v[(k+1)%3],C=T[t].v[(k+2)%3],E_=T[u].v[j];if(ori3(A,B,E_)>1e-22L&&ori3(A,E_,C)>1e-22L&&incirc(T[t].v[0],T[t].v[1],T[t].v[2],E_)){flip(t,k);ch++;}}if(!ch)break;}
  // внутри или снаружи: чётность обязательных рёбер
  {char*vis=calloc(tn,1);int*q=malloc(4*tn),h=0,n=0;q[n++]=VT[s0];vis[VT[s0]]=1;T[VT[s0]].in=0;while(h<n){int t=q[h++];for(int k=0;k<3;k++){int u=T[t].n[k];if(u<0||vis[u])continue;vis[u]=1;T[u].in=T[t].in^T[t].c[k];q[n++]=u;}}free(vis);free(q);}
  if(area>0){D s=sin(minang*M_PI/180);D lim=1/(4*s*s);int cap=pn*12+4000;
    for(int ps=0;ps<60&&pn<cap;ps++){int add=0,N=tn;for(int t=0;t<N&&pn<cap;t++){if(!T[t].in)continue;int why;if(badness(t,area,lim,&why)<=0)continue;
        D ax=P[2*T[t].v[0]],ay=P[2*T[t].v[0]+1],bx=P[2*T[t].v[1]]-ax,by=P[2*T[t].v[1]+1]-ay,dx=P[2*T[t].v[2]]-ax,dy=P[2*T[t].v[2]+1]-ay;D d=2*(bx*dy-by*dx);if(!(d>1e-18))continue;D ux=(dy*(bx*bx+by*by)-by*(dx*dx+dy*dy))/d,uy=(bx*(dx*dx+dy*dy)-dx*(bx*bx+by*by))/d;D R=sqrt(ux*ux+uy*uy);int ed;int tt=loc(ax+ux,ay+uy,t,1,&ed);D px=ax+ux,py=ay+uy;
        if(tt<0||!T[tt].in||ed>=0&&T[tt].c[ed]){if(why!=1)continue;px=ax+(bx+dx)/3;py=ay+(by+dy)/3;tt=t;ed=-1;R=1e9;}
        // не ближе к вершинам и кромке, чем треть размера
        D mn=1e300;for(int k=0;k<3;k++){int v=T[tt].v[k];D e=hypot(P[2*v]-px,P[2*v+1]-py);mn=MN(mn,e);}D ml=1e300;for(int k=0;k<3;k++){int a=T[t].v[k],b=T[t].v[(k+1)%3];ml=MN(ml,hypot(P[2*a]-P[2*b],P[2*a+1]-P[2*b+1]));}if(mn<ml*.6)continue;int enc=0;
        for(int k=0;k<3;k++){if(!T[tt].c[k])continue;int a=T[tt].v[(k+1)%3],b=T[tt].v[(k+2)%3];D l=hypot(P[2*a]-P[2*b],P[2*a+1]-P[2*b+1]);D h=fabs((D)ori(a,b,px,py))/l;if(h<l*.30)enc=1;}if(enc)continue;
        int p=addp(px,py);insert(p,tt,ed);add++;}if(!add)break;}}
  int m=0;for(int t=0;t<tn;t++)if(T[t].in){T[m++]=T[t];}tn=m;return bad?-1000-bad:m;}
int tri_np(){return pn;}
void tri_get(D*p,int*t,int nin){memcpy(p,P,16*pn);for(int i=0;i<tn;i++)memcpy(t+3*i,T[i].v,12);free(P);free(T);free(VT);}
