// Redraws the runs between long straight sides and real corners with the fewest curves, so strokes read as straight or evenly bent.
function segs(c){const n=c.length,P=[];for(let i=0;i<n;i++){const p=c[i],q=c[(i+1)%n];P.push(p);if(!p[2]&&!q[2])P.push([(p[0]+q[0])/2,(p[1]+q[1])/2,1]);}
 let s=P.findIndex(p=>p[2]);const Q=[...P.slice(s),...P.slice(0,s)],o=[];for(let i=0;i<Q.length;){const a=Q[i],q=Q[(i+1)%Q.length];if(q[2]){if(H(a[0]-q[0],a[1]-q[1])>0)o.push({a,c:null,b:q});i++;}else{o.push({a,c:q,b:Q[(i+2)%Q.length]});i+=2;}}return o;}
const q=(s,t)=>s.c?[(1-t)**2*s.a[0]+2*t*(1-t)*s.c[0]+t*t*s.b[0],(1-t)**2*s.a[1]+2*t*(1-t)*s.c[1]+t*t*s.b[1]]:[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t];
const H=Math.hypot,un=(x,y)=>{const l=H(x,y)||1;return[x/l,y/l]},ang=(a,b)=>Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);
const d0=s=>un((s.c||s.b)[0]-s.a[0],(s.c||s.b)[1]-s.a[1]),d1=s=>un(s.b[0]-(s.c||s.a)[0],s.b[1]-(s.c||s.a)[1]);
// A straight side that leaves at a small angle makes an elbow. Give the last bit of the side to the curve beside it, so the turn is drawn round.
function ease(S){const n=S.length,lock=S.map(s=>!s.c&&H(s.b[0]-s.a[0],s.b[1]-s.a[1])>=25),bent=S.map((s,i)=>{const a=Math.abs(ang(d1(S[(i+n-1)%n]),d0(s)));return a>.06&&a<.6;}),o=[],l=[];
 S.forEach((s,i)=>{if(!lock[i]){o.push(s);l.push(false);return;}const D=H(s.b[0]-s.a[0],s.b[1]-s.a[1]),t=Math.min(16,D*.3)/D,at=u=>[s.a[0]+(s.b[0]-s.a[0])*u,s.a[1]+(s.b[1]-s.a[1])*u],A=bent[i]?at(t):s.a,B=bent[(i+1)%n]?at(1-t):s.b;
  if(bent[i]){o.push({a:s.a,c:null,b:A});l.push(false);}o.push({a:A,c:null,b:B});l.push(true);if(bent[(i+1)%n]){o.push({a:B,c:null,b:s.b});l.push(false);}});return{S:o,lock:l};}
function strong(S0,tol,pen=3,win=22,corner=.45){const {S,lock}=ease(S0),n=S.length;
 const brk=S.map((s,i)=>{const p=(i+n-1)%n;return lock[i]||lock[p]||Math.abs(ang(d1(S[p]),d0(s)))>corner;});
 let st=brk.indexOf(true),closed=false;if(st<0){st=0;closed=true; // round shape: start at the top
   let b=-1e9;S.forEach((s,i)=>{if(s.a[1]>b){b=s.a[1];st=i;}});}
 const out=[];let run=[];const flush=()=>{if(run.length)out.push(...redo(run,tol,pen,win,closed,lock));run=[];};
 for(let e=0;e<n;e++){const i=(st+e)%n;if(e&&brk[i])flush();if(lock[i]){out.push(S[i]);}else{if(!run.length)run.pre=lock[(i+n-1)%n]?d1(S[(i+n-1)%n]):null;run.push(S[i]);run.post=lock[(i+1)%n]?d0(S[(i+1)%n]):null;}}
 flush();return out;}
const ZX=new Float64Array(9),ZY=new Float64Array(9);
function gap(x,y,k){const ax=ZX[k],ay=ZY[k],dx=ZX[k+1]-ax,dy=ZY[k+1]-ay;let w=((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1);w=w<0?0:w>1?1:w;const ex=x-ax-dx*w,ey=y-ay-dy*w;return ex*ex+ey*ey;}
function redo(R,tol,pen,win,closed){const P=[];for(const s of R){const k=s.c?10:Math.max(2,Math.ceil(H(s.b[0]-s.a[0],s.b[1]-s.a[1])/4));for(let i=0;i<k;i++)P.push(q(s,i/k));}P.push(R[R.length-1].b);
 const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+H(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const T=L[L.length-1];if(T<12)return R;
 const N=Math.max(4,Math.min(60,Math.round(T/13))),at=d=>{if(closed)d=((d%T)+T)%T;d=Math.max(0,Math.min(T,d));let i=1;while(i<L.length-1&&L[i]<d)i++;const f=(d-L[i-1])/(L[i]-L[i-1]||1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f];};
 const X=[],D=[];for(let i=0;i<=N;i++){const d=T*i/N,w=closed?win:Math.min(win,d,T-d);X.push(at(d));if(i&&i<N||closed){const a=at(d-w),b=at(d+w);D.push(un(b[0]-a[0],b[1]-a[1]));}else D.push(null);}
 if(closed)D[N]=D[0];else{const a=d0(R[0]),b=d1(R[R.length-1]),sm=(u,v)=>u&&Math.abs(ang(u,v))<.35?u:v;D[0]=sm(R.pre,a);D[N]=sm(R.post,b);}
 const M=N*3+1,px=new Float64Array(M),py=new Float64Array(M);for(let k=0;k<M;k++){const p=at(T*k/N/3);px[k]=p[0];py[k]=p[1];}
 // how far the traced points i..j lie from the piece s (null when over tol); the nearest spot only moves forward along the piece
 const far=(s,i,j)=>{const a=s.a,b=s.b,c=s.c,n=c?8:1,lim=tol*tol;for(let k=0;k<=n;k++){const u=k/n,v=1-u;if(c){ZX[k]=v*v*a[0]+2*v*u*c[0]+u*u*b[0];ZY[k]=v*v*a[1]+2*v*u*c[1]+u*u*b[1];}else{ZX[k]=k?b[0]:a[0];ZY[k]=k?b[1]:a[1];}}
  if(j>i+1){const m=(i+j)*3>>1;let k=0;while(k<n&&gap(px[m],py[m],k)>lim)k++;if(k===n)return null;} // most pieces that miss, miss in the middle
  let e=0,z=0;for(let k=i*3+1;k<j*3;k++){const x=px[k],y=py[k];let d=gap(x,y,z);while(z<n-1){const g=gap(x,y,z+1);if(g>d)break;d=g;z++;}if(d>lim)return null;e+=d;}return e*T/N/3;};
 const fit=(i,j)=>{const a=X[i],b=X[j],u=D[i],v=D[j],ch=un(b[0]-a[0],b[1]-a[1]);if(Math.abs(ang(u,ch))<.05&&Math.abs(ang(ch,v))<.05){const s={a,c:null,b},e=far(s,i,j);return e==null?null:{s,e,g:0};}
  const cr=u[0]*v[1]-u[1]*v[0];if(Math.abs(cr)<.03||Math.abs(ang(u,v))>2)return null;const k=((b[0]-a[0])*v[1]-(b[1]-a[1])*v[0])/cr;if(k<=0)return null;const C=[a[0]+u[0]*k,a[1]+u[1]*k];if((b[0]-C[0])*v[0]+(b[1]-C[1])*v[1]<=0)return null;const A=H(C[0]-a[0],C[1]-a[1]),B=H(b[0]-C[0],b[1]-C[1]);if(A/B>6||B/A>6)return null;const s={a,c:C,b},e=far(s,i,j);return e==null?null:{s,e,g:cr>0?1:2};};
 const V=Array.from({length:N+1},()=>[1e9,1e9,1e9]),F=Array.from({length:N+1},()=>[]);V[0]=[0,1e9,1e9];
 for(let i=0;i<N;i++){if(Math.min(...V[i])>=1e9)continue;for(let j=i+1,miss=0;j<=N&&j-i<26&&miss<4;j++){const f=fit(i,j);if(!f){miss++;continue;}miss=0;for(let s=0;s<3;s++){if(V[i][s]>=1e9)continue;const g=f.g||s,v=V[i][s]+1+(f.g&&s&&f.g!==s?pen:0)+f.e/(T*tol*tol)*2;if(v<V[j][g]){V[j][g]=v;F[j][g]=[i,s,f.s];}}}}
 let g=V[N].indexOf(Math.min(...V[N]));if(V[N][g]>=1e9)return R;const o=[];for(let j=N;j>0;){const [i,s,x]=F[j][g];o.unshift(x);j=i;g=s;}return o;}

/** c: one outline, [[x, y, onCurve], ...] in font units. Returns the same kind of list. */
export function straighten(c){const S=segs(c);if(S.length<3)return c;const xs=c.map(p=>p[0]),ys=c.map(p=>p[1]),small=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
 const o=[];for(const s of strong(S,Math.min(6,Math.max(2.5,small/30)))){o.push([Math.round(s.a[0]),Math.round(s.a[1]),1]);if(s.c)o.push([Math.round(s.c[0]),Math.round(s.c[1]),0]);}return o.length>2?o:c;}
