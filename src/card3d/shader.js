export const SPOT = [.846, .464, .092], AT = `vec2(${SPOT[0]},${SPOT[1]})`;
export const FACE = [.1475, .1465, .0825];
export const VERT = `#version 300 es
layout(location=0) in vec3 a;layout(location=1) in vec3 b;uniform mat4 M,P;out vec3 p,n,w;
void main(){p=a;n=b;w=(M*vec4(a,1.)).xyz;gl_Position=P*vec4(w,1.);}`;

export const CARD = `#version 300 es
precision highp float;
in vec3 p,n,w;out vec4 o;
uniform mat4 M;uniform vec3 eye;uniform sampler2D ink,grain,face;uniform float pic;uniform int side;
uniform vec3 A[4],B[4],pen,rim,hot;uniform float am[5],bm[5],gm[2];uniform vec4 mat,fx;
uniform vec4 wave;
uniform vec2 life;
uniform float seam,amb;
const float S[5]=float[5](.070,.053,.038,.0245,.0115);
float gauge(vec2 q,out vec2 dir){
  float s=q.x<0.?-1.:1.;vec2 a=vec2(q.x*s,q.y);
  vec4 t=max(vec4(-a.y/8.2,(.7724*a.x-.6351*a.y)/9.706,(.7516*a.x+.6595*a.y)/7.27,(-.7516*a.x+.6595*a.y)/7.27),0.);
  float m=max(max(t.x,t.y),max(t.z,t.w))+1e-6;t/=m;vec4 u=t*t;u*=u;vec4 v=u*u*u;float k=dot(v,vec4(1.)),r=pow(k,1./12.);
  vec4 d=v/max(t,1e-3);dir=(d.x*vec2(0.,-1.)/8.2+d.y*vec2(.7724,-.6351)/9.706+d.z*vec2(.7516,.6595)/7.27+d.w*vec2(-.7516,.6595)/7.27)*r/k;dir.x*=s;return m*r;}
vec4 studio(vec3 r,float rough,float brush){
  vec2 q=w.xy+3.1*vec2(atan(r.x,max(r.z,1e-3)),r.y/length(r.xz));float s=rough*.95,e=clamp(s,.014,.5),u=(q.x-.62*q.y+.30)/1.42,k=floor(u),v=u-k;
  float a=mix(v*v*(1.-smoothstep(1.-e,1.,v)),.31,clamp(s*1.35-.05,0.,1.))*(.72+.28*cos(k*2.1))*smoothstep(-1.5,.9,q.y)*smoothstep(6.5,3.6,abs(q.x))*smoothstep(.0,.3,r.z);
  float b=.03+rough*1.1;vec3 z=smoothstep(vec3(-b),vec3(b),vec3(.17,.9,.6)-abs(vec3(q.x-2.15,q.x+4.7,q.y+2.0+brush*.4)));z.xy*=smoothstep(2.4,1.2,abs(q.y));
  return vec4(a,z.x,z.y,z.z*smoothstep(3.6,1.8,abs(q.x)));}
vec3 sky(vec3 r){return mix(vec3(.26,.31,.42),vec3(.66,.72,.82),smoothstep(-.5,.75,r.y))*mix(1.25,.72,smoothstep(.55,1.,r.z));}
float rr(vec2 q,vec2 h,float r){q=abs(q)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 tone(vec3 c){vec3 h=max(c-.72,0.);return min(c,.72)+.28*(1.-exp(-h/.28));}
void main(){
  mat3 R=mat3(M);vec3 V=normalize(eye-w),N,N2,base,em=vec3(0.);vec2 t=vec2(0.),dirt=vec2(0.);float rough=mat.y,metal=mat.x,coat=mat.z,pol=0.,print=0.,strip=0.,plate=0.,cell=0.,g=1.,deepest=0.,warm=mat.w;
  if(side==2){
    N=N2=normalize(R*n);base=rim;rough=.16;metal=1.;coat=0.;
    em=hot*seam*2.2*exp(-abs(p.z-wave.w)/.007);
  }else{
    float f=side==1?-1.:1.;vec2 d=vec2(.5+p.x*f,.309-p.y),q=d-(side==1?${AT}:vec2(.842,.424)),dir;
    g=gauge(q,dir);float len=length(dir),px=fwidth(g)*.75,one=px/len;vec2 out2=dir/len;
    float in1=wave.x>0.?smoothstep(-px-.0006,px+.0006,wave.x-g):0.;
    vec3 ca=mix(A[0],A[1],clamp(d.y*1.35+d.x*.25-.15,0.,1.)),cb=mix(B[0],B[1],clamp(d.y*1.35+d.x*.25-.15,0.,1.));
    float W=max(.0056,one*2.),amp=.0056/W,deep=0.,odd=0.,ka=0.,kb=0.;
    for(int i=0;i<(side==1?4:5);i++){float e=S[i]-g,m=smoothstep(-px,px,e),x=e/len/W;
      float gy=clamp(.5+q.y/(S[i]*20.),0.,1.);
      ca=mix(ca,mix(A[2],A[3],gy),m*am[i]);cb=mix(cb,mix(B[2],B[3],gy),m*bm[i]);
      t+=out2*(smoothstep(0.,.3,x)*(1.-smoothstep(.6,1.,x)))*amp*.52;ka=mix(ka,1.,m*am[i]);kb=mix(kb,1.,m*bm[i]);deep+=m;odd=mix(odd,1.-float(i%2),m);}
    deepest=deep;float core=side==1?0.:smoothstep(-px,px,S[4]-g),table=smoothstep(-px*2.,px*2.,S[4]*.52-g);
    t+=out2*(deep*.014+core*(1.-table)*.17);
    pol=mix(deep/5.,odd,step(.9,fx.w));
    base=mix(ca,cb,in1);float gold=mix(ka*gm[0],kb*gm[1],in1);metal=mix(metal,1.,gold);warm=max(mat.w,gold);rough=mix(rough,.24,gold);
    if(wave.x>0.&&wave.y>0.){float far=(wave.x-g)/len;em+=hot*wave.y*(exp(-far*far/.00003)*3.2+(far>0.?exp(-far/.07)*.42+length(t)*exp(-far/.16)*2.6:0.));}
    vec2 uv=vec2(d.x,d.y/.618),st=vec2(.0018,0.);vec4 tx=texture(ink,uv);float cut=mix(.2,.5,clamp(fwidth(d.x)*float(textureSize(ink,0).x)*.5-.3,0.,1.));print=smoothstep(.5-cut,.5+cut,tx.r);
    vec2 h=vec2(texture(ink,uv+st).g-texture(ink,uv-st).g,texture(ink,uv+st.yx*1.618).g-texture(ink,uv-st.yx*1.618).g);
    t-=h*.40;
    vec3 gr=texture(grain,d*vec2(4.2)).rgb-.5;float line=texture(grain,d*vec2(.55,3.4)+vec2(.3,.1)).g-.5;
    float bare=1.-print;dirt=gr.xz*fx.x*.06*bare*(1.-gold);dirt.y+=line*warm*.05*bare;base*=1.+line*warm*.16*bare;
    if(side==0){float e=rr(d-vec2(.1475,.1465),vec2(.0825),.0412),m=smoothstep(one,-one,e),b=smoothstep(-.0055-one,-.004,e)*smoothstep(one,-one,e);base=mix(base,mix(base,mix(A[2],B[2],in1),.42),m);t*=1.-m;t-=normalize(d-vec2(.1475,.1465)+1e-5)*b*.38;pol=mix(pol,.8,m);
      vec3 fc=texture(face,(d-vec2(.1475,.1465))/.165+.5).rgb;plate=m*pic;base=mix(base,fc*(fc*(fc*.305306+.682171)+.012523),plate);print*=1.-plate;metal*=1.-plate;rough=mix(rough,.3,plate);coat=mix(coat,.3,plate);dirt*=1.-plate;}
    else{strip=smoothstep(-one,one,min(d.y-.064,.17-d.y));plate=smoothstep(one,-one,rr(d-${AT},vec2(${SPOT[2]}),.028));cell=smoothstep(.3,.7,tx.b)*plate;
      t*=(1.-strip)*(1.-plate);dirt*=(1.-strip)*(1.-plate);print*=1.-plate;}
    base=mix(base,pen,print);metal*=1.-print;rough=mix(rough,.34,print*.8);
    rough=mix(rough,rough*(1.-fx.w*.85),pol*(1.-print));coat=mix(coat,1.,max(print*.5,fx.w*step(.9,fx.w)*smoothstep(.0,.5,pol)));
    if(side==1){base=mix(base,vec3(.012,.013,.017)+line*.006,strip);rough=mix(rough,.22,strip);metal*=1.-strip;coat=mix(coat,.8,strip);
      base=mix(base,mix(vec3(.93,.95,.98),vec3(.008,.014,.035),cell),plate);metal*=1.-plate;rough=mix(rough,.6,plate);coat*=1.-plate;}
    N2=normalize(R*vec3(t.x*f*.7,-t.y*.7,f));t+=dirt;N=normalize(R*vec3(t.x*f,-t.y,f));
  }
  float curve=min(length(fwidth(N2))*1.3,.9);rough=min(rough+curve*.6,1.);
  vec3 r=reflect(-V,N);float nv=max(dot(N,V),0.),fr=pow(1.-nv,5.);
  vec4 l=studio(r,rough,warm*(side==2?0.:.5));
  vec3 sk=sky(r)*amb;sk=mix(sk,dot(sk,vec3(.33))*vec3(1.12,1.,.84)*1.12,warm);vec3 wide=sk+mix(vec3(1.,.985,.96),vec3(1.06,.90,.74),warm)*l.x*2.3+vec3(.92,.97,1.)*(l.y*1.5+l.z*.8)+vec3(.8,.9,1.)*l.w*.22;
  float up=N.y+N.z*.55,key=max(dot(N,normalize(vec3(-.45,.7,.6))),0.);
  vec3 lit=(mix(vec3(.40,.46,.60),vec3(.86,.89,.94),smoothstep(-.9,.9,up))+.34*key+.30*l.x)*mix(fx.z,1.14,max(print,plate));
  vec3 c=mix(base*lit,base*wide+max(wide-1.05,0.)*vec3(.24,.23,.2),metal);
  if(fx.y>0.&&side!=2){float ph=dot(N,V)*2.3+p.x*.55-p.y*.5+r.x*.9+r.y*.7;vec3 ir=mix(mix(vec3(1.,.70,.90),vec3(.66,.82,1.),.5+.5*cos(6.2832*ph)),vec3(.70,1.,.95),.36*(.5+.5*cos(6.2832*ph*1.6+1.7)));float k=fx.y*(1.-print)*(1.-plate)*(1.-strip);c=mix(c,c*mix(vec3(1.),ir,.62+.38*step(4.5,deepest)),k);c+=k*ir*(l.x*.42+l.y*.6+l.z*.3);}
  float cr=(side==2?.08:mix(.04,.02,pol))+curve*.8;vec3 r2=reflect(-V,N2);vec4 s=studio(r2,cr,0.);vec3 shine=side==2?vec3(1.):mix(vec3(1.),A[2]/max(A[2].b,A[2].r),.45);
  c=c*(1.-coat*.05)+coat*(.045+.8*fr)*(sky(r2)*mix(.06,.7,smoothstep(.0,.25,fr))+shine*(s.x*6.2+s.y*5.+s.z*1.4+s.w*.25));
  c+=(1.-metal)*(1.-coat)*(.04+.35*fr)*(wide-sk*.85)*.42;
  c=c*life.x+em;c=tone(c);
  c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  o=vec4(clamp(c,0.,1.),1.)*life.y;}`;

export const SOFT = `#version 300 es
precision highp float;in vec3 p,n,w;out vec4 o;uniform vec4 tint,size;uniform float mode;
float rr(vec2 q,vec2 h,float r){q=abs(q)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){float a;if(mode<.5){vec2 q=p.xy;float s=size.x,x=abs(q.x)/(.5+.10*s),y=q.y;float e=1.-smoothstep(.45,.97,x),e2=1.-smoothstep(.0,1.02,x);a=.52*e*exp(-y*y/(.0072*s*s))/s+.55*e2*exp(-y*y/(.034*s));}
else{float d=max(rr(p.xy,vec2(.5,.309),.0625),0.);a=exp(-d/.03)*.45+exp(-d*d/.006)*.55;a*=smoothstep(.17,.03,d);}
a*=tint.a;a+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.*step(.004,a);o=vec4(tint.rgb*a,a*size.y);}`;
