/* Portada viva: la imagen de la canción es una lámina de vidrio en 3D que flota, late con los graves,
   se ondula al tocarla y se deshace en brasas al cambiar. El mismo lienzo dibuja el orbe del detector. */
const C3_HEAD = `precision highp float;uniform vec2 R;uniform float T;uniform vec3 K;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
`;
const C3_CARD = C3_HEAD + `
uniform vec4 C,Z,Q;uniform vec3 A;uniform sampler2D I0,I1,S;uniform float P,V,D;
/* C: centro y medio lado en px, radio. A: giros. Z: toque xy, edad, latido. Q: opacidad, viva, aura, carga */
float bx(vec2 p,float r){vec2 d=abs(p)-1.+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float sp(float x){return texture2D(S,vec2(clamp(x,.01,.99),.5)).r;}
vec3 im(sampler2D s,vec2 u,float ca,vec2 dr){u=u*.985+.0075;return vec3(texture2D(s,u+dr*ca).r,texture2D(s,u).g,texture2D(s,u-dr*ca).b);}
void main(){vec2 p=(gl_FragCoord.xy-C.xy)/C.z;if(dot(p,p)>9.||Q.x<.004){gl_FragColor=vec4(0);return;}
float cx=cos(A.x),sx=sin(A.x),cy=cos(A.y),sy=sin(A.y),cz=cos(A.z),sz=sin(A.z);
mat3 M=mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy);
vec3 ro=vec3(0,0,4.2)*M,rd=normalize(vec3(p,-4.2))*M;vec2 q=(ro-rd*(ro.z/rd.z)).xy;vec3 b=ro-rd*((ro.z+.1)/rd.z);
float r=C.w,d=bx(q,r),d2=bx(b.xy,r),aa=1.6/C.z,be=Z.w*Q.y;vec3 col=vec3(0);float al=0.;
/* aura: la energia de la musica sale del contorno */
float an=abs(atan(q.x,q.y))/3.1416,o=max(min(d,d2),0.);float v=sp(an*.86);vec2 fl=normalize(q+1e-4);
float f=fb(fl*3.2+vec2(0.,T*.22)+o*1.4-T*.1),fi=pow(1.-abs(2.*ns(vec2(an*46.,o*3.-T*1.1))-1.),3.);
float au=(exp(-o*(9.-6.*v))*(.16+v*1.5)*(.35+f*1.1)+fi*exp(-o*(6.5-4.2*v))*v*1.15)*Q.z;vec3 amb=texture2D(I1,clamp(q*.35+.5,.02,.98),5.5).rgb;
col+=mix(K,vec3(1.,.92,.9),ss(.7,1.8,au)*.55)*au*.88+amb*exp(-o*2.7)*.3*(.7+be);al=clamp(max(col.r,max(col.g,col.b)),0.,1.);
/* canto de vidrio */
float side=ss(aa,-aa,d2)*(1.-ss(aa,-aa,d));vec3 ed=mix(vec3(.05),K,.35+.4*ss(-1.,1.,b.x*sy*6.))+.35*pow(max(0.,sin(b.y*3.+b.x*2.+T*.5)),8.);col=mix(col,ed,side*.9);al=max(al,side*.95);
float m=ss(aa,-aa,d);if(m>0.){vec2 u=q*.5+.5;u.y=1.-u.y;
vec2 w=vec2(sin(q.y*3.1+T*.9)+sin(q.y*7.3-T*1.3)*.4,cos(q.x*2.7-T*.8)+cos(q.x*6.1+T*1.1)*.4)*.0032*Q.y*(1.+be*4.);
vec2 td=q-Z.xy;float tl=length(td),wv=sin(26.*(tl-Z.z*1.9))*exp(-7.*abs(tl-Z.z*1.9))*exp(-Z.z*2.4);vec2 rp=normalize(td+1e-4)*wv*.045;
float lu=dot(texture2D(I1,u,3.5).rgb,vec3(.33));vec2 pr=vec2(sy,-sx)*(lu-.4)*.055*Q.y;vec2 uv=u+w+vec2(rp.x,-rp.y)+pr;
float ca=(.0014+be*.008)*Q.y+abs(wv)*.012+D*.018;vec2 dr=normalize(q+.001);
float n=fb(u*5.+D)*.62+ns(floor(u*22.)/22.*31.)*.38,e=P*1.36-.18,g=ss(e+.05,e-.05,n),hot=exp(-abs(n-e)*17.)*ss(0.,.12,P)*ss(1.,.86,P);
vec2 sh=(vec2(ns(u*9.+4.),ns(u*9.+17.))-.5)*hot*.16;vec3 c0=im(I0,uv+sh,ca,dr),c1=im(I1,uv-sh,ca,dr),c=mix(c0,c1,g);
c=mix(c,vec3(1.,.86,.8),hot*hot*.75)+K*hot*1.5;
/* luz sobre el vidrio */
float gl=dot(q,normalize(vec2(.8,1.)))+sy*2.6-sx*1.6,sw=exp(-pow((mod(gl+T*.16,3.4)-1.7)*2.6,2.));c+=vec3(1.)*(sw*.13+exp(-pow((mod(gl+T*.16,3.4)-2.15)*13.,2.))*.12)*(.4+Q.y*.6);
c+=wv*vec3(1.,.8,.78)*.42;float ln=fract(-u.y+T*.55);c+=Q.w*(K*exp(-(1.-ln)*9.)*.9+.1*ns(vec2(u.x*3.,T*4.)));c*=1.-Q.w*.35;
float rim=exp(-abs(d)*46.);c+=rim*(mix(K,vec3(1.),.5+.5*dot(normalize(q),normalize(vec2(-.6+sy*3.,.8-sx*3.))))*.6+be*K*.9);
col=mix(col,c,m);al=max(al,m);}
gl_FragColor=vec4(col,al)*Q.x;}`;
const C3_ORB = C3_HEAD + `
uniform vec4 C,Q;uniform sampler2D S;
/* Q: opacidad, nivel del microfono, progreso, giro de analisis */
void main(){vec2 p=(gl_FragCoord.xy-C.xy)/C.z;float l=length(p);if(l>2.6||Q.x<.004){gl_FragColor=vec4(0);return;}
float a=atan(p.y,p.x),t=T*(.35+Q.w*1.4),lv=Q.y;vec2 n=p/max(l,1e-3);
float dp=(fb(n*1.7+vec2(t,-t*.7))-.47)*(.2+lv*.42)+(ns(n*3.2+t*2.)-.5)*lv*.09,r=.74+dp+sin(T*1.6)*.012,d=l-r;vec3 c=vec3(0);float al=0.;
if(d<.02){float z=sqrt(max(0.,1.-pow(l/r,2.)));vec3 N=vec3(p/r,z);vec2 q=N.xy*(1.35-z*.45)+vec2(t*.3,-t*.2);float w=fb(q*1.6+fb(q*2.3+t)*1.8),fr=pow(1.-z,2.6);
c=mix(vec3(.012),K*.55,ss(.42,.78,w)*(.5+lv))+K*pow(ss(.5,.9,fb(q*3.2-w*2.+t)),2.)*(1.1+lv*2.2);c+=mix(K,vec3(1.,.9,.88),.35+lv*.3)*fr*(.95+lv);
c+=vec3(1.)*pow(max(0.,dot(N,normalize(vec3(-.45,.62,.64)))),42.)*.85+vec3(1.,.8,.8)*pow(max(0.,dot(N,normalize(vec3(.5,-.6,.5)))),14.)*.13;al=ss(.012,-.012,d);c*=al;}
float o=max(d,0.);c+=K*exp(-o*7.)*(.32+lv*.9)*(1.-al);
for(int i=0;i<3;i++){float f=float(i),k=fract(T*.28+f/3.),rr=.8+k*1.6;c+=mix(K,vec3(1.),.2)*exp(-abs(l-rr-dp*.6)*(90.-50.*k))*(1.-k)*(1.-k)*(.18+lv*1.3)*step(.02,Q.z+lv);}
float th=fract(a/6.2832+.25),pg=1.-th;pg=fract(-(a-1.5708)/6.2832);float ring=exp(-abs(l-1.16)*120.);c+=ring*(vec3(.16)+K*1.6*step(pg,Q.z)+vec3(1.)*exp(-abs(pg-Q.z)*70.)*step(.01,Q.z))*step(.001,Q.z);
c+=ring*Q.w*K*2.*pow(fract(pg-T*.9),4.);
for(int i=0;i<14;i++){float f=float(i),aa=h1(vec2(f,2.))*6.28+t*(.4+h1(vec2(f,5.))),rr=.95+.55*h1(vec2(f,3.))+.08*sin(T+f);vec2 s=vec2(cos(aa),sin(aa))*rr;float q=length(p-s);c+=mix(K,vec3(1.),h1(vec2(f,8.)))*(.00016+lv*.0005)/(q*q+.00012)*.5;}
al=max(al,clamp(max(c.r,max(c.g,c.b)),0.,1.));gl_FragColor=vec4(c,al)*Q.x;}`;

class Cover3D {
  constructor(cv) {
    const g = this.gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); this.cv = cv; this.ok = !!g; if (!g) return;
    this.t = 0; this.q = 1; this.av = 16; this.sl = 0; this.p = 1; this.key = null; this.mode = 'card'; this.x = this.y = this.rx = this.ry = this.rz = 0; this.s = .9; this.v = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, s: 0 }; this.to = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, s: 1 }; this.op = 0; this.vis = false; this.tapA = 9; this.tapP = [0, 0]; this.load = 0; this.busy = false; this.orb = { op: 0, on: false, lv: 0, pg: 0, an: 0, busy: false }; this.beat = 0; this.lb = 0; this.vel = 0;
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tx = [this.mk(), this.mk()]; this.st = this.mk(); this.sb = new Uint8Array(48 * 4); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; document.documentElement.classList.remove('gl3'); });
    for (const t of this.tx) { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([14, 14, 15, 255])); } document.documentElement.classList.add('gl3');
  }
  mk() { const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; }
  pr(k, src) { if (this[k]) return this[k]; const g = this.gl, p = g.createProgram(); for (const [t, c] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, src]]) { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(k, g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); p.u = {}; for (const n of ['R', 'T', 'K', 'C', 'Z', 'Q', 'A', 'I0', 'I1', 'S', 'P', 'D']) p.u[n] = g.getUniformLocation(p, n); return this[k] = p; }
  /* cambia la imagen; si tarda, la lamina muestra el barrido de carga */
  async set(url, key, dir = 0, alt) {
    if (!this.ok || key === this.key) return; this.key = key; this.busy = true; const im = new Image; if (!/^(data|blob):/.test(url)) im.crossOrigin = 'anonymous'; im.src = url;
    try { await im.decode(); } catch { try { await new Promise((r, j) => { if (im.complete && im.naturalWidth) r(); im.onload = r; im.onerror = j; }); } catch { if (this.key === key) { this.busy = false; if (alt && alt !== url) { this.key = null; return this.set(alt, key, dir); } } return; } } if (this.key !== key) return;
    const c = document.createElement('canvas'), n = c.width = c.height = 1024, w = im.naturalWidth || n, h = im.naturalHeight || n, s = Math.min(w, h); c.getContext('2d').drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n); const g = this.gl; this.tx.reverse(); g.bindTexture(g.TEXTURE_2D, this.tx[1]);
    try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } catch (e) { console.warn(e); }
    this.p = 0; this.busy = false; if (dir) { this.v.ry += dir * 9; this.v.x += -dir * 420; }
  }
  from(r, home) { this.x = r.left + r.width / 2 - home.x; this.y = r.top + r.height / 2 - home.y; this.s = r.width / 2 / home.h; this.ry = -1.5; this.v = { x: 0, y: 0, rx: 0, ry: 0, rz: 0, s: 0 }; this.op = 1; }
  qual(ms) { this.av += (ms - this.av) * .05; if (this.av > 36 && ++this.sl > 45 && this.q > .5) { this.q *= .8; this.sl = 0; this.av = 18; } return this.q; }
  tap(x, y) { this.tapP = [(x - this.hx - this.x) / this.hh, -(y - this.hy - this.y) / this.hh]; this.tapA = 0; this.v.rx += this.tapP[1] * 3; this.v.ry += this.tapP[0] * 3; }
  frame(ms, o) {
    if (!this.ok) return; const g = this.gl, dt = Math.min(ms, 50) / 1000, d = Math.min(devicePixelRatio || 1, 2.5) * this.qual(ms), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), O = this.orb; if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.t += dt;
    this.op += ((this.vis ? 1 : 0) - this.op) * Math.min(1, dt * (this.vis ? 9 : 7)); O.op += ((O.on ? 1 : 0) - O.op) * Math.min(1, dt * 6); if (this.op < .004 && O.op < .004) { if (!this.clean) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); this.clean = true; } return; } this.clean = false;
    this.hx = o.x; this.hy = o.y; this.hh = o.h; const to = this.to, still = o.live === 0, idle = still ? 0 : 1; const tg = { x: to.x, y: to.y, s: to.s * (o.playing ? 1 : .92), rx: to.rx + idle * Math.sin(this.t * .8) * .085 + (o.my || 0) * .22, ry: to.ry + idle * Math.sin(this.t * .55) * .15 + (o.mx || 0) * .28, rz: to.rz + idle * Math.sin(this.t * .4) * .012 };
    for (const k in tg) { const st = k === 'x' || k === 'y' ? 170 : 120, da = k === 'x' || k === 'y' ? 19 : 13; for (let i = 0; i < 2; i++) { this.v[k] += ((tg[k] - this[k]) * st - this.v[k] * da) * dt / 2; this[k] += this.v[k] * dt / 2; } } if (still) Object.assign(this, tg);
    this.p = still ? 1 : Math.min(1, this.p + dt / 1.05); this.tapA += dt; this.load += ((this.busy || o.load ? 1 : 0) - this.load) * Math.min(1, dt * 6); const hit = Math.max(0, o.beat - this.lb); this.lb += (o.beat - this.lb) * Math.min(1, dt * 7); this.beat = Math.max(this.beat - dt * 2.4, Math.min(1, hit * 3.2 + o.beat * .25));
    for (let i = 0; i < 48; i++) this.sb[i * 4] = this.sb[i * 4 + 3] = Math.min(255, o.spec[i] * 255); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.st); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 48, 1, 0, g.RGBA, g.UNSIGNED_BYTE, this.sb);
    g.viewport(0, 0, w, h); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    if (this.op > .004) { const p = this.pr('card', C3_CARD), u = p.u; g.useProgram(p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tx[0]); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tx[1]); g.uniform1i(u.I0, 0); g.uniform1i(u.I1, 1); g.uniform1i(u.S, 2); g.uniform2f(u.R, w, h); g.uniform1f(u.T, this.t); g.uniform3fv(u.K, o.acc);
      g.uniform4f(u.C, (o.x + this.x) * d, h - (o.y + this.y) * d, Math.max(1, o.h * this.s * (1 + this.beat * .025 * o.live) * d), o.r); g.uniform3f(u.A, this.rx, this.ry, this.rz); g.uniform4f(u.Z, ...this.tapP, Math.min(this.tapA, 5), this.beat); g.uniform4f(u.Q, this.op, o.live, o.aura ? 1 : .18, this.load); const e = this.p; g.uniform1f(u.P, e * e * (3 - 2 * e)); g.uniform1f(u.D, Math.min(1, Math.abs(this.v.x) / 2600)); g.drawArrays(g.TRIANGLES, 0, 3); }
    if (O.op > .004) { O.an += ((O.busy ? 1 : 0) - O.an) * Math.min(1, dt * 3); const p = this.pr('orbp', C3_ORB), u = p.u; g.useProgram(p); g.uniform2f(u.R, w, h); g.uniform1f(u.T, this.t); g.uniform3fv(u.K, o.acc); g.uniform4f(u.C, O.x * d, h - O.y * d, O.h * (.6 + .4 * O.op) * d, 0); g.uniform4f(u.Q, O.op, O.lv, O.pg, O.an); g.drawArrays(g.TRIANGLES, 0, 3); }
  }
}
