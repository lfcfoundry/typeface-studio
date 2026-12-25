// Runs the letter-drawing model: one letter in, one 64 x 80 shape map out, then a smooth 8x larger map to trace.
#include <wasm_simd128.h>
typedef v128_t V;
#define A(n) __attribute__((aligned(16))) n
#define add wasm_f32x4_add
#define mul wasm_f32x4_mul
#define sp wasm_f32x4_splat
#define ld wasm_v128_load
#define st wasm_v128_store
#ifdef RELAXED
#define mad(a,b,c) wasm_f32x4_relaxed_madd(a,b,c)
#else
#define mad(a,b,c) add(mul(a,b),c)
#endif
#define CH 74
enum{C0=96,C1=64,C2=48,C3=32};
static float A(g[CH*48]),A(d1[96*384]),A(b1[384]),A(d2[384*7680]),A(b2[7680]),A(k0[16*C0*C1]),A(k1[16*C1*C2]),A(k2[16*C2*C3]),A(e0[C1]),A(e1[C2]),A(e2[C3]),A(ko[9*C3]),A(ob[4]),A(raw[9*C0*C1]),A(z[48]);
static float A(h1[384]),A(h2[7680]),A(m0[16*20*C1]),A(m1[32*40*C2]),A(m2[64*80*C3]),A(pad[34*42*C1]),A(out[64*80]);
static float *const P[]={g,d1,b1,d2,b2,raw,e0,e1,e2,ko,ob,z,out};
__attribute__((export_name("ptr"))) float*ptr(int i){return P[i];}
static V silu(V x){V t=wasm_f32x4_pmin(wasm_f32x4_pmax(wasm_f32x4_neg(x),sp(-60)),sp(60)),n=wasm_f32x4_nearest(mul(t,sp(1.44269504f))),r=mad(n,sp(-0.693359375f),t);r=mad(n,sp(2.12194440e-4f),r);
  V p=mad(sp(1.3981999e-3f),r,sp(8.3636596e-3f));p=mad(p,r,sp(4.1665796e-2f));p=mad(p,r,sp(1.6666577e-1f));p=mad(p,r,sp(.5f));p=mad(p,r,sp(1));p=mad(p,r,sp(1));
  V e=wasm_i32x4_shl(wasm_i32x4_add(wasm_i32x4_trunc_sat_f32x4(n),wasm_i32x4_splat(127)),23);return wasm_f32x4_div(x,add(sp(1),mul(p,e)));}
// a 3x3 filter after doubling touches only 2x2 of the smaller picture, so its weights are added up once here, per output corner
__attribute__((export_name("merge"))) void merge(int l){int ci=l==0?C0:l==1?C1:C2,co=l==0?C1:l==1?C2:C3;float*K=l==0?k0:l==1?k1:k2;for(int i=0;i<16*ci*co;i++)K[i]=0;
  for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int y=0;y<3;y++)for(int x=0;x<3;x++){int ty=a?(y==2):(y>0),tx=b?(x==2):(x>0);
    for(int c=0;c<ci;c++)for(int o=0;o<co;o++)K[((a*2+b)*co/16*4+(o/16)*4+ty*2+tx)*ci*16+c*16+o%16]+=raw[((y*3+x)*ci+c)*co+o];}}
static void up(const float*in,float*o,int H,int W,int ci,int co,const float*K,const float*e){int w=(W+2)*ci;for(int i=0;i<(H+2)*w;i++)pad[i]=0;for(int y=0;y<H;y++)__builtin_memcpy(pad+(y+1)*w+ci,in+y*W*ci,W*ci*4);
  for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int k=0;k<co/16;k++){const float*Kk=K+((a*2+b)*(co/16)+k)*4*ci*16;const V E0=ld(e+k*16),E1=ld(e+k*16+4),E2=ld(e+k*16+8),E3=ld(e+k*16+12);
    for(int y=0;y<H;y++)for(int x=0;x<W;x+=2){V p0=E0,p1=E1,p2=E2,p3=E3,q0=E0,q1=E1,q2=E2,q3=E3;const float*w4=Kk;
      for(int t=0;t<4;t++){const float*i0=pad+(y+a+(t>>1))*w+(x+b+(t&1))*ci,*i1=i0+ci;for(int c=0;c<ci;c++,w4+=16){V s=wasm_v128_load32_splat(i0+c),r=wasm_v128_load32_splat(i1+c),a0=ld(w4),a1=ld(w4+4),a2=ld(w4+8),a3=ld(w4+12);
        p0=mad(s,a0,p0);p1=mad(s,a1,p1);p2=mad(s,a2,p2);p3=mad(s,a3,p3);q0=mad(r,a0,q0);q1=mad(r,a1,q1);q2=mad(r,a2,q2);q3=mad(r,a3,q3);}}
      float*d=o+((2*y+a)*2*W+2*x+b)*co+k*16,*f=d+2*co;st(d,silu(p0));st(d+4,silu(p1));st(d+8,silu(p2));st(d+12,silu(p3));st(f,silu(q0));st(f+4,silu(q1));st(f+8,silu(q2));st(f+12,silu(q3));}}}
static void dense(const float*x,int n,const float*w,const float*b,float*o,int m){for(int j=0;j<m;j+=16){V a0=ld(b+j),a1=ld(b+j+4),a2=ld(b+j+8),a3=ld(b+j+12);const float*q=w+(long)j*n;
  for(int i=0;i<n;i++,q+=16){V s=wasm_v128_load32_splat(x+i);a0=mad(s,ld(q),a0);a1=mad(s,ld(q+4),a1);a2=mad(s,ld(q+8),a2);a3=mad(s,ld(q+12),a3);}st(o+j,silu(a0));st(o+j+4,silu(a1));st(o+j+8,silu(a2));st(o+j+12,silu(a3));}}
// d1 and d2 are stored in blocks of 16 outputs: [block][input][16]
__attribute__((export_name("letter"))) void letter(int c){float A(x[96]);for(int i=0;i<48;i++){x[i]=z[i];x[48+i]=g[c*48+i];}dense(x,96,d1,b1,h1,384);dense(h1,384,d2,b2,h2,7680);
  up(h2,m0,8,10,C0,C1,k0,e0);up(m0,m1,16,20,C1,C2,k1,e1);up(m1,m2,32,40,C2,C3,k2,e2);
  for(int y=0;y<64;y++)for(int x2=0;x2<80;x2++){V a=sp(0);for(int t=0;t<9;t++){int yy=y+t/3-1,xx=x2+t%3-1;if(yy<0||xx<0||yy>63||xx>79)continue;const float*q=m2+(yy*80+xx)*C3,*w=ko+t*C3;for(int i=0;i<C3;i+=4)a=mad(ld(q+i),ld(w+i),a);}
    float v=wasm_f32x4_extract_lane(a,0)+wasm_f32x4_extract_lane(a,1)+wasm_f32x4_extract_lane(a,2)+wasm_f32x4_extract_lane(a,3)+ob[0];out[y*80+x2]=v;}
  for(int i=0;i<64*80;i+=4){V v=ld(out+i),s=silu(v);/* silu(v)/v is the 0..1 curve */V one=wasm_f32x4_abs(v),r=wasm_f32x4_div(s,v);st(out+i,wasm_v128_bitselect(r,sp(.5f),wasm_f32x4_gt(one,sp(1e-6f))));}}
// ---- the 8x larger map: cubic spline with a light blur, the same as the Python version ----
#define HI 68
#define WI 84
#define HO 544
#define WO 672
static float A(ry[HO*8]),A(rx[WO*8]),A(co_[HI*WI]),A(tmp[WI+16]),A(big[HO*WO]);static int sy[HO],sx[WO];
__attribute__((export_name("rp"))) void*rp(int i){return i==0?(void*)ry:i==1?(void*)rx:i==2?(void*)sy:i==3?(void*)sx:(void*)big;}
static void pre(float*a,int n,int s){const float q=-0.26794919243f;float c=a[0],p=q;for(int i=1;i<n&&i<24;i++){c+=p*a[i*s];p*=q;}a[0]=c;for(int i=1;i<n;i++)a[i*s]+=q*a[(i-1)*s];a[(n-1)*s]=q/(q*q-1)*(a[(n-1)*s]+q*a[(n-2)*s]);for(int i=n-2;i>=0;i--)a[i*s]=q*(a[(i+1)*s]-a[i*s]);for(int i=0;i<n;i++)a[i*s]*=6;}
__attribute__((export_name("enlarge"))) void enlarge(void){for(int i=0;i<HI*WI;i++)co_[i]=0;for(int y=0;y<64;y++)for(int x=0;x<80;x++)co_[(y+2)*WI+x+2]=out[y*80+x];
  for(int y=0;y<HI;y++)pre(co_+y*WI,WI,1);for(int x=0;x<WI;x++)pre(co_+x,HI,WI);
  for(int y=0;y<HO;y++){const float*w=ry+y*8;const float*c=co_+sy[y]*WI;for(int x=0;x<WI;x+=4){V a=mul(ld(c+x),sp(w[0]));for(int t=1;t<8;t++)a=mad(ld(c+t*WI+x),sp(w[t]),a);st(tmp+x,a);}
    float*o=big+y*WO;for(int x=0;x<WO;x+=4){V s[4];for(int j=0;j<4;j++){const float*q=tmp+sx[x+j],*r=rx+(x+j)*8;s[j]=mad(wasm_v128_load(q),ld(r),mul(wasm_v128_load(q+4),ld(r+4)));}
      V a=wasm_i32x4_shuffle(s[0],s[1],0,4,1,5),b=wasm_i32x4_shuffle(s[0],s[1],2,6,3,7),c2=wasm_i32x4_shuffle(s[2],s[3],0,4,1,5),d=wasm_i32x4_shuffle(s[2],s[3],2,6,3,7);
      st(o+x,add(add(wasm_i64x2_shuffle(a,c2,0,2),wasm_i64x2_shuffle(a,c2,1,3)),add(wasm_i64x2_shuffle(b,d,0,2),wasm_i64x2_shuffle(b,d,1,3))));}}}
