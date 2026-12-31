// Racha, reto de hoy y de la semana, y garaje con flechas: node pruebas/retos.mjs [carpeta]
process.argv[2] ||= '/tmp'; process.env.NUEVO = 1;
const { Cartera } = await import('../js/cartera.js'), { retoDe, medallaDe } = await import('../js/retos.js');
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'bien' : 'MAL', n, x); };
{
  let d = new Date(2027, 0, 4, 20); // lunes
  const c = new Cartera(null, () => d), pasa = n => { d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 20); };
  c.corre(); ok('el primer día cuenta una sola vez', c.rachaViva === 1 && c.corre() === null && c.corridoHoy);
  pasa(1); ok('al día siguiente sigue viva', c.rachaViva === 1 && !c.corridoHoy); c.corre(); ok('dos días', c.rachaViva === 2);
  pasa(2); ok('un día sin correr se perdona', c.rachaViva === 2 && c.perdon); c.corre(); ok('y sigue sumando', c.rachaViva === 3 && !c.perdon);
  pasa(2); ok('el segundo de la misma semana no', c.rachaViva === 0); c.corre(); ok('vuelve a empezar', c.rachaViva === 1);
  pasa(1); c.corre(); pasa(2); ok('otra semana, otro perdón', c.perdon && c.rachaViva === 2); c.corre(); ok('tres días', c.rachaViva === 3);
  pasa(3); ok('tres días de hueco la pierden', c.rachaViva === 0); pasa(-10); ok('atrasar el reloj no suma', c.corre() === null);
  const e = new Cartera(null, () => d), g = [];
  for (let i = 0; i < 40; i++) { const r = e.corre(); if (r.gana || r.p) g.push([r.n, r.gana ? r.gana[1] : r.p]); pasa(1); }
  ok('un premio por semana: objeto, perlas, nave y nave; después, perlas', JSON.stringify(g) === '[[7,"arcoiris"],[14,3],[21,"tramuntana"],[28,"ostro"],[35,3]]' && e.p === 6 && e.esta('modelo', 'ostro'), JSON.stringify(g));
  const f = new Cartera({ c: 1e6, p: 1e4 }, () => d);
  ok('lo de la racha no se compra', !f.compra('modelo', 'ostro') && !f.compra('dibujo', 'arcoiris') && !f.esta('modelo', 'ostro'));
  e.renueva(); ok('guardar y leer', JSON.stringify(new Cartera(e.saca(), () => d).saca()) === JSON.stringify(e.saca()));
  { const w = (n, hoy) => { const q = new Cartera({ racha: { n, k: hoy ? '2027-03-10' : '2027-03-09', p: '' } }, () => new Date(2027, 2, 10, 12)), { s, d } = q.semanaRacha; return `${s}:${d}`; }; ok('semana y día', [w(0, 0), w(3, 1), w(7, 1), w(7, 0), w(8, 1), w(14, 1), w(35, 0)].join() === '1:0,1:3,1:7,2:0,2:1,2:7,6:0'); const v = new Cartera({ racha: { n: 9, k: '2027-03-09', p: '' } }, () => new Date(2027, 2, 10, 12)).corre(); ok('quien ya pasó del 7 lo recibe al correr', v.n === 10 && v.gana?.[1] === 'arcoiris' && !v.p); }
  ok('datos rotos', new Cartera({ racha: { n: 50, k: 'x' }, retos: { dia: 3 } }, () => d).rachaViva === 0);
  d = new Date(2027, 2, 27, 23, 30); const h = new Cartera(null, () => d); h.corre();
  d = new Date(2027, 2, 28, 0, 10); h.corre(); d = new Date(2027, 2, 29, 23, 50); h.corre(); ok('el cambio de hora no la rompe', h.rachaViva === 3);
}
{
  const cs = new Set(), ms = new Set(); let bien = true;
  for (let i = 0; i < 120; i++) { const r = retoDe('dia', '2027-1-' + i); cs.add(r.c); ms.add(r.mar); bien &&= r.t[1] > r.t[2] && r.t[2] > r.t[3]; }
  ok('salen todos los circuitos y mares', cs.size === 5 && ms.size === 4 && bien); ok('igual para todos', JSON.stringify(retoDe('dia', '2027-01-04')) === JSON.stringify(retoDe('dia', '2027-01-04')));
  let d = new Date(2027, 0, 4, 12); const c = new Cartera(null, () => d), r = c.reto('dia'), k = r.k;
  ok('medallas', medallaDe(r, r.t[3]) === 3 && medallaDe(r, r.t[1] + .1) === 0); ok('bronce paga 60', c.hazReto('dia', k, r.t[1]).c === 60);
  const o = c.hazReto('dia', k, r.t[3]); ok('mejorar a oro paga solo la diferencia', o.c === 100 && o.m === 3); const q = c.hazReto('dia', k, 500);
  ok('repetir no paga y no empeora', q.c === 0 && c.reto('dia').mio === r.t[3] && c.reto('dia').m === 3);
  const w = c.reto('semana'), v = c.hazReto('semana', w.k, 1); ok('oro de la semana da una perla', v.p === 1 && v.c === 500);
  d = new Date(2027, 0, 5, 1); ok('mañana hay otro y el viejo ya no cuenta', c.reto('dia').k !== k && c.reto('dia').m === 0 && c.hazReto('dia', k, 1) === null && c.reto('semana').m === 3);
}
const { p, b, s, foto, err } = await import('./ver.mjs'); const J = (f, a) => p.evaluate(f, a), T = q => p.textContent(q);
const av = n => J(n => { window.__sinDibujo = 1; for (let i = 0; i < n; i++) __juego.avanza(1 / 60); window.__sinDibujo = 0; __juego.avanza(1 / 60); }, n);
await p.tap('#hInv');
await J(() => { const h = new Date(); h.setDate(h.getDate() - 1); __juego.cartera.racha = { n: 6, k: `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`, p: '' }; });
await p.tap('#bRetos'); ok('dos retos con su cuenta atrás', (await p.$$('#reLista section')).length === 2 && /Queda/.test(await T('#reLista')));
const estado = () => J(async () => { const { A } = await import('./js/ajustes.js'); return JSON.stringify([A.olaAltura, A.olaPicada, localStorage.getItem('splashjet.mejor.v3')]); }), antes = await estado();
await p.tap('[data-reto=dia]'); await p.waitForFunction(() => __juego.desafio && !document.querySelector('.carga'), null, { timeout: 60000 });
await J(() => { __juego.piloto.trucos = ['der', 'izq']; __juego.ctl.lee = () => __juego.piloto.paso(); }); await av(600);
const e = await J(async () => { const { A, MARES } = await import('./js/ajustes.js'), d = __juego.desafio; return { c: d.c, m: d.mar, bien: A.olaAltura === MARES[d.mar].olaAltura && A.olaPicada === MARES[d.mar].olaPicada, f: __juego.carrera.dif != null }; });
ok('se corre con su mar y su sombra', e.bien && e.f, JSON.stringify(e)); await foto('d-reto');
const fin = () => J(() => { const j = __juego; window.__sinDibujo = 1; let n = 0; while (!j.fin && n++ < 9000) j.avanza(1 / 60); for (let i = 0; i < 120; i++) j.avanza(1 / 60); window.__sinDibujo = 0; j.avanza(1 / 60); return { x: j.fin?.reto, t: j.carrera.ultima, c: j.cartera.c, r: j.cartera.rachaViva, a: j.cartera.esta('dibujo', 'arcoiris') }; });
const r = await fin(); ok('acaba con medalla y premio', r.x && r.x.m > 0 && r.c === 300 + 40 + r.x.c, JSON.stringify(r));
ok('primera semana de racha: Arcoíris', r.r === 7 && r.a && /Arcoíris/.test(await T('#rPremio')), await T('#rPremio')); ok('resultado con las tres medallas y lo tuyo', (await p.$$('#rTabla li')).length === 4 && /Bronce|Plata|Oro/.test(await T('#rTit'))); await foto('d-fin'); await J(() => document.fullscreenElement && document.exitFullscreen()); await p.waitForTimeout(200); await p.setViewportSize({ width: 667, height: 320 }); await p.waitForTimeout(200); await foto('d-fin-chico'); ok('en el móvil pequeño cabe el botón', await J(() => document.querySelector('#rSigue').getBoundingClientRect().bottom <= 320 && document.querySelector('#rTit').getBoundingClientRect().top >= 0)); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(200);
await p.tap('#rSigue'); await av(300); ok('se puede repetir', await J(() => !!__juego.desafio && !__juego.fin)); const r2 = await fin();
ok('repetir solo paga lo que mejora', r2.r === 7 && r2.c === r.c + 40 + r2.x.c && (r2.x.m > r.x.m || r2.x.c === 0), JSON.stringify(r2.x)); await p.tap('[data-v=resultado] [data-acc=menu]');
ok('no toca tus récords ni tu mar', await estado() === antes && await J(() => !__juego.desafio)); await av(20); await foto('d-menu'); ok('la ficha enseña la racha', /7/.test(await T('#bRacha')));
await p.tap('#bRacha'); await foto('d-racha'); const ra = await T('#raLista'); ok('las naves de la racha siguen tapadas', ra.match(/Nave sorpresa/g)?.length === 2 && !/Tramuntana|Ostro/.test(ra));
// garaje: siete naves, dando la vuelta
await p.tap('[data-ir=taller]'); await av(90); const l = [await T('#compra b')]; for (let i = 0; i < 6; i++) { await p.tap('#nSig'); l.push(await T('#compra b')); }
ok('las flechas recorren las siete', new Set(l).size === 6 && l.filter(x => x === 'Nave sorpresa').length === 2, l.join(', ')); ok('la sorpresa va tapada', await J(() => __juego.modelo.cfg.modelo === 'lona'));
await p.tap('#bCompra'); ok('y lleva a la racha', await p.isVisible('#raLista') && await J(() => __juego.modelo.cfg.modelo === 'garbi')); await p.tap('[data-ir=taller]'); await p.tap('#nAnt'); await p.tap('#nSig'); ok('ida y vuelta', await T('#compra b') === 'Jetski Garbí' && !(await p.isVisible('#bCompra')));
await J(() => { __juego.cartera.da('modelo', 'ostro'); __juego.cartera.da('modelo', 'tramuntana'); }); await p.tap('#nAnt'); await av(60); ok('ganada, se pone', await J(() => __juego.taller.modelo === 'ostro' && __juego.modelo.cfg.modelo === 'ostro')); await foto('d-ostro');
await p.tap('#nAnt'); await av(60); await foto('d-tramuntana'); await p.tap('#tPes [data-p=ropa]'); ok('en las otras pestañas no hay flechas', !(await p.isVisible('#nAnt')) && !(await p.isVisible('#compra')));
ok('botón de prueba de la racha', await J(() => { __juego.ACC.panel(); const a = __juego.cartera.rachaViva; document.querySelector('#pRac').click(); return __juego.cartera.rachaViva === a + 1; }));
const q = err.filter(e => !/ReadPixels/.test(e)); ok('sin errores', !q.length, q[0] || ''); console.log(mal ? mal + ' MAL' : 'Todo bien'); await b.close(); s.close();
