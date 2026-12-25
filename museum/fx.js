/* 描く係。焼いた光の画像を貼った部屋に、その場で計算する光（日差し・映り込み・光の筋・ほこり・ろうそく）を重ねる */
import * as T from "./three.module.min.js";
import {lab,fsTri} from "./mat.js";
import {MAT,make} from "./rooms.js";
const HD=`precision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler2DShadow;
#define LU(c) dot(c,vec3(.3,.59,.11))
const float PI=3.14159265;float sat(float x){return clamp(x,0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`,VX=`in vec3 position;in vec4 normal,tangent;in vec2 uv,uv2;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform mat3 uLR;out vec3 P,N;out vec4 Tg;out vec2 q,l;
void main(){mat3 R=mat3(modelMatrix);P=position;N=normal.xyz;Tg=vec4(tangent.xyz,tangent.w>0.?1.:-1.);
#ifdef TURN
P=uLP+uLR*position;N=uLR*N;Tg.xyz=uLR*Tg.xyz;
#endif
q=uv;l=uv2;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
LT=`uniform sampler2D tL,tZ;uniform vec4 uL,uE;uniform samplerCube tE;uniform vec3 uB0,uB1,uPr,uCam,uFk;uniform float uT;in vec3 P,N;in vec4 Tg;in vec2 q,l;out vec4 o;
#ifdef SUN
uniform sampler2DShadow tSh;uniform mat4 uSM;uniform vec3 uSD,uSC,uSA;uniform sampler2D tCk;
vec3 sun(vec3 p,vec3 n0,vec3 n){float c=dot(n,uSD);if(c<=0.||dot(n0,uSD)<=0.)return vec3(0.);vec4 s=uSM*vec4(p+n0*.025,1.);vec3 u=s.xyz*.5+.5;if(any(greaterThan(abs(s.xy),vec2(1.))))return vec3(0.);float a=ign(gl_FragCoord.xy)*6.283,v=0.;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*uSA.z,t=a+float(i)*2.39996;v+=texture(tSh,vec3(u.xy+r*vec2(cos(t),sin(t))*uSA.xy,u.z-.0004));}
#ifdef COOK
return uSC*c*v*.125*pow(textureLod(tCk,u.xy,1.).rgb,vec3(1.));
#endif
return uSC*c*v*.125;}
#endif
void lights(vec3 m,out vec3 D,out vec3 Q){vec2 a=vec2(l.x,l.y*uL.z);D=texture(tL,a).rgb;Q=texture(tL,a+vec2(0.,uL.z)).rgb;D*=D*uL.x;Q*=Q*uL.y;vec2 b=vec2(l.x*.5,uL.z*2.+l.y*uL.z*.5);vec2 d=texture(tL,b).xy*2.-1.004,e=texture(tL,b+vec2(.5,0.)).xy*2.-1.004;
 D*=max(.25,1.+1.5*(dot(m.xy,d)+(m.z-1.)*.6));Q*=max(.25,1.+1.5*(dot(m.xy,e)+(m.z-1.)*.6));Q*=uFk.x;}
vec3 env(vec3 p,vec3 r,float ro){vec3 i=1./(r+vec3(1e-5)),a=(uB1-p)*i,b=(uB0-p)*i,f=max(a,b);float d=min(min(f.x,f.y),f.z);return textureLod(tE,p+r*d-uPr,pow(ro,.7)*uE.y).rgb;}
`;
/* なめらかな拡大（4回の読み取りで双三次） */
const BIC=`vec3 bic(sampler2D t,vec2 u){vec2 s=vec2(textureSize(t,0)),p=u*s-.5,f=fract(p);p-=f;vec2 a=f*f,b=a*f,w0=(1.-3.*f+3.*a-b)/6.,w1=(4.-6.*a+3.*b)/6.,w3=b/6.,g0=w0+w1,g1=1.-g0,h0=(p-.5+w1/g0)/s,h1=(p+1.5+w3/g1)/s;return g0.y*(g0.x*texture(t,h0).rgb+g1.x*texture(t,vec2(h1.x,h0.y)).rgb)+g1.y*(g0.x*texture(t,vec2(h0.x,h1.y)).rgb+g1.x*texture(t,h1).rgb);}`;
const ARCH=`uniform sampler2D tA,tN;uniform vec4 uK;uniform vec4 uC;
#ifdef RFL
uniform sampler2D tR,tR1,tR2;uniform mat4 uRM;uniform vec2 uRl;${BIC}
vec3 rfl(vec2 w,float l){vec3 b=bic(tR1,w);if(l>=2.)return mix(b,bic(tR2,w),sat(l*.5-1.));vec2 e=l*.9/vec2(textureSize(tR,0));return mix((texture(tR,w+e).rgb+texture(tR,w-e).rgb+texture(tR,w+vec2(e.x,-e.y)).rgb+texture(tR,w+vec2(-e.x,e.y)).rgb)*.25,b,l*.5);}
#endif
#ifdef MIR
uniform sampler2D tM;uniform mat4 uMM;uniform float uMo;
#endif
#ifdef CAU
uniform float uCa;float cau(vec2 p,float t){mat3 m=mat3(-2.,-1.,2.,3.,-2.,1.,1.,2.,2.);vec3 a=vec3(p,t)*m*.2,b=a*m*.4,c=b*m*.3;return pow(min(min(length(.5-fract(a)),length(.5-fract(b))),length(.5-fract(c))),6.)*26.;}
#endif
void main(){vec2 u=q*uK.xy;vec4 A=texture(tA,u),M=texture(tN,u);vec3 alb=A.rgb*A.rgb*uC.rgb;float ro=A.a,me=M.b;vec3 n0=normalize(N),t=normalize(Tg.xyz-n0*dot(n0,Tg.xyz)),b=cross(n0,t)*Tg.w;
 vec3 m=vec3(M.xy*2.-1.,0.);m.xy*=uK.z;m.z=sqrt(max(0.,1.-dot(m.xy,m.xy)));vec3 n=normalize(t*m.x+b*m.y+n0*m.z);vec3 D,Q;lights(m,D,Q);D/=1.+max(0.,LU(D)-.55)*.62;Q/=1.+max(0.,LU(Q)-.7)*.5;float ao=mix(1.,.45+.55*sat(M.a*2.),uC.a);vec3 E=(D+Q)*ao;
#ifdef SUN
 E+=sun(P,n0,n);
#endif
#ifdef CAU
 {float w=smoothstep(3.2,6.3,P.y)*exp(-(P.x-uB0.x)*.26)*(max(0.,-n0.y)+.5*max(0.,1.-abs(n0.y))*step(uB0.x+.5,P.x));vec2 z=vec2(P.z*1.1+P.y*.3,(P.x+P.y*.6)*2.1);E+=uCa*w*vec3(1.,.93,.8)*(cau(z*.55,uT*.42)+.6*cau(z*.9+3.,uT*.55));}
#endif
 vec3 V=normalize(uCam-P);float nv=max(dot(n,V),.0),nv0=max(dot(n0,V),0.);vec3 c;
 if(uE.x<.5){c=alb*E*mix(1.,.85,me);}
 else{vec3 r=reflect(-V,n);if(dot(r,n0)<0.)r=reflect(r,n0);vec3 F0=mix(vec3(.04),alb,me),F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);float so=sat(.12+LU(E)/uE.z);vec3 s;
#ifdef RFL
  vec4 z=uRM*vec4(P,1.);vec2 w=z.xy/z.w*.5+.5;float dr=max(0.,texture(tR1,w).a-length(uCam-P));float lo=uRl.x*pow(ro,.6)*(.15+.85*sat(dr*.45));s=uRl.x<0.?vec3(0.):rfl(w+m.xy*uRl.y*sat(dr*.6+.1),lo);so=1.;vec3 ev=env(P,r,ro)*sat(.3+LU(E)/uE.z);s=uRl.x<0.?ev:mix(s,ev,.12);
#else
  s=env(P,r,ro);
#endif
  c=alb*E*(1.-me)*(1.-F0.r*(1.-me))+s*F*so*uK.w+alb*E*me*.22;}
#ifdef MIR
 if(uMo>-.5){vec3 mc;if(uMo>.5){vec2 id=floor(q*vec2(1.46,1.22));vec2 w=vec2(fract(sin(dot(id,vec2(12.9,78.2)))*43758.5),fract(sin(dot(id,vec2(39.3,11.1)))*24634.6))-.5;vec4 z=uMM*vec4(P,1.);mc=textureLod(tM,z.xy/z.w*.5+.5+w*.007,0.).rgb;}else mc=env(P,reflect(-V,n0),.02);c=mc*vec3(.84,.87,.83)+E*.012;}
#endif
 o=vec4(c,length(uCam-P));}`;
const PIC=`uniform sampler2D tP;uniform vec4 uG,uZ;uniform vec3 uH;
void main(){vec2 e=1./vec2(textureSize(tP,0));vec3 a=texture(tP,vec2(q.x,1.-q.y)).rgb;vec3 n0=normalize(N),t=normalize(Tg.xyz-n0*dot(n0,Tg.xyz)),b=cross(n0,t)*Tg.w;
 #define H(z) dot(texture(tP,vec2(q.x,1.-q.y)+z*vec2(1.,-1.)*e*1.4).rgb,vec3(.35,.5,.15))
 vec2 g=vec2(H(vec2(1.,0.))-H(vec2(-1.,0.)),H(vec2(0.,1.))-H(vec2(0.,-1.)));float ds=length(uCam-P),fine=sat(1.6-ds*.4);vec2 cv=q*uZ.xy*430.;vec2 wv=vec2(cos(cv.x)*sin(cv.y*.5),cos(cv.y)*sin(cv.x*.5))*.026*fine;vec3 m=vec3(-g*uZ.z*.34+wv*.6*uZ.w,0.);m.xy=clamp(m.xy,-.35,.35);m.z=sqrt(1.-dot(m.xy,m.xy));vec3 n=normalize(t*m.x+b*m.y+n0*m.z);
 vec3 D,Q;lights(vec3(m.xy*1.2,m.z),D,Q);vec3 E=D+Q;vec3 rf=uH;vec3 k=E/max(rf,vec3(1e-4));float r=LU(k);vec3 li=mix(vec3(1.),k/max(r,1e-3),.18)*mix(1.,clamp(r,.45,1.7),.55);
 vec3 c=a*li*uG.x;
#ifdef SUN
 c+=a*sun(P,n0,n)*.35;
#endif
 vec3 V=normalize(uCam-P);if(uE.x>.5){vec3 rr=reflect(-V,n);float F=.022+.45*pow(1.-max(dot(n,V),0.),5.);vec3 ev=env(P,rr,.34);ev/=1.+max(0.,LU(ev)-.8)*.55;c+=ev*F*uG.y*sat(.2+r);
  float gl=uG.z>0.?exp(-pow((q.x*.8+q.y*.6-uG.z)*7.,2.)):0.;c+=vec3(1.,.93,.75)*gl*.75;}
 o=vec4(mix(rf*.0+a*LU(E)*.0+vec3(.12,.1,.08)*uG.x,c,uG.w),ds);}`;
/* 窓の外の景色 */
const PANE=`uniform vec4 uW;uniform vec3 uSD;uniform vec3 uO;uniform float uDk;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){return texture(tZ,p).r;}
float fb(vec2 p){return nz(p)*.5+nz(p*2.1+.3)*.27+nz(p*4.3+.7)*.15+nz(p*9.1)*.08;}
vec3 skyc(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.93,.92,.88),vec3(.32,.52,.82),pow(y,.55));vec2 p=d.xz/(y+.12);float k=smoothstep(.46,.72,fb(p*.045+uT*.0006));c=mix(c,vec3(1.02,1.,.96)*(.86+.2*fb(p*.09+.4)),k*.85*smoothstep(0.,.12,d.y));c+=vec3(1.,.8,.5)*.5*pow(max(0.,dot(d,uSD)),12.);return c;}
vec3 pano(vec3 d,vec3 p){float az=atan(d.x,-d.z),y=d.y/max(1e-3,length(d.xz));vec3 c=skyc(d);
#if OUT==1
 vec2 rp=vec2(0.);float yy=y;if(y<-.05){vec2 r=d.xz/-d.y;rp=vec2(nz(r*.06+vec2(uT*.010,0.))-.5,nz(r*.05-vec2(0.,uT*.013))-.5);yy=-.1-y+rp.y*.16;}
 {float X=(az+rp.x*.05)*6.,b=floor(X),f=fract(X),h=.17+.12*h1(vec2(b,1.));vec3 k=c;if(yy<h){vec3 w=mix(vec3(.80,.52,.38),vec3(.93,.85,.70),h1(vec2(b,2.)));w=mix(w,vec3(.95,.93,.88),step(.7,h1(vec2(b,6.))));float n=3.+floor(h1(vec2(b,8.))*3.),r=(yy+.05)/(h+.05)*3.6;vec2 g=vec2(fract(f*n)-.5,fract(r)-.42);float ar=max(abs(g.x)-.2,g.y>.08?length(g-vec2(0.,.08))-.2:-g.y-.26),wi=smoothstep(.06,-.05,ar)*step(r,3.);w*=.86+.2*nz(vec2(X*.11,yy*1.3));w=mix(w,w*1.12,smoothstep(.09,.05,abs(ar)));w=mix(w,vec3(.30,.27,.27),wi*.72);w*=1.-.22*smoothstep(.06,.0,abs(fract(r)-.98))-.25*smoothstep(.05,0.,f);k=mix(w,c,.30);}
 c=y<-.05?mix(vec3(.22,.36,.36),k,.42+.25*sat(1.+y*3.))+.5*smoothstep(.13,.2,rp.x+rp.y)*vec3(1.,.95,.8):k;}
#elif OUT==2
 if(y<.012){vec2 r=p.xz+d.xz*((p.y+4.5)/max(.02,-d.y));float D=length(r-p.xz),fw=D*.012+.02;vec2 g=abs(fract(r*.05)-.5);float m=max(g.x,g.y),ln=smoothstep(.03+fw,.0,abs(m-.37)-.02),ci=smoothstep(.03+fw,0.,abs(length(g)-.17)-.012);vec3 gr=mix(vec3(.86,.80,.67),vec3(.50,.58,.34),smoothstep(.43+fw,.43-fw,m));gr=mix(gr,vec3(.26,.36,.20),sat(ln+ci)*.85);gr=mix(gr,vec3(.80,.70,.62),smoothstep(.06+fw,.0,length(g)-.05)*.6);c=mix(gr*(.9+.25*nz(r*.015)),vec3(.74,.80,.70),smoothstep(6.,170.,D)*.72+.08);}
 else{float t=.035+.05*fb(vec2(az*.28,.3))+.03*pow(abs(sin(az*1.7)),4.);vec3 w=mix(vec3(.36,.45,.30),vec3(.55,.60,.42),nz(vec2(az*2.2,y*5.)));c=mix(c,mix(w,vec3(.86,.89,.88),.5),smoothstep(t+.008,t-.008,y));}
#elif OUT==3
 float X=az*4.2,b=floor(X),h=.34+.2*h1(vec2(b,3.)),f=fract(X)-.5;float ga=h-.055*floor(abs(f)*6.)*.9;vec3 w=mix(vec3(.66,.42,.33),vec3(.80,.62,.50),h1(vec2(b,5.)));vec2 g=vec2(fract((f+.5)*3.)-.5,fract(y*6.)-.5);float wi=smoothstep(.31,.23,abs(g.x))*smoothstep(.38,.30,abs(g.y));w=mix(w,vec3(.90,.88,.83),smoothstep(.41,.46,abs(g.y))*.6);w=mix(w,vec3(.40,.44,.47),wi*.8);c=mix(c,mix(w,vec3(.92,.92,.90),.45),smoothstep(ga+.008,ga-.008,y));
#elif OUT==4
 float t=.03+.12*fb(vec2(az*.22,.6));{vec3 w=mix(vec3(.70,.62,.48),vec3(.56,.58,.42),nz(vec2(az*1.5,y*3.)));c=mix(c,mix(w,vec3(.9,.9,.86),.45),smoothstep(t+.01,t-.01,y));}
#endif
 return c;}
void main(){vec3 d=normalize(P-uCam);vec2 z=l*uW.xy;vec3 c;float a=1.;vec3 n0=normalize(N);
#if GL==1
 vec2 g=z/.125;g.y/=.866;float rw=floor(g.y);g.x+=mod(rw,2.)*.5;vec2 id=vec2(floor(g.x),rw),f=vec2(fract(g.x)-.5,(fract(g.y)-.5)*.866);float R=length(f);vec2 w=f*(1.4+3.*smoothstep(.0,.42,R))*.22+(vec2(h1(id),h1(id+7.))-.5)*.10;d=normalize(d+vec3(0.,w.y,0.)+vec3(-n0.z,0.,n0.x)*w.x);c=pano(d,P);c*=mix(vec3(.93,1.,.9),vec3(1.02,.98,.86),h1(id+3.))*(.82+.3*h1(id+1.));c*=1.-.5*exp(-R*R*160.)-.25*smoothstep(.03,.0,abs(R-.28))*.5;a=smoothstep(.485,.455,R);c=mix(vec3(.07,.065,.06),c,a);
#elif GL==2
 vec2 g=z/uW.zw,id=floor(g),f=fract(g);vec2 w=(vec2(h1(id),h1(id+5.))-.5)*.03+(vec2(nz(z*.9+id*.1),nz(z*.9+.5+id*.1))-.5)*.07;d=normalize(d+vec3(0.,w.y,0.)+vec3(-n0.z,0.,n0.x)*w.x);c=pano(d,P)*mix(vec3(.94,1.,.95),vec3(1.02,1.,.95),h1(id+3.))*(.95+.08*h1(id+1.));vec2 e=min(f,1.-f)*uW.zw;a=smoothstep(.004,.008,min(e.x,e.y));c=mix(vec3(.05),c,a);
#elif GL==4
 vec2 g=vec2(z.x/uW.z+z.y/uW.w,z.x/uW.z-z.y/uW.w),id=floor(g),f=fract(g);vec2 w=(vec2(h1(id),h1(id+5.))-.5)*.08;d=normalize(d+vec3(0.,w.y,0.)+vec3(-n0.z,0.,n0.x)*w.x);c=pano(d,P)*mix(vec3(.90,1.,.92),vec3(1.02,1.,.92),h1(id+3.))*(.9+.16*h1(id+1.));vec2 e=min(f,1.-f);a=smoothstep(.02,.05,min(e.x,e.y));c=mix(vec3(.05),c,a);
#elif GL==5
 vec2 e=(l-vec2(.5,.47))*uW.xy;float R=length(e),A=atan(e.y,e.x);c=mix(vec3(1.,.90,.62),vec3(.93,.48,.13),smoothstep(.1,1.25,R))*(.9+.25*nz(z*.5));float k=min(abs(fract(A*12./6.2832)-.5)*R*.52,abs(abs(R-.45)-.0));c*=smoothstep(.006,.016,k)*.85+.15;c*=smoothstep(.006,.016,abs(R-.85))*.85+.15;
#elif GL==3
 vec4 s=texture(tCk,l);c=s.rgb*(1.25+.5*nz(z*.4))*(.8+.4*max(0.,d.y))*1.5;
#else
 vec2 w=(vec2(nz(z*.5),nz(z*.5+.5))-.5)*.012;c=pano(normalize(d+vec3(0.,w.y,0.)+vec3(-n0.z,0.,n0.x)*w.x),P);
#endif
 o=vec4(c*c*uO*mix(1.,.05,uDk),length(uCam-P));}`;
/* 額縁の下の、真鍮の名札 */
const PLV=`in vec3 position,normal,aD,aQ;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec2 uDQ;out vec3 P,N,Ev;out vec2 q;void main(){P=position;N=normal;q=uv;Ev=aD*uDQ.x+aQ*uDQ.y;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
PLF=`uniform sampler2D tP;uniform samplerCube tE;uniform vec4 uE;uniform vec3 uB0,uB1,uPr,uCam;in vec3 P,N,Ev;in vec2 q;out vec4 o;void main(){vec3 a=texture(tP,q).rgb;float m=smoothstep(.05,.28,LU(a));vec3 n=normalize(N+vec3(0.,.10,0.)),r=reflect(normalize(P-uCam),n),i=1./(r+vec3(1e-5)),x=(uB1-P)*i,y=(uB0-P)*i,f=max(x,y);float d=min(min(f.x,f.y),f.z);vec3 s=uE.x<.5?vec3(0.):textureLod(tE,P+r*d-uPr,2.6).rgb;o=vec4(a*Ev*mix(1.,.42,m)+s*a*m*.9,length(uCam-P));}`;
const FS="in vec3 position;out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
const QU=(f,u,d)=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:FS,fragmentShader:HD+"in vec2 q;out vec4 o;"+f,uniforms:u,defines:d||{},depthTest:false,depthWrite:false});
const v3=(a)=>new T.Vector3(a[0],a[1],a[2]);
const SHAFT=`uniform sampler2D tH,tZ;uniform sampler2DShadow tSh;uniform mat4 uSM,uIV;uniform vec3 uCam,uB0,uB1,uSD,uSC;uniform float uT,uDn;uniform sampler2D tCk;
void main(){vec4 a=uIV*vec4(q*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);float L=textureLod(tH,q,0.).a;vec3 i=1./(d+vec3(1e-6)),x=(uB0-uCam)*i,y=(uB1-uCam)*i,n=min(x,y),f=max(x,y);float t0=max(0.,max(max(n.x,n.y),n.z)),t1=min(L,min(min(f.x,f.y),f.z));if(t1<=t0){o=vec4(0.);return;}
 float st=(t1-t0)/float(ST),j;{ivec2 b=ivec2(gl_FragCoord.xy)&3;int x=b.x^b.y;j=(float((x&1)*8+(b.y&1)*4+(x&2)+(b.y>>1))+.5)/16.;}vec3 s=vec3(0.);for(int k=0;k<ST;k++){vec3 p=uCam+d*(t0+st*(float(k)+j));vec4 z=uSM*vec4(p,1.);vec3 u=z.xyz*.5+.5;float v=any(greaterThan(abs(z.xy),vec2(1.)))?0.:textureLod(tSh,vec3(u.xy,u.z-.0003),0.);if(v>0.){float e=textureLod(tZ,p.xz*.07+vec2(p.y*.05,uT*.004),0.).r*textureLod(tZ,p.zy*.11+vec2(-uT*.006,p.x*.06),0.).g;vec3 k3=vec3(v*(.35+2.6*e));
#ifdef COOK
 k3*=textureLod(tCk,u.xy,1.).rgb;
#endif
 s+=k3;}}
 float c=dot(d,uSD),g=.62,ph=.35+.65*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.5;o=vec4(s*st*uDn*ph*uSC,1.);}`;
/* 明るい所だけを4分の1に縮める → さらに4分の1 → 広くぼかす。にじみはこの3枚を足したもの。1枚ごとに待ちが入るので、枚数を少なくしてある */
const BR=`uniform sampler2D t;uniform vec2 e;const float k=.85;vec3 g(vec2 p){vec3 a=texture(t,p).rgb;return min(a*smoothstep(k,k*2.2,max(a.r,max(a.g,a.b))),vec3(12.));}void main(){o=vec4((g(q-e)+g(q+e)+g(q+vec2(e.x,-e.y))+g(q+vec2(-e.x,e.y)))*.25,1.);}`,
RD=`uniform sampler2D t;uniform vec2 e;void main(){vec4 a=vec4(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)a+=texture(t,q+e*(vec2(i,j)*2.-3.))*(i==0||i==3?1.:3.)*(j==0||j==3?1.:3.);o=a/64.;}`,
WD=`uniform sampler2D t;uniform vec2 e;void main(){vec4 a=vec4(0.);for(int i=-4;i<5;i++)for(int j=-4;j<5;j++){vec2 z=vec2(i,j)*2.;float w=exp(-dot(z,z)/40.);a+=vec4(texture(t,q+e*z).rgb*w,w);}o=vec4(a.rgb/a.a,1.);}`,
FIN=`uniform sampler2D tH,tB,tB2,tB3,tV;uniform vec4 uM;uniform vec3 uX;uniform vec2 uR;uniform float uT;
${BIC}
vec3 bx(sampler2D t,vec2 u){vec2 s=vec2(textureSize(t,0)),x=u*s-2.,i=floor(x),f=x-i,a=(i+.5+1./(2.-f))/s,b=(i+3.)/s,c=(i+4.5)/s,w=2.-f;return(w.y*(w.x*texture(t,a).rgb+2.*texture(t,vec2(b.x,a.y)).rgb+f.x*texture(t,vec2(c.x,a.y)).rgb)+2.*(w.x*texture(t,vec2(a.x,b.y)).rgb+2.*texture(t,b).rgb+f.x*texture(t,vec2(c.x,b.y)).rgb)+f.y*(w.x*texture(t,vec2(a.x,c.y)).rgb+2.*texture(t,vec2(b.x,c.y)).rgb+f.x*texture(t,c).rgb))/16.;}
vec3 tm(vec3 x){const float a=.62;return mix(x,a+(1.-a)*(1.-exp(-(x-a)/(1.-a))),step(a,x));}
void main(){vec2 z=q;vec4 h=texture(tH,z);vec3 c=h.rgb+bx(tV,z)*uM.y+(bic(tB,z)+bic(tB2,z)+bic(tB3,z))*2.*uM.x;vec2 w=(q-.5)*vec2(min(1.4,uR.x/uR.y),1.);float v=1.-uM.z*smoothstep(.35,1.05,length(w));c*=v;c=mix(c,vec3(LU(c)),uX.x);c=tm(max(c,0.)*uX.y);c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(ign(gl_FragCoord.xy+fract(uT)*61.)-.5)*(1.6/255.+uM.w);o=vec4(mix(c,vec3(.035,.03,.027),uX.z),1.);}`;
/* くり返せる雑音の画像 */
const NOI=`float h1(ivec2 p){uvec2 v=uvec2(p);v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return float(v.x)*(1./4294967296.);}
float vn(vec2 p,int r,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i%r+s),h1((i+ivec2(1,0))%r+s),f.x),mix(h1((i+ivec2(0,1))%r+s),h1((i+ivec2(1,1))%r+s),f.x),f.y);}
float fb(int s){float a=0.,w=.5;int r=8;for(int i=0;i<5;i++){a+=w*vn(q*float(r),r,s+i*57);r*=2;w*=.5;}return a*1.03;}void main(){o=vec4(fb(3),fb(911),fb(77),fb(405));}`;
const GLASS=`float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 u=q*vec2(1.,uA);vec3 c=vec3(0.);float e=1.;vec2 p=u*vec2(7.,7.),i=floor(p);vec2 f=fract(p);float A=9.,B=9.;vec2 id;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=i+g;vec2 r=g+vec2(h1(o),h1(o+9.))*.8+.1-f;float d=dot(r,r);if(d<A){B=A;A=d;id=o;}else if(d<B)B=d;}
 float k=h1(id+2.);vec2 m=vec2(abs(q.x-.5),0.);float cy=u.y;float R=1e3;for(int j=0;j<4;j++){float yy=(float(j)+.55)*uA/3.6;R=min(R,length(vec2(q.x-.5,cy-yy)));}
 vec3 b1=vec3(.05,.13,.62),b2=vec3(.10,.30,.85),r1=vec3(.72,.05,.05),y1=vec3(.95,.62,.12),g1=vec3(.06,.42,.18),w1=vec3(.92,.88,.74),v1=vec3(.38,.10,.45);
 c=k<.42?b1:k<.66?b2:k<.78?r1:k<.86?g1:k<.93?v1:w1;if(R<.27){float a=atan(q.x-.5,cy);c=k<.45?r1:k<.75?y1:k<.88?w1:b2;}if(abs(R-.27)<.022)c=y1;if(m.x>.44||q.y<.02)c=mod(floor(u.y*9.),2.)<1.?r1:w1;c*=.7+.6*h1(id+5.);
 e=smoothstep(.02,.055,sqrt(B)-sqrt(A));e*=smoothstep(.004,.012,abs(abs(q.x-.5)-.44))*smoothstep(.006,.014,abs(R-.295))*smoothstep(.006,.014,abs(R-.245));o=vec4(c*mix(.03,1.,e),1.);}`;
export const lerp=(a,b,t)=>a+(b-a)*t;
/* 部屋1つ分の表示 */
class RV{
  constructor(v,n){this.v=v;this.n=n;this.g=new T.Group;this.g.visible=false;this.pics={};this.door={};this.off=new T.Vector3;this.mats=[];this.rm={value:new T.Matrix4};this.mo={value:0};if(v.o.off)this.off.set(...v.o.off(n))}
  async load(step){const v=this.v,n=this.n,R=v.R;const [lj,im]=await Promise.all([v.light(),fetch(v.base+`r${n}.webp`).then(r=>{if(!r.ok)throw Error("光の画像がない");return r.blob()}).then(b=>createImageBitmap(b,{colorSpaceConversion:"none",premultiplyAlpha:"none"}))]);
    const r=this.r=make(n),L=this.L=lj[n],it=r.g.build();let q;do{q=it.next();if(!q.done&&step)await step()}while(!q.done);const by=q.value;if(r.g.W!==L.W||r.g.H!==L.H)console.warn("光の画像と部屋の形が合わない",n,r.g.W,r.g.H,L.W,L.H);
    const tL=new T.Texture(im);tL.flipY=false;tL.generateMipmaps=false;tL.minFilter=T.LinearFilter;tL.needsUpdate=true;this.tL=tL;const hf=L.H/(2*L.H+(L.H+1>>1));
    const a=v.high?256:128;this.cube=new T.WebGLCubeRenderTarget(a,{type:v.hf,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true});
    const S=r.sun,W=r.W/2,U=this.U={tL:{value:tL},tZ:{value:v.noise.texture},uL:{value:new T.Vector4(1,1,hf,0)},uE:{value:new T.Vector4(0,Math.log2(a)-1,1,0)},tE:{value:this.cube.texture},uB0:{value:new T.Vector3(-W,0,-r.L)},uB1:{value:new T.Vector3(W,r.H,0)},uPr:{value:new T.Vector3(0,Math.min(r.H*.42,3),-r.L/2)},uCam:{value:new T.Vector3},uFk:v.G.uFk,uT:v.G.uT,tCk:{value:null}};
    if(r.stain){this.ck=v.quad(GLASS.replace(/uA/g,r.stain.toFixed(3)),{},256,Math.round(256*r.stain),{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});U.tCk.value=this.ck.texture}
    const D={};if(S){D.SUN=1;this.shadow(by,r);if(r.stain)D.COOK=1}if(r.cau)D.CAU=1;
    const mk=(m,{u:ux,...o}={})=>{const M=MAT[m];if(!M)throw Error("素材 "+m);const [tA,tN]=v.mat(m,this),amp=(M.r||0)/1000,d={...D,...o};if(M.cau===0)delete d.CAU;return new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:HD+VX.replace("uniform mat3 uLR;",d.TURN?"uniform mat3 uLR;uniform vec3 uLP;":""),fragmentShader:HD+LT+ARCH,defines:d,uniforms:{...U,...(this.SU||{}),...(d.RFL?{...v.RU,uRM:this.rm}:{}),...(d.MIR?{...v.MU,uMo:this.mo}:{}),uCa:{value:r.cau||0},tA:{value:tA.texture},tN:{value:tN.texture},uK:{value:new T.Vector4(1/M.S[0],1/M.S[1],1,M.sp==null?1:M.sp)},uC:{value:new T.Vector4(1,1,1,M.ao==null?.5:M.ao)},...(ux||{})}})};
    for(const k in by){const b=by[k],G=new T.BufferGeometry;G.setAttribute("position",new T.BufferAttribute(b.pos,3));G.setAttribute("normal",new T.BufferAttribute(b.nor,4,true));G.setAttribute("tangent",new T.BufferAttribute(b.tan,4,true));G.setAttribute("uv",new T.BufferAttribute(b.uv,2));G.setAttribute("uv2",new T.BufferAttribute(b.lu,2,true));G.setIndex(new T.BufferAttribute(b.ix,1));let m;
      if(b.m==="pic"){const key=b.g.slice(2),w=r.works.find(w=>w.k===key),p=L.p[key]||[1,1,1,1,1,1];const u={tP:{value:v.blank},uG:{value:new T.Vector4(.93,1,0,0)},uZ:{value:new T.Vector4(w.w,w.h,v.flat(key)?.0:.9,v.flat(key)?0:1)},uH:{value:new T.Vector3}};m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:HD+VX.replace("uniform mat3 uLR;",""),fragmentShader:HD+LT+PIC,defines:{...D},uniforms:{...U,...(this.SU||{}),...u}});this.pics[key]={u,p,w,m}}
      else if(b.m.startsWith("pane")){const o={g:0,...(r.glass&&r.glass[b.m]||{})};m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:HD+VX.replace("uniform mat3 uLR;",""),fragmentShader:HD+LT.replace(/#ifdef SUN[\s\S]*?return uSC\*c\*v\*\.125;}\n#endif/,"uniform sampler2D tCk;")+PANE,defines:{GL:o.g,OUT:{sky:0,canal:1,garden:2,town:3,land:4}[r.out||"sky"]},uniforms:{...U,uW:{value:new T.Vector4(o.w||1.6,o.h||3,o.a||.12,o.b||.16)},uSD:{value:S?v3(S.d).normalize():new T.Vector3(0,1,0)},uO:{value:v3(o.c||[1,1,1]).multiplyScalar(o.i||1.35)},uDk:v.G.uDk}});this.panes=(this.panes||[]).concat(m)}
      else if(b.m==="mirror"){m=mk("mirror",{MIR:1})}
      else{const fl=b.m===r.fm&&!b.g;const dr=b.g&&b.g[0]==="D";m=mk(b.m,fl?{RFL:1}:dr?{TURN:1,u:this.turn(b.g,r)}:{})}
      const e=new T.Mesh(G,m);e.frustumCulled=false;e.matrixAutoUpdate=false;e.userData={m:b.m,g:b.g};
      if(b.g&&b.g[0]==="D"){const d=this.door[b.g];e.matrix=d.mx}this.g.add(e);this.mats.push(m);if(step)await step()}
    for(const e of this.g.children)e.matrixWorldNeedsUpdate=true;
    this.extra();if(v.o.plate)this.plates();return this}
  turn(id,r){let d=this.door[id];if(!d){const D=r.doors.find(D=>id.startsWith("D"+D.id)&&id.length===D.id.length+2),l=D.leaf.find(l=>l.g===id);d=this.door[id]={l,D,a:0,mx:new T.Matrix4,R:new T.Matrix3,P:new T.Vector3}}return{uLR:{value:d.R},uLP:{value:d.P}}}
  open(to,a){for(const k in this.door){const d=this.door[k];if(d.D.to!==to||Math.abs(d.a-a)<1e-4)continue;d.a=a;const q=d.l.s*a*Math.PI*.53,c=Math.cos(q),s=Math.sin(q),x=d.l.x,z=d.l.z;d.mx.set(c,0,s,x-c*x-s*z,0,1,0,0,-s,0,c,z+s*x-c*z,0,0,0,1);d.R.setFromMatrix4(d.mx);d.P.setFromMatrixPosition(d.mx);for(const e of this.g.children)if(e.userData.g===k)e.matrixWorldNeedsUpdate=true}}
  /* 太陽から見た「影の地図」を1枚作る */
  shadow(by,r){const v=this.v,d=v3(r.sun.d).normalize(),z=d.clone(),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const w of r.wins)for(const [i,j] of[[0,0],[1,0],[0,1],[1,1]]){const p=v3(w.o).addScaledVector(v3(w.u),i).addScaledVector(v3(w.v),j);b[0]=Math.min(b[0],p.dot(x));b[1]=Math.max(b[1],p.dot(x));b[2]=Math.min(b[2],p.dot(y));b[3]=Math.max(b[3],p.dot(y))}
    for(const X of[-r.W/2-1.5,r.W/2+1.5])for(const Y of[-.5,r.H+3])for(const Z of[1.5,-r.L-1.5]){const p=new T.Vector3(X,Y,Z).dot(z);b[4]=Math.min(b[4],p);b[5]=Math.max(b[5],p)}
    b[0]-=.1;b[1]+=.1;b[2]-=.1;b[3]+=.1;const W=b[1]-b[0],H=b[3]-b[2],D=b[5]-b[4],N=v.high?2048:1536,nx=W>H?N:Math.max(256,Math.round(N*W/H)),ny=W>H?Math.max(256,Math.round(N*H/W)):N;
    const m=new T.Matrix4().set(2*x.x/W,2*x.y/W,2*x.z/W,-(b[1]+b[0])/W,2*y.x/H,2*y.y/H,2*y.z/H,-(b[3]+b[2])/H,-2*z.x/D,-2*z.y/D,-2*z.z/D,(b[5]+b[4])/D,0,0,0,1);const sa=new T.Vector3(1/W,1/H,r.sun.soft||.05);
    const dt=new T.DepthTexture(nx,ny,T.UnsignedIntType);dt.compareFunction=T.LessEqualCompare;dt.minFilter=dt.magFilter=T.LinearFilter;const rt=this.sh=new T.WebGLRenderTarget(nx,ny,{depthTexture:dt,generateMipmaps:false});this.smx=m;
    this.SU={tSh:{value:dt},uSM:{value:m},uSD:{value:d},uSC:{value:new T.Vector3},uSA:{value:sa}}}
  drawShadow(){if(!this.sh)return;const v=this.v,R=v.R,s=new T.Scene,m=v.dep||(v.dep=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,vertexShader:"in vec3 position;uniform mat4 m;void main(){gl_Position=m*vec4(position,1.);}",fragmentShader:"precision highp float;out vec4 o;void main(){o=vec4(1.);}",uniforms:{m:{value:null}}}));m.uniforms.m.value=this.smx;for(const e of this.g.children)if(e.isMesh&&e.userData.m&&!e.userData.m.startsWith("pane")){const q=new T.Mesh(e.geometry,m);q.frustumCulled=false;s.add(q)}
    if(this.r.stain){const c=this.ckrt=new T.WebGLRenderTarget(1024,1024,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),p=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,vertexShader:"in vec3 position;in vec2 uv2;out vec2 l;uniform mat4 m;void main(){l=uv2;gl_Position=m*vec4(position,1.);}",fragmentShader:"precision highp float;in vec2 l;out vec4 o;uniform sampler2D t;void main(){o=vec4(texture(t,l).rgb,1.);}",uniforms:{m:{value:this.smx},t:{value:this.ck.texture}}}),z=new T.Scene;for(const e of this.g.children)if(e.userData.m&&e.userData.m.startsWith("pane")){const q=new T.Mesh(e.geometry,p);q.frustumCulled=false;z.add(q)}R.setRenderTarget(c);R.setClearColor(0,1);R.clear();R.render(z,v.cam0);p.dispose();
      for(const k of this.mats)if(k.defines.COOK&&k.uniforms.tCk)k.uniforms.tCk={value:c.texture}}
    R.setRenderTarget(this.sh);R.clear();R.render(s,v.cam0);R.setRenderTarget(null)}
  /* 明るさ。day・night は 0〜1 */
  expose(day,night){const L=this.L,r=this.r,e=r.expo||{},kd=(e.d||.40)/L.md,kn=(e.n||.34)/L.mn;const D=kd*day,Q=kn*night;(this.dq=this.dq||{value:new T.Vector2}).value.set(D,Q);this.U.uL.value.x=L.sd*D;this.U.uL.value.y=L.sn*Q;this.U.uE.value.z=.55*((e.d||.40)*day+(e.n||.34)*night)+.02;if(this.SU){const c=r.sun.c,i=(e.s||2.6)*day;this.SU.uSC.value.set(c[0]*i,c[1]*i,c[2]*i)}for(const k in this.pics){const p=this.pics[k];p.u.uH.value.set(p.p[0]*D+p.p[3]*Q,p.p[1]*D+p.p[4]*Q,p.p[2]*D+p.p[5]*Q)}this.dirty=true}
  /* 部屋の中央から見回した画像（金や大理石の映り込みに使う） */
  probe(){const v=this.v,U=this.U,c=this.cc||(this.cc=new T.CubeCamera(.05,80,this.cube));const s=v.scene,vis=v.rooms.map(r=>[r,r.g.visible]);for(const [r] of vis)r.g.visible=r===this;c.position.copy(U.uPr.value).add(this.off);const cam=U.uCam.value.clone();U.uCam.value.copy(U.uPr.value);U.uE.value.x=0;const mo=this.mo.value;this.mo.value=-1;for(const p of this.panes||[])p.uniforms.uO.value.multiplyScalar(2.2);for(const x of this.fx||[])x.visible=false;c.update(v.R,s);for(const x of this.fx||[])x.visible=true;for(const p of this.panes||[])p.uniforms.uO.value.multiplyScalar(1/2.2);U.uE.value.x=1;this.mo.value=mo;U.uCam.value.copy(cam);for(const [r,b] of vis)r.g.visible=b;this.dirty=false}
  extra(){const v=this.v,r=this.r;this.fx=[];const add=(g,m,o=5)=>{const e=new T.Mesh(g,m);e.frustumCulled=false;e.renderOrder=o;e.matrixAutoUpdate=false;this.g.add(e);this.fx.push(e);this.mats.push(m);return e},bl={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
    const qd=n=>{const g=new T.InstancedBufferGeometry;g.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=n;return g},CV="in vec3 position;in vec4 a;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uT;out vec2 q;out float s;";
    const F=[...r.flames.map(p=>[...p,.05]),...(r.fires||[]).flatMap(([x,y,z,w])=>[[-.34,0,.42],[-.12,.02,.62],[.1,.03,.7],[.3,0,.48],[.02,0,.4]].map(([a,b,k],i)=>[x+(i%2)*.04,y+b,z+a*w*1.2,w*k]))];if(F.length){const g=qd(F.length);g.setAttribute("a",new T.InstancedBufferAttribute(new Float32Array(F.flat()),4));add(g,new T.RawShaderMaterial({glslVersion:T.GLSL3,...bl,uniforms:{uT:v.G.uT,uI:v.G.uFl},vertexShader:HD+CV+"void main(){q=position.xy;s=fract(sin(dot(a.xz,vec2(12.9,78.2)))*43758.5);vec4 p=viewMatrix*modelMatrix*vec4(a.xyz,1.);float k=a.w*(a.w>.1?1.5:3.4);p.xy+=vec2(position.x*(a.w>.1?.8:1.),position.y+(a.w>.1?.45:.12))*k;p.z+=.03;gl_Position=projectionMatrix*p;s+=a.w>.1?10.:0.;}",fragmentShader:HD+"in vec2 q;in float s;out vec4 o;uniform float uT,uI;void main(){float big=step(9.,s),f=fract(s)*40.,t=uT*(big>.5?1.4:1.)+f,w=.05*sin(t*7.)+.03*sin(t*11.3+f);vec2 p=q*(big>.5?1.1:3.2);p.y+=.25;p.x+=w*(p.y+.4);if(big>.5)p.x+=.12*sin(p.y*5.-t*6.)*(p.y+.6);float h=.95+.08*sin(t*9.)+.05*sin(t*17.),y=(p.y+.35)/h;float r=.30*sqrt(max(0.,y))*exp(-y*1.15)*2.1*step(y,1.4);float d=abs(p.x)/max(r,1e-3);float b=y>0.&&y<1.3?smoothstep(1.,.35,d)*smoothstep(1.3,.75,y):0.;vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.86,.52),smoothstep(1.,.2,d))*b*(1.4+1.6*smoothstep(1.,0.,y))*2.;if(big>.5)c=mix(vec3(.9,.16,.02),vec3(1.,.55,.14),smoothstep(1.,.1,d)*smoothstep(1.2,.1,y))*b*.95;c+=vec3(.05,.08,.3)*b*smoothstep(.25,0.,y);float g=exp(-dot(q,q)*5.)*(1.-smoothstep(.8,1.,length(q)));c+=vec3(1.,.55,.22)*g*.10;o=vec4(c*uI,0.);}"}))}
    if(this.SU){const N=v.high?1100:500,g=qd(N),a=new Float32Array(N*4);let s=r.n*77+5;const rn=()=>(s=Math.imul(s^s>>>15,2246822507)+0x9E3779B9|0,((s^s>>>13)>>>0)/4294967296);for(let i=0;i<N*4;i++)a[i]=rn();g.setAttribute("a",new T.InstancedBufferAttribute(a,4));this.dust=add(g,new T.RawShaderMaterial({glslVersion:T.GLSL3,...bl,uniforms:{...this.SU,uT:v.G.uT,uB0:this.U.uB0,uB1:this.U.uB1,tCk:{value:this.ckrt&&this.ckrt.texture},uPx:v.G.uPx},vertexShader:HD+CV+"uniform sampler2DShadow tSh;uniform mat4 uSM;uniform vec3 uSC,uB0,uB1;uniform vec2 uPx;out vec3 c;void main(){q=position.xy;vec3 z=uB1-uB0;z.y=min(z.y,5.);vec3 p=uB0+z*fract(a.xyz+vec3(.004*uT+.02*sin(uT*.21+a.w*40.),-.0028*uT+.012*sin(uT*.3+a.x*30.),.003*uT*(a.w-.5)+.012*sin(uT*.17+a.y*50.)));vec4 s4=uSM*vec4(p,1.);vec3 u=s4.xyz*.5+.5;float l=any(greaterThan(abs(s4.xy),vec2(1.)))?0.:textureLod(tSh,vec3(u.xy,u.z-.0005),0.);s=1.;vec4 w=viewMatrix*modelMatrix*vec4(p,1.);float d=-w.z;c=uSC*l*(.55+.45*sin(uT*(.6+a.w)+a.x*60.))*smoothstep(.3,1.2,d)*smoothstep(16.,6.,d)*.9;float sz=(.0016+.0026*a.w*a.w);sz=max(sz,uPx.y*d*.75);c*=l>0.?1.:0.;w.xy+=position.xy*sz*(l>0.?1.:0.);gl_Position=projectionMatrix*w;}",fragmentShader:HD+"in vec2 q;in vec3 c;in float s;out vec4 o;void main(){float d=dot(q,q);o=vec4(c*exp(-d*3.)*(1.-smoothstep(.7,1.,d)),0.);}"}),6)}
    if(r.gems.length){const g=new T.InstancedBufferGeometry,o=new T.OctahedronGeometry(1,0);g.setAttribute("position",o.getAttribute("position"));g.setAttribute("normal",o.getAttribute("normal"));g.instanceCount=r.gems.length;g.setAttribute("a",new T.InstancedBufferAttribute(new Float32Array(r.gems.flat()),4));add(g,new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms:{...this.U,uFl:v.G.uFl},vertexShader:HD+"in vec3 position,normal;in vec4 a;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 P,N;flat out float s;void main(){s=fract(sin(dot(a.xyz,vec3(12.9,78.2,37.7)))*43758.5);float c=cos(s*6.3),n=sin(s*6.3);mat3 R=mat3(c,0.,-n,0.,1.,0.,n,0.,c);P=a.xyz+R*(position*vec3(.62,1.,.62))*a.w;N=R*normalize(normal*vec3(1.6,1.,1.6));gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(P,1.);}",fragmentShader:HD+"uniform samplerCube tE;uniform vec4 uE;uniform vec3 uCam,uPr,uB0,uB1;uniform float uT,uFl;in vec3 P,N;flat in float s;out vec4 o;vec3 env(vec3 p,vec3 r,float ro){vec3 i=1./(r+vec3(1e-5)),a=(uB1-p)*i,b=(uB0-p)*i,f=max(a,b);float d=min(min(f.x,f.y),f.z);return textureLod(tE,p+r*d-uPr,ro).rgb;}void main(){vec3 n=normalize(N),V=normalize(uCam-P),r=reflect(-V,n);float F=.08+.92*pow(1.-max(0.,dot(n,V)),4.);vec3 t=refract(-V,n,.62),c=env(P,r,1.)*F*1.3+env(P,t,2.)*.75*vec3(1.,.98,.94);float g=pow(max(0.,dot(r,normalize(vec3(sin(s*50.),.4+cos(s*31.),cos(s*70.))))),90.);vec3 h=.6+.4*cos(6.28*(s*3.+vec3(0.,.33,.67))+dot(n,V)*6.);o=vec4(c+g*h*7.*uFl,length(uCam-P));}"}),0)}}
  /* 名札。draw(c,作品の名,幅,高さ) で1枚ずつ描く。変わったら plate(名) で描き直す */
  plates(){const v=this.v,W=this.r.works,n=W.length,cw=512,ch=80,co=4,ro=Math.ceil(n/co),cv=document.createElement("canvas");cv.width=cw*co;cv.height=ch*ro;this.pcv=cv.getContext("2d");const t=this.pt=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8;
    const P=[],N=[],U=[],D=[],Q=[],I=[];W.forEach((w,i)=>{const on=w.f!=="mat"&&w.fw>.07,big=w.side==="C",ph=big?w.h*.03:Math.min(on?w.fw*.46:.05,.062,Math.max(.03,w.h*.055)),pw=Math.min(ph*6.4,w.w*.92),q=ph*6.4>pw?pw/6.4:ph,x0=on?w.fw*.5:w.fw+.018+q/2,dep=on?w.dep-.022:-.022,p=this.L.p[w.k]||[1,1,1,1,1,1];const c=[0,1,2].map(j=>w.C[j]-w.up[j]*(w.h/2+x0)+w.n[j]*dep),a=P.length/3,u=i%co,z=Math.floor(i/co);
      for(const [e,f] of[[-1,-1],[1,-1],[1,1],[-1,1]]){for(let j=0;j<3;j++){P.push(c[j]+w.r[j]*e*pw/2+w.up[j]*f*q/2);N.push(w.n[j]);D.push(p[j]);Q.push(p[j+3])}U.push((u+(e+1)/2)/co,(z+(1-f)/2)/ro)}I.push(a,a+1,a+2,a,a+2,a+3)});
    const g=new T.BufferGeometry;for(const [k,a,s] of[["position",P,3],["normal",N,3],["aD",D,3],["aQ",Q,3],["uv",U,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));g.setIndex(I);const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:HD+PLV,fragmentShader:HD+PLF,side:T.DoubleSide,uniforms:{...this.U,tP:{value:t},uDQ:this.dq=this.dq||{value:new T.Vector2}}}),e=new T.Mesh(g,m);e.frustumCulled=false;e.matrixAutoUpdate=false;this.g.add(e);this.mats.push(m);W.forEach(w=>this.plate(w.k))}
  plate(k){const i=this.r.works.findIndex(w=>w.k===k),c=this.pcv;if(i<0||!c)return;c.save();c.translate(i%4*512,Math.floor(i/4)*80);c.beginPath();c.rect(0,0,512,80);c.clip();this.v.o.plate(c,k,512,80);c.restore();this.pt.needsUpdate=true}
  free(){this.g.removeFromParent();this.pt?.dispose();for(const e of this.g.children)e.geometry.dispose();for(const m of this.mats)m.dispose();this.tL?.dispose();this.tL?.image?.close?.();this.cube?.dispose();this.sh?.depthTexture?.dispose();this.sh?.dispose();this.ck?.dispose();this.ckrt?.dispose();for(const k in this.pics)this.v.unpic(this.pics[k])}
}
export class View{
  constructor(cv,o){this.o=o;this.base=o.base||"museum/";this.high=o.high!==false;const R=this.R=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,powerPreference:"high-performance",stencil:false});R.autoClear=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.info.autoReset=false;const g=R.getContext();
    this.hf=g.getExtension("EXT_color_buffer_float")||g.getExtension("EXT_color_buffer_half_float")?T.HalfFloatType:T.UnsignedByteType;g.getExtension("OES_texture_float_linear");this.msaa=Math.min(4,R.capabilities.maxSamples||0);
    this.scene=new T.Scene;this.cam0=new T.Camera;this.rooms=[];this.mt={};this.pa=[];this.G={uT:{value:0},uFk:{value:new T.Vector3(1,1,1)},uFl:{value:1},uDk:{value:0},uPx:{value:new T.Vector2}};this.RU={tR:{value:null},tR1:{value:null},tR2:{value:null},uRl:{value:new T.Vector2(6,.05)}};
    this.MU={tM:{value:null},uMM:{value:new T.Matrix4}};this.fsm=new T.Mesh(fsTri,null);this.fsm.frustumCulled=false;this.noise=this.quad(NOI,{},256,256,{type:this.hf,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    this.blank=new T.DataTexture(new Uint8Array([60,50,42,255]),1,1);this.blank.needsUpdate=true;this.black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);this.black.needsUpdate=true;
    this.ps=[BR,RD,WD].map(f=>QU(f,{t:{value:null},e:{value:new T.Vector2}}));this.pf=QU(FIN,{tH:{value:null},tB:{value:null},tB2:{value:null},tB3:{value:null},tV:{value:null},uM:{value:new T.Vector4(.1,1,.32,.006)},uX:{value:new T.Vector3(0,1,0)},uR:{value:new T.Vector2},uT:this.G.uT});
    this.day=1;this.night=.55;this.scale=1;this.mc=new T.PerspectiveCamera;this.shafts=true;this.haze=1}
  light(){return this._l||(this._l=fetch(this.base+"light.json").then(r=>r.json()))}
  flat(k){return this.o.flat?this.o.flat(k):false}
  quad(f,u,w,h,o){const m=QU(f,u),t=new T.WebGLRenderTarget(w,h,{depthBuffer:false,...o});this.run(m,t);m.dispose();return t}
  run(m,t){this.fsm.material=m;this.R.setRenderTarget(t);this.R.render(this.fsm,this.cam0)}
  mat(n,r){const c=this.mt[n]||(this.mt[n]={t:lab(this.R,{...MAT[n],res:MAT[n].res||(this.high?512:384),k:[...(MAT[n].k||[]),0,0,0].slice(0,3).concat([MAT[n].S[0]/((MAT[n].r||.001)/1000)])}),u:new Set});c.u.add(r.n);return c.t}
  /* 絵の画像。使うときに読む */
  pic(r,k,img){const p=r.pics[k];if(!p||p.tex)return p;const t=p.tex=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=Math.min(8,this.R.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;p.u.tP.value=t;p.in=0;return p}
  unpic(p){p.tex?.dispose();p.tex=null;p.u.tP.value=this.blank;p.u.uG.value.w=0}
  async room(n,step){let r=this.rooms.find(r=>r.n===n);if(!r){r=new RV(this,n);this.rooms.push(r);r.ready=r.load(step).then(async()=>{this.scene.add(r.g);r.g.position.copy(r.off);r.expose(this.day,this.night);r.drawShadow();if(step)await step();if(this.dead)return r;r.probe();r.ok=true;return r}).catch(e=>{this.rooms=this.rooms.filter(q=>q!==r);r.free();throw e})}return r.ready}
  drop(n){const r=this.rooms.find(r=>r.n===n);if(!r)return;this.rooms=this.rooms.filter(q=>q!==r);r.free();for(const k in this.mt){const c=this.mt[k];c.u.delete(n);if(!c.u.size){c.t.forEach(t=>t.dispose());delete this.mt[k]}}}
  mood(day,night){this.day=day;this.night=night;this.G.uFl.value=Math.min(1,.55+night);this.G.uDk.value=1-day;for(const r of this.rooms)if(r.ok)r.expose(day,night)}
  size(w,h,dpr){const s=this.scale*dpr,W=Math.max(2,Math.round(w*s)),H=Math.max(2,Math.round(h*s));if(this.W===W&&this.H===H)return;this.W=W;this.H=H;this.R.setPixelRatio(1);this.R.setSize(W,H,false);for(const t of[this.hd,this.rf,this.r1,this.r2,this.mi,this.vo,this.b1,this.b2,this.b3])t?.dispose();const q=(w,h,k)=>new T.WebGLRenderTarget(Math.max(2,Math.round(w/k)),Math.max(2,Math.round(h/k)),o);const o={type:this.hf,depthBuffer:false};
    this.hd=new T.WebGLRenderTarget(W,H,{type:this.hf,samples:this.msaa});this.rf=new T.WebGLRenderTarget(Math.round(W*.5),Math.round(H*.5),{type:this.hf});this.r1=q(W,H,8);this.r2=q(W,H,32);this.RU.tR.value=this.rf.texture;this.RU.tR1.value=this.r1.texture;this.RU.tR2.value=this.r2.texture;this.mi=new T.WebGLRenderTarget(Math.round(W*.7),Math.round(H*.7),{type:this.hf});this.MU.tM.value=this.mi.texture;this.vo=q(W,H,this.high?2:3);this.b1=q(W,H,4);this.b2=q(W,H,16);this.b3=q(W,H,16)}
  /* ps[i] で a を b に写す */
  pass(i,a,b){const m=this.ps[i],u=m.uniforms;u.t.value=a.texture;u.e.value.set(1/a.width,1/a.height);this.run(m,b)}
  /* cur の部屋に立って、cam から見た1枚を描く */
  frame(cam,cur,t,fade=0){const R=this.R,G=this.G,S=this.scene;G.uT.value=t;const n=(a,b)=>Math.sin(t*a+b);G.uFk.value.x=1+.028*n(7.3,0)+.022*n(11.9,1)+.018*n(17.1,2.2);cam.updateMatrixWorld();G.uPx.value.set(this.W,2*Math.tan(cam.fov*Math.PI/360)/this.H);R.info.reset();
    for(const r of this.rooms)if(r.ok){r.U.uCam.value.copy(cam.position).sub(r.off);if(r.dirty&&r.g.visible)r.probe()}
    R.setClearColor(0x050403,1);
    // 床に映る部屋（床の下から見上げた画像）
    const m=this.mc,e=cam.matrixWorld.elements;if(cur.r.fm&&this.reflect!==false){m.position.set(cam.position.x,-cam.position.y,cam.position.z);const f=new T.Vector3(-e[8],e[9],-e[10]),u=new T.Vector3(e[4],-e[5],e[6]);m.up.copy(u);m.lookAt(m.position.clone().add(f));m.updateMatrixWorld();m.projectionMatrix.copy(cam.projectionMatrix);m.projectionMatrix.elements[8]*=-1;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      for(const r of this.rooms)if(r.ok){r.keep=r.U.uCam.value.clone();r.U.uCam.value.copy(m.position).sub(r.off);r.U.uE.value.x=0;if(r.dust)r.dust.visible=false}this.R.setRenderTarget(this.rf);R.clear();R.render(S,m);for(const r of this.rooms)if(r.ok){r.U.uCam.value.copy(r.keep);r.U.uE.value.x=1;if(r.dust)r.dust.visible=true}this.pass(1,this.rf,this.r1);this.pass(1,this.r1,this.r2);
      const pv=new T.Matrix4().multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);for(const r of this.rooms)if(r.ok)r.rm.value.copy(pv).multiply(new T.Matrix4().makeTranslation(r.off.x,r.off.y,r.off.z));this.RU.uRl.value.x=Math.log2(this.H*.5)*.72}else this.RU.uRl.value.x=-1;
    // 壁の鏡に映る部屋
    for(const r of this.rooms)r.mo.value=0;const mx=cur.r.mirror;if(mx!=null&&this.reflect!==false){const X=mx+cur.off.x;if(cam.position.x<X-.02&&-e[8]>-.75){m.position.set(2*X-cam.position.x,cam.position.y,cam.position.z);const f=new T.Vector3(e[8],-e[9],-e[10]);m.up.set(-e[4],e[5],e[6]);m.lookAt(m.position.clone().add(f));m.updateMatrixWorld();m.projectionMatrix.copy(cam.projectionMatrix);m.projectionMatrix.elements[8]*=-1;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      const rl=this.RU.uRl.value.x;this.RU.uRl.value.x=-1;for(const r of this.rooms)if(r.ok){r.keep=r.U.uCam.value.clone();r.U.uCam.value.copy(m.position).sub(r.off);if(r.dust)r.dust.visible=false}R.setRenderTarget(this.mi);R.clear();R.render(S,m);for(const r of this.rooms)if(r.ok){r.U.uCam.value.copy(r.keep);if(r.dust)r.dust.visible=true}this.RU.uRl.value.x=rl;
      this.MU.uMM.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse).multiply(new T.Matrix4().makeTranslation(cur.off.x,cur.off.y,cur.off.z));cur.mo.value=1}}
    R.setRenderTarget(this.hd);R.clear();R.render(S,cam);
    // 光の筋
    const F=this.pf.uniforms;if(this.shafts&&this.day>.05){R.setRenderTarget(this.vo);R.setClearColor(0,1);R.clear();for(const r of this.rooms)if(r.ok&&r.SU&&r.g.visible){if(!r.sm){r.sm=QU(SHAFT,{...r.SU,tH:{value:null},tZ:{value:this.noise.texture},uIV:{value:new T.Matrix4},uCam:r.U.uCam,uB0:r.U.uB0,uB1:r.U.uB1,uT:G.uT,uDn:{value:r.r.fog||.03},tCk:{value:r.ckrt&&r.ckrt.texture}},{ST:this.high?22:14,...(r.r.stain?{COOK:1}:{})});Object.assign(r.sm,{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});r.mats.push(r.sm)}const u=r.sm.uniforms;u.tH.value=this.hd.texture;const iv=u.uIV.value.copy(cam.matrixWorld);iv.elements[12]=iv.elements[13]=iv.elements[14]=0;iv.multiply(cam.projectionMatrixInverse);
      this.run(r.sm,this.vo)}F.tV.value=this.vo.texture}else F.tV.value=this.black;
    // にじみ
    this.pass(0,this.hd,this.b1);this.pass(1,this.b1,this.b2);this.pass(2,this.b2,this.b3);
    F.tH.value=this.hd.texture;F.tB.value=this.b1.texture;F.tB2.value=this.b2.texture;F.tB3.value=this.b3.texture;F.uR.value.set(this.W,this.H);F.uX.value.z=fade;F.uM.value.y=this.haze;this.run(this.pf,null)}
}
export {T};
