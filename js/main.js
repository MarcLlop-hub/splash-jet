import * as THREE from 'three';
import { A, MARES } from './ajustes.js';
import { avanzaOlas, Estelas } from './agua.js';
import { linea, NL, LARGO, boyas, rampas, mod, relieve, mapa, usa, cual, CIRCUITOS, PLANO, cercano } from './circuito.js';
import { Moto, TURBO, TRUCOS, ORDEN, dificil } from './moto.js';
import { Carrera, HZ, marcaDe, mejorDe, ponMejor, usaCuenta } from './carrera.js';
import { red } from './red.js';
import { Cartera, PRUEBAS as DE_PRUEBA, PREMIO, PREMIO_RACHA, PERLAS_RACHA } from './cartera.js';
import { MEDALLA, PREMIO_RETO, ritmo } from './retos.js';
import { hazPlataforma } from './plataforma.js';
import { Partida } from './partida.js';
import { Piloto } from './piloto.js';
import { CASA } from './casa.js';
import { CASA2 } from './casa2.js';
import { CASA3 } from './casa3.js';
import { CASA4 } from './casa4.js';
import { CASA5 } from './casa5.js';
import { haceEscena, texRuido, SOL } from './escena.js';
import { Post } from './post.js';
import { NIV, Nitidez } from './nitidez.js';
import { Mar } from './mar.js';
import { ModeloMoto } from './modelo.js';
import * as Taller from './taller.js';
import { Rivales, VUELTAS, NIVELES, PUNTOS, PRUEBAS, choca } from './rivales.js';
import { Agua } from './efectos.js';
import { Controles } from './controles.js';
import { Sonido } from './sonido.js';
import { carga, guarda, hazPanel, arrastra } from './panel.js';

const $ = s => document.querySelector(s), raiz = $('#juego'), DT = 1 / 120;
carga();
// ---------- pantalla de carga: cada paso de verdad mueve la barra ----------
const CONSEJOS = ['Haz un truco en el aire y saldrás con impulso.', 'La baliza roja se pasa por su derecha. La amarilla, por su izquierda.', 'Pulgar izquierdo hacia arriba en la rampa: saltas más.', 'Inclínate hacia atrás al caer y perderás menos velocidad.', 'Acaba el truco antes de tocar el agua: si caes torcida, te frena en seco.', 'Repite el mismo gesto en el aire y harás la versión difícil.', 'Cuanto más difícil es el truco, más fuerte es el impulso.', 'En los peraltes puedes subirte a la pared sin soltar gas.'];
const consejo = () => { $('#cargaC').textContent = CONSEJOS[Math.random() * CONSEJOS.length | 0]; }, respira = () => new Promise(f => { let y = 0; const g = () => { if (!y) { y = 1; f(); } }; requestAnimationFrame(() => setTimeout(g, 0)); setTimeout(g, 80); });
const avance = (p, que) => { $('#cargaB').style.transform = `scaleX(${p})`; if (que) $('#cargaP').textContent = que; return respira(); }, espera = s => window.__fijo ? 0 : new Promise(f => setTimeout(f, s * 1000)); const tIni = performance.now();
consejo(); await avance(.32, 'Pintando los rótulos');
// los rótulos se pintan en lienzos: hay que tener la letra cargada antes
try { await Promise.race([document.fonts.load('italic 700 50px "Barlow Condensed"', 'SPLASH JET'), new Promise(f => setTimeout(f, 2500))]); } catch {}
await avance(.4, 'Encendiendo motores');
const r = new THREE.WebGLRenderer({ canvas: $('#v'), antialias: false, powerPreference: 'high-performance' });
r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 2, .25, 2400);
const U = { sol: { value: SOL }, t: { value: 0 }, ruido: { value: texRuido() } };
await avance(.5, `Levantando ${CIRCUITOS[cual]}`);
const PORT = { bruma: 40, coliseo: 975, selva: 1330, parque: 420, venecia: 530 }, AGUAS = { coliseo: 1, selva: 2, parque: 1.3, venecia: 3 }, mundos = {}; let mundo = mundos[cual] = haceEscena(escena, U, r); U.luzm.value = mundo.luz; const post = new Post(r, U); let foco = null;
{ // luz de ambiente sacada del propio cielo
  const p = new THREE.PMREMGenerator(r), e = new THREE.Scene(), c = mundo.cielo.clone(); e.add(c); escena.environment = p.fromScene(e, 0, .1, 10).texture; escena.environmentIntensity = .75;
  const s = new THREE.DirectionalLight(0xfff0dc, 3.2); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 60 }); s.shadow.bias = -.0015; s.shadow.normalBias = .02; s.shadow.radius = 3; foco = s; escena.add(s, s.target, new THREE.HemisphereLight(0xbfdcf5, 0x6a7a70, 1.1));
}
await avance(.68, 'Llenando de agua');
const estelas = new Estelas(), mar = new Mar(r, escena, U, estelas), moto = new Moto(estelas), CASAS = { bruma: CASA, coliseo: CASA2, selva: CASA3, parque: CASA4, venecia: CASA5 }, carrera = new Carrera(moto, CASAS[cual], cual), piloto = new Piloto(moto, { trucos: ['der', 'arr', 'aba', 'izq'] });
await avance(.78, 'Sacando las motos del garaje');
const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, taller = Taller.lee(), cartera = new Cartera(guardado('splashjet.cartera'));
if (!guardado('splashjet.cartera')) { if (guardado('splashjet.taller')) for (const k in taller) cartera.da(k, taller[k]); } // quien ya jugaba conserva lo que llevaba puesto
cartera.depura(taller, Taller.BASE);
const modelo = new ModeloMoto(false, taller), fant = new ModeloMoto(true), agua = new Agua(escena, U), rivales = new Rivales(estelas, c => new ModeloMoto(false, c, true).ligera()); let modo = 'crono', fin = null, gp = null, desafio = null, marAntes = null; mar.canales(mundo.grupo, mundo.aguas, AGUAS[cual]); carrera.cambia(cual, CASAS[cual]); escena.add(modelo.g, fant.g); fant.g.visible = false; const plata = hazPlataforma(mar.u); escena.add(plata);
let liebre = null; // moto de prueba
const son = new Sonido(); let portada = true, pausa = false, vistaPrev = null, panel = null, auto = true, t = 0;

// ---------- pantalla ----------
const NIVC = { auto: 1, fluido: 4, alto: 0 }; let calidad = 'auto'; try { calidad = localStorage.getItem('splashjet.calidad') || 'auto'; } catch {} if (!(calidad in NIVC)) calidad = 'auto'; let niv = NIVC[calidad]; const nit = new Nitidez(niv); let W = 1, H = 1, Z = 1;
const ctl = new Controles(raiz, { truco: id => { if (!portada && !(panel && auto)) moto.pideTruco(id); }, accion: k => ACC[k] && ACC[k]() });
function mide() {
  const v = innerHeight > innerWidth && (navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches); ctl.vertical = v; raiz.classList.toggle('girado', v); W = v ? innerHeight : innerWidth; H = v ? innerWidth : innerHeight; Z = Math.max(.88, Math.min(1.9, W / 844, H / 390)); if (Math.abs(Z - 1) < .03) Z = 1; raiz.style.setProperty('--z', Z); raiz.classList.toggle('bajo', H / Z < 385);
  raiz.style.cssText = (v ? `width:${W}px;height:${H}px;transform:translateX(${innerWidth}px) rotate(90deg);` : '') + `--z:${Z}`; aplica();
}
function aplica() { r.setPixelRatio(Math.min(devicePixelRatio || 1, NIV[niv])); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); r.getDrawingBufferSize(mar.u.res.value); post.mide(mar.u.res.value.x, mar.u.res.value.y, niv, r.getPixelRatio() / (devicePixelRatio || 1)); const q = niv > 3 ? .3 : niv > 1 ? .28 : niv ? .27 : .26; mar.rt.setSize(Math.max(64, mar.u.res.value.x * q | 0), Math.max(32, mar.u.res.value.y * q | 0)); }
addEventListener('resize', () => { mide(); if (pausa) dibuja(); }); mide(); if (navigator.maxTouchPoints > 0) raiz.classList.add('tactil');

// ---------- mensajes y marcador ----------
const msg = $('#mensaje'); let tMsg = 0, tInd = 0;
const di = (h, c = '', s = 1.4) => { msg.innerHTML = h; msg.className = 've ' + c; tMsg = s; };
const mm = x => { const d = Math.floor(x * 10 + 1e-6), s = d / 10; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')},${d % 10}`; };
const mc = x => { const c = Math.round(x * 100); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };
const ind = $('#indice'), pulso = c => { ind.classList.remove('sube', 'baja'); ind.classList.add(c); tInd = .5; };
// lo que pasa en carrera cuenta para las misiones y da monedas. Con el piloto automático, no
const suma = (que, n) => { const l = cartera.suma(que, n); if (l.length) cumplidas.push(...l); }, cumplidas = [];
function cuenta(a) {
  if (panel || carrera.anula) return; const t = a.tipo; if (t === 'boya') suma('boya'); if (t === 'trucoHecho') { suma('truco'); if (a.truco.id === 'aba') suma('aba'); }
  if (t === 'vuelta' && !a.anula) { suma('vuelta'); suma('en-' + cual); if (!a.fallos) suma('limpia'); if (a.record && a.ant) suma('record'); }
}
// apunta el premio de la carrera que acaba: total y por qué
function premia(c, por, p = 0) { cartera.c += c; cartera.p += p; const x = fin.premio ||= { c: 0, p: 0, por: [] }; x.c += c; x.p += p; if (por) x.por.push(por); guardaTodo(); }
function rachaDeHoy() { if (panel || carrera.anula) return; const x = cartera.corre(); if (!x) return; (fin.premio ||= { c: 0, p: 0, por: [] }).racha = x; if (x.p) fin.premio.p += x.p; guardaTodo(); }
function avisa(a) {
  cuenta(a);
  if (a.tipo === 'cuenta') { di(a.n, 'gr', .9); son.nota([440], .14); }
  if (a.tipo === 'ya') { di('¡Ya!', 'gr', .8); son.nota([880], .3); }
  if (a.tipo === 'boya') { pulso('sube'); son.nota([660, 990], .07); }
  if (a.tipo === 'fallo') { pulso('baja'); son.nota([220, 150], .14, 'sawtooth', .16); di(`Boya fallada<small>${a.b.c === 'r' ? 'La roja se pasa por su derecha' : 'La amarilla se pasa por su izquierda'}${a.cala ? '. Motor calado' : ''}</small>`, 'mal', 1.8); }
  if (a.tipo === 'trucoHecho') { pulso('sube'); son.nota([523, 659, 784], .07); di(`${a.truco.nombre}<small>+${a.p} de rendimiento · ${['Impulso', 'Buen impulso', 'Gran impulso', '¡Impulso enorme!'][a.truco.imp > 2.5 ? 3 : a.truco.imp > 1.6 ? 2 : a.truco.imp > 1.2 ? 1 : 0]}</small>`, 'oro'); }
  if (a.tipo === 'trucoCorto') { if (a.p) { pulso('sube'); son.nota([523, 587], .07); } if (a.mal) { pulso('baja'); son.nota([196, 130], .16, 'sawtooth', .14); } di(a.mal ? `¡Mala caída!<small>${a.truco.nombre} sin acabar: pierdes velocidad</small>` : `${a.truco.nombre} por los pelos<small>+${a.p} de rendimiento, sin impulso</small>`, a.mal ? 'mal' : 'oro', 1.5); }
  if (a.tipo === 'scrub') { son.nota([392, 587], .06); di('¡Tumbada!<small>Vuelo bajo y rápido. Endereza antes de caer</small>', 'oro', 1.1); }
  if (a.tipo === 'precarga') { son.nota([330, 660], .06); di('¡Precarga!<small>Salto más alto</small>', 'oro', 1.1); }
  if (a.tipo === 'caida') { pulso('baja'); di(`Al agua<small>${'Golpe demasiado fuerte'}</small>`, 'mal', 1.8); }
  if (a.tipo === 'vuelta' && modo !== 'crono') { if (carrera.vueltaN > VUELTAS) return acaba(); son.nota([523, 659], .1); di(`${carrera.vueltaN === VUELTAS ? 'Última vuelta' : `Vuelta ${carrera.vueltaN}`}<small>${mc(a.t)}</small>`, 'oro', 2.2); return; }
  if (a.tipo === 'vuelta' && !panel) return acabaCrono(a);
  if (a.tipo === 'vuelta') { son.nota(a.record ? [523, 659, 784, 1046] : [523, 523], .1); di(`${mc(a.t)}<small>${a.anula ? 'Vuelta con piloto automático: no cuenta' : a.record ? (a.ant ? `Récord, ${(a.ant - a.t).toFixed(2).replace('.', ',')} s menos` : 'Tu primera marca. Ya corres contra tu fantasma') : `A ${(a.t - carrera.mejor.t).toFixed(2).replace('.', ',')} s de tu mejor vuelta`} · boyas ${a.aciertos} de ${boyas.length}</small>`, a.record ? 'oro' : '', 3.6); }
}
// plano del circuito
const pl = $('#plano'), pc = pl.getContext('2d'), fondo = document.createElement('canvas'); fondo.width = fondo.height = 220; const PX = x => 110 + (x - PLANO[cual][0]) * PLANO[cual][2], PZ = z => 110 + (z - PLANO[cual][1]) * PLANO[cual][2];
function dibujaPlano() { const k = fondo.getContext('2d'); k.clearRect(0, 0, 220, 220); k.lineJoin = 'round'; for (const [w, c] of [[13, '#04141c99'], [6, '#f6f3ea']]) { k.lineWidth = w; k.strokeStyle = c; k.beginPath(); linea.forEach((p, i) => i ? k.lineTo(PX(p.x), PZ(p.z)) : k.moveTo(PX(p.x), PZ(p.z))); k.closePath(); k.stroke(); } k.fillStyle = '#ff5a2b'; for (const p of rampas) k.fillRect(PX(p.x) - 4, PZ(p.z) - 4, 8, 8);
}
dibujaPlano();
// cambia de circuito sin recargar: el mundo nuevo se levanta la primera vez y luego se guarda
function ponCircuito(id) {
  if (id === cual || !CIRCUITOS[id]) return; const de = cual; usa(id); try { mundos[id] ||= haceEscena(escena, U, r); } catch (e) { usa(de); throw e; }
  const viejo = mundo; mundo.grupo.visible = false; mundo = mundos[id]; mundo.grupo.visible = true; U.luzm.value = mundo.luz; mar.mapea(); mar.canales(mundo.grupo, mundo.aguas, AGUAS[cual]); noRef = refl(); try { localStorage.setItem('splashjet.circuito', id); } catch {}
  carrera.cambia(id, CASAS[id]); carrera.avisos.length = 0; estelas.limpia(); fuera = null; camY = null; if (liebre) ponLiebre(false); moto.coloca(PORT[cual]); copia(antes, moto); dibujaPlano();
  // el circuito que se quita suelta la memoria de la tarjeta gráfica; si vuelve, se sube otra vez sola
  viejo.grupo.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) for (const k of ['map', 'normalMap', 'roughnessMap']) m[k]?.dispose?.(); });
}
// prepara los materiales sin congelar la pantalla y dibuja un fotograma a escondidas: al abrirse el telón ya está todo
async function calienta() { r.setRenderTarget(post.rt); const l = r.extensions.has('KHR_parallel_shader_compile') ? r.compileAsync(escena, cam).catch(() => {}) : r.compile(escena, cam); r.setRenderTarget(null); await Promise.race([l, new Promise(f => setTimeout(f, 5000))]); avanza(1 / 60); }
let eligiendo = 0;
async function eligeCircuito(id, luego) {
  if (id === cual) return luego?.(); if (eligiendo) return; eligiendo = 1; const t0 = performance.now(), b = $('#cargaB'), era = pausa; b.style.transition = 'none'; $('#cargaT').textContent = CIRCUITOS[id]; $('#cargaM').setAttribute('d', ''); consejo(); raiz.classList.add('carga'); await avance(.06, 'Recogiendo las boyas'); b.style.transition = '';
  try { await avance(.3, `Levantando ${CIRCUITOS[id]}`); ponCircuito(id); $('#cargaM').setAttribute('d', linea.map((p, i) => `${i ? 'L' : 'M'}${PX(p.x).toFixed(1)} ${PZ(p.z).toFixed(1)}`).join('') + 'Z'); await avance(.75, 'Llenando de agua'); pausa = false; await calienta(); await avance(1, 'Listo'); await espera(Math.max(.25, 1.1 - (performance.now() - t0) / 1000)); }
  finally { pausa = era; eligiendo = 0; ult = performance.now(); portadaA(raiz.dataset.vista); } luego?.(); raiz.classList.remove('carga');
}
const pone = (() => { const m = new Map(); return (id, v) => { if (m.get(id) !== v) { m.set(id, v); $(id).textContent = v; } }; })();
const gu = $('#guia'), gb = gu.querySelector('b'), vp = new THREE.Vector3(); let tH = 0;
function marcador(dt, fg) {
  if ((tMsg -= dt) <= 0) msg.classList.remove('ve'); if ((tInd -= dt) <= 0) ind.classList.remove('sube', 'baja');
  // guía sobre la siguiente boya
  const b = boyas[carrera.sig] || (carrera.sig >= boyas.length ? null : boyas[0]);
  if (!b || portada) gu.style.display = 'none'; else {
    const d = Math.hypot(b.x - moto.x, b.z - moto.z); vp.set(b.x, b.n + 9.5, b.z).project(cam); let x = vp.x, y = vp.y; if (vp.z > 1) { x = x > 0 ? -1 : 1; y = .1; } // detrás de la cámara
    if (d > 260 || (d < 42 && vp.z < 1 && Math.abs(vp.x) < .8)) gu.style.display = 'none'; else { gu.style.display = ''; gu.className = b.c; x = Math.max(-.62, Math.min(.72, x)); y = Math.max(.38, Math.min(.5, y + .06)); gu.style.transform = `translate(${((x * .5 + .5) * W).toFixed(1)}px,${((-y * .5 + .5) * H).toFixed(1)}px)`; const z = Math.round(d / 5) * 5 + ' m'; if (gb.textContent !== z) gb.textContent = z; }
  }
  if ((tH -= dt) > 0) return; tH = .06;
  pone('#vuelta', carrera.vueltaN ? (desafio ? (desafio.tipo === 'dia' ? 'Reto de hoy' : 'Reto semanal') : modo === 'crono' ? 'Contrarreloj' : `Vuelta ${carrera.vueltaN} de ${VUELTAS}`) : 'Salida'); pone('#crono', mm(carrera.t)); pone('#mejorE', carrera.reto ? carrera.reto.nombre : carrera.propio ? 'Tu mejor' : 'A batir'); pone('#mejor', carrera.contra ? mc(carrera.contra.t) : '–'); const di_ = carrera.corre && carrera.t > 2 ? carrera.dif : null; pone('#dif', di_ == null ? '' : (di_ >= 0 ? '+' : '−') + Math.abs(di_).toFixed(1).replace('.', ',')); $('#dif').className = di_ < 0 ? 'bien' : 'mal';
  $('#vel b').textContent = Math.round(Math.hypot(moto.vel, moto.enAire ? moto.vy : 0) * 3.6); $('#arco').style.strokeDasharray = `${moto.medidor * .75} 100`; const tb = moto.turbo > 0 && !(moto.caido > 0); ind.classList.toggle('turbo', tb); if (tb) $('#turbo').style.strokeDasharray = `${moto.turbo / TURBO * 100} 100`; const tr = moto.truco; $('#esfera').style.background = tr ? `conic-gradient(#ff3a24 ${tr && moto.tTruco / tr.t * 360}deg,#dfe6e8 0)` : ''; ind.classList.toggle('entruco', !!tr); if (tr) pone('#trucoT', tr.nombre); const cal = moto.calado > 0; ind.classList.toggle('calado', cal); pone('#medT', cal ? 'Motor calado' : tb ? 'Impulso' : 'Rendimiento'); { const h = tr && dificil(tr.id), q = !!(h && moto.tTruco < .8 && moto.vuelo > .5); raiz.classList.toggle('repite', q); if (q) pone('#gas .rep', `¿${TRUCOS[h].nombre}?`); } raiz.classList.toggle('aire', moto.enAire && moto.aire > .12 && moto.vuelo > .55 && !moto.truco && moto.caido <= 0);
  pc.clearRect(0, 0, 220, 220); pc.drawImage(fondo, 0, 0); const pt = (x, z, c, q) => { pc.fillStyle = '#04141c'; pc.beginPath(); pc.arc(PX(x), PZ(z), q + 3, 0, 7); pc.fill(); pc.fillStyle = c; pc.beginPath(); pc.arc(PX(x), PZ(z), q, 0, 7); pc.fill(); }; if (b) pt(b.x, b.z, b.c === 'r' ? '#ff2a20' : '#ffc400', 5); if (fg) pt(fg[0], fg[2], '#6fe0ff', 6); if (rivales.activo) { for (const q of rivales.l) pt(q.m.x, q.m.z, q.cfg.c1, 6); if ((tPue -= dt) <= 0) { tPue = .4; pone('#puesto', `${fin ? fin.pos : rivales.puesto()}.º`); } } pt(moto.x, moto.z, '#ffffff', 9);
}

// ---------- acciones ----------
const ACC = {
  entra(m = 'crono') { if (!portada || $('#entra').disabled) return; modo = m; son.arranca(); son.calla(son.mudo); portada = false; raiz.classList.remove('portada'); portadaA('menu'); ACC.reinicia(); if (ctl.tactil || navigator.maxTouchPoints > 0) { const e = document.documentElement; try { e.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch {} } },
  reinicia() { if (portada) return; if (pausa) ACC.pausa(false); fin = null; raiz.classList.remove('fin', 'pausa'); portadaA('menu'); carrera.reinicia(); prepara(); copia(antes, moto); estelas.limpia(); fuera = null; piloto.nt = 0; di('3', 'gr', .9); son.nota([440], .14); camY = null; if (liebre) ponLiebre(true); },
  pausa(v = !pausa) { if (portada || fin) return; if (v && panel) ACC.panel(); pausa = v; ctl.dedos([]); ctl.te.clear(); raiz.classList.toggle('pausa', v); if (v) { son.motor(moto, false); portadaA('pausa'); dibuja(); } else { ult = performance.now(); portadaA('menu'); } },
  menu() { gota = 0; pausa = false; fin = null; gp = null; modo = 'crono'; carrera.reto = null; desafio = null; prepara(); raiz.classList.remove('fin'); portada = true; raiz.classList.remove('pausa'); raiz.classList.add('portada'); son.motor(moto, false); carrera.reinicia(); carrera.avisos.length = 0; estelas.limpia(); fuera = null; camY = null; tMsg = 0; moto.coloca(PORT[cual]); copia(antes, moto); ult = performance.now(); portadaA('menu'); },
  recoloca() { if (!portada && !fin) moto.recoloca(); },
  panel() { const p = $('#panel'); if (panel) { p.hidden = true; panel = null; raiz.classList.remove('conpanel'); if (!portada) di('Sigues tú', '', 1); return; } p.hidden = false; raiz.classList.add('conpanel'); panel = hazPanel(p, { cierra: ACC.panel, auto: v => { auto = v; }, liebre: ponLiebre, olvida: () => carrera.olvida(), prueba: DE_PRUEBA, racha: () => { const h = new Date(); h.setDate(h.getDate() - 1); cartera.racha.k = cartera.racha.k && `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; const x = cartera.corre(); guardaTodo(); pintaFichas(); return `Racha: ${cartera.rachaViva} días.${x?.gana ? ` Ganas ${nombreDe(...x.gana)}.` : ''}`; }, monedas: () => { cartera.c += 5000; cartera.p += 100; guardaTodo(); } }); p.querySelector('#pAuto').checked = auto; p.querySelector('#pLiebre').checked = !!liebre; },
  sonido() { son.calla(!son.mudo); raiz.classList.toggle('mudo', son.mudo); },
};
raiz.classList.toggle('mudo', son.mudo); arrastra($('#panel'), () => ctl.vertical); arrastra($('#tabla'), () => ctl.vertical); for (const l of ['#mLista', '#raLista', '#reLista', '#pLista', '#ayu', '.lope']) arrastra($(l), () => ctl.vertical); deslizaX($('#tLista'), '.filas, .ops1');
$('#bPanel').onclick = ACC.panel; $('#bPausa').onclick = () => ACC.pausa();
// con el móvil en vertical el juego va girado y el deslizamiento del sistema va cruzado: se mueve a mano
function deslizaX(caja, cual) { let y = null, mov = 0, c = null; caja.addEventListener('wheel', e => { const q = e.target.closest(cual); if (q && !e.shiftKey) q.scrollLeft += e.deltaY; }, { passive: true }); caja.addEventListener('touchstart', e => { mov = 0; c = e.target.closest(cual); if (!c) { y = null; return; } y = ctl.vertical ? e.touches[0].clientY : null; }, { passive: true }); caja.addEventListener('touchmove', e => { if (y === null) return; const q = e.touches[0].clientY; c.scrollLeft -= (q - y) / Z; mov += Math.abs(q - y); y = q; }, { passive: true });
  caja.addEventListener('touchend', e => { if (y !== null && mov < 9 && e.cancelable) { e.preventDefault(); e.target.closest('button')?.click(); } }, { passive: false }); } // toque sin arrastre: cuenta siempre, aunque venga pegado a un deslizamiento
const pantalla = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); } catch {} };
// ---------- menú: una sola capa con varias vistas ----------
function portadaA(v) {
  for (const s of document.querySelectorAll('#inicio [data-v]')) s.hidden = s.dataset.v !== v; raiz.dataset.vista = v; quitaPrueba(); pintaSaldo(); if (v === 'misiones') pintaMis(); if (v === 'perlas') pintaPer(); if (v === 'racha') pintaRacha(); if (v === 'retos') pintaRetos(); if (v === 'menu') pintaFichas(); for (const b of ['#nAnt', '#nSig']) $(b).hidden = true; if (v === 'hola') pintaHola();
  if (v === 'menu') { for (const [i, c] of [['#fCro', cual], ['#fCar', 'parque'], ['#fGp', 'venecia']]) $(i).src = FOTOS[c]; $('#marca').textContent = CIRCUITOS[cual]; elegido = cual; $('#ficha b').textContent = taller.num; $('#ficha span').textContent = taller.nick || 'Tu nick'; }
  if (v === 'tiempos') { verC = elegido; avisoR = ''; pintaTiempos(); } if (v === 'crono' || v === 'carrera' || v === 'gp') pintaCar(v); if (v === 'menu') { const n = Object.values(trofeos).filter(Boolean).length; $('#eCar').textContent = `Nivel ${NIVELES[sel.nivel]}`; $('#eGp').textContent = n ? `${n} de 3 trofeos` : 'Gana tu primer trofeo'; }
  for (const b of document.querySelectorAll('#rail button, #bOp')) b.setAttribute('aria-current', b.dataset.ir === (['crono', 'carrera', 'gp', 'racha', 'retos'].includes(v) ? 'menu' : v));
  if (v === 'opciones') pintaOp(); if (v === 'taller') { if (pes === 'nick' || pes === 'trofeos') pes = 'moto'; aPes(pes); giroT = 0; }
}
let elegido = cual, pes = 'moto'; const fil = {}, pintaT = () => { const l = $('#tLista'), xs = ['.filas', '.ops1'].map(q => l.querySelector(q)?.scrollLeft || 0), de = l.dataset.d; if (pes === 'trofeos') l.innerHTML = `<div class="tros">${Object.entries(NIVELES).map(([k, n]) => `<div class="${trofeos[k] ? 'si' : ''} ${k}"><svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H3.500c0 4 1.500 5.500 4 5.500M17 5h3.500c0 4-1.500 5.500-4 5.500M12 14v4M8 21h8M9.500 18h5V21"/></svg><b>${n}</b><span>${trofeos[k] ? (trofeos[k] > 1 ? `Ganado ${trofeos[k]} veces` : 'Ganado') : 'Por ganar'}</span></div>`).join('')}</div>`; else Taller.pintaTaller(l, pes, { ...taller, ...prueba }, (k, x) => cartera.precio(k, x), fil[pes]); l.dataset.d = pes + (fil[pes] || ''); ['.filas', '.ops1'].forEach((q, i) => { const e = l.querySelector(q); if (e && de?.startsWith(pes) && (!i || de === l.dataset.d)) e.scrollLeft = xs[i]; else if (e) { const b = e.querySelector('[aria-pressed=true],[aria-selected=true]'); if (b) e.scrollLeft = b.offsetLeft - e.clientWidth / 2; } }); for (const b of document.querySelectorAll('#tPes button')) b.setAttribute('aria-pressed', b.dataset.p === pes); placaNave(); };
// probar algo que aún no es tuyo: se ve puesto, con su precio, y no se queda hasta comprarlo
const NUM = Taller.NUM; let prueba = null; const quitaPrueba = () => { if (prueba) { prueba = null; modelo.viste(taller); } $('#compra').hidden = true; }, nombreDe = (k, v) => [...Taller.FILAS.moto, ...Taller.FILAS.piloto].find(d => d[0] === k)[3][v];
const NAVES = Object.keys(Taller.FILAS.moto[0][3]), naveVista = () => prueba?.modelo || taller.modelo, seca = (k, v) => k === 'modelo' && cartera.precio(k, v)?.[0] === 'r'; // las de la racha salen tapadas
function pasaNave(d) { const m = NAVES[(NAVES.indexOf(naveVista()) + d + NAVES.length) % NAVES.length]; quitaPrueba(); if (cartera.precio('modelo', m)) pruebaT('modelo', m); else { Taller.cambia(taller, 'modelo', m); visteT(); } tocaT = 1.5; }
// con la pestaña Moto: nombre de la nave que se ve y cuántas hay
function placaNave() { const ver = pes === 'moto' && enTaller(); for (const b of ['#nAnt', '#nSig']) $(b).hidden = !ver; if (!ver || (prueba && !prueba.modelo)) return; if (!prueba) { $('#compra b').textContent = nombreDe('modelo', taller.modelo); $('#compra span').textContent = `Nave ${NAVES.indexOf(taller.modelo) + 1} de ${NAVES.length}`; $('#bCompra').hidden = true; $('#compra').className = 'mia'; $('#compra').hidden = false; } }
const barra = k => `<i class="bar"><i style="width:${Math.min(100, k * 100)}%"></i></i>`;
function pruebaRacha(k, v, n) { const h = cartera.rachaViva; $('#compra b').textContent = seca(k, v) ? 'Nave sorpresa' : nombreDe(k, v); $('#compra span').innerHTML = `${h} de ${n} días${barra(h / n)}`; $('#bCompra').textContent = 'Ver mi racha'; $('#bCompra').classList.remove('pri'); }
function pruebaT(k, v) { prueba = { [k]: v }; modelo.viste({ ...taller, ...prueba, ...(seca(k, v) ? { modelo: 'lona' } : {}) }); $('#compra').className = ''; $('#bCompra').hidden = false; if (cartera.precio(k, v)[0] === 'r') { pruebaRacha(k, v, cartera.precio(k, v)[1]); $('#compra').hidden = false; tocaT = 3; return pintaT(); } const [m, n] = cartera.precio(k, v), falta = n - cartera[m]; $('#compra b').textContent = nombreDe(k, v); $('#compra span').innerHTML = falta > 0 ? `Te faltan ${Taller.ico(m)}${NUM(falta)}${barra(cartera[m] / n)}` : 'Así te quedaría'; $('#bCompra').innerHTML = falta > 0 ? 'Conseguir' : `Comprar ${Taller.ico(m)}${NUM(n)}`; $('#bCompra').classList.toggle('pri', falta <= 0); $('#compra').hidden = false; tocaT = 3; pintaT(); }
function compraT() { const [k, v] = Object.entries(prueba)[0], [m] = cartera.precio(k, v); if (!cartera.compra(k, v)) return portadaA(m === 'r' ? 'racha' : m === 'c' ? 'misiones' : 'perlas'); Taller.cambia(taller, k, v); prueba = null; $('#compra').hidden = true; son.nota([523, 659, 784, 1046], .09); visteT(); pintaSaldo(); }
const visteT = () => { Taller.guarda(taller); modelo.viste(taller); guardaTodo(); pintaT(); };
// ---------- monedas y misiones ----------
function pintaSaldo() { $('#saldo').innerHTML = `<span>${Taller.ico('c')}${NUM(cartera.c)}</span><span>${Taller.ico('p')}${NUM(cartera.p)}</span>`; const n = cartera.porCobrar; $('#nMis').hidden = !n; $('#nMis').textContent = n; }
function pintaMis() {
  if (cartera.renueva()) guardaTodo(); const pre = (c, p) => `${c ? Taller.ico('c') + c : ''}${p ? ' ' + Taller.ico('p') + p : ''}`, l = $('#mLista');
  l.innerHTML = [['dia', 'Hoy'], ['semana', 'Esta semana']].map(([t, n]) => `<section><h3>${n}<small>${cartera.queda(t)}</small></h3>${cartera.misiones(t).map(m => `<div class="mi${m.ya ? ' ya' : ''}"><p>${m.tx}</p><div class="ba"><i style="width:${m.n / m.de * 100}%"></i><b>${m.n} de ${m.de}</b></div>${m.ya ? '<em>Cobrada</em>' : `<button data-cobra="${t}" data-m="${m.id}" ${m.hecha ? 'class="pri"' : 'disabled'} aria-label="Cobrar">${pre(m.c, m.p)}</button>`}</div>`).join('')}${t === 'dia' ? `<div class="mi ex${cartera.dia.ya ? ' ya' : ''}"><p>Completa las tres de hoy</p>${cartera.dia.ya ? '<em>Cobrada</em>' : `<button data-cobra="dia" data-m="todas" ${cartera.diaListo ? 'class="pri"' : 'disabled'} aria-label="Cobrar">${pre(0, PREMIO.dia)}</button>`}</div>` : ''}</section>`).join('');
}
function pintaFichas() { const n = cartera.rachaViva, r = cartera.reto('dia'); $('#bRacha').innerHTML = `${Taller.ico('r')}<b>${n}</b>`; $('#bRacha').setAttribute('aria-label', `Racha de ${n} días`); $('#bRacha').classList.toggle('hoy', cartera.corridoHoy); $('#bRetos').innerHTML = `<b>Reto de hoy</b><span>${CIRCUITOS[r.c]}</span>${r.m ? `<i class="med m${r.m}" aria-label="${MEDALLA[r.m]}"></i>` : ''}`; }
const LONA = '<svg class="lona" viewBox="0 0 120 60" aria-hidden="true"><path d="M6 54C10 34 22 30 34 14c6-8 22-8 28 0 10 13 38 16 50 40-8 4-14-1-21 2s-14-2-21 1-15-2-22 0-14-3-21-1-14 0-21-2z" fill="#1c5f7d" stroke="#0c3a4d" stroke-width="2"/><path d="M34 16c-6 14-8 26-7 38M48 9c-3 16-4 30-3 46M62 15c4 14 6 26 6 40M80 27c5 9 8 18 9 28" stroke="#0f4560" stroke-width="3"/></svg>', ARCO = '<i class="arco" aria-hidden="true"></i>';
function pintaRacha() {
  const n = cartera.rachaViva, hoy = cartera.corridoHoy, f = (d, [k, v]) => { const t = cartera.suya(k, v), fa = d - n; return `<div class="rp${t ? ' si' : ''}"><small>Día ${d}</small><b>${t || d === 10 ? nombreDe(k, v) : 'Nave sorpresa'}</b><span>${t ? 'Es tuyo' : fa === 1 ? 'Te falta 1 día' : `Te faltan ${fa} días`}</span>${k === 'dibujo' ? ARCO : t ? '' : LONA}</div>`; };
  $('#raLista').innerHTML = `<p class="rn"><b>${Taller.ico('r')}${n}</b><span><strong>${n === 1 ? 'día seguido' : 'días seguidos'}</strong>${hoy ? 'Hoy ya cuenta. Vuelve mañana.' : n ? 'Corre hoy para no perderla.' : 'Acaba una carrera hoy y empieza tu racha.'}</span></p><div class="rb" role="img" aria-label="${n} días">${Array.from({ length: 30 }, (_, i) => `<i class="${i < n ? 'si' : ''}${(i + 1) % 10 ? '' : ' gr'}">${(i + 1) % 10 ? '' : i + 1}</i>`).join('')}</div><div class="rps">${Object.entries(PREMIO_RACHA).map(([d, q]) => f(+d, q)).join('')}</div><p>Una carrera al día basta. Si fallas un día te lo perdonamos, uno por semana${cartera.perdon ? '' : ' (el de esta ya está gastado)'}. ${n >= 30 ? `Cada diez días más, ${PERLAS_RACHA} perlas.` : 'Estos premios no se compran.'}</p>`;
}
function pintaRetos() {
  $('#reLista').innerHTML = [['dia', 'Hoy'], ['semana', 'Esta semana']].map(([t, n]) => { const r = cartera.reto(t); return `<section><div class="rf"><img src="${FOTOS[r.c]}" alt="" width="320" height="180"><h3>${n}<small>${cartera.queda(t)}</small></h3><p><b>${CIRCUITOS[r.c]}</b>${NMAR[r.mar]}</p></div><ul>${[1, 2, 3].map(m => { const [c, p] = PREMIO_RETO[t][m]; return `<li class="${r.m >= m ? 'si' : ''}"><i class="med m${m}"></i><b>${mm(r.t[m])}</b><span>${Taller.ico('c')}${c}${p ? ` ${Taller.ico('p')}${p}` : ''}</span></li>`; }).join('')}</ul><div class="rv"><span>${r.mio ? `Tu mejor <b>${mc(r.mio)}</b>` : 'Aún sin tiempo'}</span><button class="pri" data-reto="${t}">Correr</button></div></section>`; }).join('');
}
function pintaPer() {
  const hechos = Object.keys(CIRCUITOS).filter(c => cartera.unicos.includes('casa:' + c)).length, tr = Object.keys(NIVELES).filter(k => cartera.unicos.includes('trofeo:' + k)).length, f = (t, p, x = '') => `<li><span>${t}${x ? `<small>${x}</small>` : ''}</span><b>${p}</b></li>`, c = Taller.ico('c'), p = Taller.ico('p');
  $('#pLista').innerHTML = `<section><h3>${c}Conchas</h3><ul>${f('Correr', c + '40 a 240')}${f('Batir tu récord', c + PREMIO.record)}${f('Ganar un Gran Premio', c + PREMIO.gp)}${f('Misiones', c + '100 a 600')}</ul></section><section><h3>${p}Perlas</h3><ul>${f('Las tres misiones del día', p + PREMIO.dia)}${f('Cada misión semanal', p + PREMIO.semana)}${f('Batir la marca de la casa', p + PREMIO.casa, `${hechos} de ${Object.keys(CIRCUITOS).length} circuitos`)}${f('Primer trofeo de cada nivel', p + '3 a 8', `${tr} de 3 trofeos`)}</ul></section><p>Las perlas también se podrán comprar cuando salga el juego. Conchas y perlas solo cambian el aspecto: todas las naves corren igual.</p>`;
}
// ---------- partida y cuentas ----------
const sacaTodo = () => ({ taller, trofeos, cartera: cartera.saca() }), partida = new Partida(red, sacaTodo, d => { const t = Taller.valida(d?.taller); cartera.mete(d?.cartera); cartera.depura(t, Taller.BASE); Object.assign(taller, t); for (const k in trofeos) trofeos[k] = +d?.trofeos?.[k] || 0; Taller.guarda(taller); guardaJ('splashjet.trofeos', trofeos); guardaJ('splashjet.cartera', cartera.saca()); modelo.viste(taller); });
function guardaTodo() { guardaJ('splashjet.cartera', cartera.saca()); partida.guarda(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) partida.pendiente(); });
const entrada = v => { try { if (v) localStorage.setItem('splashjet.entrada', v); return localStorage.getItem('splashjet.entrada'); } catch { return 'sin'; } };
const pideEntrada = () => { const e = entrada(); return !e || (e === 'sin' && red.activa && !red.uid); }; // quien entró antes de que hubiera cuentas lo vuelve a ver una vez
let nueva = true; const ERR = { 'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Pulsa «Ya tengo cuenta».', 'auth/invalid-email': 'Ese correo no está bien escrito.', 'auth/weak-password': 'La contraseña necesita 6 caracteres como mínimo.', 'auth/invalid-credential': 'El correo o la contraseña no son correctos.', 'auth/wrong-password': 'El correo o la contraseña no son correctos.', 'auth/user-not-found': 'El correo o la contraseña no son correctos.', 'auth/too-many-requests': 'Demasiados intentos. Espera un poco y prueba otra vez.', 'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/popup-blocked': 'El navegador ha bloqueado la ventana de Google. Permítela y prueba otra vez.' };
const diHola = t => { $('#hMsg').textContent = t; }, intenta = async f => { diHola('Un momento…'); try { await f(); diHola(''); return true; } catch (e) { diHola(ERR[e?.code] ?? 'No se ha podido entrar. Mira la conexión y prueba otra vez.'); return false; } };
function pintaHola(correo = false) { $('#hoB').hidden = correo; $('#hoF').hidden = !correo; diHola(''); for (const b of ['#hGoogle', '#hCorreo']) $(b).disabled = !red.activa; $('#hPronto').hidden = red.activa; $('#hVa').textContent = nueva ? 'Crear mi cuenta' : 'Entrar'; $('#hCambia').textContent = nueva ? 'Ya tengo cuenta' : 'Crear una cuenta'; $('#hOlvido').hidden = nueva; $('#hClave').autocomplete = nueva ? 'new-password' : 'current-password'; }
$('#hoF').addEventListener('submit', e => { e.preventDefault(); intenta(() => red.correo($('#hMail').value.trim(), $('#hClave').value, nueva)).then(b => { if (b) $('#hClave').value = ''; }); });
async function cambioCuenta() { const u = red.uid; if (u) entrada('cuenta'); await partida.cuenta(u); if (red.uid !== u) return; if (portada) { if (u && raiz.dataset.vista === 'hola') portadaA('menu'); else if (raiz.dataset.vista === 'menu' || raiz.dataset.vista === 'taller' || raiz.dataset.vista === 'opciones') portadaA(raiz.dataset.vista); } await junta(); }
// arrastrar por la derecha gira la moto; arrastrar por la lista la desplaza
{ const l = $('#tLista'); arrastra(l, () => ctl.vertical); let x = null; const I0 = $('#inicio'), px = e => ctl.vertical ? e.clientY : e.clientX; I0.addEventListener('pointerdown', e => { x = enTaller() && !e.target.closest('[data-v],button') ? px(e) : null; }); I0.addEventListener('pointermove', e => { if (x === null || !e.buttons) return; giroT -= (px(e) - x) * .011; x = px(e); tocaT = 3; }); }
// ---------- carrera y Gran Premio ----------
const leeJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? { ...d, ...v } : d; } catch { return d; } }, guardaJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const trofeos = leeJ('splashjet.trofeos', { amateur: 0, pro: 0, elite: 0 }), sel = leeJ('splashjet.carrera', { nivel: 'amateur', mar: 'Normal' }); if (!NIVELES[sel.nivel]) sel.nivel = 'amateur'; if (!MARES[sel.mar]) sel.mar = 'Normal';
const FOTOS = Object.fromEntries(Object.keys(CIRCUITOS).map(k => [k, window.__fotos?.[k] || `fotos/${k}.jpg`]));
const NMAR = { Calma: 'Mar en calma', Normal: 'Mar normal', Picada: 'Mar picado', Temporal: 'Temporal' }, miNombre = () => taller.nick || 'Tú';
let kSom = ''; // la sombra lleva la moto y el piloto de quien hizo la vuelta
// deja el mar, los rivales y la parrilla como toca en cada modo
function prepara() {
  const mar = desafio ? desafio.mar : modo === 'gp' ? PRUEBAS[gp.n][1] : modo === 'carrera' ? sel.mar : null; if (mar) { marAntes ||= { olaAltura: A.olaAltura, olaPicada: A.olaPicada }; Object.assign(A, MARES[mar]); } else if (marAntes) { Object.assign(A, marAntes); marAntes = null; guarda(); }
  raiz.classList.toggle('encarrera', !!mar && !desafio); carrera.cuenta = !mar; carrera.conMar = !!desafio; if (!mar || desafio) { if (desafio) carrera.reto = sombraReto(); rivales.para(); for (const q of rivales.l) if (q.mod) escena.remove(q.mod.g); const a = carrera.reto ? carrera.reto.a : carrera.propio ? carrera.mejor.a || taller : null, k = JSON.stringify(a); if (k !== kSom) { kSom = k; fant.viste(a ? Taller.valida(a) : Taller.BASE); } return; }
  if (liebre) ponLiebre(false); const nivel = modo === 'gp' ? gp.nivel : sel.nivel, resto = rivales.l.map(q => q.nombre), orden = modo === 'gp' && gp.n ? tablaGp().map(q => q.nombre) : [...resto, 'yo']; // se sale el último; en el Gran Premio, según los puntos
  rivales.empieza(moto, nivel, orden); carrera.sPrev = moto.pista / NL * LARGO; for (const q of rivales.l) escena.add(q.mod.g);
}
const tablaGp = () => Object.entries(gp.puntos).map(([nombre, p]) => ({ nombre, p })).sort((a, b) => b.p - a.p || (b.nombre === 'yo') - (a.nombre === 'yo'));
function acaba() {
  const l = rivales.acaba(), pos = l.findIndex(q => q.yo) + 1; fin = { l, pos }; di(`${pos}.º<small>${pos === 1 ? '¡Has ganado!' : 'Meta'}</small>`, pos === 1 ? 'gr oro' : 'gr', 2.6); son.nota(pos === 1 ? [523, 659, 784, 1046] : [523, 440], .13); raiz.classList.add('fin'); ctl.dedos([]);
  if (gp) { l.forEach((q, i) => { gp.puntos[q.nombre] = (gp.puntos[q.nombre] || 0) + PUNTOS[i]; }); if (gp.n === PRUEBAS.length - 1 && tablaGp()[0].nombre === 'yo') { trofeos[gp.nivel]++; guardaJ('splashjet.trofeos', trofeos); fin.trofeo = true; } }
  if (!carrera.anula) { const N = gp ? gp.nivel : sel.nivel; suma('carrera'); if (pos < 4) suma('podio'); if (pos === 1) suma('gana'); premia(Math.round(PREMIO.carrera[pos - 1] * PREMIO.nivel[N])); rachaDeHoy(); if (gp && gp.n === PRUEBAS.length - 1) { suma('gp'); if (fin.trofeo) premia(PREMIO.gp, 'Gran Premio ganado', cartera.unico('trofeo:' + gp.nivel) ? PREMIO.trofeo[gp.nivel] : 0); } }
  tFin = 2.4;
}
// contrarreloj: una vuelta y resultado
function acabaCrono(a) {
  fin = { crono: a, casa: CASAS[cual].t }; if (!a.anula) { premia(PREMIO.vuelta); rachaDeHoy(); if (desafio && !a.sucia) { const x = cartera.hazReto(desafio.tipo, desafio.k, a.t); if (x) { fin.reto = x; desafio = { ...cartera.reto(desafio.tipo) }; if (x.c || x.p) premia(x.c, `medalla de ${MEDALLA[x.m].toLowerCase()}`, x.p); else guardaTodo(); } } if (a.record && a.ant) premia(PREMIO.record, 'récord batido'); if (!desafio && !a.sucia && a.t < CASAS[cual].t && cartera.unico('casa:' + cual)) premia(0, 'marca de la casa batida', PREMIO.casa); } if (a.record && red.uid) red.sube(cual, carrera.mejor).then(() => red.lista(cual)).catch(() => {}); ctl.dedos([]); raiz.classList.add('fin'); son.nota(a.record ? [523, 659, 784, 1046] : [523, 659], .13); { const bu = a.record || (fin.reto && fin.reto.m > fin.reto.antes); di(`${mc(a.t)}<small>${a.record ? '¡Nuevo récord!' : bu ? `¡Medalla de ${MEDALLA[fin.reto.m].toLowerCase()}!` : 'Meta'}</small>`, bu ? 'gr oro' : 'gr', 1.9); } tFin = 1.7;
}
function resultadoReto() {
  const a = fin.crono, x = fin.reto, r = desafio, n = r.m < 3 ? r.t[r.m + 1] : 0; $('#rTit').textContent = !x ? 'Vuelta terminada' : x.m > x.antes ? `¡${MEDALLA[x.m]}!` : x.mejor ? 'Mejoras tu tiempo' : 'Vuelta terminada'; $('#rTiempo').hidden = false; $('#rTiempo b').textContent = mc(a.t);
  $('#rTiempo span').textContent = a.sucia ? 'No cuenta: tienes cambiados los ajustes de física.' : !x ? 'Este reto ya ha terminado. Hay uno nuevo en el menú.' : n ? `Te faltan ${(r.mio - n).toFixed(2).replace('.', ',')} s para ${MEDALLA[r.m + 1].toLowerCase()}` : 'Tienes el oro. ¿Puedes bajar más?';
  const l = [3, 2, 1].map(m => ({ t: r.t[m], n: MEDALLA[m], m })); if (r.mio) l.push({ t: r.mio, n: 'Tu mejor', yo: 1 }); l.sort((p, q) => p.t - q.t || (p.yo ? 1 : -1)); $('#rTabla').replaceChildren(...l.map(v => fila(v.yo ? 'yo' : 'me' + v.m, [['i', ''], ['b', v.yo ? taller.num : '●'], ['span', v.n], ['small', ''], ['strong', mc(v.t)]])));
  $('#rSigue').textContent = 'Volver a intentarlo'; raiz.classList.add('pausa'); portadaA('resultado');
}
function resultadoCrono() {
  if (desafio) return resultadoReto();
  const a = fin.crono, s = x => Math.abs(x).toFixed(2).replace('.', ','), R = carrera.reto, ref = R ? R.t : a.ant || fin.casa, d = a.t - ref, l = filasR(cual), yo = l.findIndex(v => v.yo), i0 = Math.max(0, Math.min(yo - 2, l.length - 5));
  $('#rTit').textContent = R && d < 0 ? `¡Has ganado a ${R.nombre}!` : a.record ? '¡Nuevo récord!' : 'Vuelta terminada'; $('#rTiempo').hidden = false; $('#rTiempo b').textContent = mc(a.t);
  $('#rTiempo span').textContent = a.sucia ? 'No se guarda: tienes el mar o los ajustes cambiados. Con el mar Normal sí cuenta.' : `${d <= 0 ? `${s(d)} s menos que` : `A ${s(d)} s de`} ${R ? R.nombre : a.ant ? 'tu mejor vuelta' : 'la marca de la casa'} · boyas ${a.aciertos} de ${boyas.length}`;
  $('#rTabla').replaceChildren(...l.slice(i0, i0 + 5).map((v, i) => fila(v.yo ? 'yo' : '', [['i', i0 + i + 1], ['b', v.d], ['span', v.n], ['small', v.yo ? (a.record ? 'Esta vuelta' : 'Tu mejor') : ''], ['strong', mc(v.t)]])));
  $('#rSigue').textContent = 'Volver a jugar'; raiz.classList.add('pausa'); portadaA('resultado');
}
let tFin = 0, tPue = 0; const fila = (cl, xs) => { const e = document.createElement('li'); e.className = cl; for (const [t, x, c] of xs) { const q = document.createElement(t); q.textContent = x; if (c) q.style.background = c; e.append(q); } return e; };
function pintaPremio() { const x = fin.premio, h = cumplidas.splice(0), R = x?.racha, tx = [R && (R.gana ? `Racha de ${R.n} días: ganas ${nombreDe(...R.gana)}` : `Racha: ${R.n} ${R.n === 1 ? 'día' : 'días'}`), h.length ? `Misión cumplida: ${h[0]}${h.length > 1 ? ` y ${h.length - 1} más` : ''}` : x ? x.por.join(' y ') : ''].filter(Boolean).join(' · '); $('#rPremio').innerHTML = (x ? `${x.c ? `<b>+${Taller.ico('c')}${x.c}</b>` : ''}${x.p ? `<b>+${Taller.ico('p')}${x.p}</b>` : ''}` : '') + `<span>${tx}</span>`; }
function resultado() {
  pintaPremio();
  if (fin.crono) return resultadoCrono(); $('#rTiempo').hidden = true;
  const ultima = gp && gp.n === PRUEBAS.length - 1, l = ultima ? tablaGp().map(q => ({ ...fin.l.find(x => x.nombre === q.nombre), p: q.p })) : fin.l.map(q => ({ ...q, p: gp?.puntos[q.nombre] })), pos = l.findIndex(q => q.yo) + 1;
  $('#rTit').textContent = ultima ? (fin.trofeo ? `¡Trofeo ${NIVELES[gp.nivel]}!` : `Gran Premio: ${pos}.º`) : gp ? `Prueba ${gp.n + 1} de ${PRUEBAS.length}: ${fin.pos}.º` : pos === 1 ? '¡Has ganado!' : `Has llegado ${pos}.º`;
  $('#rTabla').replaceChildren(...l.map((q, i) => fila(q.yo ? 'yo' : '', [['i', i + 1], ['b', q.yo ? taller.num : q.num], ['span', q.yo ? miNombre() : q.nombre], ['small', gp ? `${q.p} puntos` : ''], ['strong', ultima ? '' : mc(q.t)]])));
  $('#rSigue').textContent = gp ? (ultima ? 'Otro Gran Premio' : `Siguiente: ${CIRCUITOS[PRUEBAS[gp.n + 1][0]]}, ${NMAR[PRUEBAS[gp.n + 1][1]].toLowerCase()}`) : 'Otra vez'; raiz.classList.add('pausa'); portadaA('resultado');
}
function sigueCar() { if (gp) { if (gp.n === PRUEBAS.length - 1) gp = nuevoGp(gp.nivel); else gp.n++; return eligeCircuito(PRUEBAS[gp.n][0], ACC.reinicia); } ACC.reinicia(); }
// la sombra va al ritmo de la próxima medalla
const sombraReto = () => { const m = Math.min(3, desafio.m + 1); return { t: desafio.t[m], d: ritmo(CASAS[desafio.c].d, desafio.t[m], HZ), a: null, nombre: MEDALLA[m] }; }, vaReto = tipo => { const r = cartera.reto(tipo); gp = null; carrera.reto = null; eligeCircuito(r.c, () => { desafio = r; ACC.entra(); }); };
const nuevoGp = nivel => ({ nivel, n: 0, puntos: {} });
function pintaCar(v) {
  const s = $(`[data-v=${v}]`), foto = c => `<img src="${FOTOS[c]}" alt="" width="320" height="180">`, m = id => { const t = marcaDe(id); return t ? `Tu mejor ${mc(t)}` : `A batir ${mc(CASAS[id].t)}`; };
  s.querySelector('.circs').innerHTML = v === 'gp' ? PRUEBAS.map(([c, k], i) => `<div>${foto(c)}<i>${i + 1}</i><b>${CIRCUITOS[c]}</b><small>${NMAR[k]}</small></div>`).join('') : Object.entries(CIRCUITOS).map(([c, n]) => `<button data-c="circ" data-x="${c}" aria-pressed="${c === elegido}">${foto(c)}<b>${n}</b>${v === 'crono' ? `<small>${m(c)}</small>` : ''}</button>`).join('');
  if (v === 'crono') return; const op = (g, l, x) => `<div class="op"><span>${{ nivel: 'Nivel', mar: 'Mar' }[g]}</span><div>${l.map(([k, n]) => `<button data-c="${g}" data-x="${k}" aria-pressed="${x === k}">${n}</button>`).join('')}</div></div>`;
  s.querySelector('.ops').innerHTML = op('nivel', Object.entries(NIVELES), sel.nivel) + (v === 'carrera' ? op('mar', Object.keys(MARES).map(k => [k, k]), sel.mar) : '');
}
const marAhora = () => Object.keys(MARES).find(k => Object.entries(MARES[k]).every(([a, b]) => A[a] === b));
// ---------- ranking: la mejor vuelta de cada cuenta, y retar a su sombra ----------
let verC = cual, avisoR = '', bajando = 0;
function filasR(c) {
  const m = mejorDe(c), l = (red.tabla[c] || []).filter(v => v.uid !== red.uid).map(v => ({ t: v.t, n: v.nick || 'Sin nick', d: v.num || '–', m: Taller.FILAS.moto[0][3][v.modelo], id: v.uid }));
  if (m) l.push({ t: m.t, n: m.nick || miNombre(), d: m.num || taller.num, m: m.nick || taller.nick ? 'Tú' : '', yo: 1, id: 'yo' }); l.push({ t: CASAS[c].t, n: 'Marca de la casa', d: '★', m: '', casa: 1, id: 'casa' }); return l.sort((a, b) => a.t - b.t);
}
function pintaTiempos(trae = true) { // con textContent: el nick lo escribe quien juega
  const c = verC; $('#tieC').innerHTML = Object.entries(CIRCUITOS).map(([k, n]) => `<button data-r="${k}" aria-pressed="${k === c}"><img src="${FOTOS[k]}" alt="">${n}</button>`).join('');
  $('#tieG').hidden = !red.activa; $('#tieG').textContent = red.uid ? 'Salir de la cuenta' : 'Guardar mi partida';
  $('#tieP').textContent = avisoR || (!red.activa ? 'De momento, solo las marcas de este móvil.' : red.estado[c] === 'mal' ? 'Sin conexión con el ranking.' : !red.uid ? 'Entra con tu cuenta para que tu marca salga aquí.' : ''); $('#tieP').hidden = !$('#tieP').textContent;
  $('#tabla').replaceChildren(...filasR(c).map((v, i) => { const e = fila(v.casa ? 'casa' : v.yo ? 'yo' : '', [['i', i + 1], ['b', v.d], ['span', v.n], ['small', v.m], ['strong', mc(v.t)]]), b = document.createElement('button'); b.textContent = v.yo ? 'Superar' : 'Retar'; b.dataset.reta = v.id; b.setAttribute('aria-label', v.yo ? 'Correr contra tu mejor vuelta' : `Retar a ${v.n}`); e.append(b); return e; }));
  if (trae && red.activa) red.lista(c).then(() => { if (raiz.dataset.vista === 'tiempos' && verC === c) pintaTiempos(false); });
}
async function reta(id) {
  if (bajando || eligiendo) return; const c = verC, v = filasR(c).find(x => x.id === id); if (!v) return; let R = null;
  if (v.casa) R = { ...CASAS[c], a: null, nombre: 'la casa' }; else if (!v.yo) { bajando = 1; avisoR = `Buscando la sombra de ${v.n}…`; pintaTiempos(false); try { R = { ...await red.sombra(c, id), nombre: v.n }; avisoR = ''; } catch { avisoR = `No se ha podido cargar la sombra de ${v.n}. Prueba otra vez.`; } bajando = 0; if (raiz.dataset.vista !== 'tiempos') return; pintaTiempos(false); if (!R) return; }
  gp = null; eligeCircuito(c, () => { carrera.reto = R; ACC.entra(); });
}
// al entrar con una cuenta: se queda la mejor de las tres (móvil sin cuenta, móvil con cuenta y ranking)
async function junta() {
  const u = red.uid; usaCuenta(u); if (u) for (const c of Object.keys(CIRCUITOS)) try {
    const suelta = mejorDe(c, ''), mia = mejorDe(c, u), m = suelta && (!mia || suelta.t < mia.t) ? suelta : mia; if (m && m !== mia) ponMejor(c, m, u); if (suelta) ponMejor(c, null, '');
    const n = await red.mia(c); if (red.uid !== u) return; if (n && (!m || n.t < m.t)) { const s = await red.sombra(c, u); ponMejor(c, { ...s, nick: n.nick, num: n.num, modelo: n.modelo }, u); } else if (m && (!n || m.t < n.t || (taller.nick && (n.nick !== taller.nick || n.num !== taller.num)))) { const q = { ...carrera.quien(), ...m }; if (taller.nick) { q.nick = taller.nick; q.num = taller.num; } ponMejor(c, q, u); await red.sube(c, q); }
  } catch {}
  if (portada) { carrera.lee(); if (raiz.dataset.vista === 'tiempos') pintaTiempos(); }
}
async function cuentaG() { if (!red.uid) return portadaA('hola'); avisoR = ''; try { await partida.sube(); await red.sale(); } catch { avisoR = 'No se ha podido salir. Prueba otra vez.'; } if (raiz.dataset.vista === 'tiempos') pintaTiempos(false); }
async function borraCuenta() {
  const b = $('#bBor'), u = red.uid; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Se borra todo. ¿Seguro?'; return; } b.textContent = 'Borrando…'; delete b.dataset.seguro; clearTimeout(partida.tm);
  try { await red.borraCuenta(Object.keys(CIRCUITOS)); try { localStorage.removeItem('splashjet.partida@' + u); } catch {} for (const c of Object.keys(CIRCUITOS)) { ponMejor(c, null, u); delete red.tabla[c]; } } catch (e) { b.textContent = e?.code === 'auth/requires-recent-login' ? 'Sal, vuelve a entrar y bórrala' : 'No se ha podido. Prueba otra vez'; }
}
carrera.quien = () => ({ nick: taller.nick, num: taller.num, modelo: taller.modelo, a: Taller.aspecto(taller) });
const aPes = v => { quitaPrueba(); pes = v; $('#tAzar').hidden = v === 'nick' || v === 'trofeos'; if (v === 'nick') { giroT = -2.05; tocaT = 8; } else if (giroT < -1) giroT = 0; pintaT(); }; // para el nick, la moto se ve de espaldas
$('#tLista').addEventListener('input', e => { const i = e.target, k = i.dataset.k; if (!k) return; Taller.cambia(taller, k, i.value); if (k === 'nick') i.value = taller.nick; else i.value = i.value.replace(/\D/g, ''); tocaT = 8; Taller.guarda(taller); modelo.viste(taller); });
$('#tLista').addEventListener('focusout', e => { const k = e.target.dataset.k; if (k && e.target.tagName === 'INPUT') { e.target.value = taller[k]; scrollTo(0, 0); guardaTodo(); if (red.uid) junta(); } }); // número vacío o 0: vuelve al anterior
$('#tLista').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
const vuelve = () => portadaA(vistaPrev === 'pausa' ? 'pausa' : 'menu');
function pintaOp() {
  const mar = marAhora(), marca = (q, v) => { for (const b of document.querySelectorAll(q + ' button')) b.setAttribute('aria-pressed', b.dataset.o === v); };
  marca('#oMar', mar); marca('#oCal', calidad); marca('#oSon', son.mudo ? 'no' : 'si'); $('#oBorra').disabled = !carrera.propio; $('#oBorra').textContent = carrera.propio ? 'Borrar mi récord' : 'Sin récord todavía'; $('#oPant').hidden = !document.fullscreenEnabled; $('#oCta b').textContent = red.uid ? red.mail || 'Cuenta de Google' : 'Invitado, solo en este móvil'; $('#bCta').textContent = red.uid ? 'Salir' : 'Guardar mi partida'; $('#oCta').parentElement.hidden = !portada; $('#bBor').hidden = !red.uid; $('#bBor').textContent = 'Borrar mi cuenta'; delete $('#bBor').dataset.seguro;
}
$('#inicio').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o, g = b.parentElement.id; son.nota([620], .05);
  if (b.dataset.ir) { vistaPrev = raiz.dataset.vista; portadaA(b.dataset.ir); }
  if (b.dataset.acc === 'vuelve') vuelve(); if (b.dataset.acc === 'sigue') ACC.pausa(false); if (b.dataset.acc === 'reinicia') ACC.reinicia(); if (b.dataset.acc === 'menu') ACC.menu();
  if (b.dataset.p) aPes(b.dataset.p); if (b.dataset.f) { fil[pes] = b.dataset.f; if (prueba && !prueba.modelo) quitaPrueba(); pintaT(); } if (b.dataset.r) { verC = b.dataset.r; pintaTiempos(); } if (b.dataset.reta) reta(b.dataset.reta); if (b.id === 'tieG') cuentaG();
  if (b.id === 'nAnt') pasaNave(-1); if (b.id === 'nSig') pasaNave(1); if (b.dataset.reto) return vaReto(b.dataset.reto); if (b.id === 'bCta') cuentaG(); if (b.id === 'bBor') borraCuenta(); else if ($('#bBor').dataset.seguro) pintaOp(); if (b.id === 'bCompra') compraT(); if (b.dataset.cobra && cartera.cobra(b.dataset.cobra, b.dataset.m)) { son.nota([784, 988, 1318], .08); guardaTodo(); pintaSaldo(); pintaMis(); }
  if (b.id === 'hInv') { entrada(red.activa ? 'invitado' : 'sin'); portadaA('menu'); } if (b.id === 'hGoogle') intenta(() => red.entra()); if (b.id === 'hCorreo') pintaHola(true); if (b.id === 'hAtras') pintaHola(); if (b.id === 'hCambia') { nueva = !nueva; pintaHola(true); }
  if (b.id === 'hOlvido') { const i = $('#hMail'); if (!i.reportValidity()) return; intenta(() => red.olvido(i.value.trim())).then(v => { if (v) diHola('Te hemos mandado un correo para cambiarla.'); }); }
  if (b.id === 'ficha') { portadaA('taller'); aPes('nick'); }
  if (b.dataset.c === 'circ') { elegido = b.dataset.x; for (const q of b.parentElement.children) q.setAttribute('aria-pressed', q === b); return; }
  if (b.dataset.c) { sel[b.dataset.c] = b.dataset.x; guardaJ('splashjet.carrera', sel); pintaCar(raiz.dataset.vista); }
  if (b.id === 'vaCar') { gp = null; carrera.reto = null; return eligeCircuito(elegido, () => ACC.entra('carrera')); } if (b.id === 'vaCro') { gp = null; carrera.reto = null; return eligeCircuito(elegido, () => ACC.entra()); } if (b.id === 'vaGp') { gp = nuevoGp(sel.nivel); carrera.reto = null; return eligeCircuito(PRUEBAS[0][0], () => ACC.entra('gp')); } if (b.id === 'rSigue') sigueCar();
  if (b.dataset.k) { const k = b.dataset.k, v = b.dataset.v2; if (cartera.precio(k, v)) { pruebaT(k, v); $(`#tLista [data-k=${k}][data-v2="${v}"]`)?.focus({ preventScroll: true }); return; } quitaPrueba(); Taller.cambia(taller, k, v); visteT(); $(`#tLista [data-k=${k}][data-v2="${v}"]`)?.focus({ preventScroll: true }); }
  if (b.id === 'tAzar') { quitaPrueba(); Object.assign(taller, Taller.alAzar(pes, (k, v) => cartera.esta(k, v))); Taller.cambia(taller, 'ropa', taller.ropa); visteT(); }
  if (g === 'oMar') { Object.assign(A, MARES[o]); guarda(); pintaOp(); }
  if (g === 'oCal') { calidad = o; try { localStorage.setItem('splashjet.calidad', o); } catch {} niv = NIVC[o]; nit.pon(niv); aplica(); if (pausa) dibuja(); pintaOp(); }
  if (g === 'oSon') { if ((o === 'no') !== son.mudo) ACC.sonido(); pintaOp(); }
  if (b.id === 'oPant') pantalla();
  if (b.id === 'oBorra') { if (b.dataset.seguro) { delete b.dataset.seguro; carrera.olvida(); if (red.uid) red.borra(cual).catch(() => {}); delete red.tabla[cual]; pintaOp(); } else { b.dataset.seguro = 1; b.textContent = 'Toca otra vez para borrarlo'; } } else if ($('#oBorra').dataset.seguro) { delete $('#oBorra').dataset.seguro; pintaOp(); }
});
addEventListener('keydown', e => { if (e.code === 'Escape') { if (raiz.dataset.vista === 'hola') return; if (raiz.dataset.vista === 'opciones' || (portada && raiz.dataset.vista !== 'menu')) vuelve(); else ACC.pausa(); } });
for (const b of document.querySelectorAll('nav button')) b.addEventListener('click', () => b.blur());
function ponLiebre(v) {
  if (!v) { if (liebre) { escena.remove(liebre.mod.g); liebre = null; } return; } if (!liebre) { liebre = { m: new Moto(estelas), mod: new ModeloMoto(false, { ...Taller.BASE, ...Taller.PILOTOS.Nil, modelo: 'garbi', c1: Taller.COLORES.Turquesa, dibujo: 'olas', num: 22 }), ant: null }; escena.add(liebre.mod.g); }
  liebre.m.coloca(moto.pista / NL * LARGO + 16); liebre.m.medidor = 35; liebre.p = new Piloto(liebre.m, {});
}

// ---------- simulación ----------
let fuera = null, resto = 0, par = 0; const antes = {}, copia = (d, m) => { d.x = m.x; d.y = m.y; d.z = m.z; d.yaw = m.yaw; d.pit = m.pit; d.rol = m.rol; };
copia(antes, moto); const sella = (x, z, ra, f) => mar.sella(x, z, ra, f);
const alAgua = (e, m) => { if (e.tipo === 'cae' && e.aire > .22) { const f = Math.min(16, Math.max(1, e.fuerza)); agua.golpe(m.x, Math.max(m.y, m.agua(m.x, m.z)), m.z, m.vx, m.vz, f * Math.min(1, e.aire * 1.2), sella); estelas.empuja(m.x, m.z, 2.2, -f * .5); return f; } };
function paso() {
  avanzaOlas(DT); estelas.centra(moto.x, moto.z); if (++par & 1) estelas.paso(DT * 2);
  const bot = portada || fin || (panel && auto); carrera.auto = !!bot;
  if (bot) piloto.paso(); if (!portada && carrera.salida > 0) { moto.ctl.gas = 0; moto.vx *= .97; moto.vz *= .97; const p = linea[moto.pista]; }
  if (enTaller()) { moto.ctl.gas = 0; moto.ctl.giro = 0; moto.ctl.peso = 0; moto.vx *= .985; moto.vz *= .985; } // quieta, para verla bien
  copia(antes, moto); moto.paso(DT);
  if (liebre) { const l = liebre, d = mod((l.m.pista - moto.pista) / NL * LARGO + LARGO / 2, LARGO) - LARGO / 2; l.p.ritmo = Math.min(1, Math.max(.35, 1.15 - (d - 14) * .03)); l.p.paso(); if (carrera.salida > 0 && !portada) l.m.ctl.gas = 0; if (Math.abs(d) > 42) { l.m.coloca(moto.pista / NL * LARGO + 18); l.m.vx = moto.vx * .8; l.m.vz = moto.vz * .8; } l.ant = l.ant || {}; copia(l.ant, l.m); l.m.paso(DT); for (const e of l.m.sucesos.splice(0)) alAgua(e, l.m);
    choca(moto, l.m); }
  if (rivales.activo) { const g = rivales.paso(DT, carrera.salida <= 0, alAgua); if (g > 1.5) son.golpe(Math.min(6, g)); }
  if (!portada && !fin) carrera.paso(DT);
  for (const e of moto.sucesos.splice(0)) {
    const f = alAgua(e, moto); if (f && !portada) son.golpe(f); if (!portada) carrera.suceso(e);
    if (e.tipo === 'caida') fuera = { x: moto.x, y: moto.y + 1.1, z: moto.z, vx: moto.vx * .75 + (Math.random() - .5) * 3, vy: 4.2, vz: moto.vz * .75 + (Math.random() - .5) * 3, r: 0 };
    if (e.tipo === 'zambulle') { agua.zambulle(moto, e.fuerza, sella); if (!portada) gota = Math.max(gota, .5 + e.fuerza); if (!portada) son.golpe(6 + 6 * e.fuerza); } if (e.tipo === 'sube') fuera = null; if (e.tipo === 'recoloca') { fuera = null; camY = null; copia(antes, moto); } if (e.tipo === 'choque' && !portada) son.golpe(e.fuerza * .4);
  }
  if (fuera) { const f = fuera, h = moto.agua(f.x, f.z) - .05; f.vy -= 9.8 * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.z += f.vz * DT; if (f.y < h) { if (!f.m) { f.m = 1; agua.golpe(f.x, h, f.z, f.vx, f.vz, 6, sella); } f.y += (h - f.y) * .1; f.vy *= .8; f.vx *= .97; f.vz *= .97; } f.r += (-1.25 - f.r) * DT * 3; if (moto.caido < .7) { const k = DT * 6; f.x += (moto.x - f.x) * k; f.z += (moto.z - f.z) * k; f.y += (moto.y + .9 - f.y) * k; f.r += -f.r * k; } }
}

// ---------- cámara ----------
const enTaller = () => portada && raiz.dataset.vista === 'taller'; let ve = 0, vm = 1, giroT = 0, tocaT = 0;
const enc = { h: 2.4, c: 1 }; let tCae = 0, camYaw = moto.yaw, camY = null, campo = 62, cv = 0; const mira = new THREE.Vector3(), v3 = new THREE.Vector3();
function camara(e, dt) {
  if (camY === null) { camYaw = e.yaw; camY = e.y; } let q = mod(e.yaw - camYaw + Math.PI, 2 * Math.PI) - Math.PI; camYaw += q * (1 - Math.exp(-dt * A.camSuave)); { const baja = e.y < camY; tCae = moto.enAire && moto.aire > .5 ? 1 : Math.max(0, tCae - dt * .9); camY += (e.y - camY) * (1 - Math.exp(-dt * (moto.enAire ? (baja ? 1.6 : 7) : tCae > 0 ? 1.8 + 2.7 * (1 - tCae) : 4.5))); camY = Math.min(camY, e.y + 2.5); } cv += (Math.min(1.1, moto.vel / 38) - cv) * (1 - Math.exp(-dt * 3));
  const cerca = portada ? 1 : 1 - A.camCerca * (1 - Math.min(1, cv / .72)); const giro = portada ? camYaw + .75 + Math.sin(t * .13) * .5 : camYaw, d = (A.camDistancia * (portada ? 1.05 : 1) + cv * .7) * cerca, h = A.camAltura * (portada ? .62 : .35 + .65 * cerca), x = e.x - Math.sin(giro) * d, z = e.z - Math.cos(giro) * d; const suelo = Math.max(moto.agua(x, z) + .7, mapa(relieve, x, z) + 1); cam.position.set(x, Math.max(camY + h, suelo), z);
  const l = portada ? 0 : 5; mira.set(e.x + Math.sin(giro) * l, camY + (portada ? .9 : 1.05 - 1.35 * Math.max(0, camY - e.y)), e.z + Math.cos(giro) * l); if (portada) { mira.x += Math.cos(giro) * 1.7; mira.z -= Math.sin(giro) * 1.7; } ve += ((enTaller() ? 1 : 0) - ve) * (1 - Math.exp(-dt * 5)); if (portada && ve > .01) { // taller: vuelta alrededor de la moto, encuadrada a la derecha
    if (tocaT > 0) tocaT -= dt; else giroT += dt * .16; const g = e.yaw + 2.45 + giroT, ALT = [2.05, 2.3, 2.75, 2.2, 3.3, 2.15, 2.1, 1.7][modelo.tipo] || 2.1, cerca = pes === 'piloto' || pes === 'ropa' || pes === 'nick', k = 1 - Math.exp(-dt * 5), h1 = cerca ? 1.25 : ALT + .16, c1 = cerca ? ALT - .60 : ALT / 2 - .04; enc.h += (h1 - enc.h) * k; enc.c += (c1 - enc.c) * k;
    // la nave se encuadra en el hueco que dejan la barra, las pestañas y la tira de abajo
    const an = W / Z, al = H / Z, T = Math.tan(cam.fov * Math.PI / 360), D = enc.h / (2 * T * (al - 184) / al * .94), sx = -80 / an * D * T * cam.aspect, sy = -(54 / al) * D * T, inc = .2, cx = Math.sin(g) * Math.cos(inc), cz = Math.cos(g) * Math.cos(inc), y0 = plata.position.y + enc.c, ox = Math.cos(g) * -sx + Math.sin(g) * Math.sin(inc) * sy, oy = Math.cos(inc) * sy, oz = Math.sin(g) * sx + Math.cos(g) * Math.sin(inc) * sy;
    cam.position.lerp(v3.set(e.x - cx * D + ox, y0 + Math.sin(inc) * D + oy, e.z - cz * D + oz), ve); mira.lerp(v3.set(e.x + ox, y0 + oy, e.z + oz), ve); }
  { vm += ((portada && raiz.dataset.vista === 'menu' ? 1 : 0) - vm) * (1 - Math.exp(-dt * 5)); mira.y -= vm * 1.15; } // en el menú la moto queda por encima de las tarjetas
  { const q = modelo.alz || 0; mira.y += q * .5 * (1 - ve); cam.position.y += q * .35 * (1 - ve); }
  if (window.__cam3) { cam.position.fromArray(window.__cam3); mira.fromArray(window.__cam3, 3); } else if (window.__cam) { const [a, D, al] = window.__cam, g = a === 'sol' ? Math.atan2(SOL.x, SOL.z) : e.yaw + a; cam.position.set(e.x - Math.sin(g) * D, e.y + al, e.z - Math.cos(g) * D); mira.set(e.x, e.y + (a === 'sol' ? 2.6 : .7), e.z); } cam.up.set(0, 1, 0); cam.lookAt(mira); if (!portada) cam.rotateZ(-moto.dir * (.02 + .05 * moto.lean));
  const c = A.camCampo + A.camVelocidad * cv * cv; if (Math.abs(c - campo) > .02) { campo = c; cam.fov = c; cam.updateProjectionMatrix(); }
}

// ---------- bucle ----------
let ult = performance.now(), sf = 0, nf = 0, buenos = 0, ms = 0; const fg = new Array(8).fill(0), I = {}, mez = (a, b, k) => a + (b - a) * k, NOMF = ORDEN;
const interp = (d, a, m, k) => { d.x = mez(a.x, m.x, k); d.y = mez(a.y, m.y, k); d.z = mez(a.z, m.z, k); d.yaw = a.yaw + (mod(m.yaw - a.yaw + Math.PI, 2 * Math.PI) - Math.PI) * k; d.pit = mez(a.pit, m.pit, k); d.rol = mez(a.rol, m.rol, k); d.dir = m.dir; d.lean = m.lean; d.truco = m.truco && m.truco.id; d.tt = m.truco ? m.tTruco / m.truco.t : 0; d.gi = m.torcida; d.agacha = d.gi ? 1 : Math.min(1, m.golpeN * .12 + (m.enAire ? 0 : Math.abs(m.vpit) * .12)); return d; };
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const real = (ahora - ult) / 1000; ult = ahora; if (!(real > 0) || pausa || eligiendo) return; avanza(Math.min(real, .1)); medidor(real);
}
// en el garaje la nave va sobre una plataforma que asoma del agua
let vg = 0; function subeNave(dt) { vg = portada ? Math.max(0, Math.min(1, vg + (enTaller() ? dt : -dt) * 2.2)) : 0; plata.visible = vg > 0; if (!vg) return; const k = vg * vg * (3 - 2 * vg), y = moto.nivel(I.x, I.z) + mez(-.7, .52, k) + Math.sin(t * .9) * .015; plata.position.set(I.x, y, I.z); I.y = mez(I.y, y + modelo.apoyo, k); I.pit *= 1 - k; I.rol *= 1 - k; I.v = 0; }
function avanza(dt) {
  const t0 = performance.now(); t += dt; U.t.value = t; if (!portada && !fin && !(panel && auto)) { ctl.enAire = moto.enAire; ctl.lee(moto.ctl, dt); }
  if (fin && tFin > 0 && (tFin -= dt) <= 0) resultado(); resto += dt; while (resto >= DT) { paso(); resto -= DT; } const k = resto / DT; interp(I, antes, moto, k); I.fuera = fuera; I.v = moto.vel; I.alza = enTaller() ? 1 : undefined; subeNave(dt); modelo.pon(I, dt); while (carrera.avisos.length) avisa(carrera.avisos.shift());
  if (liebre && liebre.ant) { const J = interp({}, liebre.ant, liebre.m, k); liebre.mod.pon(J, dt); agua.moto(liebre.m, dt, sella); }
  if (rivales.activo) { const c = rivales.l.map(q => [q, Math.hypot(q.m.x - I.x, q.m.z - I.z)]).sort((a, b) => a[1] - b[1]); c.forEach(([q, d], n) => { const J = interp({}, q.ant, q.m, k); J.v = q.m.vel; q.mod.detalle(d); q.mod.g.userData.lejos = d > 28; q.mod.pon(J, dt); if (n < 2 && d < 45) agua.moto(q.m, dt, sella); }); }
  const f = !portada && modo === 'crono' && carrera.fantasma(fg); fant.g.visible = !!f; if (f) { const d = Math.hypot(f[0] - I.x, f[2] - I.z); fant.mf.uniforms.al.value = Math.min(1, Math.max(.0, (d - 1.2) / 5)); const q = Math.floor(f[7]); fant.pon({ x: f[0], y: Math.max(f[1], moto.agua(f[0], f[2]) - .2), z: f[2], yaw: f[3], pit: f[4], rol: f[5], dir: Math.max(-1, Math.min(1, f[5] * 1.4)), lean: Math.min(1, Math.abs(f[5]) * .8), truco: NOMF[q] || null, tt: (f[7] - q) / .99 }, dt); }
  agua.moto(moto, dt, sella); if (modelo.tipo === 4 && !vg && !(moto.caido > 0)) agua.chorro(moto, dt, sella, modelo.alz); camara(I, dt); cam.updateMatrixWorld();
  for (const b of mundo.boyas) { const X = b.b.x - I.x, Z = b.b.z - I.z; b.G.visible = X * X + Z * Z < 90000; if (!b.G.visible) continue; const h = moto.agua(b.b.x, b.b.z) - moto.nivel(b.b.x, b.b.z) + b.b.n; b.G.position.y = h; b.G.rotation.z = Math.sin(t * 1.3 + b.fase) * .06; b.G.rotation.x = Math.cos(t * 1.1 + b.fase) * .05; const s = b.b === boyas[carrera.sig] ? 1.25 + Math.sin(t * 6) * .1 : 1.1; b.F.scale.set(Math.sign(b.F.scale.x) * s, s, s); }
  const al = Math.max(0, I.y - moto.agua(I.x, I.z)); mundo.decorado.mueve(t, I.x, I.z, (a, b) => moto.agua(a, b) - moto.nivel(a, b)); mar.u.sombra.value.set(I.x - SOL.x * al * 1.2, I.z - SOL.z * al * 1.2, I.yaw, al);
  // la luz de sombras sigue a la moto
  foco.target.position.set(I.x, I.y + .8, I.z); foco.position.copy(SOL).multiplyScalar(22).add(foco.target.position);
  mar.u.hRef.value = vg > .5 ? plata.position.y : moto.piso; r.info.reset(); mar.actualiza(I.x, I.z, A.olaPicada * Math.min(1.5, A.olaAltura)); agua.actualiza(t, r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
  if (!window.__sinDibujo && (nPint % (vg ? 1 : niv > 3 ? 3 : 2) === 0)) mar.refleja(cam, vg ? [...noRef, plata] : rivales.activo ? [...noRef, ...rivales.l.filter(q => niv > 1 || q.mod.g.userData.lejos).map(q => q.mod.g)] : noRef); nPint++; if (!window.__sinDibujo) dibuja(dt); if (!portada) son.motor(moto, true); marcador(dt, f); ms += (performance.now() - t0 - ms) * .05;
}
// lo que necesita la pasada final: velocidad, giro de cámara, punto de fuga y dónde está la moto en pantalla
const P0 = { vel: 0, gira: 0, foco: new THREE.Vector2(.5, .6), moto: new THREE.Vector3(.5, .4, .1), gota: 0, t: 0 }, pv = new THREE.Vector3(); let yawAnt = 0, gota = 0;
function dibuja(dt = 0) {
  if (dt) { const g = mod(camYaw - yawAnt + Math.PI, 2 * Math.PI) - Math.PI; yawAnt = camYaw; P0.gira += (Math.max(-.02, Math.min(.02, g / dt * .0004)) - P0.gira) * .3; gota = Math.max(0, gota - dt * 1.3); }
  P0.vel = portada ? 0 : Math.max(0, cv - .5) * .22 * A.desenfoque; if (portada) P0.gira = 0; P0.gota = Math.min(1, gota) * .35; P0.t = t;
  cam.getWorldDirection(pv); pv.y = 0; pv.normalize().multiplyScalar(400).add(cam.position).project(cam); P0.foco.set(pv.x * .5 + .5, pv.y * .5 + .5); pv.set(moto.x, moto.y + .8 + (modelo.alz || 0), moto.z); const dz = pv.distanceTo(cam.position); pv.project(cam); P0.moto.set(pv.x * .5 + .5, pv.y * .5 + .5, 1.25 / dz);
  r.shadowMap.needsUpdate = true; const sh = foco.shadow; mar.u.hSom.value = sh.map ? 1 : 0; if (sh.map) { mar.u.smap.value = sh.map.texture; mar.u.mSom.value.copy(sh.matrix); } post.pinta(escena, cam, P0);
}
let nPint = 0; const refl = () => [agua.m, fant.g, ...mundo.sinReflejo]; let noRef = refl();
function medidor(dt) { // baja la resolución si el móvil no llega a 60
  if (dt > .25 || document.hidden) return; sf += dt; nf++; if (sf < .7) return; const m = sf / nf * 1000; sf = nf = 0; if (panel) panel.fps(`${Math.round(1000 / m)} fps · resolución ${Math.round(r.getPixelRatio() * 100) / 100}× · ${r.info.render.calls} dibujos · ${Math.round(r.info.render.triangles / 1000)} mil triángulos · procesador ${ms.toFixed(1)} ms`);
  if (window.__fijo || calidad !== 'auto' || pausa || enTaller()) return; if (nit.mide(m)) { niv = nit.niv; aplica(); }
}
moto.coloca(PORT[cual]); camYaw = moto.yaw;
const listo = async () => { await avance(.88, 'Últimos retoques'); await calienta(); await avance(1, 'Listo'); await espera(Math.max(.2, 1.4 - (performance.now() - tIni) / 1000)); avanza(1 / 60); raiz.classList.remove('carga', 'abriendo'); $('#entra').disabled = false; $('#entraT').textContent = 'Contrarreloj'; portadaA(pideEntrada() ? 'hola' : 'menu'); guardaTodo(); red.abre(cambioCuenta).catch(() => {}); ult = performance.now(); if (!window.__parado) requestAnimationFrame(cuadro); };
window.__juego = { cercano, fant, ponCircuito, get circuito() { return cual; }, rivales, cartera, partida, get fin() { return fin; }, get desafio() { return desafio; }, get prueba() { return prueba; }, get gp() { return gp; }, moto, modelo, taller, carrera, avanza, ACC, A, r, estelas, ctl, piloto, cam, mar, ponLiebre, paso, get niv() { return niv; }, get pausa() { return pausa; }, get calidad() { return calidad; }, get camY() { return camY; }, get ms() { return ms; } };
listo();
document.addEventListener('visibilitychange', () => { if (document.hidden && !portada && !fin && !pausa && !(panel && auto)) ACC.pausa(true); if (son.c) document.hidden ? son.c.suspend() : son.c.resume(); });
