// Conchas (la moneda fácil), perlas (la difícil), objetos que se compran y misiones. Nada de esto toca la física: solo aspecto.
import { CIRCUITOS } from './circuito.js';
// lo que no sale aquí es gratis. [moneda, precio]: c = conchas, p = perlas
export const PRECIOS = {
  modelo: { xaloc: ['c', 1500], llebeig: ['c', 3000], migjorn: ['c', 4500], ponent: ['p', 60] },
  dibujo: { rayo: ['c', 400], olas: ['c', 400], cuadros: ['c', 500], degradado: ['c', 700], llamas: ['c', 900], camo: ['c', 900], tigre: ['p', 15] },
  acabado: { mate: ['c', 500], metal: ['c', 1200], camaleon: ['p', 30] },
  extra: { banderin: ['c', 300], aleta: ['c', 600], aleron: ['c', 900], pato: ['p', 20] },
  cabeza: { gorra: ['c', 400], sombrero: ['c', 800] }, gafas: { mascara: ['c', 600] },
};
export const REGALO = 300, PREMIO = { vuelta: 40, record: 100, carrera: [150, 110, 85, 65, 50, 40], gp: 300, nivel: { amateur: 1, pro: 1.3, elite: 1.6 }, trofeo: { amateur: 3, pro: 5, elite: 8 }, casa: 2, dia: 1, semana: 1 };
// id: [texto, qué cuenta, cuántas, conchas]
const DIA = { trucos: ['Completa 8 trucos', 'truco', 8, 120], mortal: ['Completa 3 mortales', 'aba', 3, 150], boyas: ['Pasa bien 40 balizas', 'boya', 40, 120], vueltas: ['Termina 3 vueltas', 'vuelta', 3, 100], carrera: ['Acaba una carrera', 'carrera', 1, 120], podio: ['Queda entre los 3 primeros', 'podio', 1, 150], limpia: ['Da una vuelta sin fallar balizas', 'limpia', 1, 150], ...Object.fromEntries(Object.entries(CIRCUITOS).map(([k, n]) => ['en-' + k, [`Da una vuelta en ${n}`, 'en-' + k, 1, 120]])) };
const SEMANA = { trucos: ['Completa 60 trucos', 'truco', 60, 500], vueltas: ['Termina 20 vueltas', 'vuelta', 20, 500], boyas: ['Pasa bien 300 balizas', 'boya', 300, 500], gana: ['Gana 3 carreras', 'gana', 3, 600], gp: ['Acaba un Gran Premio', 'gp', 1, 600], record: ['Mejora un récord tuyo', 'record', 1, 600] };
const LISTA = { dia: DIA, semana: SEMANA }, dos = n => String(n).padStart(2, '0'), clave = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, lunes = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);
// las mismas misiones para todo el mundo cada día: salen de la fecha
function elige(tipo, k) { let s = 2166136261; for (const c of tipo + k) s = Math.imul(s ^ c.charCodeAt(0), 16777619); const az = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; az(); const l = Object.keys(LISTA[tipo]), r = []; while (r.length < 3) { const id = l.splice(az() * l.length | 0, 1)[0]; if (id.startsWith('en-') && r.some(x => x.startsWith('en-'))) continue; r.push(id); } return r; }
const ent = (v, max = 1e9) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0, texto = (v, n = 60) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x.length < 40))].slice(0, n) : [];
export class Cartera {
  constructor(o, hoy = () => new Date()) { this.hoy = hoy; this.mete(o); }
  mete(o) {
    const v = o && typeof o === 'object' ? o : { c: REGALO }; this.c = ent(v.c); this.p = ent(v.p); this.tiene = texto(v.tiene).filter(x => { const [k, y] = x.split(':'); return Object.hasOwn(PRECIOS, k) && Object.hasOwn(PRECIOS[k], y); }); this.unicos = texto(v.unicos);
    for (const t of ['dia', 'semana']) { const q = v[t] || {}, l = Array.isArray(q.l) ? q.l.filter(x => x && Object.hasOwn(LISTA[t], x.id)).slice(0, 3).map(x => ({ id: x.id, n: ent(x.n), ya: !!x.ya })) : []; this[t] = l.length === 3 && typeof q.k === 'string' ? { k: q.k, l, ya: !!q.ya } : { k: '', l: [], ya: false }; }
    this.renueva(); return this;
  }
  saca() { const { c, p, tiene, unicos, dia, semana } = this; return JSON.parse(JSON.stringify({ c, p, tiene, unicos, dia, semana })); }
  renueva() { // cambia solo de día; si el reloj va un día hacia atrás (un viaje), se queda como está
    const h = this.hoy(); let cambia = false; for (const [t, k, margen] of [['dia', clave(h), 1], ['semana', clave(lunes(h)), 7]]) { const a = this[t]; if (a.k === k) continue; const atras = (new Date(a.k + 'T12:00') - new Date(k + 'T12:00')) / 864e5; if (atras > 0 && atras <= margen + .1) continue; this[t] = { k, l: elige(t, k).map(id => ({ id, n: 0, ya: false })), ya: false }; cambia = true; } return cambia;
  }
  queda(t) { const h = this.hoy(), f = t === 'dia' ? new Date(h.getFullYear(), h.getMonth(), h.getDate() + 1) : lunes(new Date(h.getFullYear(), h.getMonth(), h.getDate() + 7)), H = Math.max(1, Math.ceil((f - h) / 36e5)); return H > 47 ? `Quedan ${Math.floor(H / 24)} días` : `Quedan ${H} h`; }
  misiones(t) { return this[t].l.map(m => { const [tx, , de, c] = LISTA[t][m.id]; return { id: m.id, tx, de, c, p: t === 'semana' ? PREMIO.semana : 0, n: Math.min(m.n, de), hecha: m.n >= de, ya: m.ya }; }); }
  suma(que, n = 1) { this.renueva(); const r = []; for (const t of ['dia', 'semana']) for (const m of this[t].l) { const [tx, ev, de] = LISTA[t][m.id]; if (ev !== que || m.n >= de) continue; m.n += n; if (m.n >= de) r.push(tx); } return r; }
  get porCobrar() { return ['dia', 'semana'].reduce((s, t) => s + this.misiones(t).filter(m => m.hecha && !m.ya).length, 0) + (this.diaListo ? 1 : 0); }
  get diaListo() { return !this.dia.ya && this.misiones('dia').every(m => m.hecha); }
  cobra(t, id) { if (id === 'todas') { if (!this.diaListo) return false; this.dia.ya = true; this.p += PREMIO.dia; return true; } const m = this.misiones(t).find(m => m.id === id); if (!m || !m.hecha || m.ya) return false; this[t].l.find(x => x.id === id).ya = true; this.c += m.c; this.p += m.p; return true; }
  unico(id) { if (this.unicos.includes(id)) return false; this.unicos.push(id); return true; } // premios de una sola vez
  precio(k, v) { return this.esta(k, v) ? null : PRECIOS[k][v]; }
  esta(k, v) { return !(PRECIOS[k] && Object.hasOwn(PRECIOS[k], v)) || this.tiene.includes(k + ':' + v); }
  da(k, v) { if (!this.esta(k, v)) this.tiene.push(k + ':' + v); }
  compra(k, v) { const x = this.precio(k, v); if (!x || this[x[0]] < x[1]) return false; this[x[0]] -= x[1]; this.da(k, v); return true; }
  depura(c, base) { for (const k in PRECIOS) if (!this.esta(k, c[k])) c[k] = base[k]; return c; }
}
