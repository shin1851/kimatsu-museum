/* ポインターを動かすと、ダイヤの粉がキラキラ散って落ちる。
   画面全体に重ねた1枚の canvas に描く。操作は下に通すので、ボタンや文字の選択の邪魔はしない。
   粉があるあいだだけ描画し、なくなったら止まる。タブの横のダイヤのボタン（絵の動きのオン・オフ）と連動し、オフなら出さない。
   ボタンが使えない端末では、「視差効果を減らす」がオンなら出さない */
(()=>{
const STEP=5,MAX=300,           // 何px動くごとに1粒出すか、同時に出す粒の上限
  R=Math.random,calm=matchMedia("(prefers-reduced-motion:reduce)"),P=[];
const B=document.querySelector("#mvb"),on=()=>B&&!B.hidden?B.getAttribute("aria-pressed")==="true":!calm.matches;
let c,x,d=1,raf=0,last=0,px,py;

/* 粒の絵。白い画面でも暗い画面でも見えるよう、白・氷色・青の面を組み合わせる */
const sprite=(cols,star)=>{
  const s=document.createElement("canvas"),g=s.getContext("2d"),H=32;s.width=s.height=64;g.translate(H,H);
  const glow=g.createRadialGradient(0,0,0,0,0,H);glow.addColorStop(0,"rgb(130 200 255/.55)");glow.addColorStop(1,"rgb(130 200 255/0)");g.fillStyle=glow;g.fillRect(-H,-H,64,64);
  const v=star?[[0,-30],[5,-5],[30,0],[5,5],[0,30],[-5,5],[-30,0],[-5,-5]]:[[0,-22],[15,-4],[0,24],[-15,-4]];
  v.forEach((p,i)=>{const q=v[(i+1)%v.length];g.beginPath();g.moveTo(0,star?0:-4);g.lineTo(...p);g.lineTo(...q);g.closePath();g.fillStyle=cols[i%cols.length];g.fill()});
  g.beginPath();v.forEach(p=>g.lineTo(...p));g.closePath();g.lineWidth=star?1.5:2;g.strokeStyle="rgb(74 132 226/.75)";g.stroke();
  return s};
let S;
const init=()=>{
  S=[sprite(["#fff","#7fbcff","#4f8df0","#d5efff"]),sprite(["#e6f7ff","#a5d8ff","#6aa6f8","#fff"]),sprite(["#fff","#c9b8ff","#7f9bff","#e9f4ff"]),sprite(["#fff","#a9d8ff"],true),sprite(["#a8dcff","#4a90f5","#3277e6","#d9f0ff"])];
  c=document.createElement("canvas");c.setAttribute("aria-hidden","true");c.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:50;pointer-events:none";
  x=c.getContext("2d");document.body.append(c);size()};
const size=()=>{if(!c)return;d=Math.min(2,devicePixelRatio||1);c.width=Math.round(innerWidth*d);c.height=Math.round(innerHeight*d)};

const add=(X,Y,vx,vy)=>{
  if(P.length>=MAX)P.shift();
  const a=R()*6.283,v=18+R()*95,q=R(),star=q<.13; // 星13%、かけら32%、残りは細かい粉
  P.push({x:X+R()*10-5,y:Y+R()*10-5,vx:Math.cos(a)*v+vx,vy:Math.sin(a)*v+vy-14,s:star?8+R()*10:q<.45?6+R()*7:3+R()*3.2,i:star?3:q>.75?4:R()*3|0,t:0,T:.7+R()*.9,r:R()*6.283,w:R()*5-2.5,f:R()*6.283,k:9+R()*9})};
const move=(X,Y)=>{
  if(!on()){px=undefined;return}
  if(px===undefined){px=X;py=Y;return}
  const dx=X-px,dy=Y-py,L=Math.hypot(dx,dy);if(L<STEP)return;
  if(!c)init();
  const n=Math.min(12,L/STEP|0),k=Math.min(1,60/L)*.5;
  for(let i=1;i<=n;i++)add(px+dx*i/n,py+dy*i/n,dx*k,dy*k);
  px=X;py=Y;if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}};

function tick(now){
  const h=Math.min(.05,(now-last)/1000);last=now;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
  for(let i=P.length;i--;){
    const p=P[i];p.t+=h;if(p.t>p.T){P.splice(i,1);continue}
    p.vx*=1-2.2*h;p.vy=p.vy*(1-1.1*h)+150*h;p.x+=p.vx*h;p.y+=p.vy*h;p.r+=p.w*h;
    const u=p.t/p.T,tw=.55+.45*Math.sin(p.f+p.t*p.k),z=p.s*Math.min(1,.3+p.t*9)*(.75+.25*tw)/32*d,co=Math.cos(p.r),si=Math.sin(p.r),flat=p.i===3?1:.35+.65*Math.abs(Math.cos(p.f+p.t*4)); // flat＝回って見える幅
    x.globalAlpha=Math.min(1,(1-u)*2.2)*(.5+.5*tw);
    x.setTransform(z*co*flat,z*si*flat,-z*si,z*co,p.x*d,p.y*d);x.drawImage(S[p.i],-32,-32)}
  raf=P.length?requestAnimationFrame(tick):0}

addEventListener("pointermove",e=>{if(e.pointerType!=="touch")move(e.clientX,e.clientY)},{passive:true});
// 指でスクロールしている間は pointermove が止まるので、タッチは touchmove で受ける
addEventListener("touchmove",e=>{const t=e.touches[0];move(t.clientX,t.clientY)},{passive:true});
for(const n of["touchstart","touchend","touchcancel"])addEventListener(n,()=>{px=undefined},{passive:true});
document.documentElement.addEventListener("pointerleave",()=>{px=undefined});
addEventListener("resize",size);
})();
