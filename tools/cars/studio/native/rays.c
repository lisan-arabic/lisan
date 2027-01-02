// Лучи: тени в вершинах, проверки пересечений и просмотр машины в студии
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef float F; typedef struct{F x,y,z;}V3;
static V3 v(F x,F y,F z){return (V3){x,y,z};} static V3 add(V3 a,V3 b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V3 sub(V3 a,V3 b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static V3 mul(V3 a,F k){return v(a.x*k,a.y*k,a.z*k);} static V3 had(V3 a,V3 b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} static F dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V3 crs(V3 a,V3 b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} static V3 nrm(V3 a){return mul(a,1/sqrtf(dot(a,a)+1e-20f));}
typedef struct{F lo[3],hi[3];int l,n;}ND; // n>0 лист: l начало; иначе дети l,l+1
typedef struct{V3 a,e1,e2;int id;}TT; typedef struct{ND*nd;int nn;TT*t;int n;}BV;
static _Thread_local int axs;static int cm(const void*a,const void*b){const TT*p=a,*q=b;const F*x=(F*)&p->a,*y=(F*)&q->a,*x1=(F*)&p->e1,*y1=(F*)&q->e1,*x2=(F*)&p->e2,*y2=(F*)&q->e2;F u=x[axs]*3+x1[axs]+x2[axs],w=y[axs]*3+y1[axs]+y2[axs];return u<w?-1:u>w;}
static void bnd(TT*t,int n,F*lo,F*hi){for(int k=0;k<3;k++){lo[k]=1e9;hi[k]=-1e9;}for(int i=0;i<n;i++){F*a=(F*)&t[i].a,*b=(F*)&t[i].e1,*c=(F*)&t[i].e2;for(int k=0;k<3;k++){F p=a[k],q=a[k]+b[k],r=a[k]+c[k];lo[k]=fminf(lo[k],fminf(p,fminf(q,r)));hi[k]=fmaxf(hi[k],fmaxf(p,fmaxf(q,r)));}}}
static void bld(BV*b,int i,int s,int n){ND*d=b->nd+i;bnd(b->t+s,n,d->lo,d->hi);if(n<=4){d->l=s;d->n=n;return;}
  int bx=-1;F bc=1e30,bp=0;for(int k=0;k<3;k++){F L=d->lo[k],H=d->hi[k];if(H-L<1e-7)continue;enum{B=16};int c[B]={0};F lo[B][3],hi[B][3];for(int q=0;q<B;q++)for(int z=0;z<3;z++){lo[q][z]=1e9;hi[q][z]=-1e9;}
    for(int j=s;j<s+n;j++){F*a=(F*)&b->t[j].a,*e=(F*)&b->t[j].e1,*f=(F*)&b->t[j].e2;int q=(a[k]+(e[k]+f[k])/3-L)/(H-L)*B;q=q<0?0:q>B-1?B-1:q;c[q]++;for(int z=0;z<3;z++){F p=a[z],r=a[z]+e[z],w=a[z]+f[z];lo[q][z]=fminf(lo[q][z],fminf(p,fminf(r,w)));hi[q][z]=fmaxf(hi[q][z],fmaxf(p,fmaxf(r,w)));}}
    for(int q=1;q<B;q++){F s0=0,s1=0;for(int side=0;side<2;side++){F l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};int m=0;for(int w=side?q:0;w<(side?B:q);w++){m+=c[w];for(int z=0;z<3;z++){l[z]=fminf(l[z],lo[w][z]);h[z]=fmaxf(h[z],hi[w][z]);}}F x=h[0]-l[0],y=h[1]-l[1],zz=h[2]-l[2];F ar=m?(x*y+y*zz+zz*x)*m:1e25;if(side)s1=ar;else s0=ar;}if(s0+s1<bc){bc=s0+s1;bx=k;bp=L+(H-L)*q/B;}}}
  int m=s;if(bx>=0){for(int j=s;j<s+n;j++){F*a=(F*)&b->t[j].a,*e=(F*)&b->t[j].e1,*f=(F*)&b->t[j].e2;F L=d->lo[bx],H=d->hi[bx];int q=(a[bx]+(e[bx]+f[bx])/3-L)/(H-L)*16,Q=(bp-L)/(H-L)*16+.5f;q=q>15?15:q;if(q<Q){TT t=b->t[j];b->t[j]=b->t[m];b->t[m++]=t;}}}
  if(m==s||m==s+n){axs=bx<0?0:bx;qsort(b->t+s,n,sizeof(TT),cm);m=s+n/2;}
  int l;
  #pragma omp atomic capture
  {l=b->nn;b->nn+=2;}
  d->l=l;d->n=0;
  #pragma omp task if(n>4000)
  bld(b,l,s,m-s);
  bld(b,l+1,m,s+n-m);}
BV*bv_new(const F*P,const int*T,int n){BV*b=calloc(1,sizeof(BV));b->t=malloc(n*sizeof(TT)+1);b->n=n;for(int i=0;i<n;i++){const F*p=P+3*T[3*i],*q=P+3*T[3*i+1],*r=P+3*T[3*i+2];b->t[i]=(TT){v(p[0],p[1],p[2]),v(q[0]-p[0],q[1]-p[1],q[2]-p[2]),v(r[0]-p[0],r[1]-p[1],r[2]-p[2]),i};}b->nd=malloc((2*n+2)*sizeof(ND));b->nn=1;if(n){
  #pragma omp parallel
  #pragma omp single
  bld(b,0,0,n);}
  return b;}
void bv_free(BV*b){free(b->t);free(b->nd);free(b);}
static int hit(const BV*b,V3 o,V3 d,F tmin,F tmax,F*th,F*uh,F*vh){if(!b->n)return -1;int st[64],s=0,best=-1;F id[3]={1/(d.x==0?1e-12f:d.x),1/(d.y==0?1e-12f:d.y),1/(d.z==0?1e-12f:d.z)},oo[3]={o.x,o.y,o.z};st[s++]=0;
  while(s){const ND*n=b->nd+st[--s];F t0=tmin,t1=tmax;for(int k=0;k<3;k++){F a=(n->lo[k]-oo[k])*id[k],c=(n->hi[k]-oo[k])*id[k];t0=fmaxf(t0,fminf(a,c));t1=fminf(t1,fmaxf(a,c));}if(t0>t1*1.00001f)continue;
    if(n->n){for(int i=n->l;i<n->l+n->n;i++){const TT*t=b->t+i;V3 p=crs(d,t->e2);F det=dot(t->e1,p);if(fabsf(det)<1e-14f)continue;F iv=1/det;V3 q=sub(o,t->a);F u=dot(q,p)*iv;if(u<-1e-6f||u>1.000001f)continue;V3 r=crs(q,t->e1);F w=dot(d,r)*iv;if(w<-1e-6f||u+w>1.000001f)continue;F tt=dot(t->e2,r)*iv;if(tt>tmin&&tt<tmax){tmax=tt;best=t->id;*uh=u;*vh=w;}}}
    else if(s<62){const ND*A=b->nd+n->l,*B=A+1;F w=(A->lo[0]+A->hi[0]-B->lo[0]-B->hi[0])*d.x+(A->lo[1]+A->hi[1]-B->lo[1]-B->hi[1])*d.y+(A->lo[2]+A->hi[2]-B->lo[2]-B->hi[2])*d.z;int f=w<0;st[s++]=n->l+f;st[s++]=n->l+1-f;}}
  *th=tmax;return best;}
// тени: доля открытого полушария
void bv_ao(const BV*b,const F*P,const F*N,int n,F far,int K,F*out){
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<n;i++){V3 p=v(P[3*i],P[3*i+1],P[3*i+2]),m=v(N[3*i],N[3*i+1],N[3*i+2]);V3 o=add(p,mul(m,.003f));F h=0;int s=0;for(int k=0;k<K;k++){F z=1-2*(k+.5f)/K,r=sqrtf(1-z*z),a=M_PI*(1+sqrtf(5))*(k+.5f);V3 d=add(v(cosf(a)*r,sinf(a)*r,z),mul(m,1.02f));if(dot(d,d)<.0025f)continue;d=nrm(d);F t,u,w;int q=hit(b,o,d,0,far,&t,&u,&w);s++;if(q>=0)h+=1-t/far;}out[i]=1-h/s;}}
// лучи списком: ближайшее попадание
void bv_cast(const BV*b,const F*O,const F*Dr,int n,F tmin,F far,F*t,int*id){
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<n;i++){F u,w;id[i]=hit(b,v(O[3*i],O[3*i+1],O[3*i+2]),v(Dr[3*i],Dr[3*i+1],Dr[3*i+2]),tmin,far,t+i,&u,&w);}}
// расстояние от точек до сетки
static F ptd(V3 p,const TT*t){V3 ab=t->e1,ac=t->e2,ap=sub(p,t->a);F d1=dot(ab,ap),d2=dot(ac,ap);if(d1<=0&&d2<=0)return dot(ap,ap);V3 bp=sub(ap,ab);F d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return dot(bp,bp);F vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){V3 q=sub(ap,mul(ab,d1/(d1-d3)));return dot(q,q);}V3 cp=sub(ap,ac);F d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return dot(cp,cp);F vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){V3 q=sub(ap,mul(ac,d2/(d2-d6)));return dot(q,q);}F va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){F w=(d4-d3)/((d4-d3)+(d5-d6));V3 q=sub(bp,mul(sub(ac,ab),w));return dot(q,q);}V3 n=nrm(crs(ab,ac));F h=dot(n,ap);return h*h;}
void bv_dist(const BV*b,const F*P,int n,F mx,F*out){
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<n;i++){V3 p=v(P[3*i],P[3*i+1],P[3*i+2]);F q[3]={p.x,p.y,p.z},best=mx*mx;int st[64],s=0;st[s++]=0;while(s){const ND*d=b->nd+st[--s];F m=0;for(int k=0;k<3;k++){F e=fmaxf(0,fmaxf(d->lo[k]-q[k],q[k]-d->hi[k]));m+=e*e;}if(m>=best)continue;if(d->n){for(int j=d->l;j<d->l+d->n;j++)best=fminf(best,ptd(p,b->t+j));}else if(s<62){st[s++]=d->l;st[s++]=d->l+1;}}out[i]=sqrtf(best);}}

// ---------- просмотр
typedef struct{F c[3],metal,rough,coat,emit,alpha;}MT;
static inline F rnd(uint32_t*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216);}
static V3 env(V3 o,V3 d,int spec){V3 c=mul(v(.10f,.115f,.13f),.55f+.45f*d.y);// длинные лампы на потолке и большие экраны по бокам
  if(d.y>.02f){F t=(4.2f-o.y)/d.y;F x=o.x+d.x*t,z=o.z+d.z*t;if(fabsf(z)<4.6f)for(int i=0;i<4;i++){F X=-3+2*i;if(fabsf(x-X)<.16f)c=add(c,v(16,16,16.4f));}}
  if(fabsf(d.x)>.02f){F t=((d.x>0?6:-6)-o.x)/d.x;F y=o.y+d.y*t,z=o.z+d.z*t;if(t>0&&y>.9f&&y<2.6f&&fabsf(z)<4.5f)c=add(c,v(2.1f,2.15f,2.25f));}
  if(fabsf(d.z)>.02f){F t=((d.z>0?7:-7)-o.z)/d.z;F y=o.y+d.y*t,x=o.x+d.x*t;if(t>0&&y>1.9f&&y<2.9f&&fabsf(x)<3.5f)c=add(c,v(2.6f,2.6f,2.7f));}
  return c;}
static V3 refl(V3 d,V3 n){return sub(d,mul(n,2*dot(d,n)));}
static V3 irr(V3 n){F u=.5f+.5f*n.y;return add(mul(v(.16f,.18f,.20f),.5f+.5f*u),add(mul(v(1.5f,1.5f,1.52f),fmaxf(0,n.y)*.8f+.10f),mul(v(.75f,.77f,.8f),n.x*n.x*.55f+n.z*n.z*.25f)));}
typedef struct{const BV*b;const F*N,*C,*ao;const int*T,*mat;const MT*M;}SC;
static V3 shade(const SC*s,V3 o,V3 d,int dp){V3 th=v(1,1,1),acc=v(0,0,0);for(int pass=0;pass<5;pass++){F t,a,w;int i=hit(s->b,o,d,1e-4f,1e4f,&t,&a,&w);F tf=d.y<-1e-4f?-o.y/d.y:1e9f;
    if(i<0||tf<t){if(tf>40||tf<0)return add(acc,had(th,env(o,d,1)));V3 p=add(o,mul(d,tf));F sh=1;if(dp<1){F q,x,y;int k=0;for(int j=0;j<5;j++){V3 r=nrm(v(j==1?.5f:j==2?-.5f:0,1,j==3?.5f:j==4?-.5f:0));if(hit(s->b,p,r,1e-3f,3,&q,&x,&y)>=0)k++;}sh=1-k*.19f;}V3 c=mul(irr(v(0,1,0)),.07f*sh);if(dp<1){F f=.05f+.5f*powf(1-fabsf(d.y),5);c=add(c,mul(shade(s,add(p,v(0,1e-3f,0)),v(d.x,-d.y,d.z),dp+1),f*.6f));}return add(acc,had(th,c));}
    const int*q=s->T+3*i;const MT*m=s->M+s->mat[i];F e=1-a-w;V3 n=nrm(v(s->N[3*q[0]]*e+s->N[3*q[1]]*a+s->N[3*q[2]]*w,s->N[3*q[0]+1]*e+s->N[3*q[1]+1]*a+s->N[3*q[2]+1]*w,s->N[3*q[0]+2]*e+s->N[3*q[1]+2]*a+s->N[3*q[2]+2]*w));if(dot(n,d)>0)n=mul(n,-1);V3 p=add(o,mul(d,t));F ao=s->ao[q[0]]*e+s->ao[q[1]]*a+s->ao[q[2]]*w;
    V3 c=m->c[0]>=0?v(m->c[0],m->c[1],m->c[2]):v(s->C[3*q[0]],s->C[3*q[0]+1],s->C[3*q[0]+2]);if(m->emit>0)return add(acc,had(th,mul(c,m->emit)));
    F cs=fabsf(dot(n,d)),f5=powf(1-cs,5),fr=.04f+.96f*f5;
    if(m->alpha<1){F al=m->alpha+(1-m->alpha)*f5;V3 rc=dp<2?shade(s,add(p,mul(n,1e-3f)),refl(d,n),dp+2):env(p,refl(d,n),1);acc=add(acc,had(th,mul(rc,fr+.04f)));acc=add(acc,had(th,mul(had(c,irr(n)),al)));th=mul(th,(1-al));if(th.x<.03f)return acc;o=add(p,mul(d,1e-3f));continue;}
    V3 dif=mul(had(c,irr(n)),ao*(1-m->metal*.8f));V3 rd=refl(d,n);V3 sp;F g=m->coat>0?fr*m->coat:fr*(1-m->rough)*(1-m->rough);int need=m->metal>.3f||m->coat>0||m->rough<.2f;
    if(need&&dp<2)sp=shade(s,add(p,mul(n,1e-3f)),rd,dp+1);else sp=mul(irr(rd),.6f);
    F rb=m->rough;V3 blur=mul(add(mul(sp,1-rb),mul(irr(rd),rb)),.35f+.65f*ao);V3 mc=had(add(c,mul(sub(v(1,1,1),c),f5*.5f)),blur);
    return add(acc,had(th,add(dif,add(mul(mc,m->metal),mul(sp,g*(.3f+.7f*ao))))));}
  return acc;}
void bv_render(const BV*b,const F*N,const F*C,const F*ao,const int*T,const int*mat,const MT*M,const F*cam,int W,int H,int ss,F*out){SC s={b,N,C,ao,T,mat,M};
  V3 eye=v(cam[0],cam[1],cam[2]),at=v(cam[3],cam[4],cam[5]),f=nrm(sub(at,eye)),r=nrm(crs(f,v(0,1,0))),u=crs(r,f);F k=tanf(cam[6]*M_PI/360);
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){V3 acc=v(0,0,0);for(int q=0;q<ss*ss;q++){F px=((x+(q%ss+.5f)/ss)/W*2-1)*k,py=(1-(y+(q/ss+.5f)/ss)/H*2)*k*H/W;V3 c=shade(&s,eye,nrm(add(f,add(mul(r,px),mul(u,py)))),0);acc=add(acc,v(fminf(c.x,3),fminf(c.y,3),fminf(c.z,3)));}
    F*q=out+3*(y*W+x);q[0]=acc.x/(ss*ss);q[1]=acc.y/(ss*ss);q[2]=acc.z/(ss*ss);}}
