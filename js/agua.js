// El agua: una suma de olas igual en la CPU (física) y en la GPU (dibujo),
// más una malla de estelas de 96 m que sigue al jugador.
import { A } from './ajustes.js';

// dirección, longitud (m), altura (m), corta (0 = mar de fondo, 1 = picada)
const BASE = [
  [-0.93, -0.36, 41, 0.50, 0],
  [-0.70, 0.71, 25, 0.27, 0],
  [-0.99, 0.12, 14.5, 0.125, 0.5],
  [0.35, -0.94, 8.6, 0.065, 1],
  [-0.60, 0.80, 5.7, 0.038, 1],
];
export const NOLAS = BASE.length;
// por ola: kx, kz, altura, fase
export const olas = new Float32Array(NOLAS * 4);
const fases = new Float64Array(NOLAS);
const MEDIA = 0.466, ESC = 1.55; // crestas algo más afiladas que los valles

export function avanzaOlas(dt) {
  for (let i = 0; i < NOLAS; i++) {
    const [dx, dz, l0, a, corta] = BASE[i];
    const l = l0 * A.olaLargo, k = 2 * Math.PI / l, m = Math.hypot(dx, dz);
    fases[i] = (fases[i] + Math.sqrt(9.8 * k) * A.olaVelocidad * dt) % (2 * Math.PI);
    olas[i * 4] = k * dx / m;
    olas[i * 4 + 1] = k * dz / m;
    olas[i * 4 + 2] = a * A.olaAltura * (1 - corta + corta * A.olaPicada);
    olas[i * 4 + 3] = fases[i];
  }
}
export function ponFases(t) { fases.fill(0); avanzaOlas(t); }
avanzaOlas(0);

export function alturaOlas(x, z, amp) {
  let h = 0;
  for (let i = 0; i < NOLAS * 4; i += 4)
    h += olas[i + 2] * (Math.exp(Math.sin(olas[i] * x + olas[i + 1] * z - olas[i + 3]) - 1) - MEDIA);
  return h * ESC * amp;
}

export const GLSL_OLAS = /* glsl */`
uniform vec4 olas[${NOLAS}];
vec3 lasOlas(vec2 p, float amp){ // altura y pendiente
  vec3 r = vec3(0.);
  for(int i=0;i<${NOLAS};i++){
    float f = dot(olas[i].xy,p) - olas[i].w;
    float e = exp(sin(f)-1.)*olas[i].z;
    r.x += e - ${MEDIA}*olas[i].z;
    r.yz += e*cos(f)*olas[i].xy;
  }
  return r*${ESC}*amp;
}`;

// ---------- estelas: ecuación de onda en una malla que se repite ----------
export const N = 128, CELDA = 0.75, LADO = N * CELDA;
const M = N - 1;
const idx = (i, j) => (j & M) * N + (i & M);

export class Estelas {
  constructor() {
    this.h = new Float32Array(N * N);
    this.v = new Float32Array(N * N);
    this.ci = 0; this.cj = 0; this.hay = false;
  }
  limpia() { this.h.fill(0); this.v.fill(0); this.hay = false; }
  // mueve la ventana y borra lo que entra nuevo
  centra(x, z) {
    const i = Math.round(x / CELDA), j = Math.round(z / CELDA);
    if (!this.hay || Math.abs(i - this.ci) >= N || Math.abs(j - this.cj) >= N) {
      this.h.fill(0); this.v.fill(0); this.ci = i; this.cj = j; this.hay = true; return;
    }
    const H = N / 2;
    while (this.ci !== i) {
      const s = Math.sign(i - this.ci); this.ci += s;
      const c = this.ci + (s > 0 ? H - 1 : -H);
      for (let k = 0; k < N; k++) { const q = idx(c, k); this.h[q] = 0; this.v[q] = 0; }
    }
    while (this.cj !== j) {
      const s = Math.sign(j - this.cj); this.cj += s;
      const c = this.cj + (s > 0 ? H - 1 : -H);
      for (let k = 0; k < N; k++) { const q = idx(k, c); this.h[q] = 0; this.v[q] = 0; }
    }
  }
  dentro(x, z) {
    const m = LADO / 2 - 3;
    return this.hay && Math.abs(x - this.ci * CELDA) < m && Math.abs(z - this.cj * CELDA) < m;
  }
  // empuja el agua: q > 0 la levanta, q < 0 la hunde (m/s)
  empuja(x, z, r, q) {
    if (!this.dentro(x, z)) return;
    const R = Math.ceil(r * 2 / CELDA), i0 = Math.round(x / CELDA), j0 = Math.round(z / CELDA);
    for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) {
      const dx = i * CELDA - x, dz = j * CELDA - z;
      this.v[idx(i, j)] += q * Math.exp(-(dx * dx + dz * dz) / (r * r));
    }
  }
  paso(dt) {
    if (!this.hay) return;
    const { h, v } = this, c = 4.2, k = c * c / (CELDA * CELDA) * dt;
    const am = Math.exp(-dt * 0.62 / A.estelaDura), H = N / 2, B = 6;
    for (let j = 0; j < N; j++) {
      const f = j * N, a = ((j - 1) & M) * N, b = ((j + 1) & M) * N;
      for (let i = 0; i < N; i++) {
        const q = f + i;
        v[q] = (v[q] + (h[a + i] + h[b + i] + h[f + ((i - 1) & M)] + h[f + ((i + 1) & M)] - 4 * h[q]) * k) * am;
      }
    }
    for (let q = 0; q < N * N; q++) { let y = h[q] + v[q] * dt; h[q] = y > 0.9 ? 0.9 : y < -0.9 ? -0.9 : y; }
    // borde que absorbe, para que no rebote al otro lado
    for (let b = 0; b < B; b++) {
      const s = 0.75 + 0.25 * b / B;
      for (let k2 = 0; k2 < N; k2++) for (const q of [
        idx(this.ci - H + b, k2), idx(this.ci + H - 1 - b, k2), idx(k2, this.cj - H + b), idx(k2, this.cj + H - 1 - b),
      ]) { h[q] *= s; v[q] *= s; }
    }
  }
  altura(x, z) {
    if (!this.dentro(x, z)) return 0;
    const u = x / CELDA, w = z / CELDA, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, h = this.h;
    return (h[idx(i, j)] * (1 - a) + h[idx(i + 1, j)] * a) * (1 - b) + (h[idx(i, j + 1)] * (1 - a) + h[idx(i + 1, j + 1)] * a) * b;
  }
}
