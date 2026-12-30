// Cala Bruma: trazado, relieve, boyas, rampas y obstáculos. Sin gráficos.
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
export const suave = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// x, z, medio ancho del canal, oleaje (0..1)
const P = [
  [-90, 236, 27, .45], [40, 243, 28, .55], [160, 226, 34, .8], [258, 160, 44, 1],
  [286, 50, 46, 1.1], [252, -52, 40, 1.1], [262, -160, 36, 1], [190, -232, 30, .8],
  [92, -216, 21, .5], [44, -140, 19, .35], [62, -52, 19, .3], [10, 18, 19, .28],
  [-78, 12, 19, .28], [-116, -70, 19, .3], [-172, -150, 21, .35], [-262, -136, 23, .4],
  [-292, -40, 22, .42], [-226, 38, 21, .4], [-232, 128, 22, .4], [-186, 204, 25, .42],
];
export const PASO = 3; // m entre muestras del trazado
// {x,z,dx,dz,w,o,s,n}: n = altura del agua (0 = abajo; más = canal elevado)
export const linea = [], rampas = [], boyas = [], solidos = [], canales = [], peraltes = [];
export let LARGO = 0, NL = 0, arco = null, meta = null, cual = '', muro = false, natural = false; // muro: hay canales; natural: las orillas son de tierra, no barreras
export const CIRCUITOS = { bruma: 'Cala Bruma', coliseo: 'Coliseo', selva: 'Río Guacamayo', parque: 'Bahía Tobogán', venecia: 'Venecia' };
export const PLANO = { bruma: [0, 0, .36], coliseo: [0, 5, .46], selva: [10, 0, .37], parque: [-5, 18, .44], venecia: [5, 10, .46] }; // centro y escala del mapa
const muestrea = (L, bruto, tot) => { // reparte por igual a lo largo
  const m = Math.round(tot / PASO); LARGO = tot; NL = m; linea.length = 0;
  let j = 0;
  for (let i = 0; i < m; i++) {
    const s = i * tot / m;
    while (L[j + 1] < s) j++;
    const t = (s - L[j]) / (L[j + 1] - L[j]), a = bruto[j], b = bruto[(j + 1) % bruto.length];
    linea.push({ s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, w: a[2] + (b[2] - a[2]) * t, o: a[3] + (b[3] - a[3]) * t, n: 0 });
  }
  for (let i = 0; i < m; i++) {
    const a = linea[(i + m - 1) % m], b = linea[(i + 1) % m], d = Math.hypot(b.x - a.x, b.z - a.z);
    linea[i].dx = (b.x - a.x) / d; linea[i].dz = (b.z - a.z) / d;
  }
};
const cierra = bruto => { const L = [0]; for (let i = 1; i <= bruto.length; i++) { const a = bruto[i - 1], b = bruto[i % bruto.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } muestrea(L, bruto, L[L.length - 1]); };
function trazaCurvas(P) {
  const n = P.length, bruto = [];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) {
    const q = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]], t = k / 60;
    bruto.push([0, 1, 2, 3].map(e => cr(q[0][e], q[1][e], q[2][e], q[3][e], t)));
  }
  cierra(bruto);
}

// ---------- Coliseo: rectas y curvas redondas ----------
// esquinas: x, z, radio, medio ancho de la recta que sale de ella
const Q = [
  [-212, -128, 32, 14], [-212, 140, 34, 12], [172, 140, 26, 10], [172, 78, 26, 12], [-118, 78, 26, 12], [-118, 4, 26, 12], [205, 4, 20, 10], [205, -140, 24, 10],
  [160, -140, 20, 10], [118, -72, 18, 11], [48, -178, 26, 11], [48, 42, 22, 10], [-22, 42, 22, 10], [-22, -58, 24, 11],
];
const M0 = [-212, -36]; // la meta, en la primera recta
// Bahía Tobogán: dos torres con cintas de subida, toboganes en zigzag y piscina de olas
const QP = [
  [-210, -170, 36, 16], [200, -170, 34, 12], [200, 90, 24, 10], [115, 90, 22, 10], [115, 10, 22, 10], [30, 10, 22, 10], [30, 100, 22, 11], [-215, 100, 36, 18],
  [-215, 205, 34, 13], [80, 205, 24, 11], [80, -90, 26, 12], [-130, -90, 26, 12], [-130, 48, 24, 13], [-210, 48, 26, 15],
];
// Venecia: la laguna, el Gran Canal en ese y los canales estrechos
const QV = [
  [-205, -185, 42, 25], [200, -185, 46, 19], [218, -40, 42, 17], [112, 60, 42, 17], [150, 190, 36, 14], [18, 212, 26, 10], [18, 112, 20, 9.5], [-62, 112, 20, 9.5], [-62, 20, 20, 10],
  [42, 20, 20, 10], [42, -82, 20, 10], [-122, -82, 24, 11], [-122, 176, 28, 13], [-210, 176, 34, 19],
];
let Q0 = Q, C0 = M0, tramo = []; // por recta: s, punto y dirección con que empieza
function trazaColiseo(Q = Q0, M0 = C0, ola = () => .42) {
  Q0 = Q; C0 = M0; const n = Q.length, bruto = [], cab = []; tramo = [];
  const dir = k => { const a = Q[k % n], b = Q[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  bruto.push([...M0, Q[0][3], .42]);
  for (let k = 1; k <= n; k++) { // redondea cada esquina, tenga el ángulo que tenga
    const q = Q[k % n], R = q[2], a = dir(k - 1), b = dir(k), g = Math.sign(a[0] * b[1] - a[1] * b[0]), an = Math.acos(a[0] * b[0] + a[1] * b[1]), l = R * Math.tan(an / 2), e = [q[0] - a[0] * l, q[1] - a[1] * l], w0 = Q[k - 1][3], w1 = q[3], N = Math.ceil(an * 16);
    for (let i = 0; i <= N; i++) { const t = i / N * an, u = R * Math.sin(t), v = R * (1 - Math.cos(t)) * g; bruto.push([e[0] + a[0] * u - a[1] * v, e[1] + a[1] * u + a[0] * v, w0 + (w1 - w0) * i / N, .42]); }
    cab.push([k % n, bruto.length - 1, b]);
  }
  for (const p of bruto) p[3] = ola(p[0], p[1]);
  cierra(bruto);
  const L = [0]; for (let i = 1; i < bruto.length; i++) L.push(L[i - 1] + Math.hypot(bruto[i][0] - bruto[i - 1][0], bruto[i][1] - bruto[i - 1][1]));
  for (const [k, i, d] of cab) tramo[k] = { s: L[i], x: bruto[i][0], z: bruto[i][1], d };
}
// distancia s de un punto de la recta k (la que sale de la esquina k)
const enTramo = (k, x, z) => { const t = tramo[k]; if (k === 0) { const m = (x - C0[0]) * t.d[0] + (z - C0[1]) * t.d[1]; if (m >= 0) return m; } return t.s + (x - t.x) * t.d[0] + (z - t.z) * t.d[1]; };

// ---------- Río Guacamayo: río de selva con un acueducto en ruinas y una cascada ----------
// x, z, medio ancho, oleaje
const PS = [
  [130, -232, 23, .5], [10, -236, 24, .5], [-110, -214, 25, .55], [-214, -150, 21, .5], [-196, -66, 18, .35], [-108, -48, 17, .3], [-66, 18, 17, .3], [-128, 84, 18, .35], [-226, 108, 23, .5], [-258, 190, 23, .5], [-176, 246, 21, .45], [-84, 212, 17, .4],
  [-22, 204, 13, .35], [40, 204, 11.5, .3], [100, 204, 11.5, .3], [160, 204, 14, .4], [226, 196, 32, .7], [284, 122, 38, .75], [232, 36, 23, .5], [138, 22, 17, .35], [62, -28, 17, .3], [94, -106, 18, .35], [190, -108, 19, .4], [262, -150, 21, .45], [224, -218, 22, .5],
];

// altura del agua en un punto, visto desde el tramo de pista en que está cada uno (hay tramos que cruzan por debajo de otros)
const cercaDe = (x, z, i) => { const p = linea[i]; return linea[mod(i + Math.round(((x - p.x) * p.dx + (z - p.z) * p.dz) * NL / LARGO), NL)]; };
export const nivel = (x, z, i) => {
  if (!canales.length) return 0; const p = linea[i], u = i + ((x - p.x) * p.dx + (z - p.z) * p.dz) * NL / LARGO, k = Math.floor(u), a = linea[mod(k, NL)], b = linea[mod(k + 1, NL)], t = u - k;
  return a.n && b.n && a.pd !== undefined && b.pd !== undefined ? a.n + (b.n - a.n) * t : t < .5 ? a.n : b.n; // en los toboganes el agua hace cuesta
};
export const mod = (a, n) => ((a % n) + n) % n;
export const enS = s => linea[mod(Math.round(s / LARGO * NL), NL)];
// punto a una distancia s y desvío lateral (positivo = derecha)
export function punto(s, lat = 0) {
  const p = enS(s);
  return { x: p.x - p.dz * lat, z: p.z + p.dx * lat, dx: p.dx, dz: p.dz, w: p.w, o: p.o, s: p.s, n: p.n, yaw: Math.atan2(p.dx, p.dz) };
}
export function cercano(x, z, pista = -1) {
  let mejor = 1e9, mi = 0;
  if (pista < 0) { for (let i = 0; i < NL; i++) { const p = linea[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < mejor) { mejor = d; mi = i; } } }
  else for (let k = -14; k <= 22; k++) { const i = mod(pista + k, NL), p = linea[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < mejor) { mejor = d; mi = i; } }
  return { i: mi, d: Math.sqrt(mejor) };
}

// ---------- ruido ----------
function azar(n) { let s = n | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export { azar };
const hs = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function ruido(x, z) {
  const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b;
}
export const fbm = (x, z) => ruido(x, z) * .5 + ruido(x * 2.1 + 9, z * 2.1) * .27 + ruido(x * 4.3, z * 4.3 + 5) * .15 + ruido(x * 8.7 + 3, z * 8.7) * .08;

// ---------- relieve ----------
export const T = 224, TCEL = 4, TLADO = T * TCEL, TMIN = -TLADO / 2; // celdas de 4 m
export const relieve = new Float32Array((T + 1) * (T + 1));
export const oleaje = new Float32Array((T + 1) * (T + 1));
const guardado = {};
function relieveBruma() {
  if (guardado.bruma) { relieve.set(guardado.bruma[0]); oleaje.set(guardado.bruma[1]); return; }
  const an = T + 1;
  for (let j = 0; j < an; j++) for (let i = 0; i < an; i++) {
    const x = TMIN + i * TCEL, z = TMIN + j * TCEL;
    let d = 1e9, o = 0, so = 0;
    for (let k = 0; k < NL; k += 2) {
      const p = linea[k], q = Math.hypot(p.x - x, p.z - z), e = q - p.w;
      if (e < d) d = e;
      const w = 1 / (1 + q * q * q * 1e-3); o += p.o * w; so += w;
    }
    // mar abierto al este: la tierra desaparece más allá de la costa
    const costa = 236 + 26 * Math.sin(z * .013) - 0.0011 * z * z * .35;
    const dentroPista = d;
    const n = fbm(x * .013 + 7, z * .013 + 3), n2 = fbm(x * .045, z * .045);
    const alto = 2.5 + 17 * suave(.36, .75, n) + 5 * n2;
    let h = -7 * suave(0, -14, dentroPista) + 0;
    if (dentroPista > 0) h = suave(0, 7, dentroPista) * 1.1 + suave(5, 46, dentroPista) * alto + (n2 - .5) * 3 * suave(3, 14, dentroPista);
    h -= .35;
    const mar = suave(costa - 26, costa + 6, x) ;
    h = h * (1 - mar) + -9 * mar;
    // islote al este que obliga a rodear y da refugio visual
    for (const [ix, iz, r, a] of [[356, -40, 30, 17], [372, 172, 22, 11], [330, -262, 34, 21]]) {
      const q = Math.hypot(x - ix, z - iz) + (n2 - .5) * 16;
      h = Math.max(h, a * suave(r, r * .25, q) * (0.7 + n * .6) - 9 * suave(r * .7, r * 1.35, q));
    }
    relieve[j * an + i] = h;
    oleaje[j * an + i] = cl(o / so, 0, 1.2) * (1 - mar) + cl(o / so * .3 + .85, 0, 1.2) * mar;
  }
  // las olas mueren en lo poco profundo
  for (let q = 0; q < relieve.length; q++) oleaje[q] *= .12 + .88 * suave(0.2, -4, relieve[q]);
  guardado.bruma = [relieve.slice(), oleaje.slice()];
}
export const CASCADA = [312, 172]; // donde cae la grande, enfrente del salto del acueducto
function relieveSelva() {
  if (guardado.selva) { relieve.set(guardado.selva[0]); oleaje.set(guardado.selva[1]); return; }
  const an = T + 1;
  for (let j = 0; j < an; j++) for (let i = 0; i < an; i++) {
    const x = TMIN + i * TCEL, z = TMIN + j * TCEL; let d = 1e9, o = 0, so = 0;
    for (let k = 0; k < NL; k += 2) { const p = linea[k], q = Math.hypot(p.x - x, p.z - z), e = q - p.w; if (e < d) d = e; const w = 1 / (1 + q * q * q * 1e-3); o += p.o * w; so += w; }
    const n = fbm(x * .015 + 31, z * .015 + 8), n2 = fbm(x * .05 + 4, z * .05), lejos = suave(290, 430, Math.max(Math.abs(x), Math.abs(z)));
    let h = -6 * suave(0, -11, d); if (d > 0) h = suave(0, 6, d) * 1.2 + suave(5, 40, d) * (2.5 + 17 * suave(.36, .72, n) + 4 * n2 + 24 * lejos) + (n2 - .5) * 2.4 * suave(3, 12, d);
    const c = suave(CASCADA[0] - 9, CASCADA[0] + 5, x + (n2 - .5) * 9) * suave(66, 34, Math.abs(z - CASCADA[1])) * suave(0, 6, d); h -= .35; if (c > 0) h = Math.max(h, 31 * c - .35 + n2 * 3 * c);
    relieve[j * an + i] = h; oleaje[j * an + i] = cl(o / so, 0, 1.2) * (.12 + .88 * suave(.2, -4, h));
  }
  guardado.selva = [relieve.slice(), oleaje.slice()];
}
export function mapa(campo, x, z) {
  const u = cl((x - TMIN) / TCEL, 0, T - .001), v = cl((z - TMIN) / TCEL, 0, T - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * (T + 1) + i;
  return (campo[q] * (1 - a) + campo[q + 1] * a) * (1 - b) + (campo[q + T + 1] * (1 - a) + campo[q + T + 2] * a) * b;
}

// ---------- rampas y peraltes ----------
export const perfilRampa = t => t * (.45 + .55 * t); // curva hacia arriba
const ponRampa = (s, lat, l, a, h) => { const p = punto(s, lat); rampas.push({ ...p, y: p.n, i: mod(Math.round(s / LARGO * NL), NL), l, a, h }); };
export const cercaRampa = (r, i) => i < 0 || Math.abs(mod(i - r.i + NL / 2, NL) - NL / 2) < 30;
export const ALTOP = 4.6; // altura del borde de fuera de los peraltes
export const alturaPeralte = (p, s, lat, w) => { const u = cl((lat * p.lado + w * .3) / (w * 1.3), 0, 1.1); return u <= 0 ? -99 : -.5 + (ALTOP + .5) * u * u * suave(p.s0, p.s0 + 16, s) * suave(p.s1, p.s1 - 16, s) - .25 * (1 - suave(p.s0, p.s0 + 6, s) * suave(p.s1, p.s1 - 6, s)); };
export function alturaRampa(x, z, i = -1) { // altura del suelo de rampa o -99
  for (const r of rampas) {
    if (!cercaRampa(r, i)) continue;
    const X = x - r.x, Z = z - r.z, u = X * r.dx + Z * r.dz, v = -X * r.dz + Z * r.dx;
    if (u > 0 && u < r.l && Math.abs(v) < r.a / 2) return r.y - .55 + (r.h + .55) * perfilRampa(u / r.l);
  }
  if (i >= 0) for (const p of peraltes) { const s = linea[i].s; if (s < p.s0 - 9 || s > p.s1 + 9) continue; const q = cercaDe(x, z, i); if (q.s > p.s0 && q.s < p.s1) return alturaPeralte(p, q.s, -(x - q.x) * q.dz + (z - q.z) * q.dx, q.w); }
  return -99;
}

// ---------- boyas: 'r' roja (pasa por su derecha), 'a' amarilla (por su izquierda) ----------
const ponBoyas = l => { for (const [s, c, lat] of l.sort((a, b) => a[0] - b[0])) boyas.push({ ...punto(s, lat), s, c, lat }); for (const b of boyas) solidos.push({ x: b.x, z: b.z, r: .75, boya: 1, n: b.n }); };

const HAZ = {
  bruma() {
    trazaCurvas(P); relieveBruma(); muro = natural = false;
    // s, desvío lateral, largo, ancho, alto
    for (const r of [[205, 0, 17, 24, 3.1], [478, 0, 17, 26, 3.3], [1296, 0, 16, 17, 2.8], [1950, 0, 17, 21, 3.1]]) ponRampa(...r);
    ponBoyas([
      [110, 'r', -6], [345, 'a', 9], [430, 'r', -9], [600, 'a', 9], [735, 'r', -9], [815, 'a', 8.5],
      [895, 'r', -5], [985, 'r', -5], [1085, 'a', 4], [1160, 'r', -4], [1240, 'a', 5], [1435, 'r', -5], [1540, 'a', 8],
      [1645, 'r', -5], [1750, 'a', 5], [1850, 'r', -5],
    ]);
    arco = punto(668, 0); // arco de roca natural
    for (const l of [-17, 17]) { const p = punto(668, l); solidos.push({ x: p.x, z: p.z, r: 6, n: 0 }); }
  },
  coliseo() {
    trazaColiseo(Q, M0); muro = true; natural = false; arco = null; relieve.fill(-4); oleaje.fill(.42);
    const e = enTramo;
    // canales: dónde empieza, dónde acaba y a qué altura va el agua. Acaban en una rampa que salta a lo siguiente
    ponCanales([[e(1, -92, 140), e(1, -22, 140), 2.8], [e(1, 78, 140), e(3, 104, 78), 2.8], [e(5, 142, 4), e(6, 205, -33), 2.8], [e(6, 205, -48), e(10, 48, -62), 4.7], [e(10, 48, -47), e(13, -78, -78), 6.2]]);
    const R = (s, h = 1.8, l = 14) => ponRampa(s, 0, l, 2 * enS(s).w - (enS(s).n ? .2 : 3), h);
    R(e(0, -212, 22)); R(e(1, -125, 140)); R(e(1, 45, 140)); R(e(3, 10, 78)); R(e(5, 109, 4));
    for (const c of canales) R(c.s1 - 14);
    for (const [a, b, lado] of [[e(0, -212, 98), e(1, -170, 140), 1], [e(3, -84, 78), e(5, -84, 4), -1], [e(13, -160, -108), e(0, -212, -82), 1]]) peraltes.push({ s0: a, s1: b, lado });
    ponBoyas([
      [e(0, -212, 72), 'a', 4], [e(1, 15, 140), 'r', -4], [e(3, 60, 78), 'a', 5], [e(3, -40, 78), 'r', -5], [e(5, -50, 4), 'a', 5], [e(5, 10, 4), 'r', -5], [e(5, 70, 4), 'a', 5],
      [e(9, 84, -123), 'r', -3], [e(10, 48, 0), 'a', 3], [e(12, -22, -8), 'r', -3],
    ]);
  },
  selva() {
    trazaCurvas(PS); relieveSelva(); muro = natural = true; arco = null;
    const e = (x, z) => linea[cercano(x, z).i].s; // aquí los sitios se dan por el mapa
    ponCanales([[e(-24, 204), e(60, 204), 2], [e(72, 204), e(152, 204), 4]]);
    const R = (s, l, a, h) => ponRampa(s, 0, l, a, h);
    R(e(40, -236), 15, 20, 2); R(e(-198, -112), 13, 16, 1.4); R(e(-150, 94), 14, 17, 1.6); R(e(-51, 206), 14, 20, 1.8); for (const c of canales) { const s = c.s1 - 14; R(s, 14, 2 * enS(s).w - .2, 1.8); } R(e(118, 10), 14, 16, 1.5);
    ponBoyas([[e(-50, -230), 'a', 8], [e(-160, -190), 'r', -7], [e(-150, -58), 'a', 5], [e(-74, -18), 'a', 5], [e(-90, 58), 'a', 5], [e(-250, 152), 'r', -7], [e(-250, 210), 'r', -7], [e(-130, 236), 'r', -6],
      [e(272, 150), 'a', 11], [e(258, 66), 'r', -7], [e(170, 26), 'r', -5], [e(62, -20), 'a', 5], [e(130, -112), 'a', 5], [e(225, -122), 'r', -6], [e(236, -208), 'a', 6]]);
  },
  parque() {
    const ola = (x, z) => .3 + .85 * suave(-110, -150, x) * suave(66, 90, z) * suave(172, 150, z); // la piscina de olas
    trazaColiseo(QP, [-70, -170], ola); muro = true; natural = false; arco = null; relieve.fill(-4); mar(ola);
    const e = enTramo, w = s => 2 * enS(s).w - .2;
    ponCanales([
      [e(1, 200, -100), e(6, -112, 100), [[e(1, 200, -100), .3], [e(1, 200, 22), 16], [e(3, 115, 67), 16], [e(3, 115, 33), 12.6], [e(5, 30, 34), 12.6], [e(5, 30, 74), 11], [e(6, 4, 100), 11], [e(6, -64, 100), 1.4], [e(6, -112, 100), 1.4]]],
      [e(8, -160, 205), e(9, 80, 66), [[e(8, -160, 205), .3], [e(8, -54, 205), 10], [e(9, 80, 176), 10], [e(9, 80, 100), 1.4], [e(9, 80, 66), 1.4]]],
      [e(10, 6, -90), e(11, -130, -34), 2.6],
    ]);
    const R = (s, h = 1.8, l = 14, a = w(s)) => ponRampa(s, 0, l, a, h);
    R(e(0, 40, -170), 2.6, 16, 26); R(e(6, -126 + 28, 100)); R(e(9, 80, 80)); R(e(10, 39, -90), 1.8, 14, w(e(10, 39, -90)) - 3); R(e(11, -130, -48)); R(e(13, -210, -20), 2.4, 15, 24);
    for (const [a, b, lado] of [[e(0, 118, -170), e(1, 200, -108), -1], [e(6, -172, 100), e(7, -215, 158), 1], [e(13, -210, -112), e(0, -150, -170), -1]]) peraltes.push({ s0: a, s1: b, lado });
    ponBoyas([[e(0, 0, -170), 'a', 5], [e(1, 200, -60), 'r', -3], [e(2, 156, 90), 'a', 3], [e(4, 72, 10), 'r', -3], [e(6, -160, 100), 'a', 6], [e(8, -120, 205), 'r', -4], [e(9, 80, 130), 'r', -4], [e(9, 80, -30), 'r', -4], [e(10, -70, -90), 'r', -3], [e(12, -160, 48), 'a', 4], [e(13, -210, -84), 'r', -5]]);
  },
  venecia() {
    const ola = (x, z) => .2 + .6 * suave(-140, -165, z) + .35 * suave(-180, -195, x); // solo se mueve la laguna
    trazaColiseo(QV, [-60, -185], ola); muro = true; natural = false; arco = null; relieve.fill(-4); mar(ola);
    const e = enTramo, R = (s, h, l, a) => ponRampa(s, 0, l, a, h), n = s => 2 * enS(s).w - 2.5;
    let s = e(0, 70, -185); R(s, 3, 17, 28); s = e(2, 168, 7); R(s, 2.6, 15, 20); s = e(4, 98, 199); R(s, 2.2, 14, 17); s = e(6, -10, 112); R(s, 1.6, 12, n(s)); s = e(8, -20, 20); R(s, 1.9, 13, n(s)); s = e(10, -6, -82); R(s, 2.2, 14, n(s)); s = e(11, -122, 40); R(s, 2.4, 15, n(s)); s = e(13, -210, 20); R(s, 3, 17, 24);
    ponBoyas([[e(0, 20, -185), 'a', 7], [e(1, 208, -104), 'a', 6], [e(2, 196, -20), 'a', 5], [e(3, 128, 116), 'a', 5], [e(4, 120, 196), 'a', 4], [e(5, 18, 156), 'r', -3], [e(7, -62, 66), 'a', 3], [e(9, 42, -32), 'r', -3], [e(10, -70, -82), 'r', -3], [e(11, -122, -10), 'r', -4], [e(12, -160, 176), 'a', 4], [e(13, -210, -92), 'r', -8]]);
  },
};
const mar = f => { for (let j = 0; j <= T; j++) for (let i = 0; i <= T; i++) oleaje[j * (T + 1) + i] = f(TMIN + i * TCEL, TMIN + j * TCEL); };
function ponCanales(l) {
  for (const [a, b, n] of l) { // n: altura fija, o lista de [s, altura] para un tobogán
    if (n.length) { const k = .16, v = 1 / (1 - k), f = t => t < k ? v * t * t / 2 / k : t > 1 - k ? 1 - v * (1 - t) ** 2 / 2 / k : v * (t - k / 2), L = linea.filter(p => p.s >= a && p.s <= b); for (const p of L) { let i = 0; while (i < n.length - 2 && p.s > n[i + 1][0]) i++; const [s0, n0] = n[i], [s1, n1] = n[i + 1]; p.n = n0 + (n1 - n0) * f(cl((p.s - s0) / (s1 - s0), 0, 1)); } L.forEach((p, i) => { const q = L[Math.min(L.length - 1, i + 1)], o = L[Math.max(0, i - 1)]; p.pd = (q.n - o.n) / (q.s - o.s); }); canales.push({ s0: a, s1: b, n: L[0].n }); continue; }
    canales.push({ s0: a, s1: b, n }); for (const p of linea) if (p.s >= a && p.s <= b) p.n = n; }
  canales.forEach((c, i) => { const d = canales[i + 1]; if (d && d.s0 - c.s1 < 25) for (const p of linea) if (p.s > c.s1 && p.s < d.s0) p.hueco = 1; });
}
// deja puesto uno de los circuitos: todo lo de arriba pasa a ser suyo
export function usa(id) {
  if (id === cual || !HAZ[id]) return false; cual = id; for (const l of [rampas, boyas, solidos, canales, peraltes]) l.length = 0; HAZ[id]();
  meta = punto(0, 0); for (const l of [-13, 13]) { const p = punto(0, l); solidos.push({ x: p.x, z: p.z, r: 1.3, n: 0 }); }
  return true;
}
let ini = 'bruma'; try { ini = localStorage.getItem('splashjet.circuito') || ini; } catch {} usa(HAZ[ini] ? ini : 'bruma');
