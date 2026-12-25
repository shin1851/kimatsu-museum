/* 形をつくる道具。部屋の壁・くり形・柱・天井・額縁などは、どれも「格子」1枚ずつの集まり。
   格子は f(u,v)→[x,y,z]（u,v は 0〜1）で書く。節（us,vs）ごとに頂点を置き、hu,hv で「角」にした節では面を分ける。
   焼いた光の画像（1部屋1枚）のどこを使うかも、ここで決める。計算は決まった手順だけで、乱数は rnd を使う。 */
const {sin,cos,PI,sqrt,abs,min,max,hypot,ceil,floor}=Math;
export const lin=n=>Array.from({length:n+1},(_,i)=>i/n);
export const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),nz=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix=(a,b,t)=>a+(b-a)*t,mx3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const VV={sub,cr,dot,len,nz,mx3};
/* くり形の断面。単位は cm。x＝出っぱり、y＝高さ
   v縦 h横 l斜め(横,縦) o丸(横,縦) c えぐり(横,縦) s・z S字(横,縦) t半円(高さ,出) e半円のくぼみ(高さ,深さ) #素材名 で素材を変える（_で始まる素材は帯の幅いっぱいに柄を置く） */
export function mo(s,x=0,y=0,n=5){
  const R=[];let r=null;const open=m=>{r={m,p:[[x,y,1]]};R.push(r)},cv=(X,Y,k=n)=>{const a=x,b=y;for(let i=1;i<=k;i++){const [p,q]=[X(i/k),Y(i/k)];x=a+p;y=b+q;r.p.push([x,y,i===k?1:0])}};
  open(null);for(const w of s.trim().split(/\s+(?=[a-z#])/)){
    if(w[0]==="#"){if(r.p.length<2)R.pop();open(w.slice(1));continue}
    const [a,b]=w.slice(1).split(",").map(t=>t/100),h=PI/2;
    if(w[0]==="v")cv(()=>0,t=>a*t,1);else if(w[0]==="h")cv(t=>a*t,()=>0,1);else if(w[0]==="l")cv(t=>a*t,t=>b*t,1);
    else if(w[0]==="o")cv(t=>a*sin(h*t),t=>b*(1-cos(h*t)));else if(w[0]==="c")cv(t=>a*(1-cos(h*t)),t=>b*sin(h*t));
    else if(w[0]==="q")cv(t=>a*(1-cos(h*t)),t=>b*sin(h*t)); // 上に閉じる丸
    else if(w[0]==="s")cv(t=>t<.5?a/2*sin(PI*t):a/2+a/2*(1-cos(PI*(t-.5))),t=>t<.5?b/2*(1-cos(PI*t)):b/2+b/2*sin(PI*(t-.5)),n+3);
    else if(w[0]==="z")cv(t=>t<.5?a/2*(1-cos(PI*t)):a/2+a/2*sin(PI*(t-.5)),t=>t<.5?b/2*sin(PI*t):b/2+b/2*(1-cos(PI*(t-.5))),n+3);
    else if(w[0]==="t")cv(t=>(b||a/2)*sin(PI*t),t=>a*(1-cos(PI*t))/2,n+2);
    else if(w[0]==="e")cv(t=>-(b||a/2)*sin(PI*t),t=>a*(1-cos(PI*t))/2,n+2);
    else throw Error("くり形 "+w)}
  return R.filter(r=>r.p.length>1)}
const poly=p=>{ // 折れ線を 0〜1 でたどる
  const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+max(1e-6,hypot(...p[i].slice(0,2).map((v,k)=>v-p[i-1][k]))));const L=c[c.length-1],k=c.map(v=>v/L);k[k.length-1]=1;
  return{L,k,at(t){let i=1;while(i<k.length-1&&t>k[i])i++;const s=(t-k[i-1])/(k[i]-k[i-1]);return[i-1,s]}}};
const runs=(k,h)=>{const r=[];let a=0;for(let i=1;i<k.length;i++)if(i===k.length-1||h===1||(h&&h[i])){r.push([a,i]);a=i}return r};
export class Geo{
  constructor(C,d=.07){this.C=C;this.d=d;this.P=[];this.M=null;this.grp=""}
  /* 続けて作った面の表裏をそろえる */
  same(n){let s=0;for(let i=n;i<this.P.length;i++)s+=this.P[i].s;for(let i=n;i<this.P.length;i++)this.P[i].fl=s<0?-1:1}
  in(m,fn){const o=this.M;this.M=o?p=>o(m(p)):m;fn(this);this.M=o;return this} // 座標をかえて作る
  at(x,y,z,fn,ry=0,s=1){const c=cos(ry)*s,n=sin(ry)*s;return this.in(p=>[x+p[0]*c+p[2]*n,y+p[1]*s,z-p[0]*n+p[2]*c],fn)}
  grid(f,us,vs,o={}){
    const M=this.M,F=M?(u,v)=>M(f(u,v)):f,ru=runs(us,o.hu),rv=runs(vs,o.hv);
    const meas=(k,g)=>{let b=null;for(const w of[.07,.5,.93]){const c=[0];let q=g(k[0],w);for(let i=1;i<k.length;i++){const e=g(k[i],w);c.push(c[i-1]+len(sub(e,q)));q=e}if(!b||c[c.length-1]>b[b.length-1]+1e-4)b=c}return b};
    const lu=meas(us,(a,w)=>F(a,w)),lv=meas(vs,(a,w)=>F(w,a)),d=o.d||this.d;
    const cn=(r,l,q)=>r.map(([a,b])=>max(1,ceil((l[b]-l[a])/q-.013)));
    const p={F,f,us,vs,ru,rv,lu,lv,m:o.m,uv:o.uv,nu:cn(ru,lu,o.du||d),nv:cn(rv,lv,o.dv||d),tag:o.tag,no:o.no};
    // 表の向き：部屋の中央（to）か、軸の外側（out）を向くようにする
    let s=0;for(const [a,b] of ru)for(const [c,e] of rv)for(const x of[.2,.8])for(const y of[.2,.8]){const u=mix(us[a],us[b],x),v=mix(vs[c],vs[e],y),P=F(u,v),q=this.nr(p,u,v,us[a],us[b],vs[c],vs[e]),w=(lu[b]-lu[a])*(lv[e]-lv[c]);const D=o.dir?o.dir:o.out?sub(P,M?M(o.out(f(u,v),u,v)):o.out(P,u,v)):sub(this.C,P);s+=w*dot(q.n,nz(D))}
    p.s=s;p.fl=o.flip!=null?(o.flip?-1:1):s<0?-1:1;p.g=this.grp||"";p.sh=o.sh; // sh：同じ形の別の面と、光を共有する
    p.w=p.nu.reduce((a,b)=>a+b+1,0);p.h=p.nv.reduce((a,b)=>a+b+1,0);
    p.V=ru.reduce((a,[i,j])=>a+j-i+1,0)*rv.reduce((a,[i,j])=>a+j-i+1,0);p.T=ru.reduce((a,[i,j])=>a+j-i,0)*rv.reduce((a,[i,j])=>a+j-i,0)*2;
    this.P.push(p);return p}
  nr(p,u,v,ua,ub,va,vb){const F=p.F,eu=(ub-ua)*1e-3,ev=(vb-va)*1e-3;
    let a=sub(F(min(ub,u+eu),v),F(max(ua,u-eu),v)),b=sub(F(u,min(vb,v+ev)),F(u,max(va,v-ev)));
    if(len(a)<1e-9){const w=v+(v-va<vb-v?1:-1)*(vb-va)*.04;a=sub(F(min(ub,u+eu),w),F(max(ua,u-eu),w))}
    if(len(b)<1e-9){const w=u+(u-ua<ub-u?1:-1)*(ub-ua)*.04;b=sub(F(w,min(vb,v+ev)),F(w,max(va,v-ev)))}
    const n=cr(a,b);return{n:len(n)>1e-14?nz(n):[0,1,0],t:nz(a)}}
  /* 光の画像の中の置き場所を決める */
  pack(W=1024){const o=this.P.filter(p=>!p.no&&!p.sh).map((p,i)=>[p,i]).sort((a,b)=>b[0].h-a[0].h||b[0].w-a[0].w||a[1]-b[1]);const sh=[];let y=0;
    for(const [p] of o){const w=p.w+2,h=p.h+2;if(w>W)throw Error("大きすぎる格子 "+p.m+" "+w);let s=sh.find(s=>s.x+w<=W&&h<=s.h);if(!s){s={x:0,y,h};y+=h;sh.push(s)}p.x=s.x;p.y=s.y;s.x+=w}
    for(const p of this.P)if(p.sh){p.x=p.sh.x;p.y=p.sh.y}this.W=W;this.H=ceil(y/64)*64;return this}
  /* 素材ごとに1つの網にまとめる。少しずつ作れるように、途中で yield する */
  *build(){const by={},K=p=>p.m+"|"+p.g;for(const p of this.P){const b=by[K(p)]||(by[K(p)]={V:0,T:0,m:p.m,g:p.g});b.V+=p.V;b.T+=p.T}
    for(const m in by){const b=by[m];b.pos=new Float32Array(b.V*3);b.nor=new Int8Array(b.V*4);b.tan=new Int8Array(b.V*4);b.uv=new Float32Array(b.V*2);b.lu=new Uint16Array(b.V*2);b.ix=new Uint32Array(b.T*3);b.i=b.j=0}
    let k=0;for(const p of this.P){this.fill(p,by[K(p)]);if(++k%6===0)yield k/this.P.length}
    return by}
  fill(p,b){const {us,vs,lu,lv}=p,W=this.W,H=this.H;let cx=0;
    p.ru.forEach(([a0,a1],r)=>{let cy=0;p.rv.forEach(([c0,c1],q)=>{const base=b.i,nu=a1-a0+1,LU=lu[a1]-lu[a0]||1,LV=lv[c1]-lv[c0]||1;
      for(let j=c0;j<=c1;j++)for(let i=a0;i<=a1;i++){const u=us[i],v=vs[j],P=p.F(u,v),{n,t}=this.nr(p,u,v,us[a0],us[a1],vs[c0],vs[c1]),k=b.i++;
        b.pos.set(P,k*3);const s=p.fl;b.nor[k*4]=n[0]*s*127;b.nor[k*4+1]=n[1]*s*127;b.nor[k*4+2]=n[2]*s*127;b.tan[k*4]=t[0]*127;b.tan[k*4+1]=t[1]*127;b.tan[k*4+2]=t[2]*127;b.tan[k*4+3]=s*127;
        const e=p.uv?p.uv(u,v,p.f(u,v),lu[i],lv[j]):[lu[i],lv[j]];b.uv[k*2]=e[0];b.uv[k*2+1]=e[1];
        if(p.no){b.lu[k*2]=u*65535;b.lu[k*2+1]=v*65535}else{b.lu[k*2]=(p.x+1.5+cx+(lu[i]-lu[a0])/LU*p.nu[r])/W*65535;b.lu[k*2+1]=(p.y+1.5+cy+(lv[j]-lv[c0])/LV*p.nv[q])/H*65535}}
      for(let j=0;j<c1-c0;j++)for(let i=0;i<nu-1;i++){const o=base+j*nu+i,A=o,B=o+1,C=o+nu,D=o+nu+1;const w=p.fl>0?[A,B,D,A,D,C]:[A,D,B,A,C,D];b.ix.set(w,b.j);b.j+=6}
      cy+=p.nv[q]+1});cx+=p.nu[r]+1})}
  /* 光を計算する点（光の画像の1マスごと）：マス番号, 位置3, 向き3, 横の向き3 と表裏 */
  texels(cb){for(const p of this.P){if(p.no||p.sh)continue;const inv=(k,l,a,b,n,i)=>{const L=l[b]-l[a],x=l[a]+min(max(i,.3),n-.3)/n*L;let q=a+1;while(q<b&&l[q]<x)q++;const d=l[q]-l[q-1]||1;return mix(k[q-1],k[q],min(1,(x-l[q-1])/d))};let cx=0;
    p.ru.forEach(([a0,a1],r)=>{let cy=0;p.rv.forEach(([c0,c1],q)=>{for(let j=0;j<=p.nv[q];j++)for(let i=0;i<=p.nu[r];i++){const u=inv(p.us,p.lu,a0,a1,p.nu[r],i),v=inv(p.vs,p.lv,c0,c1,p.nv[q],j),P=p.F(u,v),{n,t}=this.nr(p,u,v,p.us[a0],p.us[a1],p.vs[c0],p.vs[c1]);
        cb((p.y+1+cy+j)*this.W+p.x+1+cx+i,P,[n[0]*p.fl,n[1]*p.fl,n[2]*p.fl],t,p.fl)}cy+=p.nv[q]+1});cx+=p.nu[r]+1})}}

  /* ---- 基本の形 ---- */
  quad(m,P,U,V,o={}){const a=o.uv0||[0,0],lu=len(U),lv=len(V);return this.grid((u,v)=>[P[0]+U[0]*u+V[0]*v,P[1]+U[1]*u+V[1]*v,P[2]+U[2]*u+V[2]*v],o.us||[0,1],o.vs||[0,1],{m,uv:(u,v)=>[a[0]+u*lu,a[1]+v*lv],...o})}
  box(m,x0,y0,z0,x1,y1,z1,o={}){const X=x1-x0,Y=y1-y0,Z=z1-z0,s=o.s||"xXyYzZ",c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],q={out:()=>c,d:o.d};const u=o.along; // along：木目の向き
    const g=(k,P,U,V)=>{if(s.includes(k))this.quad(m,P,U,V,q)};
    if(u==="z"){g("x",[x0,y0,z0],[0,0,Z],[0,Y,0]);g("X",[x1,y0,z0],[0,0,Z],[0,Y,0]);g("y",[x0,y0,z0],[0,0,Z],[X,0,0]);g("Y",[x0,y1,z0],[0,0,Z],[X,0,0]);g("z",[x0,y0,z0],[X,0,0],[0,Y,0]);g("Z",[x0,y0,z1],[X,0,0],[0,Y,0])}
    else{g("x",[x0,y0,z0],[0,0,Z],[0,Y,0]);g("X",[x1,y0,z0],[0,0,Z],[0,Y,0]);g("y",[x0,y0,z0],[X,0,0],[0,0,Z]);g("Y",[x0,y1,z0],[X,0,0],[0,0,Z]);g("z",[x0,y0,z0],[X,0,0],[0,Y,0]);g("Z",[x0,y0,z1],[X,0,0],[0,Y,0])}return this}
  /* 断面 pr を道 path に沿って引きのばす。path は平面の点 [a,b,なめらかなら1]。side＝断面の x が道のどちら側か（1 左, -1 右）。
     pl：[道の平面の2つ, 高さ]→[x,y,z]。はじめは壁の面（横,縦,手前） */
  sweep(pr,path,o={}){if(typeof pr==="string")pr=mo(pr,o.x||0,o.y||0,o.n);const cl=o.closed,pt=cl?[...path,path[0]]:path,pl=o.pl||((a,b,h)=>[a,b,h]),sd=o.side||1;
    const dir=i=>{const a=pt[i],b=pt[i+1],l=hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]},nm=t=>[-t[1]*sd,t[0]*sd],K=pt.length-1;
    const mt=pt.map((_,i)=>{const a=i>0?nm(dir(i-1)):cl?nm(dir(K-1)):null,b=i<K?nm(dir(i)):cl?nm(dir(0)):null;if(!a)return b;if(!b)return a;const k=1/(1+max(-.8,a[0]*b[0]+a[1]*b[1]));return[(a[0]+b[0])*k,(a[1]+b[1])*k]});
    const A=poly(pt),hu=pt.map((p,i)=>i&&i<K&&!p[2]),n0=this.P.length;
    for(const r of pr){const B=poly(r.p),hv=r.p.map(p=>p[2]),nm_=r.m||o.m||(()=>{throw Error("素材がない")})(),band=nm_[0]==="_";
      this.grid((u,v)=>{const [i,s]=A.at(u),[j,t]=B.at(v),x=mix(r.p[j][0],r.p[j+1][0],t),y=mix(r.p[j][1],r.p[j+1][1],t);return pl(mix(pt[i][0],pt[i+1][0],s)+mix(mt[i][0],mt[i+1][0],s)*x,mix(pt[i][1],pt[i+1][1],s)+mix(mt[i][1],mt[i+1][1],s)*x,y)},A.k,B.k,
        {m:nm_,hu,hv,d:o.d||.09,dv:o.dv||.025,out:o.out,dir:o.dir,flip:o.flip,uv:band?(u,v)=>[u*A.L/(B.L*(o.asp||1)),v]:o.uv})}
    if(o.flip==null)this.same(n0);return this}
  /* 回転体。断面は [半径,高さ] */
  lathe(pr,o={}){if(typeof pr==="string")pr=mo(pr,o.x||0,o.y||0,o.n);const n=o.seg||20,n0=this.P.length;for(const r of pr){const B=poly(r.p);this.grid((u,v)=>{const [j,t]=B.at(v),x=mix(r.p[j][0],r.p[j+1][0],t),a=u*2*PI*(o.arc||1)+(o.a0||0);return[x*cos(a),mix(r.p[j][1],r.p[j+1][1],t),x*sin(a)]},lin(n),B.k,{m:r.m||o.m,hv:r.p.map(p=>p[2]),out:p=>[0,p[1],0],d:o.d||.09,dv:o.dv||.05,flip:o.flip,uv:r.m&&r.m[0]==="_"?(u,v)=>[u*2*PI*r.p[0][0]/(B.L*(o.asp||1)),v]:o.uv})}if(o.flip==null)this.same(n0);return this}
  /* 管。path は立体の点の列、r は太さ（数か t→太さ） */
  tube(m,path,r,o={}){const n=path.length,R=typeof r==="number"?()=>r:r;const T=path.map((p,i)=>nz(sub(path[min(n-1,i+1)],path[max(0,i-1)])));let N=nz(cr(T[0],abs(T[0][1])<.9?[0,1,0]:[1,0,0]));const fr=T.map(t=>{const d=dot(N,t);N=nz([N[0]-t[0]*d,N[1]-t[1]*d,N[2]-t[2]*d]);return[N,cr(t,N)]});
    const k=lin(n-1),at=u=>{const x=min(n-1.0001,u*(n-1)),i=floor(x);return[i,x-i]};
    this.grid((u,v)=>{const [i,s]=at(u),c=mx3(path[i],path[i+1],s),a=mx3(fr[i][0],fr[i+1][0],s),b=mx3(fr[i][1],fr[i+1][1],s),w=R(u),q=v*2*PI,x=cos(q)*w,y=sin(q)*w;return[c[0]+a[0]*x+b[0]*y,c[1]+a[1]*x+b[1]*y,c[2]+a[2]*x+b[2]*y]},k,lin(o.seg||6),{m,flip:o.flip,out:(q,u)=>{const [i,s]=at(u);return mx3(path[i],path[i+1],s)},d:o.d||.08,dv:.05});return this}

  /* ---- 壁（局所座標：横 s, 縦 y, 手前 d） ---- */
  /* ops：あな {s 中央, w 幅, y 下, h 高さ, a 上の丸みの高さ（0なら四角）, g 尖頭アーチ} */
  wall(m,L,y0,y1,ops=[],o={}){const uv=(u,v,p)=>[p[0],p[1]],q={m,uv,d:o.d};let x=o.s0||0;const Q=(a,b,c,d)=>{if(b-a>1e-3&&d-c>1e-3)this.grid((u,v)=>[mix(a,b,u),mix(c,d,v),0],[0,1],[0,1],q)};
    for(const e of[...ops].sort((a,b)=>a.s-b.s)){const a=e.s-e.w/2,b=e.s+e.w/2;Q(x,a,y0,y1);if(e.y>y0)Q(a,b,y0,min(y1,e.y));const t=e.y+e.h;
      if(e.a){const f=arch(e);this.grid((u,v)=>{const p=f(u);return[p[0],mix(p[1],y1,v),0]},lin(e.g?16:14),[0,1],{...q,hu:e.g?lin(16).map(t=>abs(t-.5)<.01):0})}else if(t<y1)Q(a,b,t,y1);x=b}
    Q(x,L,y0,y1);return this}
  /* あなの内側（奥行 D） */
  reveal(m,e,D,o={}){const p=outline(e,o.sill);const A=poly(p);this.grid((u,v)=>{const [i,s]=A.at(u);return[mix(p[i][0],p[i+1][0],s),mix(p[i][1],p[i+1][1],s),(o.d0||0)-D*v]},A.k,o.vs||[0,1],{m,hu:p.map(q=>!q[2]),uv:o.uv||((u,v)=>[v*D,u*A.L]),d:o.d||.08});return this}
  /* 腰壁・板・額に使う、くり形で囲んだ四角 */
  panel(pr,s0,y0,s1,y1,o={}){return this.sweep(pr,[[s0,y0],[s1,y0],[s1,y1],[s0,y1]],{closed:1,side:1,dir:null,...o})}
}
/* アーチの上の線：u 0〜1 で左から右へ */
export const arch=e=>{const a=e.s-e.w/2,t=e.y+e.h,r=e.w/2;if(e.g){ // 尖頭
    const R=(r*r+e.a*e.a)/(2*r),q=Math.asin(min(1,e.a/R));return u=>{const k=u<.5?u*2:2-u*2,th=q*k,x=R-R*cos(th),y=R*sin(th);return[u<.5?a+x:a+e.w-x,t+y]}}
  return u=>[e.s-r*cos(PI*u),t+e.a*sin(PI*u)]};
export const outline=(e,sill)=>{const a=e.s-e.w/2,b=e.s+e.w/2,t=e.y+e.h,p=[[a,e.y]];if(e.a){const f=arch(e),n=e.g?16:14;for(let i=0;i<=n;i++)p.push([...f(i/n),i>0&&i<n&&!(e.g&&i===n/2)?1:0])}else p.push([a,t],[b,t]);p.push([b,e.y]);if(sill)p.push([a,e.y]);return p};
