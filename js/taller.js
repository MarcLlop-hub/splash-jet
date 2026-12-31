import { PAISES, bandera, cercano } from './paises.js';
// Lo que se puede cambiar de la moto y del piloto. Solo es aspecto: todas corren igual, para que los tiempos sean comparables.
import { sano } from './seguro.js';
export const COLORES = { Rojo: '#dc1f1a', Naranja: '#ff5a1c', Amarillo: '#ffc21a', Verde: '#2aa836', Turquesa: '#12b0a8', Azul: '#1a49d8', Morado: '#5b2bcf', Rosa: '#ff4f94', Blanco: '#f1eee7', Negro: '#1a1d21' };
const PIEL = { 'Muy clara': '#f0c5a4', Clara: '#dca27c', Media: '#b9794f', Morena: '#8a5533', Oscura: '#543220' };
const PELO = { Negro: '#16120f', Castaño: '#4a2c19', Pelirrojo: '#a3431b', Rubio: '#d8ab58', Blanco: '#e6e3dd', Azul: '#1f6fe0', Rosa: '#f0569b', Verde: '#3fae4a' };
// cada fila: clave, título, tipo (c = colores, o = opciones, n = número), valores
export const FILAS = {
  moto: [['modelo', 'Modelo', 'o', { garbi: 'Jetski Garbí', xaloc: 'Jetski de pie Xaloc', llebeig: 'eFoil Llebeig', migjorn: 'Hovercraft Migjorn', ponent: 'Flyboard Ponent', tramuntana: 'Flotador Tramuntana', ostro: 'Lancha Ostro' }], ['c1', 'Principal', 'c', COLORES], ['c2', 'Secundario', 'c', COLORES], ['dibujo', 'Dibujo', 'o', { liso: 'Liso', franjas: 'Franjas', rayo: 'Rayo', olas: 'Olas', cuadros: 'Cuadros', llamas: 'Llamas', camo: 'Camuflaje', tigre: 'Tigre', degradado: 'Degradado', arcoiris: 'Arcoíris' }], ['acabado', 'Acabado', 'o', { brillo: 'Brillante', mate: 'Mate', metal: 'Metalizado', camaleon: 'Camaleón' }], ['c3', 'Asiento', 'c', COLORES], ['c4', 'Bordes', 'c', COLORES], ['extra', 'Accesorio', 'o', { nada: 'Ninguno', aleron: 'Alerón', banderin: 'Bandera', aleta: 'Aleta', pato: 'Pato' }]],
  piloto: [['quien', 'Piloto', 'p', null], ['fig', 'Figura', 'o', { hombre: 'Hombre', mujer: 'Mujer' }], ['cuerpo', 'Cuerpo', 'o', { ancho: 'Fuerte', medio: 'Atlético', fino: 'Delgado' }], ['piel', 'Piel', 'c', PIEL], ['cabeza', 'Cabeza', 'o', { casco: 'Casco', corto: 'Pelo corto', rapado: 'Rapado', cresta: 'Cresta', rizado: 'Rizado', melena: 'Melena', coleta: 'Coleta', trenzas: 'Trenzas', mono: 'Moño', gorra: 'Gorra', sombrero: 'Sombrero' }], ['pelo', 'Pelo', 'c', PELO], ['barba', 'Barba', 'o', { no: 'No', bigote: 'Bigote', perilla: 'Perilla', barba: 'Barba' }], ['gafas', 'Gafas', 'o', { no: 'No', si: 'De sol', mascara: 'Máscara' }]],
  ropa: [['ropa', 'Ropa', 'o', { largo: 'Larga', corto: 'Corta', sin: 'Sin mangas', bano: 'Bañador', entero: 'Bañador' }], ['vest', 'Chaleco', 'o', { no: 'No', si: 'Sí' }], ['chal', 'Color chaleco', 'c', COLORES], ['neo', 'Neopreno', 'c', COLORES], ['cas', 'Casco', 'c', COLORES], ['pies', 'Pies', 'o', { descalzo: 'Descalzo', botas: 'Botas' }], ['bot', 'Guantes y botas', 'c', COLORES]],
  nick: [['nick', 'Nick', 't', 12], ['num', 'Dorsal', 'n', 999], ['pais', 'País', 'l', { '': 'Sin país', ...PAISES }]],
};
const pil = o => ({ barba: 'no', vest: 'no', pies: 'descalzo', bot: COLORES.Negro, cas: o.chal, ...o });
export const PILOTOS = {
  Mara: pil({ fig: 'mujer', cuerpo: 'fino', piel: PIEL.Media, cabeza: 'coleta', pelo: PELO.Negro, gafas: 'no', chal: COLORES.Turquesa, ropa: 'sin', neo: COLORES.Negro }),
  Teo: pil({ fig: 'hombre', cuerpo: 'ancho', piel: PIEL.Clara, cabeza: 'corto', pelo: PELO.Rubio, gafas: 'si', chal: COLORES.Rojo, ropa: 'corto', neo: COLORES.Rojo }),
  Iris: pil({ fig: 'mujer', cuerpo: 'medio', piel: PIEL.Oscura, cabeza: 'rizado', pelo: PELO.Castaño, gafas: 'si', chal: COLORES.Amarillo, ropa: 'sin', neo: COLORES.Morado }),
  Nil: pil({ fig: 'hombre', cuerpo: 'medio', piel: PIEL.Clara, cabeza: 'casco', pelo: PELO.Castaño, gafas: 'no', chal: COLORES.Azul, ropa: 'largo', neo: COLORES.Negro }),
  Ona: pil({ fig: 'mujer', cuerpo: 'medio', piel: PIEL.Clara, cabeza: 'melena', pelo: PELO.Pelirrojo, gafas: 'no', chal: COLORES.Rosa, ropa: 'bano', neo: COLORES.Rosa }),
  Biel: pil({ fig: 'hombre', cuerpo: 'ancho', piel: PIEL.Morena, cabeza: 'cresta', pelo: PELO.Negro, gafas: 'si', barba: 'perilla', chal: COLORES.Naranja, ropa: 'bano', neo: COLORES.Naranja }),
};
export const BASE = { modelo: 'garbi', c1: COLORES.Rojo, c2: COLORES.Blanco, dibujo: 'franjas', acabado: 'brillo', c3: COLORES.Blanco, c4: COLORES.Negro, extra: 'nada', num: 7, nick: '', pais: '', ...PILOTOS.Teo };
const CLAVE = 'splashjet.taller', valores = d => d[2] === 'c' ? Object.values(d[3]) : Object.keys(d[3] || {}), todas = [...FILAS.moto, ...FILAS.piloto, ...FILAS.ropa, ...FILAS.nick].filter(d => d[0] !== 'quien');
export const limpiaNick = v => String(v ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/^ +/, '').slice(0, 12);
// motos que ya no están: quien las llevaba pasa a la más parecida
const VIEJAS = { levante: 'garbi', mestral: 'garbi', gregal: 'llebeig' }; export const modeloDe = m => VIEJAS[m] || (Object.hasOwn(FILAS.moto[0][3], m) ? m : 'garbi');
export const lee = () => { let g; try { g = JSON.parse(localStorage.getItem(CLAVE)); } catch {} return valida(g); };
export const aspecto = c => Object.fromEntries(todas.filter(d => d[2] === 'c' || d[2] === 'o').map(d => [d[0], c[d[0]]]));
export function valida(g) { const c = { ...BASE }; g = g && typeof g === 'object' ? { ...g } : {}; if (VIEJAS[g.modelo]) g.modelo = VIEJAS[g.modelo]; try { for (const d of todas) { const v = g[d[0]]; if (d[2] === 't') c.nick = typeof v === 'string' ? sano(limpiaNick(v)) : ''; else if (d[2] === 'n' ? Number.isInteger(v) && v >= 1 && v <= 999 : valores(d).includes(v)) c[d[0]] = v; } if (!g.cas) c.cas = c.chal; if (!g.fig && (c.cabeza === 'coleta' || c.cabeza === 'rizado')) c.fig = 'mujer'; } catch {} return arregla(c); }
const arregla = c => { if (c.ropa === 'entero' && c.fig !== 'mujer') c.ropa = 'bano'; return c; };
export function guarda(c) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch {} }
export function alAzar(solo, puede = () => true) { const r = {}; for (const d of FILAS[solo]) if (d[0] !== 'quien') { const v = valores(d).filter(v => puede(d[0], v)); r[d[0]] = v[Math.random() * v.length | 0]; } if (r.c1 && r.c1 === r.c2) r.c2 = r.c1 === COLORES.Blanco ? COLORES.Azul : COLORES.Blanco; return solo === 'piloto' || solo === 'ropa' ? arregla(r) : r; }
// qué filas salen según lo elegido, y con qué nombre
const CON_COLOR = { casco: 'Casco', gorra: 'Gorra', sombrero: 'Cinta', coleta: 'Goma', mono: 'Goma', trenzas: 'Gomas' };
function titulo(k, t, c) {
  const m = c.fig === 'mujer', b = c.ropa === 'bano' || c.ropa === 'entero', cas = c.cabeza === 'casco';
  if (k === 'pelo' || k === 'gafas') return cas ? '' : t; if (k === 'barba') return cas || m ? '' : t; if (k === 'cas') return CON_COLOR[c.cabeza] || (c.gafas === 'mascara' ? 'Máscara' : '');
  if (k === 'vest' || k === 'pies') return b ? t : ''; if (k === 'chal') return !b || c.vest === 'si' ? t : c.ropa === 'entero' ? 'Bañador' : m ? 'Parte de arriba' : ''; if (k === 'neo') return !b ? t : c.ropa === 'entero' ? '' : m ? 'Parte de abajo' : 'Bañador';
  if (k === 'bot') return b && c.pies !== 'botas' ? 'Guantes' : t; if (k === 'c3') return { xaloc: 'Acolchado', llebeig: 'Alfombrilla', ponent: 'Botas' }[c.modelo] || t; if (k === 'extra' && c.modelo === 'ponent') return ''; return t;
}

export const ico = m => `<svg class="ico" viewBox="0 0 24 24" role="img" aria-label="${{ p: 'perlas', c: 'conchas', r: 'racha de' }[m]}"><use href="#i-${m}"/></svg>`; export const NUM = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'); const pre = (x, si) => x ? `<small class="pre${si ? ' si' : ''}">${ico(x[0])}${NUM(x[1])}${x[0] === 'r' ? ' días' : ''}</small>` : ''; const PRE = (x, si) => x?.[0] === 's' ? '<small class="pre pr">Próximamente</small>' : pre(x, si);
// pinta las filas de una pestaña y avisa con los cambios
export function pintaTaller(caja, pes, c, precio = () => null, fil, puede = () => false) {
  const f = (d) => {
    let [k, t, tipo, v] = d, h; t = titulo(k, t, c); if (!t || k === 'modelo') return ''; if (k === 'ropa') { v = { ...v }; if (c.fig === 'mujer') v.bano = 'Bikini'; else delete v.entero; }
    if (tipo === 'c') h = Object.entries(v).map(([n, x]) => `<button class="col" data-k="${k}" data-v2="${x}" style="--c:${x}" aria-label="${t}: ${n}" aria-pressed="${c[k] === x}"></button>`).join('');
    else if (tipo === 'o') h = Object.entries(v).map(([x, n]) => `<button data-k="${k}" data-v2="${x}" aria-pressed="${c[k] === x}">${n}${PRE(precio(k, x), puede(k, x))}</button>`).join('');
    else if (tipo === 'p') h = Object.entries(PILOTOS).map(([n, p]) => `<button data-k="quien" data-v2="${n}" aria-pressed="${Object.entries(p).every(([a, b]) => c[a] === b)}">${n}</button>`).join('');
    else if (tipo === 'l') { const a = cercano(), op = x => `<option value="${x}">${x ? bandera(x) + ' ' : ''}${v[x]}</option>`; return `<label>${t}<select id="in-${k}" data-k="${k}">${op('')}${a ? op(a) : ''}${Object.keys(v).filter(x => x && x !== a).map(op).join('')}</select></label>`; }
    else return `<label>${t}<input id="in-${k}" data-k="${k}" aria-label="${t}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" ${tipo === 'n' ? 'inputmode="numeric" maxlength="3"' : 'maxlength="12" placeholder="Tu nick"'}></label>`;
    return h;
  };
  if (pes === 'nick') caja.innerHTML = `<div class="nicks">${FILAS.nick.map(f).join('')}<p id="nickP">El nick y el dorsal salen en tu chaleco. En el ranking, con la bandera de tu país.</p></div>`;
  else { const l = FILAS[pes].filter(d => d[0] !== 'modelo' && titulo(d[0], d[1], c)), d = l.find(d => d[0] === fil) || l[0]; caja.innerHTML = `<div class="filas" role="tablist">${l.map(q => `<button role="tab" data-f="${q[0]}" aria-selected="${q === d}">${q[2] === 'c' ? `<i style="--c:${c[q[0]]}"></i>` : ''}${titulo(q[0], q[1], c)}</button>`).join('')}</div><div class="ops1">${f(d)}</div>`; }
  for (const i of caja.querySelectorAll('input,select')) i.value = c[i.dataset.k];
}
export function cambia(c, k, v) { if (k === 'quien') return Object.assign(c, PILOTOS[v]); if (k === 'num') { const n = parseInt(String(v).replace(/\D/g, ''), 10); if (n >= 1 && n <= 999) c.num = n; } else if (k === 'nick') c.nick = limpiaNick(v); else c[k] = v; return arregla(c); }
