/* Fondos animados de Cristal. Cada escena es un shader con tres colores editables (A, B, C)
   y recibe la música: L.x graves, L.y medios, L.z agudos. */
const HEAD = `precision highp float;
uniform vec2 R;uniform float T,O;uniform vec3 A,B,C,L;uniform vec4 X,W;uniform sampler2D G;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.1));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float stars(vec2 p,float k){p*=k;vec2 i=floor(p),f=fract(p)-.5,o=(h2(i)-.5)*.7;float r=h1(i+3.3);return step(.86,r)*ss(.09,.0,length(f-o))*(.55+.45*sin(T*(.6+r*2.)+r*40.));}
`;
const TAIL = `
void main(){vec2 uv=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-.5*R)/R.y;vec3 c=scene(uv,p);
float a=O;if(W.w>.5){float d=length(p-W.xy)+(ns(p*5.+T)-.5)*.09;a=1.-ss(W.z-.1,W.z,d);c+=(B+A*.4)*exp(-abs(d-W.z+.05)*26.)*ss(2.2,.6,W.z)*.9;}
c+=(h1(gl_FragCoord.xy+fract(T))-.5)*.008;gl_FragColor=vec4(clamp(c,0.,1.),a);}`;

/* Galaxia: el disco (gas, luz de estrellas, polvo) se calcula una vez en una textura grande;
   en cada fotograma solo se proyecta y se dibujan las estrellas a la resolución de la pantalla. */
const BAKE = `precision highp float;uniform vec2 R;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<8;i++){s+=a*ns(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.52;}return s;}
float rd(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){float n=1.-abs(2.*ns(p)-1.);s+=a*n*n;p=mat2(1.62,1.18,-1.18,1.62)*p+3.7;a*=.52;}return s;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){vec2 q=gl_FragCoord.xy/R*2.-1.;float r=length(q)+1e-4,lg=log(r+.035);vec2 w=vec2(fb(q*3.+4.),fb(q*3.+19.))-.5;vec2 qq=q+w*.13*ss1(r);
float th=atan(qq.y,qq.x),ph=2.*th+lg*5.6;vec2 sw=ro(-lg*2.8)*q;float fall=exp(-r*2.7)*smoothstep(1.,.55,r);
float f1=fb(sw*vec2(5.,9.)+w*2.),f2=fb(q*13.+w*5.);
float arm=pow(.5+.5*cos(ph),2.2),sub=pow(.5+.5*cos(ph*2.+1.4+f1*3.),3.);
float gas=(arm*1.25+sub*.38)*pow(f1*1.75,1.7)*pow(f2*1.8,1.9)*fall*2.1+exp(-r*6.)*.1;
float dl=pow(.5+.5*cos(ph+1.15+(f2-.5)*1.6),5.)*smoothstep(.04,.2,r);float dust=clamp(dl*rd(sw*vec2(6.,11.)+w*3.)*2.1+pow(rd(q*11.+w*6.),1.5)*.85*smoothstep(.02,.35,r),0.,1.);
float kn=pow(smoothstep(.55,.82,fb(q*46.+w*3.)),2.)*arm*fall*3.2*smoothstep(.05,.2,r);
float bul=exp(-r*r*420.)*.75+exp(-r*17.)*.55;
float lum=(arm*.75+sub*.25)*fall*pow(f2*1.7,1.6)*.9+bul;
gas*=1.-dust*.86;lum*=1.-dust*.8*smoothstep(.0,.12,r);
gl_FragColor=sqrt(clamp(vec4(gas*.8,lum*.75,kn,(arm*.8+sub*.3+.12)*exp(-r*1.9)*smoothstep(1.,.7,r)*(1.-dust*.5)),0.,1.));}`.replace('mat2 ro(', 'float ss1(float r){return smoothstep(.0,.3,r);}\nmat2 ro(');

const SCENES = [
{ id: 'galaxia', name: 'Galaxia', pal: ['#ffe9e4', '#e01020', '#000000'], src: `
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 tint(float r){return r<.62?vec3(1.):r<.84?mix(vec3(1.),A,.8):mix(A,B,.45);}
/* una capa de estrellas nitidas: k celdas por alto, px = tamano minimo de un pixel */
vec3 lay(vec2 p,float k,float den,float sz,float px){vec2 u=p*k,i=floor(u),f=fract(u)-.5;vec2 o=(h2(i+k)-.5)*.62;float r=h1(i+k*1.7+3.);if(r>den)return vec3(0);
float m=h1(i+k+9.4),b=.16+.84*m*m*m;float s=max(px*.62,sz*(.5+.7*b));vec2 d=(f-o)/k;float tw=.72+.28*sin(T*(.7+m*2.6)+m*60.);return tint(h1(i+k+5.5))*exp(-dot(d,d)/(s*s))*b*tw;}
vec3 big(vec2 p,float k,float den,float px){vec2 u=p*k,i=floor(u),f=fract(u)-.5;vec2 o=(h2(i+k)-.5)*.4;float r=h1(i+k*2.3+1.);if(r>den)return vec3(0);
float m=h1(i+k+2.4),tw=.78+.22*sin(T*(.5+m*1.7)+m*50.);vec2 d=(f-o)/k;float l=length(d),s=max(px*.8,.0014*(.6+m));float lim=ss(.28/k,.0,l);
float c=exp(-l*l/(s*s))*1.5+exp(-l/(s*3.4))*.34+exp(-l/(s*12.))*.075;float sp=exp(-abs(d.x)/(px*.62))*exp(-abs(d.y)/(s*7.))+exp(-abs(d.y)/(px*.62))*exp(-abs(d.x)/(s*7.));return tint(h1(i+k+7.1))*(c+sp*.5*m)*lim*tw*(.45+.75*m);}
vec3 scene(vec2 uv,vec2 p){float px=1./R.y,asp=R.x/R.y,zo=1.-X.y*.16;vec2 mo=X.zw,ps=p*zo;
float sm=mix(.1,1.,ss(130.,640.,R.y));vec3 c=C;vec2 sk=ro(.25+T*.0012)*(ps+mo*.012);
c+=(lay(sk,120.,.55,.0006,px)*.55+lay(sk+3.1,64.,.42,.0008,px)*.8+lay(sk+mo*.008+7.7,30.,.36,.0011,px))*sm+big(sk+mo*.014+1.3,7.,.42,px);
vec2 ce=asp>1.?vec2(.30*min(asp/1.6,1.2),.07):vec2(.05,.13);vec2 v=ro(-.42)*(ps-ce+mo*.03);float sc=asp>1.?1.12:.86,ti=.40;
float pr=1.+v.y*.55;vec2 pl=vec2(v.x,v.y/ti)/(pr*sc);float an=T*.011;vec2 q=ro(an)*pl;float rr=length(q);
if(rr<1.){vec4 t=texture2D(G,q*.5+.5);t*=t;float gl=1.+L.x*.55;
vec3 gas=mix(B*.5,B*1.08,ss(.05,.8,t.r));vec3 g=gas*t.r*1.15*gl+mix(B,A,ss(.12,.8,t.g))*t.g*.85+mix(B,A,.16)*t.b*.7*gl;g=1.-exp(-g*1.25);c=c*(1.-clamp(t.r*.9+t.g*.8,0.,.85))+g;
for(int i=0;i<3;i++){float f=float(i),k=78.*(1.+f*.9);vec2 u=q*k+f*13.,id=floor(u),fr=fract(u)-.5,o=(h2(id+f)-.5)*.7;float r=h1(id+f*5.+2.);float pb=clamp(t.a*1.25,0.,.9);if(r<pb){vec2 d=(fr-o)/k;d=d*ro(an);d.y*=ti;d*=sc*pr;float m=h1(id+8.8),s=max(px*.6,.00075*(.5+m));c+=mix(mix(B,A,.55),vec3(1.),m)*exp(-dot(d,d)/(s*s))*(.2+.95*m*m*m)*(.75+.25*sin(T*(1.+m*2.)+m*70.))*sm;}}}
vec2 e=v/vec2(1.,.72);float cr=length(e);c+=mix(B,A,.7)*exp(-cr*24.)*.5*(1.+L.x*.5)+B*exp(-cr*5.5)*.12*(1.+L.x*.9)+vec3(1.,.97,.95)*exp(-cr*cr*2600.)*.6;
for(int i=0;i<5;i++){float z=fract(float(i)*.2+X.x),k=mix(15.,1.1,pow(z,.6));vec2 u=p*k+float(i)*9.7,id=floor(u),f=fract(u)-.5,o=(h2(id+float(i))-.5)*.5;if(h1(id+float(i)*3.+4.)<.3){vec2 d=(f-o)/k,n=normalize(p+1e-4);float al=dot(d,n),ac=dot(d,vec2(-n.y,n.x));al/=1.+X.y*26.;float s=max(px*.7,.0011*(.5+z));c+=mix(vec3(1.),A,.4)*exp(-(al*al+ac*ac)/(s*s))*ss(0.,.3,z)*ss(1.,.82,z)*(.55+X.y*.6)*ss(.5,.34,max(abs(f.x),abs(f.y)));}}
return c;}` },
{ id: 'acanalado', name: 'Vidrio acanalado', pal: ['#ff5a3c', '#8a1538', '#14060d'], src: `
vec3 fld(vec2 q){float t=T*.22;vec3 c=C;
vec2 a=vec2(.55*sin(t),.22*cos(t*1.3)-.08),b=vec2(-.6*cos(t*.8),.3*sin(t*.9)+.1),d=vec2(.7*cos(t*.6+2.),-.34+.1*sin(t));
c=mix(c,B,ss(.85,.0,length((q-b)*vec2(.8,1.))));c=mix(c,A,ss(.6+L.x*.12,.0,length((q-a)*vec2(.9,1.2))));
c=mix(c,mix(A,vec3(1),.45),ss(.36,.0,length(q-d))*.7);return c;}
vec3 scene(vec2 uv,vec2 p){float k=11.,x=p.x*k,f=fract(x)-.5;vec2 q=p;q.x+=-f*.3*(.6+.8*f*f);q.y+=f*f*.12;
vec3 c=fld(q);c*=.66+.5*ss(-.5,.5,f);c+=ss(.43,.5,f)*.09+ss(.2,.36,f)*ss(.46,.36,f)*.05;return c;}` },
{ id: 'seda', name: 'Seda', pal: ['#f2a7a0', '#a02345', '#1a0510'], src: `
float hh(vec2 p){float t=T*.16;p=mat2(.8,.6,-.6,.8)*p;float w=sin(p.x*1.1+t*.7+1.3*sin(p.y*1.3-t*.5))+.6*sin(p.y*2.1+p.x*.7-t*.6);return sin(p.x*2.6+1.5*w+p.y*1.2+t)+.3*sin(p.x*5.2-p.y*2.4+w*2.3-t*1.2)+.07*sin(p.x*17.+w*6.+p.y*5.);}
vec3 scene(vec2 uv,vec2 p){p*=1.05;float e=.012,h=hh(p);vec3 n=normalize(vec3(h-hh(p+vec2(e,0)),h-hh(p+vec2(0,e)),.055));
float d=clamp(dot(n,normalize(vec3(-.5,.7,.6))),0.,1.),s=pow(clamp(dot(n,normalize(vec3(-.35,.5,1.))),0.,1.),22.);
vec3 c=mix(C,B,ss(.05,.85,d));c=mix(c,A,pow(d,4.)*.55);return c+A*s*(.32+L.x*.25);}` },
{ id: 'lluvia', name: 'Lluvia en la ventana', pal: ['#ffb27a', '#e0506a', '#0b1420'], src: `
vec3 city(vec2 q,float bl){vec3 c=mix(C*1.5,C*.5,ss(-.4,.5,q.y));c+=B*.3*exp(-abs(q.y+.12)*4.);
for(int i=0;i<22;i++){float f=float(i);vec2 o=vec2((h1(vec2(f,1.7))-.5)*2.3,(h1(vec2(f,9.2))-.62)*.62);float r=.05+.085*h1(vec2(f,4.4));
float d=length(q-o);vec3 k=mix(A,mix(B,vec3(.75,.85,1.),step(.72,h1(vec2(f,6.6)))),h1(vec2(f,2.1)));c+=k*ss(r,r*(1.-bl),d)*(.34+.36*h1(vec2(f,8.8)))*(.85+.15*sin(T*.4+f)+L.y*.2);}return c;}
vec3 drops(vec2 p,float k,float sp){vec2 g=vec2(k,k*.42);vec2 u=p*g;float col=floor(u.x);u.y+=T*sp*(.6+.6*h1(vec2(col,3.)))+h1(vec2(col,7.))*9.;
vec2 id=floor(u),f=fract(u)-vec2(.5,0.);float r=h1(id),t=fract(T*.13*sp*4.+r);float y=.5+.28*sin(t*6.28+sin(t*6.28)*.6);float x=(r-.5)*.5+.05*sin(f.y*18.);
vec2 d=(f-vec2(x,y))/g;float s=.42/k*(.35+.4*h1(id+4.));float m=ss(s,s*.55,length(d))*step(.3,r);
float tr=ss(s*.55,s*.2,abs(d.x))*ss(y-.02,y+.05,f.y)*ss(1.,y,f.y)*step(.3,r);vec2 q=vec2(d.x,(fract(f.y*7.)-.5)/7./g.y);float m2=ss(s*.4,s*.15,length(q))*tr;
return vec3(d*m*16.+q*m2*18.,max(m,tr*.7));}
vec3 scene(vec2 uv,vec2 p){vec3 a=drops(p,7.,.34),b=drops(p*1.0+4.3,13.,.22);vec2 gr=p*34.,gi=floor(gr),gf=fract(gr)-.5,go=(h2(gi)-.5)*.6;float gr2=.07+.17*h1(gi+2.),gm=ss(gr2,gr2*.55,length(gf-go))*step(.45,h1(gi+8.));
vec2 o=a.xy+b.xy+(gf-go)*gm*.6;float m=clamp(a.z+b.z+gm,0.,1.);vec3 c=city(p-o,mix(.95,.4,m));c=mix(c*.82+C*.18,c*1.12,m);return c+clamp(o.y,0.,.2)*m*.4;}` },
{ id: 'aurora', name: 'Aurora', pal: ['#59e6b5', '#4a7dd6', '#050d1c'], src: `
float rg(float x){return .3+.1*fbm(vec2(x*2.3,1.))+.05*ns(vec2(x*9.,4.));}
vec3 sky(vec2 u,float x){vec3 c=mix(C*2.1,C*.8,ss(.2,1.,u.y));c+=stars(vec2(x,u.y),22.)*.7+stars(vec2(x+3.,u.y),38.)*.4;
for(int i=0;i<3;i++){float f=float(i),t=T*.09+f*4.;float y=.4+f*.12+.2*(fbm(vec2(x*.9+t*.5+f*7.,t*.35))-.35);float d=u.y-y;
float ray=.45+.55*ns(vec2(x*16.+fbm(vec2(x*3.,t))*8.,t*2.));float k=ss(-.015,.03,d)*exp(-max(d,0.)*(5.5-f))*ray*(.72-f*.14+L.x*.35);c+=mix(A,B,ss(.0,.34,d))*k;}return c;}
vec3 scene(vec2 uv,vec2 p){float w=.24;vec2 u=uv;float x=p.x,m=0.;if(uv.y<w){m=1.;float z=(w-uv.y);u.y=w+z*1.5;x+=(ns(vec2(p.x*9.,z*70.-T*.7))-.5)*.05*(.4+z*5.);}
vec3 c=sky(u,x);float r=rg(x);c=mix(c,C*.42,ss(r+.003,r-.003,u.y));c=mix(c,c*.6+C*.12,m);return c+A*.05*exp(-abs(uv.y-w)*60.);}` },
{ id: 'oceano', name: 'Mar de noche', pal: ['#ffe2c4', '#3d6f94', '#06121d'], src: `
vec3 scene(vec2 uv,vec2 p){float hz=.04;vec2 mo=vec2(.3,.27);if(R.x<R.y)mo.x=.1;vec3 c;float d=length(p-mo);
if(p.y>hz){c=mix(B*.8,C*.9,ss(hz,.5,p.y));c+=A*.18*exp(-d*3.5);c+=stars(p,26.)*.5*ss(.1,.35,p.y);float cl=fbm(vec2(p.x*1.6+T*.012,p.y*6.));c=mix(c,B*.55,ss(.48,.75,cl)*.5*ss(.5,.05,p.y));c=mix(c,A*(.9+.1*fbm(p*14.)),ss(.074,.071,d));}
else{float z=1./(hz-p.y+.025);vec2 q=vec2(p.x*z*.7,z*1.6);float w=fbm(q*vec2(1.2,2.4)+vec2(T*.12,T*.55))+.5*ns(q*vec2(4.,7.)+vec2(-T*.3,T*1.1));
c=mix(C*.75,B*.62,ss(.35,1.05,w)*.8);c=mix(c,B*.7,exp(-(hz-p.y)*16.)*.7);float g=exp(-pow(abs(p.x-mo.x)/(.05+(hz-p.y)*.36),2.));c+=A*g*ss(.72-L.x*.08,1.05,w)*1.1+A*g*.07;}
return c;}` },
{ id: 'dunas', name: 'Dunas', pal: ['#ffcf9e', '#d2573f', '#2a0f1c'], src: `
vec3 scene(vec2 uv,vec2 p){vec2 s=vec2(-.22,.16);vec3 c=mix(A,B*.75,ss(-.05,.6,p.y));float d=length(p-s);c=mix(c,mix(A,vec3(1),.6),ss(.1,.096,d));c+=A*.22*exp(-d*4.);
for(int i=0;i<5;i++){float f=float(i),k=1.5-f*.13,x=p.x*k+f*2.7+T*.006*(f+1.);float y=.03-f*.115+.085*sin(x*1.9+f)+.06*(ns(vec2(x*1.5,f))-.5);float e=.02;
float y2=.03-f*.115+.085*sin((x+e)*1.9+f)+.06*(ns(vec2((x+e)*1.5,f))-.5);float sl=(y2-y)/e;float z=y-p.y;
vec3 g=mix(mix(A,B,.35+f*.13),C,f*.17);float cr=ss(-.09,.12,sl+(ns(vec2(x*2.,p.y*3.+f))-.5)*.1-z*.5);g=mix(mix(g,C,.55),g*1.08,cr);
g*=.96+.05*sin((p.y+.05*sin(x*6.))*170./(1.+f*.2)+x*14.);g+=A*.12*exp(-z*42.);c=mix(c,g,ss(-.0015,.0015,z));}
return c+A*.05*L.x;}` },
{ id: 'nebulosa', name: 'Nebulosa', pal: ['#ff8a6b', '#2f6fb0', '#05060f'], src: `
vec3 scene(vec2 uv,vec2 p){float t=T*.025;vec2 q=p*1.5+vec2(t,-t*.6);vec2 w=vec2(fbm(q+t),fbm(q+5.2-t));float f=fbm(q+w*1.9),g=fbm(q*1.6-w*1.3+9.);
vec3 c=C;c=mix(c,B,ss(.38,.85,f)*.85);c=mix(c,A,ss(.46,.86,g)*ss(.3,.7,f)*(.85+L.x*.3));c+=mix(A,vec3(1),.5)*pow(ss(.55,.95,f*g*2.6),3.)*.5;c*=.55+.75*ss(.2,.7,w.x);
c+=stars(p,18.)*.9+stars(p+2.,34.)*.6+stars(p+5.,60.)*.4;return c;}` },
{ id: 'tinta', name: 'Tinta', pal: ['#f4ede4', '#2c8c99', '#081a20'], src: `
vec3 scene(vec2 uv,vec2 p){float t=T*.06;vec2 q=p*1.25;vec2 a=vec2(fbm(q+vec2(0,t)),fbm(q+vec2(5.2,1.3-t)));vec2 b=vec2(fbm(q+3.*a+vec2(1.7,9.2)+t*.8),fbm(q+3.*a+vec2(8.3,2.8)-t*.6));float f=fbm(q+3.2*b);
vec3 c=mix(C,B,ss(.2,.62,f));c=mix(c,A,ss(.42,.8,length(b)*f*1.6)*(.8+L.x*.3));c=mix(c,C*.6,ss(.55,.25,b.y)*.75);return c*(.7+f*.6);}` },
{ id: 'lava', name: 'Lámpara de lava', pal: ['#ff9a5c', '#d92c4a', '#240818'], src: `
float mb(vec2 p){float s=0.;for(int i=0;i<9;i++){float f=float(i),sp=.09+.07*h1(vec2(f,2.));vec2 o=vec2((h1(vec2(f,5.))-.5)*1.5+.1*sin(T*.2+f),.62*sin(T*sp+f*2.4));float r=.075+.08*h1(vec2(f,8.));r*=1.+L.x*.18;s+=r*r/(dot(p-o,(p-o)*vec2(1.,.8))+.0008);}
s+=.02/(abs(p.y+.62)+.03)+.02/(abs(p.y-.64)+.04);return s;}
vec3 scene(vec2 uv,vec2 p){float f=mb(p),e=.006;vec2 g=vec2(mb(p+vec2(e,0))-f,mb(p+vec2(0,e))-f)/e;vec3 bg=mix(C*1.5,C*.6,uv.y)+B*.13*ss(.25,1.,f);
float m=ss(.98,1.04,f);float z=1.-exp(-(f-1.)*1.4);vec3 n=normalize(vec3(-g*(1.-z)*.35,1.));vec3 k=mix(B,A,clamp(.45-p.y*.9+n.y*.3,0.,1.));k*=.66+.5*z;k+=vec3(1.,.93,.88)*pow(clamp(dot(n,normalize(vec3(-.5,.65,.7))),0.,1.),18.)*.4;
return mix(bg,k,m);}` },
{ id: 'luciernagas', name: 'Luciérnagas', pal: ['#ffe08a', '#2f6b57', '#04120f'], src: `
vec3 scene(vec2 uv,vec2 p){vec3 c=mix(B*.95,C*1.2,ss(-.2,.55,abs(p.y-.02)+abs(p.x)*.35));c+=B*.25*fbm(p*2.+vec2(T*.03,0))*ss(.3,-.3,p.y);
for(int i=0;i<4;i++){float f=float(i),k=13.-f*2.9,x=p.x*k+f*5.3+T*.012*f;float id=floor(x),r=h1(vec2(id,f)),w=.06+.12*r;float u=fract(x)-.5+(r-.5)*.4+.03*sin(p.y*5.+r*9.);
float tr=ss(w,w-.03,abs(u)-.03*ss(-.2,-.5,p.y))*step(.25,r);vec3 k3=mix(B*.62,C*.5,f/3.);c=mix(c,k3,tr);float gr=-.4+f*-.02+.05*ns(vec2(p.x*5.+f*3.,f))+.035*ns(vec2(p.x*60.,f));c=mix(c,k3*.8,ss(gr+.01,gr-.01,p.y)*.8);}
for(int i=0;i<26;i++){float f=float(i);vec2 o=vec2((h1(vec2(f,1.))-.5)*2.1+.09*sin(T*.21+f*3.),(h1(vec2(f,2.))-.6)*.75+.06*sin(T*.29+f*5.));float b=pow(.5+.5*sin(T*(.5+h1(vec2(f,3.)))+f*2.),2.)*(.7+L.y*.8);float d=length(p-o);c+=A*b*(.00012/(d*d+.00009)*.75+.05*exp(-d*22.));}
return c;}` },
{ id: 'nieve', name: 'Nevada', pal: ['#f0f6ff', '#6f94b8', '#0f1e30'], src: `
float pine(vec2 p,float h){p.y/=h;float w=(1.-p.y)*.24*(.62+.38*(1.-fract(p.y*5.)));return ss(.012,-.004,abs(p.x/h)-w)*step(0.,p.y)*step(p.y,1.);}
vec3 scene(vec2 uv,vec2 p){vec3 c=mix(B*.95,C,ss(-.25,.5,p.y));float d=length(p-vec2(.34,.28));c+=A*.12*exp(-d*3.)+A*ss(.05,.045,d)*.6;
for(int i=0;i<4;i++){float f=float(i);float g=-.02-f*.1+.05*sin(p.x*(2.2-f*.3)+f*2.)+.02*sin(p.x*5.+f);vec3 tk=mix(B*.7,C*.55,f/3.);
float k=9.-f*1.9;for(int j=-1;j<2;j++){float id=floor(p.x*k)+float(j),r=h1(vec2(id,f+3.));float cx=(id+.2+.6*r)/k;float gy=-.02-f*.1+.05*sin(cx*(2.2-f*.3)+f*2.)+.02*sin(cx*5.+f);if(r>.3)c=mix(c,tk*(.9+.25*ss(.0,.2,p.y-gy)),pine(p-vec2(cx,gy-.01),(.1+.1*r)*(1.+f*.32)));}
c=mix(c,mix(B*1.05,A*.78,.25+f*.17)*(.86+.18*ss(-.12,.0,p.y-g)),ss(.002,-.002,p.y-g));}
for(int i=0;i<6;i++){float f=float(i),k=5.+f*3.5;vec2 q=p*k;q.y+=T*(1.1+f*.16);q.x+=sin(T*.35+f*2.+q.y*.35)*.5+T*.1;vec2 id=floor(q),o=(h2(id+f*17.)-.5)*.75;c+=A*ss(.075,.02,length(fract(q)-.5-o))*(.78-f*.09)*step(.35,h1(id+f));}
return c;}` },
{ id: 'ciudad', name: 'Azotea', pal: ['#ffd9a0', '#c2536b', '#101326'], src: `
vec3 scene(vec2 uv,vec2 p){vec3 c=mix(B,C*1.25,ss(-.12,.48,p.y));c=mix(c,A,ss(.2,-.3,p.y)*.65);c+=stars(p,30.)*.5*ss(.05,.4,p.y);float cl=fbm(vec2(p.x*1.2-T*.01,p.y*5.+2.));c=mix(c,mix(B,A,.3),ss(.5,.8,cl)*.45*ss(.42,.0,p.y));
for(int i=0;i<4;i++){float f=float(i),k=11.-f*2.2,x=p.x*k+f*3.7+T*.01*(f+1.);float id=floor(x),r=h1(vec2(id,f)),u=fract(x);float tp=-.02-f*.105+.24*r*r+.05*h1(vec2(id,f+9.));float in1=step(p.y,tp)*step(.03*f,u);
float an=step(.7,r)*step(abs(u-.5),.012*k*.16)*step(p.y,tp+.05);vec3 b=mix(mix(B*.72,C,.35),C*.55,f/3.);b=mix(b,mix(B,A,.4)*.8,ss(-.1,-.5,p.y)*.35*(1.-f/3.));
vec2 wq=vec2(u*(4.+floor(r*3.)),(tp-p.y)*(46.-f*7.));vec2 wi=floor(wq),wf=fract(wq);float on=step(.6,h1(wi+id*3.1+f*11.))*step(.25,wf.x)*step(wf.x,.78)*step(.3,wf.y)*step(wf.y,.78)*step(.5,wq.y);
on*=.55+.45*step(.12,fract(h1(wi+id)+T*.012));b+=A*on*(.32+f*.17+L.x*.22);c=mix(c,b,max(in1,an));}
return c;}` },
];

class Backdrop {
  constructor(cv) {
    this.cv = cv; this.gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    this.ok = !!this.gl; this.progs = {}; this.time = 40; this.fade = 1; this.cur = null; this.prev = null; this.q = .75; this.slow = 0; this.dt = 16;
    this.pal = null; this.level = [0, 0, 0]; this.fly = 0; this.boost = 0; this.mouse = [0, 0]; this.mt = [0, 0]; this.origin = [0, 0]; this.max = false; this.bakeJob = null;
    if (!this.ok) return;
    const g = this.gl, b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0);
    this.mob = Math.min(screen.width, screen.height) < 600;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; document.documentElement.classList.add('nogl'); });
  }
  /* disco de la galaxia: primero una version pequena al instante y luego la grande, por trozos para no dar tirones */
  bake() {
    if (this.tex) { const j = this.bakeJob; if (!j) return; const g = this.gl, n = j.n, k = j.i++, t = n / 8; g.bindFramebuffer(g.FRAMEBUFFER, j.fb); this.bakeDraw(n, (k % 8) * t, (k >> 3) * t, t); if (j.i === 64) { this.gal(j.tx, true); g.deleteTexture(this.tex); this.tex = j.tx; g.deleteFramebuffer(j.fb); this.bakeJob = null; } g.bindFramebuffer(g.FRAMEBUFFER, null); return; }
    const g = this.gl, p = this.bp = g.createProgram(), sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error('bake', g.getShaderInfoLog(o)); g.attachShader(p, o); };
    sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'); sh(g.FRAGMENT_SHADER, BAKE); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); p.r = g.getUniformLocation(p, 'R');
    const mk = n => { const tx = g.createTexture(), fb = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, null); this.gal(tx, false); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tx, 0); return { tx, fb, n, i: 0 }; };
    const lo = mk(512); this.bakeDraw(512, 0, 0, 512); this.gal(lo.tx, true); this.tex = lo.tx; g.deleteFramebuffer(lo.fb);
    this.bakeJob = mk(Math.min(g.getParameter(g.MAX_TEXTURE_SIZE), this.mob ? 2048 : 4096)); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  bakeDraw(n, x, y, t) { const g = this.gl; g.disable(g.BLEND); g.viewport(0, 0, n, n); g.enable(g.SCISSOR_TEST); g.scissor(x, y, t, t); g.useProgram(this.bp); g.uniform2f(this.bp.r, n, n); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST); }
  gal(tx, mip) { const g = this.gl; g.bindTexture(g.TEXTURE_2D, tx); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); if (mip) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); const e = g.getExtension('EXT_texture_filter_anisotropic'); if (e) g.texParameterf(g.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
  kick(v = 1) { this.boost = Math.max(this.boost, v); }
  prog(id) {
    if (this.progs[id]) return this.progs[id];
    const g = this.gl, s = SCENES.find(x => x.id === id) || SCENES[0], p = g.createProgram();
    const sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(id, g.getShaderInfoLog(o)); g.attachShader(p, o); };
    sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'); sh(g.FRAGMENT_SHADER, HEAD + s.src + TAIL);
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); p.u = {}; for (const n of 'RTOABCLXWG') p.u[n] = g.getUniformLocation(p, n);
    return this.progs[id] = p;
  }
  static rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  draw(id, pal, w, h, t, o, lv, wipe) {
    if (id === 'galaxia' && !this.tex) this.bake(); const g = this.gl, p = this.prog(id); g.viewport(0, 0, w, h); g.useProgram(p); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.uniform2f(p.u.R, w, h); g.uniform1f(p.u.T, t); g.uniform1f(p.u.O, o);
    g.uniform3fv(p.u.A, pal[0]); g.uniform3fv(p.u.B, pal[1]); g.uniform3fv(p.u.C, pal[2]); g.uniform3fv(p.u.L, lv); if (p.u.X) g.uniform4f(p.u.X, this.fly, this.boost ** 2 * (3 - 2 * this.boost), ...this.mouse); g.uniform4f(p.u.W, ...this.origin, wipe ?? 0, wipe == null ? 0 : 1); if (p.u.G) { g.bindTexture(g.TEXTURE_2D, this.tex); g.uniform1i(p.u.G, 0); } g.drawArrays(g.TRIANGLES, 0, 3);
  }
  set(id, pal) {
    if (id !== this.cur) { this.prev = this.cur; this.prevPal = this.pal; this.cur = id; this.fade = this.prev ? 0 : 1; this.pal = null; this.q = id === 'galaxia' ? 1 : .75; this.slow = 0; }
    this.target = pal.map(Backdrop.rgb); if (!this.pal) this.pal = this.target.map(c => [...c]);
  }
  size() { const dpr = devicePixelRatio || 1; let d = this.max ? dpr : (this.cur === 'galaxia' ? dpr : Math.min(dpr, 1.5)) * this.q; d = Math.min(d, 5120 / Math.max(innerWidth, innerHeight));
    const w = Math.max(2, Math.round(innerWidth * d)), h = Math.max(2, Math.round(innerHeight * d)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  /* miniatura: se dibuja en una esquina del mismo lienzo y se copia */
  thumb(id, pal, ctx) {
    if (!this.ok) return; this.size(); const w = Math.min(ctx.canvas.width, this.cv.width), h = Math.min(ctx.canvas.height, this.cv.height);
    const mo = this.mouse, bo = this.boost; this.mouse = [0, 0]; this.boost = 0; this.gl.disable(this.gl.BLEND); this.draw(id, pal.map(Backdrop.rgb), w, h, this.time, 1, [0, 0, 0]);
    ctx.drawImage(this.cv, 0, this.cv.height - h, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height); this.mouse = mo; this.boost = bo;
  }
  frame(ms, speed, react) {
    if (!this.ok || !this.cur) return; this.size(); const s = Math.min(ms, 100) / 1000; this.time += s * speed; if (this.bakeJob) this.bake();
    this.boost = speed ? Math.max(0, this.boost - s / 1.15) : 0; this.fly = (this.fly + s * (.006 * speed + this.boost ** 2 * .55)) % 1; for (const i of [0, 1]) this.mouse[i] += (this.mt[i] - this.mouse[i]) * Math.min(1, s * 3);
    this.dt += (ms - this.dt) * .05; if (!this.max && !this.bakeJob && this.dt > 38 && ++this.slow > 40 && this.q > (this.cur === 'galaxia' ? .5 : .3)) { this.q *= .82; this.slow = 0; this.dt = 18; }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) this.pal[i][j] += (this.target[i][j] - this.pal[i][j]) * Math.min(1, s * 5);
    const g = this.gl, lv = this.level.map(x => x * react), w = this.cv.width, h = this.cv.height;
    if (this.fade < 1 && this.prev) { this.fade = Math.min(1, this.fade + s * .95); g.disable(g.BLEND); this.draw(this.prev, this.prevPal, w, h, this.time, 1, lv); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); this.draw(this.cur, this.pal, w, h, this.time, 1, lv, this.fade ** 1.7 * (1.25 + w / h)); }
    else { g.disable(g.BLEND); this.draw(this.cur, this.pal, w, h, this.time, 1, lv); }
  }
}
