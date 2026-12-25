/* 11の部屋。素材の一覧と、それぞれの部屋の組み立て */
import {Room,DW,DH,DD,FR,mo,lin,arch,outline,rnd,VV,mix,sm} from "./kit.js";
const {sin,cos,PI,abs,min,max,sqrt}=Math;
/* 素材：f 模様, a〜d 色, k 調整, S 1くり返しの大きさ(m), r でこぼこの深さ(mm) */
const wd=(a,b,r=.4,o={})=>({f:"panel",a,b,k:[r],S:[.8,1.3],r:.5,...o}),pl=(a,b,k=[.3,.9],o={})=>({f:"plaster",a,b,k,S:[2.4,2.4],r:1.2,...o}),mb=(a,b,c,k=[3,.7,.12],o={})=>({f:"marble",a,b,c,k,S:[1.6,1.6],r:0,...o}),cv=(a,b,k,o={})=>({f:"carve",a,b,k,S:[1,1],r:150,...o});
export const MAT={
  walnut:wd("#2a170c","#5c3a22"),oak:wd("#4a2f19","#8b6239",.5),ebony:wd("#0c0908","#1d1613",.3),mahog:wd("#3a130a","#74301b",.25),deal:wd("#6d4d2c","#a98455",.55),
  gold:{f:"gold",a:"#ecb75c",b:"#8f5b1c",k:[.27],S:[.7,.7],r:1.2},bronze:{f:"gold",a:"#8a5a2a",b:"#3c2412",k:[.35],S:[.7,.7],r:1.2},brass:{f:"gold",a:"#f0c46a",b:"#c08a38",k:[.16],S:[.7,.7],r:.5},iron:{f:"gold",a:"#2b2725",b:"#141210",k:[.5],S:[.5,.5],r:2},silver:{f:"gold",a:"#d9d6cf",b:"#8d8880",k:[.2],S:[.7,.7],r:.6},
  _gc:cv("#f2c266","#6a3d12",[.27,1,1]),_gw:cv("#f2c266","#e9e4d8",[.27,1,0]),_sc:cv("#ded6c4","#b9af9b",[.8,0,0]),_wc:cv("#f3efe6","#dfd9cc",[.6,0,0]),_wn:cv("#6b4526","#2a170c",[.42,0,0]),_ros:{f:"ros",a:"#f2c266",b:"#6a3d12",k:[.27,1,1],S:[1,1],r:140},_rosb:{f:"ros",a:"#f0c063",b:"#23406e",k:[.3,1,0],S:[1,1],r:120},_rosw:{f:"ros",a:"#ece6d9",b:"#cfc7b6",k:[.75,0,0],S:[1,1],r:140},_roso:{f:"ros",a:"#8b6239",b:"#3f2814",k:[.5,0,0],S:[1,1],r:120},
  _band:{f:"band",a:"#3a1a10",b:"#d9a548",k:[.4,.8],S:[1,1],r:20},_bandb:{f:"band",a:"#1e3a68",b:"#e2b458",k:[.35,.8],S:[1,1],r:20},_bandr:{f:"band",a:"#6f1d17",b:"#e2b458",k:[.35,.8],S:[1,1],r:20},
  _rw:cv("#efe9dc","#8c3a2b",[.7,0,0]),delftv:{f:"delft",a:"#e8ebec",b:"#2f4f92",k:[],S:[.22,.22],r:.1},rosev:{f:"damask",a:"#a86a62",b:"#ba7d74",k:[160,0],S:[.4,.8],r:.8},mat:pl("#ddd7c9","#e6e1d4",[.1,.95],{S:[.5,.5],r:.4}),wax:pl("#f2e6c8","#f7eed8",[.1,.6],{S:[.3,.3],r:.2}),soot:pl("#0b0908","#1b1512",[.5,.95]),paper:pl("#efe6d2","#f6efdf",[.1,.9],{r:.4}),
  velvet:{f:"damask",a:"#5e1015",b:"#6d141a",k:[160,0],S:[.4,.8],r:.8},velvetg:{f:"damask",a:"#1f3b30",b:"#25463a",k:[160,0],S:[.4,.8],r:.8},velvetb:{f:"damask",a:"#23365c",b:"#2a4170",k:[160,0],S:[.4,.8],r:.8},silk:{f:"damask",a:"#c8b48a",b:"#dccba4",k:[160,.1],S:[.5,1],r:.6},
  /* 1 ヴェネツィア */
  terraz:{f:"terrazzo",a:"#c9b394",b:"#b39a7a",c:"#93513a",d:"#5b5247",k:[],S:[1.6,1.6],r:0},damask:{f:"damask",a:"#560d12",b:"#7d1a1e",k:[200,.0],S:[.74,1.48],r:.7},istria:pl("#d5ccbb","#e2dbcb",[.4,.75],{S:[1.8,1.8],r:1}),rosso:mb("#7a2c22","#9c4a38","#dcc0ab",[4,.7,.1]),marble:mb("#e8e2d6","#d2cabc","#8f897d",[3,.6,.12]),verde:mb("#1f3a2c","#3a5c47","#b9c6b2",[4,.55,.1]),nero:mb("#161417","#2a272a","#a89f92",[4,.5,.1]),giallo:mb("#c79a50","#ddb877","#7a4a24",[4,.6,.12]),grigio:mb("#8d8f92","#a9aaab","#5d5f63",[3,.5,.12]),
  /* 2 北方：石の礼拝堂 */
  ash:{f:"ashlar",a:"#ada08a",b:"#c8bca5",k:[2,4],S:[1.9,1.5],r:5},lime:pl("#b8ac95","#c9bea7",[.45,.82],{S:[1.4,1.4],r:1.6}),web:pl("#cfc6b3","#ddd4c2",[.3,.85],{r:1}),flag:{f:"checker",a:"#a59a86",b:"#7f7565",c:"#5f584f",d:"#453f39",k:[1,1],S:[1.7,1.7],r:6},
  /* 3 フィレンツェ */
  tono:pl("#e3dccb","#ebe4d5",[.25,.92]),serena:pl("#6b7370","#7f8783",[.35,.62],{S:[1.2,1.2],r:1}),laur:{f:"lauren",a:"#a2502f",b:"#d6b474",k:[],S:[1.76,1.76],r:.6},linden:wd("#7a5530","#ad8250",.55),_rosl:{f:"ros",a:"#b98d58",b:"#6d4b2a",k:[.6,0,0],S:[1,1],r:130},
  /* 4 ローマのバロック */
  trav:pl("#dfd4be","#e9dfcb",[.5,.6],{S:[2,2],r:1}),bianco:mb("#ece7dc","#dad3c6","#a49d90",[3,.5,.14]),cott:mb("#b98b74","#cfa58c","#efe0cf",[4,.6,.12]),opus:{f:"inlay",a:"#8a3426",b:"#33523f",c:"#c99c50",k:[],S:[2.6,2.6],r:.4},
  /* 5 スペイン */
  cal:pl("#ddd4c3","#e9e2d4",[.7,.95],{S:[2.2,2.2],r:5}),azul:{f:"azulejo",a:"#e6e1d0",b:"#1f4c8c",c:"#cf942c",d:"#2f7747",k:[],S:[.6,.6],r:3},barro:{f:"tile",a:"#9c4f33",b:"#b96f4a",c:"#6f3626",k:[5],S:[1.5,1.5],r:5},cedar:wd("#3a2110","#6b4223",.5),
  /* 6 フランドル・7 オランダ */
  leath:{f:"leather",a:"#3b2013",b:"#c4943f",k:[],S:[.72,1.44],r:2.5},flem:{f:"checker",a:"#d8ccb3",b:"#b3a586",c:"#6b2f26",d:"#43201a",k:[2,0],S:[1.8,1.8],r:1},noirb:{f:"checker",a:"#e4ded0",b:"#aaa294",c:"#1d1b1d",d:"#565252",k:[1,1],S:[1.3,1.3],r:1},kalk:pl("#dcd5c6","#e9e3d6",[.4,.92],{r:1.6}),delft:{f:"delft",a:"#ebe7dc",b:"#35528c",k:[],S:[.56,.56],r:1.5},carpet:{f:"rug",a:"#8a2019",b:"#1d2b4c",c:"#dcc894",d:"#b9762c",k:[],S:[.62,.62],r:1.2},
  /* 8 フランス・9 鏡の広間・10 ロココ */
  bois:pl("#cfc4ab","#dcd2bb",[.1,.42],{r:.4}),fleur:{f:"fleur",a:"#1c2e5e",b:"#d0a24a",k:[],S:[.8,.8],r:.8},parq:{f:"versailles",a:"#6a4323",b:"#a3743f",k:[],S:[1.15,1.15],r:.5},poutre:wd("#5a2f1c","#7f4a2c",.5),blanc:pl("#ebe5d8","#f3eee3",[.08,.36],{r:.3}),rose:pl("#d9b9ac","#e6cabd",[.1,.42],{r:.4}),ciel:{f:"fresco",a:"#7fa6cc",b:"#f6e8d2",c:"#eab9a0",d:"#b9c4d2",k:[],S:[7,7],r:0},peint:{f:"fresco",a:"#4a6f9c",b:"#e8cfa2",c:"#b0563a",d:"#7d6a72",k:[],S:[4.2,4.2],r:0},mirror:{f:"plaster",a:"#a9aca6",b:"#b4b6b0",k:[.1,.1],S:[1,1],r:.1},soie:{f:"damask",a:"#7f9a8f",b:"#93aca0",k:[160,0],S:[.5,1],r:.6},
  /* 11 新古典主義 */
  pomp:pl("#7f2c22","#8d3a2c",[.2,.85],{r:.8}),sage:pl("#5f6f62","#6c7c6e",[.2,.85],{r:.8}),nuit:pl("#2c2b2b","#383634",[.3,.88],{r:1}),stuc:pl("#e2dccf","#eee9de",[.15,.8],{r:.6}),pav:{f:"checker",a:"#e9e4d9",b:"#c9c2b4",c:"#8f9192",d:"#6d6f72",k:[1,1],S:[2.6,2.6],r:.6},_rosg:{f:"ros",a:"#efc064",b:"#d9d2c2",k:[.27,1,0],S:[1,1],r:130},_rosc:{f:"ros",a:"#d9a548",b:"#3a2110",k:[.35,1,0],S:[1,1],r:130},
};
/* 部屋どうしの共通のならべかた */
const R={};
/* 1 ヴェネツィア派：運河に面した邸宅の広間 */
R[1]=()=>{const r=new Room(1,9.4,20,6.5,{frame:"ven",dm:"walnut"});r.floor("terraz");
  const ws=[3.1,7.7,12.3,16.9];for(const s of ws)r.win("L",s,{w:1.62,y:.55,h:2.75,a:.81,D:.5,rm:"istria",bm:"walnut",bars:[2,3],b:4,pane:"pane",case:"v5 h3 v2 h9 o2.5,2 h1.5 v-9",sill:1});
  r.door("E",9.4-1.55,{to:1,top:(g,e)=>{r.ped(g,"walnut",e.s,e.h+.3,2.1,.42,.06,"#walnut h1 v6 o3,4 #gold h1 v2 #walnut v2 h2 v-14")}});r.door("E",1.55,{to:0,top:(g,e)=>{r.ped(g,"walnut",e.s,e.h+.3,2.1,.42,.06,"#walnut h1 v6 o3,4 #gold h1 v2 #walnut v2 h2 v-14")}});r.door("S",4.7,{to:-1});
  r.walls([[0,.98,"walnut"],[.98,5.2,"damask"],[5.2,6.5,"walnut",{d:.12}]]);
  r.ring("#walnut v0 h4.5 v14 c-2,2 h-.8 #gold v1.2 h-1.7",0,{gap:e=>e.door,pad:.13});
  r.ring("#walnut h1 o2.4,2.4 #gold v1 h.6 v1.2 #walnut h2 v2.6 h-6",.92,{gap:e=>e.door||e.win,pad:.15});
  r.ring("#gold h1.4 o2,2 v.8 #walnut h.8 v2 #_band v26 #gold h1 t2.4,1.2 #walnut h1.5 v2 c3,3 #_gc h1 v7 #gold h1 o3,3 v1 h7 #walnut v3 s6,7 #gold h1 v2.4 #walnut v1",5.12,{});
  r.flat("deal",6.5);r.beams("walnut",30,.2,.26,6.5,{bot:"_band",asp:2.4});
  // 腰板
  for(const [k,a,b,n] of[["R",0,20,14],["S",.1,3.8,3],["S",5.6,9.3,3],["E",2.45,6.95,3]])r.late.push(()=>r.side(k,g=>{for(let i=0;i<n;i++){const w=(b-a)/n,x=a+w*i;g.panel("#gold h.8 v1.2 o1.2,.7 #walnut c2.6,-1.6 h1.2 v1 h4",x+.09,.24,x+w-.09,.84)}}));
  r.hang("L",["giorg_man","rotonda","sgiorgio","olimpico","tempest"],{at:[1.15,5.4,10,14.6,18.85],y:2.1});
  r.hang("E",["assunta"],{at:[4.7],lo:1.5,mh:3.1,f:"baro"});
  r.hang("R",["annun","pieta_t","sacred","urbino","tintolast","levi"],{s0:.3,s1:19.8,lo:1.25,y:2.3,mh:2.25,mw:4});
  r.chand(0,3.9,-5.6,.72,8,{two:1,gem:1});r.chand(0,3.9,-14.4,.72,8,{two:1,gem:1});r.bench(0,-10,2.1,.62,{ry:PI/2});
  r.sun={d:[-.62,.62,.34],c:[1,.86,.66]};r.out="canal";r.cau=.5;return r};
/* 2 北方ルネサンス：石造りのゴシックの礼拝堂。ステンドグラスの色が床に落ちる */
R[2]=()=>{const r=new Room(2,8.6,21,8.7,{frame:"goth",dm:"oak",d:.085});r.floor("flag");const T=[.34,.28,.40],w={w:1.7,y:4.05,h:1.8,a:1.7,g:1,D:.5,rm:"lime",bm:"lime",b:9,bars:[2,1],pane:"pane",fr:"v7 h2 o2,2 h4",tint:T};
  for(let i=0;i<4;i++)for(const k of "LR")r.win(k,2.625+5.25*i,w);for(const [s,W,h,a] of[[4.3,1.3,2.2,1.4],[2.55,1.0,1.8,1.1],[6.05,1.0,1.8,1.1]])r.win("E",s,{...w,w:W,y:4.1,h,a,bars:[1,1]});
  r.door("E",8.6-1.35,{to:1,m:"oak",rm:"lime",case:"#lime v5 h2 o3,3 h3 e3,3 h3 v-8"});r.door("S",4.3,{to:-1,m:"oak",rm:"lime",case:"#lime v5 h2 o3,3 h3 e3,3 h3 v-8"});
  r.walls([[0,8.7,"ash"]]);r.ring("#lime v26 l-3,3 v0 h-5",0,{x:.07,gap:e=>e.door,pad:.14});r.ring("#lime h2 o6,5 v3 l-8,5",3.72,{});
  r.rib(4.3,4,{m:"web",rm:"lime",sm:"lime"});
  // 祭壇
  r.late.push(()=>{const g=r.g,z=-21;g.box("lime",-1.7,0,z,1.7,.98,z+.95,{s:"xXZ"});g.box("lime",-1.85,.98,z,1.85,1.09,z+1.06,{s:"xXZYy"});g.quad("paper",[-1.2,1.094,z+1.075],[2.4,0,0],[0,0,-1],{dir:[0,1,0]});g.quad("paper",[-1.2,.62,z+1.075],[2.4,0,0],[0,.475,0]);g.box("lime",-2.4,0,z,2.4,.14,z+1.7,{s:"xXZY"})});r.block.push([-2.5,-21,2.5,-19.2]);
  for(const x of[-1.55,1.55])r.g.at(x,1.09,-20.35,()=>{r.g.lathe("v1 o-2,2 c-4,5 v8 t3,1.4 v8 o3,3 h.5 v.5",{m:"brass",x:.07,seg:12,d:.06});r.cd(r.g,0,.31,0,.3,.018)});r.lamps.push({p:[-1.55,1.85,-20.3],r:.02,i:1.6},{p:[1.55,1.85,-20.3],r:.02,i:1.6});
  r.stand(-2.15,-18.95,1.7,5,{m:"iron",i:1});r.stand(2.15,-18.95,1.7,5,{m:"iron",i:1});
  r.hang("E",["isenheim"],{at:[4.3],lo:1.42,y:2.4,mh:2.25,f:"baro"});r.hang("E",["blood"],{at:[1.35],lo:1.2,y:2.1,sc:1.7,mh:2.1});
  const c=[2.625,7.875,13.125,18.375];r.hang("L",[["alco","hare"],["michael","adam_d"]],{at:[1.75,3.6],y:1.95,sc:1.25});r.hang("L",["durerself","lute","melencolia","cran_ven"],{at:[7.2,8.65,12.4,14],y:1.8,sc:1.2});r.hang("L",["cran_bee"],{at:[18.4],y:1.85,sc:1.5});
  r.hang("R",["hunters","ambassadors","luther"],{at:[c[3],c[2],c[1]],y:1.95,sc:1.35,mh:2.2});
  r.chand(0,3.7,-7.9,.85,10,{m:"iron",k:.8,top:8.4});r.chand(0,3.7,-13.1,.85,10,{m:"iron",k:.8,top:8.4});r.bench(0,-10.5,1.9,.5,{m:"oak",lm:"oak",ry:PI/2});r.bench(0,-5,1.9,.5,{m:"oak",lm:"oak",ry:PI/2});
  r.sun={d:[.62,.78,.12],c:[1,.93,.82],i:26};r.stain=2;r.glass={pane:{g:3,w:1.7,h:3.5,i:1.2}};r.out="sky";r.expo={d:.27,n:.3,s:9};r.fog=.052;return r};
/* 3 マニエリスム：フィレンツェの図書館の前室にならった、白壁と灰色の石 */
R[3]=()=>{const r=new Room(3,9,18.5,6.9,{frame:"flor",dm:"walnut"}),B=3.7;r.floor("laur");
  for(let i=0;i<5;i++)r.win("L",B*(i+.5),{w:1.5,y:5.05,h:1.15,D:.4,rm:"serena",bm:"walnut",bars:[2,2],case:"v3 h2 v1 h6 o2,2 h1 v-6",sill:1});
  r.door("E",7.55,{to:1,rm:"serena",case:"#serena v3 h2 v1.5 h7 o3,3 h2 v-7.5",top:(g,e)=>{r.ped(g,"serena",e.s,e.h+.32,2.2,.46,.07,"#serena v6 h2 c3,3 h2 v2 h1 v-11");}});r.door("E",1.45,{to:0,rm:"serena",case:"#serena v3 h2 v1.5 h7 o3,3 h2 v-7.5",top:(g,e)=>{r.ped(g,"serena",e.s,e.h+.32,2.2,.46,.07,"#serena v6 h2 c3,3 h2 v2 h1 v-11")}});r.door("S",4.5,{to:-1,rm:"serena",case:"#serena v3 h2 v1.5 h7 o3,3 h2 v-7.5"});
  r.walls([[0,.86,"serena"],[.86,6.9,"tono"]]);r.ring("#serena v14 c-2,3 t4,1.6 h-3",0,{x:.05,gap:e=>e.door,pad:.13});r.ring("#serena h2 o4,3 v4 c-2,2 h-5",.8,{gap:e=>e.door,pad:.13});
  r.ring("#serena h2.5 v12 h1.2 v3 h-1 #tono v22 #serena h1 c3,3 v2 h9 v6 s7,7 h1 v2 h-24",4.12,{});r.ring("#serena h2 v6 c4,4 h6 v4 s6,6 v3",6.62,{});
  for(const k of "LR")for(let i=0;i<=5;i++){const s=min(r.L-.28,max(.28,B*i));r.pil(k,s,.9,4.13,.52,.16,{m:"serena",cap:1});r.pil(k,s,4.72,6.62,.42,.1,{m:"serena",cap:1})}
  const A=(k,i,seg)=>{r.aed(k,B*(i+.5),2.06,.95,3.28,{m:"serena",c:.17,d:.12,seg,ph:.34})};for(const k of "LR")for(let i=0;i<5;i++)A(k,i,(i+(k==="R"))%2);
  r.cf("linden","_rosl",3,6,{rim:.4,e:.06,dep:.16,st:2,d:.1});
  const c=[0,1,2,3,4].map(i=>B*(i+.5)),f={y:2,lo:1.12,mh:2.0,mw:1.75};r.hang("L",["lucrezia","bronzino","convex","longneck","greco_seal"],{at:c,...f});
  r.hang("E",["pontormo","rosso"],{at:[3.4,5.55],lo:1.2,mh:2.5,y:2.2});r.hang("R",["greco_bapt","sabine","apollo_g","appen","cellini"],{at:[...c].reverse(),...f});
  r.chand(0,3.75,-9.25,.7,8,{m:"bronze",k:.9});r.bench(0,-5,1.9,.6,{ry:PI/2,m:"velvetg",lm:"walnut"});r.bench(0,-13.5,1.9,.6,{ry:PI/2,m:"velvetg",lm:"walnut"});
  r.sun={d:[-.52,.72,.30],c:[1,.93,.8]};r.out="land";r.expo={d:.42,n:.26,s:2.4};r.fog=.022;return r};
/* 4 バロック（イタリア）：ローマの聖堂の身廊。色大理石の柱、金の格天井、天井画 */
R[4]=()=>{const r=new Room(4,12,26,12.8,{frame:"baro",dm:"walnut",d:.095}),B=5.2;r.floor("opus",{d:.07});
  for(const k of "LR")for(let i=0;i<5;i++){const s=B*(i+.5);r.niche(k,s,{w:3.35,h:3.35,a:1.6,D:.75,rm:"trav",m:i%2?"cott":"verde",case:"#gold h3 v2 h1 #trav v1 h10 v2 o4,3 h2 v-8"});r.win(k,s,{w:1.9,y:7.35,h:.85,a:.62,D:.6,rm:"trav",bm:"iron",bars:[4,2],b:2.4,case:"#gold v3 h2 v-1 #trav h8 o3,3 h2 v-5",sill:1})}
  r.win("E",6,{w:2.5,y:7.0,h:1.1,a:1.25,D:.5,rm:"gold",bm:"gold",bars:[1,1],pane:"pane2",tint:[1.1,.72,.25]});
  const dc="#rosso v4 h2 v2 h8 o3,3 h2 v-9",ds={rm:"trav",case:dc,top:(g,e)=>r.ped(g,"rosso",e.s,e.h+.34,2.3,.55,.1,"#rosso v8 h2 c4,3 h2 v2 h1 v-13",1)};r.door("E",10.35,{to:1,...ds});r.door("E",1.65,{to:0,...ds});r.door("S",6,{to:-1,...ds});
  r.walls([[0,7.05,"trav"],[7.05,9.05,"trav"]]);
  r.ring("#nero v24 #bianco c-2,3 t5,2 h-4",0,{x:.06,gap:e=>e.door,pad:.18});
  r.ring("#bianco h3 v13 h1.4 v9 h1 #gold t3,1.4 #_gw v34 #gold h1 t2.4,1.2 #bianco h2 v4 h6 v4 #_gc h1 v7 #bianco h20 v8 #gold t2.4,1.4 #bianco s9,9 h1 v3 h-50",6.12,{});
  r.ring("#bianco h2 v5 #gold o3,3 #bianco h2 v3 h-8",8.98,{});
  for(const k of "LR")for(let i=0;i<=5;i++){const s=min(26-.5,max(.5,B*i));r.pil(k,s,.24,6.14,.86,.2,{m:"bianco",pan:1,pm:"rosso",cap:"cor",cm:"gold",bm:"bianco"});r.pil(k,s,7.05,9,.7,.1,{m:"bianco",base:0})}
  // 天井：帯と格間
  const V=r.bar(9.05,3.75),g=r.g;for(let i=0;i<5;i++){g.in(p=>V.M([B*i+.4+p[0],p[1],p[2]]),()=>r.coffer(g,"bianco",(i===1||i===3)?null:"_rosb",B-.8,V.len,4,14,{rim:.16,e:.05,dep:.13,st:1,d:.12}))}
  for(let i=0;i<=5;i++){const a=i?B*i-.4:0,b=i<5?B*i+.4:26,N=22;g.in(V.M,()=>g.sweep(`#bianco v11 h4 #gold v1 h2 v-1 #_gc h${(b-a)*100-12} #gold v1 h2 v-1 #bianco h4 v-11`,[[a,0],[a,V.len]].map((p,j)=>p).flatMap((p,j,q)=>j?[]:Array.from({length:N+1},(_,e)=>[a,V.len*e/N,e&&e<N?1:0])),{side:-1,d:.13,dv:.12,asp:1.6}))}
  for(const e of[0,1])g.grid((u,v)=>{const p=[-6*cos(PI*u),9.05+3.75*sin(PI*u)];return[p[0],mix(9.05,p[1],v),e?-26:0]},lin(24),[0,.5,1],{m:"trav",uv:(u,v,p)=>[p[0],p[1]]});
  r.ceil("pozzo",0,-B*1.5,3.0,4.6,12.42);r.ceil("farnese",0,-B*3.5,4.4,3.3,12.38);
  // 祭壇：ねじれ柱と金の光線
  r.late.push(()=>{for(const q of[-1,1]){r.g.box("nero",q*2.05-.42,0,-26,q*2.05+.42,.95,-25.2,{s:"xXZY"});r.twist(r.g,"bronze",q*2.05,.95,-25.6,4.5,.25,3,"gold")}
    r.side("E",g=>{for(const q of[-1,1]){const s=6+q*2.05;r.wrap(g,"#bianco v12 h2 #_gc v18 #bianco h2 o6,6 h2 v5 h-20",s,.9,.72,5.45)}
      const R=rnd(4);for(let i=0;i<46;i++){const a=PI*(-.12+1.24*(i+.5)/46),L=1.75+R()*.75,w=.045+.05*R(),c=[6,8.0],e=[c[0]+cos(a)*1.32,c[1]+sin(a)*1.32],f=[c[0]+cos(a)*(L+.3),c[1]+sin(a)*(L+.3)],n=[-sin(a)*w,cos(a)*w];g.grid((u,v)=>{const k=1-v*.8,b=2*u-1;return[mix(e[0],f[0],v)+n[0]*b*k,mix(e[1],f[1],v)+n[1]*b*k,.06+.07*(1-abs(b))*k+(i%2)*.03]},[0,.5,1],[0,1],{m:"gold",hu:1,d:.12,dir:null})}});});
  r.block.push([-2.6,-26,-1.5,-25],[1.5,-26,2.6,-25]);
  const ch=i=>B*(i+.5),n={d:-.74,y:2.15,lo:1.1,mw:2.8,mh:2.7,sd:2.1};r.hang("L",["stpeter"],{at:[ch(0)],...n,sc:1.15});r.hang("L",["daphne","davidb"],{at:[ch(1)-.72,ch(1)+.72],...n,sc:1.3});r.hang("L",["baldac","teresa"],{at:[ch(2)-.76,ch(2)+.72],...n,sc:1.25});r.hang("L",["colonnade","scarlo"],{at:[ch(3),ch(4)],...n,sc:1.15});
  r.hang("E",["cathedra"],{at:[6],y:2.7,lo:1.5,sc:2,mh:2.6});r.hang("R",["deathvirgin","matthew"],{at:[ch(4),ch(3)],...n});r.hang("R",[["basket","butcher"]],{at:[ch(2)],...n,sc:.95});r.hang("R",["marys","flight"],{at:[ch(1),ch(0)],...n,sc:1.25});
  r.stand(-3.3,-24.4,2.1,7);r.stand(3.1,-24.4,2.1,7);for(const z of[-2.9,-13,-22.7])r.chand(0,5.2,z,.9,12,{two:1,k:1.15,i:.8});r.bench(0,-10.4,2.2,.6,{ry:PI/2});r.bench(0,-15.6,2.2,.6,{ry:PI/2});
  r.sun={d:[-.52,.80,.16],c:[1,.9,.72],i:24};r.glass={pane2:{g:5,w:2.5,h:2.35,i:1.5}};r.out="sky";r.expo={d:.40,n:.30,s:3.4};r.fog=.055;return r};
/* 5 イタリア・スペイン：修道院の広間。白い壁、タイルの腰壁、高い小窓からの一すじの光 */
R[5]=()=>{const r=new Room(5,8.8,22,6.2,{frame:"span",dm:"cedar"});r.floor("barro");
  for(const s of[3.9,11,18.1])r.win("L",s,{w:1.15,y:3.75,h:1.45,D:.85,rm:"cal",bm:"iron",bars:[4,5],b:2});
  const dc="#cedar v4 h12 v2 o3,2 h2 v-8";r.door("E",7.35,{to:1,rm:"cal",case:dc});r.door("S",4.4,{to:-1,rm:"cal",case:dc});
  r.walls([[0,1.2,"azul"],[1.2,6.2,"cal"]]);r.ring("#cedar v10 c-1,1 h-2",0,{x:.03,gap:e=>e.door,pad:.17});r.ring("#cedar h1.4 v3 o1.6,1.6 h1 v2.4 h-4",1.17,{gap:e=>e.door,pad:.17});r.ring("#cedar h3 v5 #_band v24 #cedar h2 o4,4 h2 v5 c6,6 h2 v6",5.72,{});
  r.cf("cedar","_rosc",6,15,{rim:.2,e:.05,dep:.26,st:2,d:.1});
  // 奥の金の祭壇飾り
  r.late.push(()=>{for(const q of[-1,1]){r.g.box("gold",q*1.18-.26,0,-22,q*1.18+.26,.98,-21.45,{s:"xXZY"});r.twist(r.g,"gold",q*1.18,.98,-21.72,3.0,.15,4,"gold")}r.side("E",g=>{r.wrap(g,"#gold v5 h2 #_gc v16 #gold h2 o6,5 h3 v4 h-26",4.4,2.95,.42,3.98);r.ped(g,"gold",4.4,4.28,3.2,.9,.16,"#gold v14 h2 c4,3 h2 v2 h1 v-19",1);g.box("gold",2.9,0,0,5.9,.92,.5,{s:"xXZ"});for(const a of[3.6,4.4,5.2])g.panel("#gold h1 v2 o2,1.4 #_gc h4 #gold v-3 h1",a-.32,.2,a+.32,.78,{side:1,pl:(x,y,h)=>[x,y,.5+h]});g.quad("gold",[2.9,.92,.5],[3,0,0],[0,0,-.5],{dir:[0,1,0]})})});r.block.push([-1.7,-22,1.7,-21.1]);
  r.hang("L",["artemisia","manfredi","honthorst","cort_sab","cortona","esteban","transparente"],{s0:.4,s1:21.6,y:2.2,lo:1.4,mh:1.95,mw:2.6});r.hang("E",["immac"],{at:[4.4],y:2.5,lo:1.25,mh:2.45,f:"baro",d:.1});r.hang("E",["clemency"],{at:[1.5],y:2.15,lo:1.45,sc:1.1});
  r.hang("R",[["entomb","zurb_st"],"ribalta","ribera","zurb_fr","velaz_im","meninas","baltasar","rokeby","eggs"],{s0:.35,s1:21.65,y:2.25,lo:1.4,mh:2.3,mw:2.4});
  for(const z of[-5.5,-16.5])r.chand(0,3.6,z,.62,8,{m:"iron",k:.8});r.stand(-2.3,-20.8,1.6,1);r.stand(2.3,-20.8,1.6,1);r.bench(0,-8.6,1.9,.5,{m:"cedar",lm:"cedar",ry:PI/2});r.bench(0,-13.4,1.9,.5,{m:"cedar",lm:"cedar",ry:PI/2});
  r.sun={d:[-.66,.60,.20],c:[1,.86,.62],i:34};r.out="land";r.expo={d:.26,n:.34,s:5};r.fog=.085;return r};
/* 6 フランドル：アントウェルペンの収集家の部屋。金の革張りの壁、オークの腰板、大理石の暖炉 */
R[6]=()=>{const r=new Room(6,9.6,16,5.7,{frame:"flem",dm:"oak"});r.floor("flem");
  for(const s of[2.95,8,13.05])r.win("L",s,{w:2.15,y:1.0,h:3.3,D:.42,rm:"lime",bm:"oak",bars:[2,2],b:9,fr:"v6 h3 o2,2 h3",case:"#oak v3 h1.5 v1.5 h8 o2.5,2 h1.5 v-8",sill:1});
  const dc="#oak v4 h2 v1.5 h9 o3,3 h2 v-8.5",dt=(g,e)=>{r.wrap(g,"#oak v3 h3 v14 h1 v3 o5,4 h3 v4 h-20",e.s,1.9,.05,e.h+.14)};r.door("E",8.2,{to:1,case:dc,top:dt});r.door("S",4.8,{to:-1,case:dc,top:dt});
  r.walls([[0,1.62,"oak"],[1.62,5.05,"leath"],[5.05,5.7,"oak"]]);r.ring("#oak v0 h4 v13 c-2,2 h-2",0,{gap:e=>e.door,pad:.16});r.ring("#oak h2 v3 #_wn v9 #oak h1 o4,4 h1 v2.5 h-8",1.5,{gap:e=>e.door||e.win,pad:.15});r.ring("#gold h1 v1.4 #oak h2 v7 #_wn h1 v14 #oak h2 o6,5 h2 v4 c4,5 v4",5.02,{});
  for(const [k,a,b,n] of[["R",0,6.55,8],["R",9.45,16,8],["L",0,1.75,2],["L",4.2,6.75,3],["L",9.25,11.8,3],["L",14.25,16,2],["E",0,7.25,8],["S",0,3.85,5],["S",5.75,9.6,5]])r.late.push(()=>r.side(k,g=>{const w=(b-a)/n;for(let i=0;i<n;i++){const x=a+w*i;g.panel("#oak h.6 v1.6 o1.4,.8 c2.4,-1.8 h1.4 v1.4 h2",x+.1,.28,x+w-.1,1.38);g.panel("#oak h.5 v.8 h.8",x+.2,.4,x+w-.2,1.26)}for(let i=1;i<n;i++)g.box("oak",a+w*i-.045,.16,0,a+w*i+.045,1.5,.035,{s:"xXZ"})}));
  r.flat("oak",5.7);r.beams("oak",24,.1,.13,5.7,{along:1});r.beams("oak",5,.32,.42,5.7,{});
  r.fire("R",8,2.75,1.5,{m:"nero",b:"rosso",cm:"bianco",col:1,D:.55});r.late.push(()=>r.side("R",g=>{for(const q of[-1,1])g.in(p=>[8+q*1.62+p[0],1.86+p[1],.13+p[2]],()=>r.colm(g,"rosso","gold",.075,2.5));r.wrap(g,"#oak v5 h2 #_gc v12 #oak h2 o6,5 h3 v4 h-28",8,3.5,.24,4.36)}));
  r.hang("L",["strawhat","bouquet"],{at:[5.48,10.52],y:2.35,lo:1.85,sc:1.3});r.hang("L",["dyck_cr"],{at:[15.1],y:2.6,lo:1.85,mw:1.35});r.hang("E",["leucip","descent"],{at:[1.45,4.7],y:2.95,lo:1.85,mh:2.35,mw:3.2,f:"baro"});
  r.hang("R",["raising","marseille"],{at:[14.0,11.0],y:2.95,lo:1.85,mw:2.95,mh:2.3,f:"baro"});r.hang("R",["consequences"],{at:[8],y:3.1,lo:2.05,mw:2.75});r.hang("R",["pomona","charles",],{at:[4.95,2.75],y:2.85,lo:1.85,mw:2.0,mh:1.95});r.hang("R",["haecht"],{at:[1.05],y:2.5,lo:1.85,mw:1.45});
  r.chand(0,2.9,-8,.72,8,{m:"brass",two:1,pr:"o3,2 t5,2 v2 t18,8 v2 t4,2 c-1,4 t9,4 v3 t4,2 v14 t3,1.4 v10"});r.table(-.4,-4.2,1.9,.95);r.vase(-.75,.78,-4.2,1.1,"delftv");r.bench(0,-11.7,1.9,.56,{ry:PI/2,lm:"oak"});
  r.sun={d:[-.60,.52,.30],c:[1,.88,.68],i:20};r.glass={pane:{g:2,w:2.15,h:3.3,a:.125,b:.165}};r.out="town";r.expo={d:.36,n:.32,s:3};r.fog=.035;return r};
/* 7 オランダ：市民の家。左の窓から光が入る、白い壁と黒白の床 */
R[7]=()=>{const r=new Room(7,7.8,21.6,4.5,{frame:"dutch",dm:"oak"}),B=4.32;r.floor("noirb");
  for(let i=0;i<5;i++)r.win("L",B*(i+.5),{w:1.75,y:1.02,h:2.6,D:.34,rm:"kalk",bm:"oak",bars:[2,2],b:7.5,fr:"v6 h3 o1.5,1.5 h3",case:"#oak v2 h7 v1 h1 v-3",sill:1});
  const dc="#oak v3 h9 o2,1.5 h1 v-4.5";r.door("E",6.6,{to:1,case:dc});r.door("S",3.9,{to:-1,case:dc});
  r.walls([[0,.42,"delft"],[.42,4.5,"kalk"]]);r.ring("#oak h1 v2.4 h.8 v1 h-1.8",.41,{gap:e=>e.door,pad:.12});r.ring("#oak h2 v8 o3,3 h1 v3",4.36,{});
  r.flat("deal",4.5);r.beams("oak",15,.17,.24,4.5,{});
  r.hang("L",["hals_hat","kalf","metsu","metsu_m","letter","pearl"],{at:[.72,B,2*B,3*B,4*B,20.85],y:1.82,sc:1.25,mw:1.05});
  r.hang("E",["corridor","nightwatch"],{at:[.98,3.6],y:2.15,lo:1.0,mh:2.2,mw:2.75});
  r.hang("R",["milkmaid","delft","hals_ban","ruisdael","holyfam","hendrickje",["steen","saenredam"],["collier","deheem"],["gijs","adam_r"]],{s0:.3,s1:21.3,y:1.85,lo:1.0,mh:1.75,mw:2.9,sc:1.08});
  for(const z of[-6.5,-15.1])r.chand(0,2.45,z,.56,8,{m:"brass",k:.72,pr:"o2,1.6 t4,1.6 v1.6 t15,6.6 v1.6 t3,1.6 c-1,3 t7,3 v2 t3,1.6 v10"});r.table(-2.55,-8.65,1.05,1.7);r.vase(-2.6,.78,-8.3,1,"delftv");r.bench(.2,-12.9,1.8,.5,{ry:PI/2,lm:"oak",m:"velvetg"});
  r.sun={d:[-.70,.50,.24],c:[1,.93,.80],i:15};r.glass={pane:{g:2,w:1.75,h:2.6,a:.12,b:.16}};r.out="town";r.expo={d:.52,n:.16,s:2.3};r.fog=.03;return r};
/* 8 17世紀フランス：城館の広間。百合の紋の壁布、彩色した梁、庭に面した背の高い窓 */
R[8]=()=>{const r=new Room(8,9.2,23.5,6,{frame:"l13",dm:"bois"}),B=4.7;r.floor("parq");
  for(let i=0;i<5;i++){const s=B*(i+.5);r.win("L",s,{w:1.75,y:.32,h:4.1,D:.42,rm:"bois",bm:"bois",bars:[2,5],b:4,case:"#gold v2 h1 #bois v2 h9 #gold h1 v1 #bois o2.5,2 h1.5 v-7"});r.curtain("L",s-1.05,.05,4.75,.62,1,"velvetb");r.curtain("L",s+1.05,.05,4.75,.62,-1,"velvetb")}
  const dc="#gold v2 h1.4 #bois v2 h8 #gold o1.5,1.4 #bois h2 o2,2 h1.5 v-7.4",dt=(g,e)=>{r.wrap(g,"#bois v4 h1 v3 #_gw v15 #bois h2 o6,5 h2 v4 h-20",e.s,1.86,.05,e.h+.13)};r.door("E",7.85,{to:1,case:dc,top:dt});r.door("S",4.6,{to:-1,case:dc,top:dt});
  r.walls([[0,1.18,"bois"],[1.18,5.1,"fleur"],[5.1,6,"bois"]]);r.ring("#bois h3 v14 c-1.6,2 h-1.4",0,{gap:e=>e.door||e.win,pad:.15});r.ring("#gold h1 v1.4 #bois h1.4 v3 o3,3 h1 v2.4 h-6.4",1.1,{gap:e=>e.door||e.win,pad:.15});r.ring("#gold h1 v2 #bois h1.4 v4 #_bandb v26 #gold h1 v1.6 #_gc h1 v8 #bois h2 o6,6 h2 v5 c5,6 v5",5.05,{});
  for(const [k,a,b,n] of[["R",0,10.3,8],["R",13.2,23.5,8],["L",3.35,5.95,2],["L",8.05,10.75,2],["L",12.75,15.45,2],["L",17.45,20.15,2],["E",0,6.95,6],["S",0,3.7,3],["S",5.5,9.2,3]])r.late.push(()=>r.side(k,g=>{const w=(b-a)/n;for(let i=0;i<n;i++){const x=a+w*i;g.panel("#gold h1 v1.6 o1.4,.8 #bois c2,-1.4 h1 v1.4 h3",x+.09,.24,x+w-.09,1.02);if(i%2===0)g.grid((u,v)=>[x+w/2+(u-.5)*(w-.42),.38+v*.5,.012],[0,1],[0,1],{m:"_bandr",uv:(u,v)=>[u*(w-.42)/.5,v]})}}));
  r.flat("poutre",6);r.beams("poutre",26,.1,.13,6,{along:1,bot:"_bandb",asp:4});r.beams("poutre",7,.3,.36,6,{bot:"_bandr",asp:1.5});
  r.fire("R",11.75,2.75,1.55,{m:"grigio",b:"grigio",D:.55});r.late.push(()=>r.side("R",g=>{for(const q of[-1,1])r.wrap(g,"#bois v300",11.75+q*1.2,.3,.16,1.92);r.wrap(g,"#bois v4 h1 #_gw v16 #gold h1 v1.4 #bois h1 o6,5 h2 v4 h-22",11.75,2.85,.2,4.75)}));
  r.hang("L",["vielle"],{at:[.72],y:2.45,lo:1.42,mw:.98});r.hang("L",["vouet_cr","vouet_w","erasmus","hyre_co"],{at:[B,2*B,3*B,4*B],y:2.6,lo:1.42,mw:1.4,mh:2.2});r.hang("L",["hyre_gr"],{at:[22.75],y:2.4,lo:1.42,mw:1.1});
  r.hang("E",["joseph","neptune"],{at:[1.15,4.35],y:2.9,lo:1.45,sc:1.45,mh:2.2,mw:2.9,f:"l14"});r.hang("R",["poet",["cl_chry","cl_delos"],["cl_carth","solomon"],"snake"],{s0:13.4,s1:23.3,y:2.75,lo:1.42,mh:1.6,mw:2.2});r.hang("R",["richelieu"],{at:[11.75],y:3.2,lo:2.15,mh:1.9,f:"l14"});r.hang("R",["arcadia","exvoto","lenain","cheat","fourages"],{s0:.25,s1:10.2,y:2.65,lo:1.42,mw:2.2});
  for(const z of[-5.9,-17.6])r.chand(0,3.35,z,.78,10,{two:1,k:1});r.bench(0,-8.2,2,.6,{ry:PI/2,m:"velvetb"});r.bench(0,-15.3,2,.6,{ry:PI/2,m:"velvetb"});
  r.sun={d:[-.66,.52,.28],c:[1,.89,.68],i:18};r.glass={pane:{g:2,w:1.75,h:4.1,a:.2,b:.27}};r.out="garden";r.expo={d:.42,n:.27,s:2.8};r.fog=.03;return r};
/* 9 アカデミー：ヴェルサイユ宮の鏡の間にならった広間。窓と鏡が向かい合う */
R[9]=()=>{const r=new Room(9,10.6,27.3,10.9,{frame:"l14",dm:"blanc",d:.095}),B=3.9,W=10.6;r.floor("parq",{d:.07});const cs="#gold v3 h2 v-1 #bianco v1 h9 #gold h1.4 v1 o1.4,1.2 h1.2 v-5",P=[1,3,5];
  for(let i=0;i<7;i++){const s=B*(i+.5);r.win("L",s,{w:2.05,y:.22,h:4.25,a:1.02,D:.42,rm:"bianco",bm:"blanc",bars:[4,7],b:3.4,case:cs,fan:6});const pic=P.includes(i);r.niche("R",s,{w:2.05,y:.22,h:4.25,a:1.02,D:.06,rm:"gold",m:pic?"verde":"mirror",case:cs,q:pic?{}:{d:.12},top:pic?0:(g,e)=>{const a=s-1.025,pl=(x,y,h)=>[x,y,-.06+h],f=arch(e),yt=x=>e.y+e.h+e.a*sqrt(max(0,1-((x-s)/1.025)**2));for(let j=1;j<3;j++){const x=a+2.05*j/3;g.sweep("#gold v1.4 h2 v-1.4",[[x,e.y],[x,yt(x)]],{x:-.01,pl,d:.2})}for(let j=1;j<=6;j++){const y=e.y+e.h*j/6;g.sweep("#gold v1.4 h2 v-1.4",[[a,y],[a+2.05,y]],{x:-.01,pl,d:.2})}}})}
  const dc="#gold v2 h1.4 #rosso v2 h10 #gold o2,2 h1.4 v-6",dt=(g,e)=>{r.wrap(g,"#rosso v4 h1 #_gc v20 #bianco h2 o7,6 h2 v5 h-24",e.s,1.95,.06,e.h+.14)};r.door("E",9.2,{to:1,case:dc,top:dt});r.door("E",1.4,{to:0,case:dc,top:dt});r.door("S",5.3,{to:-1,case:dc,top:dt});
  r.walls([[0,6.9,"bianco"]]);r.ring("#verde v18 #bianco c-2,3 h-2",0,{x:.04,gap:e=>e.door||e.nic||e.win,pad:.17});
  r.ring("#bianco h3 v12 h1.4 v8 #gold h1 t2.4,1.2 #_gw v34 #gold h1 t2.4,1.2 #bianco h3 v5 h7 v3 #_gc h1 v7 #bianco h20 v7 #gold t2.4,1.2 #bianco s8,8 h1 v3 h-46",5.95,{});
  for(const k of "LR")for(let i=0;i<=7;i++){const s=min(r.L-.42,max(.42,B*i));r.pil(k,s,0,5.97,.74,.17,{m:"bianco",pan:1,pm:"rosso",cap:"cor",cm:"gold",bm:"bianco"})}for(const s of[2.65,7.95])r.pil("E",s,0,5.97,.62,.17,{m:"bianco",pan:1,pm:"rosso",cap:"cor",cm:"gold",bm:"bianco"});
  const V=r.bar(6.92,3.9),g=r.g,ns=48;g.in(V.M,()=>g.grid((u,v)=>[u*r.L,v*V.len,0],lin(14),lin(ns),{m:"stuc",d:.13}));
  const fr=(a,b,c,d,m,e=1)=>g.in(p=>V.M(p),()=>{const n=Math.max(2,Math.round((d-c)/.5)),L=[];for(let i=0;i<=n;i++)L.push([a,mix(c,d,i/n),i&&i<n?1:0]);for(let i=0;i<=n;i++)L.push([b,mix(d,c,i/n),i&&i<n?1:0]);g.sweep("#gold v6 h2 v-1 #_gc h13 #gold h2 v-6",L,{closed:1,side:1,d:.14,dv:.06});g.grid((u,v)=>[mix(a,b,u),mix(c,d,v),.035],[0,1],lin(n*2),{m,d:.14,uv:(u,v)=>[mix(a,b,u)*e,mix(c,d,v)*e]})});
  for(let i=0;i<7;i++){const a=B*i+.42,b=B*(i+1)-.42;fr(a,b,.55,3.7,i%2?"peint":"ciel",.9);fr(a,b,V.len-3.7,V.len-.55,i%2?"ciel":"peint",.9);if(i!==3&&i!==2&&i!==4)fr(a+.1,b-.1,4.5,V.len-4.5,"peint",.7)}
  for(const e of[0,1])g.grid((u,v)=>{const p=[-W/2*cos(PI*u),6.92+3.9*sin(PI*u)];return[p[0],mix(6.9,p[1],v),e?-r.L:0]},lin(24),[0,.5,1],{m:"peint",uv:(u,v,p)=>[p[0],p[1]]});
  r.ceil("hallmirrors",0,-r.L/2,4.8,3.18,10.16);
  r.hang("S",["patel"],{at:[2.2],y:2.4,lo:1.3,sc:1.5,mw:2.4});r.hang("E",["arbela"],{at:[5.3],y:2.9,lo:1.35,mh:2.3,mw:4.3});const c=i=>B*(i+.5);r.hang("R",["seguier","catherine","moses"],{at:[c(5),c(3),c(1)],y:2.6,lo:1.35,mw:1.6,mh:2.2,d:-.05});
  for(const z of[-5.85,-13.65,-21.45])for(const x of[-1.9,1.9])r.chand(x,4.1,z,.66,10,{two:1,gem:1,k:1.05,i:.8});for(const i of[1,3,5])for(const q of[-1,1])r.stand(q*(W/2-.62),-B*i,1.9,5,{i:.7});r.bench(0,-9.75,2,.6,{ry:PI/2,m:"velvetb"});r.bench(0,-17.55,2,.6,{ry:PI/2,m:"velvetb"});
  r.mirror=W/2+.06;r.sun={d:[-.74,.44,.20],c:[1,.88,.68],i:15};r.out="garden";r.glass={pane:{g:0,w:2.05,h:5.27}};r.expo={d:.34,n:.27,s:2.5};r.fog=.03;return r};
/* 10 ロココ：角の丸い白と金のサロン。空を描いた天井 */
R[10]=()=>{const r=new Room(10,9.6,25,6.3,{frame:"l15",dm:"blanc",rad:1.5}),B=4.5;r.floor("parq");const wS=i=>12.5+B*(i-2);
  for(let i=0;i<5;i++){const s=wS(i);r.win("L",s,{w:1.7,y:.28,h:3.25,a:.62,D:.4,rm:"blanc",bm:"blanc",bars:[2,4],b:4,case:"#gold v2.4 h1.4 v-.8 #blanc h7 #gold h1 v1 o1.6,1.2 h1 v-3.8"});r.curtain("L",s-1.0,.05,4.4,.55,1,"soie",{n:6});r.curtain("L",s+1.0,.05,4.4,.55,-1,"soie",{n:6})}
  const dc="#gold v2.4 h1.4 v-.8 #blanc h7 #gold h1 v1 o1.6,1.2 h1 v-3.8",dt=(g,e)=>{r.roc(g,"gold",e.s,e.h+.3,.5)};r.door("E",7.1,{to:1,case:dc,top:dt});r.door("S",4.8,{to:-1,case:dc,top:dt});
  r.walls([[0,5.05,"blanc"]]);r.ring("#blanc h2.4 v14 #gold o-1.2,1 #blanc h-1.2",0,{gap:e=>e.door||e.win,pad:.12});r.ring("#gold h1 v1 #blanc h1 v2 o2,2 h.8 v1.8 h-4.8",1.0,{gap:e=>e.door||e.win,pad:.12});
  r.ring("#gold h1.4 v2 #blanc h1.6 v4 #_gw h1 v11 #gold h1.4 o2,2 #blanc h3 v2.6 s5,5 #gold h1 v2 #blanc h2 v1 h-4 c62,92 #gold h1 v3 #_gw h9 #gold v2 h2 v3",5.0,{n:9});
  r.flat("ciel",6.28);
  // 白い板に金の縁どりの、丸い上のパネル
  const pn=(g,a,b,y0,y1,R)=>{const m=(a+b)/2,w=b-a,p=[[a,y0],[a,y1-R]];for(let i=1;i<12;i++){const t=i/12;p.push([a+w*t,y1-R+R*Math.pow(sin(PI*t),.8),1])}p.push([b,y1-R],[b,y0]);g.sweep("#gold h.8 v1.6 o1.4,.9 #blanc c1.8,-1.5 #gold h.8 v1 h.8 #blanc h1",p,{closed:1,side:-1,d:.1});r.roc(g,"gold",m,y1-.04,min(.42,w*.26));r.roc(g,"gold",m,y0+.09,min(.3,w*.2),-1)};
  r.late.push(()=>{const lo=(g,a,b,n)=>{const w=(b-a)/n;for(let i=0;i<n;i++)g.panel("#gold h.8 v1.4 o1.2,.8 #blanc c1.8,-1.4 h.8 v1 h2",a+w*i+.08,.24,a+w*(i+1)-.08,.9)};
    r.side("L",g=>{for(let i=0;i<4;i++){const a=wS(i)+1.08,b=wS(i+1)-1.08;lo(g,a,b,2);pn(g,a+.06,b-.06,1.2,4.75,.35)}});r.side("R",g=>{lo(g,1.55,11,8);lo(g,14,23.45,8);for(const [a,b] of[[1.6,3.95],[4.05,6.4],[6.5,8.6],[8.7,10.95],[14.05,16.3],[16.4,18.5],[18.6,20.95],[21.05,23.4]])pn(g,a+.04,b-.04,1.2,4.75,.35)});r.side("E",g=>{lo(g,1.55,6.1,4);pn(g,1.6,6.05,1.2,4.75,.4)});r.side("S",g=>{lo(g,1.55,3.8,2);lo(g,5.8,8.05,2);pn(g,1.6,3.75,1.2,4.75,.35);pn(g,5.85,8,1.2,4.75,.35)})});
  // 暖炉と鏡
  r.niche("R",12.5,{w:1.8,y:1.42,h:2.35,a:.75,D:.03,rm:"gold",m:"mirror",case:"#gold v3 h1.4 v-1 #_gc h7 #gold o1.6,1.4 h1 v-4",sill:1,q:{d:.12},top:(g,e)=>r.roc(g,"gold",12.5,4.62,.55)});r.fire("R",12.5,2.1,1.12,{m:"rosso",b:"rosso",D:.42});
  r.hang("L",[["etude","topboy"],["grace","fountain"],["olives","diderot"],"soubise"],{at:[wS(.5),wS(1.5),wS(2.5),wS(3.5)],y:2.75,lo:1.45,mw:1.5,sc:.95});r.hang("E",["cythera"],{at:[3.85],y:2.85,lo:1.5,sc:1.55,mw:3.3});
  r.hang("R",["gersaint",["bathers","berger"],["diana","chinese"],["swing","bacino"]],{at:[22.22,19.78,17.45,15.18],y:2.8,lo:1.45,mw:2.02,mh:1.55});r.hang("R",["gainsb",["bride","curse"],["punished","hogarth"],["hogarth1","hogarth4"]],{at:[9.82,7.55,5.22,2.78],y:2.8,lo:1.45,mw:1.75,mh:1.9});r.hang("S",["hogarth6","piranesi"].slice(0,1).concat([["piranesi","cressent"]]),{at:[2.68,6.92],y:2.75,lo:1.45,mw:1.7,mh:1.4});
  r.ceil("tiepolo",0,-12.5,5.2,2.97,6.24);for(const z of[-6.2,-18.8])r.chand(0,3.3,z,.8,12,{two:1,gem:1,i:1.35});r.bench(0,-8.4,1.9,.6,{ry:PI/2,m:"rosev"});r.bench(0,-16.6,1.9,.6,{ry:PI/2,m:"rosev"});for(const q of[-.8,.8])r.vase(4.8-.22,1.77,-12.5-q,.85,"delftv");
  r.mirror=4.8+.03;r.sun={d:[-.64,.56,.24],c:[1,.90,.72],i:16};r.out="garden";r.glass={pane:{g:0,w:1.7,h:3.87}};r.expo={d:.55,n:.24,s:2.2};r.fog=.024;return r};
/* 11 新古典主義：古代の神殿にならった列柱の広間。天窓の光。奥から戻る側の終わりはゴヤの暗い壁 */
R[11]=()=>{const r=new Room(11,11.6,31.2,9.4,{frame:"emp",dm:"mahog",d:.095}),B=5.2,W=11.6,L=31.2;r.floor("pav",{d:.07});
  const dc="#bianco v3 h2 v1.5 h10 o3,3 h2 v-7.5",dt=(g,e)=>{r.ped(g,"bianco",e.s,e.h+.34,2.3,.5,.1,"#bianco v8 h2 c4,3 h2 v2 h1 v-13")};r.door("E",9.9,{to:1,case:dc,top:dt});r.door("E",1.7,{to:0,case:dc,top:dt});r.door("S",5.8,{to:-1,case:dc,top:dt});
  const lo=[0,1.05,"grigio"],hi=m=>[1.05,5.35,m],up=[5.35,6.35,"stuc"];r.walls([lo,hi("pomp"),up],"LES");r.side("R",g=>{g.wall("grigio",L,0,1.05);g.wall("nuit",B*3,1.05,5.35);g.wall("pomp",L,1.05,5.35,[],{s0:B*3});g.wall("stuc",L,5.35,6.35)});
  r.ring("#nero v16 #bianco c-2,3 h-2",0,{x:.04,gap:e=>e.door,pad:.17});r.ring("#bianco h2 v3 o3,3 h1 v3 h-6",1.0,{gap:e=>e.door,pad:.17});
  const X=W/2-.52;for(const q of[-1,1])for(let i=0;i<=6;i++){const z=-min(L-.5,max(.5,B*i));r.column(q*X,z,0,5.3,.27,{m:"bianco",cm:"bianco",cap:"ion",fl:20});r.pil(q<0?"L":"R",-z,0,5.3,.5,.06,{m:"bianco",cap:1})}
  for(const k of "LR")r.side(k,g=>g.sweep("#bianco h84 v9 h1.4 v11 h1.4 v3 #_rw v30 #bianco h2 v4 h4 v4 #_gc h1 v5 #bianco h16 v6 s7,7 h1 v3 h-119",[[0,0],[L,0]],{pl:(a,b,h)=>[a,5.3+h,b],side:1,d:.1}));for(const k of "ES")r.side(k,g=>g.sweep("#bianco h6 v9 h1.4 v11 h1.4 v3 #_rw v30 #bianco h2 v4 h4 v4 #_gc h1 v5 #bianco h16 v6 s7,7 h1 v3 h-41",[[0,0],[W,0]],{pl:(a,b,h)=>[a,5.3+h,b],side:1,d:.1}));
  // 格天井と天窓
  const V=r.bar(6.2,3.15),g=r.g,T=V.len,sk=2.3,t0=T/2-sk/2,t1=T/2+sk/2;for(let i=0;i<6;i++){const a=B*i;for(const [p,q] of[[0,t0],[t1,T]])g.in(e=>V.M([a+.22+e[0],p+e[1],e[2]]),()=>r.coffer(g,"stuc","_rosg",B-.44,q-p,4,5,{rim:.17,e:.05,dep:.15,st:2,d:.12}))}
  for(let i=0;i<=6;i++){const a=i?B*i-.22:0,b=i<6?B*i+.22:L,N=22;g.in(V.M,()=>g.sweep(`#stuc v9 h3 #gold v.8 h1 v-.8 #stuc h${(b-a)*100-8} #gold v.8 h1 v-.8 #stuc h3 v-9`,Array.from({length:N+1},(_,e)=>[a,T*e/N,e&&e<N?1:0]),{side:-1,d:.13,dv:.12}))}
  for(const e of[0,1])g.grid((u,v)=>{const p=[-W/2*cos(PI*u),6.2+3.15*sin(PI*u)];return[p[0],mix(6.2,p[1],v),e?-L:0]},lin(24),[0,.5,1],{m:"stuc",uv:(u,v,p)=>[p[0],p[1]]});
  const yt=9.62,xs=1.13;for(let i=0;i<6;i++){const z0=-(B*i+.22),z1=-(B*(i+1)-.22);r.wins.push({o:[-xs,yt,z0],u:[2*xs,0,0],v:[0,0,z1-z0],n:[0,-1,0],t:[1,1,1],a:0,g:0});g.quad("pane",[-xs,yt,z0],[2*xs,0,0],[0,0,z1-z0],{no:1,d:9,dir:[0,-1,0]});for(const x of[-xs,xs])g.quad("stuc",[x,9.2,z0],[0,0,z1-z0],[0,yt-9.2,0],{dir:[-x,0,0]});for(const z of[z0,z1])g.quad("stuc",[-xs,9.2,z],[2*xs,0,0],[0,yt-9.2,0],{dir:[0,0,z===z0?-1:1]});for(let j=1;j<4;j++)g.box("iron",-xs+2*xs*j/4-.018,yt-.06,z1,-xs+2*xs*j/4+.018,yt-.01,z0,{s:"xXy"});for(let j=1;j<6;j++)g.box("iron",-xs,yt-.06,mix(z0,z1,j/6)-.018,xs,yt-.01,mix(z0,z1,j/6)+.018,{s:"yzZ"})}
  const n={y:2.75,lo:1.4,mh:2.45,mw:3.9};r.hang("L",["amor"],{at:[1.78],...n,sc:1.1});r.hang("L",["pantheon"],{at:[3.95],...n,y:2.6});r.hang("L",["horatii"],{at:[B*1.5],...n});r.hang("L",["socrates"],{at:[B*2.5-.72],...n,sc:1.12});r.hang("L",["carlin"],{at:[B*2.5+1.62],...n,y:2.6});r.hang("L",["coronation","eylau"],{at:[B*3.5,B*4.5],...n});r.hang("L",["arcole","marat"],{at:[B*5.5-.95,B*5.5+.95],...n,sc:1.05});r.hang("E",["voeu"],{at:[5.8],...n,mh:2.6,sc:1.2});
  r.hang("R",["valpincon","odalisque"],{at:[B*5.5+1.3,B*5.5-.75],...n,mw:2.3});r.hang("R",["odslave","bertin"],{at:[B*4.5+1.05,B*4.5-1.05],...n,sc:1.12});r.hang("R",[["homer","paolina"],["arc","madeleine"]],{at:[B*3.5+1.1,B*3.5-1.12],y:2.75,lo:1.35,mw:1.7,mh:1.2});
  r.hang("R",["gallina"],{at:[B*2.5+1.12],...n,mw:1.95});r.hang("R",[["capr42","capr41"],"capr43"],{at:[B*2.5-.62,B*2.5-1.6],y:2.5,lo:1.45,sc:1.15});r.hang("R",["carlos4","may3"],{at:[B*1.5+1.1,B*1.5-1.12],...n,mw:1.88});r.hang("R",["saturn","dog"],{at:[3.78,1.86],...n,sc:1.42,mh:1.95});
  for(const z of[-B*1.5,-B*4.5])r.chand(0,4.6,z,.85,12,{m:"bronze",k:1,top:9.3,pr:"t4,2 v4 o10,6 q-4,4 c-5,8 v20 t3,1.4 v14"});r.bench(0,-B*2,2.2,.7,{ry:PI/2,m:"velvetg",lm:"mahog"});r.bench(0,-B*4,2.2,.7,{ry:PI/2,m:"velvetg",lm:"mahog"});
  r.sun={d:[-.30,.92,.24],c:[1,.93,.80],i:14};r.out="sky";r.glass={pane:{g:0,w:2.26,h:4.76,i:1.5}};r.expo={d:.50,n:.20,s:2.1};r.fog=.03;return r};
export const make=n=>R[n]().done();
export const has=n=>!!R[n];
