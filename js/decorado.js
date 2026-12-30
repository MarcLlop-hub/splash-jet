// Ambiente de carrera: gradas, barcos, cabañas y flotadores. Todo con marcas propias.
import * as THREE from 'three';
import { punto, linea, NL, relieve, mapa } from './circuito.js';

// material de las construcciones: color por punto, dibujo de una textura y la luz de la casa
export const matObra = (U, tx, { GLSL_CIELO, LUZ, FIN }) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { sol: U.sol, mapa: { value: tx } },
    vertexShader: `attribute vec3 color; varying vec3 w,n,co; varying vec2 u; void main(){ vec4 p=vec4(position,1.); vec3 m=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p; m=mat3(instanceMatrix)*m;
      #endif
      w=(modelMatrix*p).xyz; n=mat3(modelMatrix)*m; co=color; u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 w,n,co; varying vec2 u; uniform sampler2D mapa; ${GLSL_CIELO} ${LUZ}
    void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; vec3 v=w-cameraPosition; float D=length(v); gl_FragColor=vec4(niebla(ilumina(co*texture2D(mapa,u).rgb,N,1.,1.),v/D,D),1.); ${FIN} }` });

// constructor de cajas y paneles que acaban en una sola malla
export class Obra {
  constructor(filas = 5) { this.F = 1 / filas; this.p = []; this.c = []; this.u = []; this.C = new THREE.Color(); }
  cara(a, b, d, e, col, fila = -1, rep = 1) { const F = this.F, C = this.C.set(col), U4 = fila < 0 ? [[.5, .05], [.5, .05], [.5, .05], [.5, .05]] : [[0, 1 - (fila + .97) * F], [rep, 1 - (fila + .97) * F], [rep, 1 - (fila + .03) * F], [0, 1 - (fila + .03) * F]], V = [a, b, d, e]; for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...V[i]); this.c.push(C.r, C.g, C.b); this.u.push(...U4[i]); } }
  caja(x, y, z, a, h, l, col) { const X = a / 2, Z = l / 2, P = (i, j, q) => [x + i * X, y + j * h, z + q * Z]; this.cara(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), col); this.cara(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), col); this.cara(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), col); this.cara(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), col); this.cara(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), col); }
  punta(x, y, z, a, h, l, col) { const X = a / 2, Z = l / 2, t = [x, y + h, z]; for (const [i, j, q, r] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) this.cara([x + i * X, y, z + j * Z], [x + q * X, y, z + r * Z], t, t, col); }
  casco(l, a, h, col, bajo) { const N = 9, f = t => Math.sin(Math.min(1, t * 1.55) * 1.57) * a / 2 * (t > .97 ? .96 : 1); for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, z0 = l / 2 - t0 * l, z1 = l / 2 - t1 * l, y = t => h + (1 - t) * h * .35; for (const s of [-1, 1]) { const A = [s * f(t0), y(t0), z0], B = [s * f(t1), y(t1), z1], q = .72; this.cara([s * f(t0) * q, -.7, z0 - .4], [s * f(t1) * q, -.7, z1 - .4], [B[0] * .95, h * .45, z1], [A[0] * .95, h * .45, z0], bajo); this.cara([A[0] * .95, h * .45, z0], [B[0] * .95, h * .45, z1], B, A, col); } this.cara([-f(t0), y(t0) - .1, z0], [f(t0), y(t0) - .1, z0], [f(t1), y(t1) - .1, z1], [-f(t1), y(t1) - .1, z1], 0xd8d0bd); } this.cara([-f(1), -.7, -l / 2], [f(1), -.7, -l / 2], [f(1), h, -l / 2], [-f(1), h, -l / 2], col); }
  // oclusión: lo de dentro y lo de abajo recibe menos cielo
  ocluye(f) { for (let i = 0; i < this.p.length; i += 3) { const k = f(this.p[i], this.p[i + 1], this.p[i + 2]); for (let q = 0; q < 3; q++) this.c[i + q] *= k; } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); return g; }
}
// agua que cae: cascadas, cubos y fuentes
export const aguaCae = (U, { GLSL_CIELO, FIN }) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { sol: U.sol, ruido: U.ruido, t: U.t }, vertexShader: `varying vec2 u; varying vec3 w; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 u; varying vec3 w; uniform sampler2D ruido; uniform float t; ${GLSL_CIELO}
    void main(){ float c=w.y*.028+t*.42; float a=texture2D(ruido,vec2(u.x*.9,c)).r, b=texture2D(ruido,vec2(u.x*2.6+.3,c*2.1+t*.2)).g, d=texture2D(ruido,vec2(u.x*6.,c*3.2)).a; float f=a*.45+b*.35+d*.3;
      vec3 col=mix(vec3(.22,.38,.36),vec3(.95,1.02,1.03),smoothstep(.32,.68,f)); float borde=smoothstep(0.,.10,u.x+(b-.5)*.08)*smoothstep(1.,.90,u.x+(a-.5)*.08); float al=borde*(.72+.28*smoothstep(.3,.55,f)); al*=smoothstep(0.,.02,u.y);
      vec3 v=w-cameraPosition; float D=length(v); gl_FragColor=vec4(niebla(col*.92,v/D,D),al); ${FIN} }` });
// flotadores amarillos que marcan los lados de la pista
export function flotadores(escena, mat, cada = 21, sep = 2) {
  const flot = []; let u = -99; for (let i = 0; i < NL; i++) { const a = linea[i]; if (a.s - u < cada) continue; u = a.s; for (const l of [-1, 1]) { const q = punto(a.s, l * (a.w + sep)); if (!a.n && !a.hueco && mapa(relieve, q.x, q.z) < -2.2) flot.push([q.x, q.z]); } }
  const e = new THREE.IcosahedronGeometry(.72, 2), n = e.attributes.position.count, C = new THREE.Color(0xe4f012), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([C.r, C.g, C.b], i * 3); e.setAttribute('color', new THREE.BufferAttribute(col, 3)); e.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(.5).map((v, i) => i % 2 ? .05 : .5), 2)); e.computeVertexNormals();
  const im = new THREE.InstancedMesh(e, mat, flot.length), M = new THREE.Matrix4(); flot.forEach(([x, z], i) => im.setMatrixAt(i, M.makeTranslation(x, .15, z))); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); escena.add(im);
  return (x, z, agua) => { let s = false; flot.forEach(([a, b], i) => { if (Math.abs(a - x) < 110 && Math.abs(b - z) < 110) { im.instanceMatrix.array[i * 16 + 13] = agua(a, b) + .15; s = true; } }); if (s) im.instanceMatrix.needsUpdate = true; };
}

export function haceDecorado(escena, U, { GLSL_CIELO, LUZ, FIN, sombraCaja }) {
  // una sola textura con las pancartas y una zona blanca para lo demás
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, 1024, 320);
  k.textAlign = 'center'; k.textBaseline = 'middle';
  [['SPLASH JET', '#e8401c', '#fff'], ['LEVANTE', '#123a9c', '#ffd21f'], ['CALA BRUMA', '#f2c21a', '#14202c'], ['COPA BRUMA', '#f4f1e8', '#c81e2c']].forEach(([t, f, l], i) => { k.fillStyle = f; k.fillRect(0, i * 64, 1024, 64); k.fillStyle = l; k.font = 'italic 700 54px "Barlow Condensed", Impact, sans-serif'; for (let x = 0; x < 3; x++) k.fillText(t, 171 + x * 341, i * 64 + 35); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = THREE.RepeatWrapping;
  const mat = matObra(U, tx, { GLSL_CIELO, LUZ, FIN });
  const pon = (o, x, y, z, yaw) => { const m = new THREE.Mesh(o.isBufferGeometry ? o : o.geo(), mat); m.position.set(x, y, z); m.rotation.y = yaw; escena.add(m); return m; };
  const R = (() => { let s = 9; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  // ---- gradas de tres pisos con carpas; el público son puntitos de color ----
  const grada = new Obra(); { const L = 26, F = 9;
    for (let x = 0; x <= 4; x++) for (const z of [-F / 2, F / 2]) grada.caja(-L / 2 + x * L / 4, -8, z, .35, 19, .35, 0x9aa3a8);
    for (let p = 0; p < 3; p++) { const y = 2.2 + p * 3.1; grada.caja(0, y - .3, 0, L, .3, F, 0xb9b3a6); grada.cara([-L / 2, y - .2, F / 2 + .1], [L / 2, y - .2, F / 2 + .1], [L / 2, y + .95, F / 2 + .1], [-L / 2, y + .95, F / 2 + .1], 0xffffff, p, 1);
      for (let f = 0; f < 2; f++) { grada.caja(0, y, 1.6 - f * 2.4, L * .96, .5 + f * .5, 1.8, 0x6d7780); for (let i = 0; i < 24; i++) if (R() < .8) grada.caja(-L * .46 + i * L * .04 + R() * .3, y + .5 + f * .5, 1.6 - f * 2.4, .5, 1 + R() * .3, .4, [0xe84a2a, 0xf2c21a, 0x2a68c8, 0xf4f0e6, 0x3aa86a, 0x8a4a34, 0xd86aa0][R() * 7 | 0]); } }
    for (let i = 0; i < 4; i++) grada.punta(-L / 2 + (i + .5) * L / 4, 11.2, 0, L / 4 + .3, 2.6, F + 1.6, i % 2 ? 0xf4efe2 : 0xf0dcc0); }
  const gg = grada.ocluye((x, y, z) => { const p = ((y - 2.2) % 3.1 + 3.1) % 3.1 / 3.1; return y > 11 ? 1 : (.5 + .5 * Math.max(0, Math.min(1, (z + 4.5) / 9))) * (z > 4.4 ? 1 : 1 - .35 * p); }).geo();
  const orilla = (s, lado, extra) => { const o = punto(s, 0), q = punto(s, lado * (o.w + extra)); return [q.x, q.z, Math.atan2(-q.dz * -lado, q.dx * -lado) ]; };
  for (const [s, l] of [[24, 1], [53, 1], [82, 1], [2010, 1], [1985, -1]]) { const [x, z] = orilla(s, l, 6), o = punto(s, 0), h = Math.max(0, mapa(relieve, x, z)); const g = Math.atan2(o.x - x, o.z - z); pon(gg, x, h, z, g); sombraCaja(x, z, g, 26, 9, 11); }

  // ---- vallas publicitarias a ras de agua ----
  const valla = new Obra(); valla.caja(0, 0, -.15, 9, .3, .3, 0x333b42); valla.cara([-4.5, .3, 0], [4.5, .3, 0], [4.5, 1.7, 0], [-4.5, 1.7, 0], 0xffffff, 0, 1); const gv = [0, 1, 2, 3].map(f => { const v = new Obra(); v.caja(0, -1.2, -.2, 9, 1.4, .3, 0x333b42); v.cara([-4.5, .2, 0], [4.5, .2, 0], [4.5, 1.6, 0], [-4.5, 1.6, 0], 0xffffff, f, 1); return v.geo(); });
  [[108, 1], [122, 1], [136, 1], [1930, -1], [1944, -1], [1958, -1], [1040, 1], [1054, 1], [1330, -1], [1344, -1], [1705, 1], [1719, 1]].forEach(([s, l], i) => { const [x, z] = orilla(s, l, 1.8), o = punto(s, 0); pon(gv[i % 4], x, Math.max(.1, mapa(relieve, x, z)), z, Math.atan2(o.x - x, o.z - z)); });

  // ---- cabañas de palafito ----
  const cab = new Obra(); for (const x of [-2.6, 2.6]) for (const z of [-2.6, 2.6]) cab.caja(x, -5, z, .35, 9, .35, 0x6a4a30); cab.caja(0, 3.6, 0, 7.4, .3, 7.4, 0x8a6a48); cab.caja(0, 3.9, 0, 4.8, 2.6, 4.8, 0xa9855a); cab.caja(0, 3.9, 2.42, 1.2, 2, .06, 0x2b2018); cab.punta(0, 6.4, 0, 8.4, 3.6, 8.4, 0xb59a62); const gc = cab.ocluye((x, y, z) => y > 6.5 ? 1 : y > 5.2 && Math.abs(x) < 3 ? .62 : y < 3.7 ? .7 : 1).geo();
  for (const [s, l] of [[150, 1], [1010, -1], [1390, 1], [1820, 1]]) { const [x, z] = orilla(s, l, 7), o = punto(s, 0); pon(gc, x, Math.max(-.5, mapa(relieve, x, z) - 1), z, Math.atan2(o.x - x, o.z - z)); sombraCaja(x, z, Math.atan2(o.x - x, o.z - z), 7.4, 7.4, 6); }

  // ---- barcos ----
  const vela = new Obra(); vela.casco(13, 3.6, 1.5, 0xf6f3ea, 0x173f9e); vela.caja(0, 1.5, -.6, 1.9, .8, 4, 0xe8e2d2); vela.caja(0, 1.4, .8, .18, 17, .18, 0xc8ccd0); { const t = [0, 18, .8]; vela.cara([0, 2.8, .5], [1.1, 2.8, -5.6], t, t, 0xf7f4ec); vela.cara([0, 2.2, 6.2], [.9, 2.4, 1.2], [0, 15.5, .9], [0, 15.5, .9], 0xe8401c); }
  const yate = new Obra(); yate.casco(24, 6.4, 2.6, 0xf6f4ee, 0x1a2a3c); yate.caja(0, 2.7, -2.5, 5, 2.1, 13, 0xf4f1ea); yate.caja(0, 3.3, -2.5, 5.08, .9, 13.08, 0x16232e); yate.caja(0, 4.8, -3.5, 4.2, 1.9, 8.5, 0xf4f1ea); yate.caja(0, 5.3, -3.5, 4.28, .8, 8.58, 0x16232e); yate.caja(0, 7.4, -3.8, 4.6, .25, 7, 0xf4f1ea); yate.caja(0, 7.6, -4.6, .2, 2.6, .2, 0xc8ccd0);
  const gVela = vela.geo(), gYate = yate.geo(), barcos = [];
  for (const [g, x, z, r] of [[gVela, 352, 238, 2.2], [gYate, 388, 62, .5], [gVela, 432, -110, 1.2], [gVela, 356, -178, -.6], [gYate, 300, 312, 1.9], [gVela, 470, 90, 2.9]]) barcos.push({ m: pon(g, x, 0, z, r), f: R() * 6 });

  const flot = flotadores(escena, mat);
  return { mueve(t, x, z, agua) {
    for (const b of barcos) { b.m.position.y = Math.sin(t * .8 + b.f) * .25; b.m.rotation.z = Math.sin(t * .6 + b.f) * .035; }
    flot(x, z, agua);
  } };
}
