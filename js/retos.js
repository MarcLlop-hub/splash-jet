// Reto de hoy y de la semana: un circuito con un mar, el mismo para todo el mundo, y tres medallas por tiempo.
import { CIRCUITOS } from './circuito.js';
export const MEDALLA = ['Sin medalla', 'Bronce', 'Plata', 'Oro'], PREMIO_RETO = { dia: [[0, 0], [60, 0], [100, 0], [160, 0]], semana: [[0, 0], [200, 0], [350, 0], [500, 1]] };
// lo que tarda un buen piloto en cada mar (medido con el automático): de ahí salen las medallas
const TIEMPO = { bruma: [69.2, 74.2, 75.4, 81.5], coliseo: [89.4, 90.4, 91.4, 95], selva: [79.1, 81.7, 83.2, 90.2], parque: [94.7, 95.2, 95.9, 98.4], venecia: [85.4, 89, 90.8, 93.9] }, MAR = ['Calma', 'Normal', 'Picada', 'Temporal'], FACTOR = [0, 1.2, 1.08, 1];
export function retoDe(tipo, k, l = Object.keys(CIRCUITOS)) { let s = 2166136261; for (const c of 'reto' + tipo + k) s = Math.imul(s ^ c.charCodeAt(0), 16777619); const az = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; az(); const c = l[az() * l.length | 0], m = az() * 4 | 0; return { tipo, k, c, mar: MAR[m], t: FACTOR.map(f => Math.round(TIEMPO[c][m] * f * 10) / 10) }; }
export const medallaDe = (r, t) => t <= r.t[3] ? 3 : t <= r.t[2] ? 2 : t <= r.t[1] ? 1 : 0;
// la sombra de la casa, al ritmo justo de una medalla
export function ritmo(d, T, hz) { const n = Math.floor(T * hz), r = []; for (let i = 0; i <= n; i++) { const u = i / n * (d.length - 1), j = Math.min(d.length - 2, Math.floor(u)), k = u - j, a = d[j], b = d[j + 1]; r.push(a.map((v, e) => { if (e === 7) return v; let q = b[e] - v; if (e === 3) q = ((q + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; if (e === 6 && Math.abs(q) > 200) q = 0; return v + q * k; })); } return r; }
