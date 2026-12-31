// Ночная улица: снимки света смешиваются в шейдере, вывеска рисуется из текста
(() => {
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const LIT = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uText; uniform vec2 uRes; uniform float uB[32];
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; float x = uv.x*6.8-3.4, z = 4.4-uv.y*2.4;
  vec2 t = vec2((x+2.25)/4.5,(3.575-z)/.71);
  if(t.x<0.||t.x>1.||t.y<0.||t.y>1.){ o=vec4(0.); return; }
  vec4 s = texture(uText,t); o = vec4(s.r*uB[int(s.g*31.875+.5)]);
}`;

const BLUR = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir, uRes;
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; float s = 0., w = 0.;
  for(int i=-7;i<=7;i++){ float f = float(i), k = exp(-f*f/18.); s += texture(uTex,uv+uDir*f).r*k; w += k; }
  o = vec4(s/w);
}`;

const MAIN = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uAmb,uAmbC,uIn,uInC,uSign,uData,uDataC,uRefl,uText,uGS,uGL;
uniform vec4 uView; uniform vec2 uRes,uT2,uDS,uDC; uniform float uTime,uOn,uSg,uMix,uDz,uR0,uRain,uAK; uniform vec3 uPaint,uCol; uniform float uB[32];
const float AS=.30, IS=2.0, SS=.2;
vec3 dec(vec3 c){ return pow(c,vec3(2.2)); }
vec3 smp(sampler2D t,vec2 u,vec2 g){ return dec(textureGrad(t,u,vec2(g.x,0.),vec2(0.,g.y)).rgb); }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 muv(vec2 q){ return vec2(q.x/10.4+.5,(5.9-q.y-1.55)/11.5); }
vec2 cuv(vec2 uv){ return vec2((uv.x-.215)/.57,(uv.y-.168)/.832); }
bool own(vec2 c){ return uMix>.5&&c.x>.03&&c.x<.97&&c.y>.02&&c.y<.99; }     // середина снимка у каждого заведения своя
float dep(vec2 q){ vec2 u=clamp(muv(q),0.,.999), c=cuv(u); return 10.+7.*(own(c)?texelFetch(uDataC,ivec2(c*uDC),0).r:texelFetch(uData,ivec2(u*uDS),0).r); }
const float KD[16]=float[16](9.9,10.5,11.,11.35,11.6,11.8,11.92,12.05,12.3,12.7,13.2,13.9,14.6,15.3,16.1,17.2);
float streak(vec2 p,float n,float v,float len){
  p.x += p.y*.055; p *= vec2(n,n*len); p.y += uTime*v; vec2 c=floor(p), f=fract(p)-.5; float r=h1(c);
  float x=f.x+(r-.5)*.7; return step(.80,h1(c+7.7))*smoothstep(.055,.0,abs(x))*smoothstep(.5,.1,abs(f.y))*(.4+.6*r);
}
vec3 ring(vec2 p,float n){
  p*=n; vec2 c=floor(p), f=fract(p)-.5; float r=h1(c), t=fract(uTime*.55+r*7.), a=h1(c+floor(uTime*.55+r*7.)*1.7);
  vec2 d=f-(vec2(h1(c+3.1),h1(c+5.3))-.5)*.5; float l=length(d), w=smoothstep(.055,.0,abs(l-t*.42))*(1.-t)*step(.45,a);
  return vec3(normalize(d+1e-4)*w,w);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  vec2 s = vec2(uView.x+(px.x-.5*uRes.x)*uView.z, uView.y-px.y*uView.z-1.55), q = s; bool gr=false;
  float Dg = s.y<0. ? uDz-(18.6+12.*uT2.y)/s.y : 1e4;
  if(Dg<12.){ q = s*(1.-uDz/Dg)+uT2*12./Dg; gr=true; }
  else if(uDz<.02){ float D=12.; for(int i=0;i<2;i++){ q = s+uT2*12./D; D = dep(q); } }
  else {                                  // идём лучом от глаза вглубь, пока не упрёмся во что-то на снимке
    q = s*(1.-uDz/12.)+uT2; float p0=9.4;
    for(int i=0;i<16;i++){
      float Dk=KD[i], d0=dep(s*(1.-uDz/Dk)+uT2*12./Dk);
      if(d0<=Dk && Dk-d0<1.1){ float a=p0,b=Dk; for(int j=0;j<4;j++){ float m=.5*(a+b); if(dep(s*(1.-uDz/m)+uT2*12./m)<=m) b=m; else a=m; } q = s*(1.-uDz/b)+uT2*12./b; break; }
      p0=Dk;
    }
  }
  vec2 uv = muv(q); vec2 rp=vec2(0.); float rw=0.;
  if(gr){ float D=Dg; vec2 g=vec2(q.x*D/12., D); vec3 r1=ring(g*vec2(1.,1.),2.6), r2=ring(g+3.7,4.1); rp=(r1.xy+r2.xy*.7)*uRain; rw=(r1.z+r2.z*.6)*uRain; uv+=rp*vec2(.0035,.0045); }
  float edge=smoothstep(1.,.93,uv.y); uv=clamp(uv,.001,.999);
  float zm=uView.z*(1.-uDz/12.), tl=max(0.,log2(455.*zm)-.3); vec2 gd=zm/vec2(10.4,11.5);
  vec3 a=smp(uAmb,uv,gd), n=smp(uIn,uv,gd);
  vec2 cu=cuv(uv);
  float cw=uMix*smoothstep(0.,.035,min(cu.x,1.-cu.x))*smoothstep(0.,.02,cu.y);
  if(cw>0.){ n=mix(n,smp(uInC,cu,gd/vec2(.57,.832)),cw); vec2 ca=vec2(cu.x,(uv.y-.168)/.402); if(ca.y<1.) a=mix(a,smp(uAmbC,ca,gd/vec2(.57,.402)),cw*smoothstep(1.,.96,ca.y)); }
  vec3 g=dec(texture(uSign,uv).rgb), d=own(cu)?texture(uDataC,cu).rgb:texture(uData,uv).rgb;
  vec3 tint=mix(vec3(1.),uPaint/.2,d.g*.94);
  vec3 col=(a*AS*uAK+n*IS*uOn*1.55+g*SS*uCol*uSg*2.4)*tint;
  // вывеска
  float X=q.x, Z=q.y+1.55; vec2 t=vec2((X+2.25)/4.5,(3.575-Z)/.71), gv=vec2((X+3.4)/6.8,(4.4-Z)/2.4);
  bool inG=!gr&&gv.x>0.&&gv.x<1.&&gv.y>0.&&gv.y<1.;
  if(inG){
    float gs=texture(uGS,gv).r, gl=texture(uGL,gv).r, wall=smoothstep(.10,.0,abs(d.r-.285)-.02);
    vec3 alb=mix(vec3(.42,.35,.27),uPaint*1.15+.012,d.g);
    col+=uCol*alb*(gl*2.3+gs*.9)*wall;
    if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){
      vec4 T=textureLod(uText,t,tl); float c=smoothstep(.12,.80,T.r), e=uB[int(T.g*31.875+.5)];
      float sh=textureLod(uText,t-vec2(.0040,.026),tl+1.).r; col*=1.-.55*sh*(1.-c)*wall;
      float core=smoothstep(.35,1.,gs/max(e,.02));
      vec3 face=a*AS*uAK*vec3(3.1,2.95,2.7)*(.8+.5*(1.-t.y)); face+=face*1.4*c*(1.-textureLod(uText,t-vec2(.0013,.0085),tl).r);
      vec3 lit=mix(uCol,vec3(1.),.10+.40*core)*(1.25+1.0*core)*e; col=mix(col,face+lit,c);
    }
  }
  vec2 sv=vec2((s.x*(1.-uDz/12.)+uT2.x+3.4)/6.8,(4.4-(s.y*(1.-uDz/12.)+uT2.y)-1.55)/2.4);
  if(sv.x>0.&&sv.x<1.&&sv.y>0.&&sv.y<1.) col+=uCol*texture(uGL,sv).r*.42;
  // отражение вывески в мокрой брусчатке
  if(gr){
    float vv=clamp((uv.y-uR0)/(1.-uR0),.003,.997)/3.; float hx=texture(uRefl,vec2(uv.x,vv)).r*5.2-2.6, hz=texture(uRefl,vec2(uv.x,vv+1./3.)).r*2.8+1.8, f=texture(uRefl,vec2(uv.x,vv+2./3.)).r; f*=f*smoothstep(.0,.012,min(uv.x,1.-uv.x));
    vec2 r=vec2((hx+rp.x*.5+3.4)/6.8,(4.4-hz-rp.y*.5)/2.4); col+=uCol*(texture(uGS,r).r*7.5+texture(uGL,r).r*4.2)*f;
    col+=(col*2.4+a*AS*.8)*rw*.55;
  }
  vec3 b=dec(textureLod(uIn,uv,5.).rgb)*.5+dec(textureLod(uIn,uv+vec2(.012,.01),6.).rgb)*.5; if(cw>0.) b=mix(b,dec(textureLod(uInC,cu,4.).rgb)*.5+dec(textureLod(uInC,cu+vec2(.02,.012),5.).rgb)*.5,cw); b*=IS*uOn;
  col+=b*.20;
  float R=streak(px/uRes.y,26.,9.,.085)+streak(px/uRes.y+3.1,44.,11.,.095)*.7+streak(px/uRes.y+9.4,70.,13.,.11)*.45;
  col+=R*uRain*(dot(b,vec3(.33))*.55+texture(uGL,clamp(sv,0.,1.)).r*.12+.0065)*vec3(1.,.96,.9);
  col*=edge; vec2 vg=px/uRes-.5; col*=1.-dot(vg,vg)*.42;
  col*=1.12; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  col=pow(clamp(col,0.,1.),vec3(1./2.2)); col+=(h1(px+fract(uTime)*91.7)-.5)*.016;
  o=vec4(col,1.);
}`;

const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
const LETTERS = 28;

class Street {
  constructor(canvas, base) {
    this.c = canvas; this.base = base;
    const gl = this.gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
    if (!gl) throw new Error('webgl2');
    this.q = 1; this.on = 0; this.onT = 0; this.sg = 0; this.mix = 0; this.dz = 0;
    this.rain = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1; this.still = !this.rain;
    this.B = new Float32Array(32); this.L = Array.from({length: LETTERS}, () => ({t0: null, on: 0, seed: Math.random() * 99}));
    this.paint = [.02, .07, .05]; this.col = [1, .72, .42]; this.view = {w: 10.4, fy: .66}; this.t0 = performance.now(); this.tex = {}; this.cache = {};
    this.P = {lit: this.prog(LIT), blur: this.prog(BLUR), main: this.prog(MAIN)};
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.f = {a: this.fbo(512, 180), b: this.fbo(512, 180), s: this.fbo(512, 180), l: this.fbo(256, 90), m: this.fbo(256, 90)};
    this.tc = document.createElement('canvas'); this.tc.width = 2048; this.tc.height = 324; this.tx = this.tc.getContext('2d', {willReadFrequently: false});
    this.tex.text = this.blank(); this.tex.ambC = this.blank(); this.tex.inC = this.blank(); this.tex.dataC = this.blank();
  }
  prog(fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
    return {p, u};
  }
  blank() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); this.par_(false); return t; }
  par_(mip) { const gl = this.gl; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); }
  fbo(w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null); this.par_(false); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return {t, f, w, h}; }
  async image(name, mip) {
    if (this.cache[name]) return this.cache[name];
    return this.cache[name] = (async () => {
      const im = new Image(); im.src = this.base + (this.small && /^(amb|in|sign|refl)/.test(name) ? name.replace('.webp', '_m.webp') : name); await im.decode();
      const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); if (mip) gl.generateMipmap(gl.TEXTURE_2D); this.par_(mip); t.wh = [im.naturalWidth, im.naturalHeight]; if (name === 'data.webp') this.ds = t.wh; return t;
    })();
  }
  async load() {
    const k = ['amb', 'in', 'sign', 'data', 'refl'], r = await Promise.all(k.map(n => this.image(n + '.webp', n === 'in' || n === 'amb')));
    k.forEach((n, i) => this.tex[n] = r[i]); this.r0 = this.r0 || 0.5113; this.ready = true;
  }
  async shop(kind, paint, col) {
    this.want = kind;
    let c = null;
    if (kind !== 'kava') try { c = await Promise.all([this.image(`amb_${kind}.webp`, true), this.image(`in_${kind}.webp`, true), this.image(`data_${kind}.webp`)]); } catch (e) { ['amb', 'in', 'data'].forEach(n => delete this.cache[`${n}_${kind}.webp`]); }
    if (this.want !== kind) return; this.next = {c, paint, col};
  }
  settle() {                                  // сразу поставить выбранное заведение, без перехода
    const n = this.next; if (!n) return; this.next = null; if (n.c) [this.tex.ambC, this.tex.inC, this.tex.dataC] = n.c;
    this.mix = this.mixT = n.c ? 1 : 0; this.paint = n.paint; this.col = n.col;
  }
  text(name, font, o = {}) {
    const x = this.tx, W = 2048, H = 324, maxW = W * .965, s0 = o.upper ? name.toUpperCase() : name; let px = o.size || 200;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const set = () => { x.font = `${o.weight || 400} ${px}px ${font}`; if ('letterSpacing' in x) x.letterSpacing = (o.track || 0) * px + 'px'; };
    set(); const w0 = x.measureText(s0).width; if (w0 > maxW) { px *= maxW / w0; set(); }
    const ch = [...s0], tot = x.measureText(s0).width, x0 = (W - tot) / 2, pos = ch.map((_, i) => x0 + x.measureText(ch.slice(0, i).join('')).width); pos.push(x0 + tot);
    const m = x.measureText(s0), y = 158 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#f00'; x.fillText(s0, x0, y);
    x.globalCompositeOperation = 'lighter'; ch.forEach((_, i) => { const a = i ? pos[i] : 0, b = i < ch.length - 1 ? pos[i + 1] : W; x.fillStyle = `rgb(0,${Math.min(i, LETTERS - 1) * 8},0)`; x.fillRect(Math.round(a), 0, Math.round(b) - Math.round(a), H); });
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tex.text); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.tc); gl.generateMipmap(gl.TEXTURE_2D); this.par_(true);
    this.count = Math.min(ch.length, LETTERS); this.dirty = true;
  }
  letter(i, on, delay = 0) { const l = this.L[i]; if (l) { l.on = on; l.t0 = performance.now() + delay; } }
  lights(on, delay = 0) { this.onT = on ? 1 : 0; this.onAt = performance.now() + delay; }
  flick(l, now) {
    if (l.t0 === null) return 0; const t = now - l.t0; if (t < 0) return l.on ? 0 : 1; if (this.still) return l.on;
    if (!l.on) return Math.max(0, 1 - t / 160);
    if (t < 760) { const k = Math.floor(t / 46), r = Math.abs(Math.sin((k + 1) * 78.233 + l.seed) * 43758.5) % 1; return r < .18 + t / 760 * .95 ? .55 + .45 * t / 760 : .05; }
    return .985 + .015 * Math.sin(now * .006 + l.seed);
  }
  size() {
    const r = this.c.parentElement.getBoundingClientRect(), k = DPR() * this.q, w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
  }
  pass(p, target, tex, set) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); const w = target ? target.w : this.c.width, h = target ? target.h : this.c.height;
    gl.viewport(0, 0, w, h); gl.useProgram(p.p); gl.uniform2f(p.u.uRes, w, h);
    let i = 0; for (const n in tex) { if (!p.u[n]) continue; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(p.u[n], i++); }
    set && set(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  draw(now, view) {
    if (!this.ready) return; const gl = this.gl, P = this.P, f = this.f, T = this.tex, v = view || this.view, W = this.c.width, H = this.c.height;
    let s = 0; for (let i = 0; i < 32; i++) this.B[i] = i < LETTERS ? this.flick(this.L[i], now) : 0; for (let i = 0; i < (this.count || 0); i++) s += this.B[i]; this.sg = this.count ? s / this.count : 0;
    this.pass(P.lit, f.a, {uText: T.text}, u => gl.uniform1fv(u.uB, this.B));
    this.pass(P.blur, f.b, {uTex: f.a.t}, u => gl.uniform2f(u.uDir, .55 / 512, 0)); this.pass(P.blur, f.s, {uTex: f.b.t}, u => gl.uniform2f(u.uDir, 0, .55 / 180));
    this.pass(P.blur, f.m, {uTex: f.s.t}, u => gl.uniform2f(u.uDir, 3.4 / 512, 0)); this.pass(P.blur, f.l, {uTex: f.m.t}, u => gl.uniform2f(u.uDir, 0, 3.4 / 180));
    this.pass(P.blur, f.m, {uTex: f.l.t}, u => gl.uniform2f(u.uDir, 5 / 512, 0)); this.pass(P.blur, f.l, {uTex: f.m.t}, u => gl.uniform2f(u.uDir, 0, 5 / 180));
    const mpp = v.w / W, zTop = v.top !== undefined ? v.top : v.fy * H * mpp, k = v.k || 0, dz = v.dz || 0, sc = [v.cx || 0, zTop - H * mpp / 2 - 1.55], par = v.par || [0, 0], tx = k * (-.56 - sc[0] * (1 - dz / 12)) + par[0], ty = k * (.2 - sc[1] * (1 - dz / 12)) + par[1];
    this.pass(P.main, null, {uAmb: T.amb, uAmbC: T.ambC, uIn: T.in, uInC: T.inC, uSign: T.sign, uData: T.data, uDataC: T.dataC, uRefl: T.refl, uText: T.text, uGS: f.s.t, uGL: f.l.t}, u => {
      gl.uniform4f(u.uView, v.cx || 0, zTop, mpp, 0); gl.uniform2f(u.uT2, tx, ty); gl.uniform1f(u.uDz, dz); gl.uniform2f(u.uDS, this.ds[0], this.ds[1]); const dc = T.dataC.wh || [1, 1]; gl.uniform2f(u.uDC, dc[0], dc[1]); gl.uniform1f(u.uTime, this.still ? 4 : ((now - this.t0) / 1000) % 600);
      gl.uniform1f(u.uOn, this.on); gl.uniform1f(u.uSg, this.sg); gl.uniform1f(u.uMix, this.mix); gl.uniform1f(u.uR0, this.r0); gl.uniform1f(u.uRain, v.rain === undefined ? this.rain : v.rain); gl.uniform1f(u.uAK, v.ak || 1.55);
      gl.uniform3fv(u.uPaint, this.paint); gl.uniform3fv(u.uCol, this.col); gl.uniform1fv(u.uB, this.B);
    });
  }
  step(now) {
    const dt = Math.min(60, now - (this.last || now)); this.last = now;
    if (this.next) {                        // смена заведения: свет гаснет, вещи меняются в темноте
      if (this.on > .03 && !this.still) { this.on *= Math.pow(.02, dt / 260); if (this.on <= .03) this.on = 0; }
      else if (this.mix > .02 && !this.still) this.mix = Math.max(0, this.mix - dt / 150);
      else { const n = this.next; this.next = null; if (n.c) { this.tex.ambC = n.c[0]; this.tex.inC = n.c[1]; this.tex.dataC = n.c[2]; } this.mixT = n.c ? 1 : 0; if (this.still) this.mix = this.mixT; this.paint = n.paint; this.col = n.col; this.onSwap && this.onSwap(); }
    } else {
      this.mix += Math.sign((this.mixT || 0) - this.mix) * Math.min(Math.abs((this.mixT || 0) - this.mix), dt / 220);
      const t = now - (this.onAt || 0); let g = this.onT; if (t < 0) g = this.onPrev || 0; else if (this.onT && t < 520 && !this.still) g = (Math.sin(t * .055) > -.2 ? .75 : .12) * Math.min(1, t / 200);
      this.on += (g - this.on) * (this.still ? 1 : 1 - Math.pow(.001, dt / (this.onT ? 420 : 260))); if (t >= 0) this.onPrev = this.onT;
    }
  }
  snapshot(w, h, view) {
    const W = this.c.width, H = this.c.height, on = this.on, B = this.L.map(l => ({...l})); this.c.width = w; this.c.height = h; this.on = 1; this.L.forEach(l => { l.on = 1; l.t0 = 0; }); const st = this.still; this.still = true;
    this.draw(performance.now(), {rain: 0, ...view}); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(this.c, 0, 0);
    this.still = st; this.L = B; this.on = on; this.c.width = W; this.c.height = H; this.draw(performance.now()); return o;
  }
}
window.Street = Street;
})();
