// Упрощение сетки: стягивание рёбер по квадрикам, швы и края остаются на месте
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef double D; typedef struct{D a[10];}Q; // xx xy xz x yy yz y zz z 1
static void qadd(Q*q,D x,D y,D z,D d,D w){D*a=q->a;a[0]+=w*x*x;a[1]+=w*x*y;a[2]+=w*x*z;a[3]+=w*x*d;a[4]+=w*y*y;a[5]+=w*y*z;a[6]+=w*y*d;a[7]+=w*z*z;a[8]+=w*z*d;a[9]+=w*d*d;}
static D qev(const Q*q,const D*p){const D*a=q->a;D x=p[0],y=p[1],z=p[2];return a[0]*x*x+2*a[1]*x*y+2*a[2]*x*z+2*a[3]*x+a[4]*y*y+2*a[5]*y*z+2*a[6]*y+a[7]*z*z+2*a[8]*z+a[9];}
typedef struct{float e;int a,b;}CE; static int cc(const void*a,const void*b){float x=((CE*)a)->e,y=((CE*)b)->e;return x<y?-1:x>y;}
static void fnv(const D*p,const int*t,D*n){const D*a=p+3*t[0],*b=p+3*t[1],*c=p+3*t[2];D ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];n[0]=uy*vz-uz*vy;n[1]=uz*vx-ux*vz;n[2]=ux*vy-uy*vx;}
// P позиции по pid, A признаки (nn чисел) по вершине, vp: вершина->pid. T изменяется на месте; возвращает число треугольников
int simplify(const D*P,int np,const float*A,int na,const int*vp,int nv,int*T,int nt,int target,D maxe,D wa){
  Q*q=calloc(np,sizeof(Q));D*ar=calloc(np,8);char*gd=calloc(np,1);D*gs=calloc(np,8),*gj=calloc(np,24);int*pt=malloc(12*nt);char*bo=calloc(np,1),*dead=calloc(nt,1);int alive=nt;D lim=maxe*maxe;
  #define RP(t) {pt[3*(t)]=vp[T[3*(t)]];pt[3*(t)+1]=vp[T[3*(t)+1]];pt[3*(t)+2]=vp[T[3*(t)+2]];}
  for(int t=0;t<nt;t++)RP(t)
  int*st=malloc(4*(np+1)),*li=malloc(12*nt+4);int*mk=malloc(4*np);char*tch=malloc(np);CE*ce=malloc(sizeof(CE)*(np+1));
  for(int pass=0;pass<200&&alive>target;pass++){
    memset(st,0,4*(np+1));int n=0;for(int t=0;t<nt;t++)if(!dead[t]){if(n!=t){memcpy(T+3*n,T+3*t,12);memcpy(pt+3*n,pt+3*t,12);}n++;}nt=n;memset(dead,0,nt);
    for(int i=0;i<3*nt;i++)st[pt[i]+1]++;for(int i=0;i<np;i++)st[i+1]+=st[i];{int*at=malloc(4*np);memcpy(at,st,4*np);for(int i=0;i<3*nt;i++)li[at[pt[i]]++]=i/3;free(at);}
    if(pass==0){for(int t=0;t<nt;t++){D m[3];fnv(P,pt+3*t,m);D l=sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]);if(l<1e-16)continue;D w=l/2;const D*p=P+3*pt[3*t];D d=-(m[0]*p[0]+m[1]*p[1]+m[2]*p[2])/l;for(int k=0;k<3;k++){qadd(q+pt[3*t+k],m[0]/l,m[1]/l,m[2]/l,d,w);ar[pt[3*t+k]]+=w;}}
      memset(mk,255,4*np);for(int a=0;a<np;a++)for(int z=st[a];z<st[a+1];z++){int t=li[z];for(int k=0;k<3;k++)if(pt[3*t+k]==a)for(int s=1;s<3;s++){int b=pt[3*t+(k+s)%3];int c=0;for(int y=st[a];y<st[a+1];y++){int u=li[y];if(pt[3*u]==b||pt[3*u+1]==b||pt[3*u+2]==b)c++;}if(c!=2){bo[a]=1;bo[b]=1;if(a<b&&c==1){D m[3];fnv(P,pt+3*t,m);D ex=P[3*b]-P[3*a],ey=P[3*b+1]-P[3*a+1],ez=P[3*b+2]-P[3*a+2];D x=ey*m[2]-ez*m[1],y2=ez*m[0]-ex*m[2],z2=ex*m[1]-ey*m[0],l=sqrt(x*x+y2*y2+z2*z2),L=ex*ex+ey*ey+ez*ez;if(l>1e-18){x/=l;y2/=l;z2/=l;D d=-(x*P[3*a]+y2*P[3*a+1]+z2*P[3*a+2]);qadd(q+a,x,y2,z2,d,L*8);qadd(q+b,x,y2,z2,d,L*8);}}}}}}
    int nc=0;
    // у острой складки точки-сторожа держат блик: их можно двигать только вдоль складки
    D gl=(.03+maxe*20)*(.03+maxe*20);if(wa>0&&pass==0)for(int t=0;t<nt;t++)for(int k=0;k<3;k++){int i=T[3*t+k],j=T[3*t+(k+1)%3];D s=0;for(int c=0;c<3;c++){D d=A[i*na+c]-A[j*na+c];s+=d*d;}if(s>.012){const D*u=P+3*vp[i],*v=P+3*vp[j];D l2=(u[0]-v[0])*(u[0]-v[0])+(u[1]-v[1])*(u[1]-v[1])+(u[2]-v[2])*(u[2]-v[2]);if(s>250*l2){gd[vp[i]]=gd[vp[j]]=1;for(int h=0;h<2;h++){int u_=h?j:i,w_=h?i:j,g_=vp[u_];if(gs[g_]<s){gs[g_]=s;for(int c=0;c<3;c++)gj[3*g_+c]=(A[w_*na+c]-A[u_*na+c])/sqrt(s);}}}}}
    #define EDGEB(a,b,cn) {cn=0;for(int y=st[a];y<st[a+1];y++){int u=li[y];if(pt[3*u]==b||pt[3*u+1]==b||pt[3*u+2]==b)cn++;}}
    for(int a=0;a<np;a++){if(st[a]==st[a+1])continue;float be=1e30;int bb=-1;for(int z=st[a];z<st[a+1];z++){int t=li[z];for(int k=0;k<3;k++){int b=pt[3*t+k];if(b==a||(gd[a]&&(!gd[b]||gs[b]<.5*gs[a]||gj[3*a]*gj[3*b]+gj[3*a+1]*gj[3*b+1]+gj[3*a+2]*gj[3*b+2]<.6)))continue;if(gd[a]){D x=P[3*a]-P[3*b],y=P[3*a+1]-P[3*b+1],z2=P[3*a+2]-P[3*b+2];if(x*x+y*y+z2*z2>gl)continue;}if(bo[a]){if(!bo[b])continue;int c;EDGEB(a,b,c)if(c!=1)continue;}D e=qev(q+a,P+3*b)/(ar[a]+1e-12);if(e<0)e=0;
          if(wa>0){int va=-1,vb=-1;for(int j=0;j<3;j++){if(vp[T[3*t+j]]==a)va=T[3*t+j];if(vp[T[3*t+j]]==b)vb=T[3*t+j];}if(va>=0&&vb>=0){D s=0;for(int j=0;j<3;j++){D d=A[va*na+j]-A[vb*na+j];s+=d*d;}if(gd[a]&&s>.0016)continue;for(int j=3;j<na;j++){D d=A[va*na+j]-A[vb*na+j];s+=d*d;}e+=s*wa*lim;}}
          if(e<be){be=e;bb=b;}}}
      if(bb>=0&&be<=lim)ce[nc++]=(CE){be,a,bb};}
    if(!nc)break;qsort(ce,nc,sizeof(CE),cc);memset(tch,0,np);int did=0;
    int budget=nc/3+1;
    for(int i=0;i<nc&&i<=budget*2&&alive>target;i++){int a=ce[i].a,b=ce[i].b;if(tch[a]||tch[b])continue;int ok=1;int w0[8],w1[8],nw=0;
      for(int z=st[a];z<st[a+1]&&ok;z++){int t=li[z];int va=-1,vb=-1;for(int j=0;j<3;j++){if(pt[3*t+j]==a)va=T[3*t+j];if(pt[3*t+j]==b)vb=T[3*t+j];}if(vb>=0){int f=-1;for(int j=0;j<nw;j++)if(w0[j]==va)f=j;if(f<0){if(nw==8)ok=0;else{w0[nw]=va;w1[nw++]=vb;}}}}
      for(int z=st[a];z<st[a+1]&&ok;z++){int t=li[z];int k=-1,hb=0;for(int j=0;j<3;j++){if(pt[3*t+j]==a)k=j;if(pt[3*t+j]==b)hb=1;}if(hb)continue;int va=T[3*t+k],f=0;for(int j=0;j<nw;j++)if(w0[j]==va)f=1;if(!f){ok=0;break;}
        D m[3],o[3];fnv(P,pt+3*t,o);int c[3]={pt[3*t],pt[3*t+1],pt[3*t+2]};c[k]=b;fnv(P,c,m);D d=m[0]*o[0]+m[1]*o[1]+m[2]*o[2],l=sqrt((m[0]*m[0]+m[1]*m[1]+m[2]*m[2])*(o[0]*o[0]+o[1]*o[1]+o[2]*o[2]));if(d<.35*l||l<1e-20)ok=0;}
      if(!ok)continue;
      for(int z=st[a];z<st[a+1];z++){int t=li[z];for(int j=0;j<3;j++)tch[pt[3*t+j]]=1;}for(int z=st[b];z<st[b+1];z++){int t=li[z];for(int j=0;j<3;j++)tch[pt[3*t+j]]=1;}
      for(int z=st[a];z<st[a+1];z++){int t=li[z];int hb=0;for(int j=0;j<3;j++)if(pt[3*t+j]==b)hb=1;if(hb){dead[t]=1;alive--;continue;}for(int j=0;j<3;j++)if(pt[3*t+j]==a){for(int y=0;y<nw;y++)if(w0[y]==T[3*t+j]){T[3*t+j]=w1[y];break;}pt[3*t+j]=b;}}
      for(int j=0;j<10;j++)q[b].a[j]+=q[a].a[j];ar[b]+=ar[a];did++;}
    if(!did)break;}
  int n=0;for(int t=0;t<nt;t++)if(!dead[t]){if(n!=t)memcpy(T+3*n,T+3*t,12);n++;}
  free(gd);free(gs);free(gj);free(q);free(ar);free(pt);free(bo);free(dead);free(st);free(li);free(mk);free(tch);free(ce);return n;}

// порядок треугольников лентой: соседний следующим, чтобы номера и координаты шли плавно
void strip(const int*T,int nt,int nv,int*out){int*st=calloc(nv+1,4),*li=malloc(12*nt+4),*at=malloc(4*nv+4);for(int i=0;i<3*nt;i++)st[T[i]+1]++;for(int i=0;i<nv;i++)st[i+1]+=st[i];memcpy(at,st,4*nv);for(int i=0;i<3*nt;i++)li[at[T[i]]++]=i/3;char*us=calloc(nt,1);int*sk=malloc(4*(3*nt+4));int n=0,o=0;
  for(int s=0;s<nt;s++){if(us[s])continue;sk[n++]=s;while(n){int t=sk[--n];if(us[t])continue;
      while(t>=0){us[t]=1;const int*q=T+3*t;int r=0;if(o){/* начать с вершины, которой не было в прошлом */int*p=out+3*(o-1);for(int k=0;k<3;k++){int c=0;for(int j=0;j<3;j++)if(p[j]==q[k])c=1;if(!c){r=(k+1)%3;}}}for(int k=0;k<3;k++)out[3*o+k]=q[(k+r)%3];o++;int nx=-1;
        for(int k=0;k<3;k++){int a=q[k],b=q[(k+1)%3];for(int z=st[a];z<st[a+1];z++){int u=li[z];if(us[u])continue;const int*w=T+3*u;if(w[0]==b||w[1]==b||w[2]==b){if(nx<0)nx=u;else sk[n++]=u;}}}t=nx;}}}
  free(st);free(li);free(at);free(us);free(sk);}
