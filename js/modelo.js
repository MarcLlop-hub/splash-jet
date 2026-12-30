// La moto y su piloto, hechos por código. Delante = +z, derecha = -x. Los colores y piezas salen de js/taller.js.
import * as THREE from 'three';
import { giroTruco } from './moto.js';
import { BASE } from './taller.js';
import { hazRaras, TIPO, ALZA, POSTURA, HEL, matChorro } from './raras.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mez = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.min(b, Math.max(a, x)), sv = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
// curva suave que pasa por los puntos [z, valor]
const curva = (P, z) => { const n = P.length; if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 1; while (z > P[i][0]) i++; const a = P[i - 1], b = P[i], o = P[i - 2] || a, d = P[i + 1] || b, h = b[0] - a[0], t = (z - a[0]) / h; let m0 = (b[1] - o[1]) / (b[0] - o[0] || 1) * h, m1 = (d[1] - a[1]) / (d[0] - a[0] || 1) * h; const s = b[1] - a[1]; if (s * m0 < 0) m0 = 0; if (s * m1 < 0) m1 = 0; m0 = cl(m0, -3 * Math.abs(s), 3 * Math.abs(s)); m1 = cl(m1, -3 * Math.abs(s), 3 * Math.abs(s)); const t2 = t * t, t3 = t2 * t; return a[1] * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + m1 * (t3 - t2); };
const COLOR = new THREE.Color(), rgb = c => (COLOR.set(c), [COLOR.r, COLOR.g, COLOR.b]);

// rejilla suave: f(i, j) -> [x, y, z]; tono(i, j) -> [r, g, b]; cierra = la última columna coincide con la primera
function malla(n, m, f, { tono = () => [1, 1, 1], zona = 0, cierra = false, inv = false, uv = null } = {}) {
  const p = [], c = [], u = [], ix = [], q = m + 1; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { p.push(...f(i, j)); c.push(...tono(i, j)); u.push(...(uv ? uv(i, j) : [0, 0])); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * q + j, b = a + q; inv ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (cierra) { const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * q, b = a + m, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  g.userData.zona = zona; return g;
}
const pinta = (g, c, zona = 0) => { const C = rgb(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.zona = zona; return g; };
function junta(l) {
  const A = { position: [], normal: [], color: [], uv: [] }, z = [], ix = []; let b = 0;
  for (const g of l) { const n = g.attributes.position.count; for (const k in A) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) A[k].push(a[i]); } for (let i = 0; i < n; i++) z.push(g.userData.zona || 0); const x = g.index.array; for (let i = 0; i < x.length; i++) ix.push(b + x[i]); b += n; g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); g.setAttribute('zona', new THREE.Float32BufferAttribute(z, 1)); g.setIndex(ix); return g;
}
const bola = (r, x, y, z, sx = 1, sy = 1, sz = 1, c = '#111417', zona = 0, det = 14, gira = null) => { det = Math.max(6, det * basto | 0); const g = new THREE.SphereGeometry(r, det, Math.max(6, det * .7 | 0)); g.scale(sx, sy, sz); if (gira) { g.rotateX(gira[0]); g.rotateY(gira[1]); g.rotateZ(gira[2]); } g.translate(x, y, z); return pinta(g, c, zona); };

// ---- cascos ----
// w = media manga, b = altura de la borda, k = quilla, l = ancho del cuerpo central, t = su altura. Zonas de pintura: 1 principal, 2 secundaria, 3 asiento, 4 moqueta
const FORMA = {
  levante: { // turismo deportivo: ancha y llena de proa
    w: [[-1.62, 0.625], [-1.3, 0.614], [-0.4, 0.635], [0.35, 0.627], [0.85, 0.573], [1.2, 0.465], [1.5, 0.307], [1.66, 0.174], [1.72, 0.083], [1.74, 0.008]], b: [[-1.62, .43], [-.6, .43], [.4, .47], [1.1, .57], [1.74, .66]],
    l: [[-1.62, 0.324], [-1.1, 0.297], [-0.5, 0.243], [-0.05, 0.252], [0.3, 0.378], [0.7, 0.45], [1.1, 0.396], [1.45, 0.252], [1.74, 0.045]], t: [[-1.62, .47], [-1.24, .47], [-1.1, .56], [-.5, .58], [-.05, .66], [.25, .90], [.5, .985], [.85, .93], [1.2, .82], [1.5, .74], [1.74, .68]], e: .72, asiento: 1 },
  garbi: { // de carreras: afilada, capó bajo y cola corta
    w: [[-1.52, 0.575], [-1.2, 0.573], [-0.3, 0.593], [0.35, 0.573], [0.85, 0.481], [1.25, 0.332], [1.6, 0.166], [1.77, 0.075], [1.84, 0.008]], b: [[-1.52, .42], [-.6, .41], [.4, .45], [1.1, .53], [1.84, .60]],
    l: [[-1.52, 0.276], [-1.05, 0.258], [-0.5, 0.221], [-0.05, 0.239], [0.3, 0.331], [0.7, 0.368], [1.15, 0.285], [1.5, 0.156], [1.84, 0.028]], t: [[-1.52, .46], [-1.2, .46], [-1.05, .56], [-.5, .57], [-.05, .66], [.22, .89], [.45, .95], [.8, .85], [1.2, .71], [1.55, .64], [1.84, .62]], e: .85, asiento: .92 },
  mestral: { // la grande: cuadrada, alta y con mucho capó
    w: [[-1.7, 0.665], [-1.4, 0.656], [-0.4, 0.672], [0.45, 0.672], [0.95, 0.631], [1.3, 0.531], [1.55, 0.382], [1.67, 0.249], [1.725, 0.116], [1.74, 0.008]], b: [[-1.7, .46], [-.6, .46], [.4, .50], [1.1, .60], [1.74, .68]],
    l: [[-1.7, 0.37], [-1.2, 0.334], [-0.5, 0.264], [-0.05, 0.282], [0.3, 0.44], [0.75, 0.528], [1.15, 0.493], [1.45, 0.352], [1.74, 0.07]], t: [[-1.7, .50], [-1.32, .50], [-1.15, .58], [-.5, .59], [-.05, .69], [.25, .94], [.55, 1.02], [.95, .98], [1.3, .88], [1.55, .79], [1.74, .71]], e: .6, asiento: 1.08 },
};
const tub = (r1, r2, h, x, y, z, c) => { const g = new THREE.CylinderGeometry(r1, r2, h, 14); g.rotateX(Math.PI / 2); g.translate(x, y, z); return pinta(g, c); }, caja = (a, b, c, x, y, z, k, rx = 0, zn = 0) => { const g = new THREE.BoxGeometry(a, b, c); g.rotateX(rx); g.translate(x, y, z); return pinta(g, k, zn); };
let raras = null; const RARAS = () => raras ||= hazRaras({ malla, bola, junta, pinta, curva, mez, sv, rgb, caja }), pieza = k => gBase[k] ||= RARAS()[k]();
const gBase = {}; // una geometría por modelo, compartida
function casco(id, simple = false) {
  const clave = id + (simple ? '-' : ''); if (gBase[clave]) return gBase[clave]; if (id === 'xaloc') return gBase[clave] = cascoPie(simple); if (TIPO[id]) return gBase[clave] = RARAS().casco(id, simple); const F = FORMA[id], z0 = F.w[0][0], z1 = F.w[F.w.length - 1][0], n = simple ? 18 : 36, lados = simple ? 10 : 16, Z = i => { const u = i / n; return mez(z0, z1, 1 - Math.pow(1 - u, 1.7)); }, quilla = [[z0, .05], [.4, 0], [1.1, .13], [1.5, .34], [z1, .56]];
  const S = z => { const w = curva(F.w, z), b = curva(F.b, z), k = Math.min(b - .09, curva(quilla, z)), y1 = mez(k, b - .1, .5), c = sv((z - .02) / .5), r = sv((z0 + .52 - z) / .16), l = Math.min(curva(F.l, z), w * .9), t = Math.max(b + .035, curva(F.t, z)), piso = mez(b - .17, b + .035, Math.max(c, r)), alza = .06 * (1 - r) * (1 - sv((z - 1.2) / .5) * .6); return { w, b, k, y1, c, r, l, t, piso, alza, xi: mez(w * .73, l, c), yi: mez(piso, mez(b + .1, t, .16) - .02, c) }; };
  const G = [], tira = (m, f, o) => { G.push(malla(n, m, (i, j) => { const z = Z(i), q = f(S(z), j / m, z); return [q[0], q[1], z]; }, { ...o, inv: true })); G.push(malla(n, m, (i, j) => { const z = Z(i), q = f(S(z), j / m, z); return [-q[0], q[1], z]; }, o)); };
  const osc = (a, b) => (i, j) => { const v = mez(a, b, j); return [v, v, v]; };
  // fondo (de lado a lado), costado, burlete de goma, borda, suelo y cuerpo central
  G.push(malla(n, 12, (i, j) => { const z = Z(i), s = S(z), u = j / 6 - 1, a = Math.abs(u); return [u * s.w * .88, mez(s.k, s.y1, a < .55 ? a * .62 : .341 + (a - .55) * 1.4644), z]; }, { tono: () => rgb('#1b2126'), inv: true }));
  tira(5, (s, u) => [s.w * mez(.88, 1, Math.pow(u, .55)), mez(s.y1, s.b - .1, u)], { zona: 1, tono: (i, j) => { const v = .72 + .28 * j / 5; return [v, v, v]; } });
  tira(4, (s, u) => { const a = u * Math.PI - Math.PI / 2; return [s.w + .034 * Math.cos(a) * Math.min(1, s.w * 6), s.b - .045 + .055 * Math.sin(a) * Math.min(1, .3 + s.w * 4)]; }, { zona: 6 });
  tira(6, (s, u) => { const a = u * Math.PI * .5; return [mez(s.w * .985, s.xi, Math.pow(u, 1.15)), u < .6 ? s.b + .01 + s.alza * Math.sin(u / .6 * Math.PI / 2) : mez(s.b + .01 + s.alza, s.yi, sv((u - .6) / .4))]; }, { zona: 2, tono: (i, j) => { const z = Z(i), v = j === 6 ? mez(.5, 1, S(z).c) : 1; return [v, v, v]; } });
  tira(2, (s, u) => [mez(s.xi, s.l, u), s.yi], { zona: 4, tono: (i, j) => { const v = j === 1 ? 1 : .6; return [v, v, v]; } });
  G.push(malla(n, lados, (i, j) => { const z = Z(i), s = S(z), a = j / lados * Math.PI, C = Math.cos(a), N = Math.sin(a), e = mez(F.e, 1, sv((z - 1.1) / .6)); return [Math.sign(C) * Math.pow(Math.abs(C), e) * s.l, s.yi + (s.t - s.yi) * Math.pow(N, e), z]; }, { zona: 1, inv: false, tono: (i, j) => { const a = Math.sin(j / lados * Math.PI), v = mez(.6, 1, sv(a * 2.2)); return [v, v, v]; } }));
  // popa: espejo pintado, con plataforma, tobera, escapes y asa
  const s = S(z0), anillo = [[0, s.k], [s.w * .48, mez(s.k, s.y1, .34)], [s.w * .88, s.y1], [s.w, s.b - .1], [s.w * .985, s.b + .01], [s.w * .6, s.b + .035], [0, s.t]], R = [...anillo, ...anillo.slice(1, -1).reverse().map(q => [-q[0], q[1]])], m = R.length;
  G.push(malla(2, m, (i, j) => { const q = R[j % m], e = [1, .93, 0][i]; return [q[0] * e, .3 + (q[1] - .3) * e, z0 - [0, .035, .05][i]]; }, { zona: 1, inv: false, tono: i => { const v = i ? .92 : .7; return [v, v, v]; } }));
  G.push(caja(.52, .13, .03, 0, .2, z0 - .05, '#0e1113'), tub(.115, .13, .2, 0, .2, z0 - .1, '#59636b'), tub(.085, .085, .02, 0, .2, z0 - .205, '#0a0c0e')); for (const q of [-1, 1]) G.push(tub(.05, .05, .07, q * .42, .24, z0 - .06, '#8b959c'), tub(.036, .036, .02, q * .42, .24, z0 - .095, '#0a0c0e'), caja(.13, .045, .03, q * s.w * .72, s.b - .06, z0 - .045, '#c0140f'));
  // asiento de dos alturas con respaldo
  const E = F.asiento, asi = [[-1.17, .60], [-1.1, .83], [-.98, .875], [-.84, .86], [-.76, .775], [-.5, .745], [-.2, .765], [.02, .82], [.14, .84]], an = [[-1.17, .2], [-1.05, .27], [-.8, .27], [-.55, .235], [-.2, .19], [.14, .15]];
  G.push(malla(26, 18, (i, j) => { const z = mez(-1.17, .14, i / 26), a = j / 18 * Math.PI, C = Math.cos(a), N = Math.sin(a), T = curva(asi, z), y = .56; return [Math.sign(C) * Math.pow(Math.abs(C), .6) * curva(an, z) * E, y + (T - y) * Math.pow(N, .55), z]; }, { zona: 3, tono: (i, j) => { const v = mez(.62, 1, sv(Math.sin(j / 18 * Math.PI) * 1.6)); return [v, v, v]; } }));
  G.push(malla(1, 18, (i, j) => { const a = j / 18 * Math.PI, C = Math.cos(a), N = Math.sin(a); return i ? [Math.sign(C) * Math.pow(Math.abs(C), .6) * .2 * E, .56 + .04 * Math.pow(N, .55), -1.17] : [0, .56, -1.17]; }, { zona: 3 })); // tapa trasera
  const as = new THREE.TorusGeometry(.17, .018, 6, 14, Math.PI); as.rotateX(-1.9); as.translate(0, .72, -1.17); G.push(pinta(as, '#20262b'));
  // consola, pantalla, parabrisas, espejos y tomas de aire
  const yc = curva(F.t, .42); G.push(bola(.3, 0, yc - .02, .36, 1.05, .36, 1.05, '#14181b', 0, 18), caja(.24, .012, .13, 0, yc + .078, .24, '#0b2f3a', -.35)); const pb = new THREE.SphereGeometry(.3, 18, 8, 0, 6.2832, 0, 1.35); pb.scale(1.02, .62, .74); pb.rotateX(.5); pb.translate(0, yc - .035, .56); G.push(pinta(pb, '#0a1a22'));
  for (const q of [-1, 1]) { const x = curva(F.l, .62) * .9; G.push(bola(.1, q * (x + .03), yc + .015, .6, 1.35, .62, .8, '#fff', 1, 14, [0, q * .3, q * .15]), caja(.17, .075, .012, q * (x + .035), yc + .015, .515, '#9fb6c2'), bola(.06, q * x * .66, curva(F.t, .9) - .05, .9, .8, .5, 2.9, '#101417', 0, 12, [.12, q * -.22, q * -.3])); }
  return gBase[clave] = junta(G);
}
// ---- Xaloc: moto de pie. Bandeja baja entre dos bordes, capó corto y brazo articulado ----
const PIE = { w: [[-1.34, .345], [-1.1, .385], [-.3, .405], [.3, .40], [.7, .355], [1.02, .265], [1.28, .15], [1.42, .065], [1.47, .008]], b: [[-1.34, .35], [-.4, .37], [.4, .43], [1, .52], [1.47, .61]], k: [[-1.34, .05], [.3, .01], [.85, .13], [1.2, .33], [1.47, .56]],
  h: [[-1.34, .43], [-.9, .47], [-.45, .55], [-.1, .69], [0, .74]], t: [[0, .86], [.12, .895], [.45, .85], [.85, .75], [1.2, .675], [1.47, .625]] }, GOZNE = [.735, .93], BRAZO = 1.04, INCL = .50; // gozne del brazo (y, z), su largo y su inclinación
function cascoPie(simple) {
  const F = PIE, n = simple ? 14 : 30, G = [], z0 = F.w[0][0], z1 = 1.47, Z = i => mez(z0, z1, 1 - Math.pow(1 - i / n, 1.5)), S = z => { const w = curva(F.w, z), b = curva(F.b, z), k = Math.min(b - .07, curva(F.k, z)); return { w, b, k, y1: mez(k, b - .1, .5) }; };
  const dos = (m, a, b, N, f, o) => { const q = i => mez(a, b, i / N); G.push(malla(N, m, (i, j) => { const z = q(i), p = f(S(z), j / m, z); return [p[0], p[1], z]; }, { ...o, inv: true }), malla(N, m, (i, j) => { const z = q(i), p = f(S(z), j / m, z); return [-p[0], p[1], z]; }, o)); };
  const tira = (m, f, o) => { G.push(malla(n, m, (i, j) => { const z = Z(i), p = f(S(z), j / m); return [p[0], p[1], z]; }, { ...o, inv: true }), malla(n, m, (i, j) => { const z = Z(i), p = f(S(z), j / m); return [-p[0], p[1], z]; }, o)); };
  G.push(malla(n, 12, (i, j) => { const z = Z(i), s = S(z), u = j / 6 - 1, a = Math.abs(u); return [u * s.w * .88, mez(s.k, s.y1, a < .55 ? a * .62 : .341 + (a - .55) * 1.4644), z]; }, { tono: () => rgb('#1b2126'), inv: true }));
  tira(5, (s, u) => [s.w * mez(.88, 1, Math.pow(u, .55)), mez(s.y1, s.b - .08, u)], { zona: 1, tono: (i, j) => { const v = .72 + .28 * j / 5; return [v, v, v]; } });
  tira(4, (s, u) => { const a = u * Math.PI - Math.PI / 2; return [s.w + .03 * Math.cos(a) * Math.min(1, s.w * 6), s.b - .035 + .05 * Math.sin(a) * Math.min(1, .3 + s.w * 4)]; }, { zona: 6 });
  // bandeja: borde que sube hacia el capó, acolchado arriba, pared de dentro y suelo de goma
  const N = simple ? 8 : 16, AN = .255, SU = .27, H = z => curva(F.h, z);
  dos(4, z0, 0, N, (s, u, z) => { const h = H(z); return [mez(s.w * .985, Math.max(AN + .05, s.w * .86), sv(u)), mez(s.b + .01, h, u)]; }, { zona: 1 });
  dos(4, z0, 0, N, (s, u, z) => { const a = Math.max(AN + .05, s.w * .86), h = H(z); return [mez(a, AN, u), h + .028 * Math.sin(u * Math.PI)]; }, { zona: 5 });
  dos(3, z0, 0, N, (s, u, z) => [mez(AN, AN - .02, u), mez(H(z), SU, u)], { zona: 2, tono: (i, j) => { const v = 1 - .5 * j / 3; return [v, v, v]; } });
  G.push(malla(N, 6, (i, j) => [(j / 3 - 1) * (AN - .02), SU, mez(z0, 0, i / N)], { zona: 4, inv: true }));
  // capó: costado casi vertical y lomo redondeado
  const M = simple ? 10 : 20, L = 8, cap = (s, u, z) => { const t = Math.max(s.b + .02, curva(F.t, z)), x0 = s.w * .985, x1 = s.w * .74, y1 = mez(s.b, t, .80); if (u < .5) { const v = u * 2; return [mez(x0, x1, Math.pow(v, 1.3)), mez(s.b + .01, y1, v)]; } const a = (u - .5) * Math.PI; return [x1 * Math.pow(Math.cos(a), .75), y1 + (t - y1) * Math.sin(a)]; };
  dos(L * 2, 0, z1, M, cap, { zona: 1, tono: (i, j) => { const v = .8 + .2 * j / L / 2; return [v, v, v]; } });
  // mamparo entre el capó y la bandeja, con su almohadilla
  { const s = S(0), R = []; for (let j = 0; j <= 16; j++) R.push(cap(s, j / 16, 0)); const T = [...R, ...R.slice(0, -1).reverse().map(q => [-q[0], q[1]])]; G.push(malla(1, T.length - 1, (i, j) => i ? [T[j][0], T[j][1], -.001] : [T[j][0] * .5, SU, -.001], { zona: 2, tono: () => [.8, .8, .8] }), caja(.36, .30, .05, 0, .60, -.025, '#fff', .06, 5)); }
  // popa: espejo, tobera, escape, asa y estribera
  { const s = S(z0), h = H(z0), A = Math.max(AN + .05, s.w * .86), a = [[0, s.k], [s.w * .48, mez(s.k, s.y1, .34)], [s.w * .88, s.y1], [s.w, s.b - .08], [s.w * .985, s.b + .01], [A, h], [AN, h], [AN - .02, SU], [0, SU]], R = [...a, ...a.slice(1, -1).reverse().map(q => [-q[0], q[1]])], m = R.length; G.push(malla(1, m, (i, j) => { const q = R[j % m]; return [i ? q[0] : 0, i ? q[1] : .2, z0]; }, { zona: 1, tono: () => [.85, .85, .85] })); }
  G.push(tub(.10, .115, .2, 0, .17, z0 - .08, '#59636b'), tub(.075, .075, .02, 0, .17, z0 - .185, '#0a0c0e'), tub(.042, .042, .08, .25, .26, z0 - .04, '#8b959c'), tub(.03, .03, .02, .25, .26, z0 - .08, '#0a0c0e'));
  // tapón, rejilla y base del brazo
  G.push(caja(.17, .06, .30, 0, GOZNE[0] - .015, GOZNE[1] - .02, '#14181b', .28)); for (const q of [-1, 1]) G.push(caja(.03, .13, .16, q * .085, GOZNE[0] + .02, GOZNE[1], '#8b959c', .28), bola(.045, q * curva(F.w, .5) * .5, .855, .42, .55, .4, 2.4, '#101417', 0, 10, [.18, 0, 0]));
  return junta(G);
}
// brazo: nace en el gozne (origen) y va hacia atrás (-z) hasta el manillar
function brazo(simple) {
  const k = 'brazo' + (simple ? '-' : ''); if (gBase[k]) return gBase[k]; const n = simple ? 6 : 12, m = simple ? 8 : 12, X = [[0, .075], [.25, .062], [.7, .058], [.9, .085], [1.04, .09]], Yy = [[0, .055], [.3, .045], [.75, .042], [1.04, .055]], c = z => .10 * Math.sin(z / BRAZO * Math.PI); // un poco arqueado
  const G = [malla(n, m, (i, j) => { const z = i / n * BRAZO, a = j / m * Math.PI * 2, C = Math.cos(a), N = Math.sin(a); return [Math.sign(C) * Math.pow(Math.abs(C), .7) * curva(X, z), c(z) + Math.sign(N) * Math.pow(Math.abs(N), .7) * curva(Yy, z), -z]; }, { cierra: true, zona: 2 })];
  { const e = new THREE.CylinderGeometry(.06, .06, .22, 12); e.rotateZ(Math.PI / 2); G.push(pinta(e, '#59636b')); } G.push(bola(.09, 0, .035, -.93, .95, .55, 1.5, '#fff', 5, 12), bola(.088, 0, 0, -BRAZO, 1, .62, .5, '#14181b', 0, 10)); // almohadilla de la barbilla y remate
  return gBase[k] = junta(G);
}
// accesorios: alerón, banderín, aleta y pato de goma
function extra(id, que) {
  const k = 'ex' + id + que; if (gBase[k]) return gBase[k]; const pie = id === 'xaloc', F = pie ? PIE : FORMA[id], G = [], z0 = F ? F.w[0][0] : 0, w = F ? curva(F.w, z0 + .1) : 0, yb = !F ? 0 : pie ? curva(PIE.h, z0 + .1) : curva(F.b, z0) + .04;
  // dónde va cada cosa: alerón (medio ancho, altura del pie, altura, z), bandera (x, y, z), aleta (y, z) y pato (y, z)
  const U = { gregal: { a: [.20, .28, .22, -.70], b: [.12, .30, -.80], f: [.29, -.72], p: [.37, .72] }, llebeig: { a: [.13, .29, .22, -.78], b: [.08, .31, -.86], f: [.30, -.80], p: [.40, .80] }, migjorn: { a: [.42, 1.46, .34, HEL[2]], b: [.50, .38, -.80], f: [.83, .62], p: [.52, 1.02] }, ponent: { a: [.1, .3, .1, 0], b: [.1, .3, -.1], f: [.3, 0], p: [.3, .1] } }[id]
    || { a: [pie ? .29 : w * .8, yb - .02, pie ? .2 : .34, z0 + .1], b: [pie ? .30 : w * .75, yb - .02, z0 + .1], f: [curva(F.t, pie ? .62 : .92) - .04, pie ? .28 : .92], p: [curva(F.t, pie ? 1.18 : 1.36) - .02, pie ? 1.18 : 1.36] };
  if (que === 'aleron') { const [X, y, H, z] = U.a; for (const q of [-1, 1]) G.push(caja(.035, H, .13, q * X, y + H / 2, z, '#fff', .18, 2), caja(.03, .16, .28, q * (X + .09), y + H + .02, z - .04, '#fff', 0, 6)); G.push(caja(X * 2 + .18, .032, .24, 0, y + H + .02, z - .04, '#fff', -.16, 2)); }
  else if (que === 'banderin') { const [x, y, z] = U.b, m = new THREE.CylinderGeometry(.011, .015, 1.25, 6); m.translate(x, y + .62, z); G.push(pinta(m, '#c9d0d4'), bola(.025, x, y + 1.26, z, 1, 1, 1, '#fff', 6, 8), malla(12, 5, (i, j) => { const u = i / 12, v = j / 5; return [x + Math.sin(u * 7) * .035 * u, y + 1.22 - (v * .3 + u * .1) + (v - .5) * u * .12, z - u * .55]; }, { zona: 2, tono: (i, j) => j < 1 || j > 4 ? [.3, .3, .3] : [1, 1, 1] })); }
  else if (que === 'aleta') { const [y, z] = U.f, h = .30, A = i => i / 10; G.push(malla(10, 12, (i, j) => { const u = A(i), a = j / 12 * Math.PI * 2, L = .2 * Math.pow(1 - u, .7) + .004; return [Math.sin(a) * .035 * (1 - u * .8), y + u * h, z - .22 * u * u + Math.cos(a) * L]; }, { cierra: true, zona: 2, inv: true })); }
  else { const [y, z] = U.p, a = '#ffcf1f'; G.push(bola(.115, 0, y + .085, z, .9, .78, 1.2, a, 0, 14), bola(.05, 0, y + .125, z - .125, .9, .7, 1.1, a, 0, 8, [.7, 0, 0]), bola(.078, 0, y + .22, z + .07, 1, 1, 1, a, 0, 14), bola(.036, 0, y + .205, z + .15, 1.15, .42, 1.1, '#ff6a14', 0, 8)); for (const q of [-1, 1]) G.push(bola(.013, q * .036, y + .24, z + .133, 1, 1, .7, '#101417', 0, 7), bola(.06, q * .095, y + .1, z - .02, .3, .7, 1.2, '#f0b80e', 0, 8)); }
  return gBase[k] = junta(G);
}
function manillarPie() { if (gBase.manP) return gBase.manP; const bar = new THREE.CylinderGeometry(.022, .022, .56, 8); bar.rotateZ(Math.PI / 2); const l = [pinta(bar, '#59636b'), caja(.14, .05, .07, 0, 0, .02, '#1d2327')]; for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.03, .03, .15, 10); g.rotateZ(Math.PI / 2); g.translate(s * .30, 0, 0); l.push(pinta(g, '#0c0e10'), bola(.036, s * .385, 0, 0, .5, 1, 1, '#fff', 1, 8)); const p = new THREE.BoxGeometry(.13, .012, .018); p.rotateY(s * .15); p.translate(s * .28, -.01, .06); l.push(pinta(p, '#8b959c')); } return gBase.manP = junta(l); }
function manillar() { if (gBase.man) return gBase.man; const col = new THREE.CylinderGeometry(.07, .11, .3, 10); col.translate(0, -.1, 0); const bar = new THREE.CylinderGeometry(.028, .028, .6, 8); bar.rotateZ(Math.PI / 2); const l = [pinta(col, '#1d2327'), pinta(bar, '#59636b')]; for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.04, .04, .19, 10); g.rotateZ(Math.PI / 2); g.translate(s * .37, 0, 0); l.push(pinta(g, '#0c0e10'), bola(.045, s * .47, 0, 0, .5, 1, 1, '#fff', 1, 8)); const p = new THREE.BoxGeometry(.15, .014, .02); p.rotateY(s * .15); p.translate(s * .35, -.01, .075); l.push(pinta(p, '#8b959c')); } const pad = new THREE.CapsuleGeometry(.06, .16, 4, 10); pad.rotateZ(Math.PI / 2); pad.translate(0, .015, 0); l.push(pinta(pad, '#fff', 1)); return gBase.man = junta(l); }

// ---- pintura: los dibujos y rótulos se calculan en el material, nítidos a cualquier distancia ----
const claro = c => { const [r, g, b] = rgb(c); return r * .3 + g * .6 + b * .1 > .32; }, DIB = ['liso', 'franjas', 'rayo', 'olas', 'cuadros', 'llamas', 'camo', 'tigre', 'degradado'], NOMBRE = { levante: 'LEVANTE', garbi: 'GARBÍ', mestral: 'MESTRAL', xaloc: 'XALOC', gregal: 'GREGAL', llebeig: 'LLEBEIG', migjorn: 'MIGJORN', ponent: 'PONENT' };
const ACABADO = { brillo: [.42, 0, .8], mate: [.8, 0, .02], metal: [.3, .7, .8], camaleon: [.3, .35, .8] }; // rugosidad, metal, barniz
function hazPintura() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 4;
  const u = { c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, ct: { value: new THREE.Color() }, cn: { value: new THREE.Color() }, dib: { value: 0 }, pie: { value: 0 }, c4: { value: new THREE.Color() }, cam: { value: 0 }, rot: { value: tx } };
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .8, clearcoatRoughness: .1, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute float zona; varying float vZo; varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZo=zona; vO=position;');
    s.fragmentShader = 'varying float vZo; varying vec3 vO; uniform vec3 c1,c2,c3,c4,ct,cn; uniform float dib,pie,cam; uniform sampler2D rot; float mate=0.;\nfloat bo(float d){ float f=fwidth(d)+1e-5; return smoothstep(-f,f,d); }\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 pi=vec3(1.); float ax=abs(vO.x);
      if(vZo>6.5){ pi=c4; mate=.4; float lu=dot(c4,vec3(.3,.6,.1)); vec2 q=vec2((vO.y+.46)/.62,(vO.z+.315)/.13); if(vO.x<0.) q.y=-q.y; q.y=q.y*.5+.75; if(q.x>0.&&q.x<1.&&q.y>.5&&q.y<1.) pi=mix(pi,lu>.3?vec3(.02,.04,.07):vec3(.92),texture2D(rot,q).r); }
      else if(vZo>5.5){ pi=c4; mate=.6; }
      else if(vZo>4.5){ pi=c3; mate=.75; }
      else if(vZo>3.5){ pi=vec3(.035,.04,.045)*(.7+.6*bo(sin(vO.z*90.))); mate=1.; }
      else if(vZo>2.5){ float ca=smoothstep(.62,.655,vO.y); pi=mix(vec3(.03,.035,.04),c3,bo(vO.y-.645)); float co=min(abs(vO.z+.79),min(abs(vO.z+.3),abs(vO.y-.69)))-.006; pi*=mix(.45,1.,bo(co)); mate=.7; }
      else if(vZo>1.5){ pi=c2; }
      else if(vZo>.5){ float d=-1., z=vO.z, y=vO.y; if(pie>1.5&&pie<2.5) y=.24+ax*1.25; // en la tabla, el dibujo va por encima
        if(dib<.5) d=.012-abs(y-.30);
        else if(dib<1.5){ float q=z+y*1.3; d=max(min(min(q-.62,.98-q),1.),max(min(q-1.06,1.16-q),min(q-1.24,1.29-q))); d=max(d,min(min(q+.62,-.18-q),.42-y)); }
        else if(dib<2.5){ float w=abs(fract(z*1.7)-.5)*2.; d=.055-abs(y-(.30+.42*smoothstep(.05,.9,z)-.10*w+.05)); d=max(d,.03-abs(y-(.47+.42*smoothstep(.05,.9,z)-.10*w))*step(.1,z)-(1.-step(.1,z))); }
        else if(dib<3.5){ float o=.27+.40*smoothstep(-.1,.9,z)+.045*sin(z*9.)+.02*sin(z*21.); d=o-y; }
        else if(dib>7.5) d=-1.;
        else if(dib>6.5){ float w=abs(fract(z*2.6+.22*sin(y*9.)+.06*sin(y*31.))-.5); d=(.05+.17*smoothstep(.12,.75,y)-w)*.2; }
        else if(dib>5.5) d=(sin(z*6.+sin(y*8.)*1.6)+sin(y*12.+sin(z*4.5)*2.2)-.35)*.05;
        else if(dib>4.5){ float t=abs(fract(y*5.2+.12*sin(z*7.))-.5)*2.; d=(z-.95+1.35*pow(t,1.5)*(.62+.38*sin(floor(y*5.2+.12*sin(z*7.)+.0)*2.7+1.)))*.12; }
        else { vec2 k=floor(vec2(z*9.,y*9.)); float t=mod(k.x+k.y,2.); vec2 f=abs(fract(vec2(z,y)*9.)-.5); d=(t>.5?1.:-1.)*min(.5-f.x,.5-f.y)*.11; d=min(d,min(z+.35,.55-z)); }
        pi=mix(c1,c2,bo(d)); if(dib>7.5) pi=mix(c1,c2,smoothstep(-.75,1.05,z+(y-.5)*.5)); else if(dib>5.5&&dib<6.5) pi=mix(pi,c1*.42,bo(-.055-d)); else if(dib>4.5&&dib<5.5) pi=mix(pi,c4,bo(.006-abs(d+.006)));
        if(cam>.5){ float fr=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); pi=mix(pi,mix(pi.gbr,pi.brg,smoothstep(.45,.9,fr))+.06,smoothstep(.12,.6,fr)*.85); } if(pie<.5&&z<-1.12&&y>.40&&abs(normalize(cross(dFdx(vO),dFdy(vO))).y)>.75){ pi=vec3(.035,.04,.045)*(.7+.6*bo(sin(z*90.))); mate=1.; }
        // nombre en el costado, dorsal en disco a los lados del capó
        if(pie>1.5){} else if(pie>.5){ if(y>.39&&y<.505&&z>-.8&&z<-.06&&ax>.3){ vec2 q=vec2((z+.8)/.74,(y-.39)/.115*.5+.5); if(vO.x>0.) q.x=1.-q.x; pi=mix(pi,ct,texture2D(rot,q).r); } } else if(y<.42&&z>-1.3&&z<-.3&&ax>.4){ vec2 q=vec2((z+1.3),(y-.215)/.15); if(vO.x>0.) q.x=1.-q.x; q=vec2(q.x,q.y*.5+.5); if(q.y>.5&&q.y<1.) pi=mix(pi,ct,texture2D(rot,q).r); }
        vec2 h=pie>2.5?vec2(z-.62,y-.66):pie>1.5?vec2(-vO.x,z-.60)*1.15:pie>.5?vec2(z-.27,y-.65):vec2(z-.72,y-.74); float r=length(h*vec2(.92,1.)); if(pie<3.5&&r<.14&&(ax>.12||pie>1.5&&pie<2.5)){ pi=mix(pi,c2,bo(.125-r)); pi=mix(pi,cn,bo(.125-r)*bo(r-.112)); vec2 q=h/.19; if(vO.x>0.&&!(pie>1.5&&pie<2.5)) q.x=-q.x; if(abs(q.x)<.5&&abs(q.y)<.5) pi=mix(pi,cn,texture2D(rot,vec2(q.x*.5+.25,q.y*.5+.25)).r); }
        // faros
        float hz=z+ax*.55-1.46, fa=min(.05-abs(hz),min(ax-.13,.34-ax)); if(pie<.5&&z>1.05&&z<1.6&&y>.6){ pi=mix(pi,vec3(.015,.02,.025),bo(fa)); pi=mix(pi,vec3(.8,.93,1.),bo(min(.012-abs(hz-.01),fa-.012))); } }
      diffuseColor.rgb*=pi*vColor;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,mate);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-mate;\n#endif');
  };
  m.userData.viste = c => {
    u.c1.value.set(c.c1); u.c2.value.set(c.c2); u.c3.value.set(c.c3); u.c4.value.set(c.c4 || '#1a1d21'); u.cam.value = c.acabado === 'camaleon' ? 1 : 0; { const [ro, me, cl] = ACABADO[c.acabado] || ACABADO.brillo; m.roughness = ro; m.metalness = me; m.clearcoat = cl; } u.dib.value = DIB.indexOf(c.dibujo); u.pie.value = TIPO[c.modelo] || 0; u.ct.value.set(c.dibujo === 'olas' ? (claro(c.c2) ? '#14202c' : '#ffffff') : claro(c.c1) ? '#14202c' : '#ffffff'); u.cn.value.set(claro(c.c2) ? '#14202c' : '#ffffff');
    const k = cv.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, 512, 256); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = 'italic 700 118px "Barlow Condensed", Impact, sans-serif'; k.fillText(NOMBRE[c.modelo], 256, 70, 480); k.font = 'italic 700 124px "Barlow Condensed", Impact, sans-serif'; k.fillText(c.num, 126, 198, 118); tx.needsUpdate = true;
  }; return m;
}

// ---- piloto ----
const CUERPO = { ancho: [1.16, 1.2], medio: [1.02, 1.05], fino: [.9, .9] };
// miembro de largo 1 (y de -.5 a .5): P = [y, rx, rz, dz]; tono(y) -> color
let basto = 1; // < 1: piezas más simples, para los rivales
function miembro(P, tono, n = 14, m = 12, uv = null) { const fi = basto < 1 ? .75 * basto : 1.15; n = Math.max(5, n * fi | 0); m = Math.max(7, m * (basto < 1 ? .5 : 1.25) | 0); const y0 = P[0][0], y1 = P[P.length - 1][0], k = i => P.map(q => [q[0], q[i]]), X = k(1), Z = k(2), D = k(3).map(q => [q[0], q[1] || 0]); return malla(n, m, (i, j) => { const y = mez(y0, y1, i / n), a = j / m * Math.PI * 2; return [Math.cos(a) * curva(X, y), y, Math.sin(a) * curva(Z, y) + curva(D, y)]; }, { cierra: true, inv: false, tono: (i, j) => tono(mez(y0, y1, i / n), j / m), uv: uv && ((i, j) => [j / m, i / n]) }); }
function lienzoChaleco(k, c) { // cilindro desplegado: x = 0,25 delante, 0,75 espalda
  const W = 512, H = 256, neg = '#15191d', B = rgb(c.chal), tx = claro(c.chal) ? '#14202c' : '#ffffff'; k.fillStyle = c.chal; k.fillRect(0, 0, W, H); k.fillStyle = neg; for (const x of [0, W / 2, W]) k.fillRect(x - 30, 60, 60, H); // costados
  k.fillStyle = claro(c.chal) ? '#ffffff' : '#e9e6df'; k.fillRect(0, 52, W, 9); k.fillStyle = neg; k.fillRect(W * .25 - 3, 0, 6, H); for (const y of [104, 150, 196]) { k.fillRect(0, y, W / 2, 15); k.fillStyle = '#9aa4aa'; k.fillRect(W * .25 - 15, y - 2, 30, 19); k.fillStyle = neg; } k.fillRect(W * .5, 232, W * .5, 10); k.fillRect(0, 0, W, 14);
  k.save(); k.translate(W * .75, 142); k.scale(-1, 1); k.fillStyle = tx; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `italic 700 ${c.nick ? 108 : 128}px "Barlow Condensed", Impact, sans-serif`; k.fillText(c.num, 0, c.nick ? -14 : 6, 150); if (c.nick) { k.font = '700 44px "Barlow Condensed", Impact, sans-serif'; k.fillText(c.nick.toUpperCase(), 0, 58, 150); } k.restore();
}
// torso sin chaleco: piel, y encima la parte de arriba si la hay
function lienzoPiel(k, c) {
  const W = 512, H = 256, B = c.piel, m = c.fig === 'mujer', arr = c.chal, bl = claro(arr) ? '#14202c' : '#f4f1ea'; k.fillStyle = B; k.fillRect(0, 0, W, H); k.lineCap = 'round'; const som = (a, w, f) => { k.strokeStyle = `rgba(60,20,5,${a})`; k.lineWidth = w; k.beginPath(); f(); k.stroke(); };
  som(.13, 6, () => { k.moveTo(384, 40); k.lineTo(384, 215); }); for (const s of [-1, 1]) som(.09, 8, () => { k.moveTo(384 + s * 26, 60); k.quadraticCurveTo(384 + s * 40, 92, 384 + s * 20, 112); }); // espalda
  if (!m) { for (const s of [-1, 1]) som(.2, 6, () => { k.moveTo(128 + s * 4, 97); k.quadraticCurveTo(128 + s * 38, 112, 128 + s * 56, 80); }); som(.16, 5, () => { k.moveTo(128, 60); k.lineTo(128, 212); }); for (const y of [130, 156, 182]) som(.12, 5, () => { k.moveTo(106, y); k.lineTo(150, y); }); for (const s of [-1, 1]) som(.12, 6, () => { k.moveTo(128 + s * 32, 118); k.lineTo(128 + s * 26, 205); }); }
  else som(.08, 5, () => { k.moveTo(128, 122); k.lineTo(128, 190); });
  k.fillStyle = 'rgba(60,20,5,.4)'; k.beginPath(); k.ellipse(128, 190, 3, 4, 0, 0, 7); k.fill();
  if (m && c.ropa === 'entero') { k.fillStyle = arr; k.fillRect(0, 0, W, H); k.fillStyle = bl; for (const x of [0, 256, 512]) k.fillRect(x - 9, 0, 18, H); k.fillStyle = B; k.beginPath(); k.ellipse(128, 0, 34, 44, 0, 0, 7); k.fill(); k.beginPath(); k.ellipse(384, 0, 40, 122, 0, 0, 7); k.fill(); }
  else if (m) { k.fillStyle = arr; k.fillRect(0, 62, W, 52); k.fillStyle = bl; k.fillRect(0, 106, W, 8); k.strokeStyle = arr; k.lineWidth = 17; for (const s of [-1, 1]) { k.beginPath(); k.moveTo(128 + s * 36, 70); k.lineTo(128 + s * 44, 0); k.moveTo(384 + s * 14, 70); k.lineTo(384 + s * 42, 0); k.stroke(); } }
  k.fillStyle = c.ropa === 'entero' && m ? arr : c.neo; k.fillRect(0, 224, W, 40);
}
export const enBano = c => c.ropa === 'bano' || c.ropa === 'entero';
function cabeza(c) {
  const P = rgb(c.piel), l = [], esc = f => P.map(v => v * f), CH = c.cas || c.chal; let pelo = null;
  if (c.cabeza === 'casco') {
    l.push(bola(.158, 0, .01, 0, .93, 1, 1.13, CH, 0, 22), bola(.1, 0, -.09, .085, 1.12, .62, 1.05, CH, 0, 16)); const v = new THREE.SphereGeometry(.156, 18, 8, .42, 2.3, 1.08, .62); v.scale(.97, 1, 1.18); v.translate(0, .008, .006); l.push(pinta(v, '#050c10'));
    const vis = new THREE.SphereGeometry(.16, 14, 5, .35, 2.45, .72, .34); vis.scale(1, 1.02, 1.42); l.push(pinta(vis, c.neo === CH ? '#15191d' : c.neo)); const cr = new THREE.TorusGeometry(.158, .016, 6, 20, 2.5); cr.rotateY(-Math.PI / 2); cr.scale(1.6, 1, 1.13); cr.rotateX(.35); l.push(pinta(cr, '#f1eee7')); for (const s of [-1, 1]) l.push(bola(.035, s * .06, -.095, .165, 1, .5, .5, '#15191d', 0, 8));
  } else {
    l.push(bola(.118, 0, .024, -.004, .88, 1.06, 1.03, c.piel, 0, 24), bola(.084, 0, -.040, .022, .98, .90, 1.02, c.piel, 0, 20), bola(.046, 0, -.092, .058, 1.0, .62, .86, c.piel, 0, 14), bola(.02, 0, -.012, .122, .85, 1.35, 1.1, c.piel, 0, 8)); for (const s of [-1, 1]) l.push(bola(.028, s * .107, .0, -.005, .45, 1.1, .8, c.piel, 0, 8));
    const lab = bola(.026, 0, -.068, .107, 1.15, .28, .5, '#fff', 0, 8); l.push(pinta(lab, new THREE.Color(...esc(.55)))); for (const s of [-1, 1]) { l.push(bola(.019, s * .041, .022, .103, 1.05, .72, .7, '#f4f1ec', 0, 8), bola(.0105, s * .041, .021, .115, 1, 1, .6, '#1a120d', 0, 8), bola(.024, s * .042, .052, .104, 1.1, .24, .5, c.pelo, 0, 8, [0, 0, -s * .12])); }
    if (c.fig !== 'mujer') { if (c.barba === 'barba') l.push(bola(.087, 0, -.087, .03, .97, .66, 1, c.pelo, 0, 16), bola(.03, 0, -.043, .108, 1.25, .28, .55, c.pelo, 0, 8)); else if (c.barba === 'bigote') for (const s of [-1, 1]) l.push(bola(.024, s * .017, -.045, .114, 1.15, .4, .5, c.pelo, 0, 8, [0, s * .3, -s * .25])); else if (c.barba === 'perilla') l.push(bola(.027, 0, -.112, .098, 1, 1.05, .7, c.pelo, 0, 10)); }
    if (c.gafas === 'mascara') { const e = new THREE.TorusGeometry(.121, .013, 6, 24); e.scale(.93, 1.06, 1.6); e.rotateX(Math.PI / 2); e.translate(0, .034, -.004); l.push(pinta(e, '#15191d'), bola(.074, 0, .028, .082, 1.14, .56, .62, CH, 0, 16), bola(.066, 0, .028, .095, 1.08, .47, .6, '#0b1c26', 0, 16)); }
    if (c.gafas === 'si') { for (const s of [-1, 1]) l.push(bola(.036, s * .043, .024, .108, 1.08, .74, .5, '#0a1014', 0, 12, [0, s * .25, 0]), bola(.03, s * .098, .026, .05, .16, .3, 2.1, '#0a1014', 0, 8)); l.push(bola(.02, 0, .03, .122, 1, .3, .4, '#0a1014', 0, 6)); }
    const cas = (r, ang, cl2, col, y = .028) => { const g = new THREE.SphereGeometry(r, 20, 10, 0, 6.2832, 0, ang); g.scale(.95, 1.08, 1.06); g.rotateX(cl2); g.translate(0, y, -.004); return pinta(g, col); };
    if (c.cabeza === 'gorra') { l.push(cas(.124, 1.75, -.5, c.pelo), cas(.129, 1.42, -.06, CH, .034)); const vi = new THREE.SphereGeometry(.12, 14, 5, .25, 2.65, 1.1, .42); vi.scale(.95, .35, 1.75); vi.translate(0, .045, .03); l.push(pinta(vi, CH), bola(.012, 0, .175, 0, 1.2, .6, 1.2, '#f1eee7', 0, 6)); }
    else if (c.cabeza === 'rizado') { l.push(cas(.128, 1.8, -.52, c.pelo)); for (let i = 0; i < 34; i++) { const f = i * 2.39996, y = 1 - i / 34 * 1.35, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(f) * q, z = Math.sin(f) * q; if (z > .35 && y < .5) continue; l.push(bola(.052, x * .125, .035 + y * .13, z * .125 - .012, 1, 1, 1, c.pelo, 0, 7)); } }
    else if (c.cabeza === 'sombrero') { l.push(cas(.124, 1.75, -.5, c.pelo)); const co = new THREE.SphereGeometry(.137, 18, 6, 0, 6.2832, 0, 1.45); co.scale(1, .82, 1.06); co.translate(0, .062, -.004); const al = new THREE.CylinderGeometry(.15, .245, .035, 24); al.translate(0, .07, 0); const ci = new THREE.CylinderGeometry(.139, .142, .032, 20, 1, true); ci.scale(1, 1, 1.06); ci.translate(0, .1, -.004); l.push(pinta(co, '#dcb872'), pinta(al, '#cfa75f'), pinta(ci, CH)); }
    else if (c.cabeza === 'rapado') l.push(cas(.1235, 1.72, -.5, c.pelo));
    else if (c.cabeza === 'cresta') { l.push(cas(.1215, 1.7, -.5, new THREE.Color(...esc(.72)))); for (let i = 0; i < 9; i++) { const a = -.75 + i * .33; l.push(bola(.04, 0, .03 + Math.cos(a) * .15, -Math.sin(a) * .145, .42, 1.75, .8, c.pelo, 0, 8, [-a, 0, 0])); } }
    else if (c.cabeza === 'mono') l.push(cas(.128, 1.78, -.56, c.pelo), bola(.05, 0, .1, .055, 2, .75, 1.2, c.pelo, 0, 10, [.3, 0, 0]), bola(.058, 0, .165, -.075, 1, .9, 1, c.pelo, 0, 12), bola(.044, 0, .135, -.065, 1, .4, 1, CH, 0, 10));
    else if (c.cabeza === 'melena') { l.push(cas(.131, 1.8, -.56, c.pelo), bola(.05, 0, .1, .055, 2, .75, 1.2, c.pelo, 0, 10, [.3, 0, 0])); for (const s of [-1, 1]) l.push(bola(.05, s * .098, -.02, -.02, .5, 1.9, 1.05, c.pelo, 0, 10)); pelo = [miembro([[-.36, .02, .01, .03], [-.3, .065, .024, .018], [-.14, .094, .038], [0, .102, .04, .01], [.05, .07, .03, .02]], () => rgb(c.pelo), 10, 12)]; }
    else if (c.cabeza === 'trenzas') { l.push(cas(.128, 1.78, -.56, c.pelo), bola(.05, 0, .1, .055, 2, .75, 1.2, c.pelo, 0, 10, [.3, 0, 0])); pelo = []; for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) pelo.push(bola(.031 - i * .002, s * (.066 + (i & 1) * .008), -.02 - i * .043, 0, 1, 1.05, .9, c.pelo, 0, 8)); pelo.push(bola(.02, s * .07, -.315, 0, 1, .7, 1, CH, 0, 7), bola(.018, s * .07, -.345, 0, 1, 1.5, 1, c.pelo, 0, 7)); } }
    else { l.push(cas(.128, 1.78, -.56, c.pelo)); if (c.cabeza === 'corto') for (let i = 0; i < 9; i++) { const a = (i - 4) * .27; l.push(bola(.04, Math.sin(a) * .088, .137 - Math.abs(a) * .028, .062 - Math.abs(a) * .012, .75, .75, 1.5, c.pelo, 0, 8, [-.55, a * .5, 0])); } else { l.push(bola(.05, 0, .1, .055, 2, .75, 1.2, c.pelo, 0, 10, [.3, 0, 0]), bola(.034, 0, .07, -.135, 1, 1, .8, CH, 0, 8)); pelo = miembro([[-.34, .008, .008, .02], [-.26, .03, .026, .012], [-.12, .043, .036], [0, .026, .026]], () => rgb(c.pelo), 8, 8); } }
  } return { g: junta(l), pelo: pelo && junta([].concat(pelo)) };
}

// articulaciones de cada pose: pelvis, cuello, manos (null = manillar), pies
const MD = [-.34, 1.12, .34], MI = [.34, 1.12, .34];
const POSE = {
  super: { p: [0, 1.7, -.42], c: [0, 1.86, .1], pd: [-.16, 1.62, -1.3], pi: [.16, 1.72, -1.32], cab: -.9, m: [.26, 1.96, .74] }, // Superman: suelta el manillar y vuela
  doble: { p: [0, .88, -.5], c: [0, 1.18, -.04], pd: [-.355, .37, -.28], pi: [.355, .37, -.28], cab: .3 },
  base: { p: [0, .86, -.62], c: [0, 1.36, -.24], pd: [-.355, .37, -.3], pi: [.355, .37, -.3], cab: .12 },
  izq: { p: [.34, 1.06, -.5], c: [.1, 1.45, -.12], pd: [1.2, 1.12, -.75], pi: [1.3, .98, -.42], cab: .1 },          // Barrido: las dos piernas a un lado
  der: { p: [0, 1.52, -.62], c: [0, 1.52, -.06], pd: [-.13, 1.86, -1.5], pi: [.13, 1.98, -1.52], cab: -.5 },         // Bandera: cuerpo estirado hacia atrás
  arr: { p: [0, 2.12, .24], c: [0, 1.6, .22], pd: [-.12, 2.96, .1], pi: [.12, 2.98, .34], cab: -1.6 },               // Pino sobre el manillar
  aba: { p: [0, .9, -.52], c: [0, 1.26, -.12], pd: [-.355, .37, -.28], pi: [.355, .37, -.28], cab: .2 },                // Mortal: agachado y la moto da la vuelta
};

// de pie: rodillas algo dobladas y un pie más adelantado; en los trucos sin tocar la bandeja, el cuerpo se mueve con el manillar
const DE_PIE = { base: { p: [0, 1.15, -.80], c: [0, 1.67, -.44], pd: [-.13, .385, -.50], pi: [.13, .385, -.86], cab: .16 } }, enc = { p: [0, .98, -.84], c: [0, 1.44, -.42], pd: [-.13, .385, -.50], pi: [.13, .385, -.86], cab: -.1 };
for (const k of ['aba', 'doble']) DE_PIE[k] = { ...enc, cab: POSE[k].cab }; { const mu = a => [a[0], a[1] + .14, a[2] - .33]; for (const k of ['super', 'izq', 'der', 'arr']) { const q = POSE[k]; DE_PIE[k] = { p: mu(q.p), c: mu(q.c), pd: mu(q.pd), pi: mu(q.pi), cab: q.cab, m: q.m && mu(q.m) }; } }

const _a = V(), _b = V(), _c = V(), _d = V(), Y = V(0, 1, 0), F0 = V(0, 0, 1), _x = V(), _z = V(), _m = new THREE.Matrix4();

export class ModeloMoto {
  constructor(fantasma = false, cfg = BASE, simple = false) {
    this.simple = simple || fantasma;
    const G = this.g = new THREE.Group(); G.rotation.order = 'YXZ'; this.gira = new THREE.Group(); this.gira.position.y = .7; G.add(this.gira); const B = new THREE.Group(); B.position.y = -.7; this.gira.add(B); this.B = B; this.fan = fantasma;
    const mf = this.mf = fantasma && new THREE.ShaderMaterial({ transparent: true, depthWrite: true, vertexShader: `varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=-normalize(p.xyz); gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec3 n,v; uniform float al; void main(){ float f=pow(1.-abs(dot(normalize(n),v)),1.6); gl_FragColor=vec4(mix(vec3(.05,.72,1.),vec3(.9,1.,1.),f),(.5+.5*f)*al); }`, uniforms: { al: { value: 1 } } });
    this.pint = mf || hazPintura(); this.tela = mf || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .68, side: THREE.DoubleSide }); this.bri = mf || new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: 1, side: THREE.DoubleSide });
    if (!mf) { this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 256; this.txc = new THREE.CanvasTexture(this.cv); this.txc.colorSpace = THREE.SRGBColorSpace; this.txc.anisotropy = 4; } this.cha = mf || new THREE.MeshStandardMaterial({ map: this.txc, roughness: .72, side: THREE.DoubleSide });
    const me = (p, m) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); if (!mf) o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    this.cas = me(B, this.pint); this.man = me(B, this.pint); this.man.position.set(0, 1.1, .34); this.man.rotation.x = -.35; this.ext = me(B, this.pint); this.bra = me(B, this.pint); this.bra.position.set(0, GOZNE[0], GOZNE[1]); const R = this.R = new THREE.Group(); B.add(R); this.h = {}; for (const k of ['tor', 'cad', 'bd', 'bi', 'ad', 'ai', 'md', 'mi', 'ed', 'ei', 'cu']) this.h[k] = me(R, k === 'tor' ? this.cha : this.tela);
    for (const k of ['md', 'mi', 'pd', 'pi']) this[k] = me(R, this.tela); this.cab = new THREE.Group(); R.add(this.cab); this.cabM = me(this.cab, this.bri); this.cola = me(this.cab, this.tela); this.cola.position.set(0, .07, -.15);
    this.J = { p: V(), c: V(), md: V(), mi: V(), pd: V(), pi: V(), cab: 0 }; this.sm = { lean: 0, dir: 0, alto: 0, cola: .5 }; this.viste(cfg);
  }
  // para los rivales: sin barniz ni sombras propias, que es lo caro
  ligera() { this.pint.clearcoat = 0; this.bri.clearcoat = 0; this.pint.roughness = .3; this.g.traverse(o => { o.castShadow = o.receiveShadow = false; }); return this; }
  // de lejos se quitan las piezas pequeñas
  detalle(d) { const n = d < 12 ? 0 : d < 34 ? 1 : 2; if (n === this.nd) return; this.nd = n; for (const k of ['md', 'mi', 'pd', 'pi']) this[k].visible = n < 1; for (const k of ['ad', 'ai', 'ed', 'ei', 'cu', 'cad']) this.h[k].visible = n < 2; this.man.visible = n < 2; this.bra.visible = this.conBra && n < 2; this.ext.visible = this.conExt && n < 2; }
  // cambia piezas y colores; solo rehace la ropa y la cabeza, el casco se comparte
  viste(c) {
    basto = this.simple ? .6 : 1;
    this.cfg = { ...c }; this.cas.geometry = casco(c.modelo, this.simple); const tp = this.tipo = TIPO[c.modelo] || 0; this.pie = tp === 1; this.man.geometry = tp === 1 ? manillarPie() : tp === 2 || tp === 4 ? pieza('mando') : manillar();
    this.conBra = tp === 1 || tp > 2; if (this.conBra) { this.bra.geometry = tp === 1 ? brazo(this.simple) : pieza(tp === 3 ? 'helice' : 'chorros'); this.bra.material = tp === 1 || this.mf ? this.pint : tp === 3 ? this.tela : this.cho ||= matChorro(); this.bra.castShadow = tp !== 4 && this.cas.castShadow; this.bra.rotation.set(0, 0, 0); tp === 1 ? this.bra.position.set(0, GOZNE[0], GOZNE[1]) : tp === 3 ? this.bra.position.set(...HEL) : this.bra.position.set(0, 0, 0); } this.bra.visible = this.conBra && !(this.nd > 1); this.man.rotation.x = tp === 2 || tp === 4 ? 0 : -.35; this.conExt = !!c.extra && c.extra !== 'nada' && tp !== 4; if (this.conExt) this.ext.geometry = extra(c.modelo, c.extra); this.ext.visible = this.conExt && !(this.nd > 1); if (!this.mf) { this.pint.userData.viste(c); (enBano(c) && c.vest !== 'si' ? lienzoPiel : lienzoChaleco)(this.cv.getContext('2d'), c); this.txc.needsUpdate = true; }
    const muj = c.fig === 'mujer', ban = enBano(c), des = ban && c.vest !== 'si', ent = muj && c.ropa === 'entero', [e, h0] = CUERPO[c.cuerpo], h = h0 * (muj ? .9 : 1), neo = rgb(c.neo), piel = rgb(c.piel), neg = rgb('#15191d'), cha = rgb(c.chal), bl = rgb('#e9e6df'), lar = c.ropa === 'largo', cor = c.ropa === 'corto', bot = rgb(c.bot || '#15191d'), baj = ent ? cha : neo, desc = ban && c.pies !== 'botas', suela = c.bot && c.bot !== '#1a1d21' ? c.bot : '#15191d'; this.anc = .186 * h;
    const pon = (o, g) => { o.geometry.dispose(); o.geometry = junta([g]); }, es = P => P.map(q => [q[0], q[1] * e, q[2] * e, q[3]]), H = this.h;
    // torso: cintura estrecha, pecho hacia delante, hombros caídos hacia el cuello
    if (des) pon(H.tor, miembro(muj ? [[-.62, .02, .02], [-.59, .118 * e, .094 * e], [-.48, .136 * e, .108 * e, -.004], [-.32, .124 * e, .098 * e], [-.14, .110 * e, .089 * e, .004], [.06, .130 * h, .100 * e, .008], [.22, .150 * h, .114 * e, .016], [.34, .152 * h, .104 * e, .010], [.44, .134 * h, .088], [.52, .094, .072], [.58, .064, .062, .002], [.62, .056, .058, .004]] : [[-.62, .02, .02], [-.59, .116 * e, .092 * e], [-.46, .132 * e, .104 * e], [-.22, .128 * e, .100 * e, .002], [-.02, .144 * h, .110 * e, .006], [.16, .170 * h, .125 * e, .013], [.28, .180 * h, .124 * e, .010], [.38, .176 * h, .110 * e, .003], [.46, .148 * h, .094], [.53, .100, .080, -.002], [.58, .073, .069], [.62, .062, .064, .004]], () => [1, 1, 1], 24, 26, true));
    else pon(H.tor, miembro([[-.62, .02, .02], [-.59, .120 * e, .096 * e], [-.48, .144 * e, .116 * e], [-.26, .140 * e, .116 * e, .003], [-.06, (muj ? .136 : .150) * e, .122 * e, .006], [.14, .174 * h, .140 * e, .014], [.27, .188 * h, .142 * e, .011], [.38, .184 * h, .124 * e, .004], [.46, .158 * h, .102], [.53, .106, .084, -.002], [.58, .076, .071], [.62, .064, .066, .004]], () => [1, 1, 1], 24, 26, true));
    pon(H.cad, miembro(es([[-1.05, .02, .02], [-.98, .064, .066], [-.82, .108, .110, -.006], [-.52, .140, .140, -.012], [-.15, .152, .138, -.010], [.25, .148, .124, -.004], [.7, .136, .112], [1.1, .126, .104]].map(q => muj ? [q[0], q[1] * (des ? .97 : 1.03), q[2] * (des ? .95 : 1), q[3]] : q)), y => des && muj && !ent && y > .55 ? piel : baj, 12, 16));
    const manga = y => (lar ? (y > -.1 && y < .06 ? bl : neo) : cor && y < .16 ? (y > .08 ? neg : neo) : piel); // y = -.5 hombro
    for (const s of ['d', 'i']) { pon(H['b' + s], miembro(es([[-.70, .012, .012], [-.67, .040, .046], [-.59, .060, .068], [-.46, .070, .077], [-.28, .069, .075, .002], [-.10, .060, .066, .006], [.08, .058, .068, .008], [.26, .052, .058, .004], [.42, .044, .046], [.52, .042, .044], [.60, .012, .012]].map(q => muj ? [q[0], q[1] * .88, q[2] * .86, q[3]] : q)), manga));
      pon(H['a' + s], miembro(es([[-.59, .012, .012], [-.52, .042, .044], [-.36, .053, .051, .003], [-.18, .052, .049, .002], [.04, .043, .041], [.26, .034, .032], [.44, .030, .028], [.52, .031, .029]].map(q => muj ? [q[0], q[1] * .9, q[2] * .9, q[3]] : q)), y => y > .3 ? bot : lar ? neo : piel));
      pon(H['m' + s], miembro(es([[-.64, .02, .02], [-.57, .078, .084], [-.44, .105, .110, -.004], [-.26, .109, .112, -.002], [-.05, .097, .100, .005], [.16, .081, .087, .006], [.34, .067, .072, .003], [.46, .061, .068, .007], [.54, .056, .062, .008], [.62, .015, .015]]), y => ban ? (muj ? (y < -.46 ? baj : piel) : y < .02 ? neo : y < .08 ? bl : piel) : cor && y > .22 ? (y < .3 ? neg : piel) : y > -.02 && y < .1 && !cor ? cha : neo));
      pon(H['e' + s], miembro(es([[-.60, .015, .015], [-.54, .054, .058, .004], [-.42, .058, .064, -.002], [-.24, .063, .073, -.014], [-.06, .057, .065, -.013], [.14, .045, .050, -.007], [.34, .037, .040], [.5, .040, .044]]), y => ban ? (desc || y < .18 ? piel : bot) : y > .18 ? bot : cor ? piel : neo)); }
    pon(H.cu, miembro([[-.75, .078, .072], [-.4, .062, .064], [0, .054 * (muj ? .92 : 1.08), .057], [.6, .055, .058]], y => lar && y < -.1 ? neo : piel, 6, 10));
    const mano = s => { const l = [bola(.05, 0, 0, -.005, 1.05, .92, 1, suela, 0, 10)]; for (let i = 0; i < 4; i++) l.push(bola(.02, (i - 1.5) * .023, -.012, .042, .62, 1.5, 1, i % 2 ? '#15191d' : '#242b30', 0, 7)); l.push(bola(.018, -s * .04, -.02, -.02, 1.4, .9, 1.2, '#242b30', 0, 7)); return junta(l); }, bota = () => desc ? junta([bola(.06, 0, .01, -.045, .72, 1, .95, c.piel, 0, 12), bola(.066, 0, -.02, .055, .68, .5, 1.6, c.piel, 0, 12), ...[0, 1, 2, 3].map(i => bola(.015, (i - 1.5) * .021, -.034, .152 - Math.abs(i - 1.2) * .008, 1, .8, 1.3, c.piel, 0, 6))]) : junta([bola(.075, 0, .02, -.035, .72, 1.05, .95, suela, 0, 12), bola(.08, 0, -.012, .075, .68, .56, 1.45, suela, 0, 12), bola(.08, 0, -.045, .035, .74, .2, 1.95, c.chal, 0, 12)]);
    for (const [k, g] of [['md', mano(-1)], ['mi', mano(1)], ['pd', bota()], ['pi', bota()]]) { this[k].geometry.dispose(); this[k].geometry = g; } const q = cabeza(c); this.cabM.geometry.dispose(); this.cabM.geometry = q.g; this.cabM.material = c.cabeza === 'casco' ? this.bri : this.tela; this.cola.visible = !!q.pelo; if (q.pelo) { this.cola.geometry.dispose(); this.cola.geometry = q.pelo; } basto = 1;
  }
  _hueso(o, a, b, fr = F0) { _d.subVectors(b, a); const l = _d.length() || 1e-3; o.position.addVectors(a, b).multiplyScalar(.5); _d.divideScalar(l); _z.copy(fr).addScaledVector(_d, -fr.dot(_d)); if (_z.lengthSq() < .01) _z.set(0, -_d.z, _d.y); _z.normalize(); _x.crossVectors(_d, _z); _m.makeBasis(_x, _d, _z); o.quaternion.setFromRotationMatrix(_m); o.scale.set(1, l, 1); }
  _dos(o1, o2, a, b, l1, l2, polo, fr) { // dos huesos con codo o rodilla hacia "polo"
    _a.subVectors(b, a); let d = _a.length(); const m = (l1 + l2) * .995; if (d > m) { _b.copy(a).addScaledVector(_a, m / d); b.copy(_b); d = m; _a.subVectors(b, a); }
    _a.divideScalar(d); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); _c.copy(polo).addScaledVector(_a, -polo.dot(_a)).normalize(); _b.copy(a).addScaledVector(_a, x).addScaledVector(_c, h); const cod = _b.clone(); this._hueso(o1, a, cod, fr); this._hueso(o2, cod, b, fr);
  }
  // e: {x,y,z,yaw,pit,rol,dir,lean,truco:id|null,tt:0..1,aire,agacha}
  pon(e, dt) {
    const g = this.g, s = this.sm; g.position.set(e.x, e.y, e.z); g.rotation.set(-e.pit, e.yaw, e.rol); const k = 1 - Math.exp(-dt * 9);
    s.lean += ((e.lean || 0) * Math.sign(e.dir || 0) - s.lean) * k; s.dir += ((e.dir || 0) - s.dir) * k; s.alto += ((e.agacha || 0) - s.alto) * (1 - Math.exp(-dt * 12));
    const tp = this.tipo, suelto = tp === 2 || tp === 4; // sin manillar: tabla y flyboard
    if (e.v === undefined) { const a = this.pa ||= V().copy(g.position), d = a.distanceTo(g.position) / Math.max(dt, .001); a.copy(g.position); if (d < 70) this.vE = (this.vE || 0) + (d - (this.vE || 0)) * k; } const vel = e.v ?? this.vE ?? 0;
    { const o = ALZA[tp] * (e.alza ?? (tp === 4 ? .5 + .5 * sv((vel - 2) / 12) : tp === 3 ? 1 : sv((vel - 5) / 8))); this.alz = (this.alz || 0) + (o - (this.alz || 0)) * (1 - Math.exp(-dt * 3.2)); this.gira.position.y = .7 + this.alz - (suelto ? s.alto * .12 : 0); }
    const PO = POSTURA[tp] || (this.pie ? DE_PIE : POSE), T = e.truco && PO[e.truco], t = e.tt || 0, u = T ? sv(t / .3) * sv((1 - t) / .22) : 0, A = PO.base, J = this.J;
    const m = (d, q) => d.set(mez(A[q][0], T ? T[q][0] : 0, u), mez(A[q][1], T ? T[q][1] : 0, u), mez(A[q][2], T ? T[q][2] : 0, u));
    m(J.p, 'p'); m(J.c, 'c'); m(J.pd, 'pd'); m(J.pi, 'pi');
    const L = s.lean, D = s.dir, w = 1 - u; // cuerpo hacia dentro de la curva
    J.p.x -= (L * .3 + D * .05) * w; J.p.y += (-Math.abs(L) * .04 - s.alto * .1) * w; J.p.z -= Math.abs(L) * .06 * w; J.c.x -= (L * .56 + D * .1) * w; J.c.y -= (Math.abs(L) * .17 + s.alto * .13) * w; J.c.z += (s.alto * .06) * w; if (this.pie || suelto) { J.p.y -= s.alto * .10 * w; J.c.y -= s.alto * .09 * w; }
    const cd = Math.cos(D * .42), sd = Math.sin(-D * .42), an = this.pie ? .30 : .37; let my = 1.1, mz = .34;
    if (this.pie) { const g = INCL + (e.pit > 0 ? -.10 * Math.min(1, e.pit * 2) : 0) - s.alto * .09 * w - Math.abs(L) * .08 * w; my = GOZNE[0] + Math.sin(g) * BRAZO; mz = GOZNE[1] - Math.cos(g) * BRAZO; this.bra.rotation.x = g; } // el brazo sube y baja con el cuerpo
    this.man.position.set(0, my, mz); this.man.rotation.y = -D * .42; J.md.set(-an * cd, my + .025, mz + .01 + an * sd); J.mi.set(an * cd, my + .025, mz + .01 - an * sd);
    const gy = tp === 2 ? mez(A.gy, T ? T.gy : 0, u) : 0, fr = V(Math.sin(gy), 0, Math.cos(gy)); this.B.rotation.set(tp === 4 ? .20 * sv(vel / 26) * w : 0, 0, suelto ? L * (tp === 4 ? .42 : .26) + D * .06 : 0);
    if (suelto) { m(J.md, 'md'); m(J.mi, 'mi'); for (const q of [J.md, J.mi]) { q.x += (J.c.x - A.c[0]) * .8 * w; q.y += (J.c.y - A.c[1]) * .8 * w; } J.md.y -= D * .16 * w; J.mi.y += D * .16 * w; this.man.position.copy(J.mi); this.man.rotation.y = gy * .2; }
    if (tp === 3) this.bra.rotation.z += dt * (5 + Math.min(1, vel / 25) * 14); if (tp === 4 && this.cho) { this.cho.uniforms.t.value += dt; this.cho.uniforms.f.value = .55 + .45 * Math.min(1, vel / 12); }
    if (T && T.m && !suelto) { J.md.lerp(V(-T.m[0], T.m[1], T.m[2]), u); J.mi.lerp(V(T.m[0], T.m[1], T.m[2]), u); }
    { // vueltas de la moto. Al cambiar de truco (o al caer torcida) no salta: la diferencia se va gastando
      const G = e.truco ? giroTruco(e.truco, t) : e.gi || [0, 0, 0], v = this.vg ||= [0, 0, 0], o = this.og ||= [0, 0, 0], id = e.truco || (e.gi ? 'mal' : ''); if (id !== this.tg) { this.tg = id; for (let i = 0; i < 3; i++) { const q = v[i] - G[i]; o[i] = q - Math.round(q / (Math.PI * 2)) * Math.PI * 2; } }
      const q = Math.exp(-dt * 9); for (let i = 0; i < 3; i++) { o[i] *= q; v[i] = G[i] + o[i]; } this.gira.rotation.set(v[0] + (T && T.gx ? T.gx * u : 0), v[1], v[2]);
    }
    const h = this.h; const hom = V().copy(J.c), eje = V().subVectors(J.c, J.p).normalize(), lado = V(Math.cos(gy), 0, -Math.sin(gy));
    this._hueso(h.tor, V().copy(J.p).addScaledVector(eje, .06), V().copy(J.c).addScaledVector(eje, -.02), fr); this._hueso(h.cad, V().copy(J.p).addScaledVector(eje, -.02), V().copy(J.p).addScaledVector(eje, .1), fr);
    const invert = J.p.y > J.c.y + .2, pc = V(0, invert ? .2 : -.55, -.5); hom.addScaledVector(eje, -.085);
    this._dos(h.bd, h.ad, V().copy(hom).addScaledVector(lado, -this.anc), J.md, .32, .33, V().copy(pc).addScaledVector(lado, -.75), fr); this._dos(h.bi, h.ai, V().copy(hom).addScaledVector(lado, this.anc), J.mi, .32, .33, V().copy(pc).addScaledVector(lado, .75), fr);
    const pr = tp === 2 ? V(fr.x * 1.3, .3, fr.z * 1.3 + .3) : V(0, 1, 1.3); if (u > .5 && tp !== 4 && !(tp === 2 && e.truco === 'aba')) pr.set(0, invert ? 0 : -1, invert ? -1 : .4); this._dos(h.md, h.ed, V().copy(J.p).addScaledVector(lado, -.092), J.pd, .44, .46, V().copy(pr).add(V(-.3, 0, tp === 2 ? -.5 : 0)), fr); this._dos(h.mi, h.ei, V().copy(J.p).addScaledVector(lado, .092), J.pi, .44, .46, V().copy(pr).add(V(tp === 2 ? 0 : .3, 0, tp === 2 ? .3 : 0)), fr);
    this.md.position.copy(J.md); this.mi.position.copy(J.mi); this.pd.position.copy(J.pd).add(V(0, -.02, .05)); this.pi.position.copy(J.pi).add(V(0, -.02, .05)); this.md.rotation.y = this.mi.rotation.y = suelto ? gy * .5 : -D * .42; this.pd.rotation.y = gy * 1.45; this.pi.rotation.y = gy * 1.05; { const pu = u * (invert || e.truco === 'der' ? 1 : .3); this.pd.rotation.x = this.pi.rotation.x = pu * 1.5; }
    if (this.cola.visible) { s.cola += (Math.min(1.35, .35 + (e.v || 0) * .035) + Math.sin((this.tc = (this.tc || 0) + dt) * 13) * .07 * Math.min(1, (e.v || 0) / 10) - s.cola) * k; this.cola.rotation.set(s.cola, 0, D * .5); }
    if (e.fuera) { const f = e.fuera; this.g.updateMatrixWorld(true); _a.set(f.x, f.y, f.z); this.B.worldToLocal(_a); this.R.rotation.set(f.r, 0, f.r * .3); _b.copy(J.p).applyEuler(this.R.rotation); this.R.position.copy(_a).sub(_b); } else { this.R.position.set(0, 0, 0); this.R.rotation.set(0, 0, 0); }
    this.cab.position.copy(J.c).addScaledVector(eje, .17).add(V(0, .03 * w, .05 * w)); this._hueso(h.cu, J.c, this.cab.position); this.cab.rotation.set(mez(.08 + e.pit * .5, T ? T.cab : 0, u), -D * .35 * w + gy * .22, L * .22 * w);
  }
}
