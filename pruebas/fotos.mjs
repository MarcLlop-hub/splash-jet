// Las fotos del selector de circuitos: node pruebas/fotos.mjs [circuito…]  → fotos/<circuito>.jpg
const pide = process.argv.slice(2); process.argv[2] = '/tmp'; const { p, b, s } = await import('./ver.mjs');
// dónde está la moto (m) y la cámara respecto a ella: ángulo, distancia y altura
const T = { bruma: [585, .12, 15, 5.5], coliseo: [1330, .5, 30, 13], selva: [1150, .16, 16, 7], parque: [650, -.42, 30, 15], venecia: [572, .1, 17, 6.5] };
await p.setViewportSize({ width: 480, height: 270 }); await p.addStyleTag({ content: '#inicio,#marcador,nav,#zona{display:none!important}' });
for (const c of pide.length ? pide : Object.keys(T)) { await p.evaluate(([c, [m, a, D, h]]) => { const j = __juego; j.ponCircuito(c); j.moto.coloca(m); window.__cam = [a, D, h]; window.__sinDibujo = 1; for (let i = 0; i < 50; i++) j.avanza(1 / 60); window.__sinDibujo = 0; for (let i = 0; i < 3; i++) j.avanza(1 / 60); }, [c, T[c]]); await p.screenshot({ path: new URL(`../fotos/${c}.jpg`, import.meta.url).pathname, type: 'jpeg', quality: 78 }); }
await b.close(); s.close();
