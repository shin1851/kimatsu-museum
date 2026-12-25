/* 素材。大理石や寄せ木、織物などの模様を GPU で描いて、くり返し使える画像にする（画像ファイルは使わない）。
   1つの素材から2枚作る： A＝色（平方根で保存）と粗さ、N＝細かい凹凸の向き・金属かどうか・くぼみ */
import * as T from "./three.module.min.js";
const LIB=`precision highp float;precision highp int;in vec2 q;out vec4 o;uniform vec3 a,b,c,d;uniform vec4 k;uniform float ps,px;
const float PI=3.14159265;
float h1(ivec2 p){uvec2 v=uvec2(p);v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return float(v.x)*(1./4294967296.);}
float vn(vec2 p,ivec2 r){vec2 g=floor(p),f=p-g;ivec2 i=ivec2(g);f=f*f*f*(f*(f*6.-15.)+10.);ivec2 m=r*64;i+=m;
 return mix(mix(h1(i%r),h1((i+ivec2(1,0))%r),f.x),mix(h1((i+ivec2(0,1))%r),h1((i+ivec2(1,1))%r),f.x),f.y);}
float fb(vec2 p,ivec2 r){float s=0.,w=.5;for(int i=0;i<6;i++){s+=w*vn(p,r);p=p*2.;r*=2;w*=.5;}return s*1.016;}
float fb(vec2 p,int r){return fb(p,ivec2(r));}
vec3 vo(vec2 p,int r){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float A=9.,B=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 c=(i+ivec2(x,y)+r*8)%r;vec2 e=vec2(x,y)+vec2(h1(c),h1(c+r*3+7))-f;float t=dot(e,e);if(t<A){B=A;A=t;id=h1(c+r*5+3);}else if(t<B)B=t;}return vec3(sqrt(A),sqrt(B),id);}
mat2 ro(float t){float s=sin(t),c=cos(t);return mat2(c,-s,s,c);}
float ss(float x,float y,float t){return smoothstep(x,y,t);}
float sat(float x){return clamp(x,0.,1.);}
struct M{vec3 c;float h,r,m;};
float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
vec3 mar(vec2 u,int r,vec3 A,vec3 B,vec3 C,float vein){ // 石の目
 vec2 p=u*float(r);vec2 w=vec2(fb(p+3.7,r),fb(p+vec2(8.3,1.2),r));float n=fb(p+2.2*w,r),t=1.-abs(2.*fb(p+1.7*w.yx+vec2(5.,2.),r)-1.),s=1.-abs(2.*fb(p*3.+2.6*w,r*3)-1.);
 vec3 x=mix(A,B,ss(.3,.72,n));x=mix(x,C,vein*pow(ss(.80,1.,t),1.6));return mix(x,mix(C,A,.3),vein*.45*pow(ss(.86,1.,s),2.));}
vec3 wd(vec2 u,ivec2 r,vec3 A,vec3 B,float s){ // 木目（xの向き）
 float g=fb(u*vec2(r)+s,r),f=fb(u*vec2(r.x*2,r.y*9)+s,ivec2(r.x*2,r.y*9)),l=.5+.5*sin((u.y*float(r.y)+g*2.4)*6.283);return mix(A,B,sat(.15+.42*l*g+.62*f));}
float petal(vec2 p,float an,float L,float w){p=ro(an)*p;float t=sat(p.y/L);return abs(p.x)-w*sqrt(max(0.,sin(PI*pow(t,.8))))*(p.y>0.&&p.y<L?1.:0.)+(p.y<0.||p.y>L?.02:0.);}
float orn(vec2 p){ // 左右対称の草花文。1＝柄
 p.x=abs(p.x);float d=9.;for(int i=0;i<5;i++){float t=float(i);d=min(d,petal(p-vec2(0.,-.02),-t*.42,.25-t*.018,.034));}
 for(int i=0;i<4;i++){float t=float(i);d=min(d,petal(p-vec2(0.,-.06),-PI+t*.5,.2-t*.02,.026));}
 d=min(d,el(p-vec2(0.,.0),vec2(.045,.06)));vec2 s=p-vec2(.15,-.21);float an=atan(s.y,s.x),l=length(s);d=min(d,max(abs(l-.055-.012*an)-.011,l-.1));d=min(d,length(p-vec2(.15,-.21))-.02);
 return d;}
float dam(vec2 u){vec2 p=u*vec2(2.,1.);vec2 A=vec2(fract(p.x)-.5,fract(p.y)-.5),B=vec2(fract(p.x+.5)-.5,fract(p.y+.5)-.5);A.x*=.5;B.x*=.5;float d=min(orn(A),orn(B));
 float X=fract(p.x)-.5,w=.25+.17*cos(2.*PI*p.y);float g=min(abs(abs(X)-w),1.);g=(g*.5-.012);float g2=(abs(abs(X)-w)*.5-.03);d=min(d,g);d=min(d,max(-(-g2),length(vec2(fract(p.y*8.)-.5,(abs(X)-w-.05)*4.))*.1-.028));return d;}
`;
const F={ // それぞれ M f(vec2 u) を定義する。a〜d＝色、k＝調整
terrazzo:`M f(vec2 u){float n=fb(u*4.,4);vec3 g=mix(a,b,n);M s=M(g,.5,.1+.1*n,0.);for(int l=0;l<4;l++){int z=l==0?22:l==1?40:l==2?76:130;vec3 v=vo(u*float(z)+float(l)*.37,z);float r=fract(v.z*7.3),e=ss(.08,.16,v.y-v.x)*step(l==0?.74:l==1?.62:.45,r);float p=fract(v.z*13.7);vec3 x=p<.34?c:p<.52?d:p<.80?mix(a,vec3(.86,.82,.74),.6):b*.72;x=mix(g,x,l==0?.62:l==1?.58:.5)*(.88+.24*fract(v.z*31.));s.c=mix(s.c,x,e);}return s;}`,
damask:`M f(vec2 u){float e=dam(u),m=ss(.003,-.003,e),l1=ss(.0042,.0012,abs(e+.013)),in2=ss(-.024,-.028,e),l2=ss(.0036,.001,abs(e+.036));vec2 p=u*vec2(2.,1.);vec2 z=vec2(abs(fract(p.x+(fract(p.y*1.)>.5?0.:0.))-.5)*.5,fract(p.y));float v=abs(fract((z.y+z.x*1.15)*26.)-.5),ve=ss(.34,.16,v)*in2;
 vec2 g=u*vec2(24.,12.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-.5;float d=ss(.13,.08,abs(c.x)+abs(c.y)*.8)*(1.-m)*ss(.02,.03,e);
 float w=.5+.5*sin(u.x*k.x*6.283)*sin(u.y*k.x*6.283),n=fb(u*8.,8),q=sat(m*.8-l1*.55-ve*.38-l2*.4+d*.35);return M(mix(a,b,q)*(.9+.2*n)*(.93+.12*w),.5+.14*q+.05*w,mix(.82,.42,m*(1.-.6*l1-.4*ve)),k.y*m);}`,
wood:`M f(vec2 u){float n=k.x,y=u.y*n,i=floor(y),e=h1(ivec2(int(i),3)),x=fract(u.x+e);vec3 t=wd(vec2(x,fract(y)*.25+e),ivec2(3,14),a,b,e*17.);float g=min(fract(y),1.-fract(y))/n,z=min(x,1.-x),s=ss(0.,.0022,g)*ss(0.,.0012,z);return M(t*(.82+.36*e)*mix(.3,1.,s),.5*s+.1*t.r,.42+.2*(1.-s),0.);}`,
panel:`M f(vec2 u){vec3 t=wd(u.yx,ivec2(3,14),a,b,2.);return M(t,.5+.12*t.r,k.x,0.);}`,
versailles:`M f(vec2 u){vec2 p=u,e=min(p,1.-p);float bd=min(e.x,e.y),B=.075;vec3 t;float s;if(bd<B){bool v=e.x<e.y;vec2 w=v?p.yx:p;t=wd(vec2(w.x,w.y*.25),ivec2(3,14),a,b,v?3.:7.);s=ss(0.,.004,bd)*ss(0.,.004,B-bd)*ss(0.,.004,abs(e.x-e.y));}
 else{vec2 z=(p-.5)/(1.-2.*B);vec2 r=vec2(z.x+z.y,z.x-z.y)*2.+8.;vec2 i=floor(r),f=fract(r);float W=.3;bool X=f.y<W,Y=f.x<W;bool ov=mod(i.x+i.y,2.)<1.;if(X&&Y){X=ov;Y=!ov;}float id=h1(ivec2(i)+(X?40:Y?80:0));if(X){t=wd(vec2(r.x*.25,f.y*.12+id),ivec2(3,14),a,b,id*9.);s=ss(0.,.03,min(f.y,W-f.y));}else if(Y){t=wd(vec2(r.y*.25,f.x*.12+id),ivec2(3,14),a,b,id*9.);s=ss(0.,.03,min(f.x,W-f.x));}else{vec2 g=(f-W)/(1.-W);vec2 w=ov?g:g.yx;t=wd(vec2(w.x*.3+id,w.y*.25),ivec2(3,14),a,b,id*9.);s=ss(0.,.05,min(min(g.x,1.-g.x),min(g.y,1.-g.y)));}t*=.8+.4*id;}
 return M(t*mix(.28,1.,s),.5*s+.08*t.r,.24+.25*(1.-s),0.);}`,
ashlar:`M f(vec2 u){vec2 p=u*vec2(k.x,k.y);float R=floor(p.y);p.x+=mod(R,2.)*.5;vec2 i=floor(p),g=fract(p);i.x=mod(i.x,k.x);float e=h1(ivec2(i)+9);vec2 w=min(g,1.-g)/vec2(k.x,k.y);float s=ss(0.,.0035,min(w.x,w.y)),n=fb(u*7.+e*3.,7),m=fb(u*40.,40);return M(mix(a,b,sat(n*1.1-.1+.35*(e-.5)))*(.9+.18*m)*mix(.5,1.,s),.6*s+.22*n+.14*m,.86,0.);}`,
plaster:`M f(vec2 u){float n=fb(u*4.,4),m=fb(u*26.,26),l=fb(u*vec2(9.,5.)+4.,ivec2(9,5));return M(mix(a,b,ss(.25,.75,n))*(.95+.1*m),.5+.12*l+k.x*m*.5,k.y,0.);}`,
marble:`M f(vec2 u){float n=fb(u*3.,3);return M(mar(u,int(k.x),a,b,c,k.y),.5,k.z+.06*n,0.);}`,
checker:`M f(vec2 u){vec2 p=k.y>.5?vec2(u.x+u.y,u.x-u.y+4.)*k.x:u*k.x*2.;vec2 i=floor(p),g=fract(p);bool w=mod(i.x+i.y,2.)<1.;vec2 j=mod(i,vec2(k.x*2.));float e=h1(ivec2(j)+5),s=ss(0.,.012,min(min(g.x,1.-g.x),min(g.y,1.-g.y)));vec2 v=fract(u*(1.)+vec2(e,e*3.7));vec3 t=w?mar(v,3,a,mix(a,b,.35),b,.7):mar(v,3,c,mix(c,d,.4),d,.8);return M(t*(.92+.16*e)*mix(.45,1.,s),.5*s,.10+.05*e+.3*(1.-s),0.);}`,
inlay:`M f(vec2 u){vec2 p=fract(u)-.5,z=abs(p);float D=length(p),sq=max(z.x,z.y),di=z.x+z.y;vec3 W=mar(u,3,vec3(.82,.79,.72),vec3(.7,.67,.62),vec3(.5,.47,.44),.5),R=mar(u+.2,5,a,a*.6,vec3(.6,.45,.4),.35),G=mar(u+.5,5,b,b*.55,vec3(.55,.62,.5),.5),Y=mar(u+.7,4,c,c*.72,vec3(.5,.3,.12),.5);
 vec3 t=G;float e=1.;
 #define ED(x) e=min(e,ss(0.,.0035,abs(x)))
 if(D<.2){t=R;ED(D-.2);}else if(D<.235){t=W;ED(D-.235);}else if(di<.47){t=Y;ED(di-.47);}else if(di<.505){t=W;}else if(sq<.44){t=G;ED(sq-.44);}else t=W;ED(D-.2);ED(D-.235);ED(di-.505);ED(sq-.44);ED(sq-.5);vec2 co=.5-z;if(length(co)<.1){t=R;ED(length(co)-.1);}
 return M(t*mix(.55,1.,e),.5*e,.1+.2*(1.-e),0.);}`,
lauren:`M f(vec2 u){vec2 p=fract(u)-.5,z=abs(p);if(z.y>z.x)z=z.yx;float D=length(p),d=abs(D-.36)-.028;d=min(d,abs(max(z.x,z.y)-.455)-.02);d=min(d,length(z-vec2(.36,.36))-.05);vec2 r=vec2(atan(p.y,p.x),D);float t=.5+.5*cos(r.x*8.);d=min(d,D-(.09+.17*pow(t,1.6)));d=max(d,-(abs(D-.105)-.012));d=min(d,max(abs(z.x-z.y)-.012,.26-D)+step(.36,D));float m=ss(.004,-.004,d),n=fb(u*9.,9),g=fb(u*50.,50);return M(mix(mix(a,a*.68,n),mix(b,b*.82,n),m)*(.9+.2*g),.5+.03*g,.32+.2*n,0.);}`,
tile:`M f(vec2 u){vec2 p=u*k.x,i=floor(p),g=fract(p);float e=h1(ivec2(i)),e2=h1(ivec2(i)+31),n=fb(u*12.+e*5.,12),m=fb(u*60.,60);vec2 w=min(g,1.-g);float s=ss(0.,.05,min(w.x,w.y)),r=ss(.02,.12,min(w.x,w.y));return M(mix(mix(a,b,e),c,.4*n*e2+.12*m)*(.82+.3*n)*mix(vec3(.46,.42,.36),vec3(1),s),.62*s+.1*r+.16*n,.5+.2*m,0.);}`,
azulejo:`M f(vec2 u){vec2 p=u*4.,g=fract(p),i=floor(p);vec2 z=abs(fract(p*.5)-.5)*2.;vec2 w=fract(p*.5)-.5;float D=length(w)*2.,A=atan(w.y,w.x),e=1e3;vec3 t=a;float s=.5+.5*cos(A*4.),st=D-(.34+.3*pow(s,2.));t=mix(t,b,ss(.02,0.,st));t=mix(t,c,ss(.02,0.,D-.2-.09*(1.-s)));t=mix(t,b,ss(.02,0.,D-.09));vec2 q2=1.-z;float E=length(q2);t=mix(t,b,ss(.02,0.,abs(E-.36)-.05));t=mix(t,c,ss(.02,0.,E-.18));t=mix(t,d,ss(.02,0.,abs(z.x-z.y)-.03)*step(.72,D)*step(.44,E));vec2 m=min(g,1.-g);float j=ss(0.,.03,min(m.x,m.y)),v=h1(ivec2(i)+3),n=fb(u*14.,14);return M(t*(.86+.2*v)*(.9+.2*n)*mix(.5,1.,j),.6*j+.05*n,.12+.1*n,0.);}`,
delft:`M f(vec2 u){vec2 p=u*4.,g=fract(p)-.5,i=floor(p);float e=h1(ivec2(i)+2),n=fb(u*16.,16);vec3 t=a*(.93+.1*e);vec2 z=.5-abs(g);float co=length(z-vec2(.07));t=mix(t,b,.85*ss(.012,0.,abs(co-.05)-.012));t=mix(t,b,.8*ss(.012,0.,length(z-vec2(.045))-.018));float D=1.;for(int j=0;j<6;j++){float f1=h1(ivec2(i)*7+j),f2=h1(ivec2(i)*11+j+5),f3=h1(ivec2(i)*5+j+9);D=min(D,el(ro(f3*6.)*(g-vec2(f1-.5,f2-.5)*.3),vec2(.03+.05*f3,.012+.03*f1)));}t=mix(t,mix(b,a,.35*n),.82*ss(.01,-.004,D));t=mix(t,b,.5*ss(.012,0.,abs(g.y+.2)-.006)*step(abs(g.x),.2));vec2 m=min(g+.5,.5-g);float J=ss(0.,.022,min(m.x,m.y));return M(t*mix(.62,1.,J),.6*J+.06*n,.1+.08*n,0.);}`,
leather:`M f(vec2 u){float e=dam(u),m=ss(.006,-.006,e),n=fb(u*10.,10),g=fb(u*60.,60),w=ss(.35,.75,n);vec3 G=mix(b,b*.5,w);return M(mix(a*(.7+.5*n),G,m),.35+.5*ss(.012,-.02,e)+.05*g,mix(.55,.3+.2*w,m),.92*m);}`,
gold:`M f(vec2 u){float n=fb(u*5.,5),g=fb(u*30.,30),w=ss(.62,.9,n);return M(mix(a,b,.55*w+.25*g),.5+.12*g,k.x+.16*w,1.-.25*w);}`,
carve:`M f(vec2 u){vec2 p=vec2(fract(u.x),u.y);p.x=abs(p.x-.5);float h=0.;for(int i=0;i<4;i++){float t=float(i);vec2 z=ro(-.35-t*.36)*(p-vec2(.0,.08+.02*t));float L=.62-.07*t,s=sat(z.y/L);float w=.11*sqrt(max(0.,sin(PI*pow(s,.75))));float e=1.-abs(z.x)/max(w,.001);h=max(h,(z.y>0.&&z.y<L?1.:0.)*sat(e*1.6)*(.75-.08*t)*(1.-.35*ss(.1,0.,abs(z.x)/max(w,.001))));}
 float ro1=length((p-vec2(.5,.5))*vec2(1.,1.));h=max(h,.8*sqrt(max(0.,1.-ro1*ro1/.026)));float n=fb(u*4.,4);h=mix(h,.55,ss(.06,0.,min(u.y,1.-u.y)));return M(mix(b,a,ss(.05,.5,h))*(.85+.3*n),h,k.x+.25*(1.-ss(0.,.4,h)),mix(k.z,k.y,ss(.05,.5,h)));}`,
ros:`M f(vec2 u){vec2 p=fract(u)-.5;float D=length(p),A=atan(p.y,p.x),h=0.;for(int i=0;i<2;i++){float t=float(i),n=i==0?8.:8.,s=abs(cos(A*n*.5+t*1.5708)),R=(i==0?.42:.25)*(.62+.38*pow(s,.7));float e=sat(1.-D/R);h=max(h,(i==0?.55:.8)*sqrt(sat(e*2.4))*(.72+.28*s));}h=max(h,sqrt(max(0.,1.-D*D/.0055)));vec2 z=.5-abs(p);float E=min(z.x,z.y);h=max(h,.5*ss(.012,0.,abs(E-.045)-.012));float n=fb(u*4.,4),w=ss(.04,.3,h);return M(mix(b,a,w)*(.86+.28*n),h,k.x+.3*(1.-w),mix(k.z,k.y,w));}`,
band:`M f(vec2 u){vec2 p=vec2(fract(u.x),u.y);float x=p.x-.5,W=.5+.2*sin(p.x*6.283),st=abs(p.y-W)-.022;float d=st;for(int i=0;i<6;i++){float t=(float(i)+.5)/6.,X=t-.5,Y=.5+.2*sin(t*6.283),g=mod(float(i),2.)<1.?1.:-1.;vec2 q=vec2(x-X,p.y-Y);q.x-=.0;d=min(d,petal(vec2(q.x,q.y*g),.55*g,.27,.05));d=min(d,length(q-vec2(-.03,g*.2))-.032);}d=min(d,min(p.y,1.-p.y)-.05);d=max(d,-(abs(min(p.y,1.-p.y)-.03)-.006));float w=ss(.008,-.006,d),n=fb(u*5.,5),g=fb(u*34.,34);return M(mix(a*(.75+.4*n),b*(.85+.3*g),w),.5+.12*w,mix(.72,k.x,w),k.y*w);}`,
rug:`M f(vec2 u){vec2 p=fract(u)-.5,z=abs(p);float r=length(p*vec2(1.,1.15)),A=atan(p.y,p.x),n=fb(u*30.,30),w=.5+.5*sin(u.y*6.283*90.);vec3 t=a;float st=z.x+z.y;t=mix(t,b,step(abs(st-.42),.045));t=mix(t,c,step(abs(st-.42),.012));t=mix(t,b,step(r,.24+.035*cos(A*8.)));t=mix(t,c,step(abs(r-.25-.035*cos(A*8.)),.012));t=mix(t,a*1.25,step(r,.14+.03*cos(A*8.+3.14)));t=mix(t,d,step(r,.055));vec2 q2=.5-z;float R=length(q2);t=mix(t,d,step(R,.13+.025*cos(atan(q2.y,q2.x)*8.)));t=mix(t,c,step(abs(R-.14-.025*cos(atan(q2.y,q2.x)*8.)),.010));t=mix(t,b,step(R,.07));vec2 g=fract(u*16.)-.5;t=mix(t,c,.7*step(abs(g.x)+abs(g.y),.16)*step(st,.36)*step(.29,r));return M(t*(.72+.4*n)*(.9+.1*w),.5+.2*n+.2*w,.95,0.);}`,
fresco:`M f(vec2 u){vec2 p=u*3.;vec2 w=vec2(fb(p+1.3,3),fb(p+vec2(5.2,2.7),3));float n=fb(p+1.9*w,3),m=fb(p*2.+2.*w+3.,6),g=fb(u*34.,34);float cl=ss(.42,.68,n),li=ss(.35,.75,m);vec3 t=mix(a,mix(d,b,li),cl);t=mix(t,c,.55*ss(.5,.72,w.x)*cl*(1.-li));return M(t*(.93+.12*g),.5+.1*g,.85,0.);}`,
fleur:`M f(vec2 u){vec2 p=u*4.;p.x+=mod(floor(p.y),2.)*.5;vec2 g=fract(p)-.5;g.x=abs(g.x);float e=petal(g-vec2(0.,-.12),0.,.42,.075);e=min(e,petal(g-vec2(.03,-.08),-.75,.27,.05));e=min(e,petal(g-vec2(0.,-.1),PI,.2,.05));e=min(e,max(abs(g.y+.09)-.02,g.x-.13));float m=ss(.012,-.004,e),n=fb(u*7.,7),f2=fb(u*40.,40);return M(mix(a*(.8+.35*n),b*(.8+.3*f2),m),.5+.06*m+.04*f2,mix(.7,.4,m),.8*m);}`,
};
const VS="in vec3 position;out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
const FM=`void main(){float e=1./px;M m=f(q);if(ps<.5){o=vec4(sqrt(clamp(m.c,0.,1.)),m.r);return;}float x=f(q+vec2(e,0.)).h-f(q-vec2(e,0.)).h,y=f(q+vec2(0.,e)).h-f(q-vec2(0.,e)).h;vec3 n=normalize(vec3(-x,-y,2.*e*k.w));o=vec4(n.xy*.5+.5,m.m,m.h);}`;
const tri=new T.BufferGeometry;tri.setAttribute("position",new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
export const fsTri=tri;
const lin=h=>{const c=new T.Color(h);return new T.Vector3(c.r,c.g,c.b)}; // "#rrggbb" を光の強さの値に直す
const progs={};
export function lab(R,s){ // s={f,a,b,c,d,k,res}
  const m=progs[s.f]||(progs[s.f]=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:LIB+F[s.f]+FM,depthTest:false,depthWrite:false,uniforms:{a:{value:0},b:{value:0},c:{value:0},d:{value:0},k:{value:new T.Vector4},ps:{value:0},px:{value:512}}}));
  const u=m.uniforms,z=s.res||512,me=new T.Mesh(tri,m),cam=new T.Camera,out=[];me.frustumCulled=false;
  for(const n of"abcd")u[n].value=lin(s[n]||"#808080");u.k.value.set(...(s.k||[1,0,0,.02]));u.px.value=z;
  for(const p of[0,1]){const t=new T.WebGLRenderTarget(z,z,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:8});u.ps.value=p;R.setRenderTarget(t);R.render(me,cam);out.push(t)}
  R.setRenderTarget(null);return out}
