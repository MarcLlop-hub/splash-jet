// Panel para tocar física y olas mientras se juega.
import { A, INICIAL, GRUPOS, MARES } from './ajustes.js';
const CL = 'splashjet.ajustes.v1';
export function carga(todo = true) { try { const g = JSON.parse(localStorage.getItem(CL)); for (const k in g) if (k in INICIAL && (todo || /^ola/.test(k)) && Number.isFinite(g[k])) A[k] = g[k]; } catch {} }
export const guarda = () => { const d = {}; for (const k in A) if (A[k] !== INICIAL[k]) d[k] = A[k]; try { localStorage.setItem(CL, JSON.stringify(d)); } catch {} return d; };

export function hazPanel(el, op) {
  el.innerHTML = `<header><h2>Ajustes</h2><button id="pCierra">Cerrar</button></header>
  <p id="fps"></p>
  <label class="ch"><input type="checkbox" id="pAuto" checked>Que conduzca el piloto automático mientras ajusto</label>
  <label class="ch"><input type="checkbox" id="pLiebre">Moto de prueba delante, para notar las estelas</label>
  <h3>Para probar el garaje</h3><div class="f" id="pPru"><button id="pMon">+5000 conchas y +100 perlas</button><button id="pRac">+1 día de racha</button></div>
  <h3>Estado del mar</h3><div class="f" id="pMar">${Object.keys(MARES).map(k => `<button data-m="${k}">${k}</button>`).join('')}</div>
  ${GRUPOS.map(([t, l]) => `<h3>${t}</h3>` + l.map(([k, n, a, b, p]) => `<label data-k="${k}"><span>${n}</span><output></output><input type="range" id="p-${k}" min="${a}" max="${b}" step="${p}"></label>`).join('')).join('')}
  <h3>Guardar y compartir</h3><div class="f"><button id="pCopia">Copiar mis ajustes</button><button id="pRepon">Valores iniciales</button><button id="pOlvida">Borrar mi fantasma</button></div><p id="pMsg" role="status"></p><textarea id="pTxt" aria-label="Ajustes en texto" readonly hidden></textarea>`;
  const $ = s => el.querySelector(s), pinta = () => { for (const l of el.querySelectorAll('[data-k]')) { const k = l.dataset.k; l.lastElementChild.value = A[k]; l.querySelector('output').textContent = String(A[k]).replace('.', ','); l.classList.toggle('cam', A[k] !== INICIAL[k]); } for (const b of el.querySelectorAll('[data-m]')) b.classList.toggle('act', Object.entries(MARES[b.dataset.m]).every(([k, v]) => A[k] === v)); };
  el.addEventListener('input', e => { const l = e.target.closest('[data-k]'); if (l) { A[l.dataset.k] = +e.target.value; guarda(); pinta(); } });
  el.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (m) { Object.assign(A, MARES[m.dataset.m]); guarda(); pinta(); } });
  if (!op.prueba) $('#pPru').previousElementSibling.hidden = $('#pPru').hidden = true;
  $('#pRac').onclick = () => { $('#pRac').textContent = $('#pMsg').textContent = op.racha(); }; // solo mientras se prueba: quitar al lanzar
  $('#pMon').onclick = () => { op.monedas(); $('#pMsg').textContent = 'Monedas añadidas.'; $('#pMon').textContent = 'Añadidas. ¿Más?'; }; // solo mientras se prueba: quitar al lanzar
  $('#pCierra').onclick = () => op.cierra(); $('#pAuto').onchange = e => op.auto(e.target.checked); $('#pLiebre').onchange = e => op.liebre(e.target.checked);
  $('#pRepon').onclick = () => { Object.assign(A, INICIAL); guarda(); pinta(); $('#pMsg').textContent = 'Valores iniciales puestos.'; };
  $('#pOlvida').onclick = () => { op.olvida(); $('#pMsg').textContent = 'Fantasma borrado. Tu próxima vuelta será tu nueva sombra.'; };
  $('#pCopia').onclick = async () => { const t = JSON.stringify(guarda()), x = $('#pTxt'); x.hidden = false; x.value = t; try { await navigator.clipboard.writeText(t); $('#pMsg').textContent = 'Copiado. Pégamelo en el chat y lo dejo de serie.'; } catch { x.select(); $('#pMsg').textContent = 'Selecciona y copia este texto.'; } };
  pinta(); return { fps: t => { $('#fps').textContent = t; } };
}
// con el juego girado (móvil en vertical) el desplazamiento nativo va al revés: se hace a mano
export function arrastra(el, vertical) {
  let y = null; el.addEventListener('pointerdown', e => { y = vertical() && e.target.type !== 'range' ? e.clientX : null; });
  el.addEventListener('pointermove', e => { if (y === null || !e.buttons) return; el.scrollTop += e.clientX - y; y = e.clientX; });
}
