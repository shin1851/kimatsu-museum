/* 館内の検索。作品名と画家の名前から作品をさがす。画面は museum.js、ここは言葉の照らし合わせだけ。
   ひらがな・カタカナ、ヴとブ、長音や「・」のあるなしは、同じものとして比べる */

/* 漢字をふくむ題名の読み。かな漢字変換の途中（まだひらがな）でも見つかるように */
const YOMI=`sgiorgio サンジョルジョマッジョーレせいどう|tempest あらし|giorg_man おとこのしょうぞう|sacred せいあいとぞくあい|assunta せいぼひしょうてん|annun じゅたいこくち|tintolast さいごのばんさん|levi レヴィけのきょうえん
alco アルコふうけい|michael りゅうとたたかうせいミカエル|durerself じがぞう|hare のうさぎ|lute リュートをえがくがか|blood せいなるおんちのさいだん せいけつのさいだん|cran_bee ウェヌスとはちみつをぬすむクピド|luther マルティンルターとそのつまのしょうぞう|isenheim イーゼンハイムのさいだんが|ambassadors たいしたち|hunters せっちゅうのかりゅうど ゆきのなかのかりゅうど
rosso じゅうじかこうか|pontormo じゅうじかこうか キリストのいがいのはかへのうんぱん|convex とつめんきょうのじがぞう|longneck くびのながいせいぼ ながいくびのせいぼ|greco_bapt キリストのせんれい|greco_seal もくしろくのだいごのふういん|lucrezia ルクレツィアパンチャーティキのしょうぞう|bronzino あいのアレゴリー あいのぐうい|appen アペニンさんみゃくのぐういぞう|sabine サビニのおんなのりゃくだつ
stpeter サンピエトロだいせいどう しんろう しょうめん|baldac てんがい だいてんがい|teresa せいじょテレジアのほうえつ せいテレサのほうえつ|colonnade サンピエトロだいせいどう れっちゅうろう サンピエトロひろば|cathedra せいペトロのしきょうざ|scarlo サンカルロアッレクアトロフォンターネせいどう|butcher にくやのみせさき|farnese ファルネーゼきゅうガレリアのてんじょうが|flight エジプトとうひのあるふうけい|marys ピエタ さんにんマリア|basket くだものかご|matthew せいマタイのしょうめい|deathvirgin せいぼのし|pozzo せいイグナティウスとイエズスかいのしょうり せいイグナティウスのえいこう
artemisia ホロフェルネスをころすユーディット|manfredi リュートふきのいるいざかやのじょうけい|honthorst だいさいしのまえのキリスト|cort_sab サビニのおんなたちのりゃくだつ|cortona かみのち バルベリーニきゅうてんじょうが かみのせつり|esteban サンエステバンせいどうさいだんついたて|transparente トランスパレンテさいだん|entomb せいまいそう キリストのまいそう|clemency じひのキリスト|ribalta じゅうじかじょうのキリストにいだかれるせいベルナルドゥス|ribera じゅうじかをになうせいアンデレ|zurb_st つぼをえがいたせいぶつ|zurb_fr ひざまずいていのるせいフランチェスコ|immac むげんざいのおんやどり むげんざいのおやどり|velaz_im むげんざいのおんやどり むげんざいのおやどり|eggs たまごをりょうりするろうばとしょうねん|baltasar バルタサールカルロスおうじきばぞう|rokeby かがみをみるヴィーナス かがみのヴィーナス|meninas ラスメニーナス にょかんたち じじょたち
raising じゅうじかしょうか キリストしょうか|descent じゅうじかこうか キリストこうか|leucip レウキッポスのむすめたちのりゃくだつ|strawhat シュザンヌフールマンのしょうぞう むぎわらぼうし|marseille マリードメディシスのマルセイユじょうりく|consequences せんそうのさんか|dyck_cr じゅうじかしょうか せいぼきょうかい|charles かりばのチャールズいっせい|pomona ポモナへのオマージュ ほうじょうのぐうい|haecht コルネリスファンデルヘーストのびじゅつしゅうしゅうしつ|bouquet もくせいのかびんのはなたば
hals_ban ハールレムのせいゲオルギウスしみんたいのかんぶたちのえんかい|hals_hat つばひろぼうしのおとこのしょうぞう|kalf オウムがいのさかずきのあるせいぶつ|ruisdael デュールステーデにちかいウェイクのふうしゃ|saenredam アッセンデルフトのシントオデュルフスせいどう|steen おやにならってこもうたう|metsu てがみをよむおんな|metsu_m てがみをかくおとこ|collier ヴァニタス しょもつとどくろのあるせいぶつ|deheem ヴァニタスせいぶつが|corridor ろうかのちょうぼう|gijs あるえのうらがわ|letter まどべでてがみをよむおんな|delft デルフトちょうぼう|milkmaid ぎゅうにゅうをそそぐおんな|pearl しんじゅのみみかざりのしょうじょ あおいターバンのしょうじょ|nightwatch やけい|holyfam せいかぞく|hendrickje みずあびをするつまヘンドリケ
fourages じんせいのよんだんかい|vielle ヴィエルひき ろうじん|cheat いかさまし|joseph だいくせいヨセフ|vouet_cr じゅうじかのキリスト|vouet_w とみのぐうい|hyre_co プトレマイオスのかんむりをこばむグラックスきょうだいのははコルネリア|hyre_gr ぶんぽう|lenain のうみんのかぞく|richelieu リシュリューすうききょう|exvoto ほうのうが|erasmus せいエラスムスのじゅんきょう|poet しじんのれいかん|neptune ネプトゥヌスとアンフィトリテのがいせん ヴィーナスのがいせん|arcadia アルカディアのぼくじんたち われアルカディアにもあり|snake へびにころされるおとこのいるふうけい きょうふのこうか|solomon ソロモンのしんぱん|cl_chry クリュセイスをちちおやにかえすオデュッセウスのいるふうけい|cl_delos デロスとうのアイネイアスのいるふうけい|cl_carth アイネイアスのしゅっぱつのあるカルタゴのながめ
seguier だいほうかんセギエ|arbela アルベラのたたかい|hallmirrors おうのしんせい かがみのま|catherine せいカタリナのしんぴのけっこん|moses かわからすくわれるモーセ|patel ヴェルサイユきゅうでん
soubise スービーズかん たいこうひのだえんけいのサロン|cressent かぐ コモード|cythera シテールとうのじゅんれい シテールとうへのふなで シテールとうへのじゅんれい|gersaint ジェルサンのかんばん|berger みやびなひつじかい|diana かりからかえったディアナ|chinese ちゅうごくのていえん|bathers すいよくするおんなたち|diderot ディドロのしょうぞう|fountain どうのきゅうすいき|topboy コマをまわすしょうねん|grace しょくぜんのいのり|olives オリーヴのびんづめ|bride むらのはなよめ|curse ちちののろい|punished ばっせられたむすこ|hogarth とうせいふうのけっこん|hogarth1 とうせいふうのけっこん こんやくばんたんととのって|hogarth4 とうせいふうのけっこん はくしゃくふじんはあさからごらんぎょう|hogarth6 とうせいふうのけっこん はくしゃくふじんはかくごのじさつ|gainsb あさのさんぽ|tiepolo はなよめをつれてくるアポロ|bacino サンマルコのふなだまり|piranesi ティヴォリのハドリアヌスていべっそう
amor アモルをうるおんな|horatii ホラティウスきょうだいのちかい|socrates ソクラテスのし|marat マラーのし|coronation こうていナポレオンとこうひジョゼフィーヌのたいかんしき ナポレオンのたいかんしき|arcole アルコレきょうじょうのボナパルト|eylau アイラウのせんじょうにおけるナポレオン アイラウのたたかい|valpincon ヴァルパンソンのよくじょ|voeu ルイじゅうさんせいのちかい|bertin ルイフランソワベルタンのしょうぞう|odslave どれいのいるオダリスク|paolina パオリーナボルゲーゼぞう|homer ホメロスらいさんずそうしょくばん|pantheon せいジュヌヴィエーヴきょうかい|arc エトワールがいせんもん|madeleine マドレーヌきょうかい|carlin つくえけんようとだな|capr42 おまえもくろうだろうけれど|capr41 かふそくなく|capr43 りせいのねむりはかいぶつをうむ|carlos4 カルロスよんせいのかぞく|may3 プリンチペピオのおかでのじゅうさつ|saturn わがこをくらうサトゥルヌス|dog すなにうもれるいぬ`;

/* 題名の、ほかの呼び方。見つかったときは「別の呼び方」として見せる */
const ELSE=`hare 野ウサギ|melencolia メレンコリアI|blood 聖血の祭壇|cran_bee ヴィーナスと蜂蜜泥棒のキューピッド|cran_ven ヴィーナス|longneck 長い首の聖母|bronzino 愛の寓意|teresa 聖テレサの法悦 聖テレジアの法悦|colonnade サン・ピエトロ広場|baldac 大天蓋|farnese バッカスとアリアドネの勝利|basket 果物籠|pozzo 聖イグナティウスの栄光|artemisia ホロフェルネスの首を斬るユディト|cortona 神の摂理の勝利|entomb キリストの埋葬|rokeby 鏡のヴィーナス ロークビーのヴィーナス|meninas 宮廷の侍女たち|raising キリスト昇架|descent キリスト降架|pearl 青いターバンの少女|arcadia アルカディアの羊飼いたち|hallmirrors 鏡の間の天井画|cythera シテール島への巡礼|fountain 銅の貯水器|topboy 独楽を回す少年|coronation ナポレオンの戴冠式|arcole アルコレ橋のナポレオン|eylau アイラウの戦い|saturn 我が子を食らうサトゥルヌス|gijs 裏返しの絵|patel ヴェルサイユ宮殿と庭園の眺め`;

/* 画家の、原語のつづりと、日本語のほかの書き方 */
const NAME=`パッラーディオ Andrea Palladio|ジョルジョーネ Giorgione|ティツィアーノ Tiziano Vecellio Titian ティチアーノ|ティントレット Tintoretto|ヴェロネーゼ Paolo Veronese|デューラー Albrecht Dürer Duerer|リーメンシュナイダー Tilman Riemenschneider|クラーナハ（父） Lucas Cranach|グリューネヴァルト Matthias Grünewald グリューネワルト|ホルバイン（子） Hans Holbein|ブリューゲル（父） Pieter Bruegel Brueghel
ロッソ・フィオレンティーノ Rosso Fiorentino|ポントルモ Jacopo Pontormo|パルミジャニーノ Parmigianino パルミジアニーノ|エル・グレコ El Greco|ブロンズィーノ Agnolo Bronzino ブロンツィーノ ブロンジーノ|チェッリーニ Benvenuto Cellini|ジャンボローニャ Giambologna ジョヴァンニ・ダ・ボローニャ
マデルノ Carlo Maderno|ベルニーニ Gian Lorenzo Bernini|ボッロミーニ Francesco Borromini|アンニーバレ・カラッチ Annibale Carracci|カラヴァッジョ Merisi Caravaggio カラヴァッジオ|ポッツォ Andrea Pozzo
アルテミジア・ジェンティレスキ Artemisia Gentileschi アルテミシア・ジェンティレスキ|マンフレディ Bartolomeo Manfredi|ホントホルスト Gerrit van Honthorst|ピエトロ・ダ・コルトーナ Pietro da Cortona|チュリゲラ José Benito de Churriguera|ナルシソ・トメ Narciso Tomé|フアン・デ・フーニ Juan de Juni|モンタニェス Juan Martínez Montañés|リバルタ Francisco Ribalta|リベーラ Jusepe de Ribera|スルバラン Francisco de Zurbarán|ムリーリョ Bartolomé Esteban Murillo|ベラスケス Diego Velázquez
ルーベンス Peter Paul Rubens|ヴァン・ダイク Anthony van Dyck ファン・ダイク ファン・デイク|ヨルダーンス Jacob Jordaens|ファン・ハーヒト Willem van Haecht|ヤン・ブリューゲル（父） Jan Brueghel Bruegel
ハルス Frans Hals|カルフ Willem Kalf|ロイスダール Jacob van Ruisdael ライスダール|サーンレダム Pieter Saenredam|ヤン・ステーン Jan Steen|メツー Gabriel Metsu|コリール Edwaert Collier コリエル コリアー|デ・ヘーム Jan Davidsz de Heem|ホーホストラーテン Samuel van Hoogstraten|ヘイスブレヒツ Cornelis Gijsbrechts ギースブレヒツ|フェルメール Johannes Vermeer|レンブラント Rembrandt van Rijn
ヴァランタン Valentin de Boulogne|ラ・トゥール Georges de La Tour|ヴーエ Simon Vouet|ラ・イール Laurent de La Hyre|ル・ナン兄弟 Le Nain|シャンパーニュ Philippe de Champaigne シャンペーニュ|プッサン Nicolas Poussin|クロード・ロラン Claude Lorrain
ル・ブラン Charles Le Brun|ミニャール Pierre Mignard|ラ・フォス Charles de La Fosse|ル・ヴォー、アルドゥアン＝マンサール Louis Le Vau Jules Hardouin Mansart Pierre Patel パテル
ボフラン Germain Boffrand|クレサン Charles Cressent|ヴァトー Antoine Watteau ワトー|ブーシェ François Boucher|フラゴナール Jean Honoré Fragonard|シャルダン Jean Siméon Chardin|グルーズ Jean Baptiste Greuze|ホガース William Hogarth|ゲインズバラ Thomas Gainsborough ゲインズボロ|ティエポロ Giovanni Battista Tiepolo|カナレット Canaletto|ピラネージ Giovanni Battista Piranesi
ヴィアン Joseph Marie Vien|ダヴィッド Jacques Louis David|グロ Antoine Jean Gros|アングル Jean Auguste Dominique Ingres|カノーヴァ Antonio Canova|フラクスマン John Flaxman|スフロ Jacques Germain Soufflot|シャグラン Jean François Chalgrin シャルグラン|ヴィニョン Pierre Alexandre Vignon|カルラン Martin Carlin|ゴヤ Francisco de Goya`;

const table=s=>Object.fromEntries(s.split(/[|\n]/).map(x=>{const i=x.indexOf(" ");return[x.slice(0,i),x.slice(i+1).split(" ")]}));
const Y=table(YOMI),E=table(ELSE),N=table(NAME);

/* 書き方のちがいをそろえる */
const DIG={一:1,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9},BIG={ァ:"ア",ィ:"イ",ゥ:"ウ",ェ:"エ",ォ:"オ",ャ:"ヤ",ュ:"ユ",ョ:"ヨ",ヮ:"ワ"},VU={ァ:"バ",ィ:"ビ",ェ:"ベ",ォ:"ボ"};
export const fold=s=>s.normalize("NFKC").toLowerCase()
  .replace(/([一二三四五六七八九])?十([一二三四五六七八九])?(?=[世年月日段])/g,(m,a,b)=>(a?DIG[a]:1)*10+(b?DIG[b]:0)).replace(/[一二三四五六七八九](?=[世年月日段])/g,m=>DIG[m])
  .normalize("NFD").replace(/[\u0300-\u036f]/g,"").normalize("NFC")
  .replace(/達/g,"たち").replace(/藁/g,"わら").replace(/御/g,"お").replace(/壷/g,"壺")
  .replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/ヴ([ァィェォ])/g,(m,a)=>VU[a]).replace(/ヴ/g,"ブ")
  .replace(/[ーッ]/g,"").replace(/[ァィゥェォャュョヮ]/g,c=>BIG[c]).replace(/[^\p{L}\p{N}]/gu,"");
const two=s=>[fold(s),fold(s.replace(/の/g,""))]; // 「の」のあるなしも、同じものとして比べる
const LATIN=/^[a-z0-9]+$/,bare=s=>s.replace(/[（(].*?[）)]/g,""),inside=s=>(s.match(/[（(](.+?)[）)]/)||["",""])[1];

/* t が s のどこかに、いくつの書きちがいで入っているか。all なら s 全体と比べる */
const slip=(t,s,all)=>{let p=Array.from({length:s.length+1},(_,j)=>all?j:0);for(let i=1;i<=t.length;i++){const q=[i];for(let j=1;j<=s.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(t[i-1]===s[j-1]?0:1));p=q}return all?p[s.length]:Math.min(...p)};

export const finder=(items,LEC)=>{
  const B=items.map(it=>{const w=it.work,n=N[w.ar]||[],al=n.filter(x=>LATIN.test(fold(x))),jp=n.filter(x=>!LATIN.test(fold(x)));
    return{it,T:[w.ti,bare(w.ti),inside(w.ti)].filter(Boolean).map(two),base:fold(bare(w.ti)),Y:(Y[it.k]||[]).map(two),E:(E[it.k]||[]).map(s=>[...two(s),s]),
      A:[w.ar||"",...jp].filter(Boolean).map(two),who:[w.ar||"",...jp].flatMap(s=>s.split("、")).map(s=>fold(bare(s))).filter(Boolean),L:al.map(fold),
      K:w.kw.map(s=>[...two(s),s]),P:[...two(w.p||""),w.p||""],R:two(LEC[it.l]||"")}});
  /* 1つの言葉が、作品のどこに合うか。小さいほど近い */
  const rate=(b,t)=>{const inc=f=>t.a&&f[0].includes(t.a)||t.b&&f[1].includes(t.b),top=f=>t.a&&f[0].startsWith(t.a)||t.b&&f[1].startsWith(t.b),same=f=>f[0]===t.a||!!t.b&&f[1]===t.b;
    if(t.la){if(b.L.includes(t.a))return[0];if(b.L.some(w=>w.startsWith(t.a))||t.a.length>3&&(b.L.join("").includes(t.a)||b.L.some(w=>w.length>3&&t.a.includes(w))))return[2]}
    if(b.T.some(same)||b.Y.some(same))return[0];const e=b.E.find(inc),else_=e&&"別の呼び方："+e[2];if(e&&same(e))return[0,else_];
    if(b.T.some(top)||b.who.includes(t.a)||b.base.length>2&&t.a.includes(b.base)||b.Y.some(top))return[1];
    if(b.T.some(inc)||b.A.some(inc)||b.who.some(w=>w.length>2&&t.a.includes(w)||t.p.includes(w)))return[2];
    if(e)return[3,else_];if(t.a.length>2&&b.Y.some(inc))return[3];
    if(t.a.length>1||/\p{Script=Han}/u.test(t.a)){const k=b.K.find(inc);if(k)return[6,"キーワード："+k[2]];if(b.P[2]&&inc(b.P))return[7,"所在："+b.P[2]];if(inc(b.R))return[8]}return null};
  return q=>{const ws=q.normalize("NFKC").trim().split(/\s+/).map(s=>s.replace(/([ぁ-ゖァ-ヶー一-龠々])[a-zA-Z]{1,2}$/,"$1")).filter(s=>fold(s)); // 変換の途中の「しんj」は「しん」で引く
    if(!ws.length)return{list:[],q:""};const ts=ws.map(s=>{const[a,b]=two(s);return{a,b,la:LATIN.test(a),p:s.split(/[・=\-]/).map(fold).filter(Boolean)}});
    let r=B.map(b=>{const m=ts.map(t=>rate(b,t)).filter(Boolean);return{it:b.it,n:m.length,s:m.reduce((x,y)=>x+y[0],0),why:(m.find(y=>y[1])||[])[1]||""}});
    const n=Math.max(...r.map(x=>x.n));r=r.filter(x=>n&&x.n===n).sort((a,b)=>a.s-b.s||a.it.i-b.it.i);
    if(r.length)return{list:r,part:n<ts.length,exact:r[0].s===0&&(r.length<2||r[1].s>0)};
    /* ひとつも合わないときは、書きちがいを少しだけ許して近い名前をさがす */
    const t=fold(ws.join("")),mx=t.length<4?0:t.length<7?1:t.length<11?2:3;if(!mx)return{list:[]};
    return{near:true,list:B.map(b=>({it:b.it,why:"",s:Math.min(...[...b.T.map(f=>f[0]),...b.E.map(f=>f[0]),...b.Y.map(f=>f[0]),...b.who,...b.L.filter(w=>w.length>3)].map(s=>slip(t,s,t.length<7)))})).filter(x=>x.s<=mx).sort((a,b)=>a.s-b.s||a.it.i-b.it.i).slice(0,12)}}};

/* 2点以上ある作家を、点数の多い順に。同じ点数なら掛けてある順 */
export const painters=items=>{const m=new Map;for(const it of items)if(it.work.ar)m.set(it.work.ar,(m.get(it.work.ar)||0)+1);return[...m].filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1])};
/* 点検用：表の書きもらしと、なくなった作品 */
export const audit=items=>{const ks=new Set(items.map(i=>i.k)),as=new Set(items.map(i=>i.work.ar));return{'読みのない漢字の題名':items.filter(i=>/\p{Script=Han}/u.test(bare(i.work.ti))&&!Y[i.k]).map(i=>i.work.ti),'作品がない':[...Object.keys(Y),...Object.keys(E)].filter(k=>!ks.has(k)),'画家がない':Object.keys(N).filter(a=>!as.has(a)),'原語のない画家':[...as].filter(a=>!N[a])}};
