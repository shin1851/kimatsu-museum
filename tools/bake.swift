// 光の事前計算。Mac の GPU（ハードウェアのレイトレーシング）で、壁や床の1マスごとに光の照り返しを追う。
// 使い方： bake <bake フォルダ> <部屋番号> [1マスあたりの本数=512]
// 出力： r<番号>.raw（RGB 8bit。上から 昼・夜・光の向き（左半分が昼、右半分が夜、縦横半分））と r<番号>.out.json（明るさの換算）
import Metal
import Foundation
let src = """
#include <metal_stdlib>
#include <metal_raytracing>
using namespace metal; using namespace raytracing;
struct Tx{ float i; packed_float3 p,n,t; float s; };
struct U{ float4 sunD,sunC,zen,hor,gnd; uint nw,nl,ns,K; uint pass,off,bounce,pad; };
struct Win{ float4 o,u,v,n,t; };
struct Lamp{ float4 p,c; };           // p.w 輪の半径
struct Spot{ float4 p,d,c; };         // p.w=c0 d.w=c1
struct Acc{ float4 day,night,dd,dn; };
inline float rnd(thread uint& s){ s=s*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; w=(w>>22u)^w; return float(w)*2.3283064e-10f; }
inline void basis(float3 n,thread float3& a,thread float3& b){ float s=n.z>=0.?1.:-1.,k=-1./(s+n.z),c=n.x*n.y*k; a=float3(1.+s*n.x*n.x*k,s*c,-s*n.x); b=float3(c,s+n.y*n.y*k,-n.y); }
inline float lum(float3 c){ return dot(c,float3(.3,.59,.11)); }
struct Sc{ primitive_acceleration_structure as; constant U& u; constant Win* w; constant Lamp* l; constant Spot* s; device const packed_float3* v; device const packed_uint3* f; device const uint* fm; constant float4* alb; };
inline bool blocked(float3 o,float3 d,float t,thread const Sc& c){ intersector<triangle_data> it; it.assume_geometry_type(geometry_type::triangle); it.force_opacity(forced_opacity::opaque); it.accept_any_intersection(true); return it.intersect(ray(o,d,1e-3,t),c.as).type!=intersection_type::none; }
// 窓から外へ出た光か（すき間から裏へ抜けたのでなければ true）
inline bool outside(float3 P,float3 e,thread const Sc& c){ for(uint i=0;i<c.u.nw;i++){ constant Win& w=c.w[i]; float den=dot(e,w.n.xyz); if(den<-1e-4){ float h=dot(w.o.xyz-P,w.n.xyz)/den; float3 q=P+e*h-w.o.xyz; float x=dot(q,w.u.xyz)/dot(w.u.xyz,w.u.xyz),y=dot(q,w.v.xyz)/dot(w.v.xyz,w.v.xyz); if(h>0&&x>-.05&&x<1.05&&y>-.05&&y<1.05)return true; } } return false; }
inline float3 sky(float3 d,constant U& u){ return d.y<0.? mix(u.hor.rgb*.6,u.gnd.rgb,min(1.f,-d.y*4.f)) : mix(u.hor.rgb,u.zen.rgb,pow(d.y,.5f)); }
// その点に直接とどく光（E/π）。昼＝窓の空、夜＝ろうそくと絵の照明
inline void direct(float3 P,float3 N,thread uint& s,thread const Sc& c,bool sun,thread float3& D,thread float3& Dd,thread float3& L,thread float3& Ld){
  D=0;L=0;Dd=0;Ld=0; float ws=0; int k=-1; float kw=0;
  for(uint i=0;i<c.u.nw;i++){ float3 m=c.w[i].o.xyz+.5*(c.w[i].u.xyz+c.w[i].v.xyz)-P; float d2=dot(m,m)+.5; float a=max(.03f,dot(-m,c.w[i].n.xyz)/sqrt(d2)); float w=c.w[i].t.w*a/d2; ws+=w; if(rnd(s)*ws<w){k=i;kw=w;} }
  if(k>=0){ constant Win& w=c.w[k]; float3 q=w.o.xyz+w.u.xyz*rnd(s)+w.v.xyz*rnd(s)-P; float d2=dot(q,q),d=sqrt(d2); float3 e=q/d; float a=dot(N,e),b=-dot(e,w.n.xyz);
    if(a>0&&b>0){ float g=min(a*b*w.t.w/(d2*M_PI_F),4.f)*ws/kw; float3 r=sky(e,c.u)*w.t.rgb*g; if(lum(r)>1e-6&&!blocked(P,e,d-2e-3,c)){ D+=r; Dd=e; } } }
  if(sun&&c.u.sunC.w>0){ float3 e=normalize(c.u.sunD.xyz+.012*(float3(rnd(s),rnd(s),rnd(s))-.5)); float a=dot(N,e); if(a>0&&!blocked(P,e,1e3,c)){ // どの窓を通ったかで色が変わる
      float3 t=0; for(uint i=0;i<c.u.nw;i++){ constant Win& w=c.w[i]; float den=dot(e,w.n.xyz); if(den<-1e-4){ float h=dot(w.o.xyz-P,w.n.xyz)/den; float3 q=P+e*h-w.o.xyz; float x=dot(q,w.u.xyz)/dot(w.u.xyz,w.u.xyz),y=dot(q,w.v.xyz)/dot(w.v.xyz,w.v.xyz); if(h>0&&x>0&&x<1&&y>0&&y<1){t=w.t.rgb;break;} } } D+=c.u.sunC.rgb*a/M_PI_F*t; } }
  // 灯りは、とどく量に比例して1つ選ぶ
  ws=0; int kk=-1; float3 kc=0,ke=0; float kd=0,ks=0;
  for(uint i=0;i<c.u.nl;i++){ float a=rnd(s)*6.2831853; float3 q=c.l[i].p.xyz+c.l[i].p.w*float3(cos(a),.12*(rnd(s)-.5),sin(a))-P; float d2=max(dot(q,q),.02f),d=sqrt(d2); float3 e=q/d; float b=dot(N,e); if(b>0){ float3 r=c.l[i].c.rgb*b/(d2*M_PI_F); float w=lum(r); ws+=w; if(rnd(s)*ws<w){kk=1;kc=r;ke=e;kd=d;ks=w;} } }
  for(uint i=0;i<c.u.ns;i++){ float3 q=c.s[i].p.xyz-P; float d2=dot(q,q),d=sqrt(d2); float3 e=q/d; float b=dot(N,e); if(b>0){ float f=smoothstep(c.s[i].d.w,c.s[i].p.w,-dot(e,c.s[i].d.xyz)); if(f>0){ float3 r=c.s[i].c.rgb*b*f/(d2*M_PI_F); float w=lum(r); ws+=w; if(rnd(s)*ws<w){kk=2;kc=r;ke=e;kd=d;ks=w;} } } }
  if(kk>0&&!blocked(P,ke,kd-(kk==1?.06f:1e-3f),c)){ L=min(kc*ws/ks,float3(40.)); Ld=ke; }
}
kernel void bake(primitive_acceleration_structure as [[buffer(0)]],constant U& u [[buffer(1)]],device const Tx* tx [[buffer(2)]],device Acc* ac [[buffer(3)]],constant Win* w [[buffer(4)]],constant Lamp* l [[buffer(5)]],constant Spot* sp [[buffer(6)]],device const packed_float3* v [[buffer(7)]],device const packed_uint3* f [[buffer(8)]],device const uint* fm [[buffer(9)]],constant float4* alb [[buffer(10)]],uint g [[thread_position_in_grid]]){
  uint i=g+u.off; Tx t=tx[i]; Sc c{as,u,w,l,sp,v,f,fm,alb}; float3 N=normalize(float3(t.n)),P=float3(t.p)+N*.003; uint s=i*7919u+u.pass*104729u+17u; rnd(s);rnd(s);
  Acc a=ac[i]; float3 A,B; basis(N,A,B); intersector<triangle_data> it; it.assume_geometry_type(geometry_type::triangle); it.force_opacity(forced_opacity::opaque);
  for(uint k=0;k<u.K;k++){ float3 D,Dd,L,Ld; direct(P,N,s,c,false,D,Dd,L,Ld); a.day.rgb+=D; a.night.rgb+=L; float x=lum(D),y=lum(L); a.dd+=float4(Dd*x,x); a.dn+=float4(Ld*y,y);
    float r1=(float(k)+rnd(s))/float(u.K),r2=rnd(s)*6.2831853,r=sqrt(r1); float3 d=normalize(A*r*cos(r2)+B*r*sin(r2)+N*sqrt(1.-r1)); float3 o=P,th=1,Sd=0,Sn=0; float3 d0=d;
    for(uint b=0;b<u.bounce;b++){ auto h=it.intersect(ray(o,d,1e-3,1e3),as); if(h.type==intersection_type::none){ if(b==0&&!outside(o,d,c))a.night.w+=1; break; } uint3 q=uint3(f[h.primitive_id]); float3 v0=v[q.x],v1=v[q.y],v2=v[q.z]; float3 n=normalize(cross(v1-v0,v2-v0)); if(dot(n,d)>0){ if(b==0)a.night.w+=1; break; }
      th*=alb[fm[h.primitive_id]].rgb; float3 p=o+d*h.distance+n*.002; direct(p,n,s,c,true,D,Dd,L,Ld); Sd+=th*D; Sn+=th*L; if(b>1){ float m=max(th.r,max(th.g,th.b)); if(rnd(s)>m)break; th/=m; }
      float3 a2,b2; basis(n,a2,b2); float e1=rnd(s),e2=rnd(s)*6.2831853,e=sqrt(e1); d=normalize(a2*e*cos(e2)+b2*e*sin(e2)+n*sqrt(1.-e1)); o=p; }
    Sd=min(Sd,float3(30.)); Sn=min(Sn,float3(30.)); a.day.rgb+=Sd; a.night.rgb+=Sn; x=lum(Sd);y=lum(Sn); a.dd+=float4(d0*x,x); a.dn+=float4(d0*y,y); a.day.w+=1; }
  ac[i]=a; }
"""
let dir=CommandLine.arguments[1],no=CommandLine.arguments[2],spp=CommandLine.arguments.count>3 ? Int(CommandLine.arguments[3])! : 512
let J=try! JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:"\(dir)/r\(no).json"))) as! [String:Any]
var bin=try! Data(contentsOf:URL(fileURLWithPath:"\(dir)/r\(no).bin"))
func I(_ k:String)->Int{(J[k] as! NSNumber).intValue}
func fl(_ a:Any?)->[Float]{(a as? [Any] ?? []).map{($0 as! NSNumber).floatValue}}
let W=I("W"),H=I("H"),nt=I("nt"),nv=I("nv"),nf=I("nf")
let dev=MTLCreateSystemDefaultDevice()!,que=dev.makeCommandQueue()!
let lib=try! dev.makeLibrary(source:src,options:nil),ps=try! dev.makeComputePipelineState(function:lib.makeFunction(name:"bake")!)
func buf(_ o:Int,_ n:Int)->MTLBuffer{bin.withUnsafeBytes{dev.makeBuffer(bytes:$0.baseAddress!+o,length:n,options:.storageModeShared)!}}
let bT=buf(0,nt*44),bV=buf(nt*44,nv*12),bF=buf(nt*44+nv*12,nf*12),bM=buf(nt*44+nv*12+nf*12,nf*4)
func bufF(_ a:[Float])->MTLBuffer{let b=a.isEmpty ? [Float](repeating:0,count:20):a;return dev.makeBuffer(bytes:b,length:b.count*4,options:.storageModeShared)!}
var alb:[Float]=[];for m in J["mats"] as! [[String:Any]]{let a=fl(m["a"]);alb+=[min(a[0],0.88),min(a[1],0.88),min(a[2],0.88),0]}
var wins:[Float]=[];let wj=J["wins"] as! [[String:Any]];for w in wj{let u=fl(w["u"]),v=fl(w["v"]),t=fl(w["t"]);let c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];let ar=sqrt(c[0]*c[0]+c[1]*c[1]+c[2]*c[2]);wins+=fl(w["o"])+[0]+u+[0]+v+[0]+fl(w["n"])+[0]+t+[ar]}
let ni=J["night"] as? [String:Any];let lc=fl(ni?["lamp"]).isEmpty ? [1.0,0.58,0.26]:fl(ni?["lamp"]),li=(ni?["i"] as? NSNumber)?.floatValue ?? 1
var lam:[Float]=[];let lj=J["lamps"] as! [[String:Any]];for l in lj{let k=(l["i"] as! NSNumber).floatValue*0.55*li;lam+=fl(l["p"])+[(l["r"] as! NSNumber).floatValue]+[lc[0]*k,lc[1]*k,lc[2]*k,0]}
let sc=fl(ni?["spot"]).isEmpty ? [1.0,0.86,0.68]:fl(ni?["spot"])
var spo:[Float]=[];let sj=J["spots"] as! [[String:Any]];for s in sj{let l=(s["l"] as! NSNumber).floatValue,cs=(s["cs"] as! NSNumber).floatValue,k=Float.pi*l*l/max(cs,0.3)*1.0;spo+=fl(s["p"])+[(s["c0"] as! NSNumber).floatValue]+fl(s["d"])+[(s["c1"] as! NSNumber).floatValue]+[sc[0]*k,sc[1]*k,sc[2]*k,0]}
let bA=bufF(alb),bW=bufF(wins),bL=bufF(lam),bS=bufF(spo)
let ge=MTLAccelerationStructureTriangleGeometryDescriptor();ge.vertexBuffer=bV;ge.vertexStride=12;ge.vertexFormat = .float3;ge.indexBuffer=bF;ge.indexType = .uint32;ge.triangleCount=nf;ge.opaque=true
let ad=MTLPrimitiveAccelerationStructureDescriptor();ad.geometryDescriptors=[ge];let sz=dev.accelerationStructureSizes(descriptor:ad),acc=dev.makeAccelerationStructure(size:sz.accelerationStructureSize)!
do{let cb=que.makeCommandBuffer()!,e=cb.makeAccelerationStructureCommandEncoder()!;e.build(accelerationStructure:acc,descriptor:ad,scratchBuffer:dev.makeBuffer(length:max(64,sz.buildScratchBufferSize),options:.storageModePrivate)!,scratchBufferOffset:0);e.endEncoding();cb.commit();cb.waitUntilCompleted()}
let bO=dev.makeBuffer(length:nt*64,options:.storageModeShared)!;memset(bO.contents(),0,nt*64)
struct U{var sunD=SIMD4<Float>(),sunC=SIMD4<Float>(),zen=SIMD4<Float>(),hor=SIMD4<Float>(),gnd=SIMD4<Float>();var nw:UInt32=0,nl:UInt32=0,ns:UInt32=0,K:UInt32=0,pass:UInt32=0,off:UInt32=0,bounce:UInt32=5,pad:UInt32=0}
var u=U();let sk=J["sky"] as? [String:Any]
func v4(_ a:[Float],_ w:Float=0)->SIMD4<Float>{SIMD4(a[0],a[1],a[2],w)}
u.zen=v4(fl(sk?["zen"]).isEmpty ? [0.55,0.78,1.18]:fl(sk?["zen"]));u.hor=v4(fl(sk?["hor"]).isEmpty ? [1.15,1.12,1.05]:fl(sk?["hor"]));u.gnd=v4(fl(sk?["gnd"]).isEmpty ? [0.42,0.39,0.33]:fl(sk?["gnd"]))
if let s=J["sun"] as? [String:Any]{let d=fl(s["d"]),l=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),c=fl(s["c"]),k=(s["i"] as? NSNumber)?.floatValue ?? 16;u.sunD=SIMD4(d[0]/l,d[1]/l,d[2]/l,0);u.sunC=SIMD4(c[0]*k,c[1]*k,c[2]*k,1)}
u.nw=UInt32(wj.count);u.nl=UInt32(lj.count);u.ns=UInt32(sj.count);u.K=16
let t0=Date(),chunk=1<<17;var p=0
while p*16<spp{var o=0;let cb=que.makeCommandBuffer()!;while o<nt{u.pass=UInt32(p);u.off=UInt32(o);let e=cb.makeComputeCommandEncoder()!;e.setComputePipelineState(ps);e.setAccelerationStructure(acc,bufferIndex:0);e.setBytes(&u,length:MemoryLayout<U>.stride,index:1);for (i,b) in [bT,bO,bW,bL,bS,bV,bF,bM,bA].enumerated(){e.setBuffer(b,offset:0,index:i+2)};e.useResource(acc,usage:.read)
    e.dispatchThreads(MTLSize(width:min(chunk,nt-o),height:1,depth:1),threadsPerThreadgroup:MTLSize(width:min(64,ps.maxTotalThreadsPerThreadgroup),height:1,depth:1));e.endEncoding();o+=chunk};cb.commit();cb.waitUntilCompleted();if let er=cb.error{print("GPU エラー",er);exit(1)};p+=1}
// ---- 画像にまとめる ----
let O=bO.contents().bindMemory(to:Float.self,capacity:nt*16),TX=bT.contents().bindMemory(to:Float.self,capacity:nt*11),N=W*H
var day=[Float](repeating:0,count:N*3),nig=day,dd=[Float](repeating:0,count:N*2),dn=dd,ok=[UInt8](repeating:0,count:N),bad=0
for i in 0..<nt{let k=Int(TX[i*11]),a=i*16,n=max(1,O[a+3]);if O[a+7]/n>0.3{bad+=1;continue};ok[k]=1
  for c in 0..<3{day[k*3+c]=O[a+c]/n;nig[k*3+c]=O[a+4+c]/n}
  let nn=SIMD3(TX[i*11+4],TX[i*11+5],TX[i*11+6]),t=SIMD3(TX[i*11+7],TX[i*11+8],TX[i*11+9]),s=TX[i*11+10],b=SIMD3(nn.y*t.z-nn.z*t.y,nn.z*t.x-nn.x*t.z,nn.x*t.y-nn.y*t.x)*s
  for (q,w) in [(8,0),(12,1)]{let m=max(1e-9,O[a+q+3]),d=SIMD3(O[a+q],O[a+q+1],O[a+q+2])/m,x=(d*t).sum(),y=(d*b).sum();if w==0{dd[k*2]=x;dd[k*2+1]=y}else{dn[k*2]=x;dn[k*2+1]=y}}}
// 物の裏にかくれたマスは、まわりのマスでうめる
let ch=J["charts"] as! [[NSNumber]]
for c in ch{let x0=c[0].intValue+1,y0=c[1].intValue+1,w=c[2].intValue,h=c[3].intValue
  for _ in 0..<80{var add:[(Int,Int)]=[];for y in y0..<y0+h{for x in x0..<x0+w where ok[y*W+x]==0{for (dx,dy) in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)]{let X=x+dx,Y=y+dy;if X>=x0&&X<x0+w&&Y>=y0&&Y<y0+h&&ok[Y*W+X]==1{add.append((y*W+x,Y*W+X));break}}}}
    if add.isEmpty{break};for (a,b) in add{for q in 0..<3{day[a*3+q]=day[b*3+q];nig[a*3+q]=nig[b*3+q]};for q in 0..<2{dd[a*2+q]=dd[b*2+q];dn[a*2+q]=dn[b*2+q]}};for (a,_) in add{ok[a]=1}}
  // せまいすき間の奥が真っ黒にならないように、同じ面の中央の明るさの3割を下限にする
  if w*h>30{for q in 0..<2{var l:[Float]=[];for y in y0..<y0+h{for x in x0..<x0+w{let k=(y*W+x)*3;l.append(q==0 ? 0.3*day[k]+0.59*day[k+1]+0.11*day[k+2]:0.3*nig[k]+0.59*nig[k+1]+0.11*nig[k+2])}};l.sort();let m=l[l.count/2]*0.3;if m>0{for y in y0..<y0+h{for x in x0..<x0+w{let k=(y*W+x)*3;for c in 0..<3{if q==0{day[k+c]=max(day[k+c],m)}else{nig[k+c]=max(nig[k+c],m)}}}}}}}
  if w*h>60{var D=day,Q=nig;for step in [1,2]{D=day;Q=nig;for y in y0..<y0+h{for x in x0..<x0+w{let k=y*W+x;for pass in 0..<2{func g(_ i:Int,_ c:Int)->Float{pass==0 ? D[i*3+c]:Q[i*3+c]};let l0=0.3*g(k,0)+0.59*g(k,1)+0.11*g(k,2);var s=[Float](repeating:0,count:4);for dy in -2...2{for dx in -2...2{let X=x+dx*step,Y=y+dy*step;if X<x0||Y<y0||X>=x0+w||Y>=y0+h{continue};let i=Y*W+X,l=0.3*g(i,0)+0.59*g(i,1)+0.11*g(i,2),r=(l-l0)/(0.10*l0+0.004),f=exp(-r*r)*exp(-Float(dx*dx+dy*dy)*0.28);for c in 0..<3{s[c]+=f*g(i,c)};s[3]+=f}};for c in 0..<3{if pass==0{day[k*3+c]=s[c]/s[3]}else{nig[k*3+c]=s[c]/s[3]}}}}}}}
  for y in y0-1...y0+h{for x in x0-1...x0+w where x<x0||y<y0||x>=x0+w||y>=y0+h{if x>=W||y>=H{continue};let a=y*W+x,b=min(max(y,y0),y0+h-1)*W+min(max(x,x0),x0+w-1);for q in 0..<3{day[a*3+q]=day[b*3+q];nig[a*3+q]=nig[b*3+q]};for q in 0..<2{dd[a*2+q]=dd[b*2+q];dn[a*2+q]=dn[b*2+q]}}}}
func scale(_ a:[Float])->(Float,Float){var v:[Float]=[],m:Float=0,n:Float=0;for i in 0..<N where ok[i]==1{let q=max(a[i*3],a[i*3+1],a[i*3+2]);v.append(q);m+=0.3*a[i*3]+0.59*a[i*3+1]+0.11*a[i*3+2];n+=1};v.sort();return(v.isEmpty ? 1:max(0.02,v[Int(Float(v.count-1)*0.997)]),m/max(1,n))}
let (sd,md)=scale(day),(sn,mn)=scale(nig),h2=(H+1)/2
var out=[UInt8](repeating:0,count:W*(2*H+h2)*3);func e8(_ x:Float,_ s:Float)->UInt8{UInt8(max(0,min(255,(max(0,x/s)).squareRoot()*255+0.5)))}
for i in 0..<N*3{out[i]=e8(day[i],sd);out[N*3+i]=e8(nig[i],sn)}
for y in 0..<h2{for x in 0..<W/2{for (q,a) in [dd,dn].enumerated(){var s=[Float](repeating:0,count:2);for (dx,dy) in [(0,0),(1,0),(0,1),(1,1)]{let k=(min(H-1,y*2+dy)*W+x*2+dx)*2;s[0]+=a[k]/4;s[1]+=a[k+1]/4};let o=((2*H+y)*W+x+q*W/2)*3;out[o]=UInt8(max(0,min(255,s[0]*127+128)));out[o+1]=UInt8(max(0,min(255,s[1]*127+128)));out[o+2]=128}}}
var tg:[String:[Float]]=[:];for t in J["tags"] as! [[Any]]{let x0=(t[1] as! NSNumber).intValue+1,y0=(t[2] as! NSNumber).intValue+1,w=(t[3] as! NSNumber).intValue,h=(t[4] as! NSNumber).intValue;var a:[Float]=[0,0,0,0,0,0];for y in y0..<y0+h{for x in x0..<x0+w{for q in 0..<3{a[q]+=day[(y*W+x)*3+q];a[q+3]+=nig[(y*W+x)*3+q]}}};tg[t[0] as! String]=a.map{($0/Float(w*h)*10000).rounded()/10000}}
try! Data(out).write(to:URL(fileURLWithPath:"\(dir)/r\(no).raw"))
let js:[String:Any]=["W":W,"H":H,"sd":sd,"sn":sn,"md":md,"mn":mn,"p":tg];try! JSONSerialization.data(withJSONObject:js,options:[.sortedKeys]).write(to:URL(fileURLWithPath:"\(dir)/r\(no).out.json"))
print("部屋\(no) \(W)x\(H) 点\(nt) 面\(nf) 裏\(bad) 昼max\(sd) 平均\(md) 夜max\(sn) 平均\(mn) \(String(format:"%.1f",-t0.timeIntervalSinceNow))秒")
