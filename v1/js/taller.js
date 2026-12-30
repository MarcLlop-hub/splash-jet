// Lo que se puede cambiar de la moto y del piloto. Solo es aspecto: todas corren igual, para que los tiempos sean comparables.
export const COLORES = { Rojo: '#dc1f1a', Naranja: '#ff5a1c', Amarillo: '#ffc21a', Verde: '#2aa836', Turquesa: '#12b0a8', Azul: '#1a49d8', Morado: '#5b2bcf', Rosa: '#ff4f94', Blanco: '#f1eee7', Negro: '#1a1d21' };
const PIEL = { 'Muy clara': '#f0c5a4', Clara: '#dca27c', Media: '#b9794f', Morena: '#8a5533', Oscura: '#543220' };
const PELO = { Negro: '#16120f', Castaño: '#4a2c19', Pelirrojo: '#a3431b', Rubio: '#d8ab58', Blanco: '#e6e3dd', Azul: '#1f6fe0' };
// cada fila: clave, título, tipo (c = colores, o = opciones, n = número), valores
export const FILAS = {
  moto: [['modelo', 'Modelo', 'o', { levante: 'Levante', garbi: 'Garbí', mestral: 'Mestral' }], ['c1', 'Principal', 'c', COLORES], ['c2', 'Secundario', 'c', COLORES], ['dibujo', 'Dibujo', 'o', { liso: 'Liso', franjas: 'Franjas', rayo: 'Rayo', olas: 'Olas', cuadros: 'Cuadros' }], ['c3', 'Asiento', 'c', COLORES]],
  piloto: [['quien', 'Piloto', 'p', null], ['cuerpo', 'Cuerpo', 'o', { ancho: 'Fuerte', medio: 'Atlético', fino: 'Delgado' }], ['piel', 'Piel', 'c', PIEL], ['cabeza', 'Cabeza', 'o', { casco: 'Casco', corto: 'Pelo corto', coleta: 'Coleta', rizado: 'Rizado', gorra: 'Gorra' }], ['pelo', 'Pelo', 'c', PELO], ['gafas', 'Gafas', 'o', { si: 'Sí', no: 'No' }], ['chal', 'Chaleco', 'c', COLORES], ['ropa', 'Ropa', 'o', { largo: 'Larga', corto: 'Corta', sin: 'Sin mangas' }], ['neo', 'Neopreno', 'c', COLORES]],
  nick: [['nick', 'Nick', 't', 12], ['num', 'Dorsal', 'n', 999]],
};
export const PILOTOS = {
  Mara: { cuerpo: 'fino', piel: PIEL.Media, cabeza: 'coleta', pelo: PELO.Negro, gafas: 'no', chal: COLORES.Turquesa, ropa: 'sin', neo: COLORES.Negro },
  Teo: { cuerpo: 'ancho', piel: PIEL.Clara, cabeza: 'corto', pelo: PELO.Rubio, gafas: 'si', chal: COLORES.Rojo, ropa: 'corto', neo: COLORES.Rojo },
  Iris: { cuerpo: 'medio', piel: PIEL.Oscura, cabeza: 'rizado', pelo: PELO.Castaño, gafas: 'si', chal: COLORES.Amarillo, ropa: 'sin', neo: COLORES.Morado },
  Nil: { cuerpo: 'medio', piel: PIEL.Clara, cabeza: 'casco', pelo: PELO.Castaño, gafas: 'no', chal: COLORES.Azul, ropa: 'largo', neo: COLORES.Negro },
};
export const BASE = { modelo: 'levante', c1: COLORES.Rojo, c2: COLORES.Blanco, dibujo: 'franjas', c3: COLORES.Blanco, num: 7, nick: '', ...PILOTOS.Teo };
const CLAVE = 'splashjet.taller', valores = d => d[2] === 'c' ? Object.values(d[3]) : Object.keys(d[3] || {}), todas = [...FILAS.moto, ...FILAS.piloto, ...FILAS.nick].filter(d => d[0] !== 'quien');
export const limpiaNick = v => String(v ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/^ +/, '').slice(0, 12);
export function lee() { const c = { ...BASE }; try { const g = JSON.parse(localStorage.getItem(CLAVE)) || {}; for (const d of todas) { const v = g[d[0]]; if (d[2] === 't') c.nick = typeof v === 'string' ? limpiaNick(v) : ''; else if (d[2] === 'n' ? Number.isInteger(v) && v >= 1 && v <= 999 : valores(d).includes(v)) c[d[0]] = v; } } catch {} return c; }
export function guarda(c) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch {} }
export function alAzar(solo) { const r = {}; for (const d of FILAS[solo]) if (d[0] !== 'quien') { const v = valores(d); r[d[0]] = v[Math.random() * v.length | 0]; } if (r.c1 && r.c1 === r.c2) r.c2 = r.c1 === COLORES.Blanco ? COLORES.Azul : COLORES.Blanco; return r; }

// pinta las filas de una pestaña y avisa con los cambios
export function pintaTaller(caja, pes, c) {
  const f = (d) => {
    const [k, t, tipo, v] = d; if (k === 'pelo' && c.cabeza === 'casco' || k === 'gafas' && c.cabeza === 'casco') return ''; let h;
    if (tipo === 'c') h = Object.entries(v).map(([n, x]) => `<button class="col" data-k="${k}" data-v2="${x}" style="--c:${x}" aria-label="${t}: ${n}" aria-pressed="${c[k] === x}"></button>`).join('');
    else if (tipo === 'o') h = Object.entries(v).map(([x, n]) => `<button data-k="${k}" data-v2="${x}" aria-pressed="${c[k] === x}">${n}</button>`).join('');
    else if (tipo === 'p') h = Object.entries(PILOTOS).map(([n, p]) => `<button data-k="quien" data-v2="${n}" aria-pressed="${Object.entries(p).every(([a, b]) => c[a] === b)}">${n}</button>`).join('');
    else h = `<input id="in-${k}" data-k="${k}" aria-label="${t}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" ${tipo === 'n' ? 'inputmode="numeric" maxlength="3"' : 'maxlength="12" placeholder="Tu nick"'}>`;
    return `<div class="op"><span>${t}</span><div>${h}</div></div>`;
  };
  caja.innerHTML = FILAS[pes].map(f).join('') + (pes === 'nick' ? '<p>Salen en tu espalda y en tus tiempos. El dorsal, también en la moto.</p>' : ''); for (const i of caja.querySelectorAll('input')) i.value = c[i.dataset.k];
}
export function cambia(c, k, v) { if (k === 'quien') return Object.assign(c, PILOTOS[v]); if (k === 'num') { const n = parseInt(String(v).replace(/\D/g, ''), 10); if (n >= 1 && n <= 999) c.num = n; } else if (k === 'nick') c.nick = limpiaNick(v); else c[k] = v; return c; }
