/* 美術館を歩く。部屋を描くのは fx.js、部屋の形は rooms.js。ここは、歩く・見回す・近づく・問題・札・案内図の係。
   「入館する」を押したときだけ読みこむ。問題と記録は、ページ側の window.MUSEUM から受け取る */
import {View,T} from "./fx.js";
import {WK,SEEN} from "./works.js";
import {finder,painters} from "./find.js";
const G=self.MUSEUM,{W,LEC,esc}=G,{PI,min,max,abs,hypot,sin,cos,tan,atan,atan2,exp,sqrt}=Math;
const EYE=1.6,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,near=a=>{a%=PI*2;return a>PI?a-PI*2:a<-PI?a+PI*2:a},ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia("(prefers-reduced-motion:reduce)");
/* 展示室のつくり。実在の部屋の写しではなく、時代の様式にならったもの */
const MADE=["","運河に面したヴェネツィアの邸宅にならった広間。赤い絹の壁布に、水面の光がゆれています。","石造りのゴシックの礼拝堂にならった部屋。ステンドグラスの色が床に落ちています。","フィレンツェのラウレンツィアーナ図書館にならった、白壁と灰色の石の部屋。","ローマのバロック聖堂にならった身廊。ねじれ柱と金の光線、天井画は見上げて見ます。","スペインの修道院にならった広間。彩色タイルの腰壁と、高い小窓からの光。","アントウェルペンの収集家の部屋にならった、金の革張りの壁と暖炉。","オランダの市民の家にならった、左の窓から光が入る白い壁の部屋。","フランスの城館にならった広間。百合の紋の壁布と、彩色した梁。","ヴェルサイユ宮の鏡の間にならった広間。窓と鏡が向かい合っています。","ロココのサロンにならった、角の丸い白と金の部屋。空を描いた天井。","古代神殿にならった列柱の広間。天窓の光の下に新古典主義、戻り側の暗い壁にゴヤ。"];
const st=Object.assign({d:{},last:"",room:0,quiz:1,ord:"l",mood:"d",q:"a",lv:0},G.ld("bk-mus",{})),save=()=>G.sv("bk-mus",st);
const hito=l=>{const n=(G.NT||[]).find(n=>n.id==="l"+l);return n?(n.s.match(/^> ひとことで：(.*)$/m)||["",""])[1].replace(/\*\*/g,""):""};

/* ===== 画面の部品 ===== */
const SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',MOON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.6 8.6 0 0 1 9.4 4a8.6 8.6 0 1 0 10.6 10.6z"/></svg>',LENS='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.4"/><path d="m15.4 15.4 5.4 5.4"/></svg>';
const U=document.createElement("div");U.id="mu";U.setAttribute("role","dialog");U.setAttribute("aria-modal","true");U.setAttribute("aria-label","美術館");U.hidden=true;
U.innerHTML=`<canvas id="muc" tabindex="0" aria-label="展示室。矢印キーで歩き、ドラッグで見回せます。床を押すとそこへ歩き、作品を押すと近づきます"></canvas>
<div class="mu-doors"><button data-m="door" data-v="1" hidden></button><button data-m="door" data-v="-1" hidden></button></div>
<div class="mu-top"><button data-m="exit">出る</button><button class="mu-name" id="mur" data-m="map" aria-haspopup="true"></button><button class="mu-ic mu-fb" data-m="find" aria-label="作品をさがす" title="作品をさがす（/ キー）">${LENS}<span>作品をさがす</span></button><button class="mu-ic" data-m="mood" id="mum"></button><button data-m="map">案内図</button></div>
<div class="mu-card" id="mut" hidden></div>
<p class="mu-tip" id="mup" hidden></p>
<div class="mu-nav"><button data-m="prev">前の作品</button><button data-m="next" class="p">次の作品</button></div>
<section class="mu-sheet" id="mus" tabindex="-1" aria-live="polite" hidden></section>
<section class="mu-sheet mu-find" id="muf" role="search" aria-label="作品をさがす" hidden><div class="mu-fh"><div class="mu-fi">${LENS}<input id="muq" type="search" placeholder="作品名か画家の名前" aria-label="作品名か画家の名前" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button class="mu-fx" data-m="wipe" aria-label="入力を消す" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><button data-m="fshut">閉じる</button></div><p class="m" id="mufn" role="status"></p><div class="mu-fl" id="mufl"></div></section>
<div class="mu-load" id="mul" hidden><img alt=""><div><p></p><i><b></b></i><button data-m="retry" hidden>もう一度読みこむ</button></div></div>`;
document.body.append(U);
const $=s=>U.querySelector(s),C=$("#muc"),SH=$("#mus"),FI=$("#muf"),FQ=$("#muq"),FL=$("#mufl");

/* ===== 見取り図 ===== */
let RM=[],items=[];const byTi=new Map,byK=new Map;
const DIR={L:{n:[1,0,0],yaw:PI/2},R:{n:[-1,0,0],yaw:-PI/2},E:{n:[0,0,1],yaw:0},S:{n:[0,0,-1],yaw:PI},C:{n:[0,-1,0],yaw:0}};
const plan=async()=>{if(RM.length)return;const P=await fetch("museum/plan.json").then(r=>{if(!r.ok)throw Error("見取り図を読めない");return r.json()}),w=new Map(W.map(w=>[w.wk,w])),rm=[null],its=[];
  for(const r of P){const R={...r,dr:{},its:[]};for(const [k,s,to] of r.doors)if(to)R.dr[to]={to,x:r.x+(k==="E"?s-r.W/2:r.W/2-s),z:r.z+(k==="E"?-r.L:0)};
    for(const [k,sd,x,y,z,ww,h,fw] of r.works){const it={k,sd,l:r.n,R,x:x+r.x,y,z:z+r.z,w:ww,h,fw,n:DIR[sd].n,yaw:DIR[sd].yaw,work:w.get(k),i:its.length};if(!it.work){console.warn("作品がない",k);continue}its.push(it);R.its.push(it);byTi.set(it.work.ti,it);byK.set(k,it)}rm.push(R)}
  RM=rm;items=its};
const roomAt=z=>{for(let n=1;n<RM.length;n++)if(z>RM[n].z-RM[n].L-.3)return n;return RM.length-1};

/* ===== 名札 ===== */
const FONT='"Shippori Mincho B1","Hiragino Mincho ProN","Yu Mincho",serif';
const plate=(x,k,w,h)=>{const it=byK.get(k),t=it&&it.work,hide=!t||st.quiz&&!st.d[t.ti],g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"#f6dc98");g.addColorStop(.45,"#dcb05c");g.addColorStop(1,"#b7883a");x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle="#7a5520";x.lineWidth=3;x.strokeRect(5,5,w-10,h-10);
  x.fillStyle="#6d4a1a";for(const q of[17,w-17]){x.beginPath();x.arc(q,h/2,5,0,7);x.fill()}x.fillStyle="#241505";x.textAlign="center";x.textBaseline="middle";const s=hide?"？":(st.d[t.ti]?"★ ":"")+t.ti;let f=42;do x.font=`700 ${f}px ${FONT}`;while(x.measureText(s).width>w-64&&(f-=2)>18);x.fillText(s,w/2,h/2+2)};

/* ===== 描く係の用意 ===== */
let V=null,cam=null,cur=0,rv=null,VW=1,VH=1;
const small=()=>min(VW,VH)<600;
const LV=[{s:1},{s:.85},{s:.72},{s:.6,sh:0},{s:.5,sh:0,rf:0}];
const boot=()=>{if(V)return;if(!document.createElement("canvas").getContext("webgl2"))throw Object.assign(Error("WebGL2 が使えない"),{no3d:1});cam=new T.PerspectiveCamera(60,1,.05,140);cam.rotation.order="YXZ";const ph=matchMedia("(pointer:coarse)").matches&&min(screen.width,screen.height)<900;
  V=new View(C,{base:"museum/",high:!ph,flat:k=>WK[k]&&WK[k][2]>0,plate,off:n=>[RM[n].x,0,RM[n].z]});V.R.debug.checkShaderErrors=!!G.debug;tune(st.q==="l"?3:st.q==="h"?0:max(0,(st.lv||0)-1));setMood(st.mood==="n"?0:1)};
let lv=0;const tune=n=>{lv=clamp(n,0,LV.length-1);const L=LV[lv];V.scale=L.s;V.shafts=L.sh!==0;V.reflect=L.rf!==0;size()};
const dprOf=()=>{const d=devicePixelRatio||1;return min(d,small()?2:1.75,sqrt((small()?1.6e6:3.3e6)/(VW*VH)))};
const size=()=>{if(U.hidden||!V)return;VW=U.clientWidth||1;VH=U.clientHeight||1;if(finding)seat();V.size(VW,VH,dprOf());dirty=1;if(foc&&!tw){const v=view(foc);Object.assign(me,{x:v.x,y:v.y,z:v.z,yaw:v.yaw,pitch:v.pitch,fov:v.fov});me.ox=pan.x;me.oy=pan.y}else if(!foc)me.fov=wide()};
const wide=()=>{const a=VW/VH;return a>=1?60*PI/180:min(78*PI/180,2*atan(tan(.40)/a))};

/* ===== 部屋を読みこむ。近くの部屋だけ手もとに置く ===== */
let slice=6,sl0=0,nd=0;const step=()=>{if(performance.now()-sl0<slice)return;return new Promise(r=>{const f=()=>{sl0=performance.now();r()};document.hidden?setTimeout(f,30):requestAnimationFrame(f)})};
const need=async l=>{let r=V.rooms.find(r=>r.n===l);if(r&&r.ok)return r;sl0=performance.now();nd++;try{return await V.room(l,step)}finally{nd--}};
let quiet=0;const around=()=>{clearTimeout(quiet);quiet=setTimeout(async()=>{ // となりの部屋を、手があいたときに用意する
    const c=cur,nx=st.ord!=="l"?(nextOf(1)||{}).l:0,want=[...new Set([c,nx||c+1,c+1,c-1].filter(n=>n>0&&n<RM.length))].slice(0,3);for(const r of V.rooms.slice())if(r.ok&&!want.includes(r.n)&&!r.g.visible)V.drop(r.n);
    for(const n of want)if(!U.hidden&&cur===c&&run)try{const r=await need(n);r.g.visible=n===cur||open_(n)>0;queue()}catch(e){console.warn("museum:",e.message)}},500)};
const arrive=(l,card)=>{const r=V.rooms.find(r=>r.n===l);if(cur!==l){cur=l;rv=r;r.g.visible=true;st.room=l;save();$("#mur").innerHTML=`<small>第${l}回</small><b>${esc(LEC[l])}</b>`;for(const b of U.querySelectorAll(".mu-doors button")){const n=l+ +b.dataset.v;b.innerHTML=n<1?"":n>11?"<small>はじめの部屋へもどる</small>"+esc(LEC[1]):`<small>${+b.dataset.v>0?"次の部屋":"前の部屋"}</small>${esc(LEC[n])}`}around();if(card)titleCard(l)}rv=r;queue();dirty=1};
let ct=0;const titleCard=l=>{const c=$("#mut");c.innerHTML=`<small>第${l}回の展示室</small><h2>${esc(LEC[l])}</h2><p>${esc(MADE[l])}</p>`;c.hidden=false;c.classList.remove("go");void c.offsetWidth;c.classList.add("go");clearTimeout(ct);ct=setTimeout(()=>{c.hidden=true},5200)},noCard=()=>{clearTimeout(ct);$("#mut").hidden=true};

/* ===== 絵を読みこむ。いまの部屋の、近い絵から ===== */
let ld=0;const wantP=[],fades=new Set;
const bmp=k=>{const u=`img/${k}.jpg`,el=()=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=u});return self.createImageBitmap?fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.blob()}).then(b=>createImageBitmap(b)).catch(el):el()};
const queue=()=>{if(!V)return;wantP.length=0;for(const r of V.rooms)if(r.ok&&r.pics)for(const k in r.pics)if(!r.pics[k].tex&&!r.pics[k].bad){const it=byK.get(k);if(it)wantP.push({r,k,d:(foc===it?-99:0)+(r.n===cur?0:60)+hypot(it.x-me.x,it.z-me.z)})}wantP.sort((a,b)=>a.d-b.d);pump()};
const pump=()=>{while(ld<4&&wantP.length){const q=wantP.shift(),p=q.r.pics[q.k];if(p.busy)continue;p.busy=1;ld++;bmp(q.k).then(b=>{if(V.rooms.includes(q.r)){V.pic(q.r,q.k,b);const t=p.tex;t.onUpdate=()=>{if(b.close&&!p.done){p.done=1;setTimeout(()=>b.close(),50)}};V.R.initTexture(t);fades.add(p);dirty=1}}).catch(()=>{p.bad=1}).finally(()=>{p.busy=0;ld--;pump()})}};

/* ===== 立っている場所と、歩き方 ===== */
const me={x:0,y:EYE,z:-1,yaw:0,pitch:0,fov:1,ox:0,oy:0,zoom:1},vel={x:0,z:0,r:0,yaw:0,pitch:0},pan={x:0,y:0};
let tw=null,foc=null,dirty=1,fz=0,fzT=0,fzR=null,clock=0,tour=0;
const M=.42,inBox=(b,x,z,p)=>x>b[0]-p&&x<b[2]+p&&z>b[1]-p&&z<b[3]+p;
const open_=n=>{const a=V.rooms.find(r=>r.n===n);if(!a)return 0;let m=0;for(const k in a.door)m=max(m,a.door[k].a);return m};
const dAng=(l,to)=>{const r=V.rooms.find(r=>r.n===l);if(!r)return 0;for(const k in r.door)if(r.door[k].D.to===to)return r.door[k].a;return 0};
const free=(x,z)=>{const R=RM[roomAt(z)],lx=x-R.x,lz=z-R.z;
  if(lz>-M||lz<M-R.L){const to=lz>-M?-1:1,D=R.dr[to];return !!D&&RM[R.n+to]&&dAng(R.n,to)>.7&&abs(x-D.x)<.4}
  if(abs(lx)>R.W/2-M)return false;if(R.rad){const a=abs(lx)-(R.W/2-R.rad),b=max(lz+R.rad,-R.L+R.rad-lz);if(a>0&&b>0&&hypot(a,b)>R.rad-M)return false}
  return !R.block.some(b=>inBox(b,lx,lz,.16))};
/* 家具をよける道。家具の角をつないで、いちばん短い道をえらぶ */
const cross=(p,q,b)=>{let a=0,c=1;const dx=q.x-p.x,dz=q.z-p.z;for(const [d,o,l,h] of[[dx,p.x,b[0],b[2]],[dz,p.z,b[1],b[3]]]){if(abs(d)<1e-9){if(o<=l||o>=h)return false;continue}let u=(l-o)/d,v=(h-o)/d;if(u>v)[u,v]=[v,u];a=max(a,u);c=min(c,v);if(a>=c)return false}return true};
const route=(p,q,n)=>{const R=RM[n],B=R.block.map(b=>[b[0]+R.x-.2,b[1]+R.z-.2,b[2]+R.x+.2,b[3]+R.z+.2]).filter(b=>![p,q].some(e=>e.x>b[0]&&e.x<b[2]&&e.z>b[1]&&e.z<b[3]));if(!B.some(b=>cross(p,q,b)))return[q];
  const N=[p,q];for(const b of B)for(const [x,z] of[[b[0]-.02,b[1]-.02],[b[2]+.02,b[1]-.02],[b[0]-.02,b[3]+.02],[b[2]+.02,b[3]+.02]])if(abs(x-R.x)<R.W/2-.3&&z<R.z-.3&&z>R.z-R.L+.3&&!B.some(c=>x>c[0]&&x<c[2]&&z>c[1]&&z<c[3]))N.push({x,z});
  const D=N.map(()=>1e9),F=[],S=new Set;D[0]=0;for(;;){let i=-1;for(let j=0;j<N.length;j++)if(!S.has(j)&&D[j]<1e9&&(i<0||D[j]<D[i]))i=j;if(i<0)return[q];if(i===1)break;S.add(i);for(let j=0;j<N.length;j++)if(!S.has(j)){const d=D[i]+hypot(N[i].x-N[j].x,N[i].z-N[j].z);if(d<D[j]&&!B.some(b=>cross(N[i],N[j],b))){D[j]=d;F[j]=i}}}
  const o=[];for(let i=1;i;i=F[i])o.unshift(N[i]);return o};
const way=(p,q)=>{let n=roomAt(p.z);const m=roomAt(q.z),o=[];let a=p;while(n!==m){const to=m>n?1:-1,D=RM[n].dr[to],s=-to,i={x:D.x,z:D.z+s*.75,g:1},e={x:D.x,z:D.z-s*1.35,g:1};o.push(...route(a,i,n),e);a=e;n+=to}o.push(...route(a,q,n));return o};
const len=(p,a)=>{let l=0,b=p;for(const q of a){l+=hypot(q.x-b.x,q.z-b.z);b=q}return l};
/* 角を丸めて、なめらかに歩く道にする */
const smooth=P=>{if(P.length<3)return P;const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],r=min(.7,hypot(b.x-a.x,b.z-a.z)/2.1,hypot(c.x-b.x,c.z-b.z)/2.1),u=e=>{const d=hypot(e.x-b.x,e.z-b.z)||1;return{x:b.x+(e.x-b.x)/d*r,z:b.z+(e.z-b.z)/d*r}},s=u(a),t=u(c);for(let j=0;j<=6;j++){const k=j/6;o.push({x:(1-k)**2*s.x+2*k*(1-k)*b.x+k*k*t.x,z:(1-k)**2*s.z+2*k*(1-k)*b.z+k*k*t.z})}}o.push(P[P.length-1]);return o};
const walk=(pts,o={})=>new Promise(done=>{ // o：最後の向き・高さ・画角。省いたものは今のまま
  const P=smooth([{x:me.x,z:me.z},...pts]),seg=[];let L=0;for(let i=1;i<P.length;i++){const d=hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z);seg.push(d);L+=d}
  const to={yaw:o.yaw,pitch:o.pitch,y:o.y??EYE,fov:o.fov??wide()},end=()=>{const e=P[P.length-1];me.x=e.x;me.z=e.z;me.y=to.y;me.fov=to.fov;if(to.yaw!=null)me.yaw=to.yaw;if(to.pitch!=null)me.pitch=to.pitch;me.zoom=1;tw=null;dirty=1;where();done(true)};
  if(tw)tw.stop();vel.x=vel.z=vel.r=vel.yaw=vel.pitch=wheel=0;fit=null;if(calm.matches){end();return}
  tw={t:0,T:o.T||clamp(.75+L*.34,1.05,7.5),P,seg,L,a:{yaw:me.yaw,pitch:me.pitch,y:me.y,fov:me.fov,zoom:me.zoom},to,turn:to.yaw!=null&&L>4.5||o.turn,end,stop:()=>{tw=null;done(false)}}});
const go=dt=>{const o=tw;o.t=min(1,o.t+dt/o.T);const e=ease(o.t);let s=e*o.L,i=0;while(i<o.seg.length-1&&s>o.seg[i])s-=o.seg[i++];const a=o.P[i],b=o.P[i+1],f=o.seg[i]?min(1,s/o.seg[i]):1;me.x=mix(a.x,b.x,f);me.z=mix(a.z,b.z,f);
  let y=o.to.yaw==null?me.yaw:o.a.yaw+near(o.to.yaw-o.a.yaw)*e,p=o.to.pitch==null?me.pitch:mix(o.a.pitch,o.to.pitch,e);
  if(o.turn&&o.L>.5){const k=min(1,o.t*4.5)*min(1,(1-o.t)*(o.to.yaw==null?9:2.6)),q=k*k*(3-2*k),d=o.P[min(o.P.length-1,i+3)],h=atan2(-(d.x-a.x),-(d.z-a.z));o.h=o.h==null?h:o.h+near(h-o.h)*(1-exp(-dt*5));if(o.to.yaw==null&&o.t>.6)y=o.h;y+=near(o.h-y)*q;p*=1-q*.8}
  me.yaw=o.t>=1&&o.to.yaw!=null?o.to.yaw:me.yaw+near(y-me.yaw)*(1-exp(-dt*(9+o.t*60)));me.pitch=p;me.fov=mix(o.a.fov,o.to.fov,e);me.zoom=mix(o.a.zoom,1,min(1,e*3));me.y=mix(o.a.y,o.to.y,e)+(o.L>2?sin(e*o.L*4.1)*.011*sin(PI*o.t):0);where();dirty=1;if(o.t>=1)o.end()};
const where=()=>{const n=roomAt(me.z);if(n!==cur&&V.rooms.some(r=>r.n===n&&r.ok))arrive(n,!foc)};

/* 絵の正面。説明の紙に隠れない場所に、額ごと収まるように立つ */
const area=()=>{const o={w:1,h:1,x:0,y:0},b=SH.hidden?null:{left:SH.offsetLeft,top:SH.offsetTop,width:SH.offsetWidth},top=62;if(b&&b.left>VW*.25){o.w=(VW-b.width-26)/VW;o.x=-(b.width+14)/2;o.h=(VH-top-26)/VH;o.y=(top-26)/2}else if(b){const t=max(VH*.34,b.top);o.h=(t-top-8)/VH;o.y=(top+t-8)/2-VH/2}else{o.h=(VH-top-86)/VH;o.y=(top-86)/2}return o};
const view=it=>{const a=area(),R=it.R,B=it.w+2*it.fw+.1,H=it.h+2*it.fw+.14,base=(VW>VH?48:58)*PI/180,t=tan(base/2),nd=max(H/(2*t*a.h),B/(2*t*(VW/VH)*a.w));pan.x=a.x;pan.y=a.y;
  if(it.sd==="C"){const y=clamp(it.y-t*nd/tan(.72),.65,EYE),d=it.y-y;return{x:it.x,z:it.z,y,yaw:abs(near(me.yaw))>2?PI*2*Math.round(me.yaw/PI/2):0,pitch:PI/2-1e-4,fov:clamp(2*atan(t*nd/d),.2,1.75)}} // 天井画：せまい画面では、腰をおろして見上げる
  const mx=it.sd==="E"||it.sd==="S"?9:R.W-1.05-(R.W/2-abs(it.x-R.x)),cy=it.y-.03,y=clamp(EYE+(cy-EYE)*.86,.8,R.H-.7);let d=clamp(nd,.9,mx);
  for(const [lx,ly,lz,lr] of R.lamps){const X=lx+R.x-it.x,Z=lz+R.z-it.z,al=X*it.n[0]+Z*it.n[2],la=abs(X*it.n[2]-Z*it.n[0]),q=al/d;if(al<.8||al-lr>d+.1||la>it.w/2*(1-q)+lr+.15||ly+.35<mix(cy-it.h/2,y,q)||ly-.45>mix(cy+it.h/2,y,q))continue;d=max(d*.62,min(d,al-lr-.18))} // 灯りが絵の前に来るときは、灯りより絵の側に立つ
  return{x:it.x+it.n[0]*d,z:it.z+it.n[2]*d,y,yaw:it.yaw,pitch:atan((cy-y)/d),fov:clamp(2*atan(t*nd/d),.2,1.5)}};
const fade=v=>calm.matches?(fz=fzT=v,dirty=1,Promise.resolve()):new Promise(r=>{fzR&&fzR();fzT=v;fzR=r});
let job=0; // 続けて押されたとき、前の移動を打ち切る番号
const goTo=async(it,{open=true,fly=false}={})=>{const j=++job;tip(0);noCard();if(foc&&foc!==it)still();foc=it;st.last=it.work.ti;save();if(open)fly?(info(it),show()):sheet(it);
  const v=view(it),q={x:v.x,z:v.z},p={x:me.x,z:me.z},same=it.l===cur,nb=abs(it.l-cur)===1&&V.rooms.some(r=>r.n===it.l&&r.ok),w=same||nb?way(p,q):null;
  if(w&&len(p,w)<(fly?6:same?15:12)){queue();const ok=await walk(w,view(it));if(ok&&j===job)settled(it);return}
  await jump(it.l,j,()=>{const s=view(it),b=it.sd==="C"?0:1.3;Object.assign(me,{x:s.x+it.n[0]*b,z:s.z+it.n[2]*b,y:mix(EYE,s.y,.5),yaw:s.yaw+(it.sd==="C"?0:.16),pitch:it.sd==="C"?.9:0,fov:wide(),zoom:1});if(!free(me.x,me.z)){me.x=s.x;me.z=s.z}me.ox=pan.x;me.oy=pan.y},!same);
  if(j!==job)return;const s=view(it);const ok=await walk([{x:s.x,z:s.z}],{...s,T:same?1.5:1.9});if(ok&&j===job)settled(it)};
/* 作品の前に着いてから紙の高さが変わったら、額が隠れない所へ静かに合わせ直す。向きを変えて見回しているときは、向きはそのまま */
const refit=()=>{if(!foc||!look0||tw||SH.hidden)return;const v=view(foc);if(hypot(v.x-me.x,v.z-me.z)+abs(v.y-me.y)+abs(v.fov-me.fov)<.003)return;fit={v,on:abs(near(me.yaw-v.yaw))+abs(me.pitch-v.pitch)<.08?["x","y","z","fov","pitch"]:["x","y","z","fov"]};dirty=1};
const settled=it=>{pan.x=area().x;pan.y=area().y;look0=performance.now();refit();if(!SH.hidden&&document.activeElement===C)SH.focus({preventScroll:true})};
/* はなれた部屋へ：暗くして移り、明るくする */
const jump=async(l,j,put,card)=>{await fade(1);if(j!==job)return;const slow=setTimeout(()=>loading(l,"部屋を準備しています"),350);try{await need(l)}catch(e){clearTimeout(slow);fail(l,e);throw e}clearTimeout(slow);if(j!==job){loading(0);return}if(tw)tw.stop();for(const r of V.rooms){if(r.ok)for(const t of[1,-1])r.open(t,0);r.g.visible=r.n===l}put();arrive(l);if(card&&!foc)titleCard(l);loading(0);fade(0)};
const enterRoom=async(l,j=++job)=>{leave(true);await jump(l,j,()=>{const R=RM[l],D=R.dr[-1];Object.assign(me,{x:D.x,z:R.z-.75,y:EYE,yaw:0,pitch:.02,fov:wide(),zoom:1,ox:0,oy:0});pan.x=pan.y=0},true);if(j!==job)return;walk([{x:RM[l].dr[-1].x,z:RM[l].z-2.1}],{yaw:0,pitch:.05,T:2.8})};
const goDoor=async to=>{const j=++job;leave(true);tip(0);noCard();const n=cur+to;if(n>11){enterRoom(1,j);return}if(n<1){close();return}const D=RM[cur].dr[to],a={x:D.x,z:D.z-to*-1.6};
  const rd=()=>V.rooms.some(r=>r.n===n&&r.ok);if(!rd()){need(n).catch(()=>{});await walk(route({x:me.x,z:me.z},a,cur),{yaw:to>0?0:PI,pitch:0});if(j!==job)return;for(let i=0;i<200&&!rd();i++){await wait(60);if(j!==job)return}}
  const e=to>0?{x:D.x,z:RM[n].z-2.2}:{x:D.x,z:RM[n].z-RM[n].L+2.2};walk(way({x:me.x,z:me.z},e),{yaw:to>0?0:PI,pitch:.04,turn:1})};
const leave=q=>{if(foc){still();foc=null}pan.x=pan.y=0;SH.hidden=true;qz=null;U.classList.remove("open");dirty=1;if(!q){if(abs(me.y-EYE)>.05||abs(me.fov-wide())>.02||abs(me.pitch)>1)walk([{x:me.x,z:me.z}],{yaw:me.yaw,pitch:clamp(me.pitch,-.5,.5),T:.9})}};
/* まわる順番。「わからない作品」は展示の順に回る。チェックが1つもなければ、ふつうの展示の順 */
const seq=()=>st.ord==="u"&&unks().length?unks():st.ord==="f"?W.slice().sort((a,b)=>b.fq-a.fq).map(w=>byTi.get(w.ti)).filter(Boolean):items;
const nextOf=d=>{const s=seq();if(st.ord==="u"&&s!==items){const i=(foc||byTi.get(st.last)||{i:-1}).i,a=s.filter(x=>d>0?x.i>i:x.i<i);return d>0?a[0]||s[0]:a[a.length-1]||s[s.length-1]}if(foc)return s[(s.indexOf(foc)+d+s.length)%s.length];if(st.ord==="f"){const i=s.indexOf(byTi.get(st.last));return s[i<0?0:(i+(d<0?-1:0)+s.length)%s.length]}
  const a=RM[cur].its.filter(i=>i.sd!=="C");let b=null,m=1e9;for(const i of a){const dx=i.x-me.x,dz=i.z-me.z,l=hypot(dx,dz),f=(-sin(me.yaw)*dx-cos(me.yaw)*dz)/(l||1),c=l*(1.6-f);if(c<m){m=c;b=i}}if(me.z>RM[cur].z-4&&abs(near(me.yaw))<.8)b=d>0?a[0]:a[a.length-1];return b};
const stepTo=d=>{const n=nextOf(d);if(n)goTo(n).catch(()=>{})};

/* ===== 1コマ ===== */
let run=0,last=0,odd=0,look0=0,fit=null;const keys=new Set;
const tick=now=>{if(!run)return;requestAnimationFrame(tick);if(document.hidden||!rv||finding&&cover())return;const raw=now-last;
  let f=(keys.has("ArrowUp")||keys.has("w")?1:0)-(keys.has("ArrowDown")||keys.has("s")?1:0),s=(keys.has("d")?1:0)-(keys.has("a")?1:0),t=(keys.has("ArrowLeft")?1:0)-(keys.has("ArrowRight")?1:0);
  const busy=tw||f||s||t||fz!==fzT||abs(vel.x)+abs(vel.z)>.01||abs(vel.yaw)+abs(vel.pitch)>.002||drag||moodT;if(!busy&&!dirty&&(odd^=1))return; // 止まっているときは1秒30コマ
  const dt=min(.05,raw/1000);last=now;if(!calm.matches)clock+=dt;
  if((f||s)&&foc)leave();if((f||s||t)&&tw)tw.stop();
  if(tw)go(dt);else{const k=1-exp(-dt*9),v=2.7*(keys.has("Shift")?1.8:1);vel.r+=(t*1.5-vel.r)*k;const gx=(-sin(me.yaw)*(f+wheel)+cos(me.yaw)*s)*v,gz=(-cos(me.yaw)*(f+wheel)-sin(me.yaw)*s)*v;wheel*=exp(-dt*5);if(abs(wheel)<.02)wheel=0;vel.x+=(gx-vel.x)*k;vel.z+=(gz-vel.z)*k;if(abs(vel.r)>.001){me.yaw+=vel.r*dt;dirty=1}
    if(abs(vel.x)+abs(vel.z)>.01&&!foc){const nx=me.x+vel.x*dt,nz=me.z+vel.z*dt,ok=free(me.x,me.z);if(!ok||free(nx,me.z))me.x=nx;if(!ok||free(me.x,nz))me.z=nz;where();dirty=1}
    if(!drag&&abs(vel.yaw)+abs(vel.pitch)>.002){me.yaw+=vel.yaw*dt;me.pitch=clamp(me.pitch+vel.pitch*dt,-1.2,PI/2);const e=exp(-dt*4.2);vel.yaw*=e;vel.pitch*=e;dirty=1}}
  if(fit){if(!foc||tw)fit=null;else{const k=calm.matches?1:1-exp(-dt*5);let m=0;for(const a of fit.on){if(drag&&a==="pitch")continue;const e=fit.v[a]-me[a];me[a]+=e*k;m=max(m,abs(e)*(1-k))}if(m<.001){for(const a of fit.on)me[a]=fit.v[a];fit=null}dirty=1}}
  for(const [a,b] of[["ox",pan.x],["oy",pan.y]])if(abs(me[a]-b)>.3){me[a]+=(b-me[a])*(calm.matches?1:1-exp(-dt*5));dirty=1}else me[a]=b;
  if(fz!==fzT){const d=dt/(fzT?.26:.5);fz=fzT>fz?min(fzT,fz+d):max(fzT,fz-d);dirty=1;if(fz===fzT&&fzR){const r=fzR;fzR=null;r()}}
  {const h=foc?.28:1;if(abs(V.haze-h)>.004){V.haze+=(h-V.haze)*(calm.matches?1:1-exp(-dt*2.6));dirty=1}}
  if(moodT)moodStep(dt);doors(dt);
  for(const p of fades){const g=p.u.uG.value;g.w=min(1,g.w+dt*2.2);dirty=1;if(g.w>=1||!p.tex)fades.delete(p)}
  if(gl.on)shine(dt);alive(now);if(!calm.matches)dirty=1;if(!dirty)return;dirty=0;
  cam.position.set(me.x,me.y,me.z);cam.rotation.set(me.pitch,me.yaw,0);cam.aspect=VW/VH;cam.fov=2*atan(tan(me.fov/2)/me.zoom)*180/PI;cam.setViewOffset(VW,VH,-me.ox,-me.oy,VW,VH);V.frame(cam,rv,clock,fz);signs();
  if(busy&&raw<90&&!nd&&!ld)pace(raw)}; // 読みこみ中の重さは数えない
/* 重いときは、少しずつ画質を下げる。二段下げても速くならなければ、原因は画質ではないので元に戻す */
const pc={n:0,s:0,was:0,from:0,lock:0};
const pace=ms=>{if(st.q!=="a"||pc.lock)return;pc.s+=ms;if(++pc.n<45)return;const a=pc.s/pc.n;pc.n=pc.s=0;
  if(pc.was){if(a<pc.was*.9){pc.was=0;st.lv=lv;save()}else if(lv-pc.from<2&&lv<LV.length-1){tune(lv+1);return}else{tune(pc.from);pc.was=0;pc.lock=1;st.lv=lv;save();return}}
  if(a>23.5&&lv<LV.length-1){pc.was=a;pc.from=lv;tune(lv+1)}};
/* 近づくと扉が開く */
const doors=dt=>{const R=RM[cur];for(const to of[1,-1]){const n=cur+to,r=V.rooms.find(r=>r.n===n&&r.ok),D=R.dr[to];let g=0;if(r&&D){const d=hypot(me.x-D.x,me.z-D.z);g=d<3.5||tw&&tw.P.some(p=>roomAt(p.z)===n)&&d<5.5?1:d<4.6?(dAng(cur,to)>0?1:0):0}let a=dAng(cur,to);if(a!==g){a=calm.matches?g:clamp(a+Math.sign(g-a)*dt/1.25,0,1);dirty=1;rv.open(to,a);if(r){r.open(-to,a);const v=a>0;if(r.g.visible!==v){r.g.visible=v;if(v)queue()}}}}
  for(const r of V.rooms)if(r.ok&&abs(r.n-cur)>1&&r.g.visible){r.g.visible=false;for(const t of[1,-1])r.open(t,0)}};
/* 扉の上の案内 */
const v3=new T.Vector3,signs=()=>{for(const b of U.querySelectorAll(".mu-doors button")){const to=+b.dataset.v,D=RM[cur].dr[to];let on=!!D&&!foc&&!tw&&SH.hidden&&!(cur===1&&to<0);if(on){const d=hypot(me.x-D.x,me.z-D.z);v3.set(D.x,1.95,D.z).project(cam);on=d>1.2&&d<13&&v3.z<1&&abs(v3.x)<.92&&abs(v3.y)<.86;if(on)b.style.transform=`translate(-50%,-50%) translate(${((v3.x+1)/2*VW).toFixed(1)}px,${((1-v3.y)/2*VH).toFixed(1)}px)`}if(b.hidden===on)b.hidden=!on}};
/* 昼と夜 */
let moodT=null;const setMood=d=>{moodT=null;V.mood(d,d?.55:1);const b=$("#mum");b.innerHTML=d?MOON:SUN;b.setAttribute("aria-label",d?"夜の灯りにする":"昼の光にする");b.title=d?"夜の灯りにする":"昼の光にする"};
const flip=()=>{const d=st.mood==="n"?1:0;st.mood=d?"d":"n";save();if(calm.matches){setMood(d);dirty=1;return}const a=V.day;setMood(d);V.mood(a,a?.55:1);for(const r of V.rooms)r.dirty=false;moodT={t:0,a,b:d,k:0}};
const moodStep=dt=>{const o=moodT;o.t=min(1,o.t+dt/2.4);const e=o.t*o.t*(3-2*o.t),d=mix(o.a,o.b,e);V.mood(d,mix(1,.55,d));const k=Math.floor(o.t*5);for(const r of V.rooms)r.dirty=k!==o.k||o.t>=1;o.k=k;dirty=1;if(o.t>=1)moodT=null};

/* ===== 絵の中の人物を動かす・正解の光 ===== */
const mv={it:null,c:null,t:null,s:0,n:0,im:null};
const still=()=>{if(mv.t){const p=pic(mv.it);if(p&&p.tex)p.u.tP.value=p.tex;mv.t.dispose();mv.t=null}mv.it=null;mv.im=null;look0=0;dirty=1};
const pic=it=>{const r=it&&V.rooms.find(r=>r.n===it.l);return r&&r.pics?r.pics[it.k]:null};
const alive=now=>{const Mo=self.MOTION,it=foc;if(!it||tw||!look0||now-look0<350)return;const p=pic(it);if(!p||!p.tex||!Mo||!Mo.has(it.k))return;if(!Mo.on()||calm.matches){if(mv.t)still(),look0=now;return}
  if(mv.it!==it){mv.it=it;mv.im=null;const i=new Image;i.onload=()=>{if(mv.it===it)mv.im=i};i.src=`img/${it.k}.jpg`;return}if(!mv.im||now-mv.n<32)return;mv.n=now;const i=mv.im;
  if(!mv.t){mv.c=document.createElement("canvas");mv.c.width=i.naturalWidth;mv.c.height=i.naturalHeight;const t=mv.t=new T.CanvasTexture(mv.c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;mv.s=now}
  try{const a=min(1,(now-mv.s)/1500);if(Mo.draw(it.k,i,mv.c,now/1000,a*a*(3-2*a))){mv.t.needsUpdate=true;p.u.tP.value=mv.t;dirty=1}}catch(e){console.warn("museum:",e.message);look0=0}};
const gl={on:0,t:0,p:null},gleam=it=>{const p=pic(it);if(calm.matches||!p)return;gl.p=p;gl.t=0;gl.on=1},shine=dt=>{gl.t+=dt/1.15;gl.p.u.uG.value.z=.001+gl.t*1.6;dirty=1;if(gl.t>=1){gl.on=0;gl.p.u.uG.value.z=0}};

/* ===== 「わからない」のチェック（記録はドリルの四択・一問一答と同じ） ===== */
/* 作品の印：美術館で出す2問（作者・結びつく語）のどちらかにチェックがあること */
const kq=w=>["m:a:"+w.ti,"m:k:"+w.ti],unk=w=>kq(w).some(k=>G.ck.on(k)),unks=()=>items.filter(i=>unk(i.work));
const ckb=(v,on)=>`<button class="ck" data-m="ck" data-v="${esc(v)}" aria-pressed="${on}">${G.ck.svg}わからない</button>`,ckq=x=>ckb("m:"+x.key,G.ck.on("m:"+x.key));
const tick1=b=>{const v=b.dataset.v;let on;if(v==="w"){const k=kq(foc.work),a=k.filter(k=>G.ck.on(k));on=!a.length;for(const x of on?[k[0]]:a)G.ck.tap(x)}else on=G.ck.tap(v);b.setAttribute("aria-pressed",on);b.classList.toggle("go",on)};

/* ===== 説明と問題 ===== */
let qz=null;const doneN=()=>W.filter(w=>st.d[w.ti]).length,NAV=`<div class="mu-row mu-nv"><button data-m="prev">前の作品</button><button data-m="next" class="p">次の作品</button></div>`;
const show=()=>{SH.hidden=false;SH.scrollTop=0;U.classList.add("open")},head=t=>`<div class="mu-h"><span>${t}</span><button data-m="shut" aria-label="閉じて歩く">閉じる</button></div>`;
const quiz=it=>{const q=G.quiz(it.work),v=SEEN[it.k];if(v)q[0].q=v[0];return st.ord==="u"&&G.ck.on("m:"+q[1].key)&&!G.ck.on("m:"+q[0].key)?q.reverse():q}; // わからない作品を回るときは、チェックした問題から
const sheet=it=>{qz=null;if(st.quiz&&(!st.d[it.work.ti]||st.ord==="u"&&unk(it.work)))start(it,quiz(it));else info(it);show()};
const info=(it,msg="")=>{const w=it.work,f=G.cards(w);qz=null;SH.innerHTML=head(`第${w.l}回　${esc(LEC[w.l])}`)+msg+`<h2>${esc(w.ti)}${st.d[w.ti]?'<b class="g" role="img" aria-label="正解ずみ">★</b>':""}</h2><p><b>${esc(w.ar||"作者不詳")}</b>　${esc(w.y)}${w.p?`<br>${esc(w.p)}`:""}</p>${SEEN[it.k]?`<p class="m">${esc(SEEN[it.k][1])}</p>`:""}<ul class="mu-k">${w.kw.map(k=>`<li>${esc(k)}</li>`).join("")}</ul>${f.length?`<details><summary>この作品の一問一答（${f.length}問）</summary>${f.map(x=>`<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p>${ckb("f:"+x.id,G.ck.on("f:"+x.id))}</details>`).join("")}</details>`:""}<div class="mu-row"><button data-m="try">${st.d[w.ti]?"もう一度問題を解く":"問題に挑戦する"}</button>${ckb("w",unk(w))}</div>${NAV}`};
const start=(it,qs,l)=>{qz={it,qs,i:0,ok:0,a:null,l};ask()};
const ask=()=>{const z=qz,x=z.qs[z.i],no=z.a!==null,right=no&&x.o[z.a]===x.c[0],end=z.i+1>=z.qs.length;
  SH.innerHTML=head(`${z.it&&!st.d[z.it.work.ti]?"題名はまだ伏せてあります":x.l===12?"講義横断":`第${x.l}回　${esc(LEC[x.l])}`}`)+`<p class="mu-c">${z.i+1} / ${z.qs.length}問</p><h3>${esc(x.q)}</h3><div class="mu-o">${x.o.map((o,i)=>`<button data-m="ans" data-n="${i}"${no?" disabled":""}${no?o===x.c[0]?' class="ok"':i===z.a?' class="ng"':"":""}><i>${i+1}</i><span>${esc(o)}</span>${right&&i===z.a?G.STAR:""}</button>`).join("")}</div>${no?`<p class="mu-r ${right?"ok":"ng"}"><b>${right?"正解":"不正解"}</b>${x.e?"　"+esc(x.e):""}</p><div class="mu-row"><button data-m="more" class="p">${end?(z.it?z.ok===z.qs.length?"題名を開く":"説明を見る":"結果を見る"):"次の問題"}</button>${ckq(x)}</div>`:`<div class="mu-row">${ckq(x)}${z.it?'<button data-m="tell" class="t">答えずに説明を見る</button>':""}</div>`}${z.it?NAV:""}`};
const answer=n=>{const z=qz,x=z.qs[z.i];if(z.a!==null||n>=x.o.length)return;z.a=n;const r=x.o[n]===x.c[0];if(r)z.ok++;G.score(x,r);ask();if(r&&z.it)gleam(z.it);const b=$('[data-m="more"]');b.focus({preventScroll:true});b.scrollIntoView({block:"nearest"})};
const more=()=>{const z=qz;if(z.i+1<z.qs.length){z.i++;z.a=null;ask();SH.scrollTop=0;return}
  if(z.it){const w=z.it.work,all=z.ok===z.qs.length;if(all){const first=!st.d[w.ti];st.d[w.ti]=1;save();label(z.it);gleam(z.it);const l=z.it.R.its,full=first&&l.every(i=>st.d[i.work.ti]);info(z.it,`<p class="mu-r ok"><b>${full?"この部屋の作品をすべて開きました":"題名が開きました"}</b>　★ ${doneN()} / ${W.length}点</p>`)}else info(z.it,`<p class="mu-r ng"><b>${z.qs.length}問中 ${z.ok}問正解</b>　全問正解すると、額の名札に題名が入ります。</p>`);SH.scrollTop=0;return}
  SH.innerHTML=head("結果")+`<h2>${z.qs.length}問中 ${z.ok}問正解</h2><div class="mu-row"><button data-m="room" data-l="${z.l}" class="p">別の問題を解く</button><button data-m="map">案内図へもどる</button></div>`;qz=null;SH.scrollTop=0};
const label=it=>{for(const r of V.rooms)if(r.ok&&r.n===it.l)r.plate(it.k);dirty=1},labels=()=>{for(const r of V.rooms)if(r.ok)for(const w of r.r.works)r.plate(w.k);dirty=1};
/* 案内図：いまの部屋の見取り図と、ほかの部屋 */
const chart=l=>{const R=RM[l],k=100,w=R.L*k,h=R.W*k,p=(x,z)=>[(-(z-R.z))*k,(x-R.x+R.W/2)*k],o=[];
  for(const v of R.wins){if(v[4]===0||abs(v[5])>1&&abs(v[3])<.1){const z0=-v[2]*k,z1=-(v[2]+v[5])*k;o.push(`<rect class="wi" x="${min(z0,z1)}" y="-22" width="${abs(z1-z0)}" height="22"/>`)}}
  for(const b of R.block)o.push(`<rect class="fu" x="${-b[3]*k+12}" y="${(b[0]+R.W/2)*k+12}" width="${(b[3]-b[1])*k-24}" height="${(b[2]-b[0])*k-24}" rx="8"/>`);
  for(const t of[1,-1]){const D=R.dr[t];if(D){const [,y]=p(D.x,D.z);o.push(`<rect class="do" x="${t>0?w-9:-9}" y="${y-75}" width="18" height="150"/>`)}}
  for(const it of R.its){const [x,y]=p(it.x,it.z),a=it.w*k,c=(st.d[it.work.ti]?" g":"")+(unk(it.work)?" u":""),s={L:[x-a/2,4,a,30],R:[x-a/2,h-34,a,30],E:[w-34,y-a/2,30,a],S:[4,y-a/2,30,a],C:[x-it.h*k/2,y-a/2,it.h*k,a]}[it.sd];o.push(`<g data-w="${it.i}"><rect class="hi" x="${s[0]-10}" y="${s[1]-(it.sd==="R"?60:it.sd==="L"?0:10)}" width="${s[2]+20}" height="${s[3]+(it.sd==="L"||it.sd==="R"?60:20)}"/><rect class="wk${c}${it.sd==="C"?" ce":""}" x="${s[0]}" y="${s[1]}" width="${s[2]}" height="${s[3]}" rx="5"/></g>`)}
  if(l===cur){const [x,y]=p(clamp(me.x,R.x-R.W/2+.3,R.x+R.W/2-.3),clamp(me.z,R.z-R.L+.3,R.z-.3));o.push(`<g class="me" transform="translate(${x} ${y}) rotate(${-me.yaw*180/PI})"><path d="M0 0 170-95 170 95z"/><circle r="26"/></g>`)}
  return `<svg class="mu-plan" viewBox="-40 -40 ${w+80} ${h+80}" role="img" aria-label="${esc(LEC[l])}の部屋の見取り図"><rect class="fl" width="${w}" height="${h}" rx="${R.rad*k}"/>${o.join("")}</svg>`};
const map=()=>{qz=null;const R=RM[cur],d=R.its.filter(i=>st.d[i.work.ti]).length,u=R.its.filter(i=>unk(i.work)).length,un=unks().length,kn=G.ck.n();if(foc){still();foc=null}
  SH.innerHTML=head("案内図")+`<h2>第${cur}回　${esc(LEC[cur])}</h2><p class="m">${esc(MADE[cur])}</p>${chart(cur)}<p class="mu-lg"><span class="a">まだの作品</span><span class="b">題名が開いた作品 ${d} / ${R.its.length}</span>${u?`<span class="u">わからない作品 ${u}</span>`:""}</p>${hito(cur)?`<p>${esc(hito(cur))}</p>`:""}
  <div class="mu-row"><button data-m="find">作品をさがす</button>${kn?`<button data-m="room" data-l="0">わからない問題を解く（${kn}）</button>`:""}<button data-m="room" data-l="${cur}">この回の問題を解く</button><button data-m="note" data-l="${cur}">この回のノートを読む</button></div>
  <h3>ほかの展示室へ</h3><ol class="mu-map">${RM.slice(1).map(r=>{const n=r.its.filter(i=>st.d[i.work.ti]).length;return `<li><button data-m="to" data-n="${r.n}"${r.n===cur?' aria-current="true"':""}><img src="museum/p/${r.n}.webp" alt="" loading="lazy" width="320" height="200"><span><small>第${r.n}回</small><b>${esc(LEC[r.n])}</b><small>★ ${n} / ${r.its.length}</small></span></button></li>`}).join("")}</ol>
  <h3>まわり方</h3>${pick("quiz","作品を押したとき",[["1","問題を出す"],["0","説明を見る"]],String(st.quiz))}${pick("ord","次の作品の順番",[["l","展示の順"],["f","頻出度順"],["u",`わからない作品${un?`（${un}）`:""}`]],st.ord==="u"&&!un?"l":st.ord)}<p class="m" id="muo" role="status" hidden>チェックした作品は、まだありません。作品の前で「わからない」を押しておくと、その作品だけを回れます。</p>${pick("q","画質",[["a","自動"],["h","きれい"],["l","軽い"]],st.q)}
  <div class="mu-row"><button data-m="room" data-l="12">講義横断の問題を解く</button></div>`;show();pan.x=area().x;pan.y=area().y};
/* 作品をさがす。スマホでは画面いっぱい（文字を打つ板の上まで）、広い画面では右の紙 */
let finding=0,found={list:[]},seek=null;const vv=self.visualViewport,cover=()=>VW<900||VH<=480;
const seat=()=>{const f=cover()&&vv&&vv.scale<1.02;FI.classList.toggle("full",cover());FI.style.height=f?vv.height+"px":"";FI.style.top=f?vv.offsetTop+"px":""};
const many=t=>`<h3>${t}</h3><div class="mu-who">${painters(items).map(([a,n])=>`<button data-m="who" data-v="${esc(a)}">${esc(a)}<small>${n}点</small></button>`).join("")}</div>`;
const rows=l=>`<ol class="mu-res">${l.map(({it,why})=>`<li><button data-m="fly" data-n="${it.i}"><img src="img/${it.k}.jpg" alt="" loading="lazy" decoding="async" width="60" height="60"><span><b>${esc(it.work.ti)}${st.d[it.work.ti]?'<i class="g" role="img" aria-label="正解ずみ">★</i>':""}</b><small>${esc(it.work.ar||"作者不詳")}</small><small>第${it.l}回　${esc(LEC[it.l])}${it.l===cur?"（この部屋）":""}</small>${why?`<small>${esc(why)}</small>`:""}</span></button></li>`).join("")}</ol>`;
const mine=()=>{const l=unks().map(it=>({it,why:""}));found={list:l};FQ.value="";$("[data-m=wipe]").hidden=false;$("#mufn").textContent=`わからない作品　${l.length}点`;FL.innerHTML=rows(l);FL.scrollTop=0;const f=FL.querySelector("button");if(f)f.focus({preventScroll:true})};
const lookup=()=>{const q=FQ.value.trim(),n=$("#mufn");seek=seek||finder(items,LEC);found=seek(q);const l=found.list;$("[data-m=wipe]").hidden=!FQ.value;FL.scrollTop=0;
  n.textContent=!q?"":!l.length?`「${q}」に合う作品は、この美術館にありません`:found.near?`ぴったり合う作品がないので、近い名前の${l.length}点を出しています`:found.part?`言葉の一部に合う作品　${l.length}点`:`${l.length}点見つかりました`;
  FL.innerHTML=!l.length?(q?'<p>題名の一部や、画家の名前だけでもさがせます。</p>':unks().length?`<div class="mu-who mu-un"><button data-m="mine">わからない作品<small>${unks().length}点</small></button></div>`:"")+many("作品の多い作家"):rows(l)};
const find=()=>{finding=1;noCard();tip(0);keys.clear();FI.hidden=false;U.classList.add("find");seat();lookup();FQ.focus({preventScroll:true});FQ.select()};
const unfind=back=>{if(!finding)return;finding=0;FI.hidden=true;U.classList.remove("find");FQ.blur();last=performance.now();dirty=1;if(back)$("[data-m=find]").focus({preventScroll:true})};
FQ.addEventListener("input",lookup);FL.addEventListener("touchmove",()=>FQ.blur(),{passive:true}); // 指で送るときは、文字の板をしまって広く見せる
if(vv)for(const n of["resize","scroll"])vv.addEventListener(n,()=>{if(finding)seat()});
FI.addEventListener("keydown",e=>{e.stopPropagation();if(e.isComposing||e.keyCode===229)return;const l=[...FL.querySelectorAll("button")],i=l.indexOf(document.activeElement); // 変換を決める Enter では飛ばない
  if(e.key==="ArrowDown"||i>=0&&e.key==="ArrowUp"){e.preventDefault();const j=i+(e.key==="ArrowDown"?1:-1);(j<0?FQ:l[min(j,l.length-1)]||FQ).focus()}
  else if(e.key==="Enter"&&e.target===FQ){e.preventDefault();if(found.list.length&&l[0])found.list.length===1&&!found.near||found.exact?l[0].click():l[0].focus()}});
const pick=(m,t,a,v)=>`<fieldset><legend>${t}</legend>${a.map(([k,n])=>`<button data-m="${m}" data-v="${k}" aria-pressed="${k===v}">${n}</button>`).join("")}</fieldset>`;
const press=b=>{for(const x of b.parentNode.querySelectorAll("button"))x.setAttribute("aria-pressed",x===b)};

/* ===== 押したとき ===== */
const shut=()=>{leave();C.focus({preventScroll:true})};
const ACT={exit:()=>close(),map:()=>{if(!SH.hidden&&SH.querySelector(".mu-map"))shut();else{noCard();tip(0);map()}},prev:()=>stepTo(-1),next:()=>stepTo(1),shut,mood:flip,door:b=>goDoor(+b.dataset.v),try:()=>{start(foc,quiz(foc));SH.scrollTop=0},tell:()=>{info(foc);SH.scrollTop=0},ans:b=>answer(+b.dataset.n),more,
  room:b=>{const l=+b.dataset.l,q=l?G.room(l):G.unk();if(!q.length){map();return}if(foc){still();foc=null}start(null,q,l);show()},note:b=>{close();G.note(+b.dataset.l)},to:b=>{enterRoom(+b.dataset.n).catch(()=>{});C.focus({preventScroll:true})},retry:()=>{loading(0);open(want)},
  find:()=>finding?unfind(1):find(),mine,fshut:()=>unfind(1),wipe:()=>{FQ.value="";lookup();FQ.focus({preventScroll:true})},who:b=>{FQ.value=b.dataset.v;lookup();const f=FL.querySelector("button");if(f)f.focus({preventScroll:true})},fly:b=>{unfind();C.focus({preventScroll:true});goTo(items[+b.dataset.n],{fly:true}).catch(()=>{})},
  quiz:b=>{st.quiz=+b.dataset.v;save();press(b);labels()},ord:b=>{if(b.dataset.v==="u"&&!unks().length){$("#muo").hidden=false;return}st.ord=b.dataset.v;save();press(b);around()},ck:tick1,q:b=>{st.q=b.dataset.v;save();press(b);pc.lock=pc.was=pc.n=pc.s=0;tune(st.q==="l"?3:0)}};
U.addEventListener("click",e=>{const g=e.target.closest("[data-w]");if(g){goTo(items[+g.dataset.w]).catch(()=>{});return}const b=e.target.closest("button[data-m]");if(!b)return;e.stopPropagation();if(finding&&b.dataset.m!=="find"&&!FI.contains(b))unfind();ACT[b.dataset.m](b)});

/* ===== 指・マウス・キー ===== */
const pt=new Map;let drag=false,moved=0,pinch=0,wheel=0,pv=[0,0,0];
const rd=new T.Vector3,hit=(cx,cy)=>{ // 押した所にあるもの：作品・扉・床
  rd.set(cx/VW*2-1,1-cy/VH*2,.5).unproject(cam).sub(cam.position).normalize();const O=me,d=[rd.x,rd.y,rd.z],R=RM[cur];let b={t:1e9};
  for(const it of R.its){const dn=d[0]*it.n[0]+d[1]*it.n[1]+d[2]*it.n[2];if(dn>-1e-4)continue;const t=((it.x-O.x)*it.n[0]+(it.y-O.y)*it.n[1]+(it.z-O.z)*it.n[2])/dn;if(t<=0||t>=b.t)continue;const x=O.x+d[0]*t-it.x,y=O.y+d[1]*t-it.y,z=O.z+d[2]*t-it.z,u=it.sd==="L"||it.sd==="R"?z:x,v=it.sd==="C"?z:y;if(abs(u)<it.w/2+it.fw+.04&&abs(v)<it.h/2+it.fw+.1)b={t,it}}
  for(const to of[1,-1]){const D=R.dr[to];if(!D||d[2]*to>-1e-4)continue;const t=(D.z-O.z)/d[2],y=O.y+d[1]*t;if(t>0&&t<b.t&&abs(O.x+d[0]*t-D.x)<.95&&y>-.1&&y<2.9)b={t,door:to}}
  let t=1e9,wl=0;const w=(a,c)=>{if(a>0&&a<t){t=a;wl=c}};if(abs(d[0])>1e-6)w(((d[0]>0?R.x+R.W/2:R.x-R.W/2)-O.x)/d[0],1);if(abs(d[2])>1e-6)w(((d[2]>0?R.z:R.z-R.L)-O.z)/d[2],1);if(d[1]<-1e-6)w(-O.y/d[1],2);if(d[1]>1e-6)w((R.H-O.y)/d[1],3);
  if(b.t<=t+1.2&&(b.it||b.door))return b;if(wl===3)return null;return{t,x:O.x+d[0]*t,z:O.z+d[2]*t,floor:wl===2}};
const stroll=h=>{const R=RM[cur],p=h.floor?.62:1.5;let x=clamp(h.x,R.x-R.W/2+p,R.x+R.W/2-p),z=clamp(h.z,R.z-R.L+p,R.z-p);for(const b of R.block)if(inBox(b,x-R.x,z-R.z,.22)){const a=[[b[0]-.25+R.x,z],[b[2]+.25+R.x,z],[x,b[1]-.25+R.z],[x,b[3]+.25+R.z]].filter(q=>free(...q)).sort((p,q)=>hypot(p[0]-x,p[1]-z)-hypot(q[0]-x,q[1]-z))[0];if(a)[x,z]=a}
  ++job;leave(true);tip(0);noCard();const y=near(atan2(-(x-me.x),-(z-me.z))-me.yaw),d=hypot(x-me.x,z-me.z);walk(way({x:me.x,z:me.z},{x,z}),{yaw:me.yaw+(d>1.5?clamp(y,-1.2,1.2)*.75:0),pitch:clamp(me.pitch,-.12,.12)*.5})};
C.addEventListener("pointerdown",e=>{try{C.setPointerCapture(e.pointerId)}catch{}pt.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pt.size===1){moved=0;pv=[e.timeStamp,0,0];vel.yaw=vel.pitch=0}pinch=0});
C.addEventListener("pointermove",e=>{const p=pt.get(e.pointerId);if(!p){if(e.pointerType==="mouse"&&!tw&&rv&&!fzT){const h=hit(e.clientX,e.clientY);C.style.cursor=h&&(h.it||h.door)?"pointer":h&&h.floor?"default":"grab"}return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=abs(dx)+abs(dy);
  if(pt.size===2){const [a,b]=[...pt.values()],d=hypot(a.x-b.x,a.y-b.y);if(pinch)me.zoom=clamp(me.zoom*d/pinch,1,5);pinch=d;moved=99;dirty=1;return}
  if(moved<8)return;if(tw){if(moved<26)return;++job;tw.stop();if(foc&&!SH.hidden){}}drag=true;const k=2*tan(me.fov/2)/me.zoom/VH*(foc?1:1.25),a=dx*k,b=dy*k;me.yaw+=a;me.pitch=clamp(me.pitch+b,-1.2,PI/2);const h=max(8,e.timeStamp-pv[0])/1000;pv=[e.timeStamp,mix(pv[1],a/h,.4),mix(pv[2],b/h,.4)];dirty=1});
for(const n of["pointerup","pointercancel"])C.addEventListener(n,e=>{const had=pt.delete(e.pointerId);if(pt.size<2)pinch=0;if(pt.size)return;const was=drag;drag=false;if(was&&!calm.matches&&e.timeStamp-pv[0]<60&&!foc){vel.yaw=clamp(pv[1],-4,4);vel.pitch=clamp(pv[2],-2,2)}
  if(!had||n==="pointercancel"||moved>=8||fzT||!rv)return;unfind();C.focus({preventScroll:true});const h=hit(e.clientX,e.clientY);if(!h)return;if(h.it){if(h.it===foc&&!tw){if(SH.hidden){sheet(foc);goTo(foc,{open:false}).catch(()=>{})}return}goTo(h.it).catch(()=>{})}else if(h.door)goDoor(h.door).catch(()=>{});else if(foc||!SH.hidden)shut();else stroll(h)});
C.addEventListener("wheel",e=>{e.preventDefault();if(foc){me.zoom=clamp(me.zoom*exp(-e.deltaY*.0016),1,5);dirty=1}else if(!tw){wheel=clamp(wheel-e.deltaY*.004,-1.4,1.4)}},{passive:false});
addEventListener("keydown",e=>{const pp=document.querySelector("#pop");if(U.hidden||pp&&pp.open||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(k==="Escape"){if(e.isComposing)return;e.preventDefault();e.stopPropagation();finding?unfind(1):SH.hidden&&!foc?close():shut();return}
  if(k==="Tab"){const f=[...(finding?FI:U).querySelectorAll("button:not([disabled]),input,summary,canvas")].filter(x=>x.offsetParent),a=f[0],z=f[f.length-1],n=document.activeElement;if(e.shiftKey&&(n===a||!f.includes(n))){e.preventDefault();z.focus()}else if(!e.shiftKey&&(n===z||!f.includes(n))){e.preventDefault();a.focus()}return}
  if(finding)return;if(k==="/"&&run){e.preventDefault();e.stopPropagation();find();return}
  if(k==="Shift"){keys.add(k);return}if(k==="c"&&!SH.hidden&&!e.repeat){const b=SH.querySelector(".mu-row .ck");if(b){e.stopPropagation();tick1(b);return}}if(qz&&qz.a===null&&/^[1-4]$/.test(k)){e.stopPropagation();answer(+k-1);return}
  if(/^(Arrow(Up|Down|Left|Right)|[wasd])$/.test(k)&&!(SH.contains(document.activeElement)&&/^Arrow(Up|Down)$/.test(k)&&SH.scrollHeight>SH.clientHeight+4)){e.preventDefault();e.stopPropagation();if(!keys.size)noCard();keys.add(k);tip(0)}},true);
addEventListener("keyup",e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));addEventListener("blur",()=>keys.clear());
new ResizeObserver(()=>size()).observe(U);new ResizeObserver(refit).observe(SH);
document.addEventListener("visibilitychange",()=>{last=performance.now();dirty=1});

/* ===== 入館と退館 ===== */
let want=0,shown=0,lost=0;const tip=on=>{const t=$("#mup");if(on){t.innerHTML=["床を押すとそこへ歩き、","作品を押すと近づきます。",...matchMedia("(pointer:coarse)").matches?["指をすべらせると見回せます。"]:["ドラッグで見回し、","矢印キーでも歩けます。"]].map(x=>`<span>${x}</span>`).join("");t.hidden=false}else t.hidden=true};
const loading=(l,msg,p)=>{const o=$("#mul");U.classList.toggle("ld",!!l);if(!l){o.hidden=true;return}if(msg){o.querySelector("p").textContent=msg;o.querySelector("img").src=`museum/p/${l}.webp`;o.querySelector("[data-m=retry]").hidden=true;o.querySelector("i").hidden=false}if(p!=null)o.querySelector("b").style.width=p+"%";o.hidden=false};
const fail=(l,e)=>{console.warn("museum:",e.message);const o=$("#mul");loading(l||1,e.no3d?"このブラウザでは3Dの展示室を表示できません。ドリルはこれまでどおり使えます。":navigator.onLine===false?"インターネットにつながっていないため、部屋を読みこめませんでした":"部屋を読みこめませんでした");o.querySelector("i").hidden=true;o.querySelector("[data-m=retry]").hidden=!!e.no3d};
C.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=1;run=0;if(!U.hidden)fail(cur||1,Error("描画が止まった"))});
export const open=async(l,ti)=>{want=l=clamp(l||1,1,11);if(lost){location.reload();return}U.hidden=false;document.documentElement.classList.add("mu-on");keys.clear();loading(l,"美術館を準備しています",8);
  try{history.pushState({mu:1},"")}catch{}shown=1;C.focus({preventScroll:true});
  try{await plan();loading(l,null,20);boot();size();loading(l,null,30);slice=14;let k=30;const iv=setInterval(()=>loading(l,null,k=min(92,k+(95-k)*.09)),120);try{await need(l)}finally{clearInterval(iv)}slice=6;if(U.hidden)return;
    loading(l,null,96);const R=RM[l],D=R.dr[-1];Object.assign(me,{x:D.x,z:R.z-.75,y:EYE,yaw:0,pitch:.02,fov:wide(),zoom:1,ox:0,oy:0});pan.x=pan.y=0;foc=null;SH.hidden=true;U.classList.remove("open");cur=0;for(const r of V.rooms)if(r.ok){for(const t of[1,-1])r.open(t,0);r.g.visible=r.n===l}arrive(l);fz=fzT=0;
    const first=Object.values(rv.pics).length;for(let i=0;i<40;i++){const n=Object.values(rv.pics).filter(p=>p.tex||p.bad).length;if(n>=min(first,6))break;await wait(50)}
    if(U.hidden)return;for(const p of fades)p.u.uG.value.w=1;run=1;last=performance.now();dirty=1;requestAnimationFrame(tick);await wait(60);const o=$("#mul");U.classList.remove("ld");o.classList.add("out");setTimeout(()=>{o.hidden=true;o.classList.remove("out")},calm.matches?0:900);
    const it=ti&&byTi.get(ti);if(it)goTo(it).catch(()=>{});else{titleCard(l);tip(1);const j=++job;walk([{x:D.x,z:R.z-2.1}],{yaw:0,pitch:.05,T:3.4}).then(()=>{if(j===job)dirty=1})}}
  catch(e){fail(l,e)}};
export function close(pop){if(!shown)return;shown=0;run=0;++job;if(tw)tw.stop();keys.clear();unfind();still();foc=null;qz=null;SH.hidden=true;U.classList.remove("open");U.hidden=true;loading(0);noCard();clearTimeout(quiet);document.documentElement.classList.remove("mu-on");for(const r of V?V.rooms.slice():[])if(r.ok&&r.n!==cur)V.drop(r.n);if(!pop&&history.state&&history.state.mu)try{history.back()}catch{}G.back()}
addEventListener("popstate",()=>{if(!shown)return;if(finding){unfind(1);try{history.pushState({mu:1},"")}catch{}return}close(true)}); // 検索の途中の「戻る」は、検索だけを閉じる
export const _t={unks,nextOf,find,unfind,lookup,get finding(){return finding},get found(){return found},pace,pc,tune,me,st,goTo,enterRoom,goDoor,stepTo,view,way,hit,flip,get RM(){return RM},get items(){return items},get V(){return V},get cam(){return cam},W:()=>W,get foc(){return foc},get qz(){return qz},get tw(){return tw},get cur(){return cur},get lv(){return lv},pan,get mv(){return mv}}; // 動作確認用
