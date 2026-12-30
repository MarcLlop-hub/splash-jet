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
export let LARGO = 0, NL = 0, arco = null, meta = null, cual = '', muro = false;
export const CIRCUITOS = { bruma: 'Cala Bruma', coliseo: 'Coliseo' };
export const PLANO = { bruma: [0, 0, .36], coliseo: [0, 17, .56] }; // centro y escala del mapa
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
function trazaBruma() {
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
  [165, 160, 21, 14], [-165, 160, 26, 11], [-165, -125, 26, 10], [-60, -125, 22, 10], [-60, -75, 22, 10], [20, -75, 22, 10], [20, -125, 22, 10], [165, -125, 24, 10], [165, -65, 22, 10], [45, -65, 20, 10],
  [45, -25, 20, 10], [165, -25, 20, 10], [165, 15, 20, 12], [-110, 15, 24, 13], [-110, -45, 24, 12], [120, -45, 24, 12], [120, 75, 24, 11], [-20, 75, 21, 10], [-20, 117, 21, 11], [165, 117, 21, 13],
];
const X0 = 95; // la meta, en la primera recta
let tramo = []; // por recta: s, punto y dirección con que empieza
function trazaColiseo() {
  const n = Q.length, bruto = [], cab = []; tramo = [];
  const dir = k => { const a = Q[k % n], b = Q[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  bruto.push([X0, Q[0][1], Q[0][3], .42]);
  for (let k = 1; k <= n; k++) {
    const q = Q[k % n], R = q[2], a = dir(k - 1), b = dir(k), g = a[0] * b[1] - a[1] * b[0], e = [q[0] - a[0] * R, q[1] - a[1] * R], c = [e[0] - a[1] * R * g, e[1] + a[0] * R * g], w0 = Q[k - 1][3], w1 = q[3];
    for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI / 2, u = Math.sin(t), v = 1 - Math.cos(t); bruto.push([e[0] + a[0] * R * u + b[0] * R * v, e[1] + a[1] * R * u + b[1] * R * v, w0 + (w1 - w0) * i / 24, .42]); }
    cab.push([k % n, bruto.length - 1, b]);
  }
  cierra(bruto);
  const L = [0]; for (let i = 1; i < bruto.length; i++) L.push(L[i - 1] + Math.hypot(bruto[i][0] - bruto[i - 1][0], bruto[i][1] - bruto[i - 1][1]));
  for (const [k, i, d] of cab) tramo[k] = { s: L[i], x: bruto[i][0], z: bruto[i][1], d, fin: k ? 0 : 1 };
}
// distancia s de un punto de la recta k (la que sale de la esquina k)
const enTramo = (k, x, z) => { if (k === 0 && x <= X0) return X0 - x; const t = tramo[k]; return t.s + (x - t.x) * t.d[0] + (z - t.z) * t.d[1]; };

// altura del agua en un punto, visto desde el tramo de pista en que está cada uno (hay tramos que cruzan por debajo de otros)
const cercaDe = (x, z, i) => { const p = linea[i]; return linea[mod(i + Math.round(((x - p.x) * p.dx + (z - p.z) * p.dz) * NL / LARGO), NL)]; };
export const nivel = (x, z, i) => canales.length ? cercaDe(x, z, i).n : 0;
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
    trazaBruma(); relieveBruma(); muro = false;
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
    trazaColiseo(); muro = true; arco = null; relieve.fill(-4); oleaje.fill(.42);
    const e = enTramo;
    // canales: dónde empieza, dónde acaba y a qué altura va el agua. Acaban en una rampa que salta al siguiente
    for (const [a, b, n] of [
      [e(0, -92, 160), e(1, -165, 70), 2.8], [e(1, -165, -27), e(2, -120, -125), 3], [e(2, -107, -125), e(6, 74, -125), 4.6], [e(6, 89, -125), e(8, 121, -65), 6.2],
      [e(8, 106, -65), e(10, 97, -25), 6.4], [e(10, 111, -25), e(12, 76, 15), 6.4], [e(16, 43, 75), e(18, 62, 117), 2.8],
    ]) { canales.push({ s0: a, s1: b, n }); for (const p of linea) if (p.s >= a && p.s <= b) p.n = n; }
    canales.forEach((c, i) => { const d = canales[i + 1]; if (d && d.s0 - c.s1 < 25) for (const p of linea) if (p.s > c.s1 && p.s < d.s0) p.hueco = 1; });
    const R = (s, h = 1.8, l = 14) => ponRampa(s, 0, l, 2 * enS(s).w - (enS(s).n ? .2 : 3), h);
    R(e(0, 20, 160)); R(e(0, -62, 160)); R(e(1, -165, 5));
    for (const c of canales) R(c.s1 - 14, 1.8);
    R(e(14, -45, -45)); R(e(16, 72, 75));
    for (const [a, b, lado] of [[e(12, -72, 15), e(14, -72, -45), -1], [e(15, 120, 40), e(16, 97, 75), -1], [e(18, 130, 117), LARGO - (136 - X0), -1]]) peraltes.push({ s0: a, s1: b, lado });
    ponBoyas([
      [e(0, 55, 160), 'a', 5], [e(0, -30, 160), 'r', -5], [e(1, -165, 28), 'a', 4], [e(9, 45, -45), 'a', 3], [e(12, 30, 15), 'r', -5], [e(12, -25, 15), 'a', 5],
      [e(14, 20, -45), 'r', -5], [e(14, 65, -45), 'a', 5], [e(15, 120, 5), 'r', -4], [e(18, 108, 117), 'r', -4],
    ]);
  },
};
// deja puesto uno de los circuitos: todo lo de arriba pasa a ser suyo
export function usa(id) {
  if (id === cual || !HAZ[id]) return false; cual = id; for (const l of [rampas, boyas, solidos, canales, peraltes]) l.length = 0; HAZ[id]();
  meta = punto(0, 0); for (const l of [-13, 13]) { const p = punto(0, l); solidos.push({ x: p.x, z: p.z, r: 1.3, n: 0 }); }
  return true;
}
let ini = 'bruma'; try { ini = localStorage.getItem('splashjet.circuito') || ini; } catch {} usa(HAZ[ini] ? ini : 'bruma');
