// Pruebas de conducción sin gráficos: node pruebas/sim.mjs
import { A, INICIAL, MARES } from '../js/ajustes.js';
import { avanzaOlas, ponFases, Estelas } from '../js/agua.js';
import { Moto } from '../js/moto.js';
import { Carrera } from '../js/carrera.js';
import { Piloto } from '../js/piloto.js';
import { LARGO, NL, boyas, relieve, mapa } from '../js/circuito.js';
import fs from 'node:fs';
const DT = 1 / 120;
let mal = 0; const DEP = process.argv.includes('-v');
const ok = (n, c, d = '') => { if (!c) mal++; console.log((c ? '  bien  ' : '  MAL   ') + n + (d ? '  → ' + d : '')); };
const repon = (x = {}) => Object.assign(A, INICIAL, x);
function mundo(x) { repon(x); ponFases(3); const e = new Estelas(), m = new Moto(e); return { e, m }; }
function corre(w, seg, f) { for (let i = 0; i < seg / DT; i++) { avanzaOlas(DT); w.e.centra(w.m.x, w.m.z); if (i % 2 === 0) w.e.paso(DT * 2); f && f(i * DT); w.m.paso(DT); if (![w.m.x, w.m.y, w.m.yaw, w.m.pit].every(Number.isFinite)) throw Error('NaN'); } }

console.log('Flotación');
{ const w = mundo({ olaAltura: 0 }); w.m.coloca(60); corre(w, 6); const a = w.m.prof.map(v => v.toFixed(2)); ok('en calma flota quieta y nivelada', Math.abs(w.m.vy) < .02 && Math.abs(w.m.pit) < .05 && w.m.prof.every(d => d > .1 && d < .5), 'calado ' + a); }
{ const w = mundo(); w.m.coloca(420); let a = 9, b = -9, p = 0, r = 0; corre(w, 12, () => { a = Math.min(a, w.m.y); b = Math.max(b, w.m.y); p = Math.max(p, Math.abs(w.m.pit)); r = Math.max(r, Math.abs(w.m.rol)); }); ok('en mar abierto sube, baja y cabecea', b - a > .4 && p > .02, `sube ${(b - a).toFixed(2)} m, cabeceo ${(p * 57).toFixed(0)}°, balanceo ${(r * 57).toFixed(0)}°`); }

{ let peor = 0; for (const alto of [6, 10, 15]) { const w = mundo(); w.m.coloca(520); w.m.y += alto; w.m.enAire = true; w.m.vx = Math.sin(w.m.yaw) * 20; w.m.vz = Math.cos(w.m.yaw) * 20; corre(w, 4, () => { peor = Math.max(peor, w.m.agua(w.m.x, w.m.z) - w.m.y); }); } ok('caiga de lo alto que caiga, no desaparece bajo el agua', peor < .85, `se hunde ${peor.toFixed(2)} m`); }
console.log('Motor');
const recta = (med, x) => { const w = mundo(x); w.m.coloca(30); const t = {}; let mx = 0; w.m.medidor = med; corre(w, 9, s => { w.m.ctl.gas = 1; w.m.x = w.m.x; if (w.m.pista / NL * LARGO > 190) w.m.coloca2; mx = Math.max(mx, w.m.kmh); for (const k of [50, 80, 100]) if (!t[k] && w.m.kmh > k) t[k] = s; if (w.m.pista > 58) { w.m.x -= w.m.vx * DT; w.m.z -= w.m.vz * DT; } }); return { mx, t }; };
{ const a = recta(0, { olaAltura: 0 }), b = recta(100, { olaAltura: 0 }), c = recta(100, { olaAltura: 1.2, olaPicada: 3 });
  ok('medidor vacío ≈ 108 km/h', Math.abs(a.mx - 108) < 6, a.mx.toFixed(0)); ok('medidor lleno ≈ 138 km/h', Math.abs(b.mx - 138) < 7, b.mx.toFixed(0) + ' 0-100: ' + (b.t[100] || 0).toFixed(1) + ' s'); ok('el agua picada quita velocidad', c.mx < b.mx + 1, c.mx.toFixed(0)); }

console.log('Giro (en mar abierto, sin olas)');
const giro = (peso, gas, seg = 2) => { const w = mundo({ olaAltura: 0, inclinaAuto: 0 }); w.m.coloca(520); w.m.medidor = 60; const v = 31; w.m.vx = Math.sin(w.m.yaw) * v; w.m.vz = Math.cos(w.m.yaw) * v; const y = w.m.yaw; let t90 = 0; corre(w, seg, t => { w.m.ctl = { giro: 1, peso, gas }; if (!t90 && Math.abs(w.m.yaw - y) > Math.PI / 2) t90 = t; }); return { g: Math.abs(w.m.yaw - y) * 57.3, v: w.m.kmh, t90 }; };
{ const n = giro(0, 1), l = giro(-1, 1), s = giro(0, 0); ok('inclinado gira mucho más', l.g > n.g * 1.6, `normal ${n.g.toFixed(0)}° a ${n.v.toFixed(0)} km/h; inclinado ${l.g.toFixed(0)}° a ${l.v.toFixed(0)} km/h, 90° en ${l.t90.toFixed(2)} s`); ok('inclinarse frena', l.v < n.v - 8); ok('sin gas apenas gira', s.g < n.g * .35, s.g.toFixed(0) + '°'); }

console.log('Técnica: tumbarla, precarga y transferencia de peso');
const salto = ctl => { const w = mundo({ olaAltura: .3 }); w.m.coloca(455); w.m.medidor = 40; w.m.vx = Math.sin(w.m.yaw) * 30; w.m.vz = Math.cos(w.m.yaw) * 30; let alto = 0, sale = 0, t = 0, v = 0, x0, d = 0; corre(w, 5, () => { const m = w.m; m.ctl = { gas: 1, giro: 0, peso: 0, ...(!sale && m.enRampa ? ctl : {}) }; if (!sale && m.enAire && m.vy > 4) { sale = 1; x0 = [m.x, m.z]; } if (sale === 1) { if (m.enAire) { alto = Math.max(alto, m.y); t = m.aire; v = m.kmh; d = Math.hypot(m.x - x0[0], m.z - x0[1]); } else sale = 2; } }); return { alto, t, v, d }; };
{ const n = salto({}), s = salto({ giro: 1, peso: -1 }), p = salto({ peso: 1 }), f = q => `${q.alto.toFixed(1)} m, ${q.t.toFixed(2)} s, cae a ${q.v.toFixed(0)}`; ok('tumbada vuela más baja y conserva velocidad', s.alto < n.alto * .85 && s.v > n.v + 4, `normal ${f(n)}; tumbada ${f(s)}`); ok('la precarga salta más', p.alto > n.alto * 1.1, f(p)); }
{ const g = suelta => { const w = mundo({ olaAltura: 0, inclinaAuto: 0 }); w.m.coloca(520); w.m.vx = Math.sin(w.m.yaw) * 29; w.m.vz = Math.cos(w.m.yaw) * 29; corre(w, .6, () => { w.m.ctl = { giro: 0, peso: 0, gas: 1 }; }); const y = w.m.yaw; let dr = 0; corre(w, .5, t => { w.m.ctl = { giro: 1, peso: 0, gas: suelta ? 0 : 1 }; dr = Math.max(dr, Math.abs(w.m.vl)); }); return Math.abs(w.m.yaw - y) * 57.3; }; const a = g(0), b = g(1); ok('soltar gas un instante mete más el morro', b > a * 1.05, `${a.toFixed(0)}° → ${b.toFixed(0)}°`); }
console.log('Estelas');
{ const w = mundo({ olaAltura: 0 }); w.m.coloca(560); const otra = new Moto(w.e); otra.coloca(585, 5); let mx = 0, y0 = null; corre(w, 6, t => { w.m.ctl.gas = 1; if (t > .5 && y0 === null) y0 = otra.y; otra.paso(DT); if (y0 !== null) mx = Math.max(mx, Math.abs(otra.y - y0)); w.e.centra(otra.x, otra.z); }); ok('la estela mueve a otra moto parada', mx > .08, (mx * 100).toFixed(0) + ' cm'); }
{ const w = mundo({ olaAltura: 0, estelaFuerza: 3, estelaDura: 3 }); w.m.coloca(560); let mx = 0; corre(w, 15, () => { w.m.ctl = { giro: 1, peso: -1, gas: 1 }; for (let i = 0; i < w.e.h.length; i += 7) mx = Math.max(mx, Math.abs(w.e.h[i])); }); ok('estelas estables al máximo', mx <= .9, mx.toFixed(2) + ' m'); }

console.log('Boyas y medidor');
{ const w = mundo({ olaAltura: 0 }); const c = new Carrera(w.m); c.salida = 0; w.m.medidor = 20; c.corre = true; c.sPrev = 90; const b = boyas[0]; w.m.coloca(b.s - 12, b.lat - 5); let av = []; corre(w, 1.6, () => { w.m.ctl.gas = 1; c.paso(DT); av.push(...c.avisos.splice(0)); }); ok('roja por la izquierda = fallo y motor calado', av.some(a => a.tipo === 'fallo' && a.cala) && w.m.medidor === 0); 
  const w2 = mundo({ olaAltura: 0 }); const c2 = new Carrera(w2.m); c2.salida = 0; c2.corre = true; c2.sPrev = 90; w2.m.coloca(b.s - 12, b.lat + 4); const m0 = w2.m.medidor; corre(w2, 1.6, () => { w2.m.ctl.gas = 1; c2.paso(DT); }); ok('roja por la derecha = acierto', w2.m.medidor > m0 && c2.aciertos === 1); }

function vueltas(nombre, x, op, n = 3) {
  const w = mundo(x), c = new Carrera(w.m), p = new Piloto(w.m, op); const r = { t: [], saltos: [], caidas: 0, trucos: 0, choques: 0, recoloca: 0, fallos: 0, chicos: 0, vm: 0, im: 0, min: 999 };
  let seg = 0;
  corre(w, 85 * n + 20, () => { p.paso(); if (c.salida > 0) w.m.ctl.gas = 0; if (c.vueltaN > n) return; seg += DT; r.vm += w.m.kmh; r.im++; c.paso(DT);
    for (const e of w.m.sucesos.splice(0)) { c.suceso(e); if (e.tipo === 'cae') e.aire > .9 ? r.saltos.push(e.aire) : e.aire > .15 && r.chicos++; if (e.tipo === 'caida') { r.caidas++; if (DEP) console.log('   caída', e.motivo, 's=' + c.sPrev.toFixed(0), 'v=' + w.m.kmh.toFixed(0)); } if (e.tipo === 'choque') { r.choques++; if (DEP) console.log('   choque s=' + c.sPrev.toFixed(0), e.fuerza.toFixed(0), 'y=' + w.m.y.toFixed(1)); } if (e.tipo === 'recoloca') r.recoloca++; }
    for (const a of c.avisos.splice(0)) { if (a.tipo === 'vuelta') { r.t.push(a.t); r.fallos += a.fallos; } if (a.tipo === 'trucoHecho') r.trucos++; } });
  console.log(`  ${nombre}: vueltas ${r.t.map(t => t.toFixed(1))} s · media ${(r.vm / r.im).toFixed(0)} km/h · saltos ${r.saltos.map(t => t.toFixed(1))} · saltitos ${r.chicos} · trucos ${r.trucos} · caídas ${r.caidas} · choques ${r.choques} · recolocada ${r.recoloca} · boyas falladas ${r.fallos}`);
  r.mejor = c.mejor; return r;
}
console.log('Vueltas completas con el piloto automático');
const N = vueltas('Normal con trucos', {}, { trucos: ['der', 'izq', 'arr'] });
ok('termina 3 vueltas', N.t.length === 3); ok('sin quedarse varada', N.recoloca === 0); ok('hay saltos de más de 1,5 s', N.saltos.some(t => t > 1.5)); ok('vuelta entre 58 y 95 s', N.t.every(t => t > 58 && t < 95));
for (const k in MARES) { const r = vueltas(k, MARES[k], {}); ok('mar ' + k + ': termina', r.t.length === 3); }
const z = vueltas('Mortal en cada salto', {}, { trucos: ['aba'], loco: true });
console.log(mal ? `\n${mal} pruebas MAL` : '\nTodo bien');
if (process.argv.includes('--fantasma')) fs.writeFileSync(new URL('../js/casa.js', import.meta.url), '// Fantasma de la casa: una vuelta del piloto automático\nexport const CASA = ' + JSON.stringify(vueltas('casa', {}, { ritmo: .93 }, 2).mejor) + ';\n');
process.exit(mal ? 1 : 0);
