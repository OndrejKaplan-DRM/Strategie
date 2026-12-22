// Simulace výbuchu, kouře, plamene a prachu na mřížce a její vykreslení do listu snímků.
// gcc -O3 -march=native -ffast-math -fopenmp dym.c -o dym -lm ; ./dym druh výstup.raw   (druh: 0 výbuch, 1 kouř, 2 plamen, 3 prach)
// Kanály na bod: světlo zboku, světlo shora, žár, krytí.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define NX 88
#define NY 112
#define NZ 88
#define N (NX*NY*NZ)
#define I(x,y,z) ((x)+NX*((y)+NY*(z)))
typedef float F;
static F *u,*v,*w,*u0,*v0,*w0,*d,*d0,*t,*t0,*p,*p2,*dv,*L1,*L2,*cx,*cy,*cz,*cm;
static unsigned rs=12345; static F rnd(){rs=rs*1664525u+1013904223u;return (rs>>8)/16777216.f;}
static F *al(){return calloc(N,sizeof(F));}
static inline F smp(const F*q,F x,F y,F z){if(x<0)x=0;if(y<0)y=0;if(z<0)z=0;if(x>NX-1.001f)x=NX-1.001f;if(y>NY-1.001f)y=NY-1.001f;if(z>NZ-1.001f)z=NZ-1.001f;int i=x,j=y,k=z;F a=x-i,b=y-j,c=z-k;const F*r=q+I(i,j,k);
 return (1-c)*((1-b)*((1-a)*r[0]+a*r[1])+b*((1-a)*r[NX]+a*r[NX+1]))+c*((1-b)*((1-a)*r[NX*NY]+a*r[NX*NY+1])+b*((1-a)*r[NX*NY+NX]+a*r[NX*NY+NX+1]));}
static F h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777216.f;}
static F ns(F x,F y,F z){int i=floorf(x),j=floorf(y),k=floorf(z);F a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);F r=0;for(int q=0;q<8;q++){int ox=q&1,oy=(q>>1)&1,oz=q>>2;r+=h3(i+ox,j+oy,k+oz)*(ox?a:1-a)*(oy?b:1-b)*(oz?c:1-c);}return r;}
static F fbm(F x,F y,F z){F s=0,a=.5f;for(int i=0;i<4;i++){s+=a*ns(x,y,z);x*=2.03f;y*=2.03f;z*=2.03f;a*=.5f;}return s/.9375f;}
static void adv(F dt,F dd,F dt_,F vd){
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);F a=x-dt*u[i],b=y-dt*v[i],c=z-dt*w[i];F mx=x-.5f*dt*(u[i]+smp(u,a,b,c)),my=y-.5f*dt*(v[i]+smp(v,a,b,c)),mz=z-.5f*dt*(w[i]+smp(w,a,b,c));u0[i]=smp(u,mx,my,mz)*vd;v0[i]=smp(v,mx,my,mz)*vd;w0[i]=smp(w,mx,my,mz)*vd;d0[i]=smp(d,mx,my,mz)*dd;t0[i]=smp(t,mx,my,mz);t0[i]-=dt_*dt*(t0[i]*t0[i]*.9f+t0[i]*.12f);if(t0[i]<0)t0[i]=0;}
 F*q;q=u;u=u0;u0=q;q=v;v=v0;v0=q;q=w;w=w0;w0=q;q=d;d=d0;d0=q;q=t;t=t0;t0=q;}
static void vort(F dt,F e){
 #pragma omp parallel for
 for(int z=1;z<NZ-1;z++)for(int y=1;y<NY-1;y++)for(int x=1;x<NX-1;x++){int i=I(x,y,z);cx[i]=.5f*(w[i+NX]-w[i-NX]-v[i+NX*NY]+v[i-NX*NY]);cy[i]=.5f*(u[i+NX*NY]-u[i-NX*NY]-w[i+1]+w[i-1]);cz[i]=.5f*(v[i+1]-v[i-1]-u[i+NX]+u[i-NX]);cm[i]=sqrtf(cx[i]*cx[i]+cy[i]*cy[i]+cz[i]*cz[i]);}
 #pragma omp parallel for
 for(int z=2;z<NZ-2;z++)for(int y=2;y<NY-2;y++)for(int x=2;x<NX-2;x++){int i=I(x,y,z);F a=.5f*(cm[i+1]-cm[i-1]),b=.5f*(cm[i+NX]-cm[i-NX]),c=.5f*(cm[i+NX*NY]-cm[i-NX*NY]),l=1/(sqrtf(a*a+b*b+c*c)+1e-4f);a*=l;b*=l;c*=l;u[i]+=dt*e*(b*cz[i]-c*cy[i]);v[i]+=dt*e*(c*cx[i]-a*cz[i]);w[i]+=dt*e*(a*cy[i]-b*cx[i]);}}
static void proj(int it,int zem){
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);F a=(x<NX-1?u[i+1]:u[i])-(x?u[i-1]:u[i]),b=(y<NY-1?v[i+NX]:v[i])-(y?v[i-NX]:(zem?-v[i]:v[i])),c=(z<NZ-1?w[i+NX*NY]:w[i])-(z?w[i-NX*NY]:w[i]);dv[i]=dv[i]-.5f*(a+b+c);p[i]*=.6f;}
 for(int k=0;k<it;k++){
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);p2[i]=((x?p[i-1]:0)+(x<NX-1?p[i+1]:0)+(y?p[i-NX]:(zem?p[i]:0))+(y<NY-1?p[i+NX]:0)+(z?p[i-NX*NY]:0)+(z<NZ-1?p[i+NX*NY]:0)+dv[i])/6;}F*q=p;p=p2;p2=q;}
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);u[i]-=.5f*((x<NX-1?p[i+1]:0)-(x?p[i-1]:0));v[i]-=.5f*((y<NY-1?p[i+NX]:0)-(y?p[i-NX]:p[i]));w[i]-=.5f*((z<NZ-1?p[i+NX*NY]:0)-(z?p[i-NX*NY]:0));if(zem&&y==0&&v[i]<0)v[i]=0;}
 memset(dv,0,N*sizeof(F));}
static void svetlo(F*L,F sx,F sy,F sz,F k){ // průsvit od světla: krátký pochod mřížkou
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){F s=0,a=x,b=y,c=z;for(int q=0;q<22;q++){a+=sx*2;b+=sy*2;c+=sz*2;if(a<0||b<0||c<0||a>=NX||b>=NY||c>=NZ)break;s+=smp(d,a,b,c);}L[I(x,y,z)]=expf(-s*k*2);}}
int main(int c,char**a){int dr=atoi(a[1]);const int S=128,G=8,W=S*G;F*out=calloc(W*W*4,sizeof(F));F**all[]={&u,&v,&w,&u0,&v0,&w0,&d,&d0,&t,&t0,&p,&p2,&dv,&L1,&L2,&cx,&cy,&cz,&cm};for(int i=0;i<19;i++)*all[i]=al();rs=777+dr*31;
 F X=NX*.5f,Z=NZ*.5f;int zem=dr!=1,sub=dr==2?3:2;if(dr==0||dr==3){ // počáteční koule s hrbolatým okrajem
  for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){F dx=x-X,dy=(y-(dr?3:12))*(dr?2.4f:1.f),dz=z-Z,r=sqrtf(dx*dx+dy*dy+dz*dz)+1e-3f,R=(dr?15:13)*(.55f+.9f*fbm(x*.13f+3,y*.13f,z*.13f+9)),f=r<R?1.f:exp(-(r-R)*(r-R)/6);int i=I(x,y,z);d[i]=f*(dr?1.1f:.9f);t[i]=dr?0:f*(1.5f+1.1f*fbm(x*.2f,y*.2f+7,z*.2f));F sp=(dr?3.6f:5.2f)*f*(.35f+1.3f*fbm(x*.16f+20,y*.16f,z*.16f));u[i]=dx/r*sp;v[i]=fabsf(dy)/r*sp*(dr?.75f:.9f)+f*(dr?.5f:.9f);w[i]=dz/r*sp;}}
 for(int f=0;f<64;f++){
  for(int s=0;s<sub;s++){F dt=dr==0?(f<10?.95f:.8f):dr==3?.8f:.85f;int g=f*sub+s;
   if(dr==1||dr==2){F fr=dr==1?(f<30?1.f:0.f):1.f; // zdroj: kouř jednorázový oblak, plamen stálý
    for(int z=0;z<NZ;z++)for(int y=0;y<(dr==1?26:9);y++)for(int x=0;x<NX;x++){F dx=x-X,dz=z-Z,dy=(y-(dr==1?12:2)),r=sqrtf(dx*dx+dz*dz+dy*dy*(dr==1?1:4)),R=(dr==1?11:12)*(.5f+1.0f*fbm(x*.17f+g*.05f,y*.17f-g*.11f,z*.17f));if(r<R){int i=I(x,y,z);F k=(1-r/R)*fr;if(dr==1){d[i]+=.16f*k*dt;v[i]+=.17f*k*dt;u[i]+=(fbm(x*.1f+g*.06f,y*.1f,z*.1f)-.5f)*.35f*k;w[i]+=(fbm(x*.1f+40,y*.1f+g*.06f,z*.1f)-.5f)*.35f*k;}else{t[i]=fmaxf(t[i],k*2.2f);d[i]=fmaxf(d[i],k*.55f);v[i]+=.55f*k*dt;}}}}
   if(dr==0&&f<5){for(int i=0;i<N;i++)dv[i]+=.10f*t[i]*(5-f)/5.f;}
   if(dr==3&&f<3){for(int i=0;i<N;i++)dv[i]+=.05f*d[i];}
   F by=dr==0?.085f:dr==1?.03f:dr==2?.30f:-.012f,gd=dr==3?.02f:.012f;
   #pragma omp parallel for
   for(int i=0;i<N;i++){v[i]+=dt*(by*(dr==1||dr==3?d[i]:t[i])-gd*d[i]);if(dr==1)v[i]+=dt*.01f*d[i];}
   vort(dt,dr==0?.62f:dr==2?.55f:.42f);proj(dr==0?34:26,zem);adv(dt,dr==0?(f<18?.9985f:.985f):dr==1?(f<34?.996f:.972f):dr==2?.955f:.975f,dr==0?.052f:dr==2?.11f:0,dr==3?.955f:.988f);}
  if(dr==2&&f<0)continue;
  // vykreslení: pohled pod úhlem 42° shora, zdola nahoru obraz
  F k=dr==0?.16f:dr==1?.20f:dr==2?.05f:.17f;svetlo(L1,.62f,.62f,.48f,k*.62f);svetlo(L2,0,1,0,k*.5f);F el=dr==2?.42f:.74f,ce=cosf(el),se=sinf(el);int ox=(f%G)*S,oy=(f/G)*S;F zo=dr==0?1.02f:dr==1?.92f:dr==2?.66f:1.12f,ycn=dr==0?38:dr==1?40:dr==2?30:16;
  #pragma omp parallel for
  for(int j=0;j<S;j++)for(int i=0;i<S;i++){F A=(i+.5f-S*.5f)*zo*.78f,B=(S*.5f-j-.5f)*zo*.78f;F T=1,r=0,g_=0,b=0;for(F q=90;q>-90;q-=1.f){F x=X+A,y=ycn+B*ce+q*se,z=Z-B*se+q*ce;if(x<1||z<1||y<0||x>NX-2||z>NZ-2||y>NY-2)continue;F e=smp(d,x,y,z),h=smp(t,x,y,z);if(e<.004f&&h<.02f)continue;F o=1-expf(-e*k);F hh=h*h;b+=T*hh*(dr==2?.16f:.11f)*.55f;r+=T*o*smp(L1,x,y,z);g_+=T*o*smp(L2,x,y,z);T*=1-o;if(T<.01f)break;}
   F*q=out+((oy+j)*W+ox+i)*4,cv=1-T;q[0]=cv>1e-3f?r/cv:0;q[1]=cv>1e-3f?g_/cv:0;q[2]=1-expf(-b*(dr==2?1.1f:1.0f));q[3]=cv;}}
 FILE*fo=fopen(a[2],"wb");fwrite(out,4,W*W*4,fo);fclose(fo);return 0;}
