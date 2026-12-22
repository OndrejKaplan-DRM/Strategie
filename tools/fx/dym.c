// Simulace výbuchu, kouře, plamene a prachu na mřížce a její vykreslení do listu snímků.
// gcc -O3 -march=native -ffast-math -fopenmp dym.c -o dym -lm ; ./dym druh výstup.raw   (druh: 0 výbuch, 1 kouř, 2 plamen, 3 prach)
// Kanály na bod: světlo zboku, světlo shora, žár, krytí.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define NX 116
#define NY 140
#define NZ 116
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
static F *dh,*th; static F SC=1; // SC = jemnost mřížky proti původní 88
static inline F lim(const F*q,F x,F y,F z,F v){if(x<0)x=0;if(y<0)y=0;if(z<0)z=0;if(x>NX-1.001f)x=NX-1.001f;if(y>NY-1.001f)y=NY-1.001f;if(z>NZ-1.001f)z=NZ-1.001f;const F*r=q+I((int)x,(int)y,(int)z);F a=r[0],b=a;
 #define M_(o) {F e=r[o];if(e<a)a=e;if(e>b)b=e;}
 M_(1)M_(NX)M_(NX+1)M_(NX*NY)M_(NX*NY+1)M_(NX*NY+NX)M_(NX*NY+NX+1) return v<a?a:v>b?b:v;}
static void adv(F dt,F dd,F dt_,F vd,F kraj){
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);F a=x-dt*u[i],b=y-dt*v[i],c=z-dt*w[i];F mx=x-.5f*dt*(u[i]+smp(u,a,b,c)),my=y-.5f*dt*(v[i]+smp(v,a,b,c)),mz=z-.5f*dt*(w[i]+smp(w,a,b,c));cx[i]=mx;cy[i]=my;cz[i]=mz;u0[i]=smp(u,mx,my,mz)*vd;v0[i]=smp(v,mx,my,mz)*vd;w0[i]=smp(w,mx,my,mz)*vd;dh[i]=smp(d,mx,my,mz);th[i]=smp(t,mx,my,mz);}
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);F fx=2*x-cx[i],fy=2*y-cy[i],fz=2*z-cz[i];F e=dh[i]+.5f*(d[i]-smp(dh,fx,fy,fz)),g=th[i]+.5f*(t[i]-smp(th,fx,fy,fz));d0[i]=lim(d,cx[i],cy[i],cz[i],e)*dd;t0[i]=lim(t,cx[i],cy[i],cz[i],g);}
 #pragma omp parallel for
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){int i=I(x,y,z);F T=t0[i];if(T<=0)continue; // povrch se míchá se vzduchem a chladne rychleji než nitro
  F m=0;if(kraj>0&&x>3&&y>3&&z>3&&x<NX-4&&y<NY-4&&z<NZ-4){m=(d0[i+3]+d0[i-3]+d0[i+3*NX]+d0[i-3*NX]+d0[i+3*NX*NY]+d0[i-3*NX*NY])/6;m=kraj*expf(-m*5.f);}
  T-=dt_*dt*(1+m)*(T*T*.9f+T*.45f+.02f);t0[i]=T<0?0:T;}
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
 for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){F s=0,a=x,b=y,c=z;for(int q=0;q<22;q++){a+=sx*2*SC;b+=sy*2*SC;c+=sz*2*SC;if(a<0||b<0||c<0||a>=NX||b>=NY||c>=NZ)break;s+=smp(d,a,b,c);}L[I(x,y,z)]=expf(-s*k*2);}}
int main(int c,char**a){int dr=atoi(a[1]);const int S=128,G=8,W=S*G;F*out=calloc(W*W*4,sizeof(F));F**all[]={&u,&v,&w,&u0,&v0,&w0,&d,&d0,&t,&t0,&p,&p2,&dv,&L1,&L2,&cx,&cy,&cz,&cm,&dh,&th};for(int i=0;i<21;i++)*all[i]=al();SC=NX/88.f;rs=777+dr*31;
 F X=NX*.5f,Z=NZ*.5f;int zem=dr!=1,sub=dr==2?3:2;if(dr==0||dr==3){ // počáteční koule s hrbolatým okrajem
  for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<NX;x++){F xs=x/SC,ys=y/SC,zs=z/SC,dx=(x-X)/SC,dy=(ys-(dr?3:12))*(dr?2.4f:1.f),dz=(z-Z)/SC,r=sqrtf(dx*dx+dy*dy+dz*dz)+1e-3f,R=(dr?15:13)*(.45f+1.1f*fbm(xs*.17f+3,ys*.17f,zs*.17f+9)),f=r<R?1.f:exp(-(r-R)*(r-R)/3);int i=I(x,y,z);d[i]=f*(dr?1.1f:.9f);t[i]=dr?0:f*(.7f+3.f*powf(fbm(xs*.24f,ys*.24f+7,zs*.24f),1.4f));F sp=SC*(dr?3.6f:5.2f)*f*(.2f+1.6f*fbm(xs*.2f+20,ys*.2f,zs*.2f));u[i]=dx/r*sp;v[i]=fabsf(dy)/r*sp*(dr?.75f:.9f)+SC*f*(dr?.5f:.9f);w[i]=dz/r*sp;}}
 for(int f=0;f<64;f++){
  for(int s=0;s<sub;s++){F dt=dr==0?(f<10?.95f:.8f):dr==3?.8f:.85f;int g=f*sub+s;
   if(dr==1||dr==2){F fr=dr==1?(f<30?1.f:0.f):1.f; // zdroj: kouř jednorázový oblak, plamen stálý
    for(int z=0;z<NZ;z++)for(int y=0;y<(dr==1?26:9)*SC;y++)for(int x=0;x<NX;x++){F xs=x/SC,ys=y/SC,zs=z/SC,dx=(x-X)/SC,dz=(z-Z)/SC,dy=(ys-(dr==1?12:2)),r=sqrtf(dx*dx+dz*dz+dy*dy*(dr==1?1:4)),R=(dr==1?11:12)*(.5f+1.0f*fbm(xs*.17f+g*.05f,ys*.17f-g*.11f,zs*.17f));if(r<R){int i=I(x,y,z);F k=(1-r/R)*fr;if(dr==1){d[i]+=.16f*k*dt;v[i]+=SC*.17f*k*dt;u[i]+=SC*(fbm(xs*.1f+g*.06f,ys*.1f,zs*.1f)-.5f)*.35f*k;w[i]+=SC*(fbm(xs*.1f+40,ys*.1f+g*.06f,zs*.1f)-.5f)*.35f*k;}else{t[i]=fmaxf(t[i],k*2.2f);d[i]=fmaxf(d[i],k*.55f);v[i]+=SC*.55f*k*dt;}}}}
   if(dr==0&&f<5){for(int i=0;i<N;i++)dv[i]+=.10f*t[i]*(5-f)/5.f;}
   if(dr==3&&f<3){for(int i=0;i<N;i++)dv[i]+=.05f*d[i];}
   F by=SC*(dr==0?.085f:dr==1?.03f:dr==2?.30f:-.012f),gd=SC*(dr==3?.02f:.012f);
   #pragma omp parallel for
   for(int i=0;i<N;i++){v[i]+=dt*(by*(dr==1||dr==3?d[i]:t[i])-gd*d[i]);if(dr==1)v[i]+=dt*.01f*d[i];}
   vort(dt,SC*(dr==0?.5f:dr==2?.5f:.38f));proj(dr==0?44:34,zem);adv(dt,dr==0?(f<20?.9985f:.985f):dr==1?(f<34?.996f:.972f):dr==2?.955f:.975f,dr==0?.034f:dr==2?.105f:0,dr==3?.955f:.988f,dr==0?5.f:0);}
  if(dr==2&&f<0)continue;
  // vykreslení: pohled pod úhlem 42° shora, zdola nahoru obraz
  F k=dr==0?.2f:dr==1?.20f:dr==2?.05f:.075f;svetlo(L1,.62f,.62f,.48f,k*(dr==3?1.3f:1.0f));svetlo(L2,0,1,0,k*(dr==3?1.f:.7f));F el=dr==2?.42f:.74f,ce=cosf(el),se=sinf(el);int ox=(f%G)*S,oy=(f/G)*S;F zo=dr==0?.98f+f*.0065f:dr==1?.62f+f*.0035f:dr==2?.66f:1.0f,ycn=dr==0?26+(f<40?f*.75f:30):dr==1?22+f*.42f:dr==2?30:16;
  #pragma omp parallel for
  for(int j=0;j<S;j++)for(int i=0;i<S;i++){F A=(i+.5f-S*.5f)*zo*.78f,B=(S*.5f-j-.5f)*zo*.78f;F T=1,r=0,g_=0,b=0;for(F q=90;q>-90;q-=.75f){F x=X+A*SC,y=(ycn+B*ce+q*se)*SC,z=Z+(-B*se+q*ce)*SC;if(x<1||z<1||y<0||x>NX-2||z>NZ-2||y>NY-2)continue;F e=smp(d,x,y,z),h=smp(t,x,y,z);{F q1=fminf(fminf(x,NX-1-x),fminf(z,NZ-1-z))/(11*SC),q2=(NY-1-y)/(9*SC);q1=q1>1?1:q1;q2=q2>1?1:q2;e*=q1*q1*(3-2*q1)*q2;}if(e<.004f&&h<.02f)continue;F o=1-expf(-e*k*.75f);F hh=h*h;b+=T*hh*(dr==2?.16f:.11f)*.55f*.75f;r+=T*o*smp(L1,x,y,z);g_+=T*o*smp(L2,x,y,z);T*=1-o;if(T<.01f)break;}
   F*q=out+((oy+j)*W+ox+i)*4,cv=1-T;q[0]=cv>1e-3f?r/cv:0;q[1]=cv>1e-3f?g_/cv:0;q[2]=1-expf(-b*(dr==2?1.1f:1.0f));q[3]=cv;}}
 FILE*fo=fopen(a[2],"wb");fwrite(out,4,W*W*4,fo);fclose(fo);return 0;}
