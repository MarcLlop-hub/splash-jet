// Carreras completas sin gráficos: node pruebas/carrera.mjs
import { A, MARES } from '../js/ajustes.js'; import { Estelas, avanzaOlas } from '../js/agua.js'; import { Moto } from '../js/moto.js'; import { Piloto } from '../js/piloto.js';
import { Rivales, VUELTAS } from '../js/rivales.js'; import { LARGO, azar, usa } from '../js/circuito.js';
if (process.argv[2]) usa(process.argv[2]); const COL = process.argv[2] === 'coliseo'; let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'bien' : 'MAL', n, x); }, ini = { ...A }, medias = {};
for (const [nivel, mar, gas] of [['amateur', 'Normal', 1], ['pro', 'Calma', 1], ['pro', 'Normal', 1], ['elite', 'Normal', 1], ['elite', 'Temporal', 1], ['amateur', 'Normal', .5]]) {
  Object.assign(A, ini, MARES[mar]); const e = new Estelas(), m = new Moto(e), p = new Piloto(m, { ritmo: gas }), R = new Rivales(e); R.empieza(m, nivel, ['Mara', 'Nil', 'Iris', 'Ona', 'Teo', 'yo'], azar(5));
  let t = 0, choques = 0, cambios = 0, ant = 6; while (t < 560 && !(R.yo.fin && R.l.every(r => r.fin))) { avanzaOlas(1 / 120); e.centra(m.x, m.z); if (Math.round(t * 120) & 1) e.paso(1 / 60); p.paso(); m.paso(1 / 120); m.sucesos.length = 0; if (R.paso(1 / 120, t > 1) > 1.5) choques++; const q = R.puesto(); if (q !== ant) { cambios++; ant = q; } if (!R.yo.fin && R.yo.d >= VUELTAS * LARGO) R.yo.fin = R.t; t += 1 / 120; }
  const l = R.orden(); medias[nivel + mar + gas] = l.filter(r => !r.yo)[0].fin / VUELTAS; ok(`${nivel}, mar ${mar}, gas ${gas}: todos acaban`, l.every(r => r.fin) && (R.l.every(r => !r.caidas)), l.map(r => `${r.nombre} ${(r.fin / VUELTAS).toFixed(1)}`).join(' · ') + ` · choques ${choques}, cambios de puesto ${cambios}`);
}
ok('cada nivel es más rápido que el anterior', medias.amateurNormal1 > medias.proNormal1 + 2 && medias.proNormal1 > medias.eliteNormal1 + 1.5); console.log(mal ? mal + ' MAL' : 'Todo bien');
