# -*- coding: utf-8 -*-
# 期末ドリル（kimatsu-drill）のページに、美術館のタブを足して index.html を作る。ドリルの側は変えない。
# 使い方： python3 tools/build.py [ドリルのフォルダー]   ドリルを直したら、もう一度実行すれば中身がそろう
import os,re,shutil,sys
HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.expanduser(sys.argv[1] if len(sys.argv)>1 else '~/kimatsu-drill-reference')
s=open(SRC+'/index.html',encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    if s.count(a)!=n:sys.exit('置きかえる所が見つからない（%d か所）：%s'%(s.count(a),a[:80]))
    s=s.replace(a,b)
rep('<title>美学美術史学演習 期末ドリル</title>','<title>美学美術史学演習 美術館</title>')
rep('<meta name="claude:search" content="西洋美術史','<meta name="claude:search" content="時代ごとの11の展示室を3Dで歩き、182点の作品の前で、題名を伏せた問題に答える美術館。西洋美術史')
rep('<style>\n:root{color-scheme','<link rel="stylesheet" href="museum/ui.css">\n<style>\n:root{color-scheme')
rep('   <button role="tab" data-mode="flash">一問一答</button>','   <button role="tab" data-mode="museum" class="mtab">美術館</button>\n   <button role="tab" data-mode="flash">一問一答</button>')
rep('let S={mode:"flash",','let S={mode:"museum",')
# スマホ：1段目に「美術館」を横いっぱいに置き、下の2段はドリルと同じ並び
rep('@media(max-width:640px){.tabs button{min-height:44px}}','@media(max-width:640px){.tabs button{min-height:44px}.tabs .mtab{grid-column:1/-1;font-size:16px}.tabs .mtab[aria-selected=false]{background:rgb(255 255 255/.14)}}')
rep('const two=S.mode==="order"?','const two=S.mode==="museum"?[musN()+" / "+W.length,"題名を開いた作品"]:S.mode==="order"?')
rep('const VIEWS={flash,mcq,','''/* ===== 美術館（3Dの展示室。museum/ の部品は「入館する」を押したときに読みこむ） ===== */
const musN=()=>{const d=ld("bk-mus",{}).d||{};return W.filter(w=>d[w.ti]).length};
let gl2=null,MU=null,muT=0;
const fcont=()=>{ // 一問一答が途中なら、最初の画面から続きへ行けるようにする
  const v=ld("bk-ses",null);if(!v||!v.s||v.d||!(Object.keys(v.s).length||v.p&&v.p[0]>1))return "";
  return `<button class="btn" data-mode="flash" id="fcont">一問一答のつづきから${Array.isArray(v.p)?`（${+v.p[0]} / ${+v.p[1]}）`:""}</button>`;
};
const museum=()=>{
  if(gl2===null)try{const g=document.createElement("canvas").getContext("webgl2");gl2=!!g;const x=g&&g.getExtension("WEBGL_lose_context");if(x)x.loseContext()}catch(e){gl2=false}
  const a=ld("bk-mus",{}),d=a.d||{},n=musN(),go=gl2?"":" disabled";
  $("#panel").innerHTML=`<div class="card mus"><div class="mhero"><img src="museum/p/hero.webp" width="1600" height="1000" alt="ヴェネツィア派の展示室。赤い壁布の広間に、絵が並んでいる"><div><h2>美術館</h2><p>講義で扱った${W.length}点を、時代ごとの11の展示室に掛けています。作品の前に立つと、題名を伏せた問題が出ます。</p>
  ${gl2?"":'<p><b>この端末のブラウザーでは、3Dの展示室を表示できません。作品は「作品一覧」と、ほかの形式の問題で学べます。</b></p>'}<div class="acts"><button class="btn pri" data-mu="1"${go}>入館する</button>${a.room>1&&a.room<12&&gl2?`<button class="btn" data-mu="${a.room}">つづきから：第${a.room}回 ${esc(LEC[a.room])}</button>`:""}${fcont()}</div><p id="muerr" role="alert" hidden></p></div></div>
  <div class="mbody"><div class="prog"><div class="bar"><i style="width:${n/W.length*100}%"></i></div><span>題名を開いた作品 ${n} / ${W.length}</span></div>
  <ol class="mrooms">${LEC.slice(1,12).map((t,i)=>{const w=W.filter(x=>x.l===i+1);return `<li><button data-mu="${i+1}"${go}><img src="museum/p/${i+1}.webp" alt="" loading="lazy" width="640" height="400"><span><b>${esc(t)}</b><small>第${i+1}回</small><small>★ ${w.filter(x=>d[x.ti]).length} / ${w.length}</small></span></button></li>`}).join("")}</ol></div></div>`;
};
const muGo=async(n,b)=>{
  const t=b.innerHTML,pri=b.classList.contains("btn");document.querySelectorAll("[data-mu]").forEach(x=>x.disabled=true);if(pri)b.textContent="扉を開けています…";
  try{MU=MU||await import("./museum/museum.js"+(muT?"?r="+muT:""));await MU.open(n)}
  catch(e){console.warn("museum:",e.message);muT++;const p=$("#muerr");if(p){p.textContent="美術館を読みこめませんでした。電波のよい所で、もう一度押してください。";p.hidden=false}}
  document.querySelectorAll("[data-mu]").forEach(x=>x.disabled=false);if(pri&&b.isConnected)b.innerHTML=t;
};
window.MUSEUM={W,LEC,NT,esc,ld,sv,STAR,back:()=>render(),note:l=>nopen("l"+l),
  score:(x,ok)=>{mst.n++;if(ok)mst.c++;sv("bk-mst",mst);keep(x,ok)},
  ck:{svg:CKS,on:k=>ckh(k),tap:k=>ckg(k),n:()=>kn("mcq")}, // 「わからない」のチェック。四択・一問一答と同じ記録を使う
  unk:()=>shuf(KL.mcq()).slice(0,8).map(k=>{const x=again(k[0]==="i"?"a"+k.slice(1):k);return x&&mk({...x,key:k})}).filter(Boolean),
  quiz:w=>[{...genW(w),q:"この作品の作者は？",e:`${w.ar}${w.y?"、"+w.y:""}`},{...genK(w),q:"この作品に結びつく語の組は？",e:w.kw.join("、")}].map(mk),
  cards:w=>{const t=w.ti.replace(/（.*/,"");return F.filter(x=>(x.pk||[]).includes(w.wk)||t.length>2&&(x.q.includes(t)||x.a.includes(t))).slice(0,8)},
  room:l=>{const a=shuf(M.filter(x=>x.l===l)),w=shuf(W.filter(x=>x.l===l)).filter(x=>clue(x)).map(genR);return shuf(a.slice(0,l>11?8:5).concat(w.slice(0,l>11?0:Math.max(3,8-a.length)))).slice(0,8).map(mk)}};

const VIEWS={museum,flash,mcq,''')
rep('  if(b.dataset.mode){S.mode=b.dataset.mode;render();return}','  if(b.dataset.mode){S.mode=b.dataset.mode;render();return}\n  if(b.dataset.mu){muGo(+b.dataset.mu,b);return}')
rep('document.addEventListener("keydown",e=>{\n  if($("#pop").open||','document.addEventListener("keydown",e=>{\n  if(document.documentElement.classList.contains("mu-on")||$("#pop").open||')
open(HERE+'/index.html','w',encoding='utf-8').write(s)
m=open(SRC+'/motion.js',encoding='utf-8').read();k='if(self.MOTION_TEST)return;'
if m.count(k)!=1:sys.exit('motion.js の形が変わっている')
open(HERE+'/motion.js','w',encoding='utf-8').write(m.replace(k,'self.MOTION={has:k=>!!LINES[k],draw,on:()=>play&&!bad}; // 美術館の絵も、同じ動きにする\n'+k))
for f in('study.js','masks.js','dust.js','icon.png','icon-touch.png','icon-shine.png','画像候補リスト.md'):shutil.copy(SRC+'/'+f,HERE+'/'+f)
os.makedirs(HERE+'/img',exist_ok=True);n=0
for f in os.listdir(SRC+'/img'):
    a,b=SRC+'/img/'+f,HERE+'/img/'+f
    if f.startswith('.'):continue
    if not os.path.exists(b) or os.path.getsize(a)!=os.path.getsize(b):shutil.copy(a,b);n+=1
print('index.html %d KB、画像 %d枚（新しく %d枚）'%(len(s.encode())//1024,len(os.listdir(HERE+'/img')),n))
