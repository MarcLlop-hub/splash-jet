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
export const linea = []; // {x,z,dx,dz,w,o,s}
export let LARGO = 0;
{
  const n = P.length, bruto = [];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) {
    const q = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]], t = k / 60;
    bruto.push([0, 1, 2, 3].map(e => cr(q[0][e], q[1][e], q[2][e], q[3][e], t)));
  }
  const L = [0];
  for (let i = 1; i <= bruto.length; i++) {
    const a = bruto[i - 1], b = bruto[i % bruto.length];
    L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const tot = L[L.length - 1], m = Math.round(tot / PASO);
  LARGO = tot;
  let j = 0;
  for (let i = 0; i < m; i++) {
    const s = i * tot / m;
    while (L[j + 1] < s) j++;
    const t = (s - L[j]) / (L[j + 1] - L[j]), a = bruto[j], b = bruto[(j + 1) % bruto.length];
    linea.push({ s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, w: a[2] + (b[2] - a[2]) * t, o: a[3] + (b[3] - a[3]) * t });
  }
  for (let i = 0; i < m; i++) {
    const a = linea[(i + m - 1) % m], b = linea[(i + 1) % m], d = Math.hypot(b.x - a.x, b.z - a.z);
    linea[i].dx = (b.x - a.x) / d; linea[i].dz = (b.z - a.z) / d;
  }
}
export const NL = linea.length;
export const mod = (a, n) => ((a % n) + n) % n;
export const enS = s => linea[mod(Math.round(s / LARGO * NL), NL)];
// punto a una distancia s y desvío lateral (positivo = derecha)
export function punto(s, lat = 0) {
  const p = enS(s);
  return { x: p.x - p.dz * lat, z: p.z + p.dx * lat, dx: p.dx, dz: p.dz, w: p.w, o: p.o, s: p.s, yaw: Math.atan2(p.dx, p.dz) };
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
{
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
}
export function mapa(campo, x, z) {
  const u = cl((x - TMIN) / TCEL, 0, T - .001), v = cl((z - TMIN) / TCEL, 0, T - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * (T + 1) + i;
  return (campo[q] * (1 - a) + campo[q + 1] * a) * (1 - b) + (campo[q + T + 1] * (1 - a) + campo[q + T + 2] * a) * b;
}

// ---------- rampas ----------
// s, desvío lateral, largo, ancho, alto
export const rampas = [
  [205, 0, 17, 24, 3.1], [478, 0, 17, 26, 3.3], [1296, 0, 16, 17, 2.8], [1950, 0, 17, 21, 3.1],
].map(([s, lat, l, a, h]) => ({ ...punto(s, lat), l, a, h }));
export const perfilRampa = t => t * (.45 + .55 * t); // curva hacia arriba
export function alturaRampa(x, z) { // altura del suelo de rampa o -99
  for (const r of rampas) {
    const X = x - r.x, Z = z - r.z, u = X * r.dx + Z * r.dz, v = -X * r.dz + Z * r.dx;
    if (u > 0 && u < r.l && Math.abs(v) < r.a / 2) return -.55 + (r.h + .55) * perfilRampa(u / r.l);
  }
  return -99;
}

// ---------- boyas: 'r' roja (pasa por su derecha), 'a' amarilla (por su izquierda) ----------
export const boyas = [
  [110, 'r', -6], [345, 'a', 9], [430, 'r', -9], [600, 'a', 9], [735, 'r', -9], [815, 'a', 8.5],
  [895, 'r', -5], [985, 'r', -5], [1085, 'a', 4], [1160, 'r', -4], [1240, 'a', 5], [1435, 'r', -5], [1540, 'a', 8],
  [1645, 'r', -5], [1750, 'a', 5], [1850, 'r', -5],
].map(([s, c, lat]) => ({ ...punto(s, lat), s, c, lat }));

// ---------- obstáculos redondos ----------
export const solidos = [];
for (const b of boyas) solidos.push({ x: b.x, z: b.z, r: .75, boya: 1 });
export const arco = punto(668, 0); // arco de roca natural
for (const l of [-17, 17]) { const p = punto(668, l); solidos.push({ x: p.x, z: p.z, r: 6 }); }
export const meta = punto(0, 0);
for (const l of [-13, 13]) { const p = punto(0, l); solidos.push({ x: p.x, z: p.z, r: 1.3 }); }
