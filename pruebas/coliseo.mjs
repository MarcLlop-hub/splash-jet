// El Coliseo sin gráficos: trazado, canales, peraltes y vueltas. node pruebas/coliseo.mjs [--fantasma]
import { A, INICIAL, MARES } from '../js/ajustes.js'; import { Estelas, avanzaOlas, ponFases } from '../js/agua.js'; import { Moto } from '../js/moto.js'; import { Piloto } from '../js/piloto.js'; import { Carrera } from '../js/carrera.js'; import * as C from '../js/circuito.js'; import fs from 'node:fs';
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'bien' : 'MAL', n, x); }, DEP = process.argv.includes('-v'); C.usa('coliseo');
let g = 0; for (let i = 0; i < C.NL; i++) { const a = C.linea[i], b = C.linea[(i + 1) % C.NL]; g = Math.max(g, Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 3)); } ok('trazado cerrado y sin saltos', g < .3, `${C.LARGO.toFixed(0)} m, ${C.canales.length} canales, ${C.rampas.length} rampas, ${C.boyas.length} boyas`);
let cruces = 0; for (let i = 0; i < C.NL; i++) for (let j = i + 25; j < C.NL; j++) { const a = C.linea[i], b = C.linea[j]; if (C.mod(i - j, C.NL) < 25 || a.hueco || b.hueco) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < a.w + b.w - 2) { if (Math.abs(a.n - b.n) < 4.5) { if (DEP || !mal) console.log('  se tocan', a.s.toFixed(), b.s.toFixed(), a.n, b.n, d.toFixed(1)); mal++; } else cruces++; } } ok('ningún tramo se pisa con otro a la misma altura', !mal, `cruces por debajo: ${cruces}`);
export function corre(ritmo, med, mar = 'Normal', trucos = null, n = 2, desde = null) {
  Object.assign(A, INICIAL, MARES[mar]); ponFases(3); const e = new Estelas(), m = new Moto(e), c = new Carrera(m), p = new Piloto(m, { ritmo, trucos }); const r = { t: [], caidas: 0, rec: [], chq: [], saltos: [], cortos: 0, trucos: 0, fallos: 0, vP: [], mejor: null }; if (desde !== null) { m.coloca(desde); c.sPrev = desde; c.salida = 0; }
  for (let t = 0; t < 130 * n && r.t.length < n; t += 1 / 120) { avanzaOlas(1 / 120); e.centra(m.x, m.z); if (Math.round(t * 120) & 1) e.paso(1 / 60); if (med !== null) m.medidor = med; p.paso(); if (c.salida > 0) m.ctl.gas = 0; m.paso(1 / 120); c.paso(1 / 120); if (!Number.isFinite(m.x + m.y)) throw Error('NaN'); r.ymax = Math.max(r.ymax || 0, m.y);
    const s = m.pista / C.NL * C.LARGO; for (const q of C.peraltes) if (s > q.s0 + 20 && s < q.s1 - 20) { r.vP.push(m.kmh); r.yP = Math.max(r.yP || 0, m.y); }
    for (const x of m.sucesos.splice(0)) { c.suceso(x); if (x.tipo === 'caida') r.caidas++; if (x.tipo === 'recoloca') r.rec.push(s | 0); if (x.tipo === 'choque') r.chq.push(`${s | 0}:${x.fuerza.toFixed(0)}`); if (x.tipo === 'cae' && x.aire > .6) r.saltos.push(+x.aire.toFixed(1)); if (x.tipo === 'trucoCorto') r.cortos++; if (x.tipo === 'trucoHecho') r.trucos++; }
    for (const a of c.avisos.splice(0)) if (a.tipo === 'vuelta') { r.t.push(+a.t.toFixed(1)); r.fallos += a.fallos; } }
  r.mejor = c.mejor; return r;
}
const di = r => `vueltas ${r.t} · recolocada ${r.rec} · choques ${r.chq} · saltos ${r.saltos} · trucos ${r.trucos}, cortados ${r.cortos} · boyas falladas ${r.fallos} · peralte ${(r.vP.reduce((a, b) => a + b, 0) / r.vP.length).toFixed()} km/h hasta ${r.yP?.toFixed(1)} m · altura máx ${r.ymax.toFixed(1)}`;
if (process.argv[1].endsWith('coliseo.mjs')) {
  for (const [n, a] of [['a tope', [1, null]], ['despacio', [.72, 20]], ['temporal', [1, 40, 'Temporal']], ['calma', [1, 40, 'Calma']]]) { const r = corre(...a); ok(n + ': dos vueltas, sin caerse ni quedarse corta', r.t.length === 2 && !r.caidas && !r.rec.length, di(r)); }
  const r = corre(1, null, 'Normal', ['aba']); ok('mortal en cada salto: se corta, pero no se cae', r.t.length === 2 && !r.caidas && r.cortos > 0, di(r));
  let f = []; for (const c of C.canales) { const r = corre(1, 30, 'Normal', null, 1, C.mod(c.s0 + 6, C.LARGO)); if (r.rec.length) f.push([c.s0 | 0, r.rec]); } ok('desde parado en cada canal llega al siguiente', !f.length, JSON.stringify(f));
  if (process.argv.includes('--fantasma')) { const r = corre(.96, null); fs.writeFileSync(new URL('../js/casa2.js', import.meta.url), '// Fantasma de la casa en el Coliseo\nexport const CASA2 = ' + JSON.stringify(r.mejor) + ';\n'); console.log('fantasma', r.mejor.t); }
  console.log(mal ? mal + ' MAL' : 'Todo bien');
}
