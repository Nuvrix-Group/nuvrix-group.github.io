/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* Cena 3D em WebGL2 puro: o prédio com o N (abertura) e o N nascendo no horizonte (contato).
   A câmera segue a rolagem e termina dentro da faixa do meio do N, na mesma cor da parte clara da página. */
(function () {
  'use strict';
  const cv = document.querySelector('.cena'); if (!cv) return;
  const raiz = document.documentElement, calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) { raiz.classList.add('sem-3d'); return; }

  /* ---------- marca (coordenadas do traço original) ---------- */
  const d = (c, x) => [x, .69 * x + c];
  const PECAS = [
    [[821.4, 246.4], [913, 302.7], [727, 413.4], d(-1.6, 727), d(-1.6, 500), d(38.5, 500), d(38.5, 915.5), d(88.5, 915.5), [362, 338.3], [524, 247.5], [727, 383.4], [727, 304.6]],
    [[915.5, 313.2], d(9.7, 915.5), d(9.7, 813), [813, 374.2]],
    [d(120, 341), d(120, 897.7), d(169.8, 858.3), d(169.8, 341)],
    [d(202, 341), d(202, 834), [728, 841.5], [524.5, 701.1], [524.5, 801.3], [429.3, 858.4], [345.9, 802.9], [524.5, 696.6], d(252, 524.5), d(252, 341)],
    [d(290.8, 341), d(290.8, 442), [442, 733], [341, 793.1]]];
  const LETRAS = [
    [[201, 979], [231, 950], [328, 950], [357.5, 979], [357.5, 1091], [318, 1091], [318, 991.5], [311.5, 985], [247.5, 985], [241, 991.5], [241, 1091], [201, 1091]],
    [[377, 950], [416, 950], [416, 1049.5], [422.5, 1056], [481.5, 1056], [488, 1049.5], [488, 950], [527, 950], [527, 1061], [498, 1091], [406.5, 1091], [377, 1061]],
    [[540, 950], [581.6, 950], [627.2, 1047.7], [672.6, 950], [714.2, 950], [649.3, 1091], [605, 1091]],
    [[755, 950], [831.3, 950], [809, 985], [766, 985], [759, 991.5], [759, 1091], [720, 1091], [720, 984.5]],
    [[844, 901], [883, 901], [883, 936], [844, 936]], [[844, 950], [883, 950], [883, 1091], [844, 1091]],
    [[896, 950], [943.7, 950], [975.5, 989.7], [1007.9, 950], [1055.6, 950], [999.3, 1019.2], [1057.6, 1091], [1008.1, 1091], [975.2, 1049.3], [942.3, 1091], [893.2, 1091], [951.3, 1019.2]]];
  const K = 5.2 / 574.5, CX = 628.2, CY = 668, FUNDO = .34;       /* escala e centro do letreiro */
  const SX = .75, SY = 8.7;                                     /* onde o letreiro fica na parede */
  const V = { x0: -4.8, x1: 6.4, y0: 3.1, y1: 15.6, z1: -17 };   /* volume de cima do prédio */

  /* ---------- shaders ---------- */
  const COMUM = `#version 300 es
precision highp float;
const vec3 LIMA=vec3(.776,1.,.29), CLARO=vec3(.961,.953,.933);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
uniform float uT,uFeixe;uniform vec3 uCam;
/* céu da noite com as faixas da marca atrás do prédio */
vec3 feixes(vec3 ro,vec3 rd,float macio){
  if(rd.z>-.02)return vec3(0);
  vec2 p=(ro+rd*((-30.-ro.z)/rd.z)).xy-vec2(38.,22.);vec2 u=normalize(vec2(1.,.69));
  float a=dot(p,vec2(-u.y,u.x)),l=dot(p,u);vec3 c=vec3(0);
  float corre=smoothstep(-46.,-6.,l+(1.-uFeixe)*-70.)*smoothstep(95.,10.,l);
  float w=max(fwidth(a),.001)+macio;float f1=smoothstep(-w,w,a+2.9)*smoothstep(w,-w,a-2.9);
  float f2=smoothstep(-w,w,a+9.4)*smoothstep(w,-w,a+5.);
  float f3=smoothstep(-w,w,a+14.6)*smoothstep(w,-w,a+11.8);
  c+=LIMA*f1*(.50+.50*smoothstep(-14.,16.,l));c+=CLARO*f2*(.55+.4*smoothstep(-10.,18.,l));c+=CLARO*f3*.22;
  c+=LIMA*.09*exp(-abs(a)*.10);
  return c*corre;}
vec3 ceu(vec3 rd,float det){float h=abs(rd.y);
  vec3 c=mix(vec3(.050,.056,.066),vec3(.010,.011,.015),smoothstep(0.,.62,h));
  if(det>.5){vec2 q=rd.xz/(h+.30)*1.35+vec2(uT*.014,uT*.004);float n=fb(q+fb(q*1.7)*.55);
   float az=atan(rd.x,-rd.z);c+=vec3(.23,.25,.28)*smoothstep(.38,.95,n)*smoothstep(1.,.12,h)*(.55+.75*exp(-pow((az-.35)*1.25,2.)));
   c+=vec3(.040,.052,.044)*exp(-h*7.);
   if(rd.y>0.){float k=az*46.,i=floor(k);float al=.018+.060*pow(h1(vec2(i,3.)),2.2)+.03*h1(vec2(floor(i/3.),8.));float m=smoothstep(.0015,-.0015,h-al);vec2 j=vec2(k*5.,h*330.);float lz=step(.86,h1(floor(j)))*step(.25,fract(j.x))*step(.3,fract(j.y));c=mix(c,vec3(.016,.019,.023)+vec3(.20,.23,.19)*lz*step(h,al-.004),m);}}
  return c;}
`;
  const VS_TELA = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.99999,1.);}`;
  const FS_CEU = COMUM + `in vec2 q;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uTan,uDes;
void main(){vec3 rd=normalize(uF+uR*(q.x-uDes.x)*uTan.x+uU*(q.y-uDes.y)*uTan.y);
 vec3 c=ceu(rd,1.);if(rd.y>0.)c+=feixes(uCam,rd,0.);c+=(h1(gl_FragCoord.xy)-.5)/200.;o=vec4(c,1.);}`;
  const VS = `#version 300 es
in vec3 a;in vec3 n;in vec2 t;in float k;uniform mat4 uVP;uniform vec4 uMod;uniform float uEsp;out vec3 vP,vN;out vec2 vT;out float vK;
void main(){vec3 w=a*uMod.w+uMod.xyz;vP=w;vN=n;vT=t;vK=k;w.y*=uEsp;gl_Position=uVP*vec4(w,1.);}`;
  const FS = COMUM + `in vec3 vP,vN;in vec2 vT;in float vK;out vec4 o;
uniform int uMat;uniform float uLuz[6],uLinha,uEsp,uHaloF;uniform sampler2D uHalo;uniform vec4 uHaloR;
void main(){vec3 cam=uCam;cam.y*=uEsp;vec3 rd=normalize(vP-cam),n=normalize(vN);vec3 c=vec3(0);
 float luz=(uLuz[0]+uLuz[1]+uLuz[2]+uLuz[3]+uLuz[4])*.2;
 if(uMat==3){int i=int(vK+.5);float l=uLuz[i];
   if(n.z>.5)c=mix(vec3(.075,.08,.09),CLARO,l);
   else{float f=vP.z/${FUNDO.toFixed(2)};c=mix(vec3(.05),CLARO*(.20+.34*clamp(f,0.,1.))*(.72+.28*n.y),l);c+=LIMA*.10*max(0.,-n.y)*uLinha;}
   o=vec4(c,1.);return;}
 if(uMat==0){ /* parede do letreiro: placas pretas */
   vec2 g=vT/vec2(2.6,1.32),id=floor(g),f=fract(g);vec2 w=fwidth(g);
   vec2 e=min(f,1.-f)/max(w,vec2(.0001));float j=1.-smoothstep(.3,1.5,min(e.x,e.y));
   float r=h1(id+3.);vec3 b=vec3(.030,.032,.038)*(.7+.75*r);
   vec3 m=normalize(n+vec3((r-.5)*.05,(h1(id+9.)-.5)*.05,0.));vec3 rf=reflect(rd,m);
   float fr=pow(1.-max(dot(-rd,n),0.),3.);
   b+=(ceu(rf,0.)*1.5+feixes(vP,vec3(rf.x,rf.y,-abs(rf.z)),2.)*.12)*(.18+.9*fr);
   b*=1.-j*.72;
   float h=texture(uHalo,(vP.xy-uHaloR.xy)/uHaloR.zw+.5).r;b+=vec3(.62,.70,.58)*h*h*uHaloF*luz;b+=vec3(.20,.22,.19)*h*.30*luz*uHaloF;
   float y=vP.y-${V.y0.toFixed(1)};b+=LIMA*(exp(-y*1.9)*.34+exp(-y*.45)*.055)*uLinha;
   b*=mix(1.,.42,smoothstep(9.,16.,vP.y));c=b;}
 else if(uMat==1){ /* lateral: janelas */
   vec2 g=vT/vec2(1.02,1.56),id=floor(g),f=fract(g);vec2 w=fwidth(g);
   float mx=smoothstep(.055-w.x,.055+w.x,min(f.x,1.-f.x)),my=smoothstep(.045-w.y,.045+w.y,min(f.y,1.-f.y));float vid=mx*my;
   float r=h1(id+17.);vec3 rf=reflect(rd,normalize(n+vec3(0.,(r-.5)*.04,(h1(id)-.5)*.05)));
   float fr=.10+.9*pow(1.-max(dot(-rd,n),0.),3.);
   vec3 b=vec3(.016,.018,.022)+ceu(rf,0.)*1.9*fr;
   float ac=step(.60,h1(vec2(floor(id.x/2.),id.y)+17.));vec3 v=vec3(rd.z,rd.y,abs(rd.x));vec2 it=f+v.xy/max(v.z,.15)*.55*vec2(1.,.62);
   float teto=smoothstep(.10,.0,abs(it.y-.98))*step(.25,fract(it.x*1.5));float sala=smoothstep(-.2,1.1,it.y)*.5+.16*step(.5,h1(id+2.))*smoothstep(.42,.38,it.y);
   vec3 cor=mix(vec3(.55,.62,.60),LIMA*.9,step(.86,h1(id+31.)));b+=cor*ac*(sala*.26+teto*.8)*uLinha*(.5+.5*h1(id+5.));
   b=mix(vec3(.014,.015,.018)+ceu(rf,0.)*.3,b,vid);
   float y=vP.y-${V.y0.toFixed(1)};if(vP.x>${(V.x0 - .1).toFixed(1)})b+=LIMA*(exp(-y*1.7)*.30+exp(-y*.45)*.05)*uLinha;
   b*=mix(1.,.5,smoothstep(8.,16.,vP.y));b*=smoothstep(-34.,-6.,vP.z)*.55+.45;c=b;}
 else if(uMat==2){ /* térreo de vidro aceso por dentro */
   float u=vT.x/1.5,f=fract(u);float w=fwidth(u);float m=smoothstep(.03-w,.03+w,min(f,1.-f));
   vec3 b=LIMA*(.05+.22*smoothstep(3.6,0.,vP.y))*uLinha*(.55+.45*ns(vec2(vT.x*.7,3.)));b+=vec3(.30,.33,.31)*.16*uLinha*smoothstep(1.,3.2,vP.y);
   c=mix(vec3(.012),b,m)+ceu(reflect(rd,n),0.)*.35;}
 else if(uMat==4){ /* faces que só precisam ficar escuras */
   c=vec3(.012,.013,.016);if(n.y<-.5)c+=LIMA*.10*uLinha*smoothstep(6.,0.,min(abs(vP.x-(${V.x0.toFixed(1)})),abs(vP.z)));}
 c=mix(c,vec3(.030,.034,.040),smoothstep(26.,70.,length(vP-cam))*.8);
 o=vec4(c,1.);}`;
  const FS_CHAO = COMUM + `in vec3 vP,vN;in vec2 vT;in float vK;out vec4 o;uniform float uLinha,uLuz[6];
void main(){vec3 v=vP-uCam;float L=length(v),g=1.-abs(v.y)/L;
 float m=fb(vP.xz*.55)*.7+ns(vP.xz*3.1)*.3;float molh=smoothstep(.25,.75,m);
 float a=mix(.96,.34,pow(g,3.2)*(.30+.70*molh));
 vec3 c=vec3(.018,.020,.024)*(.6+.7*m);
 vec2 q=vec2(max(abs(vP.x-1.7)-6.4,0.),max(vP.z-.2,0.));float p=exp(-length(q)*.42)*step(-1.7,vP.z+0.);
 c+=LIMA*p*.13*uLinha*(.5+.8*m);c+=CLARO*exp(-length(vec2(vP.x-1.7,vP.z-3.))*.24)*.05*uLuz[0];
 vec2 k=vP.xz/2.4;vec2 f=abs(fract(k)-.5),w=fwidth(k);float j=1.-smoothstep(.0,1.2,min((.5-f.x)/w.x,(.5-f.y)/w.y));c*=1.-j*.45;
 c=mix(c,vec3(.040,.045,.052),smoothstep(22.,75.,L));a=mix(a,1.,smoothstep(40.,90.,L));o=vec4(c,a);}`;
  const VS_FITA = `#version 300 es
in vec3 a,b;in vec2 s;in vec4 c;uniform mat4 uV,uP;uniform vec4 uMod;uniform float uEsp;out vec2 vS;out vec4 vC;out float vL;
void main(){vec3 A=a,B=b;A.y*=uEsp;B.y*=uEsp;vec4 p=uV*vec4(A,1.),q=uV*vec4(B,1.);float n=-.06;float t=s.y;
 if(p.z>n&&q.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
 float t0=0.,t1=1.;if(p.z>n){t0=(n-p.z)/(q.z-p.z);}if(q.z>n){t1=(n-p.z)/(q.z-p.z);}
 vec3 P=mix(p.xyz,q.xyz,t0),Q=mix(p.xyz,q.xyz,t1);t=mix(t0,t1,s.y);
 vec2 e=normalize(Q.xy/-Q.z-P.xy/-P.z+vec2(1e-6));vec3 M=s.y<.5?P:Q;float larg=c.w*9.+.0016*-M.z*4.;
 M.xy+=vec2(-e.y,e.x)*s.x*larg;vS=vec2(s.x,t);vL=(c.w+.0012*-M.z)/larg;vC=c;gl_Position=uP*vec4(M,1.);}`;
  const FS_FITA = COMUM + `in vec2 vS;in vec4 vC;in float vL;out vec4 o;uniform float uLinha,uForca,uPulso;
void main(){float x=abs(vS.x);float n=smoothstep(vL*1.25,vL*.55,x);float g=exp(-x*5.2)*(1.-x)*.42;
 float d=step(vS.y,uLinha*1.02);float p=exp(-pow((vS.y-fract(uPulso))*13.,2.));
 vec3 c=vC.rgb*max(n,g);c+=(vec3(1.)*n*.55+vC.rgb*g*.8)*p;o=vec4(c*d*uForca,1.);}`;
  const FS_HALO = COMUM + `in vec3 vP,vN;in vec2 vT;in float vK;out vec4 o;uniform sampler2D uHalo;uniform float uHaloF;uniform vec3 uCor;
void main(){float h=texture(uHalo,vT).r;o=vec4(uCor*h*uHaloF,1.);}`;
  /* planeta da parte de contato: disco com luzes de cidade e o contorno verde da marca */
  const FS_ESTRELA = COMUM + `in vec2 q;out vec4 o;uniform vec2 uTan,uAst;uniform float uSobe;
void main(){vec2 p=vec2(q.x*uAst.x,q.y);vec3 c=mix(vec3(.030,.035,.040),vec3(.012,.013,.017),smoothstep(-.4,.9,q.y));
 vec2 s=p*26.,id=floor(s);float r=h1(id);vec2 f=fract(s)-.5-(vec2(h1(id+1.),h1(id+2.))-.5)*.7;c+=vec3(.75,.8,.78)*step(.90,r)*smoothstep(.075,.0,length(f))*(.35+.65*h1(id+4.));
 vec2 u=normalize(vec2(1.,.69));vec2 w=p-vec2(uAst.x*.62,.35);float a=dot(w,vec2(-u.y,u.x)),l=dot(w,u)+(1.-uSobe)*-3.;
 float cor=smoothstep(-1.5,.2,l);c+=vec3(.055,.060,.066)*cor*step(abs(a),.13);c+=vec3(.040,.044,.050)*cor*step(abs(a+.36),.09);c+=vec3(.030,.034,.04)*cor*step(abs(a-.42),.16);
 c+=(h1(gl_FragCoord.xy)-.5)/200.;o=vec4(c,1.);}`;
  const FS_PLANETA = COMUM + `in vec2 q;out vec4 o;uniform vec2 uAst;uniform float uSobe,uAlto;
void main(){vec2 p=vec2(q.x*uAst.x,q.y);float R=max(2.35,uAst.x*1.75);vec2 c0=vec2(0.,uAlto-R);vec2 v=p-c0;float L=length(v),px=fwidth(L);
 float foco=exp(-pow(p.x/(uAst.x*.55+.25),2.));
 float fora=L-R;float at=exp(-max(fora,0.)*13.)*(.20+.80*foco)+exp(-max(fora,0.)*3.6)*.22*foco;
 vec3 atm=LIMA*at*(.35+.65*uSobe);float d=smoothstep(px,-px,fora);
 vec3 c=vec3(0);if(d>0.){float z=sqrt(max(0.,1.-min(1.,L*L/(R*R))));vec3 n=vec3(v/R,z);float ang=uT*.010;
  vec3 m=vec3(n.x*cos(ang)+n.z*sin(ang),n.y*.94-n.z*.34,n.z*cos(ang)-n.x*sin(ang));vec2 s=vec2(atan(m.x,m.z),asin(clamp(m.y,-1.,1.)))*vec2(6.,7.);
  float t=fb(s*.9+4.);float terra=smoothstep(.47,.53,t);
  c=mix(vec3(.010,.014,.018),vec3(.022,.028,.030),terra);
  vec2 k=s*15.;vec2 id=floor(k);float r=h1(id);vec2 f=fract(k)-.5;float den=smoothstep(.45,.75,fb(s*2.3+11.))*terra;
  float cid=step(1.-den*.75,r)*smoothstep(.42,.05,length(f-(vec2(h1(id+3.),h1(id+7.))-.5)*.5));
  c+=mix(LIMA,CLARO,step(.55,h1(id+9.)))*cid*.62*smoothstep(.02,.30,z);
  c+=LIMA*den*.045;
  float rim=pow(1.-z,7.);c+=LIMA*rim*(.12+1.05*foco)*(.35+.65*uSobe);c+=vec3(1.)*pow(1.-z,26.)*foco*.45*uSobe;}
 o=vec4(c*d+atm*(1.-d),d);}`;

  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    ['a', 'n', 't', 'k'].forEach((q, i) => gl.bindAttribLocation(p, i, q)); if (vs === VS_FITA) { gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b'); gl.bindAttribLocation(p, 2, 's'); gl.bindAttribLocation(p, 3, 'c'); }
    gl.linkProgram(p); const u = {}; return { p, u: (n) => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) }; };
  const falhou = (P) => P.some((q) => { if (gl.getProgramParameter(q.p, gl.LINK_STATUS)) return false; console.error('cena:', gl.getAttachedShaders(q.p).map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(q.p)); return true; });

  /* ---------- geometria ---------- */
  const orelhas = (P) => { /* polígono -> triângulos */
    const ar = P.reduce((s, q, i) => { const r = P[(i + 1) % P.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0), I = P.map((_, i) => i); if (ar < 0) I.reverse(); const T = [];
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let g = 0; I.length > 3 && g < 500; g++) for (let i = 0; i < I.length; i++) { const x = I[(i + I.length - 1) % I.length], y = I[i], z = I[(i + 1) % I.length], a = P[x], b = P[y], c = P[z]; if (cr(a, b, c) <= .001) continue;
      if (I.some((k) => k !== x && k !== y && k !== z && cr(a, b, P[k]) > -1e-6 && cr(b, c, P[k]) > -1e-6 && cr(c, a, P[k]) > -1e-6 && !(P[k][0] === a[0] && P[k][1] === a[1]))) continue; T.push(x, y, z); I.splice(i, 1); break; }
    T.push(I[0], I[1], I[2]); return T; };
  const buf = [], faixa = {}; const inicio = () => buf.length / 9;
  const quad = (p, u, v, n, U, W) => { const c = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; for (const [s, t] of c) buf.push(p[0] + u[0] * s + v[0] * t, p[1] + u[1] * s + v[1] * t, p[2] + u[2] * s + v[2] * t, n[0], n[1], n[2], U[0] + (U[1] - U[0]) * s, W[0] + (W[1] - W[0]) * t, 0); };
  const grupo = (nome, f) => { const a = inicio(); f(); faixa[nome] = [a, inicio() - a]; };
  const { x0, x1, y0, y1, z1 } = V, la = x1 - x0, al = y1 - y0;
  grupo('parede', () => quad([x0, y0, 0], [la, 0, 0], [0, al, 0], [0, 0, 1], [0, la], [0, al]));
  grupo('janelas', () => { quad([x0, y0, z1], [0, 0, -z1], [0, al, 0], [-1, 0, 0], [0, -z1], [0, al]); });
  grupo('terreo', () => { quad([x0 + 1.9, 0, -1.8], [la - 1.9, 0, 0], [0, y0, 0], [0, 0, 1], [0, la], [0, y0]); quad([x0 + 1.9, 0, z1], [0, 0, -z1 - 1.8], [0, y0, 0], [-1, 0, 0], [0, 15], [0, y0]); });
  grupo('escuro', () => { quad([x0, y0, 0], [la, 0, 0], [0, 0, z1], [0, -1, 0], [0, 1], [0, 1]); quad([x1, y0, 0], [0, 0, z1], [0, al, 0], [1, 0, 0], [0, 1], [0, 1]); quad([x0, y1, 0], [la, 0, 0], [0, 0, z1], [0, 1, 0], [0, 1], [0, 1]); quad([-40, 0, -4], [40 + x0 + 1.9, 0, 0], [0, .42, 0], [0, 0, 1], [0, 1], [0, 1]); quad([-40, .42, -4], [40 + x0 + 1.9, 0, 0], [0, 0, -1.2], [0, 1, 0], [0, 1], [0, 1]); });
  const solido = (P, k) => { const W = P.map((q) => [(q[0] - CX) * K, (CY - q[1]) * K]), T = orelhas(W); for (const i of T) buf.push(W[i][0], W[i][1], FUNDO, 0, 0, 1, 0, 0, k);
    const ar = W.reduce((s, q, i) => { const r = W[(i + 1) % W.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) > 0 ? 1 : -1;
    W.forEach((q, i) => { const r = W[(i + 1) % W.length], dx = r[0] - q[0], dy = r[1] - q[1], L = Math.hypot(dx, dy) || 1, n = [dy / L * ar, -dx / L * ar, 0]; for (const [p, z] of [[q, 0], [r, 0], [r, FUNDO], [q, 0], [r, FUNDO], [q, FUNDO]]) buf.push(p[0], p[1], z, ...n, 0, 0, k); }); };
  grupo('simbolo', () => PECAS.forEach((q, i) => solido(q, i))); grupo('nome', () => LETRAS.forEach((q) => solido(q, 5)));
  grupo('chao', () => quad([-120, 0, 60], [240, 0, 0], [0, 0, -200], [0, 1, 0], [0, 1], [0, 1]));
  const HL = 11.5, HA = 12.6; /* área do brilho em volta do letreiro */
  grupo('halo', () => quad([-HL / 2, -HA / 2, FUNDO + .02], [HL, 0, 0], [0, HA, 0], [0, 0, 1], [0, 1], [0, 1]));
  const L1 = [.776, 1, .29], B1 = [.80, .84, .82], esc = (c, k) => c.map((v) => v * k);
  const FITAS = [
    [[x0, y0, 0], [x1, y0, 0], L1, .055], [[x0, y0, 0], [x0, y0, z1], L1, .055],
    [[x0, y0, 0], [x0, y1, 0], esc(B1, .34), .014], [[x0, y1, 0], [x1, y1, 0], esc(B1, .30), .014], [[x0, y1, 0], [x0, y1, z1], esc(B1, .30), .014],
    [[x0 - .02, y0 + .2, -3.1], [x0 - .02, y1 - .4, -3.1], L1, .075], [[x0 - .02, y0 + 2.4, -4.46], [x0 - .02, y1 - .4, -4.46], esc(L1, .55), .03], [[x0 - .02, y0 + .2, -9.9], [x0 - .02, y1 - 3, -9.9], esc(L1, .8), .06],
    [[x0 + 1.9, .43, -3.98], [-40, .43, -3.98], L1, .03]];

  let vao, vaoTela, vaoFita, nFita, P1, tex;
  const montar = () => {
    P1 = { ceu: prog(VS_TELA, FS_CEU), obj: prog(VS, FS), chao: prog(VS, FS_CHAO), fita: prog(VS_FITA, FS_FITA), halo: prog(VS, FS_HALO), estrela: prog(VS_TELA, FS_ESTRELA), planeta: prog(VS_TELA, FS_PLANETA) };
    if (falhou(Object.values(P1))) return false;
    const vb = (dados, at, passo) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados), gl.STATIC_DRAW); let o = 0; at.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, passo * 4, o * 4); o += n; }); return v; };
    vao = vb(buf, [3, 3, 2, 1], 9); vaoTela = vb([-1, -1, 3, -1, -1, 3], [2], 2);
    const f = []; for (const [a, b, c, w] of FITAS) for (const s of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) f.push(...a, ...b, ...s, ...c, w); nFita = f.length / 12; vaoFita = vb(f, [3, 3, 2, 4], 12);
    /* brilho do letreiro: a própria marca desfocada, uma vez só */
    const c = document.createElement('canvas'); c.width = 256; c.height = 280; const x = c.getContext('2d'), e = 256 / HL; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 280); x.shadowColor = '#fff'; x.shadowOffsetX = 2000; x.fillStyle = '#fff';
    for (const [bl, ap] of [[14, .55], [34, .6], [60, .7]]) { x.shadowBlur = bl; x.globalAlpha = ap; for (const P of [...PECAS, ...LETRAS]) { x.beginPath(); P.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](128 + (q[0] - CX) * K * e - 2000, 140 + (q[1] - CY) * K * e)); x.closePath(); x.fill(); } }
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.clearColor(.03, .034, .04, 1); return true; };
  if (!montar()) { raiz.classList.add('sem-3d'); return; }

  /* ---------- contas ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sua = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mult = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return o; };

  /* ---------- estado ---------- */
  const est = { luz: [0, 0, 0, 0, 0, 0], linha: 0, feixe: 0, sobe: 0 }; /* a entrada (js/pagina.js) acende as luzes */
  if (calmo.matches) Object.assign(est, { luz: [1, 1, 1, 1, 1, 1], linha: 1, feixe: 1, sobe: 1 });
  let W = 0, H = 0, esc3 = 1, p = 0, alvoP = 0, f = 0, alvoF = 0, mx = 0, my = 0, ax = 0, ay = 0, tempo = 0, ant = 0, rodando = false, parado = calmo.matches, sujo = true, quadros = 0, soma = 0;
  const blocos = { predio: document.querySelector('[data-cena="predio"]'), planeta: document.querySelector('[data-cena="planeta"]') };
  const qual = () => { const v = innerHeight; for (const k in blocos) { const r = blocos[k] && blocos[k].getBoundingClientRect(); if (r && r.bottom > 0 && r.top < v) return k; } return null; };
  const medir = () => { const v = innerHeight, a = blocos.predio.getBoundingClientRect(), b = blocos.planeta.getBoundingClientRect(); alvoP = lim(-a.top / Math.max(1, (a.height - v) * .95)); alvoF = lim((v - b.top) / Math.max(1, b.height)); };
  const tamanho = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width < 800 ? 1.6 : 1.5) * esc3, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; sujo = true; } };

  const predio = () => {
    const asp = W / H, pe = asp < 1.3, larg = lim((asp - .85) / .75), tv = Math.tan((pe ? 27 : 22) * Math.PI / 180), th = tv * asp;
    const g = pe ? 22 : 18.4, perto = Math.min(.16 / (th * .568 + tv * .823), 1.2), q = Math.pow(p, 2.7);
    const dist = g * Math.pow(perto / g, q), fr = sua(.0, .62, p);
    const D0 = uni(pe ? [-.46, -.225, .88] : [-.47, -.29, .84]), dir = uni(mix(D0, [0, 0, 1], fr));
    const bx = SX, by = SY + (CY - (.69 * CX + 144.9)) * K, T = mix(pe ? [.1, 6.1, 0] : [-.1, 6.15, 0], [bx, by, FUNDO], sua(.04, .80, p));
    const s = 1 - sua(.1, .7, p), yaw = ax * .085 * s, pit = ay * .035 * s;
    let dd = [dir[0] * Math.cos(yaw) + dir[2] * Math.sin(yaw), dir[1] + pit, dir[2] * Math.cos(yaw) - dir[0] * Math.sin(yaw)]; let cam = T.map((v, i) => v + uni(dd)[i] * dist); if (cam[1] < .75) cam[1] = .75;
    const F = uni(sub(T, cam)), R = uni(cruz(F, [0, 1, 0])), U = cruz(R, F), dx = (pe ? 0 : .20 + .29 * larg) * (1 - sua(.0, .58, p)), dy = (pe ? .27 : .05) * (1 - sua(0, .55, p));
    const n = .05, z = 220, Vw = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, cam), -dot(U, cam), dot(F, cam), 1]), Pr = new Float32Array([1 / th, 0, 0, 0, 0, 1 / tv, 0, 0, -dx, -dy, -(z + n) / (z - n), -1, 0, 0, -2 * z * n / (z - n), 0]), VP = mult(Pr, Vw);
    const usa = (q) => { gl.useProgram(q.p); gl.uniform1f(q.u('uT'), tempo); gl.uniform1f(q.u('uFeixe'), est.feixe); gl.uniform3fv(q.u('uCam'), cam); gl.uniform1f(q.u('uLinha'), est.linha); return q; };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    let q1 = usa(P1.ceu); gl.uniform3fv(q1.u('uR'), R); gl.uniform3fv(q1.u('uU'), U); gl.uniform3fv(q1.u('uF'), F); gl.uniform2f(q1.u('uTan'), th, tv); gl.uniform2f(q1.u('uDes'), dx, dy); gl.bindVertexArray(vaoTela); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    const objetos = (espelho) => { const o = usa(P1.obj); gl.bindVertexArray(vao); gl.uniformMatrix4fv(o.u('uVP'), false, VP); gl.uniform1f(o.u('uEsp'), espelho); gl.uniform4f(o.u('uMod'), 0, 0, 0, 1); gl.uniform1fv(o.u('uLuz[0]'), est.luz); gl.uniform4f(o.u('uHaloR'), SX, SY, HL, HA); gl.uniform1i(o.u('uHalo'), 0); gl.uniform1f(o.u('uHaloF'), 1 - .72 * sua(.35, .75, p));
      ['parede', 'janelas', 'terreo'].forEach((k, i) => { gl.uniform1i(o.u('uMat'), i); gl.drawArrays(gl.TRIANGLES, ...faixa[k]); }); if (espelho > 0) { gl.uniform1i(o.u('uMat'), 4); gl.drawArrays(gl.TRIANGLES, ...faixa.escuro); }
      gl.uniform1i(o.u('uMat'), 3); gl.uniform4f(o.u('uMod'), SX, SY, 0, 1); gl.drawArrays(gl.TRIANGLES, faixa.simbolo[0], faixa.simbolo[1] + faixa.nome[1]); };
    const fitas = (espelho, forca) => { const o = usa(P1.fita); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(vaoFita); gl.uniformMatrix4fv(o.u('uV'), false, Vw); gl.uniformMatrix4fv(o.u('uP'), false, Pr); gl.uniform1f(o.u('uEsp'), espelho); gl.uniform1f(o.u('uForca'), forca); gl.uniform1f(o.u('uPulso'), tempo * .16); gl.drawArrays(gl.TRIANGLES, 0, nFita); gl.depthMask(true); gl.disable(gl.BLEND); };
    if (cam[1] < 9 || F[1] < -.02) { objetos(-1); fitas(-1, .8);
      const c = usa(P1.chao); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.uniformMatrix4fv(c.u('uVP'), false, VP); gl.uniform1f(c.u('uEsp'), 1); gl.uniform4f(c.u('uMod'), 0, 0, 0, 1); gl.uniform1fv(c.u('uLuz[0]'), est.luz); gl.drawArrays(gl.TRIANGLES, ...faixa.chao); gl.disable(gl.BLEND); }
    objetos(1); fitas(1, 1);
    const hf = .16 * est.luz[2] * (1 - sua(.55, .85, p)); if (hf > .002) { const h = usa(P1.halo); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(vao); gl.uniformMatrix4fv(h.u('uVP'), false, VP); gl.uniform1f(h.u('uEsp'), 1); gl.uniform4f(h.u('uMod'), SX, SY, 0, 1); gl.uniform1i(h.u('uHalo'), 0); gl.uniform1f(h.u('uHaloF'), hf); gl.uniform3f(h.u('uCor'), .95, 1, .9); gl.drawArrays(gl.TRIANGLES, ...faixa.halo); gl.depthMask(true); gl.disable(gl.BLEND); }
  };

  const planeta = () => {
    const asp = W / H, pe = asp < 1.3, deit = asp > 1.6 && innerHeight <= 560, s = est.sobe * (calmo.matches ? 1 : sua(.22, .74, f)), alto = pe ? .12 : .08, tv = Math.tan(14 * Math.PI / 180), th = tv * asp, D = 26, alt = D * tv;
    const usa = (q) => { gl.useProgram(q.p); gl.uniform1f(q.u('uT'), tempo); gl.uniform2f(q.u('uAst'), asp, 1); gl.uniform1f(q.u('uSobe'), s); return q; };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); usa(P1.estrela); gl.bindVertexArray(vaoTela); gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* o N sobe por trás do horizonte e gira até ficar de frente */
    const tam = pe ? Math.min(1, asp * 1.95) * .74 : deit ? .8 : .80, larg = tam * alt / 5.55, y = (alto - .62 * tam + s * (pe ? 1.10 : 1.02) * tam - (deit ? .11 : 0)) * alt, gi = (1 - s) * 1.1 + ax * .16, in1 = ay * .05;
    const cg = Math.cos(gi), sg = Math.sin(gi), ci = Math.cos(in1), si = Math.sin(in1), R3 = new Float32Array([cg, sg * si, -sg * ci, 0, 0, ci, si, 0, sg, -cg * si, cg * ci, 0, deit ? .46 * asp * alt : 0, y, -D, 1]), Pr = new Float32Array([1 / th, 0, 0, 0, 0, 1 / tv, 0, 0, 0, 0, -1.004, -1, 0, 0, -.2, 0]);
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(vao); const VP = mult(Pr, R3), dy = -(CY - 552.4) * K;
    const o = usa(P1.obj); gl.uniform3f(o.u('uCam'), 0, 0, 26); gl.uniform1f(o.u('uLinha'), 1); gl.uniform1f(o.u('uEsp'), 1); gl.uniformMatrix4fv(o.u('uVP'), false, VP); gl.uniform1i(o.u('uMat'), 3); gl.uniform1fv(o.u('uLuz[0]'), [1, 1, 1, 1, 1, 1]); gl.uniform4f(o.u('uMod'), 0, dy * larg, 0, larg); gl.drawArrays(gl.TRIANGLES, ...faixa.simbolo);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const q = usa(P1.planeta); gl.uniform1f(q.u('uAlto'), alto); gl.bindVertexArray(vaoTela); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); };

  const quadro = (t) => { rodando = false; const dt = Math.min(.05, (t - ant) / 1000 || .016); ant = t; const k = qual(); if (!k || document.hidden) return;
    medir(); const am = calmo.matches ? 1 : 1 - Math.exp(-dt * 9); p += (alvoP - p) * am; f += (alvoF - f) * am; ax += (mx - ax) * (1 - Math.exp(-dt * 3.2)); ay += (my - ay) * (1 - Math.exp(-dt * 3.2)); if (!parado) tempo += dt;
    if (Math.abs(alvoP - p) < .0004) p = alvoP;
    if (calmo.matches) p = 0;
    gl.viewport(0, 0, W, H); k === 'predio' ? predio() : planeta(); if (sujo) { sujo = false; raiz.classList.add('com-3d'); }
    /* se o aparelho não acompanha, baixa a resolução aos poucos */
    if (!parado) { quadros++; soma += dt; if (quadros === 45) { const m = soma / 45; if (m > .024 && esc3 > .55) { esc3 = Math.max(.55, esc3 * .82); tamanho(); } quadros = soma = 0; } }
    if (!parado || (!calmo.matches && Math.abs(alvoP - p) > .0004) || Math.abs(alvoF - f) > .0004) pedir(); };
  const pedir = () => { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', () => { tamanho(); pedir(); }); document.addEventListener('visibilitychange', () => { ant = performance.now(); pedir(); });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calmo.matches) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; pedir(); }, { passive: true });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); raiz.classList.remove('com-3d'); raiz.classList.add('sem-3d'); }); cv.addEventListener('webglcontextrestored', () => { if (montar()) { raiz.classList.remove('sem-3d'); sujo = true; pedir(); } });
  tamanho(); medir(); p = alvoP; f = alvoF; pedir();
  window.Cena = { est, pedir, pausar(v) { parado = v; ant = performance.now(); pedir(); }, get parada() { return parado; }, get escala() { return esc3; } };
})();
