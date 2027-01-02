#include <math.h>
#include <string.h>
// V: экранные x,y и глубина; C цвет по вершине 0..1
void rast(const float*V,const float*C,const int*T,int nt,int W,int H,float*Z,float*I){
 #pragma omp parallel for schedule(static)
 for(int band=0;band<8;band++){int y0=band*H/8,y1=(band+1)*H/8;
 for(int t=0;t<nt;t++){const float*a=V+3*T[3*t],*b=V+3*T[3*t+1],*c=V+3*T[3*t+2];float d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabsf(d)<1e-9)continue;
  float mnx=fminf(a[0],fminf(b[0],c[0])),mxx=fmaxf(a[0],fmaxf(b[0],c[0])),mny=fminf(a[1],fminf(b[1],c[1])),mxy=fmaxf(a[1],fmaxf(b[1],c[1]));
  int X0=mnx<0?0:(int)mnx,X1=mxx>=W?W-1:(int)mxx+1,Y0=mny<y0?y0:(int)mny,Y1=mxy>=y1?y1-1:(int)mxy+1;if(X1>=W)X1=W-1;if(Y1>=y1)Y1=y1-1;
  for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){float px=x+.5f,py=y+.5f;float u=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(py-a[1]))/d,v=((b[0]-a[0])*(py-a[1])-(px-a[0])*(b[1]-a[1]))/d,w=1-u-v;if(u<-1e-4||v<-1e-4||w<-1e-4)continue;
   float z=w*a[2]+u*b[2]+v*c[2];int i=y*W+x;if(z<Z[i]){Z[i]=z;const float*p=C+3*T[3*t],*q=C+3*T[3*t+1],*r=C+3*T[3*t+2];for(int k=0;k<3;k++)I[3*i+k]=w*p[k]+u*q[k]+v*r[k];}}}}}
