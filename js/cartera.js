// Conchas (la moneda fácil), perlas (la difícil), objetos que se compran y misiones. Nada de esto toca la física: solo aspecto.
import { CIRCUITOS } from './circuito.js';
import { pronto, PRONTO, LANZA, CAMINO } from './lanzamiento.js';
import { retoDe, medallaDe, PREMIO_RETO } from './retos.js';
// lo que no sale aquí es gratis. [moneda, precio]: c = conchas, p = perlas, r = no se compra, se gana con tantos días de racha
export const PRECIOS = {
  modelo: { xaloc: ['c', 1500], llebeig: ['c', 3000], migjorn: ['c', 4500], ponent: ['p', 60], tramuntana: ['r', 21], ostro: ['r', 28] },
  dibujo: { rayo: ['c', 400], olas: ['c', 400], cuadros: ['c', 500], degradado: ['c', 700], llamas: ['c', 900], camo: ['c', 900], tigre: ['p', 15], arcoiris: ['r', 7] },
  acabado: { mate: ['c', 500], metal: ['c', 1200], camaleon: ['p', 30] },
  extra: { banderin: ['c', 300], aleta: ['c', 600], aleron: ['c', 900], pato: ['p', 20] },
  cabeza: { gorra: ['c', 400], sombrero: ['c', 800] }, gafas: { mascara: ['c', 600] },
};
// en la web de pruebas (no en el dominio final) todas las naves están libres; ?libre lo fuerza en local
const sitio = typeof location === 'undefined' ? { hostname: '', search: '' } : location; export const LIBRE = /\.github\.io$|claude/.test(sitio.hostname) || /[?&]libre/.test(sitio.search), PRUEBAS = !/[?&]final/.test(sitio.search) && (LIBRE || /^(localhost|127\.)/.test(sitio.hostname)); // ?final: en local, como en el dominio
export const PREMIO_RACHA = { 7: ['dibujo', 'arcoiris'], 21: ['modelo', 'tramuntana'], 28: ['modelo', 'ostro'] }, PERLAS_RACHA = 3; // un premio por semana completa; las que no tienen objeto, o si ya es tuyo, dan perlas
const dias = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
export const REGALO = 300, PREMIO = { vuelta: 40, record: 100, carrera: [150, 110, 85, 65, 50, 40], gp: 300, nivel: { amateur: 1, pro: 1.3, elite: 1.6 }, trofeo: { amateur: 3, pro: 5, elite: 8 }, casa: 2, dia: 1, semana: 1 };
// id: [texto, qué cuenta, cuántas, conchas]
const DIA = { trucos: ['Completa 8 trucos', 'truco', 8, 120], mortal: ['Completa 3 mortales', 'aba', 3, 150], boyas: ['Pasa bien 40 balizas', 'boya', 40, 120], vueltas: ['Termina 3 vueltas', 'vuelta', 3, 100], carrera: ['Acaba una carrera', 'carrera', 1, 120], podio: ['Queda entre los 3 primeros', 'podio', 1, 150], limpia: ['Da una vuelta sin fallar balizas', 'limpia', 1, 150], ...Object.fromEntries(Object.entries(CIRCUITOS).map(([k, n]) => ['en-' + k, [`Da una vuelta en ${n}`, 'en-' + k, 1, 120]])) };
const SEMANA = { trucos: ['Completa 60 trucos', 'truco', 60, 500], vueltas: ['Termina 20 vueltas', 'vuelta', 20, 500], boyas: ['Pasa bien 300 balizas', 'boya', 300, 500], gana: ['Gana 3 carreras', 'gana', 3, 600], gp: ['Acaba un Gran Premio', 'gp', 1, 600], record: ['Mejora un récord tuyo', 'record', 1, 600] };
const LISTA = { dia: DIA, semana: SEMANA }, dos = n => String(n).padStart(2, '0'), clave = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, lunes = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);
// las mismas misiones para todo el mundo cada día: salen de la fecha
function elige(tipo, k, vale = () => true) { let s = 2166136261; for (const c of tipo + k) s = Math.imul(s ^ c.charCodeAt(0), 16777619); const az = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; az(); const l = Object.keys(LISTA[tipo]).filter(vale), r = []; while (r.length < 3) { const id = l.splice(az() * l.length | 0, 1)[0]; if (id.startsWith('en-') && r.some(x => x.startsWith('en-'))) continue; r.push(id); } return r; }
const ent = (v, max = 1e9) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0, texto = (v, n = 60) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x.length < 40))].slice(0, n) : [];
export class Cartera {
  constructor(o, hoy = () => new Date()) { this.hoy = hoy; this.mete(o); }
  mete(o) {
    const v = o && typeof o === 'object' ? o : { c: REGALO }; this.c = ent(v.c); this.p = ent(v.p); this.tiene = texto(v.tiene).filter(x => { const [k, y] = x.split(':'); return Object.hasOwn(PRECIOS, k) && Object.hasOwn(PRECIOS[k], y); }); this.unicos = texto(v.unicos);
    for (const t of ['dia', 'semana']) { const q = v[t] || {}, l = Array.isArray(q.l) ? q.l.filter(x => x && Object.hasOwn(LISTA[t], x.id) && !(x.id.startsWith('en-') && pronto('circuito', x.id.slice(3)))).slice(0, 3).map(x => ({ id: x.id, n: ent(x.n), ya: !!x.ya })) : []; this[t] = l.length === 3 && typeof q.k === 'string' ? { k: q.k, l, ya: !!q.ya } : { k: '', l: [], ya: false }; }
    { const q = v.racha || {}; this.racha = /^\d{4}-\d\d-\d\d$/.test(q.k) ? { n: ent(q.n, 9999), k: q.k, p: typeof q.p === 'string' ? q.p : '' } : { n: 0, k: '', p: '' }; }
    this.retos = {}; for (const t of ['dia', 'semana']) { const q = v.retos?.[t] || {}; this.retos[t] = { k: typeof q.k === 'string' ? q.k : '', t: Number.isFinite(q.t) && q.t > 0 ? q.t : 0, m: Math.min(3, ent(q.m)), c: Object.hasOwn(CIRCUITOS, q.c) ? q.c : '' }; }
    this.mapas = texto(v.mapas).filter(x => Object.hasOwn(CIRCUITOS, x)); this.pasos = {}; for (const c in CAMINO) if (v.pasos?.[c]) this.pasos[c] = ent(v.pasos[c], CAMINO[c].n);
    this.renueva(); return this;
  }
  saca() { const { c, p, tiene, unicos, dia, semana, racha, retos, mapas, pasos } = this; return JSON.parse(JSON.stringify({ c, p, tiene, unicos, dia, semana, racha, retos, mapas, pasos })); }
  renueva() { // cambia solo de día; si el reloj va un día hacia atrás (un viaje), se queda como está
    const h = this.hoy(); let cambia = false; for (const [t, k, margen] of [['dia', clave(h), 1], ['semana', clave(lunes(h)), 7]]) { const a = this[t]; if (a.k === k) continue; const atras = (new Date(a.k + 'T12:00') - new Date(k + 'T12:00')) / 864e5; if (atras > 0 && atras <= margen + .1) continue; this[t] = { k, l: elige(t, k, id => !id.startsWith('en-') || this.abierto(id.slice(3))).map(id => ({ id, n: 0, ya: false })), ya: false }; cambia = true; } return cambia;
  }
  queda(t) { const h = this.hoy(), f = t === 'dia' ? new Date(h.getFullYear(), h.getMonth(), h.getDate() + 1) : lunes(new Date(h.getFullYear(), h.getMonth(), h.getDate() + 7)), H = Math.max(1, Math.ceil((f - h) / 36e5)); return H > 47 ? `Quedan ${Math.floor(H / 24)} días` : `Quedan ${H} h`; }
  misiones(t) { return this[t].l.map(m => { const [tx, , de, c] = LISTA[t][m.id]; return { id: m.id, tx, de, c, p: t === 'semana' ? PREMIO.semana : 0, n: Math.min(m.n, de), hecha: m.n >= de, ya: m.ya }; }); }
  suma(que, n = 1) { this.renueva(); const r = []; for (const t of ['dia', 'semana']) for (const m of this[t].l) { const [tx, ev, de] = LISTA[t][m.id]; if (ev !== que || m.n >= de) continue; m.n += n; if (m.n >= de) r.push(tx); } return r; }
  get porCobrar() { return ['dia', 'semana'].reduce((s, t) => s + this.misiones(t).filter(m => m.hecha && !m.ya).length, 0) + (this.diaListo ? 1 : 0); }
  get diaListo() { return !this.dia.ya && this.misiones('dia').every(m => m.hecha); }
  cobra(t, id) { if (id === 'todas') { if (!this.diaListo) return false; this.dia.ya = true; this.p += PREMIO.dia; return true; } const m = this.misiones(t).find(m => m.id === id); if (!m || !m.hecha || m.ya) return false; this[t].l.find(x => x.id === id).ya = true; this.c += m.c; this.p += m.p; return true; }
  // circuitos: se abren uno a uno jugando
  abierto(c) { return !pronto('circuito', c) && (!CAMINO[c] || this.mapas.includes(c)); }
  abre(c) { if (this.abierto(c) || pronto('circuito', c)) return false; this.mapas.push(c); return true; }
  camino(c) { return { ...CAMINO[c], va: this.pasos[c] || 0 }; }
  anda(que, en) { for (const c in CAMINO) { const q = CAMINO[c]; if (this.abierto(c) || q.de !== en || q.que !== que) continue; this.pasos[c] = (this.pasos[c] || 0) + 1; if (this.pasos[c] >= q.n && this.abre(c)) return c; } return ''; }
  pronto(k, v) { return pronto(k, v) && !this.tiene.includes(k + ':' + v); } // lo que ya es tuyo se queda
  unico(id) { if (this.unicos.includes(id)) return false; this.unicos.push(id); return true; } // premios de una sola vez
  precio(k, v) { return this.esta(k, v) ? null : this.pronto(k, v) ? ['s', 0] : PRECIOS[k][v]; }
  puede(k, v) { const x = this.precio(k, v); return !!x && (x[0] === 'c' || x[0] === 'p') && this[x[0]] >= x[1]; }
  // lo que ya puedes pagar y no podías la última vez que miraste el garaje; lo más caro, primero
  nuevas(c0, p0) { return Object.entries(PRECIOS).flatMap(([k, o]) => Object.keys(o).map(v => [k, v])).filter(([k, v]) => this.puede(k, v) && PRECIOS[k][v][1] > (PRECIOS[k][v][0] === 'c' ? c0 : p0)).sort(([a, b], [c, d]) => PRECIOS[c][d][1] - PRECIOS[a][b][1]); }
  esta(k, v) { return !this.pronto(k, v) && (LIBRE && k === 'modelo' || this.suya(k, v)); }
  suya(k, v) { return !(PRECIOS[k] && Object.hasOwn(PRECIOS[k], v)) || this.tiene.includes(k + ':' + v); }
  da(k, v) { if (!this.suya(k, v)) this.tiene.push(k + ':' + v); }
  compra(k, v) { const x = this.precio(k, v); if (!x || x[0] === 'r' || x[0] === 's' || this[x[0]] < x[1]) return false; this[x[0]] -= x[1]; this.da(k, v); return true; }
  // racha de días corriendo. Un día sin correr se perdona, uno por semana
  get rachaViva() { const { n, k, p } = this.racha; if (!k) return 0; const h = this.hoy(), d = dias(k, clave(h)); return d <= 1 || (d === 2 && p !== clave(lunes(h))) ? n : 0; }
  get perdon() { return this.racha.p !== clave(lunes(this.hoy())); }
  get corridoHoy() { return this.racha.k === clave(this.hoy()); }
  corre() { const h = this.hoy(), k = clave(h), r = this.racha; if (r.k === k || (r.k && dias(r.k, k) < 0)) return null; const viva = this.rachaViva; if (viva && dias(r.k, k) === 2) r.p = clave(lunes(h)); r.n = viva + 1; r.k = k; const o = { n: r.n }; 
    const [d, q] = Object.entries(PREMIO_RACHA).find(([d, q]) => +d <= r.n && !this.suya(...q)) || []; if (q) { this.da(...q); o.gana = q; } // también si se pasó de ese día cuando el premio estaba más lejos
    if (r.n % 7 === 0 && +d !== r.n) this.p += o.p = PERLAS_RACHA; return o;
  }
  // en qué semana de la racha estás y cuántos días llevas de ella
  get semanaRacha() { const n = this.rachaViva, h = this.corridoHoy && n ? 1 : 0; return { s: Math.floor((n - h) / 7) + 1, d: (n - h) % 7 + h }; }
  // retos: se paga la diferencia al mejorar de medalla
  reto(t) { this.renueva(); const k = this[t].k; let g = this.retos[t]; if (g.k !== k || !g.c || pronto('circuito', g.c)) g = this.retos[t] = { k, t: 0, m: 0, c: retoDe(t, k, LANZA.filter(c => this.abierto(c))).c }; return { ...retoDe(t, k, [g.c]), mio: g.t, m: g.m }; } // el circuito se fija al verlo: si hoy abres otro, el reto no cambia
  hazReto(t, k, s) { const r = this.reto(t); if (r.k !== k) return null; const m = medallaDe(r, s), o = { m, antes: r.m, ant: r.mio, mejor: !r.mio || s < r.mio, c: 0, p: 0 }; if (m > r.m) { const P = PREMIO_RETO[t]; o.c = P[m][0] - P[r.m][0]; o.p = P[m][1] - P[r.m][1]; } this.retos[t] = { k, t: o.mejor ? s : r.mio, m: Math.max(m, r.m), c: r.c }; return o; }
  depura(c, base) { for (const k of new Set([...Object.keys(PRECIOS), ...Object.keys(PRONTO)])) if (k !== 'circuito') if (!this.esta(k, c[k])) c[k] = base[k]; return c; }
}
