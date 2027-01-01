// gcc -O2 -shared -fPIC core.c -o core.so -lm ; эрозия водой, осыпание, поиск пути по склонам
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static uint32_t S=12345;static double R(){S^=S<<13;S^=S>>17;S^=S<<5;return (S>>8)/16777216.0;}
void erode(float*H,const float*K,int n,float cell,int drops){
 for(int d=0;d<drops;d++){double x=2+R()*(n-5),y=2+R()*(n-5),vx=0,vy=0,s=0,sp=1,w=1;
  for(int i=0;i<90;i++){int a=x,b=y,c=b*n+a;double fx=x-a,fy=y-b,h00=H[c],h10=H[c+1],h01=H[c+n],h11=H[c+n+1];
   double gx=((h10-h00)*(1-fy)+(h11-h01)*fy)/cell,gy=((h01-h00)*(1-fx)+(h11-h10)*fx)/cell,h0=h00*(1-fx)*(1-fy)+h10*fx*(1-fy)+h01*(1-fx)*fy+h11*fx*fy;
   vx=vx*.25-gx*.75;vy=vy*.25-gy*.75;double l=sqrt(vx*vx+vy*vy);if(l<1e-5)break;vx/=l;vy/=l;x+=vx;y+=vy;if(x<2||y<2||x>n-3||y>n-3)break;
   int a2=x,b2=y,c2=b2*n+a2;double f2=x-a2,g2=y-b2,h1=H[c2]*(1-f2)*(1-g2)+H[c2+1]*f2*(1-g2)+H[c2+n]*(1-f2)*g2+H[c2+n+1]*f2*g2,dh=h1-h0;
   if(h1<-2)break;
   double cap=fmax(-dh,.15)*sp*w*1.1,e;if(s>cap||dh>0)e=-(dh>0?fmin(dh,s):(s-cap)*.25);else e=fmin((cap-s)*.22,-dh);e*=K[c];
   s+=e;H[c]-=e*(1-fx)*(1-fy);H[c+1]-=e*fx*(1-fy);H[c+n]-=e*(1-fx)*fy;H[c+n+1]-=e*fx*fy;sp=sqrt(fmax(.05,sp*sp-dh*.06));w*=.985;}}
}
void slump(float*H,const float*K,int n,float lim,int it){for(int t=0;t<it;t++)for(int y=1;y<n-1;y++)for(int x=1;x<n-1;x++){int c=y*n+x;int o[2]={1,n};for(int k=0;k<2;k++){float d=H[c]-H[c+o[k]];if(fabsf(d)>lim){float e=(d-copysignf(lim,d))*.25f;H[c]-=e*K[c];H[c+o[k]]+=e*K[c+o[k]];}}}}
typedef struct{float f;int i;}N;static void push(N*h,int*n,N v){int i=(*n)++;while(i){int p=(i-1)/2;if(h[p].f<=v.f)break;h[i]=h[p];i=p;}h[i]=v;}
static N pop(N*h,int*n){N t=h[0],v=h[--(*n)];int i=0;for(;;){int c=2*i+1;if(c>=*n)break;if(c+1<*n&&h[c+1].f<h[c].f)c++;if(h[c].f>=v.f)break;h[i]=h[c];i=c;}h[i]=v;return t;}
// H высоты в клетках n×n, used: 1 там, где дорога уже есть, edge: биты занятых направлений, ban: запрет
int route(const float*H,const float*ban,const uint8_t*edge,int n,float cell,int a,int b,float gmax,float reuse,float straight,int*out){
 static const int DX[8]={1,1,0,-1,-1,-1,0,1},DY[8]={0,1,1,1,0,-1,-1,-1};int m=n*n;float*G=malloc(m*8*4);int*P=malloc(m*8*4);char*done=calloc(m*8,1);for(int i=0;i<m*8;i++)G[i]=1e18;N*h=malloc(sizeof(N)*m*40);int hn=0;
 for(int d=0;d<8;d++){G[a*8+d]=0;P[a*8+d]=-1;push(h,&hn,(N){0,a*8+d});}int end=-1;int bx=b%n,by=b/n;
 while(hn){N q=pop(h,&hn);int s=q.i;if(done[s])continue;done[s]=1;int c=s/8,d0=s%8;if(c==b){end=s;break;}int x=c%n,y=c/n;
  for(int d=0;d<8;d++){int t=abs(d-d0);if(t>4)t=8-t;if(t>2&&c!=a)continue;int X=x+DX[d],Y=y+DY[d];if(X<1||Y<1||X>=n-1||Y>=n-1)continue;int c2=Y*n+X;if(ban[c2]>=1e6)continue;
   int has=edge[c]>>d&1;if((d&1)&&!has){int p=y*n+X,q2=Y*n+x;int dd=-1;for(int k=0;k<8;k++)if(x==X+DX[k]&&Y==y+DY[k])dd=k;if(dd>=0&&(edge[p]>>dd&1))continue;}
   float L=cell*((d&1)?1.41421f:1.f),g=fabsf(H[c2]-H[c])/L,o=g/gmax;float w=L*(1+ban[c2]+1.5f*o*o+(o>1?40*(o-1):0))+cell*straight*t*t;if(has)w*=reuse;
   float f=G[s]+w;int s2=c2*8+d;if(f<G[s2]){G[s2]=f;P[s2]=s;push(h,&hn,(N){f+.9f*(reuse<1?reuse:1)*cell*(float)hypot(X-bx,Y-by),s2});}}}
 int k=0;for(int s=end;s>=0;s=P[s])out[k++]=s/8;free(G);free(P);free(done);free(h);return k;}
