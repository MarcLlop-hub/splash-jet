// Capturas del juego en Chromium: node pruebas/ver.mjs <carpeta>
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'); const sal = process.argv[2] || '/tmp', raiz = new URL('..', import.meta.url).pathname;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => { const f = path.join(raiz, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
const err = []; p.on('console', m => { if (['error', 'warning'].includes(m.type())) err.push(m.text().slice(0, 900)); }); p.on('pageerror', e => err.push('PAGE ' + e.stack.slice(0, 600)));
await p.addInitScript(() => { window.__parado = 1; window.__fijo = 1; });
// las pruebas entran como invitado y con todo comprado; con NUEVO=1, como alguien que abre el juego por primera vez
if (!process.env.NUEVO) { const { PRECIOS } = await import('../js/cartera.js'), tiene = Object.entries(PRECIOS).flatMap(([k, o]) => Object.keys(o).map(v => k + ':' + v)); await p.addInitScript(t => { if (!localStorage.getItem('splashjet.entrada')) localStorage.setItem('splashjet.entrada', 'invitado'); if (!localStorage.getItem('splashjet.cartera')) localStorage.setItem('splashjet.cartera', JSON.stringify({ c: 300, p: 0, tiene: t })); }, tiene); }
// con LANZA=1, como lo ve la gente; si no, con todo abierto
// las pruebas no tocan el Firebase de verdad, salvo con REAL=1
if (!process.env.REAL) await p.route('**/js/cuenta.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE = null;' }));
await p.goto(`http://localhost:${s.address().port}/${process.env.LANZA ? '' : '?todo'}`); await p.waitForFunction(() => window.__juego && !document.querySelector('#entra').disabled, null, { timeout: 25000 }).catch(e => err.push(String(e)));
const foto = n => p.screenshot({ path: `${sal}/${n}.png` });
const lleva = (s, seg, x = '') => p.evaluate(([s, seg, x]) => { const j = __juego, c = j.carrera; if (s !== null) { j.moto.coloca(s); c.sPrev = s; c.salida = 0; c.corre = true; const L = 2052; c.sig = [110, 345, 430, 600, 735, 815, 895, 985, 1085, 1160, 1240, 1435, 1525, 1645, 1750, 1850].findIndex(b => b > s); if (c.sig < 0) c.sig = 16; j.moto.vx = Math.sin(j.moto.yaw) * 26; j.moto.vz = Math.cos(j.moto.yaw) * 26; } j.piloto.trucos = x ? [x] : null; j.auto = 1; for (let i = 0; i < seg * 60; i++) { for (let k = 0; k < 2; k++) { j.piloto.paso(); j.paso(); } } }, [s, seg, x]);
const pinta = (n = 25) => p.evaluate(n => { for (let i = 0; i < n; i++) { window.__sinDibujo = i < n - 1; __juego.piloto.paso(); const c = { ...__juego.moto.ctl }; __juego.ctl.lee = q => { __juego.piloto.paso(); }; __juego.avanza(1 / 60); } }, n);
export { p, b, s, foto, lleva, pinta, err };
if (process.argv[1].endsWith('ver.mjs')) {
  await pinta(20); await foto('0-portada'); for (const v of ['como','opciones','tiempos','menu']) { await p.tap(`[data-ir=${v}]`); await foto('0-'+v); } await p.evaluate(() => __juego.ACC.entra()); await pinta(20); await foto('1-salida');
  for (const [n, s, seg, x, q] of [['2-recta', 30, 1.6, '', 30], ['3-boya', 385, .6, '', 30], ['4-rampa', 440, .9, '', 25], ['5-truco', 440, 1.6, 'der', 62], ['6-arco', 620, .5, '', 30], ['7-canal', 1090, .8, '', 40], ['8-curva', 1590, .7, '', 50], ['9-meta', 1900, .3, '', 30]]) { await lleva(s, seg, x); await pinta(q); await foto(n); }
  console.log(await p.evaluate(() => ({ ...__juego.r.info.render, ms: __juego.ms }))); console.log(err.length ? [...new Set(err)].join('\n') : 'sin errores'); await b.close(); s.close();
}
