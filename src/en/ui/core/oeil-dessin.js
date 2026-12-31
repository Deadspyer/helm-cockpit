// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'œil d'Iris, dessiné par la carte graphique : le dessin seul, sans rien savoir de Helm. core/iris-oeil.js l'anime dans Helm,
// hud-oeil.js le recopie par-dessus le jeu.

// Dans l'ordre : le bruit, le relief (fibres, creux, collerette), les reflets de la cornée (planète, étoiles), puis la couleur,
// la voix, la pupille et le halo
const DESSIN = `precision highp float;
varying vec2 v; uniform float uT, uE, uN, uPx, uP, uL; uniform float uB[24]; uniform vec3 uA, uM, uC, uA0, uM0, uC0; uniform vec2 uG; uniform float uF, uO;
#define PI 3.14159265
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p,float per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float x0=mod(i.x,per), x1=mod(i.x+1.,per); return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y); }
float arete(float n){ return 1.-abs(2.*n-1.); }
float bande(float a){ float x=abs(fract(a+.25)*2.-1.)*22.99; int k=int(x); float r=0., r2=0.; for(int i=0;i<24;i++){ if(i==k) r=uB[i]; if(i==k+1) r2=uB[i]; } return mix(r,r2,fract(x)); }
vec4 relief(vec2 q,float pu){
  float r=length(q), a=atan(q.y,q.x)/(2.*PI)+.5, u=clamp((r-pu)/(.985-pu),0.,1.);
  float w=a+(vn(vec2(a*22.,u*3.+3.),22.)-.5)*.016+(vn(vec2(a*60.,u*6.),60.)-.5)*.006;
  float col=.27+.07*(vn(vec2(a*17.,1.),17.)-.5)+.075*(arete(vn(vec2(a*46.,2.),46.))-.5);
  float f1=pow(arete(vn(vec2(w*96.,u*1.6+7.),96.)),2.2), f2=pow(arete(vn(vec2(w*210.,u*2.6+1.),210.)),2.), f3=arete(vn(vec2(w*430.,u*5.),430.));
  float ext=f1*.6+f2*.42+f3*.16, inte=pow(arete(vn(vec2(w*150.,u*2.),150.)),1.6)*.55+f3*.22;
  float d=smoothstep(col-.02,col+.035,u), fib=mix(inte,ext,d);
  float cr=smoothstep(.60,.80,vn(vec2(w*15.,u*3.2+11.),15.))*smoothstep(col,col+.09,u)*smoothstep(.86,.62,u);
  cr=max(cr,smoothstep(.70,.84,vn(vec2(w*31.,u*6.+4.),31.))*smoothstep(col+.02,col+.1,u)*smoothstep(.8,.6,u)*.8);
  float bou=exp(-pow((u-col)/.034,2.)), sil=smoothstep(.5,.9,u)*.10*sin(u*58.+vn(vec2(a*9.,3.),9.)*7.);
  return vec4(fib*(1.-cr*.8)+bou*.42-cr*.75+sil,cr,bou,fib);
}
vec3 reflet(vec2 r){
  vec3 c=vec3(0.);
  vec2 b=r-vec2(.36,-1.02); float d=length(b); c+=vec3(.25,.6,1.)*exp(-abs(d-.62)*38.)*.9*smoothstep(-.5,.35,b.x+.2); c+=vec3(.9,.55,.3)*smoothstep(.62,.45,d)*.12*smoothstep(-.4,.5,b.x+.1);
  vec2 g=floor(r*46.), e=fract(r*46.)-.5; float o=h(g+3.); c+=step(.985,o)*smoothstep(.22,.0,length(e))*(.5+.5*sin(uT*2.+o*90.))*.8;
  return c;
}
void main(){
  vec2 p=v*1.34; float R=length(p); vec3 c=vec3(0.); float al=0.;
  vec2 q=(p-uG*.10); q/=1.-.05*dot(uG,p); float r=length(q), a=atan(q.y,q.x)/(2.*PI)+.5;
  float pu=clamp(.27+uP+.21*uE,.12,.52)+.008*sin(uT*.9)+.004*vn(vec2(a*30.,uT*.5),30.);
  float b=bande(a), u=clamp((r-pu)/(.985-pu),0.,1.);
  float av0=u+(vn(vec2(a*26.,3.),26.)-.5)*.18, w=1.-smoothstep(uF-.16,uF,av0), onde=exp(-pow((av0-uF+.07)/.07,2.)); vec3 cA=mix(uA0,uA,w), cM=mix(uM0,uM,w), cC=mix(uC0,uC,w);
  if(R<1.03){
    float e=.0035; vec4 H=relief(q,pu); float hx=relief(q+vec2(e,0.),pu).x, hy=relief(q+vec2(0.,e),pu).x;
    vec3 n=normalize(vec3(-(hx-H.x)/e*.045,-(hy-H.x)/e*.045,1.)); vec2 lp=vec2(-.55+.1*sin(uT*.35),.75+.06*cos(uT*.3));
    vec3 L=normalize(vec3(lp-q*.6,.85)); float di=max(dot(n,L),0.), sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),26.);
    float pl=vn(vec2(a*7.,u*2.5+5.),7.), z=clamp(u*1.12+(pl-.5)*.55,0.,1.);
    vec3 t=mix(cA,cM,smoothstep(.02,.42,z)); t=mix(t,cC,smoothstep(.38,.9,z)); t=mix(t,cA*1.15,smoothstep(.62,.8,vn(vec2(a*34.,u*7.+2.),34.))*.55*(1.-u));
    t=mix(vec3(dot(t,vec3(.3,.59,.11))),t,1.25); t=max(t,0.); vec3 base=t*t*(.035+1.05*pow(H.w,1.75)); base+=t*t*H.z*.22; base*=mix(1.,.16,H.y); base*=.16+1.15*di*di;
    float caus=smoothstep(.15,1.,dot(normalize(q+1e-4),-normalize(lp)))*smoothstep(.25,.72,u)*smoothstep(1.,.8,u); base+=t*t*caus*(.10+1.1*H.w*H.w); base+=vec3(1.)*sp*.22*(1.-H.y);
    float on=fract(uT*.85), av=exp(-pow((u-on)/.16,2.))*uN+exp(-pow((u-fract(on+.5))/.16,2.))*uN*.7; base+=(t*1.2+.12)*pow(H.w,1.6)*(av*1.5+b*(1.5-u)*1.7); base+=cA*exp(-u*11.)*(.18+uE*1.5); base+=(cC*.8+.2)*onde*(.10+pow(H.w,1.4)*1.15);
    base*=1.-.95*smoothstep(.66,.98,u); base*=smoothstep(-.02,.055,u)*.85+.15; base+=vec3(.42,.16,.07)*exp(-pow(u/.022,2.))*.55*arete(vn(vec2(a*120.,1.),120.));
    float pt=1.-smoothstep(pu-.012,pu+.006,r), rr=r/pu; vec3 fond=vec3(.004,.004,.012)+cC*.05*exp(-rr*rr*3.)*(.4+uE*2.);
    float cr2=smoothstep(.012,.0,abs(rr-.80)-.004)*.35, gr=step(.62,fract(a*72.+uT*.02))*smoothstep(.02,.0,abs(rr-.70)-(.02+.13*b)); fond+=cC*cr2*(.35+uE)+mix(cA,cC,rr)*gr*(.12+1.6*b); base=mix(base,fond,pt);
    vec3 N=normalize(vec3(p*.92,sqrt(max(1.05-dot(p,p)*.85,.02)))); vec3 rf=reflect(vec3(0.,0.,-1.),N); float fr=.10+.9*pow(1.-N.z,3.);
    vec3 re=reflet(rf.xy*.92+uG*.02); base+=re*(.62+.5*fr)*smoothstep(.97,.70,R); float ec=exp(-dot(p-vec2(.42,-.46),p-vec2(.42,-.46))*260.); base+=vec3(1.)*ec*.55; base+=cC*pow(smoothstep(.80,1.,R),3.)*.30*(.5+.5*dot(normalize(p),normalize(vec2(-.6,.8))));
    float bd=1.-smoothstep(.985,1.0+uPx*1.5,R); c=base*bd; al=bd;
  }
  float ho=exp(-max(R-.99,0.)*13.)*step(.97,R); vec3 hc=mix(cC,cA,.35+.35*sin(atan(p.y,p.x)*2.+uT*.4)); c+=hc*ho*(.05+uE*.42+b*.35)*(1.-al)*smoothstep(1.33,1.12,R);
  float pa=atan(p.y,p.x)/(2.*PI)+.5; for(int i=0;i<3;i++){ float fi=float(i), ce=90.+fi*37., id=floor(pa*ce), al2=h(vec2(id,fi+1.)), ph=fract(uT*(.35+al2*.5)+al2*7.), ry=1.+ph*.3, da=(fract(pa*ce)-.5)/ce*2.*PI*R; float d2=length(vec2(da,R-ry)); c+=mix(cA,cC,al2)*step(.55,al2)*smoothstep(.0085*(1.-ph)+.002,0.,d2)*(1.-ph)*min(1.,uN*2.4)*1.6; }
  float ou=uO*1.5-.05, li=1.-smoothstep(ou-.14,ou,R), ec2=exp(-pow((R-ou+.06)/.075,2.))*(1.-uO)*smoothstep(1.33,1.05,R);
  c=mix(vec3(dot(c,vec3(.3,.59,.11)))*.11,c,li)+mix(cA,vec3(1.),.45)*ec2*1.7;
  c*=.82*uL; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(max(c,0.),vec3(1./1.65)); float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c,max(al,m*step(1e-4,1.-al)));
}`;
// De la pupille vers le bord : trois couleurs
const TEINTES = {
  calme: [[1, 0.36, 0.78], [0.42, 0.2, 0.95], [0.12, 0.82, 1]], mefiante: [[0.62, 0.56, 0.66], [0.34, 0.33, 0.46], [0.38, 0.47, 0.56]],
  confiante: [[0.86, 1, 0.42], [0.1, 0.78, 0.4], [0.1, 1, 0.72]], fachee: [[1, 0.5, 0.16], [1, 0.07, 0.08], [0.72, 0.01, 0.1]],
  alerte: [[1, 0.86, 0.3], [1, 0.5, 0.06], [0.8, 0.2, 0.02]], complice: [[1, 0.86, 0.42], [1, 0.38, 0.5], [0.7, 0.16, 0.72]],
};
const PASSE = 0.35; // jusque-là elle se méfie (core/confiance.js) ; au-delà, elle s'ouvre
const mele = (a, b, x) => a.map((l, i) => l.map((v, j) => v + (b[i][j] - v) * x)), va = (a, b, x) => a + (b - a) * x;
// Son humeur de fond → { t : ses trois couleurs, p : sa pupille, l : sa lumière }
export function fondDe({ confiance = 0.45, colere = 0, tendre = false } = {}) {
  const m = Math.min(1, confiance / PASSE), c = Math.max(0, (confiance - PASSE) / (1 - PASSE)), k = Math.min(1, Math.max(0, colere));
  return { t: mele(m < 1 ? mele(TEINTES.mefiante, TEINTES.calme, m) : mele(TEINTES.calme, TEINTES.confiante, c), TEINTES.fachee, k), p: va(va(-0.085, 0, m) + 0.075 * c + (tendre ? 0.04 : 0), -0.13, k), l: va(va(0.66, 1, m), 1, k) };
}
export const REPOS = 4.2, ONDE = 1.3, OUVRE = 0.95, FERME = 0.6, SAUT = 0.22; // l'instant de l'image fixe ; en secondes, une couleur qui gagne tout l'œil, l'allumage et l'extinction ; au-delà de quel écart une couleur change par une onde

// Un œil dans son canevas, ou null si la 3D manque. image(t, dt) : une image de plus ; fixe() : au repos, sans rien animer.
// voix() : ce qui mesure sa voix, ou rien ; fondDuMoment() : son humeur de fond.
// instant() donne tout ce qui fait une image, et copie() la redessine ailleurs à l'identique : c'est l'œil par-dessus le jeu
export function creeOeil(taille, { voix = () => null, fondDuMoment } = {}) {
  const c = document.createElement("canvas"); c.width = c.height = taille; c.setAttribute("aria-hidden", "true");
  const gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const neutre = fondDe(), leFond = () => (fondDuMoment ? fondDuMoment() : neutre), depart = leFond();
  let u = null, humeur = "calme", vise = null, niveau = 0, lent = 0, fd = null, td = null, pupille = depart.p, lumiere = depart.l, dernier = REPOS;
  // Une nouvelle humeur part de la pupille et gagne le bord (front : 0 à 1, sur les couleurs d'avant). Allumé ou éteint : pareil, depuis le centre
  let avant = structuredClone(depart.t), front = 1, ouvert = 1, ouvertVers = 1;
  const teinte = structuredClone(depart.t), but = () => (humeur === "calme" ? leFond() : { t: TEINTES[humeur], p: humeur === "complice" ? 0.07 : -0.05, l: 1 }), regard = [0, 0], bandes = new Float32Array(24);
  function monte() {
    const nuance = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, nuance(gl.VERTEX_SHADER, "attribute vec2 a; varying vec2 v; void main(){ v=a; gl_Position=vec4(a,0.,1.); }")); gl.attachShader(p, nuance(gl.FRAGMENT_SHADER, DESSIN)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("[iris] drawing rejected by the graphics card"); return false; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const k of ["uT", "uE", "uN", "uPx", "uP", "uL", "uB", "uA", "uM", "uC", "uA0", "uM0", "uC0", "uF", "uO", "uG"]) u[k] = gl.getUniformLocation(p, k);
    return true;
  }
  if (!monte()) return null;
  function peins(t) {
    dernier = t;
    if (!u) return;
    gl.viewport(0, 0, taille, taille);
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uE, Math.min(1, lent * 1.25)); gl.uniform1f(u.uN, niveau); gl.uniform1f(u.uPx, 2.68 / taille); gl.uniform1fv(u.uB, bandes); gl.uniform1f(u.uP, pupille - 0.15 * (1 - ouvert) + 0.1 * Math.sin(Math.PI * ouvert)); gl.uniform1f(u.uL, lumiere * (1 + 0.55 * Math.sin(Math.PI * ouvert)));
    gl.uniform1f(u.uF, -0.1 + 1.45 * front); gl.uniform1f(u.uO, 1 - (1 - ouvert) ** 2.5); gl.uniform3fv(u.uA0, avant[0]); gl.uniform3fv(u.uM0, avant[1]); gl.uniform3fv(u.uC0, avant[2]);
    gl.uniform3fv(u.uA, teinte[0]); gl.uniform3fv(u.uM, teinte[1]); gl.uniform3fv(u.uC, teinte[2]); gl.uniform2fv(u.uG, regard);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Sa voix, telle qu'elle sort : sa force, et vingt-quatre bandes des graves aux aigus
  function entends(dt) {
    const an = voix(), k = (a) => 1 - Math.pow(1 - a, dt * 60);
    let e = 0;
    if (an) {
      if (!fd) { fd = new Uint8Array(an.frequencyBinCount); td = new Float32Array(1024); }
      an.getByteFrequencyData(fd); an.getFloatTimeDomainData(td);
      for (const v of td) e += v * v;
      e = Math.min(1, Math.sqrt(e / td.length) * 5.2);
    }
    niveau += (e - niveau) * k(e > niveau ? 0.5 : 0.16); lent += (e - lent) * k(0.1);
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(2 * Math.pow(1.2, i)), z = Math.max(a + 1, Math.floor(2 * Math.pow(1.2, i + 1))); let s = 0;
      if (an) for (let q = a; q < z; q++) s += fd[q] || 0;
      const v = Math.pow(s / (z - a) / 255, 1.7); bandes[i] += (v - bandes[i]) * k(v > bandes[i] ? 0.55 : 0.14);
    }
    return k;
  }
  c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); u = null; });
  c.addEventListener("webglcontextrestored", () => { if (monte()) peins(dernier); });
  return {
    c,
    humeur(h) { humeur = TEINTES[h] ? h : "calme"; },
    regarde(x, y) { vise = x == null ? null : [x, y]; }, // sans rien : il se promène
    image(t, dt) {
      const k = entends(dt), b = but(), n = Math.floor(t / 2.3), la = vise || [Math.sin(n * 12.9) * 0.45, Math.sin(n * 7.7) * 0.3];
      for (const i of [0, 1]) regard[i] += (la[i] - regard[i]) * k(0.12);
      front = Math.min(1, front + dt / ONDE); ouvert = ouvertVers > ouvert ? Math.min(1, ouvert + dt / OUVRE) : Math.max(ouvertVers, ouvert - dt / FERME);
      const loin = Math.max(...b.t.flatMap((x, i) => x.map((v, j) => Math.abs(v - teinte[i][j]))));
      if (loin <= SAUT) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) teinte[i][j] += (b.t[i][j] - teinte[i][j]) * k(0.06);
      else if (front >= 1) { front = 0; for (let i = 0; i < 3; i++) { avant[i] = [...teinte[i]]; teinte[i] = [...b.t[i]]; } } // une onde finit avant que la suivante parte
      pupille += (b.p - pupille) * k(0.09); lumiere += (b.l - lumiere) * k(0.06);
      peins(t);
    },
    fixe() { const fond = leFond(); niveau = lent = 0; bandes.fill(0); regard[0] = regard[1] = 0; humeur = "calme"; fond.t.forEach((x, i) => { teinte[i] = [...x]; }); pupille = fond.p; lumiere = fond.l; front = 1; ouvert = ouvertVers; peins(REPOS); },
    // Allumé ou éteint, depuis le centre ; net : tout de suite, sans animation
    ouvre(oui, net = false) { ouvertVers = oui ? 1 : 0; if (net) ouvert = ouvertVers; },
    ferme: () => !ouvertVers && !ouvert,
    bouge: () => niveau > 0.015 || lent > 0.015,
    // Il reste du chemin : jusqu'où elle regarde, ou jusqu'à son humeur
    regard, vers: () => { const b = but(); return front < 1 || ouvert !== ouvertVers || (!!vise && Math.hypot(vise[0] - regard[0], vise[1] - regard[1]) > 0.012) || Math.abs(b.p - pupille) > 0.003 || Math.abs(b.l - lumiere) > 0.01 || b.t.some((x, i) => x.some((v, j) => Math.abs(v - teinte[i][j]) > 0.012)); },
    instant: () => ({ t: dernier, e: lent, n: niveau, p: pupille, l: lumiere, b: [...bandes], c: [...teinte.flat(), ...avant.flat()], g: [...regard], f: front, o: ouvert }),
    copie(i) { lent = i.e; niveau = i.n; pupille = i.p; lumiere = i.l; bandes.set(i.b); i.c.forEach((v, j) => { const l = Math.floor(j / 3); (l < 3 ? teinte[l] : avant[l - 3])[j % 3] = v; }); front = i.f; ouvert = i.o; regard[0] = i.g[0]; regard[1] = i.g[1]; peins(i.t); },
    jette() { u = null; gl.getExtension("WEBGL_lose_context")?.loseContext(); c.remove(); },
  };
}
