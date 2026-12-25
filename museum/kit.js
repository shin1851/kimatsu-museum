/* 部屋を組み立てる部品。壁の座標は（横 s, 高さ y, 手前 d）。部屋は x が -W/2〜W/2、入口が z=0、奥が z=-L */
import {Geo,mo,lin,arch,outline,rnd,VV} from "./geo.js";
import {WK,showH} from "./works.js";
const {sin,cos,PI,abs,min,max,sqrt,floor,round,hypot}=Math,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const DW=1.5,DH=2.7,DD=.3; // 部屋どうしをつなぐ扉（幅・高さ・片側の厚み）
/* 額縁。x＝外へ、y＝手前へ */
export const FR={
  ven:"#gold v2.6 h.6 v-1 #_gc h5.4 #gold v.8 o1.6,1.8 h.8 v-.9 h.5 v-4",goth:"#gold v1.5 h.9 v-.5 #ebony c2.8,2.2 h1.3 v-3.2",
  flor:"#gold v2.2 h.5 v-.8 #walnut h3.4 #gold v1 o1.4,1.4 h1 v-.8 #_gc h3 #gold v1.6 h.8 v-4.6",baro:"#gold v3.6 h.7 v-1.2 e1.6,.9 #_gc l7.5,4.6 #gold o1.6,1.4 h1.2 v-8.4",
  span:"#gold v2.4 h1.1 v-.9 #ebony s6.6,4 h1.6 v-1.2 h1 v-4.3",flem:"#gold v1.4 h.8 v-.4 #ebony c2.2,1.5 h1.8 o1.2,1 h1 c2.6,-1.6 h.9 v-1.9",
  dutch:"#gold v1.1 h.6 #ebony v.6 h3.6 c1.5,1.1 h.9 v-2.8",l13:"#gold v2.2 h.5 v-.7 #_gc q3,2.6 #_gc o3,-1 #gold h.9 v-3.1",
  l14:"#gold v3 h.6 v-1.2 e1.4,.8 #_gc l6,4 #gold o1.4,1.2 h1.2 v-7",l15:"#gold v2.4 h.5 v-.8 c2.6,2.2 #_gc h3.6 #gold o1.2,1 h.8 v-4.8",
  emp:"#gold v2.4 h.5 v-1 #_gc c6.2,3.6 #gold v.4 h1.4 v-5.4",mat:"#ebony v1.8 h1.7 v-1.8",ceil:"#gold v5 h2 v-1.5 #_gc l16,8 #gold o4,3 h3 v-14.5"};
export const FW=k=>mo(FR[k]).reduce((m,r)=>max(m,...r.p.map(p=>p[0])),0);
const FY=k=>mo(FR[k]).reduce((m,r)=>max(m,...r.p.map(p=>p[1])),0); // 額縁のいちばん手前の出っぱり
const clip=(e,y0,y1)=>{const t=e.y+e.h;if(t+(e.a||0)<=y0+1e-6||e.y>=y1-1e-6)return null;const y=max(e.y,y0);return t>=y1-1e-6?{...e,y,h:y1-y,a:0}:{...e,y,h:t-y}};
export class Room{
  constructor(n,W,L,H,o={}){Object.assign(this,{n,W,L,H,rad:0,frame:"ven",dm:"walnut",...o});this.g=new Geo([0,H*.42,-L/2],o.d||.075);this.ops={L:[],R:[],E:[],S:[]};this.wins=[];this.flames=[];this.lamps=[];this.spots=[];this.works=[];this.block=[];this.doors=[];this.late=[];this.gems=[]}
  len(k){return k==="L"||k==="R"?this.L:this.W}
  map(k){const {W,L}=this;return{L:p=>[-W/2+p[2],p[1],-p[0]],R:p=>[W/2-p[2],p[1],-p[0]],E:p=>[p[0]-W/2,p[1],-L+p[2]],S:p=>[W/2-p[0],p[1],-p[2]]}[k]}
  side(k,fn){this.g.in(this.map(k),()=>fn(this.g,this.len(k)));return this}
  world(k,p){return this.map(k)(p)}
  done(){for(const f of this.late)f();this.late=[];this.g.pack(this.aw||1024);return this}
  /* 床と天井 */
  floor(m,o={}){const {W,L}=this;this.g.quad(m,[-W/2,0,0],[W,0,0],[0,0,-L],{d:o.d||.06,dir:[0,1,0],uv0:o.uv0||[-W/2,0],...o});this.fm=m;return this}
  flat(m,y,o={}){const {W,L}=this;this.g.quad(m,[-W/2,y,0],[W,0,0],[0,0,-L],{d:.1,uv0:[-W/2,0],...o});return this}
  walls(st,ks="LERS"){const r=this.rad,{W,L}=this;for(const k of ks)this.side(k,(g,l)=>{for(const [y0,y1,m,o] of st)g.wall(m,l-r,y0,y1,this.ops[k].map(e=>clip(e,y0,y1)).filter(Boolean),{s0:r,...o})});
    if(r)for(const [x,z,a] of[[-W/2+r,-L+r,PI],[W/2-r,-L+r,1.5*PI],[W/2-r,-r,0],[-W/2+r,-r,PI/2]])for(const [y0,y1,m,o] of st)this.g.grid((u,v)=>{const q=a+PI/2*u;return[x+r*cos(q),mix(y0,y1,v),z+r*sin(q)]},lin(10),[0,1],{m,uv:(u,v)=>[u*r*PI/2,mix(y0,y1,v)],...o});return this}
  /* 部屋をひと回りする、くり形。gap：とぎれる所を選ぶ */
  ring(pr,y,o={}){const {W,L}=this,r=this.rad,P=(k,s)=>{const p=this.map(k)([s,0,0]);return[p[0],p[2]]},all=[];let cur=[];const add=p=>{const q=cur[cur.length-1];if(!q||hypot(q[0]-p[0],q[1]-p[1])>1e-6)cur.push(p)};
    const cor=(x,z,a)=>{if(r){cur[cur.length-1][2]=1;for(let i=1;i<9;i++)add([x+r*cos(a+PI/2*i/9),z+r*sin(a+PI/2*i/9),1])}};
    const wall=(k,rev)=>{const l=this.len(k),e=[r,...this.ops[k].filter(e=>o.gap&&o.gap(e)).sort((a,b)=>a.s-b.s).flatMap(e=>[e.s-e.w/2-(o.pad||0),e.s+e.w/2+(o.pad||0)]),l-r];if(rev)e.reverse();for(let i=0;i<e.length;i+=2){const p=P(k,e[i]);if(r&&!i)p[2]=1;add(p);add(P(k,e[i+1]));if(i+2<e.length){all.push(cur);cur=[]}}};
    wall("L");cor(-W/2+r,-L+r,PI);wall("E");cor(W/2-r,-L+r,1.5*PI);wall("R",1);cor(W/2-r,-r,0);wall("S");cor(-W/2+r,-r,PI/2);
    const pl=(a,b,h)=>[a,h+y,b],q={pl,d:max(.09,2*(W+L)/930),...o};
    if(!all.length){const f=cur[0],e=cur[cur.length-1];if(hypot(f[0]-e[0],f[1]-e[1])<1e-6)cur.pop();this.g.sweep(pr,cur,{...q,closed:1})}
    else{const f=all.shift();for(const p of f)add(p);for(const a of[...all,cur])this.g.sweep(pr,a,q)}return this}
  /* 出っぱりのまわりに巻く、くり形（柱の台や柱頭） */
  wrap(g,pr,s,w,d,y,o={}){g.sweep(pr,[[s-w/2,-.02],[s-w/2,d],[s+w/2,d],[s+w/2,-.02]],{pl:(a,b,h)=>[a,h+y,b],side:1,...o});return this}
  /* 扉。to：1 次の部屋へ, -1 前の部屋へ, 0 かざり */
  door(k,s,o={}){const e={s,w:o.w||DW,y:0,h:o.h||DH,door:1};this.ops[k].push(e);const id=k+this.doors.length;const D={k,s,to:o.to||0,id,leaf:[]};this.doors.push(D);const m=o.m||this.dm,W=e.w,H=e.h;
    this.late.push(()=>this.side(k,g=>{g.reveal(o.rm||m,e,DD);g.quad(o.fm||this.fm,[s-W/2,0,0],[W,0,0],[0,0,-DD],{dir:[0,1,0]});
      if(o.case!==0)g.sweep(o.case||"#gold v3 h1.5 v-1 #"+m+" h6 v2 o3,3 h2 v-7",[[s-W/2,0],[s-W/2,H],[s+W/2,H],[s+W/2,0]],{side:1});
      const th=.05,dz=-DD+.03+th;for(let j=0;j<2;j++){const n0=g.P.length,a=s-W/2+j*W/2+.004,b=a+W/2-.008;g.grp="D"+id+j;g.quad(m,[a,.015,dz],[b-a,0,0],[0,H-.02,0],{uv0:[a,0]});
        for(const [y0,y1] of o.pan||[[.14,.8],[.94,H-.62],[H-.5,H-.13]])g.panel(o.pr||"#gold h1 v1.4 o1.4,.8 #"+m+" c2.4,-1.4 h1 v1.2 h3",a+.1,y0,b-.1,y1,{side:1,pl:(x,y,h)=>[x,y,dz+h]});
        const c=dz-th/2,M=g.M,q=g.P.slice(n0);for(const p of q)g.P.push({...p,sh:p,fl:-p.fl,F:(u,v)=>{const t=p.f(u,v);return M([t[0],t[1],2*c-t[2]])},f:(u,v)=>{const t=p.f(u,v);return[t[0],t[1],2*c-t[2]]}});
        const X=j?a:b;g.quad(m,[X,.015,dz-th],[0,0,th],[0,H-.02,0],{out:()=>[(a+b)/2,1,c],uv0:[X,0]});g.P[g.P.length-1].sh=q[0];
        const hx=j?a+.055:b-.055;g.in(p=>[hx+p[0],1.05+p[2],dz+p[1]],()=>g.lathe("v1.4 o1.4,.8 t3.6,1 c-2.6,.8",{m:"gold",x:.013,seg:10,d:.06}));
        g.grp="";const pv=this.world(k,[j?b:a,0,-DD+.03]);D.leaf.push({g:"D"+id+j,x:pv[0],z:pv[2],s:j?1:-1})}
      if(o.top)o.top(g,e)}));return this}
  /* 窓。w幅 y下 h高さ a上の丸み g尖頭 D奥行 bars:[縦,横] */
  win(k,s,o){const e={s,w:o.w,y:o.y,h:o.h,a:o.a||0,g:o.g,win:1};this.ops[k].push(e);const D=o.D||.42,T=o.h+(o.a||0),W=o.w,wp=p=>(o.M||this.map(k))(p);
    const P=wp([s-W/2,o.y,-D]),U=VV.sub(wp([s+W/2,o.y,-D]),P),V=VV.sub(wp([s-W/2,o.y+T,-D]),P),N=VV.nz(VV.sub(wp([s,o.y+T/2,-D+.1]),wp([s,o.y+T/2,-D])));this.wins.push({o:P,u:U,v:V,n:N,t:o.tint||[1,1,1],a:o.a||0,g:o.g?1:0});
    this.late.push(()=>this.side(k,g=>{g.reveal(o.rm,e,D+.03,{sill:1});const pl=(a,b,h)=>[a,b,-D+h],bm=o.bm||"walnut",ol=outline(e);
      if(bm){g.sweep(o.fr||"v5 h1 o1.5,1 h3",ol,{m:bm,side:-1,closed:1,pl,d:.12});const [nx,ny]=o.bars||[2,3],b=o.b||3,pr=`v3 h${b} v-3`,x=-b/200,t=e.y+e.h,at=q=>e.a?arch(e)((e.g?((q)=>{let l=0,r=1;for(let i=0;i<30;i++){const m=(l+r)/2;arch(e)(m)[0]<q?l=m:r=m}return l})(q):Math.acos(max(-1,min(1,-(q-s)/(W/2))))/PI))[1]:t;
        const fan=o.fan&&e.a;for(let i=1;i<nx;i++){const X=s-W/2+W*i/nx;g.sweep(pr,[[X,e.y],[X,fan?t:at(X)]],{m:bm,x,pl,d:.15})}
        for(let i=1;i<=ny;i++)if(i<ny||e.a){const Y=e.y+e.h*i/ny;g.sweep(pr,[[s-W/2,Y],[s+W/2,Y]],{m:bm,x,pl,d:.15})}
        if(fan)for(let i=1;i<o.fan;i++){const q=PI*i/o.fan;g.sweep(pr,[[s-.16*cos(q)*W/2,t+.16*sin(q)*e.a],[s-cos(q)*W/2,t+sin(q)*e.a]],{m:bm,x,pl,d:.15})}}
      g.quad(o.pane||"pane",[s-W/2,e.y,-D],[W,0,0],[0,T,0],{no:1,d:9});if(o.case)g.sweep(o.case,outline(e,o.sill),{side:1,closed:o.sill,d:.1,m:o.cm||o.rm});if(o.top)o.top(g,e)}));return this}
  /* 壁のくぼみ（奥の面つき）。礼拝堂や鏡・板の入る所 */
  niche(k,s,o){const e={s,w:o.w,y:o.y||0,h:o.h,a:o.a||0,g:o.g,door:!o.y,nic:1};this.ops[k].push(e);const D=o.D||.5,T=e.h+e.a;this.late.push(()=>this.side(k,g=>{g.reveal(o.rm,e,D,{sill:!!o.y});g.quad(o.m,[s-e.w/2,e.y,-D],[e.w,0,0],[0,T,0],{uv0:[s-e.w/2,e.y],d:o.d,...(o.q||{})});if(!o.y)g.quad(o.fm||this.fm,[s-e.w/2,0,0],[e.w,0,0],[0,0,-D],{dir:[0,1,0]});if(o.case)g.sweep(o.case,outline(e,o.sill),{side:1,closed:o.sill,d:.1,m:o.cm||o.rm});if(o.top)o.top(g,e)}));return this}
  /* 作品を掛ける。items は まわる順。[a,b] は上下に並べる。0 は空き */
  hang(k,items,o={}){const L=this.len(k),s0=o.s0==null?.5:o.s0,s1=o.s1==null?L-.5:o.s1,mh=o.mh||2.5,mw=o.mw||4.2,gap=o.gap||.55,fr=o.f||this.frame,sc=o.sc||1;
    const col=items.map(it=>{const a=(Array.isArray(it)?it:[it]).filter(Boolean).map(key=>{const [r,,t]=WK[key];let h=showH(key)*sc;h=min(h,mh,mw/r);const f=t?"mat":fr,m=t?.07:0;return{key,h,w:h*r,f,m,fw:(o.fw||FW(f))+m}});return{a,w:max(0,...a.map(q=>q.w+2*q.fw)),h:a.reduce((t,q)=>t+q.h+2*q.fw,0)+(a.length-1)*.16}});
    const at=o.at;let pos;if(at)pos=at;else{const tw=col.reduce((t,c)=>t+c.w,0),n=col.length,room=s1-s0,k0=min(1,(room-gap*(n+1)*.8)/tw);if(k0<1)for(const c of col){c.w*=k0;c.h*=k0;for(const q of c.a){q.w*=k0;q.h*=k0}}const free=(room-tw*k0)/(n+1);let x=s0;pos=col.map(c=>{x+=free;const p=x+c.w/2;x+=c.w;return p});if(k==="R")pos=pos.map(p=>s0+s1-p)}
    col.forEach((c,i)=>{const y=o.y||1.78,lo=o.lo||1.12;let t=max(y+c.h/2,lo+c.h);if(o.top)t=min(t,o.top);for(const q of c.a){const cy=t-q.fw-q.h/2;this.put(k,pos[i],cy,q.w,q.h,q.key,q.f,q.m,{d:o.d,sy:o.sy,sd:o.sd});t-=q.h+2*q.fw+.16}});return this}
  put(k,s,y,w,h,key,f=this.frame,mt=0,o={}){const d=.03+(o.d||0),mp=o.M||this.map(k),C=mp([s,y,d]),N=VV.nz(VV.sub(mp([s,y,d+1]),C)),rv=k==="R",X=VV.nz(VV.sub(mp([s+(rv?-1:1),y,d]),C)),Y=VV.nz(VV.sub(mp([s,y+1,d]),C));this.works.push({k:key,C,n:N,r:X,up:Y,w,h,fw:FW(f)+mt,side:k,f,dep:FY(f)});
    this.late.push(()=>{const go=g=>{g.grp="P:"+key;g.grid((u,v)=>[s-w/2+w*u,y-h/2+h*v,d],[0,1],[0,1],{m:"pic",d:max(w,h)/18,uv:(u,v)=>[rv?1-u:u,v],tag:key});g.grp="";const pl=(a,b,q)=>[a,b,d-.028+q],r=(e)=>[[s-w/2-e,y-h/2-e],[s-w/2-e,y+h/2+e],[s+w/2+e,y+h/2+e],[s+w/2+e,y-h/2-e]];
        if(mt)g.sweep("#mat v3.2 h.3 v-.2 h"+(mt*100-.3),r(0),{closed:1,side:1,pl,d:.12});g.sweep(FR[f],r(mt),{closed:1,side:1,pl,d:max(.07,(w+h)/22)})};if(o.M)this.g.in(o.M,go);else this.side(k,go)});
    if(!o.nospot){const D=o.sd||1.7,up=min(o.sy||h/2+1.15,this.H-.4-y),a=mp([s,y+up,d+D]),v=VV.sub(C,a),l=VV.len(v),R=hypot(w,h)/2+.25;this.spots.push({p:a,d:VV.nz(v),l,c0:cos(Math.atan(R/l)),c1:cos(Math.atan((R*1.8+.55)/l)),cs:abs(VV.dot(VV.nz(v),N))})}
    return this}
  /* 天井画。上が入口側（歩きながら見上げた向き） */
  ceil(key,x,z,w,h,y,f="ceil"){this.put("C",0,0,w,h,key,f,0,{M:p=>[x+p[0],y-p[2],z+p[1]],sd:2.6,sy:.4,nospot:1});this.spots.push({p:[x,y-4,z],d:[0,1,0],l:4,c0:cos(Math.atan(hypot(w,h)/2/4)),c1:cos(Math.atan(hypot(w,h)*.8/4)),cs:1});return this}

  /* ---- 柱 ---- */
  leaf(g,m,w,h,c,o={}){g.grid((u,v)=>{const a=2*u-1,W=w/2*sqrt(max(0,sin(PI*(.18+.8*v))))*(1+.13*cos(v*20)),r=c*v*v*v*1.5;return[a*W,h*(v*1.18-.34*v*v*v*v),r+.012-abs(a)*W*.35+c*.12*(1-abs(a))]},lin(4),lin(6),{m,d:.1,dv:.06,dir:null,out:o.out,...o})}
  volute(g,m,r,x,y,z,ry,k=1,t=.013){const p=[];for(let i=0;i<=22;i++){const a=i/22*PI*3.6,R=r*Math.pow(1-i/24,1.1);p.push([k*(R*sin(a)-r*.1),R*cos(a),0])}g.at(x,y,z,()=>g.tube(m,p,u=>t*(1-.35*u),{seg:5,d:.12}),ry)}
  /* コリント式の柱頭（葉と渦巻き） r は柱の半径、h は高さ */
  cor(g,m,x,y,z,r,h){g.at(x,y,z,()=>{g.lathe([{p:[[r*.98,0,1],[r*.9,h*.25],[r*.92,h*.55],[r*1.05,h*.8],[r*1.25,h*.9,1]]}],{m,seg:16,d:.12});
      for(const [n,h1,c,o] of[[8,h*.46,r*.42,0],[8,h*.74,r*.5,.5]])for(let i=0;i<n;i++){const a=(i+o)/n*2*PI;g.at(r*.93*sin(a),0,r*.93*cos(a),()=>this.leaf(g,m,r*.78,h1,c,{out:()=>[0,h1/2,-r]}),a)}
      for(let i=0;i<4;i++){const a=PI/4+i*PI/2;this.volute(g,m,r*.27,r*1.28*sin(a),h*.76,r*1.28*cos(a),a-PI/2,1,r*.055)}
      const A=[];for(let i=0;i<4;i++){const a=PI/4+i*PI/2,b=a+PI/2,q=r*1.62;A.push([q*sin(a),q*cos(a)]);for(let j=1;j<6;j++){const t=j/6,k=1-.55*sin(PI*t)*.42;A.push([mix(q*sin(a),q*sin(b),t)*k,mix(q*cos(a),q*cos(b),t)*k,1])}}
      g.sweep(`v${h*5} o1.4,1.4 v${h*3}`,A,{closed:1,side:-1,m,pl:(a,b,c)=>[a,h*.88+c,b],out:()=>[0,h*.9,0],d:.12});g.box(m,-r*1.1,h*.985,-r*1.1,r*1.1,h*1.0,r*1.1,{s:"Y"})});return this}
  /* 柱。r 半径、fl みぞの数、cap：cor / ion / tus */
  column(x,z,y0,h,r,o={}){const g=this.g,m=o.m,cm=o.cm||m,bm=o.bm||cm,ch=o.cap==="cor"?r*2.3:o.cap==="ion"?r*1:r*.9,bh=r*1.05,fl=o.fl||0,k=max(.12,h/16);
    g.at(x,y0,z,()=>{const R=r*100;g.box(bm,-r*1.42,0,-r*1.42,r*1.42,r*.36,r*1.42,{s:"xXzZY"});g.lathe(`t${R*.36},${R*.16} v${R*.04} e${R*.22},${R*.05} v${R*.04} t${R*.22},${R*.1} c${-R*.14},${R*.1}`,{m:bm,x:r*1.18,y:r*.36,seg:26,d:.08});
      const y1=bh,y2=h-ch,n=fl?fl*4:26;g.grid((u,v)=>{const t=v,e=r*(1-.15*Math.pow(t,1.7)),a=u*2*PI;let q=e;if(fl){const w=(u*fl)%1;const c=min(1,max(0,(w-.12)/.76));q=e*(1-.075*sqrt(max(0,1-(2*c-1)*(2*c-1)))*(c>0&&c<1?1:0)*sm(0,.02,t)*sm(1,.98,t))}return[q*cos(a),mix(y1,y2,v),q*sin(a)]},lin(n),lin(9),{m,out:p=>[0,p[1],0],d:.11,dv:k});
      if(o.cap==="cor"){g.lathe(`t${R*.1},${R*.07}`,{m:cm,x:r*.86,y:y2-r*.05,seg:22});this.cor(g,cm,0,y2,0,r*.86,ch)}
      else if(o.cap==="ion"){g.lathe(`t${R*.1},${R*.05} v${R*.16} o${R*.26},${R*.26}`,{m:cm,x:r*.86,y:y2,seg:24});const w=r*1.12;for(const s of[1,-1]){for(const q of[1,-1])this.volute(g,cm,r*.46,q*w,y2+ch*.52,s*r*.98,s>0?0:PI,q*s,r*.085);g.box(cm,-w,y2+ch*.62,s*r*.98-.02,w,y2+ch*.86,s*r*.98+.02)}for(const q of[1,-1])g.in(p=>[q*w+p[0],y2+ch*.52+p[2],p[1]],()=>g.lathe([{p:[[r*.44,-r*.97,1],[r*.3,-r*.3],[r*.3,r*.3],[r*.44,r*.97,1]]}],{m:cm,seg:14,d:.12}));g.box(cm,-r*1.28,y2+ch*.86,-r*1.2,r*1.28,y2+ch,r*1.2)}
      else{g.lathe(`t${R*.1},${R*.06} v${R*.2} h${R*.06} v${R*.06} o${R*.26},${R*.22}`,{m:cm,x:r*.86,y:y2,seg:24});g.box(cm,-r*1.25,y2+ch*.72,-r*1.25,r*1.25,y2+ch,r*1.25)}});
    this.block.push([x-r*1.4,z-r*1.4,x+r*1.4,z+r*1.4]);return this}
  /* 壁に付いた平たい柱 */
  pil(k,s,y0,y1,w,d,o={}){this.late.push(()=>this.side(k,g=>{const D=d*100,W=w*100,ch=o.cap==="cor"?w*1.1:o.cap?w*.42:0,bh=o.base===0?0:w*.42,m=o.m,cm=o.cm||m,bm=o.bm||m;let pr;
      if(o.fl){const n=o.fl,u=W/(n*1.35+.35);pr=`v${D} h${u*.35} `+Array(n).fill(`e0`).map(()=>`v-.01 l${u*.18},${-u*.3} l${u*.32},${-u*.12} l${u*.32},${u*.12} l${u*.18},${u*.3} v.01 h${u*.35}`).join(" ")+` v${-D}`}
      else if(o.pan)pr=`#${m} v${D} h${W*.16} #${o.pm||m} v-.8 l.8,-.6 h${W*.68-1.6} l.8,.6 v.8 #${m} h${W*.16} v${-D}`;else pr=`v${D} h${W} v${-D}`;
      g.sweep(pr,[[s-w/2,y0+bh],[s-w/2,y1-ch]],{m,side:-1,d:.14,dv:.05});
      if(bh){this.wrap(g,`#${bm} v${bh*42} h-1.2 t${bh*22},${bh*8} v${bh*4} t${bh*14},${bh*5} c${-bh*8},${bh*12}`,s,w+.05,d+.025,y0,{x:.02})}
      if(o.cap==="cor"){g.box(cm,s-w/2+.004,y1-ch,0,s+w/2-.004,y1-ch*.1,d*.9,{s:"xXZ"});const n=3;for(const [h1,c,of,nn] of[[ch*.48,w*.17,0,3],[ch*.74,w*.2,.5,2]])for(let i=0;i<nn;i++)g.at(s-w/2+w*(i+.5)/nn,y1-ch,d*.92,()=>this.leaf(g,cm,w*.4,h1,c,{out:()=>[0,h1/2,-1]}));
        for(const q of[1,-1])this.volute(g,cm,w*.15,s+q*w*.5,y1-ch*.26,d+.03,0,q,w*.03);this.wrap(g,`#${cm} v${ch*5} o1.2,1.4 v${ch*3}`,s,w*1.24,d+w*.12,y1-ch*.12)}
      else if(o.cap)this.wrap(g,`#${cm} t${ch*16},${ch*6} v${ch*30} h1 v${ch*8} o${ch*26},${ch*24} h1 v${ch*22}`,s,w,d,y1-ch)}));return this}
  /* 三角や弓形の破風 */
  ped(g,m,s,y,w,h,d,pr,seg){const n=seg?14:2,P=[];for(let i=0;i<=n;i++){const t=i/n;P.push([s-w/2+w*t,seg?y+h*sin(PI*t)**.9:y+h*(1-abs(2*t-1)),seg&&i&&i<n?1:0])}g.sweep(pr,P,{side:1,m,pl:(a,b,q)=>[a,b,q]});const A=u=>{const i=min(n-1,floor(u*n)),t=u*n-i;return[mix(P[i][0],P[i+1][0],t),mix(P[i][1],P[i+1][1],t)]};g.grid((u,v)=>{const p=A(u);return[p[0],mix(y,p[1],v),d]},lin(n),[0,1],{m});return this}

  /* ---- 天井 ---- */
  /* 梁：ax z なら奥へのびる梁 */
  beams(m,n,w,h,y,o={}){const {W,L}=this,g=this.g,b=o.bot||m,tr=!o.along,T=tr?L:W,S=tr?W:L,pl=tr?(a,c,q)=>[c,y-q,-a]:(a,c,q)=>[-W/2+a,y-q,-c];
    for(let i=0;i<n;i++){const c=T*(i+.5)/n,x=-w/2;const e=o.e||[-S/2,S/2],q=tr?e:[0,L];g.sweep(o.pr?o.pr:`#${m} v${h*100-1.5} l1.5,1.5 #${b} h${w*100-3} #${m} l1.5,-1.5 v${-(h*100-1.5)}`,[[c,q[0]],[c,q[1]]],{side:-1,x,pl,d:.16,dv:.09,dir:[0,-1,0],asp:o.asp||2})}return this}
  /* 格間（四角いくぼみが並ぶ天井）。S×T の面を ns×nt に分ける。座標は (s,t,手前) */
  coffer(g,m,pm,S,T,ns,nt,o={}){const r=o.rim||.12,e=o.e||.05,d=o.dep||.14,st=o.st||1;const kn=(A,n)=>{const c=A/n,k=[0];for(let i=0;i<n;i++){const a=i*c;k.push(a+r/2);for(let j=0;j<st;j++){k.push(a+r/2+e*(2*j+1)*.5+e*j*.5,a+r/2+e*(j+1)*1.5)}for(let j=st-1;j>=0;j--)k.push(a+c-r/2-e*(j+1)*1.5,a+c-r/2-e*(2*j+1)*.5-e*j*.5);k.push(a+c-r/2)}k.push(A);return[...new Set(k.map(v=>v/A))].sort((a,b)=>a-b).filter((v,i,q)=>!i||v-q[i-1]>1e-5)};
    const dp=(x,c)=>{const a=((x%c)+c)%c,b=min(a,c-a)-r/2;if(b<=0)return 0;let z=0;for(let j=0;j<st;j++){const p=e*(j*1.5),q=p+e*.5;z=max(z,b<=p?0:b<q?(j+(b-p)/(q-p))*d/st:(j+1)*d/st)}return z},cs=S/ns,ct=T/nt;
    g.grid((u,v)=>{const s=u*S,t=v*T;return[s,t,-min(dp(s,cs),dp(t,ct))]},kn(S,ns),kn(T,nt),{m,hu:1,hv:1,d:o.d||.09});
    if(pm)for(let i=0;i<ns;i++)for(let j=0;j<nt;j++){const q=r/2+e*1.5*st;g.grid((u,v)=>[i*cs+mix(q,cs-q,u),j*ct+mix(q,ct-q,v),-d+.006],o.cu||[0,1],o.cv||[0,1],{m:pm,uv:(u,v)=>[u,v],d:.12})}return this}
  /* 半円や楕円の筒形の天井の座標： s 奥へ, t 左の下から右の下へ（0〜len）, 手前 */
  bar(y0,b,a=this.W/2){const n=200,c=[0],P=t=>[-a*cos(PI*t),y0+b*sin(PI*t)];for(let i=1;i<=n;i++){const p=P(i/n),q=P((i-1)/n);c.push(c[i-1]+hypot(p[0]-q[0],p[1]-q[1]))}const len=c[n];return{len,M:([s,t,d])=>{const x=min(len,max(0,t));let i=min(n-1,floor(x/len*n));while(i>0&&c[i]>x)i--;while(i<n-1&&c[i+1]<x)i++;const q=PI*(i+(x-c[i])/(c[i+1]-c[i]))/n,p=[-a*cos(q),y0+b*sin(q)],N=VV.nz([cos(q)/a,-sin(q)/b,0]);return[p[0]+N[0]*d,p[1]+N[1]*d,-s]}}}

  /* 平らな天井に格間 */
  cf(m,pm,ns,nt,o={}){const {W,L,H}=this,z0=o.z0||0,z1=o.z1||L;this.g.in(p=>[-W/2+p[0],(o.y||H)-p[2],-z0-p[1]],()=>this.coffer(this.g,m,pm,W,z1-z0,ns,nt,{...o}));return this}
  /* ゴシックの交差ヴォールト。sp アーチのはじまりの高さ, R アーチのとがり */
  rib(sp,n,o={}){const g=this.g,{W,L,H}=this,a=W/2,B=L/n,b=B/2,q=o.q||1.6,top=o.top||H,h0=sqrt(q*q-(q-1)*(q-1)),h=s=>sp+(top-sp)*sqrt(max(0,q*q-(abs(s)+q-1)**2))/h0,TT=j=>Math.sign(j)*(1-(1-abs(j))**2.2)*.9995,vs=[0,.12,.25,.38,.5,.62,.74,.84,.91,.96,.985,1],us=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1];
    for(let i=0;i<n;i++){const z=-B*(i+.5);for(const q of[1,-1]){g.grid((u,v)=>{const s=v*(2*u-1);return[q*a*v,h(s),z+b*s]},us,vs,{m:o.m,dir:[0,-1,0],hu:us.map(u=>u===.5),d:.1,uv:(u,v,p)=>[p[2],p[1]]});g.grid((u,v)=>{const s=v*(2*u-1);return[a*s,h(s),z+q*b*v]},us,vs,{m:o.m,dir:[0,-1,0],hu:us.map(u=>u===.5),d:.1,uv:(u,v,p)=>[p[0],p[1]]})}
      for(const q of[1,-1]){const P=[],Q=[];for(let j=-15;j<=15;j++){const t=TT(j/15);P.push([a*t,h(t)-.05,z+q*b*t])}g.tube(o.rm,P,.10,{seg:8,d:.12})}
      g.at(0,h(0)-.1,z,()=>g.lathe("v0 h16 c3,3 h1 t5,2 h-3 c-17,6",{m:o.bm||"gold",x:.01,y:-.05,seg:12,d:.06}))}
    for(let i=0;i<=n;i++){const z=-B*i+(i===0?-.1:i===n?.1:0),P=[];for(let j=-15;j<=15;j++){const t=TT(j/15);P.push([a*t,h(t)-.06,z])}g.tube(o.rm,P,.135,{seg:10,d:.12})}
    for(const q of[1,-1])for(let i=0;i<n;i++){const P=[];for(let j=-13;j<=13;j++){const t=TT(j/13);P.push([q*(a-.05),h(t)-.04,-B*(i+.5)+b*t])}g.tube(o.rm,P,.075,{seg:7,d:.12})}
    // 壁の束ね柱
    for(const q of[1,-1])for(let i=0;i<=n;i++){const z=-B*i+(i===0?-.12:i===n?.12:0);for(const [dx,dz,r] of[[.2,0,.12],[.11,.2,.075],[.11,-.2,.075]]){if((i===0&&dz>0)||(i===n&&dz<0))continue;g.at(q*(a-dx),0,z+dz,()=>{g.lathe(`v30 c${-r*30},4 t4,${r*18} v3 t3,${r*10}`,{m:o.rm,x:r*1.7,seg:12,d:.1});g.lathe([{p:[[r,.44,1],[r,sp-.32,1]]}],{m:o.sm||o.rm,seg:12,d:.12});g.lathe(`t3,1.4 v2 c${r*70},16 v3 o2,3 v3`,{m:o.cm||o.rm,x:r,y:sp-.34,seg:12,d:.08});for(let e=0;e<6;e++){const A=e/6*2*PI;g.at(r*sin(A),sp-.3,r*cos(A),()=>this.leaf(g,o.cm||o.rm,r*1.5,.17,r*.9,{out:()=>[0,.1,-r]}),A)}})}}return this}
  /* ねじれた柱 */
  twist(g,m,x,y,z,h,r,k,cm){g.at(x,y,z,()=>{g.lathe(`t${r*45},${r*25} v${r*20} t${r*30},${r*14}`,{m:cm,x:r*1.15,seg:18,d:.08});const y0=r*.95,y1=h-r*2.1;g.grid((u,v)=>{const t=v*k*2*PI,e=sm(0,.06,v)*sm(1,.94,v),a=u*2*PI;const R=r*(1-.12*v)*(1+.05*cos(a*1-t)*e);return[R*cos(a)+r*.34*e*cos(t),mix(y0,y1,v),R*sin(a)+r*.34*e*sin(t)]},lin(18),lin(k*10),{m,out:(p,u,v)=>{const t=v*k*2*PI,e=sm(0,.06,v)*sm(1,.94,v);return[r*.34*e*cos(t),p[1],r*.34*e*sin(t)]},d:.08});this.cor(g,cm,0,y1,0,r*.9,r*2.1)});return this}
  /* 絵を囲む小さな神殿の形（柱＋破風） */
  aed(k,s,w,y0,y1,o={}){const m=o.m,c=o.c||.2,d=o.d||.12;for(const q of[1,-1])this.pil(k,s+q*(w/2+c/2),y0,y1,c,d,{m,cm:o.cm,cap:o.cap||1,fl:o.fl});this.late.push(()=>this.side(k,g=>{const W=w+2*c+.06;this.wrap(g,`#${m} v0 h.5 v5 h1 v5 h-1 #${o.fm||m} v9 #${m} h1.5 v2 o3,3 h2 v3 c2,2 h-14`,s,W-.06,d,y1);g.quad(m,[s-W/2,y1+.29,0],[W,0,0],[0,0,d+.08],{dir:[0,1,0]});if(o.ped!==0)this.ped(g,m,s,y1+.29,W+.2,o.ph||.4,d*.45,`#${m} v${d*70} h1.5 v2 c3,2 h1.5 v2 h1 v${-d*70-6}`,o.seg)}));return this}
  /* ---- 灯り・家具 ---- */
  cd(g,x,y,z,h=.13,r=.012){g.at(x,y,z,()=>{g.lathe("c2.6,1 h.6 v.5 h-3",{m:this.cg||"gold",x:.012,y:-.02,seg:10,d:.2});g.lathe([{p:[[r,0,1],[r,h,1]]}],{m:"wax",seg:7,d:.2})});const M=g.M,p=M?M([x,y+h+.022,z]):[x,y+h+.022,z];this.flames.push(p)}
  /* つり灯り。R 半径, n 本数, two：2段 */
  chand(x,y,z,R,n,o={}){const g=this.g,m=o.m||"gold",top=o.top||this.H,n0=this.flames.length;g.at(x,y,z,()=>{const p=[];for(let i=0;i<=1;i++)p.push([0,.75*(o.k||1)+i*(top-y-.75*(o.k||1)),0]);g.tube(m,p,.012,{seg:6,d:.3});const k=o.k||1;
      g.lathe(o.pr||"o3,2 t5,2 c-1.6,4 v3 o4.6,5 q-2.4,5 c-2,6 t3,1.6 v7 o2.6,3 q-2.4,8 v7 t3,1.4 v10",{m,x:.012,y:-.16*k,seg:14,d:.08});
      const arm=(R,n,y0,a0)=>{for(let i=0;i<n;i++){const a=a0+i/n*2*PI,q=[];for(let j=0;j<=12;j++){const t=j/12;q.push([(.03+(R-.03)*(t+.12*sin(2*PI*t)*(1-t)))*1,y0-.2*R*sin(PI*t*1.15)+.1*t*t,0])}g.in(p=>[p[0]*cos(a)-p[2]*sin(a),p[1],p[0]*sin(a)+p[2]*cos(a)],()=>{g.tube(m,q,u=>.011*(1-.3*u),{seg:5,d:.14});const e=q[12];this.cd(g,e[0],e[1]+.015,0)})}};
      arm(R,n,.02,0);if(o.two)arm(R*.58,round(n/2),.34*k,.3)});
    const N=this.flames.length-n0;this.lamps.push({p:[x,y+.32,z],r:R,i:N*(o.i||1)});if(o.gem)this.gem(x,y,z,R,n,o);return this}
  /* 水晶の飾り（位置だけ決めて、描くのは表示のとき） */
  gem(x,y,z,R,n,o){const G=this.gems,add=(r,a,h,s)=>G.push([x+r*cos(a),y+h,z+r*sin(a),s]);for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+.5)/n*2*PI;for(let j=1;j<8;j++){const t=j/8;add(mix(.05,R,t),a,mix(.62,.1,t)-.16*sin(PI*t),.014)}for(let j=0;j<4;j++)add(R,a,-.03-.045*j,j===3?.026:.012);for(let j=1;j<7;j++){const t=j/7,q=a+t/n*2*PI;add(R*(1-.04*sin(PI*t)),q,.08-.13*sin(PI*t),.012)}add(R*.55,b,-.12,.024);add(R*.3,b,-.19,.022)}add(0,0,-.3,.04)}
  bench(x,z,w,d,o={}){const g=this.g,h=.44,m=o.m||"velvet",l=o.lm||"gold";g.at(x,0,z,()=>{g.grid((u,v)=>{const a=2*u-1,b=2*v-1,k=Math.pow(max(0,(1-Math.pow(abs(a),6))*(1-Math.pow(abs(b),6))),.35);return[a*w/2,h-.09+.12*k,b*d/2]},[0,.02,.06,.14,.3,.5,.7,.86,.94,.98,1],[0,.03,.1,.25,.5,.75,.9,.97,1],{m,dir:[0,1,0],d:.07});
      g.sweep("v7 h1 v2 h-2",[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],{closed:1,side:-1,m:l,pl:(a,b,q)=>[a,h-.16+q,b],out:()=>[0,h,0],d:.12});for(const a of[-1,1])for(const b of[-1,1])g.at(a*(w/2-.07),0,b*(d/2-.07),()=>g.lathe("v2 o.8,.6 c-.8,3 v14 t3,1.2 v5",{m:l,x:.026,seg:9,d:.1}))},o.ry||0);const c=o.ry?d:w,e=o.ry?w:d;this.block.push([x-c/2-.15,z-e/2-.15,x+c/2+.15,z+e/2+.15]);return this}
  /* じゅうたんを掛けた机 */
  table(x,z,w,d,o={}){const g=this.g,h=.78,m=o.m||"oak";g.at(x,0,z,()=>{for(const a of[-1,1])for(const b of[-1,1])g.at(a*(w/2-.14),0,b*(d/2-.14),()=>g.lathe("t5,2 v4 t14,5 v3 c2,6 v10 c-2,6 t6,2 v8",{m,x:.035,seg:12,d:.1}));g.box(m,-w/2+.08,.12,-d/2+.1,w/2-.08,.17,-d/2+.16);g.box(m,-w/2+.08,.12,d/2-.16,w/2-.08,.17,d/2-.1);g.box(m,-w/2,h-.14,-d/2,w/2,h-.02,d/2,{s:"xXzZy"});
      const dr=.36,X=w/2+.02,Z=d/2+.02;g.quad("carpet",[-X,h,-Z],[2*X,0,0],[0,0,2*Z],{dir:[0,1,0],uv0:[0,0]});for(const [P,U,L,n] of[[[-X,h,Z],[2*X,0,0],2*X,[0,1]],[[X,h,Z],[0,0,-2*Z],2*Z,[1,0]],[[X,h,-Z],[-2*X,0,0],2*X,[0,-1]],[[-X,h,-Z],[0,0,2*Z],2*Z,[-1,0]]]){const k=Math.round(L*5);g.grid((u,v)=>{const a=v*.055*(1+.8*sin(u*k*2*PI)),y=h-v*dr*(1-.05*cos(u*k*2*PI));return[P[0]+U[0]*u+n[0]*a,y,P[2]+U[2]*u+n[1]*a]},lin(k*6),[0,.15,.4,.7,1],{m:"carpet",uv:(u,v)=>[u*L,v*dr],out:()=>[0,h/2,0],d:.07})}});this.block.push([x-w/2-.2,z-d/2-.2,x+w/2+.2,z+d/2+.2]);return this}
  vase(x,y,z,k,m,o={}){this.g.at(x,y,z,()=>this.g.lathe(o.pr||"t3,1.4 c-2.4,3 t1.6,.8 o7,10 q2,6 s-6.5,9 v3 o3,2.4 h.6 v.8 h-1.6",{m,x:.055,seg:20,d:.06}),0,k);return this}
  /* 金の飾り（ロカイユ）。(s,y) を中心に、両がわへ渦が開く */
  roc(g,m,s,y,k,f=1){for(const q of[-1,1]){this.volute(g,m,k*.34,s+q*k*.42,y+f*k*.08,.03,0,q,k*.05);this.volute(g,m,k*.2,s+q*k*.86,y-f*k*.08,.026,0,-q,k*.036);g.at(s+q*k*.22,y+f*k*.1,.025,()=>g.in(p=>[p[0]*cos(q*.7)+p[1]*sin(q*.7),(-p[0]*sin(q*.7)+p[1]*cos(q*.7))*f,p[2]],()=>this.leaf(g,m,k*.3,k*.55,k*.1)))}for(let i=-2;i<=2;i++)g.at(s,y,.03,()=>g.in(p=>{const a=i*.38;return[p[0]*cos(a)+p[1]*sin(a),(-p[0]*sin(a)+p[1]*cos(a))*f,p[2]]},()=>this.leaf(g,m,k*.17,k*.62,k*.1)))}
  /* 床に立つ燭台 */
  stand(x,z,h,n=1,o={}){const g=this.g,m=o.m||"gold";g.at(x,0,z,()=>{g.lathe(`v2 o-3,2 c-9,8 t4,2 v${h*22} t6,3 v${h*20} t5,2.4 v${h*16} o4,3 h.5 v1`,{m,x:.17,seg:14,d:.08});const y=h*.58+.31;if(n===1)this.cd(g,0,y,0,.26,.024);else for(let i=0;i<n;i++){const a=i/n*2*PI;const r=.2;g.tube(m,[[0,y-.12,0],[r*.5*cos(a),y-.15,r*.5*sin(a)],[r*cos(a),y-.08,r*sin(a)],[r*cos(a),y,r*sin(a)]],.009,{seg:5,d:.2});this.cd(g,r*cos(a),y+.01,r*sin(a))}this.lamps.push({p:[x,y+.35,z],r:n>1?.2:.02,i:n*(o.i||1)})});this.block.push([x-.25,z-.25,x+.25,z+.25]);return this}
  /* 壁の灯り */
  sconce(k,s,y,n=2,o={}){const m=o.m||"gold",q=[];this.late.push(()=>this.side(k,g=>{g.in(p=>[s+p[0],y+p[2],p[1]*.35+.0],()=>g.lathe("o7,2 q-3,3 c-3,2 h-1",{m,x:.01,seg:16,d:.06}));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.2;g.tube(m,[[0,0,.03],[x*.5,-.07,.1],[x,-.06,.16],[x,.02,.17]].map(p=>[s+p[0],y+p[1],p[2]]),.009,{seg:5,d:.2});this.cd(g,s+x,y+.035,.17)}}));const p=this.world(k,[s,y+.25,.2]);this.lamps.push({p,r:.1,i:n*(o.i||1)});return this}
  /* カーテン。左右どちらかに寄せて結ぶ */
  curtain(k,s,y0,y1,w,q,m,o={}){this.late.push(()=>this.side(k,g=>{const n=o.n||7,ty=.42;g.grid((u,v)=>{const t=v,nar=t<ty?mix(.62,.3,sm(0,ty,t)):mix(.3,1,sm(ty,1,t)),X=u*w*nar,f=.05*(1-.35*t)*(o.f||1)*sin(u*n*2*PI+sin(t*5)*.3)+.03*sin(u*n*PI*1.3+t*3);return[s+q*X,mix(y0,y1,v),.13+f]},lin(n*8),[0,.1,.2,.3,.38,.42,.46,.54,.65,.78,.9,1],{m,d:.06,dv:.1,dir:null});g.at(s+q*w*.15,mix(y0,y1,ty),.14,()=>g.sweep("t4,1.4",[[-w*.17,0],[w*.17,0]],{m:"gold",side:1,pl:(a,b,h)=>[a,b,.05+h]}))}));return this}
  /* 暖炉 */
  fire(k,s,w,h,o={}){const m=o.m||"nero",b=o.b||m,D=o.D||.5;this.late.push(()=>this.side(k,g=>{const W=w/2,iw=W-.32;for(const q of[-1,1]){if(o.col)g.in(p=>[s+q*(W-.17)+p[0],p[1],D-.05+p[2]],()=>this.colm(g,m,o.cm||"white",.09,h-.02));else g.box(m,s+q*(W-.17)-.15,0,0,s+q*(W-.17)+.15,h,D,{s:"xXZ"});g.box(b,s+q*(W-.17)-.15,0,0,s+q*(W-.17)+.15,h,D-.17,{s:"xXZ"})}
      g.box(b,s-W,h,0,s+W,h+.24,D,{s:"xXZy"});g.sweep("o3,2 v1 o5,4 h2 v3",[[s-W,0],[s-W,D],[s+W,D],[s+W,0]],{m,pl:(a,c,q)=>[a,h+.24+q,c]});g.box(m,s-W-.1,h+.3,0,s+W+.1,h+.342,D+.1,{s:"Y"});g.quad("soot",[s-iw,0,.02],[iw*2,0,0],[0,h,0]);g.quad("soot",[s-W,.01,D],[2*W,0,0],[0,0,-D],{dir:[0,1,0]});
      for(let i=0;i<4;i++)g.in(p=>[s+p[1]-.32+(i%2)*.05,.1+(i>1?.11:0)+p[2],.2+(i%2)*.13+p[0]],()=>g.lathe([{p:[[.055,0,1],[.05,.3],[.055,.62,1]]}],{m:"walnut",seg:8,d:.2}))}));const p=this.world(k,[s,.32,.35]);this.lamps.push({p,r:.18,i:o.i||6,f:1});this.fires=(this.fires||[]).concat([[...this.world(k,[s,.16,.27]),w*.2]]);const a=this.world(k,[s-w/2-.1,0,0]),c=this.world(k,[s+w/2+.1,0,D+.2]);this.block.push([min(a[0],c[0]),min(a[2],c[2]),max(a[0],c[0]),max(a[2],c[2])]);return this}
  colm(g,m,cm,r,h){const R=r*100;g.box(cm,-r*1.4,0,-r*1.4,r*1.4,r*.4,r*1.4,{s:"xXzZY"});g.lathe(`t${R*.4},${R*.2} v${R*.1} t${R*.24},${R*.12}`,{m:cm,x:r*1.05,y:r*.4,seg:16});g.lathe([{p:[[r,r*1.1,1],[r*.98,h*.4],[r*.86,h-r*1.2,1]]}],{m,seg:18,d:.12});g.lathe(`t${R*.16},${R*.1} v${R*.3} o${R*.4},${R*.4}`,{m:cm,x:r*.86,y:h-r*1.2,seg:16});g.box(cm,-r*1.4,h-r*.32,-r*1.4,r*1.4,h,r*1.4)}
}
export {mo,lin,arch,outline,rnd,VV,mix,sm};
