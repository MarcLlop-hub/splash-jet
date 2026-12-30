// Río Guacamayo: acueducto en ruinas, cascadas, templo tragado por la selva, embarcaderos, nenúfares y guacamayos.
import * as THREE from 'three';
import { linea, NL, canales, punto, cercano, relieve, mapa, azar, CASCADA } from './circuito.js';
import { Obra, matObra, flotadores } from './decorado.js';
import { alzaCanales, lado, I } from './coliseo.js';

const F = 8, CARTEL = 0, CARTEL2 = 1, TABLA = 2, PIEDRA = 3, GRECA = 4, PAJA = 5; // filas de la textura
const GRIS = 0x8d8f78, MUSGO = 0x66744a, MADERA = 0x7a5532;

export function haceSelva(escena, U, util) {
  const { lienzo, res, GLSL_CIELO, FIN, sombraCaja } = util, R = azar(77), alto = (x, z) => mapa(relieve, x, z);
  const [c, k] = lienzo(1024, 1024); k.fillStyle = '#fff'; k.fillRect(0, 0, 1024, 1024); const Y = f => f * 128;
  k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = 'italic 700 92px "Barlow Condensed", Impact, sans-serif';
  k.fillStyle = '#1f6b4a'; k.fillRect(0, Y(CARTEL), 1024, 128); k.fillStyle = '#ffd84a'; k.fillText('GUACAMAYO', 256, Y(CARTEL) + 68, 470); k.fillText('SPLASH JET', 768, Y(CARTEL) + 68, 470);
  k.fillStyle = '#e8b92c'; k.fillRect(0, Y(CARTEL2), 1024, 128); k.fillStyle = '#7a1c1c'; k.fillText('LEVANTE', 256, Y(CARTEL2) + 68, 470); k.fillText('GARBÍ', 768, Y(CARTEL2) + 68, 470);
  k.fillStyle = '#8a6238'; k.fillRect(0, Y(TABLA), 1024, 128); for (let i = 0; i < 6; i++) { k.fillStyle = 'rgba(30,16,6,.6)'; k.fillRect(0, Y(TABLA) + i * 21.3, 1024, 3); for (let j = 0; j < 40; j++) { k.fillStyle = `rgba(${R() < .5 ? '40,22,8' : '200,160,110'},${R() * .16})`; k.fillRect(R() * 1024, Y(TABLA) + i * 21.3 + R() * 19, 20 + R() * 90, 2); } }
  for (const f of [PIEDRA, GRECA]) { k.fillStyle = '#a7a68c'; k.fillRect(0, Y(f), 1024, 128); for (let y = 0; y < 3; y++) for (let x = 0; x < 11; x++) { const v = 120 + R() * 56 | 0; k.fillStyle = `rgb(${v},${v},${v * .82 | 0})`; k.fillRect(x * 96 + (y % 2) * 48 - 48 + 2, Y(f) + y * 43 + 2, 92, 39); } for (let i = 0; i < 420; i++) { k.fillStyle = `rgba(${R() < .65 ? '58,84,34' : '40,40,30'},${R() * .32})`; const q = 3 + R() * 20; k.beginPath(); k.arc(R() * 1024, Y(f) + 4 + R() * 120, Math.min(q, 14), 0, 7); k.fill(); } }
  k.strokeStyle = '#3a3c2c'; k.lineWidth = 8; for (let i = 0; i < 8; i++) { const X = i * 128 + 64, y = Y(GRECA) + 64; k.strokeRect(X - 40, y - 40, 80, 80); k.beginPath(); k.arc(X - 16, y - 10, 8, 0, 7); k.moveTo(X + 24, y - 10); k.arc(X + 16, y - 10, 8, 0, 7); k.moveTo(X - 22, y + 18); k.lineTo(X + 22, y + 18); k.stroke(); }
  k.fillStyle = '#a98d4e'; k.fillRect(0, Y(PAJA), 1024, 128); for (let i = 0; i < 1100; i++) { k.fillStyle = `rgba(${R() < .5 ? '70,50,20' : '230,204,140'},${R() * .3})`; k.fillRect(R() * 1024, Y(PAJA) + R() * 90, 2, 14 + R() * 24); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.wrapS = THREE.RepeatWrapping; const mat = matObra(U, tx, util), pon = (o, x = 0, y = 0, z = 0, g = 0) => { const m = new THREE.Mesh(o.isBufferGeometry ? o : o.geo(), mat); m.position.set(x, y, z); m.rotation.y = g; escena.add(m); return m; };
  // caja con dibujo en los cuatro lados
  const bloque = (o, x, y, z, a, h, l, f, col = 0xffffff, tapa = MUSGO) => { const X = a / 2, Z = l / 2, P = (i, j, q) => [x + i * X, y + j * h, z + q * Z], t = v => Math.max(.25, v / 10); o.cara(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), col, f, t(a)); o.cara(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), col, f, t(a)); o.cara(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), col, f, t(l)); o.cara(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), col, f, t(l)); o.cara(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), tapa); };

  // ---- acueducto ----
  alzaCanales(escena, res, mat, { chapa: 0xffffff, fuera: PIEDRA, marco: 0x6d705a, borde: MUSGO, tapa: 0x7d8064, suelo: 0x55583f, pilar: 2.6 });
  { // columnas rotas a los lados
    const o = new Obra(F); for (const cn of canales) for (let s = cn.s0 + 8; s < cn.s1; s += 17) for (const l of [-1, 1]) { const p = punto(s, 0), [x, , z] = lado(p, l * (p.w + 3.4 + R() * 1.5), 0), h = cn.n + 1.5 + R() * 6; bloque(o, x, -5, z, 2.1, 5 + h, 2.1, PIEDRA); if (R() < .5) bloque(o, x, h, z, 2.9, .9, 2.9, GRECA); } pon(o);
  }

  // ---- cascadas ----
  const mAgua = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { sol: U.sol, ruido: U.ruido, t: U.t }, vertexShader: `varying vec2 u; varying vec3 w; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 u; varying vec3 w; uniform sampler2D ruido; uniform float t; ${GLSL_CIELO}
    void main(){ float c=w.y*.028+t*.42; float a=texture2D(ruido,vec2(u.x*.9,c)).r, b=texture2D(ruido,vec2(u.x*2.6+.3,c*2.1+t*.2)).g, d=texture2D(ruido,vec2(u.x*6.,c*3.2)).a; float f=a*.45+b*.35+d*.3;
      vec3 col=mix(vec3(.22,.38,.36),vec3(.95,1.02,1.03),smoothstep(.32,.68,f)); float borde=smoothstep(0.,.10,u.x+(b-.5)*.08)*smoothstep(1.,.90,u.x+(a-.5)*.08); float al=borde*(.72+.28*smoothstep(.3,.55,f)); al*=smoothstep(0.,.02,u.y);
      vec3 v=w-cameraPosition; float D=length(v); gl_FragColor=vec4(niebla(col*.92,v/D,D),al); ${FIN} }` });
  const hoja = (filas, orden = 2) => { const p = [], u = [], ix = []; let y = 0; filas.forEach(([a, b], i) => { p.push(...a, ...b); u.push(0, 1 - i / (filas.length - 1), 1, 1 - i / (filas.length - 1)); if (i) { const q = i * 2; ix.push(q - 2, q, q - 1, q - 1, q, q + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, mAgua); m.renderOrder = 3 + orden * .1; escena.add(m); return m; };
  const caidas = [];
  { // la grande baja pegada a la pared; dos hilos a los lados
    const [X, Z] = CASCADA; for (const [dz, an] of [[0, 25], [-31, 6], [27, 8]]) { const f = []; for (let x = X + 14; x >= X - 14; x -= 2) { let y = -.4; for (let q = -an / 2; q <= an / 2; q += 2) y = Math.max(y, alto(x, Z + dz + q), alto(x + 2, Z + dz + q)); const e = 1 + .1 * (X + 14 - x) / 28; f.push([[x - 1.2, y + .7, Z + dz - an / 2 * e], [x - 1.2, y + .7, Z + dz + an / 2 * e]]); if (y < 0) break; } hoja(f); const fin = f[f.length - 1][0]; caidas.push([fin[0] - 1, Z + dz, an]); }
  }
  { // y el agua que se escapa por el final del acueducto, bajo el salto
    const cn = canales[canales.length - 1], p = linea[I(cn.s1)], f = []; for (let i = 0; i <= 8; i++) { const y = cn.n - (cn.n + .5) * i / 8, q = 1.2 + 1.9 * Math.sqrt(Math.max(0, cn.n - y) / 5), m = l => { const v = lado(p, l * p.w * .98, y); return [v[0] + p.dx * q, y, v[2] + p.dz * q]; }; f.push([m(-1), m(1)]); } hoja(f); const m = lado(p, 0, 0); caidas.push([m[0] + p.dx * 4, m[2] + p.dz * 4, p.w * 1.7]);
  }
  // bruma al pie: tarjetas blandas que miran a la cámara
  const nb = []; for (const [x, z, a] of caidas) for (let i = 0; i < Math.ceil(a / 3.2); i++) nb.push([x + (R() - .5) * 5, .6 + R() * 2.2, z + (R() - .5) * a, 3 + R() * 3.5 + a * .06, R() * 6]);
  { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(nb.flatMap(v => v.slice(0, 4))), 4)); g.setAttribute('f', new THREE.InstancedBufferAttribute(new Float32Array(nb.map(v => v[4])), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t }, vertexShader: `attribute vec4 c; attribute float f; uniform float t; varying vec2 u; varying float a; void main(){ u=position.xy; float k=fract(t*.16+f); a=sin(k*3.14159); vec4 p=viewMatrix*vec4(c.xyz+vec3(-k*2.5,k*3.2,0.),1.); p.xy+=position.xy*c.w*(.7+k*.7); gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec2 u; varying float a; void main(){ float d=max(0.,1.-dot(u,u)); gl_FragColor=vec4(vec3(.86,.93,.92),d*d*.34*a); ${FIN} }` })); m.frustumCulled = false; m.renderOrder = 4; escena.add(m); res.sinReflejo.push(m); }

  // ---- templo escalonado ----
  { const o = new Obra(F), N = 6; for (let i = 0; i < N; i++) { const a = 46 - i * 6.6; bloque(o, 0, i * 4.4 - (i ? 0 : 9), 0, a, i ? 4.4 : 13.4, a, i % 2 ? PIEDRA : GRECA); }
    const H = N * 4.4; for (let i = 0; i < 22; i++) { const y = i * H / 22, z = 25.5 - i * 1.02; for (const [w, x] of [[1.6, -5], [8.4, 0], [1.6, 5]]) o.caja(x, y - (w < 2 ? 0 : .3), z - 1.4, w, H / 22 + (w < 2 ? .8 : 0), 4, w < 2 ? 0x7d8064 : 0xa3a28a); }
    bloque(o, 0, H, 0, 10.5, 6, 9, GRECA); o.cara([-1.8, H, 4.56], [1.8, H, 4.56], [1.8, H + 4.2, 4.56], [-1.8, H + 4.2, 4.56], 0x14160e); bloque(o, 0, H + 6, 0, 12.4, 1.3, 11, PIEDRA); bloque(o, 0, H + 7.3, 0, 8, 3, 2.4, GRECA);
    const x = 30, z = 108; let y = 99; for (const a of [-18, 0, 18]) for (const b of [-18, 0, 18]) y = Math.min(y, alto(x + a, z + b)); pon(o, x, Math.max(2, y + 3), z, .35); }
  // ---- puertas de piedra sobre el río ----
  for (const [x, z] of [[-160, -57], [-69, 0], [92, -92], [250, -132]]) { const p = linea[cercano(x, z).i], o = new Obra(F), A = p.w + 3.6; for (const l of [-1, 1]) { bloque(o, l * A, -6, 0, 3, 16.5, 3, PIEDRA); bloque(o, l * A, 10.5, 0, 4, 2, 4, GRECA); bloque(o, l * (A + .3), 12.7, 0, 3.6, 2.8, 3.6, PIEDRA); } const n = 7; for (let i = 0; i < n; i++) { if (i === 5 && x < 0) continue; const w = 2 * A / n; bloque(o, -A + (i + .5) * w, 12.7 + (i % 2) * .15, 0, w * .98, 2.4, 3.8, i % 2 ? GRECA : PIEDRA); }
    for (let i = 0; i < 9; i++) { const X = (R() * 2 - 1) * A * .9, h = 1.5 + R() * 4.5, Z = 2 - R() * 4; o.cara([X - .09, 12.8 - h, Z], [X + .09, 12.8 - h, Z], [X + .09, 12.8, Z], [X - .09, 12.8, Z], 0x4c6a2a); o.cara([X - .45, 12.4 - h, Z], [X + .45, 12.4 - h, Z], [X + .1, 13.4 - h, Z], [X - .1, 13.4 - h, Z], 0x5c8a34); }
    pon(o, p.x, 0, p.z, Math.atan2(p.dx, p.dz)); }

  // ---- embarcaderos con público, junto a la salida ----
  { const o = new Obra(F), L = 20, W = 6; for (let i = 0; i <= 4; i++) for (const z of [-W / 2 + .3, W / 2 - .3]) o.caja(-L / 2 + i * L / 4, -7, z, .4, 13.4, .4, MADERA); o.caja(0, 1.6, 0, L, .3, W, 0x9a7044); o.cara([-L / 2, 1.5, W / 2 + .05], [L / 2, 1.5, W / 2 + .05], [L / 2, 2.8, W / 2 + .05], [-L / 2, 2.8, W / 2 + .05], 0xffffff, CARTEL, 1.5);
    for (let f = 0; f < 2; f++) { o.caja(0, 1.9, .9 - f * 2, L * .96, .5 + f * .7, 1.6, MADERA); for (let i = 0; i < 20; i++) if (R() < .82) { const X = -L * .46 + i * L * .048 + R() * .3, y = 2.4 + f * .7, h = 1 + R() * .25; o.caja(X, y, .9 - f * 2, .52, h * .72, .4, [0xe84a2a, 0xf2c21a, 0x2a68c8, 0xf4f0e6, 0x3aa86a, 0xd86aa0][R() * 6 | 0]); o.caja(X, y + h * .72, .9 - f * 2, .3, .32, .3, [0x5b3a26, 0x8a5a3c, 0xb98058][R() * 3 | 0]); } }
    const A = [-L / 2 - .8, 6, W / 2 + 1], B = [L / 2 + .8, 6, W / 2 + 1], T0 = [-L / 2 + .6, 8.6, 0], T1 = [L / 2 - .6, 8.6, 0], C = [L / 2 + .8, 6, -W / 2 - 1], D = [-L / 2 - .8, 6, -W / 2 - 1]; o.cara(A, B, T1, T0, 0xffffff, PAJA, 2); o.cara(C, D, T0, T1, 0xffffff, PAJA, 2); o.cara(B, C, T1, T1, 0xffffff, PAJA, .6); o.cara(D, A, T0, T0, 0xffffff, PAJA, .6);
    const g = o.geo(); for (const [s, l] of [[18, 1], [18, -1], [44, 1], [44, -1], [70, 1], [1405, -1]]) { const p = punto(s, 0), [x, , z] = lado(p, l * (p.w + 3.2), 0), a = Math.atan2(p.x - x, p.z - z); pon(g, x, Math.max(0, alto(x, z) - .4), z, a); sombraCaja(x, z, a, L, W, 7); } }
  { // carteles de orilla y canoas amarradas
    const o = f => { const q = new Obra(F); for (const x of [-3.6, 3.6]) q.caja(x, -2, -.12, .22, 4.2, .22, MADERA); q.cara([-4, .6, 0], [4, .6, 0], [4, 2.1, 0], [-4, 2.1, 0], 0xffffff, f, 1); return q.geo(); }, G = [o(CARTEL), o(CARTEL2)]; [[100, 1], [112, 1], [225, -1], [237, -1], [560, 1], [760, -1], [772, -1], [1520, 1], [1532, 1], [1900, -1], [2080, 1], [2092, 1]].forEach(([s, l], i) => { const p = punto(s, 0), [x, , z] = lado(p, l * (p.w + 1.6), 0); if (!p.n) pon(G[i % 2], x, Math.max(0, alto(x, z)), z, Math.atan2(p.x - x, p.z - z)); });
    const cn = new Obra(F); cn.casco(6.4, 1.25, .42, 0xb5773c, 0x6a3f1e); const g = cn.geo(); for (const [s, l] of [[150, 1], [330, -1], [520, 1], [690, 1], [1470, -1], [1700, 1], [2010, -1]]) { const p = punto(s, 0), [x, , z] = lado(p, l * (p.w - .4), 0); if (!p.n) pon(g, x, .1, z, Math.atan2(p.dx, p.dz) + .3 * l); }
  }

  // ---- nenúfares gigantes: suben y bajan con el agua ----
  const nen = []; for (let i = 0; i < NL; i += 2) { const p = linea[i]; if (p.n || p.hueco) continue; for (const l of [-1, 1]) if (R() < .30) for (let q = 0; q < 2; q++) { const [x, , z] = lado(p, l * (p.w - .6 - R() * 2.6), 0); if (alto(x, z) < -.45) nen.push([x + R() * 2, z + R() * 2, .7 + R() * .8, R() * 6]); } }
  const gn = new Obra(F); for (let i = 0; i < 11; i++) { const a = .3 + i * .54, b = a + .54, v = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; gn.cara([0, 0, 0], v(b, 1, 0), v(a, 1, 0), [0, 0, 0], i % 2 ? 0x4f8a34 : 0x5d9a3c); gn.cara(v(a, 1, 0), v(b, 1, 0), v(b, 1.05, .14), v(a, 1.05, .14), 0x8a5a3c); }
  const im = new THREE.InstancedMesh(gn.geo(), mat, nen.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); nen.forEach(([x, z, s, a], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, .08, z), Q.setFromEuler(E.set(0, a, 0)), new THREE.Vector3(s, 1, s)))); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; escena.add(im);

  // ---- guacamayos: bandadas que dan vueltas; las alas las mueve la tarjeta gráfica ----
  { const p = [], co = [], al = [], tri = (a, b, d, c, w) => { for (const [i, v] of [a, b, d].entries()) { p.push(...v); co.push(...new THREE.Color(c).toArray()); al.push(w[i]); } }; const RJ = 0xd8231a, AM = 0xf3bd1e, AZ = 0x1c55c4;
    tri([0, 0, .55], [.12, 0, -.2], [-.12, 0, -.2], RJ, [0, 0, 0]); tri([.1, 0, -.15], [-.1, 0, -.15], [0, -.03, -1.05], AZ, [0, 0, 0]); for (const s of [-1, 1]) { tri([0, .02, .25], [0, .02, -.15], [s * .5, .02, .16], RJ, [0, 0, .5]); tri([s * .5, .02, .16], [0, .02, -.15], [s * .55, .02, -.2], AM, [.5, 0, .55]); tri([s * .5, .02, .16], [s * .55, .02, -.2], [s * 1.1, .02, -.12], AZ, [.5, .55, 1.1]); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); g.setAttribute('ala', new THREE.Float32BufferAttribute(al, 1)); const d = [], f = []; for (const [x, z, y, r] of [[40, -230, 15, 34], [-150, -60, 17, 26], [-190, 170, 19, 40], [70, 204, 17, 30], [255, 130, 20, 42], [150, -40, 18, 36]]) { const a = R() * 6; for (let i = 0; i < 6; i++) { d.push(x, y + (i % 3) * 1.1, z, r + (i % 2 ? 1 : -1) * i * .9); f.push(a - i * .075); } } g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(d), 4)); g.setAttribute('f', new THREE.InstancedBufferAttribute(new Float32Array(f), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { sol: U.sol, t: U.t }, vertexShader: `attribute vec3 color; attribute float ala,f; attribute vec4 c; uniform float t; varying vec3 k,w; void main(){ k=color; float a=f+t*9./c.w; vec3 p=position*1.5; p.y+=sin(t*15.+f*40.)*ala*.75+ala*.15; p.x*=1.-.18*abs(sin(t*15.+f*40.)); vec2 d=vec2(-sin(a),cos(a)); vec3 o=vec3(cos(a),0.,sin(a)); w=c.xyz+o*c.w+vec3(0.,sin(a*3.+f)*1.2,0.)+vec3(d.x,0.,d.y)*p.z+o*p.x+vec3(0.,p.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec3 k,w; ${GLSL_CIELO} void main(){ vec3 v=w-cameraPosition; float D=length(v); gl_FragColor=vec4(niebla(k*1.5,v/D,D),1.); ${FIN} }` })); m.frustumCulled = false; escena.add(m); res.sinReflejo.push(m); }

  const flot = flotadores(escena, mat, 24, -1.6);
  return { mueve(t, x, z, agua) { flot(x, z, agua); let s = false; nen.forEach(([a, b], i) => { if (Math.abs(a - x) < 80 && Math.abs(b - z) < 80) { im.instanceMatrix.array[i * 16 + 13] = agua(a, b) + .10; s = true; } }); if (s) im.instanceMatrix.needsUpdate = true; } };
}
