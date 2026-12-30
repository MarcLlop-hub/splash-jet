// Las naves que no son motos: tablas voladoras (eFoil), hovercraft y flyboard. Solo la forma y la postura; corren igual que las demás.
import * as THREE from 'three';
// tipo: 1 de pie con brazo, 2 tabla voladora, 3 hovercraft, 4 flyboard, 5 flotador, 6 lancha, 7 nave tapada con una lona (0 = sentada). alza: cuánto sube sobre el agua al correr
export const TIPO = { xaloc: 1, llebeig: 2, migjorn: 3, ponent: 4, tramuntana: 5, ostro: 6, lona: 7 }, ALZA = [0, 0, .62, .10, 1.05, 0, 0, 0];
// posturas: como las de modelo.js, con las manos propias (md, mi) porque no hay manillar. gx: vuelta extra de todo el conjunto
const F = .425, tabla = {
  base: { p: [.13, 1.05, -.14], c: [-.06, 1.51, .05], pd: [.05, F, -.50], pi: [.05, F, .27], cab: .1, md: [-.42, 1.12, -.36], mi: [-.16, 1.24, .60], gy: -.95 },
  izq: { p: [.52, .92, -.05], c: [.16, 1.0, .12], pd: [1.25, .95, -.34], pi: [1.3, 1.08, .02], cab: -.2, md: [-.12, .42, -.12], mi: [.05, .42, .42], gy: -.3 },   // Barrido: manos en la tabla y las dos piernas fuera
  der: { p: [0, 1.0, -.36], c: [0, .88, .16], pd: [-.12, 1.22, -1.2], pi: [.12, 1.34, -1.22], cab: -.6, md: [-.24, .40, .44], mi: [.24, .40, .44], gy: 0 },      // Bandera: agarrado a la punta
  arr: { p: [0, 1.48, .02], c: [0, .97, .04], pd: [-.10, 2.34, -.1], pi: [.10, 2.32, .2], cab: -1.4, md: [-.24, .38, .02], mi: [.24, .38, .02], gy: 0 },          // Pino sobre la tabla
  aba: { p: [.16, .82, -.14], c: [-.08, 1.2, .04], pd: [.05, F, -.44], pi: [.05, F, .24], cab: .2, md: [-.24, .50, -.10], mi: [-.42, 1.0, .5], gy: -.95 },
}, fly = {
  base: { p: [0, 1.27, -.05], c: [0, 1.77, .05], pd: [-.17, .46, 0], pi: [.17, .46, 0], cab: .1, md: [-.60, 1.50, .16], mi: [.60, 1.50, .16] },
  izq: { p: [.22, 1.12, -.08], c: [.40, 1.46, .16], pd: [-.17, .46, 0], pi: [.17, .46, 0], cab: 0, md: [-.02, 1.95, .1], mi: [.38, .92, .24] },
  der: { p: [0, 1.25, .14], c: [0, 1.70, -.14], pd: [-.17, .46, 0], pi: [.17, .46, 0], cab: -.7, md: [-.42, 2.12, -.34], mi: [.42, 2.12, -.34] },
  arr: { p: [0, 1.30, -.02], c: [0, 1.82, 0], pd: [-.17, .46, 0], pi: [.17, .46, 0], cab: -.3, md: [-.16, 2.38, .06], mi: [.16, 2.38, .06], gx: Math.PI },       // cabeza abajo
  aba: { p: [0, 1.02, -.24], c: [0, 1.38, .06], pd: [-.17, .46, 0], pi: [.17, .46, 0], cab: .4, md: [-.26, .86, .2], mi: [.26, .86, .2] },
};
for (const q of [tabla, fly]) { q.super = q.der; q.doble = q.aba; }
export const POSTURA = { 2: tabla, 4: fly };

// k: las herramientas de modelo.js (malla, bola, junta, pinta, curva, mez, sv, rgb, caja)
export function hazRaras({ malla, bola, junta, pinta, curva, mez, sv, rgb, caja }) {
  const tubo = (r1, r2, h, x, y, z, c, zona = 0, n = 14, rx = Math.PI / 2) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); g.rotateX(rx); g.translate(x, y, z); return pinta(g, c, zona); };
  const aro = (R, r, x, y, z, c, zona = 0, n = 36, m = 8) => { const g = new THREE.TorusGeometry(R, r, m, n); g.translate(x, y, z); return pinta(g, c, zona); };
  // ala con flecha y puntas caídas
  const ala = (env, cu, y, z, gor, c) => malla(16, 10, (i, j) => { const u = i / 8 - 1, a = j / 10 * Math.PI * 2, k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))), C = cu * (.25 + .75 * k); return [u * env, y - .07 * u * u + Math.sin(a) * gor * (.2 + .8 * k), z - Math.abs(u) * cu * .55 + Math.cos(a) * C * .5]; }, { cierra: true, tono: () => rgb(c) });
  const TABLA = {
    llebeig: { w: [[-1.0, .015], [-.96, .10], [-.75, .19], [-.25, .27], [.2, .262], [.7, .165], [1.05, .06], [1.2, .006]], r: [[-1.0, .05], [-.6, .01], [.2, 0], [.8, .05], [1.2, .17]], e: .15 }, // afilada, de carreras
  };
  function efoil(id, simple) {
    const T = TABLA[id], n = simple ? 16 : 34, m = simple ? 8 : 16, z0 = T.w[0][0], z1 = T.w[T.w.length - 1][0], Z = i => mez(z0, z1, .5 - .5 * Math.cos(i / n * Math.PI)), G = [], y0 = .255, gr = (z, w) => T.e * .5 * Math.min(1, w / .12);
    const alto = (x, z) => { const w = curva(T.w, z), q = Math.min(1, Math.abs(x) / w); return y0 + curva(T.r, z) + gr(z, w) * Math.pow(1 - Math.pow(q, 3.2), .5); };
    for (const [s, zona] of [[1, 1], [-1, 2]]) G.push(malla(n, m, (i, j) => { const z = Z(i), w = curva(T.w, z), a = j / m * Math.PI, c = Math.cos(a), x = Math.sign(c) * Math.pow(Math.abs(c), .8) * w; return [x, s > 0 ? alto(x, z) : y0 + curva(T.r, z) - gr(z, w) * Math.pow(Math.sin(a), id === 'llebeig' ? .9 : .55) * (id === 'llebeig' ? 1.15 : 1), z]; }, { zona, inv: s < 0 }));
    // canto, alfombrilla con reborde y asa
    G.push(malla(n, 6, (i, j) => { const z = Z(i), w = curva(T.w, z), a = j / 6 * Math.PI * 2; return [w * .985 + Math.cos(a) * .014, y0 + curva(T.r, z) + Math.sin(a) * .016, z]; }, { cierra: true, zona: 6 }), malla(n, 6, (i, j) => { const z = Z(i), w = curva(T.w, z), a = j / 6 * Math.PI * 2; return [-w * .985 + Math.cos(a) * .014, y0 + curva(T.r, z) + Math.sin(a) * .016, z]; }, { cierra: true, zona: 6 }));
    for (const [k, a, b, sube, zona] of [[.84, -.80, .48, .006, 5], [.76, -.77, .45, .012, 4]]) G.push(malla(simple ? 8 : 18, 6, (i, j) => { const q = i / (simple ? 8 : 18), z = mez(a, b, q), x = (j / 3 - 1) * curva(T.w, z) * k * Math.pow(Math.sin(Math.max(.04, Math.min(.96, q)) * Math.PI), .22); return [x, alto(x, z) + sube, z]; }, { zona }));
    if (!simple) { const g = new THREE.TorusGeometry(.055, .011, 6, 12, Math.PI); g.rotateY(Math.PI / 2); g.translate(0, y0 + T.e * .5 + .01, -.10); G.push(pinta(g, '#20262b')); }
    // mástil, motor y alas
    G.push(malla(8, 12, (i, j) => { const y = mez(y0, -.60, i / 8), a = j / 12 * Math.PI * 2; return [Math.cos(a) * .02, y, -.30 + Math.sin(a) * .075 + (y0 - y) * -.05]; }, { cierra: true, zona: 7 }), bola(.052, 0, -.60, -.30, 1, 1, 5.6, '#1b2126', 0, 12), tubo(.066, .066, .14, 0, -.52, -.46, '#2b333a'), aro(.085, .014, 0, -.52, -.55, '#59636b', 0, 16, 6));
    const E = .36; G.push(ala(E, .16, -.60, -.08, .017, '#232b31'), ala(E * .48, .11, -.59, -.57, .011, '#232b31')); return junta(G);
  }
  function hover(simple) {
    const n = simple ? 40 : 112, G = [], P = a => { const c = Math.cos(a), s = Math.sin(a), e = .72; return [Math.sign(c) * Math.pow(Math.abs(c), e) * .66, -.10 + Math.sign(s) * Math.pow(Math.abs(s), e) * (s > 0 ? 1.42 : 1.36) * 1]; }, pun = (a, k) => { const [x, z] = P(a), f = z > .5 ? 1 - .42 * sv((z - .5) / .85) : 1; return [x * f * k, z * k + (1 - k) * -.10]; };
    // faldón de goma, hinchado y con pliegues
    G.push(malla(n, simple ? 6 : 10, (i, j) => { const a = i / n * Math.PI * 2, v = j / (simple ? 6 : 10), pl = .5 + .5 * Math.cos(a * 28), b = Math.sin(v * Math.PI), [x, z] = pun(a, .93 + (.125 + .03 * pl) * Math.pow(b, .7)); return [x, mez(.03, .37, v) + b * .01, z]; }, { tono: i => { const v = .55 + .45 * (.5 + .5 * Math.cos(i / n * Math.PI * 56)); return rgb('#20272c').map(q => q * v); }, inv: true }));
    // cubierta: borde redondeado y suelo antideslizante
    G.push(malla(n, 3, (i, j) => { const a = i / n * Math.PI * 2, [x, z] = pun(a, [1.0, .985, .93, .84][j]); return [x, [.35, .395, .41, .385][j], z]; }, { zona: 1, inv: true }), malla(n, 1, (i, j) => { const [x, z] = pun(i / n * Math.PI * 2, j ? 0 : .84); return [x, j ? .37 : .385, z]; }, { zona: 2, inv: true }));
    // carenado delantero, consola y rejillas
    const L = [[.02, .30], [.35, .36], [.75, .29], [1.05, .15], [1.2, .02]], A = [[.02, .82], [.32, .955], [.6, .86], [.95, .62], [1.2, .40]], N = simple ? 10 : 22, M = simple ? 10 : 18;
    G.push(malla(N, M, (i, j) => { const z = mez(.02, 1.2, i / N), a = j / M * Math.PI, c = Math.cos(a); return [Math.sign(c) * Math.pow(Math.abs(c), .75) * curva(L, z), .38 + (curva(A, z) - .38) * Math.pow(Math.sin(a), .8), z]; }, { zona: 1 }), malla(1, M, (i, j) => { const a = j / M * Math.PI, c = Math.cos(a); return i ? [Math.sign(c) * Math.pow(Math.abs(c), .75) * .30, .38 + .44 * Math.pow(Math.sin(a), .8), .02] : [0, .5, .02]; }, { zona: 2 }), bola(.24, 0, .92, .34, 1.1, .34, 1.0, '#14181b', 0, 16));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.push(bola(.05, s * (.335 - i * .022), .60 - i * .02, .36 + i * .15, .35, 1.9 - i * .25, .62, '#0c1013', 0, 8, [0, 0, s * .35]));
    // asiento
    const asi = [[-.95, .62], [-.9, .88], [-.8, .92], [-.7, .83], [-.5, .745], [-.2, .76], [.02, .80]], an = [[-.95, .18], [-.8, .24], [-.5, .22], [-.2, .19], [.02, .16]];
    G.push(malla(simple ? 10 : 22, 14, (i, j) => { const z = mez(-.95, .02, i / (simple ? 10 : 22)), a = j / 14 * Math.PI, c = Math.cos(a), y = .38; return [Math.sign(c) * Math.pow(Math.abs(c), .6) * curva(an, z), y + (curva(asi, z) - y) * Math.pow(Math.sin(a), .5), z]; }, { zona: 3 }));
    // túnel de la hélice: aro grueso, tirantes, rejilla y timones
    const Y = HEL[1], K = HEL[2], R = .60; G.push(malla(simple ? 24 : 48, 8, (i, j) => { const a = i / (simple ? 24 : 48) * Math.PI * 2, b = j / 8 * Math.PI * 2, r = R + Math.cos(b) * .032; return [Math.cos(a) * r, Y + Math.sin(a) * r, K + Math.sin(b) * .17]; }, { zona: 2, cierra: true }), aro(R, .035, 0, Y, K + .17, '#fff', 6, simple ? 20 : 40), bola(.10, 0, Y, K + .06, 1, 1, 1.5, '#2b333a', 0, 12));
    for (const [a, g] of [[.55, .016], [2.59, .016], [-1.57, .03]]) { const q = new THREE.CylinderGeometry(g, g, R, 6); q.translate(0, R / 2, 0); q.rotateZ(a - Math.PI / 2); q.translate(0, Y, K + .13); G.push(pinta(q, '#59636b')); }
    if (!simple) { for (const q of [.2, .4]) G.push(aro(q, .0045, 0, Y, K + .19, '#aab4ba', 0, 32, 4)); for (let i = 0; i < 12; i++) { const q = new THREE.CylinderGeometry(.0045, .0045, R, 4); q.translate(0, R / 2, 0); q.rotateZ(i * Math.PI / 6); q.translate(0, Y, K + .19); G.push(pinta(q, '#aab4ba')); } }
    for (const s of [-1, 1]) G.push(caja(.02, .86, .17, s * .24, Y, K - .25, '#fff', 0, 6)); G.push(caja(.52, .02, .05, 0, Y + .43, K - .22, '#59636b'), caja(.52, .02, .05, 0, Y - .43, K - .22, '#59636b')); G.push(caja(.62, .40, .30, 0, .55, K + .02, '#1b2126')); for (const s of [-1, 1]) { const q = new THREE.CylinderGeometry(.014, .014, .95, 6); q.rotateX(1.02); q.translate(s * .42, .72, K + .52); G.push(pinta(q, '#8b959c')); }
    return junta(G);
  }
  const asiento = (y, ancho, simple) => { const H = [[-1.0, y], [-.94, .72], [-.85, .765], [-.6, .745], [-.2, .755], [0, .74], [.08, y]], N = simple ? 10 : 22; return malla(N, 14, (i, j) => { const z = mez(-1.0, .08, i / N), a = j / 14 * Math.PI, c = Math.cos(a), h = curva(H, z); return [Math.sign(c) * Math.pow(Math.abs(c), .6) * ancho * (.8 + .2 * Math.min(1, (z + 1) * 4)), y + (h - y) * Math.pow(Math.sin(a), .5), z]; }, { zona: 3 }); };
  // flotador flamenco: rosco hinchado, cuello, alas y un motorcito
  function flotador(simple) {
    const n = simple ? 26 : 60, m = simple ? 8 : 16, G = [], E = a => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), .82) * .55, -.12 + Math.sign(s) * Math.pow(Math.abs(s), .82) * 1.08]; };
    G.push(malla(n, m, (i, j) => { const a = i / n * Math.PI * 2, b = j / m * Math.PI * 2, [x, z] = E(a), q = Math.hypot(Math.cos(a), Math.sin(a) * .6), pl = 1 + .025 * Math.cos(a * 18), r = .185 * pl; return [x + Math.cos(a) / q * Math.cos(b) * r, .31 + Math.sin(b) * r * 1.05, z + Math.sin(a) * .6 / q * Math.cos(b) * r]; }, { zona: 1, cierra: true, inv: true }), malla(n, 1, (i, j) => { const [x, z] = E(i / n * Math.PI * 2); return j ? [0, .33, -.12] : [x, .33, z]; }, { zona: 4, inv: true }), asiento(.33, .19, simple));
    // consola bajo el manillar y cuello en S
    G.push(malla(8, 14, (i, j) => { const u = i / 8, a = j / 14 * Math.PI * 2, r = mez(.24, .10, sv(u)); return [Math.cos(a) * r, .33 + u * .70, .40 + Math.sin(a) * r * 1.15 - u * .06]; }, { zona: 2, cierra: true }));
    const C = [[0, .40], [.25, .72], [.5, 1.05], [.75, 1.42], [1, 1.70]], Z = [[0, .78], [.25, 1.02], [.5, 1.08], [.75, .96], [1, 1.02]], R = [[0, .22], [.3, .15], [.7, .105], [1, .115]], k = simple ? 10 : 26;
    G.push(malla(k, simple ? 8 : 14, (i, j) => { const u = i / k, e = .01, y = curva(C, u), z = curva(Z, u), dy = curva(C, u + e) - curva(C, u - e), dz = curva(Z, u + e) - curva(Z, u - e), L = Math.hypot(dy, dz) || 1, a = j / (simple ? 8 : 14) * Math.PI * 2, r = curva(R, u); return [Math.cos(a) * r, y - Math.sin(a) * r * dz / L, z + Math.sin(a) * r * dy / L]; }, { zona: 1, cierra: true, inv: true }));
    G.push(bola(.165, 0, 1.75, 1.07, .86, .92, 1.12, '#fff', 1, 18), bola(.10, 0, 1.70, 1.25, .72, .72, 1.1, '#f7efe2', 0, 14), bola(.078, 0, 1.625, 1.335, .66, 1.25, .8, '#14181b', 0, 12, [-.55, 0, 0]));
    for (const s of [-1, 1]) { G.push(bola(.030, s * .125, 1.80, 1.15, .6, 1, 1, '#fff', 0, 10), bola(.018, s * .140, 1.80, 1.162, .6, 1, 1, '#101417', 0, 8)); for (let i = 0; i < 3; i++) G.push(bola(.30, s * (.60 + i * .025), .52 + i * .045, -.42 - i * .17, .22, .60 - i * .06, 1.35 - i * .12, '#fff', 2, 14, [.25 + i * .12, 0, -s * .22])); }
    for (const [x, a] of [[-.09, -.3], [0, 0], [.09, .3]]) G.push(bola(.17, x, .62, -1.20, .42, 1.25, .5, '#fff', 2, 12, [-.55, 0, -a]));
    G.push(caja(.20, .26, .16, 0, .50, -1.42, '#1b2126'), bola(.12, 0, .64, -1.42, .95, .55, .85, '#59636b', 0, 12), tubo(.03, .03, .50, 0, .20, -1.44, '#2b333a', 0, 8, 0)); return junta(G);
  }
  // lancha clásica: casco pintado, cubierta de madera, parabrisas y aletas de cola
  function lancha(simple) {
    const n = simple ? 18 : 46, m = simple ? 14 : 36, z0 = -1.5, z1 = 1.8, W = [[-1.5, .53], [-.9, .60], [0, .62], [.6, .57], [1.1, .42], [1.5, .22], [1.74, .06], [1.8, .012]], B = [[-1.5, .44], [-.4, .45], [.6, .52], [1.8, .66]], Q = [[-1.5, -.02], [.5, -.04], [1.2, .10], [1.8, .60]], Zz = i => mez(z0, z1, 1 - Math.pow(1 - i / n, 1.5)), G = [];
    for (const s of [-1, 1]) G.push(malla(n, 8, (i, j) => { const z = Zz(i), w = curva(W, z), b = curva(B, z), k = Math.min(b - .03, curva(Q, z)), v = j / 8; return [s * w * Math.pow(Math.sin(v * Math.PI / 2), .62), mez(k, b, Math.pow(v, 1.5)), z]; }, { zona: 1, inv: s > 0 }), malla(n, 6, (i, j) => { const z = Zz(i), a = j / 6 * Math.PI * 2; return [s * curva(W, z) + Math.cos(a) * .016, curva(B, z) + Math.sin(a) * .02, z]; }, { cierra: true, tono: () => rgb('#c9d2d8') }));
    const mad = ['#7a3514', '#8b4018', '#6f2f11'].map(rgb), cla = rgb('#dcb27a'), dip = (x, z) => sv((.50 - Math.abs(x)) / .07) * sv((z + 1.06) / .1) * sv((.17 - z) / .1);
    G.push(malla(n * (simple ? 1 : 2), m, (i, j) => { const u = i / (n * (simple ? 1 : 2)), z = mez(z0, z1, 1 - Math.pow(1 - u, 1.35)), w = curva(W, z), x = (j / m * 2 - 1) * w, b = curva(B, z); return [x, b + .055 * (1 - (x / w) ** 2) - .13 * dip(x, z) + .43 * Math.exp(-(((z - .40) / .25) ** 2) - (x / .19) ** 2), z]; }, { inv: false, tono: (i, j) => j % 4 === 0 ? cla : mad[(j / 4 | 0) % 3] }), malla(1, m, (i, j) => { const x = (j / m * 2 - 1) * .53; return i ? [x, .44 + .055 * (1 - (x / .53) ** 2), z0] : [x, -.02 + .36 * Math.pow(Math.abs(x) / .53, 1.6), z0]; }, { zona: 1, inv: false }), asiento(.33, .20, simple));
    // parabrisas bajo con marco, faro, aletas, luces y escapes
    G.push(malla(simple ? 10 : 22, 2, (i, j) => { const a = mez(-1.15, 1.15, i / (simple ? 10 : 22)), v = j / 2; return [Math.sin(a) * (.42 - v * .03), .56 + v * .25 * Math.cos(a * .8), .52 + Math.cos(a) * .26 - v * .15]; }, { tono: () => rgb('#1d3f4c') }), malla(simple ? 10 : 22, 6, (i, j) => { const a = mez(-1.15, 1.15, i / (simple ? 10 : 22)), b = j / 6 * Math.PI * 2; return [Math.sin(a) * .39, .56 + .25 * Math.cos(a * .8) + Math.cos(b) * .012, .37 + Math.cos(a) * .26 + Math.sin(b) * .012]; }, { cierra: true, tono: () => rgb('#dfe6ea') }), bola(.075, 0, .70, 1.42, 1, .85, 1.5, '#dfe6ea', 0, 14), bola(.055, 0, .70, 1.51, 1, .85, .6, '#fff6d0', 0, 12));
    for (const s of [-1, 1]) { G.push(malla(simple ? 8 : 16, 6, (i, j) => { const u = i / (simple ? 8 : 16), z = mez(-1.58, -.62, u), h = .40 * Math.pow(1 - u, .75), a = j / 6 * Math.PI, t = Math.sin(a); return [s * (.49 + h * .22 * t) + Math.cos(a) * .035, curva(B, z) + h * t, z]; }, { zona: 2 }), bola(.045, s * .55, .72, -1.57, .7, 1.2, .8, '#ff2a20', 0, 10), tubo(.045, .045, .16, s * .24, .20, -1.55, '#dfe6ea', 0, 12), tubo(.032, .032, .01, s * .24, .20, -1.635, '#0a0c0e', 0, 10)); }
    G.push(bola(.24, 0, .47, -1.25, 1, .55, .75, '#dfe6ea', 0, 14), caja(.34, .03, .02, 0, .52, -1.08, '#59636b')); return junta(G);
  }
  // lona: tapa la nave sorpresa sin dejar ver qué es
  function tapada() { const n = 40, m = 72, c = rgb('#174a63'), W = [[0, .30], [.4, .55], [.8, .66], [1, .74]]; return junta([malla(n, m, (i, j) => { const u = i / n, a = j / m * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), pl = Math.pow(u, 1.6) * (.05 * Math.sin(a * 11 + Math.sin(a * 3) * 1.5) + .025 * Math.sin(a * 23)), r = Math.pow(u, .62), al = 1.42 * (1 - Math.pow(u, 2.6)) * (1 - .24 * sv((z * r + .1) / .8)) + .04 + .05 * Math.sin(a * 5) * u; return [x * (r * .70 + pl), al + pl * .4, -.05 + z * (r * 1.42 + pl)]; }, { cierra: true, inv: true, tono: (i, j) => { const a = j / m * Math.PI * 2, v = .72 + .28 * Math.sin(a * 11 + Math.sin(a * 3) * 1.5) * Math.pow(i / n, 1.2), f = i > n - 3 ? [1, .78, .12] : c; return f.map(q => q * v); } })]); }
  const helice = () => { const G = [bola(.075, 0, 0, 0, 1, 1, 1.2, '#59636b', 0, 10)]; for (let i = 0; i < 6; i++) { const g = malla(6, 1, (k, j) => { const u = k / 6, c = .055 + .05 * Math.sin(u * 2.6), t = 1.0 - .6 * u, x = (j - .5) * 2 * c; return [x * Math.cos(t), .05 + u * .50, x * Math.sin(t)]; }, { tono: k => k > 5 ? [1, .55, .02] : [.09, .11, .12] }); g.rotateZ(i * Math.PI / 3); G.push(g); } return junta(G); };
  // flyboard: dos plataformas con sus toberas, unidas, y la manguera que baja al agua
  function volador(simple) {
    const G = [caja(.30, .07, .20, 0, .345, 0, '#fff', 0, 2), bola(.085, 0, .27, -.03, 1, 1.1, 1, '#1b2126', 0, 12), aro(.075, .018, 0, 0, 0, '#59636b', 0, 14, 6).rotateX(Math.PI / 2).translate(0, .20, -.03)]; G[2].userData.zona = 0;
    for (const s of [-1, 1]) G.push(bola(.15, s * .19, .365, .02, .72, .30, 1.12, '#fff', 1, 16), bola(.13, s * .19, .395, .02, .74, .2, 1.1, '#14181b', 5, 12), tubo(.062, .088, .20, s * .22, .245, -.01, '#fff', 1, 14, 0), tubo(.055, .055, .02, s * .22, .14, -.01, '#0a0c0e', 0, 12, 0), aro(.09, .022, 0, 0, 0, '#fff', 6, 16, 6).rotateX(Math.PI / 2).scale(.8, 1, 1.05).translate(s * .17, .47, -.02), caja(.03, .10, .05, s * .085, .44, -.02, '#fff', 0, 6));
    const m = simple ? 14 : 34, M = u => [Math.sin(u * 5) * .05 * u, .20 - 1.62 * Math.pow(u, .8), -.03 - 2.5 * Math.pow(u, 1.9)]; G.push(malla(m, 8, (i, j) => { const u = i / m, [x, y, z] = M(u), a = j / 8 * Math.PI * 2, r = .052 + .006 * (i & 1); return [x + Math.cos(a) * r, y + Math.sin(a) * r * .8, z + Math.sin(a) * r * .6]; }, { cierra: true, zona: 6, tono: i => { const v = i % 4 < 2 ? 1 : .72; return [v, v, v]; } })); return junta(G);
  }
  const chorros = () => { const G = []; for (const s of [-1, 1]) G.push(malla(18, 12, (i, j) => { const u = i / 18, a = j / 12 * Math.PI * 2, r = .055 + .19 * Math.pow(u, .75); return [s * (.22 + .10 * u) + Math.cos(a) * r, .14 - 1.75 * u, -.01 - .55 * u * u + Math.sin(a) * r]; }, { cierra: true, uv: (i, j) => [j / 12, i / 18] })); return junta(G); };
  const mando = () => junta([caja(.045, .035, .13, 0, .03, .03, '#14181b'), caja(.05, .02, .045, 0, .055, .07, '#fff', 0, 6), bola(.012, 0, .035, .10, 1, 1, 2.4, '#59636b', 0, 6)]);
  return { casco: (id, simple) => TIPO[id] === 2 ? efoil(id, simple) : TIPO[id] === 3 ? hover(simple) : TIPO[id] === 5 ? flotador(simple) : TIPO[id] === 6 ? lancha(simple) : TIPO[id] === 7 ? tapada() : volador(simple), helice, chorros, mando };
}
export const HEL = [0, 1.06, -1.16]; // centro de la hélice
// agua a presión del flyboard: vetas que bajan y se deshacen
export const matChorro = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 1 } }, vertexShader: 'varying vec2 q; varying float b; void main(){ q=uv; vec3 n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); b=abs(dot(n,normalize(p.xyz))); gl_Position=projectionMatrix*p; }',
  fragmentShader: 'varying vec2 q; varying float b; uniform float t,f; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y); } void main(){ vec2 p=vec2(q.x*12.,q.y*5.-t*9.); p.x=mod(p.x,12.); float v=n(p)*.6+n(p*vec2(1.,2.3)+7.)*.4, a=smoothstep(.22+.62*q.y,.62+.5*q.y,v+.22)*smoothstep(.10,.75,b)*(1.-smoothstep(.70,1.,q.y))*f; gl_FragColor=vec4(mix(vec3(.62,.80,.86),vec3(1.),v),a*.9); }' });
