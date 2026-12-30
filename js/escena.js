// Cielo, costa, árboles, rampas, boyas y arcos.
import * as THREE from 'three';
import { horneaCielo, mapasSuperficie } from './horno.js';
import { haceDecorado } from './decorado.js';
import { haceColiseo } from './coliseo.js';
import { haceSelva } from './selva.js';
import { haceParque } from './parque.js';
import { haceVenecia } from './venecia.js';
import { linea, NL, punto, relieve, oleaje, mapa, T, TCEL, TMIN, TLADO, rampas, perfilRampa, boyas, arco, meta, cual, CIRCUITOS, azar, ruido, fbm, LARGO, suave } from './circuito.js';

export const SOL = new THREE.Vector3(.52, .62, -.62).normalize();
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ruido que se repite sin costura, en los 4 canales
export function texRuido() {
  const n = 256, d = new Uint8Array(n * n * 4), R = azar(5);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n);
    for (let o = 0, p = 4 << (c === 3 ? 1 : 0), a = 1; p <= 128; p *= 2, a *= .55) {
      const g = Array.from({ length: p * p }, R);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = i * p / n, v = j * p / n, x = u | 0, y = v | 0; let s = u - x, t = v - y; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t);
        const q = (a, b) => g[(b % p) * p + a % p];
        f[j * n + i] += a * ((q(x, y) * (1 - s) + q(x + 1, y) * s) * (1 - t) + (q(x, y + 1) * (1 - s) + q(x + 1, y + 1) * s) * t);
      }
    }
    let mi = 1e9, ma = -1e9; for (const v of f) { mi = Math.min(mi, v); ma = Math.max(ma, v); }
    for (let q = 0; q < n * n; q++) d[q * 4 + c] = 255 * (f[q] - mi) / (ma - mi);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// color del cielo compartido por cielo, niebla y agua
const CIELO0 = /* glsl */`
uniform vec3 sol;
vec3 cieloBase(vec3 d){
  float y=max(d.y,0.), s=max(dot(d,sol),0.);
  vec3 c=mix(vec3(.50,.78,1.02),vec3(.012,.105,.60),pow(min(y*1.55,1.),.60));
  float a=pow(max(dot(normalize(vec2(d.x,d.z)),normalize(sol.xz)),0.),3.);
  c=mix(c,vec3(.86,.97,1.08),(1.-smoothstep(0.,.22,y))*(.18+.22*a));
  c+=vec3(1.,.90,.72)*(pow(s,12.)*.12+pow(s,90.)*.3);
  return c;
}
vec3 niebla(vec3 c, vec3 d, float dist){
  float f=1.-exp(-pow(dist*.00165*(1.+1.9*HUM),1.45));
  return mix(c, mix(cieloBase(normalize(vec3(d.x,max(d.y,0.)*.3+.012,d.z))),vec3(.60,.74,.66),.62*HUM), f);
}`;

// HUM: humedad del aire (selva = 1): la niebla empieza antes y es verdosa
export const GLSL_CIELO = CIELO0.replaceAll('HUM', '0.'), CIELO_MAR = CIELO0.replaceAll('HUM', 'hum').replace('uniform vec3 sol;', 'uniform vec3 sol; uniform float hum;');

const LUZ = /* glsl */`
vec3 ilumina(vec3 alb, vec3 n, float som, float ao){
  float d=max(dot(n,sol),0.)*som;
  return alb*(vec3(2.45,2.2,1.85)*d + mix(vec3(.24,.23,.21),vec3(.42,.56,.76),n.y*.5+.5)*ao);
}`;
const FIN = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;

// levanta el mundo del circuito puesto. Va en un grupo propio, para poder cambiar de uno a otro
export function haceEscena(base, U, r) { const selva = cual === 'selva', tierra = selva || cual === 'bruma', cielo0 = GLSL_CIELO; { const GLSL_CIELO = selva ? CIELO0.replaceAll('HUM', '1.') : cielo0;
  const escena = new THREE.Group(); base.add(escena);
  const res = { boyas: [], sinReflejo: [], aguas: [], grupo: escena }, [supM, norM, ormM] = U.mapas ||= mapasSuperficie(); U.sup ||= { value: supM }; res.norM = norM; res.ormM = ormM;
  // mapa de luz del suelo (0,9 m por punto): sombras blandas de palmeras y gradas, y oclusión en su base. Se pinta mientras se siembra.
  const LM = 1024, [lmC, lm] = lienzo(LM, LM), aL = v => (v - TMIN) / TLADO * LM, mL = LM / TLADO; lm.fillStyle = '#fff'; lm.fillRect(0, 0, LM, LM); lm.lineCap = 'round';
  const lmT = new THREE.CanvasTexture(lmC); lmT.flipY = false; lmT.generateMipmaps = true; lmT.minFilter = THREE.LinearMipmapLinearFilter; U.luzm ||= { value: null }; res.luz = lmT; const caeX = -SOL.x / SOL.y, caeZ = -SOL.z / SOL.y;
  const mancha = (x, z, r, a) => { const X = aL(x), Z = aL(z), R = r * mL, g = lm.createRadialGradient(X, Z, 0, X, Z, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.45, `rgba(0,0,0,${a * .6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); lm.fillStyle = g; lm.fillRect(X - R, Z - R, 2 * R, 2 * R); };
  const sombraPalma = (x, z, s, gi) => { mancha(x, z, 2.2 * s, .5); const X = aL(x), Z = aL(z), h = 8 * s, px = X + caeX * h * mL, pz = Z + caeZ * h * mL; lm.strokeStyle = 'rgba(0,0,0,.34)'; lm.lineWidth = .8 * s; lm.beginPath(); lm.moveTo(X, Z); lm.lineTo(px, pz); lm.stroke(); lm.strokeStyle = 'rgba(0,0,0,.26)'; lm.lineWidth = 1.7 * s; for (let i = 0; i < 9; i++) { const a = gi + i * .698; lm.beginPath(); lm.moveTo(px, pz); lm.lineTo(px + Math.cos(a) * 3.6 * s * mL, pz + Math.sin(a) * 3.6 * s * mL); lm.stroke(); } mancha(x + caeX * h, z + caeZ * h, 3.4 * s, .3); };
  res.sombraCaja = (x, z, yaw, a, l, h) => { const c = Math.cos(yaw), q = Math.sin(yaw); for (let i = 0; i <= 7; i++) { const k = i / 7 * h; lm.fillStyle = 'rgba(0,0,0,.13)'; lm.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], n) => { const X = x + c * u * a / 2 + q * v * l / 2 + caeX * k, Z = z - q * u * a / 2 + c * v * l / 2 + caeZ * k; n ? lm.lineTo(aL(X), aL(Z)) : lm.moveTo(aL(X), aL(Z)); }); lm.fill(); } mancha(x, z, a * .5, .3); };
  // ---- cielo ----
  if (!U.cieloM) {
  U.cieloM = { value: horneaCielo(r, U, cielo0) };
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sol: U.sol, cieloM: U.cieloM },
    vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform vec3 sol; uniform sampler2D cieloM; void main(){ vec3 v=normalize(d); vec3 c=texture2D(cieloM,vec2(atan(v.z,v.x)/6.28318,sqrt(max(asin(v.y),0.)/1.5708))).rgb; float s=dot(v,sol); c+=vec3(9.,7.6,5.6)*smoothstep(.99935,.9997,s); gl_FragColor=vec4(c,1.); ${FIN} }`,
  }));
  cielo.frustumCulled = false; cielo.renderOrder = 2; // el último de lo opaco: solo se pinta donde no hay nada delante
  base.add(cielo); U.cielo = cielo;
  }
  res.cielo = U.cielo;

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: 0, envMapIntensity: .9, ...o });
  if (tierra) {
  // ---- costa ----
  const an = T + 1, vis = new Float32Array(relieve);
  const nor = (i, j) => { const g = (a, b) => vis[Math.min(T, Math.max(0, b)) * an + Math.min(T, Math.max(0, a))]; return new THREE.Vector3(g(i - 1, j) - g(i + 1, j), 2 * TCEL, g(i, j - 1) - g(i, j + 1)).normalize(); };
  const matCosta = new THREE.ShaderMaterial({
    uniforms: { sol: U.sol, ruido: U.ruido, sup: U.sup, luzm: U.luzm },
    vertexShader: `attribute vec2 som; varying vec3 w,n; varying vec2 s; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; n=normal; s=som; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 w,n; varying vec2 s; uniform sampler2D ruido,sup,luzm; ${GLSL_CIELO} ${LUZ}
    void main(){ vec3 N=normalize(n);
      vec4 a=texture2D(ruido,w.xz*.011), b=texture2D(ruido,w.xz*.09), S=texture2D(sup,w.xz*.21);
      float pen=1.-N.y; float h=w.y+(b.r-.5)*1.1;
      // roca: en vertical se proyecta de lado para que no se estire
      vec2 q=abs(N.x)>abs(N.z)?w.zy:w.xy; vec4 e=texture2D(ruido,q*vec2(.035,.11)); vec4 e2=texture2D(ruido,q*vec2(.16,.4));
      vec3 roca=mix(vec3(.19,.145,.105),vec3(.60,.46,.32),smoothstep(.25,.8,e.r*.6+e2.g*.45))*(.6+.6*e2.b);
      vec3 arena=mix(vec3(.46,.34,.17),vec3(.66,.52,.30),b.g)*(.80+.28*S.a);
      arena=mix(arena*vec3(.52,.50,.50),arena,smoothstep(-.05,.55,h));
      vec3 hier=mix(vec3(.045,.075,.018),vec3(.20,.20,.062),smoothstep(.3,.75,a.g*.6+b.b*.4))*(.62+.6*S.a)*(.85+.3*S.b);
      vec3 al=mix(arena,hier,smoothstep(1.0,2.1,h+(a.b-.5)*1.4));
      al=mix(al,roca,smoothstep(.17,.30,pen+(b.a-.5)*.16+(a.b-.5)*.10)*smoothstep(-.2,.5,w.y+.4));
      // normales y rugosidad: arena y hierba desde arriba, roca de lado
      float ro=smoothstep(.1,.25,pen); vec4 S2=ro>.01?texture2D(sup,q*.13):S; vec2 dn=mix((S.rg-.5)*1.1,(S2.rg-.5)*2.4,ro); N=normalize(N+(abs(N.x)>abs(N.z)?vec3(0.,dn.y*ro,dn.x):vec3(dn.x,dn.y*ro,ro>.5?0.:dn.y)));
      float L=texture2D(luzm,(w.xz-(${TMIN.toFixed(1)}))/${TLADO.toFixed(1)}).r, ao=s.y*mix(S.a,S2.a,ro)*(.45+.55*L);
      vec3 v=w-cameraPosition; float D=length(v); v/=D; vec3 col=ilumina(al,N,s.x*L,.35+.75*ao);
      // arena mojada: lisa y oscura, refleja el cielo
      float moj=smoothstep(.62,.02,h)*(1.-ro), fr=.03+.6*pow(1.-max(dot(N,-v),0.),4.); vec3 Rf=reflect(v,normalize(mix(N,vec3(0.,1.,0.),.7))); col=mix(col,cieloBase(vec3(Rf.x,abs(Rf.y),Rf.z)),moj*fr*(1.-S.b*.5));
      col+=vec3(1.9,1.6,1.2)*pow(max(dot(N,normalize(sol-v)),0.),mix(18.,90.,moj))*(moj*.5+.05*(1.-S.b))*s.x*L;
      gl_FragColor=vec4(niebla(col,v,D),1.); ${FIN} }`,
  });
  if (selva) for (const [a, b] of [['vec3(.46,.34,.17),vec3(.66,.52,.30)', 'vec3(.17,.105,.055),vec3(.30,.20,.11)'], ['vec3(.045,.075,.018),vec3(.20,.20,.062)', 'vec3(.016,.040,.010),vec3(.070,.115,.026)'], ['vec3(.19,.145,.105),vec3(.60,.46,.32)', 'vec3(.09,.10,.07),vec3(.36,.34,.26)']]) matCosta.fragmentShader = matCosta.fragmentShader.replace(a, b); // barro, musgo y piedra oscura
  const CH = 28;
  for (let cj = 0; cj < T; cj += CH) for (let ci = 0; ci < T; ci += CH) {
    const pos = [], nr = [], so = [], ix = [], id = new Map();
    const V = (i, j) => {
      const k = j * an + i; if (id.has(k)) return id.get(k);
      const h = vis[k], x = TMIN + i * TCEL, z = TMIN + j * TCEL; const n = nor(i, j); let s = 1;
      for (let q = 1; q < 34; q++) { const r = q * 4.5, y = h + 1 + SOL.y * r, g = mapa(relieve, x + SOL.x * r, z + SOL.z * r); if (g > y) { s = Math.min(s, 1 - Math.min(1, (g - y) / 2.5)); if (s <= 0) break; } }
      let ao = 0; for (let q = 0; q < 8; q++) { const a = q * .785, cx = Math.cos(a), cz = Math.sin(a); let m = 0; for (const r of [5, 11, 22]) m = Math.max(m, (mapa(relieve, x + cx * r, z + cz * r) - h) / r); ao += Math.min(1, m * 1.1); }
      pos.push(x, h, z); nr.push(n.x, n.y, n.z); so.push(s, 1 - ao / 8); id.set(k, pos.length / 3 - 1); return pos.length / 3 - 1;
    };
    for (let j = cj; j < cj + CH; j++) for (let i = ci; i < ci + CH; i++) {
      const q = j * an + i; if (Math.max(vis[q], vis[q + 1], vis[q + an], vis[q + an + 1]) < -1.3) continue;
      const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1);
      if ((i + j) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b);
    }
    if (!ix.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('som', new THREE.Float32BufferAttribute(so, 2)); g.setIndex(ix);
    escena.add(new THREE.Mesh(g, matCosta));
  }
  const som = (x, z, h) => { for (let q = 2; q < 30; q++) { const r = q * 5; if (mapa(relieve, x + SOL.x * r, z + SOL.z * r) > h + 2 + SOL.y * r) return .25; } return 1; };

  // ---- vegetación: tarjetas con hojas pintadas ----
  const [ca, x] = lienzo(1024, 512), R = azar(11);
  const mata = (cx, cy, rx, ry, n, tonos, l, g) => {
    for (let i = 0; i < n; i++) {
      const u = i / n, a = R() * 6.283, r = Math.sqrt(R()), px = cx + Math.cos(a) * r * rx * (.8 + .3 * Math.sin(a * 5 + 1)), py = cy + Math.sin(a) * r * ry * (.8 + .3 * Math.cos(a * 4));
      const luz = .35 + .65 * (1 - (py - cy + ry) / (2 * ry)) * (.45 + .55 * u); const t = tonos[R() * tonos.length | 0];
      x.strokeStyle = `rgb(${t.map(v => v * (luz * .8 + .3) | 0)})`; x.lineWidth = g * (.6 + R() * .8); x.lineCap = 'round';
      const o = -1.57 + (R() - .5) * 2.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(o) * l * (.6 + R()), py + Math.sin(o) * l * (.5 + R() * .7)); x.stroke();
    }
  };
  for (const s of [-1, 1]) for (let i = 0; i < 74; i++) { // hoja de palma: nervio y folíolos
    const u = i / 74, X = 8 + u * 456, l = 105 * Math.pow(Math.sin(Math.min(1, u * 1.08 + .1) * 2.9), .6) * (.85 + R() * .3), t = [[78, 116, 40], [58, 94, 32], [104, 134, 52], [44, 74, 28]][R() * 4 | 0], b = .75 + R() * .5;
    x.strokeStyle = `rgb(${t.map(v => v * b | 0)})`; x.lineWidth = 7.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, 256); x.quadraticCurveTo(X + 22, 256 + s * l * .55, X + 40 + R() * 14, 256 + s * l); x.stroke(); }
  x.strokeStyle = '#8a8a44'; x.lineWidth = 8; x.beginPath(); x.moveTo(2, 256); x.lineTo(466, 256); x.stroke();
  for (let i = 0; i < 7; i++) mata(590 + R() * 250, 300 + R() * 90, 86, 88, 1000, [[98, 118, 52], [130, 138, 70], [70, 92, 42], [150, 140, 80]], 13, 3.4);
  for (let i = 0; i < 400; i++) { const v = 60 + R() * 70; x.fillStyle = `rgb(${v * 1.25 | 0},${v * .88 | 0},${v * .62 | 0})`; x.fillRect(944 + R() * 76, R() * 512, 3 + R() * 6, 20 + R() * 50); }
  const hojas = new THREE.CanvasTexture(ca); hojas.colorSpace = THREE.SRGBColorSpace; hojas.anisotropy = 4;
  const matHoja = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { sol: U.sol, mapa: { value: hojas } },
    vertexShader: `attribute vec3 tinte; varying vec2 u; varying vec3 w,n,ti; void main(){ u=uv; ti=tinte; w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; n=mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 u; varying vec3 w,n,ti; uniform sampler2D mapa; ${GLSL_CIELO} ${LUZ}
    void main(){ vec4 t=texture2D(mapa,u); float A=1.; if(u.x<.915){ if(t.a<.3) discard; A=clamp((t.a-.45)/max(fwidth(t.a),.001)+.5,0.,1.); } vec3 N=normalize(n);
      vec3 al=t.rgb/max(t.a,.5)*ti; float c=dot(N,sol)*.5+.5; vec3 v=w-cameraPosition; float D=length(v);
      vec3 col=al*(vec3(2.7,2.2,1.5)*c*c*ti.r*.8+mix(vec3(.24,.22,.18),vec3(.5,.62,.8),N.y*.5+.5)*.75);
      col+=al*vec3(1.35,1.5,.35)*(pow(max(dot(v/D,sol),0.),4.)*1.5+.30*max(-dot(N,sol),0.))*ti.r; // luz que atraviesa la hoja
      col*=.62+.38*smoothstep(-.2,.75,N.y); // oclusión bajo la copa
      gl_FragColor=vec4(niebla(col,v/D,D),A); ${FIN} }`,
  });
  const forma = f => { const p = [], n = [], u = [], ix = []; f((q, nn, uu) => { const b = p.length / 3; for (let i = 0; i < 4; i++) { p.push(...q[i]); n.push(...nn[i]); u.push(...uu[i]); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; };
  const nrm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
  const carta = (add, c, an_, inc, w, h, u0, u1, v0, v1, cen) => {
    const ca = Math.cos(an_), sa = Math.sin(an_), ci = Math.cos(inc), si = Math.sin(inc);
    const q = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([a, b]) => { const X = a * w / 2, Y = (b - .5) * h; return [c[0] + ca * X - sa * si * Y, c[1] + ci * Y, c[2] + sa * X + ca * si * Y]; });
    add(q, q.map(p => nrm([p[0] - cen[0], p[1] - cen[1] + .6, p[2] - cen[2]])), [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  };
  const palma = forma(add => {
    const tr = [[0, -1, 0, .30], [.35, 2.2, .05, .21], [.95, 5, .12, .17], [1.75, 7.8, .2, .15]], top = [1.8, 8, .2];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const P = (s, a) => { const [cx, y, cz, r] = tr[s]; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; }, a = i * 1.2566, b = a + 1.2566; add([P(k, a), P(k, b), P(k + 1, b), P(k + 1, a)], [a, b, b, a].map(v => [Math.cos(v), .1, Math.sin(v)]), [[.93, 0], [.99, 0], [.99, .5], [.93, .5]]); }
    for (let i = 0; i < 11; i++) { const a = i * 2.4, al = i < 4 ? 1.5 : i < 8 ? .7 : .1, L = 3.7 + (i % 3) * .35, ca = Math.cos(a), sa = Math.sin(a), W = .95;
      const q = t => { const d = L * t * (1 - .12 * t), y = al * t * 1.5 - (2.0 + (i % 2) * .5) * t * t; return [top[0] + ca * d, top[1] + y, top[2] + sa * d]; };
      for (let g = 0; g < 3; g++) { const t0 = g / 3, t1 = (g + 1) / 3, A = q(t0), B = q(t1), e = (P, s) => [P[0] - sa * W * s, P[1] - .16, P[2] + ca * W * s], n = [ca * .35, .9, sa * .35]; add([e(A, -1), e(B, -1), e(B, 1), e(A, 1)], [n, n, n, n], [[t0 * .455, .28], [t1 * .455, .28], [t1 * .455, .72], [t0 * .455, .72]]); } }
  });
  const arbusto = forma(add => { for (let i = 0; i < 3; i++) carta(add, [0, .62, 0], i * 1.047, .06, 2.7, 1.9, .5, .9, .05, .72, [0, -.2, 0]); carta(add, [0, .8, 0], .5, 1.3, 2.4, 2.2, .5, .9, .05, .72, [0, -.2, 0]); });
  // selva: árbol alto con contrafuertes, copa ancha y lianas; y helechos de orilla
  const arbolon = forma(add => {
    const tr = [[0, -1.5, 0, 1.25], [.1, 1.6, 0, .55], [.3, 8, .1, .42], [.2, 13.5, .3, .3]];
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const P = (s, a) => { const [cx, y, cz, r] = tr[s]; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; }, a = i * 1.2566, b = a + 1.2566; add([P(k, a), P(k, b), P(k + 1, b), P(k + 1, a)], [a, b, b, a].map(v => [Math.cos(v), .1, Math.sin(v)]), [[.93, 0], [.99, 0], [.99, 1], [.93, 1]]); }
    for (let i = 0; i < 7; i++) { const a = i * .898, d = i % 2 ? 2.8 : 1.4; carta(add, [.2 + Math.cos(a) * d, 11 + (i % 3) * 1.9, .3 + Math.sin(a) * d], a + 1.57, .22, 9.4, 6.6, .5, .9, .05, .72, [.2, 10.5, .3]); }
    carta(add, [.2, 15.4, .3], .4, 1.35, 9, 8, .5, .9, .05, .72, [.2, 10, .3]); carta(add, [1.3, 6.4, -.6], 1, .1, 5.4, 3.6, .5, .9, .05, .72, [0, 6.5, 0]);
    for (const [x, z, l] of [[2.7, 1.2, 9], [-2.2, 2, 7], [-1.4, -2.6, 10]]) add([[x - .07, 13 - l, z], [x + .07, 13 - l, z], [x + .07, 13, z], [x - .07, 13, z]], Array(4).fill([0, .5, .8]), [[.94, 0], [.96, 0], [.96, 1], [.94, 1]]);
  });
  const helecho = forma(add => { for (let i = 0; i < 8; i++) { const a = i * .785 + .2, ca = Math.cos(a), sa = Math.sin(a), L = 2.1 + (i % 3) * .5, W = .55, q = t => { const d = L * t; return [ca * d, .2 + 2.5 * t - 2.1 * t * t + (i % 2) * .5 * t, sa * d]; }; for (let g = 0; g < 2; g++) { const t0 = g / 2, t1 = t0 + .5, A = q(t0), B = q(t1), e = (P, s) => [P[0] - sa * W * s, P[1] - .1, P[2] + ca * W * s], n = [ca * .3, .9, sa * .3]; add([e(A, -1), e(B, -1), e(B, 1), e(A, 1)], [n, n, n, n], [[t0 * .455, .28], [t1 * .455, .28], [t1 * .455, .72], [t0 * .455, .72]]); } } });
  const distPista = (px, pz) => { let d = 1e9; for (let k = 0; k < NL; k += 3) { const p = linea[k]; d = Math.min(d, Math.hypot(p.x - px, p.z - pz) - p.w); } return d; };
  const sect = (px, pz) => (px < -150 ? 0 : px < 130 ? 1 : 2) + 3 * (pz < -110 ? 0 : pz < 110 ? 1 : 2);
  const siembra = (geo, mat, n, prueba, esc) => {
    const L = Array.from({ length: 9 }, () => []); let k = 0, vueltas = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    while (k < n && vueltas++ < n * 60) {
      const px = TMIN + 20 + R() * (TLADO - 40), pz = TMIN + 20 + R() * (TLADO - 40), h = mapa(relieve, px, pz); if (h < .7) continue;
      const d = distPista(px, pz); if (!prueba(h, d, px, pz)) continue;
      const s = esc[0] + R() * (esc[1] - esc[0]); E.set((R() - .5) * .16, R() * 6.28, (R() - .5) * .16);
      const m = M.compose(new THREE.Vector3(px, h - .15, pz), Q.setFromEuler(E), new THREE.Vector3(s, s * (.85 + R() * .35), s)).clone(), t = .78 + R() * .4, so = som(px, pz, h);
      if (geo === palma) sombraPalma(px, pz, s, E.y); else if (geo === arbolon) { mancha(px, pz, 6 * s, .55); mancha(px + caeX * 12 * s, pz + caeZ * 12 * s, 6 * s, .5); } else mancha(px, pz, 1.5 * s, .34); L[sect(px, pz)].push([m, [t * (.45 + .55 * so) * (selva ? .74 : 1.05), t * (.6 + .4 * so) * (selva ? .98 : 1), t * .92 * (.7 + .3 * so) * (selva ? .72 : 1)]]); k++;
    }
    for (const l of L) if (l.length) {
      const g = geo.clone(), im = new THREE.InstancedMesh(g, mat, l.length), c = new Float32Array(l.length * 3);
      l.forEach(([m, t], i) => { im.setMatrixAt(i, m); c.set(t, i * 3); }); g.setAttribute('tinte', new THREE.InstancedBufferAttribute(c, 3)); im.computeBoundingSphere(); escena.add(im); if (geo === arbusto || geo === helecho) res.sinReflejo.push(im);
    }
  };
  if (selva) {
    siembra(arbolon, matHoja, 900, (h, d, a, b) => d > 5.5 && d < 48 && R() < 1.15 - d * .02 && !(a > 296 && Math.abs(b - 172) < 46), [.7, 1.5]); siembra(palma, matHoja, 170, (h, d) => d > 5 && d < 30, [.8, 1.3]);
    siembra(arbusto, matHoja, 1000, (h, d) => d > 4.5 && d < 30, [1.2, 3.2]); siembra(helecho, matHoja, 950, (h, d) => d > 3.6 && d < 20, [.8, 1.7]);
  } else {
  siembra(palma, matHoja, 430, (h, d, a, b) => d > 7 && d < 130 && fbm(a * .02, b * .02) > .42 + d * .0009, [.85, 1.5]);
  siembra(arbusto, matHoja, 1300, (h, d) => d > 5 && d < 70 && h > 1.3, [.7, 1.7]);
  }

  // ---- rocas ----
  const roca = (r, det, k, s) => { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = 1 + (fbm(a * k + s, b * k * 1.6 + c * k) - .5) * .75; p.setXYZ(i, a * q, b * q, c * q); } g.computeVertexNormals(); return g; };
  const matRoca = new THREE.ShaderMaterial({
    uniforms: { sol: U.sol, ruido: U.ruido, sup: U.sup },
    vertexShader: `varying vec3 w,n; void main(){ vec4 p=vec4(position,1.); vec3 m=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p; m=mat3(instanceMatrix)*m;
      #endif
      w=(modelMatrix*p).xyz; n=normalize(mat3(modelMatrix)*m); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 w,n; uniform sampler2D ruido,sup; ${GLSL_CIELO} ${LUZ}
    void main(){ vec3 N=normalize(n); vec2 q=abs(N.x)>abs(N.z)?w.zy:w.xy; if(N.y>.7) q=w.xz; vec4 e=texture2D(ruido,q*vec2(.05,.13)), f=texture2D(sup,q*vec2(.16,.22));
      vec3 al=mix(vec3(.29,.23,.17),vec3(.62,.51,.38),e.r*.7+f.g*.35)*(.45+.75*f.a); float hu=1.-smoothstep(.1,1.3,w.y+f.b*.7); al*=1.-.58*hu; al=mix(al,vec3(.16,.19,.07),smoothstep(.62,.9,N.y+e.g*.3-.1)*smoothstep(3.,8.,w.y)*.8);
      N=normalize(N+vec3(f.r-.5,(f.g-.5)*.6,f.g-.5)*1.9); vec3 v=w-cameraPosition; float D=length(v); v/=D;
      vec3 col=ilumina(al,N,1.,f.a*(.5+.5*smoothstep(-.6,.5,N.y)))+vec3(1.8,1.6,1.3)*pow(max(dot(N,normalize(sol-v)),0.),mix(14.,70.,hu))*(.04+.5*hu*(1.-f.b));
      gl_FragColor=vec4(niebla(col,v,D),1.); ${FIN} }`,
  });
  const lr = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < 9000 && lr.length < 210; i++) {
    const px = TMIN + 20 + R() * (TLADO - 40), pz = TMIN + 20 + R() * (TLADO - 40), h = mapa(relieve, px, pz); if (h < -.6 || h > 1.6 || distPista(px, pz) < 3) continue;
    const s = .5 + R() * R() * 3; E.set(R() * 6, R() * 6, R() * 6); lr.push(M.compose(new THREE.Vector3(px, h - s * .25, pz), Q.setFromEuler(E), new THREE.Vector3(s * (1 + R() * .7), s * (.7 + R() * .4), s)).clone());
  }
  const ir = new THREE.InstancedMesh(roca(1, 1, .9, 3), matRoca, lr.length); lr.forEach((m, i) => ir.setMatrixAt(i, m)); ir.frustumCulled = false; escena.add(ir);
  if (arco) { // arco de roca natural
    const g = new THREE.TorusGeometry(17, 5.6, 12, 34, Math.PI * 1.16), p = g.attributes.position; g.rotateZ(-Math.PI * .08);
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = (fbm(a * .16 + 4, b * .2 + c * .16) - .5) * 5, l = Math.hypot(a, b) || 1; p.setXYZ(i, a + a / l * q * .4, b * .92 + b / l * Math.abs(q) + 1, c * 1.25 + q); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, matRoca); m.position.set(arco.x, -1.5, arco.z); m.rotation.y = arco.yaw; escena.add(m);
  }

  // ---- objetos con material estándar ----
  if (!selva) { // faro
    const g = new THREE.LatheGeometry([[2.6, 0], [2.3, 1], [1.75, 11], [2.3, 11.2], [2.3, 11.8], [1.2, 11.8], [1.2, 13.8], [1.5, 13.9], [.1, 15.4]].map(([a, b]) => new THREE.Vector2(a, b)), 20), c = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); c.push(...(y > 11.1 ? [.55, .11, .07] : [.9, .87, .8])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const f = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: .8 })); f.position.set(356, mapa(relieve, 356, -40) - .6, -40); escena.add(f);
  }
  }
  { // rampas: pontón con flechas
    const R = azar(12), [c, k] = lienzo(256, 512); const [fr, c1, c2, c3] = { bruma: ['#c9c4b6', '#d9cf1e', '#e0692a', '#c8391c'], coliseo: ['#e4dac2', '#1a8f93', '#7c1f33', '#d9b25a'], selva: ['#9c7448', '#f0c332', '#1f7f56', '#c8391c'], parque: ['#f4f1e6', '#ffd21e', '#ff4f8a', '#18a7d8'], venecia: ['#a9805a', '#f0e4c8', '#a3262a', '#d9a63a'] }[cual]; k.fillStyle = fr; k.fillRect(0, 0, 256, 512); if (selva) for (let i = 0; i < 26; i++) { k.fillStyle = `rgba(${i % 3 ? '60,36,16' : '210,170,116'},${.12 + R() * .2})`; k.fillRect(0, i * 19.7, 256, 18); k.fillStyle = 'rgba(30,16,6,.75)'; k.fillRect(0, i * 19.7 + 17, 256, 3); } // troncos
    for (let i = 0; i < 22; i++) { k.fillStyle = `rgba(60,50,40,${.05 + R() * .09})`; k.fillRect(0, i * 23.3, 256, 2); } for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(70,60,50,${R() * .09})`; k.fillRect(R() * 256, R() * 512, 20 + R() * 40, 1.5); }
    for (let i = 0; i < 90; i++) { const X = R() * 256, Y = R() * 512, q = 12 + R() * 34, g = k.createRadialGradient(X, Y, 0, X, Y, q), v = R() < .5 ? '255,252,240' : '96,92,84'; g.addColorStop(0, `rgba(${v},.22)`); g.addColorStop(1, `rgba(${v},0)`); k.fillStyle = g; k.fillRect(X - q, Y - q, 2 * q, 2 * q); }
    for (const X of [22, 92, 138, 208]) for (let i = 0; i < 13; i++) { k.fillStyle = i % 2 ? c1 : c2; k.globalAlpha = .86; const y = 508 - i * 39; k.beginPath(); k.moveTo(X, y); k.lineTo(X + 13, y - 12); k.lineTo(X + 26, y); k.lineTo(X + 26, y - 39); k.lineTo(X + 13, y - 51); k.lineTo(X, y - 39); k.fill(); } k.globalAlpha = 1;
    k.fillStyle = c3; k.fillRect(0, 0, 256, 9); k.fillStyle = '#26323a'; k.fillRect(0, 0, 7, 512); k.fillRect(249, 0, 7, 512);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; res.texRampa = tx; const m1 = std(0xffffff, { map: tx, roughness: .8, normalMap: norM, roughnessMap: ormM, normalScale: new THREE.Vector2(.55, .55) }), m2 = std(0x2b3a42, { roughness: .8 });
    for (const r of rampas) {
      const n = 14, p = [], u = [], ix = [], p2 = [], ix2 = [], Y = t => -.55 + (r.h + .55) * perfilRampa(t);
      for (let i = 0; i <= n; i++) { const t = i / n; for (const s of [-1, 1]) { p.push(s * r.a / 2, Y(t), t * r.l); u.push(s < 0 ? 1 : 0, t); p2.push(s * r.a / 2, Y(t), t * r.l, s * r.a / 2 * .97, -1.4, t * r.l); } }
      for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); const b = i * 4; ix2.push(b, b + 1, b + 4, b + 1, b + 5, b + 4, b + 2, b + 6, b + 3, b + 3, b + 6, b + 7); } const b = n * 4; ix2.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g2.setIndex(ix2); const g3 = g2.toNonIndexed(); g3.computeVertexNormals();
      m2.side = THREE.DoubleSide; const G = new THREE.Group(); const su = new THREE.Mesh(g, m1); su.receiveShadow = true; G.add(su, new THREE.Mesh(g3, m2)); G.position.set(r.x, r.y, r.z); G.rotation.y = r.yaw; escena.add(G);
    }
  }
  { // boyas con flecha grande: la flecha dice por dónde pasar
    const tri = (e, x0) => new THREE.Shape([[x0, -1.25 * e], [x0 + 2.35 * e, 0], [x0, 1.25 * e]].map(v => new THREE.Vector2(...v)));
    const gf = new THREE.ExtrudeGeometry(tri(1, 0), { depth: .3, bevelEnabled: true, bevelSize: .08, bevelThickness: .06, bevelSegments: 1 }); gf.translate(0, 0, -.15);
    const ne = new THREE.ShapeGeometry(tri(.70, .22)), fle = new THREE.ShapeGeometry(new THREE.Shape([[.34, -.62], [1.55, 0], [.34, .62], [.72, 0]].map(v => new THREE.Vector2(...v))));
    const gb = new THREE.CylinderGeometry(.26, .98, 7.4, 4, 1); gb.rotateY(Math.PI / 4); gb.translate(0, 3.6, 0); const gn = gb.toNonIndexed(); gn.computeVertexNormals();
    const gb2 = new THREE.TorusGeometry(1.15, .52, 10, 20); gb2.rotateX(Math.PI / 2); gb2.translate(0, .15, 0); const gp = new THREE.CylinderGeometry(.24, .24, .55, 8); gp.translate(0, 7.5, 0); const gr = new THREE.PlaneGeometry(.55, 5.8);
    const gris = std(0x3a4148, { roughness: .6 }), negro = new THREE.MeshBasicMaterial({ color: 0x0c1012, side: THREE.DoubleSide }), punta = std(0xff2a18, { emissive: 0x700c04 });
    const mat = { r: std(0xe01b1b, { roughness: .35, emissive: 0x500404 }), a: std(0xffc400, { roughness: .35, emissive: 0x4a3000 }) };
    const matF = { r: new THREE.MeshBasicMaterial({ color: 0xff2a20, side: THREE.DoubleSide }), a: new THREE.MeshBasicMaterial({ color: 0xffd800, side: THREE.DoubleSide }) };
    for (const b of boyas) {
      const G = new THREE.Group(), c = new THREE.Mesh(gn, mat[b.c]), an2 = new THREE.Mesh(gb2, gris), pu = new THREE.Mesh(gp, punta); for (const s of [-1, 1]) { const q = new THREE.Mesh(gr, negro); q.position.set(0, 3.2, s * .52); q.rotation.x = -s * .075; G.add(q); }
      // el jugador la mira en el sentido de la marcha: su derecha es -x en local
      const F = new THREE.Group(), s = b.c === 'r' ? -1 : 1; F.add(new THREE.Mesh(gf, matF[b.c])); for (const z of [-.24, .24]) { const n = new THREE.Mesh(ne, negro), f = new THREE.Mesh(fle, matF[b.c]); n.position.z = z; f.position.z = z * 1.08; F.add(n, f); } F.position.y = 5.9; F.scale.set(s * 1.25, 1.25, 1.25); G.add(pu);
      G.add(c, an2, F); if (!tierra) G.scale.setScalar(.72); G.position.set(b.x, b.n, b.z); G.rotation.y = b.yaw; escena.add(G); res.boyas.push({ G, F, b, fase: b.s % 6 });
    }
  }
  { // arco de salida hinchable
    const [c, k] = lienzo(1024, 128); k.fillStyle = '#0b2b3a'; k.fillRect(0, 0, 1024, 128); for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { k.fillStyle = '#f6f3ea'; k.fillRect(i * 16, j * 12, 16, 12); k.fillRect(i * 16, 104 + j * 12, 16, 12); }
    k.fillStyle = '#ff5a2b'; k.font = 'italic 700 76px "Barlow Condensed", Impact, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('SPLASH JET', 512, 67, 380); k.fillStyle = '#f6f3ea'; k.font = '700 40px "Barlow Condensed", sans-serif'; k.fillText(CIRCUITOS[cual].toUpperCase(), 158, 67, 260); k.fillText('SALIDA · META', 866, 67, 260);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const G = new THREE.Group(), n = std(0xff5a2b, { roughness: .35 }), o = std(0xf6f3ea, { roughness: .4 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.15 - i * .06, 1.25 - i * .06, 2.7, 16), i % 2 ? o : n); m.position.set(s * 13, i * 2.6 + .2, 0); G.add(m); }
    const v = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 24, 6, 16), n); v.rotation.z = Math.PI / 2; v.position.y = 10.6; G.add(v);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(21, 2.6), std(0xffffff, { map: tx })); p.position.set(0, 9.3, s * 1.12); if (s < 0) p.rotation.y = Math.PI; G.add(p); }
    G.position.set(meta.x, 0, meta.z); G.rotation.y = meta.yaw; escena.add(G);
  }
  if (tierra) { // paneles de curva en la orilla
    const pan = []; for (let i = 0; i < NL; i += 1) { const a = linea[i], b = linea[(i + 14) % NL], g = a.dx * b.dz - a.dz * b.dx; if (Math.abs(g) > .52 && (selva ? !a.n : a.x < 215) && (!pan.length || a.s - pan[pan.length - 1].s > 44)) pan.push({ s: a.s, d: Math.sign(g) }); }
    const tex = d => { const [c, k] = lienzo(256, 96); k.fillStyle = '#0b2b3a'; k.fillRect(0, 0, 256, 96); k.fillStyle = '#ffe9c9'; for (let i = 0; i < 3; i++) { const X = 36 + i * 72, q = d > 0 ? 1 : -1; k.beginPath(); const C = X + 20; k.moveTo(C - 18 * q, 10); k.lineTo(C + 8 * q, 10); k.lineTo(C + 34 * q, 48); k.lineTo(C + 8 * q, 86); k.lineTo(C - 18 * q, 86); k.lineTo(C + 8 * q, 48); k.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .6 }); };
    const mm = { 1: tex(1), '-1': tex(-1) }, g = new THREE.PlaneGeometry(6.4, 2.4), gp = new THREE.CylinderGeometry(.1, .1, 3), mp = std(0x4a4038);
    for (const p of pan) {
      const o = punto(p.s + 30, 0), q = punto(p.s + 30, -p.d * (o.w + 5)), ap = punto(p.s - 12, 0), h = mapa(relieve, q.x, q.z), G = new THREE.Group(), m = new THREE.Mesh(g, mm[p.d]); m.position.y = 2.6; G.add(m); for (const s of [-2.6, 2.6]) { const e = new THREE.Mesh(gp, mp); e.position.set(s, 1, -.08); G.add(e); }
      if (h > 5) continue; G.position.set(q.x, Math.max(h, 0), q.z); G.rotation.y = Math.atan2(ap.x - q.x, ap.z - q.z); escena.add(G);
    }
  }
  const util = { GLSL_CIELO, LUZ, FIN, sombraCaja: res.sombraCaja, lienzo, res, lm, aL, mL }; res.decorado = { bruma: haceDecorado, coliseo: haceColiseo, selva: haceSelva, parque: haceParque, venecia: haceVenecia }[cual](escena, U, util); lmT.needsUpdate = true;
  return res;
} }
