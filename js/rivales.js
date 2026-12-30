// Cinco rivales con la misma física que el jugador. Cambian el gas, el rendimiento, la línea y los trucos.
import { linea, NL, LARGO, mod } from './circuito.js';
import { Moto } from './moto.js';
import { Piloto } from './piloto.js';
import { pronto } from './lanzamiento.js';
import { BASE, PILOTOS, COLORES as C } from './taller.js';

export const VUELTAS = 3, NIVELES = { amateur: 'Amateur', pro: 'Pro', elite: 'Élite' }, PUNTOS = [10, 7, 5, 3, 2, 1];
export const PRUEBAS = [['bruma', 'Calma'], ['parque', 'Normal'], ['venecia', 'Normal'], ['selva', 'Picada'], ['coliseo', 'Temporal']].filter(([c]) => !pronto('circuito', c)); // las del Gran Premio
// [gas, rendimiento] del rival más rápido y del más lento de cada nivel
const RITMO = { amateur: [.82, 25, .70, 20], pro: [.94, 40, .82, 25], elite: [1, 78, .92, 45] };
const GENTE = [
  ['Mara', { ...PILOTOS.Mara, modelo: 'llebeig', c1: C.Morado, c2: C.Amarillo, c3: C.Negro, dibujo: 'rayo', num: 14 }, -1.6],
  ['Nil', { ...PILOTOS.Nil, modelo: 'garbi', c1: C.Azul, c2: C.Blanco, c3: C.Negro, dibujo: 'olas', num: 22 }, 1.8],
  ['Iris', { ...PILOTOS.Iris, modelo: 'migjorn', c1: C.Amarillo, c2: C.Negro, c3: C.Negro, dibujo: 'tigre', num: 31 }, .4],
  ['Ona', { ...PILOTOS.Ona, modelo: 'xaloc', c1: C.Rosa, c2: C.Blanco, c3: C.Blanco, dibujo: 'liso', num: 8 }, -2.6],
  ['Teo', { ...PILOTOS.Teo, chal: C.Verde, neo: C.Negro, modelo: 'garbi', c1: C.Verde, c2: C.Blanco, c3: C.Blanco, dibujo: 'franjas', num: 50 }, 2.9],
];
const metros = m => m.pista / NL * LARGO;
export const parrilla = k => [LARGO - 11 - k * 4, k % 2 ? 4 : -4];
// choque suave entre dos motos
export function choca(a, b) {
  const X = a.x - b.x, Z = a.z - b.z, q = Math.hypot(X, Z); if (q > 1.7 || Math.abs(a.y - b.y) > 1.2) return 0;
  const nx = X / (q || 1), nz = Z / (q || 1), k = (1.7 - q) / 2; a.x += nx * k; a.z += nz * k; b.x -= nx * k; b.z -= nz * k;
  const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v < 0) { a.vx -= nx * v * .6; a.vz -= nz * v * .6; b.vx += nx * v * .6; b.vz += nz * v * .6; } return Math.max(0, -v);
}
export class Rivales {
  constructor(estelas, haz = null) { this.l = GENTE.map(([nombre, cfg, desvio]) => { const m = new Moto(estelas); return { nombre, cfg, desvio, m, p: new Piloto(m, { desvio }), mod: null, ant: {}, yo: false }; }); this.haz = haz; this.yo = null; this.activo = false; }
  // orden: nombres del primero al último de la parrilla ('yo' = jugador)
  empieza(moto, nivel, orden, azar = Math.random) {
    if (this.haz) for (const r of this.l) if (!r.mod) r.mod = this.haz({ ...BASE, ...r.cfg, modelo: pronto('modelo', r.cfg.modelo) ? { llebeig: 'xaloc' }[r.cfg.modelo] || 'garbi' : r.cfg.modelo });
    this.t = 0; this.activo = true; this.yo = { nombre: 'yo', m: moto, yo: true, d: 0, fin: 0 }; const N = RITMO[nivel], fila = this.l.map((r, i) => i).sort(() => azar() - .5);
    fila.forEach((i, k) => { const r = this.l[i], u = k / 4; r.gas = N[0] + (N[2] - N[0]) * u; r.med = N[1] + (N[3] - N[1]) * u; r.p.trucos = azar() < .5 ? ['izq', 'der'] : null; r.sale = .05 + azar() * .3; r.evita = 0; r.fin = 0; });
    this.todos = [this.yo, ...this.l]; for (const r of this.todos) { const k = orden.indexOf(r.nombre), [s, lat] = parrilla(k); r.m.coloca(s, lat); r.m.medidor = r.yo ? 30 : r.med; r.s = metros(r.m); r.d = r.s - LARGO; Object.assign(r.ant ||= {}, r.m.x === undefined ? {} : { x: r.m.x, y: r.m.y, z: r.m.z, yaw: r.m.yaw, pit: r.m.pit, rol: r.m.rol }); }
  }
  para() { this.activo = false; }
  avance(r) { const s = metros(r.m); r.d += mod(s - r.s + LARGO / 2, LARGO) - LARGO / 2; r.s = s; }
  paso(dt, corre, suceso) {
    if (corre) this.t += dt; this.avance(this.yo);
    for (const r of this.l) {
      const m = r.m, a = r.ant; a.x = m.x; a.y = m.y; a.z = m.z; a.yaw = m.yaw; a.pit = m.pit; a.rol = m.rol;
      // aparta la línea si tiene a alguien justo delante
      const sx = Math.sin(m.yaw), cx = Math.cos(m.yaw); let e = 0; for (const o of this.todos) if (o !== r) { const X = o.m.x - m.x, Z = o.m.z - m.z, al = X * sx + Z * cx, la = -X * cx + Z * sx; if (al > .5 && al < 11 && Math.abs(la) < 2.2) e = la > 0 ? -2.8 : 2.8; }
      r.evita += (e - r.evita) * Math.min(1, dt * 1.8); r.p.desvio = r.desvio + r.evita;
      // si se escapa mucho afloja un pelo; si se queda atrás, aprieta
      const dif = r.d - this.yo.d; r.p.ritmo = Math.min(1, r.gas * (1 - Math.max(-.05, Math.min(.05, (dif - 15) * .0004)))); m.medidor = r.med;
      r.p.paso(); if (!corre || this.t < r.sale) m.ctl.gas = 0; if (!corre) { m.vx *= .97; m.vz *= .97; }
      m.paso(dt); this.avance(r); if (!r.fin && r.d >= VUELTAS * LARGO) r.fin = this.t; for (const x of m.sucesos.splice(0)) suceso && suceso(x, m);
    }
    let g = 0; for (let i = 0; i < this.todos.length; i++) for (let j = i + 1; j < this.todos.length; j++) { const v = choca(this.todos[i].m, this.todos[j].m); if (i === 0) g = Math.max(g, v); } return g;
  }
  // del primero al último; quien ya ha llegado va por tiempo
  orden() { return [...this.todos].sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.d - a.d); }
  puesto() { return this.orden().indexOf(this.yo) + 1; }
  // cuando llega el jugador: a los que faltan se les calcula el tiempo con su media
  acaba() { this.yo.fin = this.t; return this.orden().map(r => ({ nombre: r.nombre, yo: r.yo, num: r.cfg?.num, c: r.cfg?.c1, t: r.fin || Math.max(this.t + .01, this.t * (VUELTAS * LARGO + 24) / Math.max(200, r.d + 24)) })).sort((a, b) => a.t - b.t); }
}
