// Qué se puede jugar ya y qué sale como «Próximamente». Para lanzar algo: borrarlo de PRONTO y subir.
import { CIRCUITOS } from './circuitos.js';
const s = typeof location === 'undefined' ? { hostname: '', search: '?todo' } : location;
export const TODO = /\.github\.io$|claude/.test(s.hostname) || /[?&](libre|todo)/.test(s.search); // en la web de pruebas está todo abierto
export const PRONTO = TODO ? {} : { circuito: ['parque', 'venecia'], modelo: ['llebeig', 'migjorn', 'ponent', 'tramuntana', 'ostro'], cabeza: ['trenzas', 'mono', 'sombrero'], gafas: ['mascara'], barba: ['bigote'] };
export const pronto = (k, v) => !!PRONTO[k]?.includes(v);
// cómo se abre cada circuito: jugando, nunca pagando. que: corre = acabar una prueba; podio = quedar entre los 3 primeros en Carrera
export const CAMINO = TODO ? {} : { selva: { de: 'bruma', que: 'corre', n: 3, tx: 'Corre 3 veces en Cala Bruma' }, coliseo: { de: 'selva', que: 'podio', n: 1, tx: 'Haz podio en una Carrera en Río Guacamayo' } };
export const PISTA = { parque: 'Con toboganes', venecia: 'Entre canales' }; // lo que se adelanta de lo que aún no ha salido
export const LANZA = [...new Set(['bruma', ...Object.keys(CAMINO), ...Object.keys(CIRCUITOS)])].filter(c => !pronto('circuito', c)); // en el orden en que se abren
