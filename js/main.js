import * as THREE from 'three';
import { A, MARES, INICIAL } from './ajustes.js';
import { avanzaOlas, Estelas } from './agua.js';
import { linea, NL, LARGO, boyas, rampas, mod, relieve, mapa, usa, cual, CIRCUITOS, PLANO, cercano } from './circuito.js';
import { Moto, TURBO, TRUCOS, ORDEN, dificil } from './moto.js';
import { Carrera, HZ, marcaDe, mejorDe, ponMejor, usaCuenta } from './carrera.js';
import { red, limpiaCod } from './red.js';
import { Sala, Remotos, MAXIMO } from './sala.js';
import { Cartera, PRUEBAS as DE_PRUEBA, PREMIO, PREMIO_RACHA, PERLAS_RACHA } from './cartera.js';
import { feo, sano, creible } from './seguro.js';
import { trazo } from './trazos.js';
import { bandera } from './paises.js';
import { DENTRO_DE, salidas, sal, copia as alPortapapeles } from './navegador.js';
import { pronto, LANZA, CAMINO, PISTA } from './lanzamiento.js';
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
import { carga, guarda, hazPanel } from './panel.js';

const $ = s => document.querySelector(s), raiz = $('#juego'), DT = 1 / 120;
carga(DE_PRUEBA); // fuera de las pruebas la física es siempre la de serie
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
const estelas = new Estelas(), mar = new Mar(r, escena, U, estelas), moto = new Moto(estelas), CASAS = { bruma: CASA, coliseo: CASA2, selva: CASA3, parque: CASA4, venecia: CASA5 }, carrera = new Carrera(moto, cual), piloto = new Piloto(moto, { trucos: ['der', 'arr', 'aba', 'izq'] });
await avance(.78, 'Sacando las motos del garaje');
const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, taller = Taller.lee(), cartera = new Cartera(guardado('splashjet.cartera'));
if (!guardado('splashjet.cartera')) { if (guardado('splashjet.taller')) for (const k in taller) cartera.da(k, taller[k]); } // quien ya jugaba conserva lo que llevaba puesto
cartera.depura(taller, Taller.BASE);
const modelo = new ModeloMoto(false, taller), fant = new ModeloMoto(true), agua = new Agua(escena, U), bots = new Rivales(estelas, c => new ModeloMoto(false, c, true).ligera()), remotos = new Remotos(estelas, c => new ModeloMoto(false, c, true).ligera()), sala = new Sala(q => salaDice(q)); let rivales = bots; let modo = 'crono', fin = null, gp = null, desafio = null, marAntes = null; mar.canales(mundo.grupo, mundo.aguas, AGUAS[cual]); carrera.cambia(cual); escena.add(modelo.g, fant.g); fant.g.visible = false; const plata = hazPlataforma(mar.u); escena.add(plata);
let liebre = null; // moto de prueba
const son = new Sonido(); let portada = true, pausa = false, vistaPrev = null, panel = null, auto = true, t = 0;

// ---------- pantalla ----------
const NIVC = { auto: 1, fluido: 4, alto: 0 }; let calidad = 'auto'; try { calidad = localStorage.getItem('splashjet.calidad') || 'auto'; } catch {} if (!(calidad in NIVC)) calidad = 'auto'; let niv = NIVC[calidad]; const nit = new Nitidez(niv); let W = 1, H = 1, Z = 1;
const ctl = new Controles(raiz, { truco: id => { if (!portada && !(panel && auto)) moto.pideTruco(id); }, accion: k => ACC[k] && ACC[k]() });
// al girar, el móvil avisa antes de tener las medidas buenas: se tapa el cambio, se vuelve a mirar hasta que se quedan quietas y mientras la carrera espera
const VERSION = '1.1'; // sale en Opciones, para saber qué tiene abierto cada uno: subirla en cada entrega
let vert = false, girando = false, tGira = 0, medido = ''; const escribe = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
const cargando = () => raiz.classList.contains('carga') || raiz.classList.contains('abriendo'), medidas = () => [innerWidth, innerHeight, devicePixelRatio].join();
function remide() {
  const [w0] = medido.split(','); if (medidas() === medido || (escribe() && innerWidth === +w0)) return false; // el teclado encoge la ventana, pero no es un giro
  mide(); if (raiz.dataset.vista === 'tiempos') pintaTiempos(false); nit.salta = 1; if (!escribe()) scrollTo(0, 0); if (!cargando() && !eligiendo) dibuja(); return true;
}
function alGirar(e) {
  const antes = vert, tipo = e?.type; remide(); if (tipo !== 'orientationchange' && antes === vert && !girando) return vigila();
  if (!girando) { girando = true; raiz.classList.add('gira'); ctl.dedos([]); } vigila();
}
// Safari de iPhone: la capa del menú se crea con lo que mide la pantalla con las barras puestas y, al esconderlas, no crece (se veía cortado). Cada vez que cambia la medida se tiran las capas y se hacen de nuevo, también cuando las barras ya se han quedado quietas
let tRep = [], porRehacer = false;
function rehaz() {
  if (escribe()) return; const l = [...document.querySelectorAll('#inicio *')].filter(e => e.scrollTop || e.scrollLeft).map(e => [e, e.scrollTop, e.scrollLeft]), q = [$('#inicio'), $('#marcador')];
  raiz.classList.add('rehace'); for (const e of q) e.style.display = 'none'; void raiz.offsetHeight; for (const e of q) e.style.display = ''; for (const [e, y, x] of l) { e.scrollTop = y; e.scrollLeft = x; }
}
const rehazLuego = () => { tRep.forEach(clearTimeout); tRep = [250, 800, 1800, 3200].map((t, i) => setTimeout(() => { if (porRehacer) rehaz(); if (i === 3 && !escribe()) porRehacer = false; }, t)); };
// mira cada poco durante algo más de un segundo; destapa cuando las medidas llevan un rato quietas
function vigila() {
  if (porRehacer) rehazLuego();
  clearInterval(tGira); let n = 0, quieto = 0; tGira = setInterval(() => { const v = vert; if (remide()) { quieto = 0; if (v !== vert && !girando) { girando = true; raiz.classList.add('gira'); ctl.dedos([]); } } else quieto++; if (girando && quieto >= 5) { girando = false; if (!cargando()) ult = performance.now(); rehaz(); raiz.classList.remove('gira'); } if (++n > 24 && !girando) clearInterval(tGira); }, 60);
}
function mide() {
  if (medido) { porRehacer = true; rehazLuego(); } medido = medidas(); W = innerWidth; H = innerHeight; vert = H > W; Z = vert ? Math.max(.8, Math.min(1.9, W / 390, H / 700)) : Math.max(.88, Math.min(1.9, W / 844, H / 390)); if (Math.abs(Z - 1) < .03) Z = 1;
  raiz.classList.toggle('vert', vert); raiz.classList.toggle('bajo', !vert && H / Z < 385); raiz.classList.toggle('estrecho', !vert && W / Z < 720); raiz.classList.toggle('medio', !vert && W / Z < 815); raiz.style.cssText = `--z:${Z}`; $('#ver').textContent = `Versión ${VERSION} · ${W}×${H}`; aplica();
}
function aplica() { r.setPixelRatio(Math.min(devicePixelRatio || 1, NIV[niv])); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); r.getDrawingBufferSize(mar.u.res.value); post.mide(mar.u.res.value.x, mar.u.res.value.y, niv, r.getPixelRatio() / (devicePixelRatio || 1)); const q = niv > 3 ? .3 : niv > 1 ? .28 : niv ? .27 : .26; mar.rt.setSize(Math.max(64, mar.u.res.value.x * q | 0), Math.max(32, mar.u.res.value.y * q | 0)); }
for (const n of ['resize', 'orientationchange', 'pageshow']) addEventListener(n, alGirar); screen.orientation?.addEventListener?.('change', () => alGirar({ type: 'orientationchange' })); window.visualViewport?.addEventListener('resize', alGirar); document.addEventListener('fullscreenchange', alGirar); document.addEventListener('visibilitychange', alGirar); document.addEventListener('focusout', () => setTimeout(alGirar, 50)); mide(); if (navigator.maxTouchPoints > 0) raiz.classList.add('tactil');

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
  if (a.tipo === 'cuenta' && a.n > 3) return; if (a.tipo === 'cuenta') { di(a.n, 'gr', .9); son.nota([440], .14); }
  if (a.tipo === 'ya') { di('¡Ya!', 'gr', .8); son.nota([880], .3); }
  if (a.tipo === 'boya') { pulso('sube'); son.nota([660, 990], .07); }
  if (a.tipo === 'fallo') { pulso('baja'); son.nota([220, 150], .14, 'sawtooth', .16); di(`Boya fallada<small>${a.b.c === 'r' ? 'La roja se pasa por su derecha' : 'La amarilla se pasa por su izquierda'}${a.cala ? '. Motor calado' : ''}</small>`, 'mal', 1.8); }
  if (a.tipo === 'trucoHecho') { pulso('sube'); son.nota([523, 659, 784], .07); di(`${a.truco.nombre}<small>+${a.p} de rendimiento · ${['Impulso', 'Buen impulso', 'Gran impulso', '¡Impulso enorme!'][a.truco.imp > 2.5 ? 3 : a.truco.imp > 1.6 ? 2 : a.truco.imp > 1.2 ? 1 : 0]}</small>`, 'oro'); }
  if (a.tipo === 'trucoCorto') { if (a.p) { pulso('sube'); son.nota([523, 587], .07); } if (a.mal) { pulso('baja'); son.nota([196, 130], .16, 'sawtooth', .14); } di(a.mal ? `¡Mala caída!<small>${a.truco.nombre} sin acabar: pierdes velocidad</small>` : `${a.truco.nombre} por los pelos<small>+${a.p} de rendimiento, sin impulso</small>`, a.mal ? 'mal' : 'oro', 1.5); }
  if (a.tipo === 'scrub') { son.nota([392, 587], .06); di('¡Tumbada!<small>Vuelo bajo y rápido. Endereza antes de caer</small>', 'oro', 1.1); }
  if (a.tipo === 'precarga') { son.nota([330, 660], .06); di('¡Precarga!<small>Salto más alto</small>', 'oro', 1.1); }
  if (a.tipo === 'caida') { pulso('baja'); di(`Al agua<small>${'Golpe demasiado fuerte'}</small>`, 'mal', 1.8); }
  if (a.tipo === 'vuelta' && modo !== 'crono') { if (carrera.vueltaN > VU()) return acaba(); son.nota([523, 659], .1); di(`${carrera.vueltaN === VU() ? 'Última vuelta' : `Vuelta ${carrera.vueltaN}`}<small>${mc(a.t)}</small>`, 'oro', 2.2); return; }
  if (a.tipo === 'vuelta' && !panel) return acabaCrono(a);
  if (a.tipo === 'vuelta') { son.nota(a.record ? [523, 659, 784, 1046] : [523, 523], .1); di(`${mc(a.t)}<small>${a.anula ? 'Vuelta con piloto automático: no cuenta' : a.record ? (a.ant ? `Récord, ${(a.ant - a.t).toFixed(2).replace('.', ',')} s menos` : 'Tu primera marca. Ya corres contra tu sombra') : !carrera.mejor ? 'No se guarda' : `A ${(a.t - carrera.mejor.t).toFixed(2).replace('.', ',')} s de tu mejor vuelta`} · boyas ${a.aciertos} de ${boyas.length}</small>`, a.record ? 'oro' : '', 3.6); }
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
  carrera.cambia(id); carrera.avisos.length = 0; estelas.limpia(); fuera = null; camY = null; if (liebre) ponLiebre(false); moto.coloca(PORT[cual]); copia(antes, moto); dibujaPlano();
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
  pone('#vuelta', carrera.vueltaN ? (desafio ? (desafio.tipo === 'dia' ? 'Reto de hoy' : 'Reto semanal') : modo === 'crono' ? 'Contrarreloj' : `Vuelta ${carrera.vueltaN} de ${VU()}`) : 'Salida'); pone('#crono', mm(carrera.t)); pone('#mejorE', carrera.reto ? carrera.reto.nombre : 'Tu mejor'); pone('#mejor', carrera.contra ? mc(carrera.contra.t) : '–'); const di_ = carrera.corre && carrera.t > 2 ? carrera.dif : null; pone('#dif', di_ == null ? '' : (di_ >= 0 ? '+' : '−') + Math.abs(di_).toFixed(1).replace('.', ',')); $('#dif').className = di_ < 0 ? 'bien' : 'mal';
  $('#vel b').textContent = Math.round(Math.hypot(moto.vel, moto.enAire ? moto.vy : 0) * 3.6); $('#arco').style.strokeDasharray = `${moto.medidor * .75} 100`; const tb = moto.turbo > 0 && !(moto.caido > 0); ind.classList.toggle('turbo', tb); if (tb) $('#turbo').style.strokeDasharray = `${moto.turbo / TURBO * 100} 100`; const tr = moto.truco; $('#esfera').style.background = tr ? `conic-gradient(#ff3a24 ${tr && moto.tTruco / tr.t * 360}deg,#dfe6e8 0)` : ''; ind.classList.toggle('entruco', !!tr); if (tr) pone('#trucoT', tr.nombre); const cal = moto.calado > 0; ind.classList.toggle('calado', cal); pone('#medT', cal ? 'Motor calado' : tb ? 'Impulso' : 'Rendimiento'); { const h = tr && dificil(tr.id), q = !!(h && moto.tTruco < .8 && moto.vuelo > .5); raiz.classList.toggle('repite', q); if (q) pone('#gas .rep', `¿${TRUCOS[h].nombre}?`); } raiz.classList.toggle('aire', moto.enAire && moto.aire > .12 && moto.vuelo > .55 && !moto.truco && moto.caido <= 0);
  pc.clearRect(0, 0, 220, 220); pc.drawImage(fondo, 0, 0); const pt = (x, z, c, q) => { pc.fillStyle = '#04141c'; pc.beginPath(); pc.arc(PX(x), PZ(z), q + 3, 0, 7); pc.fill(); pc.fillStyle = c; pc.beginPath(); pc.arc(PX(x), PZ(z), q, 0, 7); pc.fill(); }; if (b) pt(b.x, b.z, b.c === 'r' ? '#ff2a20' : '#ffc400', 5); if (fg) pt(fg[0], fg[2], '#6fe0ff', 6); if (rivales.activo) { for (const q of rivales.l) pt(q.m.x, q.m.z, q.cfg.c1, 6); if ((tPue -= dt) <= 0) { tPue = .4; pone('#puesto', `${fin ? fin.pos : rivales.puesto()}.º`); } } pt(moto.x, moto.z, '#ffffff', 9);
}

// ---------- acciones ----------
const ACC = {
  entra(m = 'crono') { if (!portada || $('#entra').disabled) return; modo = m; if (MODOS[m] && !desafio) guardaJ('splashjet.ultimo', { m, c: cual }); if (m === 'crono' && red.activa && !red.estado[cual]) red.lista(cual); son.arranca(); son.calla(son.mudo); portada = false; raiz.classList.remove('portada'); portadaA('menu'); ACC.reinicia(1); if (ctl.tactil || navigator.maxTouchPoints > 0) tumba(true); },
  reinicia(int) { if (portada || (modo === 'sala' && int !== 1)) return; if (pausa) ACC.pausa(false); fin = null; raiz.classList.remove('fin', 'pausa'); portadaA('menu'); carrera.reinicia(); prepara(); copia(antes, moto); estelas.limpia(); fuera = null; piloto.nt = 0; if (modo === 'sala') { carrera.salida = 60; di('Esperando a los demás', '', 30); } else { di('3', 'gr', .9); son.nota([440], .14); } camY = null; if (liebre) ponLiebre(true); },
  pausa(v = !pausa) { if (portada || fin) return; if (v && panel) ACC.panel(); pausa = v; ctl.dedos([]); ctl.te.clear(); raiz.classList.toggle('pausa', v); if (v) { son.motor(moto, false); portadaA('pausa'); dibuja(); } else { ult = performance.now(); portadaA('menu'); } },
  menu(q) { if (modo === 'sala' && q !== 1) sala.sale(); gota = 0; pausa = false; fin = null; gp = null; modo = 'crono'; carrera.reto = null; desafio = null; prepara(); raiz.classList.remove('fin'); portada = true; raiz.classList.remove('pausa'); raiz.classList.add('portada'); son.motor(moto, false); carrera.reinicia(); carrera.avisos.length = 0; estelas.limpia(); fuera = null; camY = null; tMsg = 0; moto.coloca(PORT[cual]); copia(antes, moto); ult = performance.now(); portadaA('menu'); },
  recoloca() { if (!portada && !fin) moto.recoloca(); },
  panel() { if (modo === 'sala' || !DE_PRUEBA) return; const p = $('#panel'); if (panel) { p.hidden = true; panel = null; raiz.classList.remove('conpanel'); if (!portada) di('Sigues tú', '', 1); return; } p.hidden = false; raiz.classList.add('conpanel'); panel = hazPanel(p, { cierra: ACC.panel, auto: v => { auto = v; }, liebre: ponLiebre, olvida: () => carrera.olvida(), prueba: DE_PRUEBA, racha: () => { const h = new Date(); h.setDate(h.getDate() - 1); cartera.racha.k = cartera.racha.k && `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; const x = cartera.corre(); guardaTodo(); pintaFichas(); return `Racha: ${cartera.rachaViva} días.${x?.gana ? ` Ganas ${nombreDe(...x.gana)}.` : ''}`; }, monedas: () => { cartera.c += 5000; cartera.p += 100; guardaTodo(); } }); p.querySelector('#pAuto').checked = auto; p.querySelector('#pLiebre').checked = !!liebre; },
  sonido() { son.calla(!son.mudo); raiz.classList.toggle('mudo', son.mudo); },
};
raiz.classList.toggle('mudo', son.mudo); deslizaX($('#tLista'), '.filas, .ops1');
$('#bPanel').onclick = ACC.panel; $('#bPanel').hidden = !DE_PRUEBA; $('#bPausa').onclick = () => ACC.pausa();
// horizontal a la fuerza: solo se puede a pantalla completa y tras un toque (Android). En iPhone no existe: ahí el juego se ve bien de las dos formas
let sinTumba = !screen.orientation?.lock;
function tumba(siempre) { const e = document.documentElement; if (sinTumba && !siempre) return; const pon = () => { if (!sinTumba) screen.orientation.lock('landscape').catch(() => { sinTumba = true; }); }; if (document.fullscreenElement) return pon(); try { e.requestFullscreen?.({ navigationUI: 'hide' }).then(pon).catch(() => {}); } catch {} }
// en cualquier toque con el móvil en vertical; no en los que abren otra ventana o el teclado, que necesitan el gesto para ellos
raiz.addEventListener('click', e => { if (vert && navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches && !e.target.closest('#hGoogle,#oPant,a,input,select,label,form,[data-am],#panel')) tumba(); }, true);
function deslizaX(caja, cual) { caja.addEventListener('wheel', e => { const q = e.target.closest(cual); if (q && !e.shiftKey) q.scrollLeft += e.deltaY; }, { passive: true }); }
const pantalla = () => { try { document.fullscreenElement ? (sinTumba = true, document.exitFullscreen()) : document.documentElement.requestFullscreen?.().catch(() => {}); } catch {} };
// ---------- menú: una sola capa con varias vistas ----------
function portadaA(v) {
  raiz.classList.remove('rehace'); const entrando = v === 'taller' && raiz.dataset.vista !== v; hereda(); if (v === 'amigos' && sala.cod) v = 'sala';   for (const s of document.querySelectorAll('#inicio [data-v]')) s.hidden = s.dataset.v !== v; raiz.dataset.vista = v; quitaPrueba(); pintaSaldo(); if (v === 'misiones') pintaMis(); if (v === 'perlas') pintaPer(); if (v === 'racha') pintaRacha(); if (v === 'retos') pintaRetos(); if (v === 'menu') pintaFichas(); for (const b of ['#nAnt', '#nSig']) $(b).hidden = true; if (v === 'hola') pintaHola(); if (v === 'amigos') { avisoA = ''; pintaAmigos(); traeAmigos(); } if (v === 'sala') { pintaSala(); traeAmigos(); } if (sala.cod && portada) enVista(v === 'sala');
  if (v === 'menu') { for (const [i, c] of [['#fCro', cartera.abierto(cual) ? cual : 'bruma'], ['#fCar', 'selva'], ['#fGp', 'coliseo']]) $(i).src = FOTOS[c]; elegido = cartera.abierto(cual) ? cual : 'bruma'; $('#marca').textContent = CIRCUITOS[elegido]; $('#ficha b').textContent = taller.num; $('#ficha span').textContent = conB(taller.pais, taller.nick || 'Tu nick'); }
  if (v === 'tiempos') { verC = elegido; avisoR = ''; pintaTiempos(); } if (v === 'crono' || v === 'carrera' || v === 'gp') pintaCar(v); if (v === 'menu') { const n = Object.values(trofeos).filter(Boolean).length; $('#eCar').textContent = `Nivel ${NIVELES[sel.nivel]}`; $('#eGp').textContent = !gpAbierto() ? `${LANZA.filter(c => !cartera.abierto(c)).length === 1 ? 'Falta 1 circuito' : `Faltan ${LANZA.filter(c => !cartera.abierto(c)).length} circuitos`}` : n ? `${n} de 3 trofeos` : 'Gana tu primer trofeo'; pintaSigue(); }
  for (const b of document.querySelectorAll('#rail button, #bOp')) b.setAttribute('aria-current', b.dataset.ir === (['crono', 'carrera', 'gp', 'racha', 'retos', 'amigos', 'sala'].includes(v) ? 'menu' : v));
  if (v === 'opciones') pintaOp(); if (v === 'taller') { if (pes === 'nick' || pes === 'trofeos') pes = 'moto'; if (entrando) { const n = nuevas().find(([k]) => k !== 'modelo'); if (n) { pes = ['moto', 'piloto', 'ropa'].find(p => Taller.FILAS[p].some(q => q[0] === n[0])) || pes; fil[pes] = n[0]; } } aPes(pes); giroT = 0; mirado(); $('#nGar').hidden = true; }
}
let elegido = cual, pes = 'moto'; const fil = {}, pintaT = () => { const l = $('#tLista'), xs = ['.filas', '.ops1'].map(q => l.querySelector(q)?.scrollLeft || 0), de = l.dataset.d; if (pes === 'trofeos') l.innerHTML = `<div class="tros">${Object.entries(NIVELES).map(([k, n]) => `<div class="${trofeos[k] ? 'si' : ''} ${k}"><svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H3.500c0 4 1.500 5.500 4 5.500M17 5h3.500c0 4-1.500 5.500-4 5.500M12 14v4M8 21h8M9.500 18h5V21"/></svg><b>${n}</b><span>${trofeos[k] ? (trofeos[k] > 1 ? `Ganado ${trofeos[k]} veces` : 'Ganado') : 'Por ganar'}</span></div>`).join('')}</div>`; else Taller.pintaTaller(l, pes, { ...taller, ...prueba }, (k, x) => cartera.precio(k, x), fil[pes], (k, x) => cartera.puede(k, x)); l.dataset.d = pes + (fil[pes] || ''); ['.filas', '.ops1'].forEach((q, i) => { const e = l.querySelector(q); if (e && de?.startsWith(pes) && (!i || de === l.dataset.d)) e.scrollLeft = xs[i]; else if (e) { const b = e.querySelector('[aria-pressed=true],[aria-selected=true]'); if (b) e.scrollLeft = b.offsetLeft - e.clientWidth / 2; } }); for (const b of document.querySelectorAll('#tPes button')) b.setAttribute('aria-pressed', b.dataset.p === pes); placaNave(); };
// probar algo que aún no es tuyo: se ve puesto, con su precio, y no se queda hasta comprarlo
const NUM = Taller.NUM; let prueba = null; const quitaPrueba = () => { if (prueba) { prueba = null; modelo.viste(taller); } $('#compra').hidden = true; }, nombreDe = (k, v) => [...Taller.FILAS.moto, ...Taller.FILAS.piloto].find(d => d[0] === k)[3][v];
const NAVES = Object.keys(Taller.FILAS.moto[0][3]), naveVista = () => prueba?.modelo || taller.modelo, seca = (k, v) => k === 'modelo' && cartera.precio(k, v)?.[0] === 'r'; // las de la racha salen tapadas
function pasaNave(d) { const m = NAVES[(NAVES.indexOf(naveVista()) + d + NAVES.length) % NAVES.length]; quitaPrueba(); if (cartera.precio('modelo', m)) pruebaT('modelo', m); else { Taller.cambia(taller, 'modelo', m); visteT(); } tocaT = 1.5; }
// con la pestaña Moto: nombre de la nave que se ve y cuántas hay
function placaNave() { const ver = pes === 'moto' && enTaller(); for (const b of ['#nAnt', '#nSig']) $(b).hidden = !ver; if (!ver || (prueba && !prueba.modelo)) return; if (!prueba) { $('#compra b').textContent = nombreDe('modelo', taller.modelo); $('#compra span').textContent = `Nave ${NAVES.indexOf(taller.modelo) + 1} de ${NAVES.length}`; $('#bCompra').hidden = true; $('#compra').className = 'mia'; $('#compra').hidden = false; } }
const barra = k => `<i class="bar"><i style="width:${Math.min(100, k * 100)}%"></i></i>`;
function pruebaRacha(k, v, n) { const h = cartera.rachaViva; $('#compra b').textContent = seca(k, v) ? 'Nave sorpresa' : nombreDe(k, v); $('#compra span').innerHTML = `${h} de ${n} días${barra(h / n)}`; $('#bCompra').textContent = 'Ver mi racha'; $('#bCompra').classList.remove('pri'); }
// lo que aún no ha salido: la nave se ve en silueta; las de la racha, tapadas
const SOMBRA = Object.fromEntries(['c1', 'c2', 'c3', 'c4', 'chal', 'neo', 'cas', 'bot', 'pelo', 'piel'].map(k => [k, '#04090d'])), deRacha = m => Object.values(PREMIO_RACHA).some(q => q[0] === 'modelo' && q[1] === m);
function pruebaPronto(k, v) { modelo.viste({ ...taller, ...prueba, ...(k !== 'modelo' ? {} : deRacha(v) ? { modelo: 'lona' } : { ...SOMBRA, dibujo: 'liso', acabado: 'mate', extra: 'nada' }) }); $('#compra b').textContent = k === 'modelo' ? 'Próximamente' : nombreDe(k, v); $('#compra span').textContent = k === 'modelo' ? `Nave ${NAVES.indexOf(v) + 1} de ${NAVES.length}` : 'Próximamente'; $('#bCompra').hidden = true; $('#compra').className = 'mia pr'; $('#compra').hidden = false; tocaT = 3; pintaT(); }
function pruebaT(k, v) { prueba = { [k]: v }; if (cartera.precio(k, v)[0] === 's') return pruebaPronto(k, v); modelo.viste({ ...taller, ...prueba, ...(seca(k, v) ? { modelo: 'lona' } : {}) }); $('#compra').className = ''; $('#bCompra').hidden = false; if (cartera.precio(k, v)[0] === 'r') { pruebaRacha(k, v, cartera.precio(k, v)[1]); $('#compra').hidden = false; tocaT = 3; return pintaT(); } const [m, n] = cartera.precio(k, v), falta = n - cartera[m]; $('#compra b').textContent = nombreDe(k, v); $('#compra span').innerHTML = falta > 0 ? `Te faltan ${Taller.ico(m)}${NUM(falta)}${barra(cartera[m] / n)}` : 'Así te quedaría'; $('#bCompra').innerHTML = falta > 0 ? 'Conseguir' : `Comprar ${Taller.ico(m)}${NUM(n)}`; $('#bCompra').classList.toggle('pri', falta <= 0); $('#compra').hidden = false; tocaT = 3; pintaT(); }
function compraT() { const [k, v] = Object.entries(prueba)[0], [m] = cartera.precio(k, v); if (!cartera.compra(k, v)) return portadaA(m === 'r' ? 'racha' : m === 'c' ? 'misiones' : 'perlas'); Taller.cambia(taller, k, v); prueba = null; $('#compra').hidden = true; son.nota([523, 659, 784, 1046], .09); visteT(); pintaSaldo(); }
const visteT = () => { Taller.guarda(taller); modelo.viste(taller); guardaTodo(); pintaT(); };
// quien ya corrió en un circuito lo tiene abierto
function hereda() { for (const c in CAMINO) if (!cartera.abierto(c) && marcaDe(c) && cartera.abre(c)) guardaJ('splashjet.cartera', cartera.saca()); }
const gpAbierto = () => LANZA.every(c => cartera.abierto(c)), CANDADO = '<svg class="can" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/></svg>';
function anda(que) { const c = cartera.anda(que, cual); if (c) fin.abre = c; else { const s = cierra(), q = s && cartera.camino(s); if (q && q.que === que && q.de === cual) fin.falta = `${veces(q)} y se abre ${CIRCUITOS[s]}`; } }
// ---------- con amigos: lista por código y salas privadas ----------
const VU = () => modo === 'sala' ? sala.r?.v || remotos.V : VUELTAS, enlace = { tipo: '', cod: '' }; { const q = new URLSearchParams(location.search); for (const t of ['sala', 'amigo']) if (q.has(t)) { enlace.tipo = t; enlace.cod = limpiaCod(q.get(t)); q.delete(t); } if (enlace.tipo) try { history.replaceState(null, '', location.pathname + (String(q) ? '?' + String(q).replace(/=(?=&|$)/g, '') : '')); } catch {} }
const miFicha = () => ({ nick: sano(taller.nick) || `Piloto ${taller.num}`, num: taller.num, modelo: taller.modelo }), miFichaS = () => { const { nick, num } = miFicha(); return { nick, num, a: JSON.stringify(Taller.aspecto(taller)) }; };
let avisoA = '', gA = null, ocupado = 0, vistoAv = ''; const crea = (t, x = '', d = {}, c = '') => { const e = document.createElement(t); e.textContent = x; e.className = c; for (const k in d) e.dataset[k] = d[k]; return e; }; // siempre textContent: el nick lo escribe otra persona
function vaEnlace() { const { tipo, cod } = enlace; if (!seQueda || !cod || !red.uid || !portada) return; enlace.cod = ''; portadaA('amigos'); tipo === 'sala' ? entraSala(cod) : pideAmigo(cod); }
const diA = t => { avisoA = t; for (const q of ['#amMsg', '#saMsg']) $(q).textContent = t; };
async function traeAmigos() { if (!red.uid) return; try { await red.ficha(miFicha()); gA = await red.amigos(); vistoAv = [...gA.p.map(x => x.uid), ...gA.v.map(x => x.uid + x.cod)].sort().join(); if (/^No se han podido/.test(avisoA)) diA(''); } catch { diA('No se han podido cargar tus amigos. Mira la conexión.'); } if (raiz.dataset.vista === 'amigos') pintaAmigos(); if (raiz.dataset.vista === 'sala') pintaSala(); pintaGlobo(); }
const pintaGlobo = () => { const n = gA && red.uid ? gA.p.length + gA.v.length : 0; $('#nAmi').hidden = !n; $('#nAmi').textContent = n; };
// mientras se mira el menú, cada 20 s: ¿alguien me invita o me pide amistad?
async function miraAvisos() { if (document.hidden || !portada || !red.uid || !['menu', 'amigos', 'sala'].includes(raiz.dataset.vista)) return; try { const q = (await red.avisos()).sort().join(); if (q !== vistoAv) await traeAmigos(); } catch {} } setInterval(miraAvisos, 20000);
function pintaAmigos() {
  const u = red.uid; $('#amB').hidden = !u; $('#amNo').hidden = !!u; if (!u) { $('#amNo p').textContent = red.activa ? 'Para jugar con amigos hace falta una cuenta: así te encuentran y no pierdes la lista.' : 'Las salas funcionan en splashjet.app, con tu cuenta.'; $('#amNo button').hidden = !red.activa; return; }
  $('#amCod').textContent = red.cod || '······'; $('#amMsg').textContent = avisoA; const g = gA || { a: [], p: [], e: [], v: [] }, li = (x, t, ...b) => { const e = crea('li'); e.append(crea('b', x.num || '–'), crea('span', x.nick), crea('small', t), ...b); return e; }, bo = (t, am, x, c = '') => crea('button', t, { am, u: x.uid, ...(x.cod ? { cod: x.cod } : {}) }, c);
  $('#amL').replaceChildren(...g.v.map(x => li(x, 'Te invita a su sala', bo('Entrar', 'va', x, 'pri'))), ...g.p.map(x => li(x, 'Quiere ser tu amigo', bo('Aceptar', 'si', x, 'pri'), bo('No', 'no', x))), ...g.a.map(x => li(x, Taller.FILAS.moto[0][3][x.modelo] || '', bo('Quitar', 'quita', x))), ...g.e.map(x => li(x, 'Aún no ha aceptado', bo('Cancelar', 'no', x)))); if (!$('#amL').children.length) $('#amL').append(crea('p', gA ? 'Aún no tienes amigos. Pásales tu código o pide el suyo.' : 'Cargando…'));
}
async function comparte(t, q) { const url = `${location.origin}${location.pathname}?${q}`; try { if (navigator.share) return await navigator.share({ text: t, url }); await navigator.clipboard.writeText(`${t} ${url}`); diA('Copiado. Pégalo donde quieras.'); } catch (e) { if (e?.name !== 'AbortError') diA(`Pásale el código a mano: ${q.split('=')[1]}`); } }
async function pideAmigo(cod) { if (ocupado) return; ocupado = 1; diA('Buscando…'); let r; try { r = await red.agrega(cod); } catch { r = 'red'; } ocupado = 0; diA({ mal: 'El código tiene 6 letras y números.', nadie: 'No hay nadie con ese código.', yo: 'Ese es tu propio código.', ya: 'Ya sois amigos.', amigos: '¡Ya sois amigos!', pedido: 'Petición enviada. Cuando acepte, saldrá en tu lista.' }[r] || 'No se ha podido. Mira la conexión y prueba otra vez.'); if (r === 'pedido' || r === 'amigos') $('#cAmi').value = ''; await traeAmigos(); }
async function creaSala() { if (ocupado) return; ocupado = 1; diA('Abriendo la sala…'); try { await sala.crea(miFichaS(), { c: cartera.abierto(cual) ? cual : 'bruma', mar: 'Normal', v: 1 }); diA(''); portadaA('sala'); } catch { diA('No se ha podido abrir la sala. Prueba otra vez.'); } ocupado = 0; }
async function entraSala(cod) { if (ocupado) return; if (cod.length !== 6) return diA('El código tiene 6 letras y números.'); ocupado = 1; diA('Entrando…'); try { const r = await sala.entra(cod, miFichaS()); diA({ nadie: 'Esa sala ya no existe.', llena: `La sala está llena: caben ${MAXIMO}.` }[r] || ''); if (!r) { $('#cSala').value = ''; portadaA('sala'); } } catch { diA('No se ha podido entrar. Prueba otra vez.'); } ocupado = 0; }
let enS = null; function enVista(l) { if (l === enS) return; enS = l; sala.mio(l ? { ...miFichaS(), l } : { l }); }
function salaDice(q) {
  if (q === 'fin') { enS = null; const c = modo === 'sala' && !portada; if (c) { modo = 'crono'; ACC.menu(); } if (c || raiz.dataset.vista === 'sala') portadaA('amigos'); return diA('La sala se ha cerrado.'); }
  if (q === 'r' && sala.r.n > sala.n) { sala.n = sala.r.n; if (raiz.dataset.vista === 'sala' && sala.corren.includes(red.uid)) return vaSala(); } if (raiz.dataset.vista === 'sala') pintaSala();
}
const cirS = () => Object.hasOwn(CIRCUITOS, sala.r.c) ? sala.r.c : 'bruma', marS = () => Object.hasOwn(MARES, sala.r.mar) ? sala.r.mar : 'Normal';
function vaSala() { diA(''); const n = sala.r.n; eligeCircuito(cirS(), () => { if (!sala.cod || !portada) return; gp = null; carrera.reto = null; desafio = null; enS = null; ACC.entra('sala'); sala.mio({ n, l: false }); }); }
function pintaSala() {
  if (!sala.r) return; const mia = sala.mia, g = sala.gente, r = sala.r, listos = g.filter(x => x.on && x.l).length; $('#saCod').textContent = sala.cod; $('#saMsg').textContent = avisoA;
  $('#saL').replaceChildren(...g.map(x => { const e = crea('li', '', {}, x.uid === red.uid ? 'yo' : ''); e.append(crea('b', x.num || '–'), crea('span', x.nick), crea('small', !x.on ? 'Sin conexión' : x.l ? (x.uid === sala.de ? 'Manda en la sala' : 'Listo') : 'Corriendo o en el garaje')); if (mia && x.uid !== red.uid) e.append(crea('button', 'Echar', { am: 'echa', u: x.uid })); return e; }),
    ...(gA?.a || []).filter(x => !sala.j[x.uid] && g.length < MAXIMO).map(x => { const e = crea('li', '', {}, 'inv'); e.append(crea('b', x.num || '–'), crea('span', x.nick), crea('small', 'Amigo'), crea('button', invitados.has(x.uid + sala.cod) ? 'Invitado' : 'Invitar', { am: 'inv', u: x.uid })); return e; }));
  const op = (t, k, l, v) => `<div class="op"><span>${t}</span><div>${l.map(([a, n]) => mia ? `<button data-am="${k}" data-x="${a}" aria-pressed="${String(v) === String(a)}">${n}</button>` : String(v) === String(a) ? `<b>${n}</b>` : '').join('')}</div></div>`;
  $('#saR').innerHTML = `<div class="saF"><img src="${FOTOS[cirS()]}" alt=""><b>${CIRCUITOS[cirS()]}</b></div>` + (mia ? op('Circuito', 'c', LANZA.filter(c => cartera.abierto(c)).map(c => [c, CIRCUITOS[c]]), r.c) : '') + op('Mar', 'mar', Object.keys(MARES).map(k => [k, k]), marS()) + op('Vueltas', 'v', [[1, '1'], [2, '2'], [3, '3']], r.v);
  $('#saVa').hidden = !mia; $('#saVa').disabled = listos < 2; $('#saVa').textContent = listos < 2 ? 'Esperando gente' : `Empezar (${listos})`; $('#saEs').hidden = mia; $('#saEs').textContent = g.some(x => x.n === r.n && !x.l && x.on && r.n) ? 'Hay una carrera en marcha. Entras en la siguiente.' : 'Empieza quien ha creado la sala.';
}
const invitados = new Set();
async function toqueAmigos(b) {
  const { am, u, cod, x } = b.dataset; if (am === 'crea') return creaSala(); if (am === 'entra') return entraSala(limpiaCod($('#cSala').value)); if (am === 'pide') return pideAmigo(limpiaCod($('#cAmi').value)); if (am === 'mio') return red.cod && comparte('Añádeme en SPLASH JET:', 'amigo=' + red.cod); if (am === 'comp') return comparte('Entra en mi carrera de SPLASH JET:', 'sala=' + sala.cod);
  if (am === 'sale') { await sala.sale(); enS = null; return portadaA('amigos'); } if (am === 'empieza') { b.disabled = true; return sala.empieza(); } if (am === 'echa') return sala.b.D.remove(sala.ref('j/' + u)).catch(() => {}); if (am === 'c' || am === 'mar') return sala.reglas({ [am]: x }); if (am === 'v') return sala.reglas({ v: +x });
  try { if (am === 'inv') { b.disabled = true; await red.invita(u, sala.cod); invitados.add(u + sala.cod); return pintaSala(); } if (am === 'va') { red.borraInv(u).catch(() => {}); return entraSala(cod); } if (am === 'quita' && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; return; } b.disabled = true; await (am === 'si' ? red.acepta(u) : red.quita(u)); await traeAmigos(); } catch { diA('No se ha podido. Prueba otra vez.'); traeAmigos(); }
}
for (const [i, am] of [['#cSala', 'entra'], ['#cAmi', 'pide']]) { $(i).addEventListener('input', e => { e.target.value = limpiaCod(e.target.value); }); $(i).addEventListener('keydown', e => { if (e.key === 'Enter') { e.target.blur(); toqueAmigos({ dataset: { am } }); } }); $(i).addEventListener('focusout', () => scrollTo(0, 0)); }
// en la sala mandan los ajustes de serie: la física es la misma para todos
function preparaSala() { marAntes ||= { ...A }; for (const k in INICIAL) if (!/^(cam|desen|ola)/.test(k)) A[k] = INICIAL[k]; Object.assign(A, MARES[marS()]); raiz.classList.add('encarrera'); carrera.cuenta = false; carrera.conMar = false; bots.para(); for (const q of bots.l) if (q.mod) escena.remove(q.mod.g); if (liebre) ponLiebre(false); rivales = remotos; remotos.empieza(moto, sala); carrera.sPrev = moto.pista / NL * LARGO; for (const q of remotos.l) escena.add(q.mod.g); tEsp = 0; }
let tEsp = 0, firS = '';
function enSala(dt) {
  const r = sala.r; if (!sala.cod || !r) return; if (carrera.salida > 0) { const q = -remotos.t; if (remotos.t0) { if (carrera.salida > 30) tMsg = 0; if (Math.abs(q - carrera.salida) > .15) carrera.salida = Math.max(.001, q); } else { carrera.salida = 60; tEsp += dt; if (sala.mia && r.n === remotos.n && (tEsp > 25 || (tEsp > .5 && sala.corren.every(u => !sala.j[u]?.on || sala.j[u].n === r.n)))) { tEsp = -5; sala.reglas({ t0: Math.round(sala.ahora() + 4200) }); } } }
  remotos.manda(dt); if (fin && raiz.dataset.vista === 'resultado') { const f = JSON.stringify(remotos.tabla()); if (f !== firS) resultadoSala(); }
}
function acabaSala() { remotos.llegada(); const pos = remotos.puesto(); fin = { sala: 1, pos }; di(`${pos}.º<small>${pos === 1 ? '¡Has ganado!' : 'Meta'}</small>`, pos === 1 ? 'gr oro' : 'gr', 2.2); son.nota(pos === 1 ? [523, 659, 784, 1046] : [523, 440], .13); raiz.classList.add('fin'); ctl.dedos([]); suma('carrera'); premia(PREMIO.vuelta * VU()); rachaDeHoy(); tFin = 2; }
function resultadoSala() { const l = remotos.tabla(); firS = JSON.stringify(l); const pos = l.findIndex(q => q.yo) + 1; $('#rTit').textContent = pos === 1 ? '¡Has ganado!' : `Has llegado ${pos}.º`; $('#rTabla').replaceChildren(...l.map((q, i) => fila(q.yo ? 'yo' : '', [['i', q.fuera ? '–' : i + 1], ['b', q.yo ? taller.num : q.num || '–'], ['span', q.yo ? miNombre() : q.nombre], ['small', q.t ? '' : q.fuera ? 'Se ha ido' : 'Corriendo…'], ['strong', q.t ? mc(q.t) : '']]))); $('#rSigue').textContent = 'Volver a la sala'; if (raiz.dataset.vista !== 'resultado') { raiz.classList.add('pausa'); portadaA('resultado'); } }
// ---------- monedas y misiones ----------
let vS = null, nS = 0; const escribeS = (c, p) => { $('#saldo').innerHTML = `<span>${Taller.ico('c')}${NUM(c)}</span><span>${Taller.ico('p')}${NUM(p)}</span>`; };
function pintaSaldo() { // al volver al menú, lo ganado sube contando
  const de = vS, a = { c: cartera.c, p: cartera.p }, n = cartera.porCobrar; $('#nMis').hidden = !n; $('#nMis').textContent = n; pintaNuevo(); if (!portada) return; vS = a; const yo = ++nS;
  if (!de || (a.c <= de.c && a.p <= de.p) || quieto() || window.__fijo) { escribeS(a.c, a.p); return; }
  const t0 = performance.now() + 250, da = () => { if (yo !== nS) return; const k = Math.max(0, Math.min(1, (performance.now() - t0) / 700)), e = 1 - (1 - k) ** 3; escribeS(Math.round(mez(de.c, a.c, e)), Math.round(mez(de.p, a.p, e))); $('#saldo').classList.toggle('sube', k < 1); if (k < 1) requestAnimationFrame(da); else son.nota([988, 1318], .06, 'triangle', .16); }; da();
}
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// aviso en el Garaje: ya te llega para algo que antes no podías comprar
let visto = null; const mirado = () => { visto = { c: cartera.c, p: cartera.p }; guardaJ('splashjet.garaje', visto); }, nuevas = () => { visto ||= leeJ('splashjet.garaje', { c: 0, p: 0 }); if (cartera.c < visto.c || cartera.p < visto.p) { visto = { c: Math.min(visto.c, cartera.c), p: Math.min(visto.p, cartera.p) }; guardaJ('splashjet.garaje', visto); } return cartera.nuevas(visto.c, visto.p); };
function pintaNuevo() { $('#nGar').hidden = enTaller() || !nuevas().length; }
function pintaMis() {
  if (cartera.renueva()) guardaTodo(); const pre = (c, p) => `${c ? Taller.ico('c') + c : ''}${p ? ' ' + Taller.ico('p') + p : ''}`, l = $('#mLista');
  l.innerHTML = [['dia', 'Hoy'], ['semana', 'Esta semana']].map(([t, n]) => `<section><h3>${n}<small>${cartera.queda(t)}</small></h3>${cartera.misiones(t).map(m => `<div class="mi${m.ya ? ' ya' : ''}"><p>${m.tx}</p><div class="ba"><i style="width:${m.n / m.de * 100}%"></i><b>${m.n} de ${m.de}</b></div>${m.ya ? '<em>Cobrada</em>' : `<button data-cobra="${t}" data-m="${m.id}" ${m.hecha ? 'class="pri"' : 'disabled'} aria-label="Cobrar">${pre(m.c, m.p)}</button>`}</div>`).join('')}${t === 'dia' ? `<div class="mi ex${cartera.dia.ya ? ' ya' : ''}"><p>Completa las tres de hoy</p>${cartera.dia.ya ? '<em>Cobrada</em>' : `<button data-cobra="dia" data-m="todas" ${cartera.diaListo ? 'class="pri"' : 'disabled'} aria-label="Cobrar">${pre(0, PREMIO.dia)}</button>`}</div>` : ''}</section>`).join('');
}
function pintaFichas() {
  const n = cartera.rachaViva, r = cartera.reto('dia'); $('#bRacha').innerHTML = `${Taller.ico('r')}<span>${n ? `Racha <b>${n} ${n === 1 ? 'día' : 'días'}</b>` : 'Empieza tu racha'}</span>`; $('#bRacha').classList.toggle('hoy', cartera.corridoHoy);
  $('#bRetos').innerHTML = `<span>Reto de hoy <b>${r.m === 3 ? 'hecho' : cartera.queda('dia').replace(/^\S+ /, '')}</b></span>${r.m ? `<i class="med m${r.m}" aria-label="${MEDALLA[r.m]}"></i>` : ''}`;
}
// ---------- qué toca ahora: el botón de correr repite lo último y la tarjeta de al lado dice qué viene ----------
const MODOS = { crono: 'Contrarreloj', carrera: 'Carrera', gp: 'Gran Premio' };
function loUltimo() { const u = leeJ('splashjet.ultimo', { m: 'crono', c: cual }); if (!MODOS[u.m] || (u.m === 'gp' && !gpAbierto())) u.m = 'crono'; if (!Object.hasOwn(CIRCUITOS, u.c) || !cartera.abierto(u.c)) u.c = 'bruma'; return u; }
function corre(m, c) { gp = m === 'gp' ? nuevoGp(sel.nivel) : null; carrera.reto = null; eligeCircuito(m === 'gp' ? PRUEBAS[0][0] : c, () => ACC.entra(m)); }
const marcas = (va, n) => `<i class="tt" role="img" aria-label="${va} de ${n}">${Array.from({ length: n }, (_, i) => `<i${i < va ? ' class="s"' : ''}></i>`).join('')}</i>`;
const cierra = () => LANZA.find(c => !cartera.abierto(c)), veces = (q, en = '') => q.que === 'podio' ? `Sube al podio en una Carrera en ${CIRCUITOS[q.de]}` : `Corre ${q.n - q.va === 1 ? '1 vez' : `${q.n - q.va} veces`}${q.va ? ' más' : ''}${en}`;
function objetivo() {
  const c = cierra(); if (c) { const q = cartera.camino(c), u = loUltimo(); return { tx: `${q.que === 'podio' ? `Sube al podio en ${CIRCUITOS[q.de]}` : veces(q)} y se abre <b>${CIRCUITOS[c]}</b>`, va: q.va, n: q.n, ir: () => corre(q.que === 'podio' ? 'carrera' : u.m === 'gp' || u.c !== q.de ? 'crono' : u.m, q.de) }; }
  const N = Object.keys(NIVELES), k = N.find(k => !trofeos[k]); if (k) return { tx: `Gana el Gran Premio <b>${NIVELES[k]}</b>`, va: N.filter(k => trofeos[k]).length, n: N.length, ir: () => { sel.nivel = k; guardaJ('splashjet.carrera', sel); portadaA('gp'); } };
  const r = cartera.reto('dia'); return r.m < 3 ? { tx: `Reto de hoy: ve a por <b>${['el bronce', 'la plata', 'el oro'][r.m]}</b>`, va: r.m, n: 3, ir: () => portadaA('retos') } : null;
}
function pintaSigue() {
  const u = loUltimo(), o = objetivo(), nv = ` ${NIVELES[sel.nivel]}`; $('#ya small').textContent = u.m === 'gp' ? MODOS.gp + nv : `${MODOS[u.m]}${u.m === 'carrera' ? nv : ''}, ${CIRCUITOS[u.c]}`;
  $('#meta1').hidden = !o; if (o) $('#meta1').innerHTML = `<span>${o.tx}</span>${marcas(o.va, o.n)}`;
}
// tras acabar: un solo paso siguiente, el que más apetece
function pasoSiguiente() {
  if (fin.sala || (gp && gp.n < PRUEBAS.length - 1)) return null; const m = gp ? 'gp' : modo;
  if (fin.abre) return { tx: `Estrenar ${CIRCUITOS[fin.abre]}`, pri: 1, ir: () => { const c = fin.abre; ACC.menu(); corre(m === 'carrera' ? m : 'crono', c); } };
  const n = cartera.porCobrar; if (n) return { tx: n === 1 ? 'Cobrar misión' : `Cobrar ${n} misiones`, ir: () => { ACC.menu(); portadaA('misiones'); } };
  if (m === 'crono' && !desafio && !fin.crono?.anula && !fin.crono?.sucia) { const l = filasR(cual), v = l[l.findIndex(q => q.yo) - 1]; if (v && carrera.reto?.nombre !== v.n) return { tx: `Retar a ${v.n}`, ir: () => { ACC.menu(); verC = cual; elegido = cual; portadaA('tiempos'); reta(v.id); } }; }
  const c = cierra(), q = c && cartera.camino(c); if (q?.que === 'podio' && q.de === cual && m === 'crono') return { tx: `Carrera por el ${CIRCUITOS[c]}`, ir: () => { ACC.menu(); corre('carrera', q.de); } };
  return null;
}
let paso1 = null; function pintaPaso() { paso1 = pasoSiguiente(); const b = $('#rPaso'); b.hidden = !paso1; b.textContent = paso1?.tx || ''; b.classList.toggle('pri', !!paso1?.pri); $('#rSigue').classList.toggle('pri', !paso1?.pri); }
const LONA = '<svg class="lona" viewBox="0 0 120 60" aria-hidden="true"><path d="M6 54C10 34 22 30 34 14c6-8 22-8 28 0 10 13 38 16 50 40-8 4-14-1-21 2s-14-2-21 1-15-2-22 0-14-3-21-1-14 0-21-2z" fill="#1c5f7d" stroke="#0c3a4d" stroke-width="2"/><path d="M34 16c-6 14-8 26-7 38M48 9c-3 16-4 30-3 46M62 15c4 14 6 26 6 40M80 27c5 9 8 18 9 28" stroke="#0f4560" stroke-width="3"/></svg>', ARCO = '<i class="arco" aria-hidden="true"></i>';
function pintaRacha() {
  const n = cartera.rachaViva, hoy = cartera.corridoHoy, { s, d } = cartera.semanaRacha, faltan = 7 - d, P = Taller.ico('p'), dias = x => x === 1 ? '1 día' : `${x} días`;
  const premio = w => { const q = PREMIO_RACHA[w * 7]; return !q || (cartera.suya(...q) && n < w * 7) ? { tx: `${PERLAS_RACHA} perlas`, ico: `<i class="per">${P}</i>` } : { tx: q[0] === 'modelo' && !cartera.suya(...q) ? 'Nave sorpresa' : nombreDe(...q), ico: q[0] === 'dibujo' ? ARCO : cartera.suya(...q) ? '' : LONA }; };
  const w0 = s > 4 ? s - 3 : 1, f = w => { const q = premio(w), ya = n >= w * 7; return `<div class="rp${ya ? ' si' : w === s ? ' ya' : ''}"><small>Semana ${w}</small><b>${q.tx}</b><span>${ya ? 'Conseguido' : w === s ? `Te ${w * 7 - n === 1 ? 'falta' : 'faltan'} ${dias(w * 7 - n)}` : ''}</span>${q.ico}</div>`; };
  $('#raLista').innerHTML = `<p class="rn"><b>${Taller.ico('r')}${n}</b><span><strong>${n === 1 ? 'día seguido' : 'días seguidos'}</strong>${!faltan ? '¡Semana completa! Mañana empieza la siguiente.' : hoy ? 'Hoy ya cuenta. Vuelve mañana.' : n ? 'Corre hoy para no perderla.' : 'Acaba una carrera hoy y empieza tu racha.'}</span></p><h3>Semana ${s}<small>${d} de 7 días</small></h3><div class="rb" role="img" aria-label="Semana ${s}: ${d} de 7 días">${Array.from({ length: 7 }, (_, i) => `<i class="${i < d ? 'si' : i === d && !hoy ? 'toca' : ''}${i === 6 ? ' pre7' : ''}">${i < d ? '<svg viewBox="0 0 24 24"><path d="M5 12.500l5 5L19.500 7"/></svg>' : i === 6 ? '<svg viewBox="0 0 24 24"><path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C8 9 7 4 10 4c2 0 2 5 2 5s0-5 2-5c3 0 2 5-2 5"/></svg>' : i + 1}</i>`).join('')}</div><div class="rps">${[0, 1, 2, 3].map(i => f(w0 + i)).join('')}</div><p>Corre una vez al día. Cada semana completa tiene premio. Si fallas un día te lo perdonamos, uno por semana${cartera.perdon ? '' : ' (el de esta ya está gastado)'}. Estos premios no se compran.</p>`;
}
function pintaRetos() {
  $('#reLista').innerHTML = [['dia', 'Hoy'], ['semana', 'Esta semana']].map(([t, n]) => { const r = cartera.reto(t); return `<section><div class="rf"><img src="${FOTOS[r.c]}" alt="" width="320" height="180"><h3>${n}<small>${cartera.queda(t)}</small></h3><p><b>${CIRCUITOS[r.c]}</b>${NMAR[r.mar]}</p></div><ul>${[1, 2, 3].map(m => { const [c, p] = PREMIO_RETO[t][m]; return `<li class="${r.m >= m ? 'si' : ''}"><i class="med m${m}"></i><b>${mm(r.t[m])}</b><span>${Taller.ico('c')}${c}${p ? ` ${Taller.ico('p')}${p}` : ''}</span></li>`; }).join('')}</ul><div class="rv"><span>${r.mio ? `Tu mejor <b>${mc(r.mio)}</b>` : 'Aún sin tiempo'}</span><button class="pri" data-reto="${t}">Correr</button></div></section>`; }).join('');
}
function pintaPer() {
  const hechos = LANZA.filter(c => cartera.unicos.includes('casa:' + c)).length, tr = Object.keys(NIVELES).filter(k => cartera.unicos.includes('trofeo:' + k)).length, f = (t, p, x = '') => `<li><span>${t}${x ? `<small>${x}</small>` : ''}</span><b>${p}</b></li>`, c = Taller.ico('c'), p = Taller.ico('p');
  $('#pLista').innerHTML = `<section><h3>${c}Conchas</h3><ul>${f('Correr', c + '40 a 240')}${f('Batir tu récord', c + PREMIO.record)}${f('Ganar un Gran Premio', c + PREMIO.gp)}${f('Misiones', c + '100 a 600')}</ul></section><section><h3>${p}Perlas</h3><ul>${f('Las tres misiones del día', p + PREMIO.dia)}${f('Cada misión semanal', p + PREMIO.semana)}${f('Tu primera marca en un circuito', p + PREMIO.casa, `${hechos} de ${LANZA.length} circuitos`)}${f('Primer trofeo de cada nivel', p + '3 a 8', `${tr} de 3 trofeos`)}</ul></section><p>Las dos se ganan jugando. Solo cambian el aspecto: todas las naves corren igual.</p>`;
}
// ---------- partida y cuentas ----------
const sacaTodo = () => ({ taller, trofeos, cartera: cartera.saca() }), partida = new Partida(red, sacaTodo, d => { const t = Taller.valida(d?.taller); cartera.mete(d?.cartera); cartera.depura(t, Taller.BASE); Object.assign(taller, t); for (const k in trofeos) trofeos[k] = +d?.trofeos?.[k] || 0; Taller.guarda(taller); guardaJ('splashjet.trofeos', trofeos); guardaJ('splashjet.cartera', cartera.saca()); modelo.viste(taller); });
function guardaTodo() { guardaJ('splashjet.cartera', cartera.saca()); partida.guarda(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) partida.pendiente(); });
const entrada = v => { try { if (v) localStorage.setItem('splashjet.entrada', v); return localStorage.getItem('splashjet.entrada'); } catch { return 'sin'; } };
const pideEntrada = () => { const e = entrada(); return !e || (e === 'sin' && red.activa && !red.uid); }; // quien entró antes de que hubiera cuentas lo vuelve a ver una vez
let nueva = true; const ERR = { 'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Pulsa «Ya tengo cuenta».', 'auth/invalid-email': 'Ese correo no está bien escrito.', 'auth/weak-password': 'La contraseña necesita 6 caracteres como mínimo.', 'auth/invalid-credential': 'El correo o la contraseña no son correctos.', 'auth/wrong-password': 'El correo o la contraseña no son correctos.', 'auth/user-not-found': 'El correo o la contraseña no son correctos.', 'auth/too-many-requests': 'Demasiados intentos. Espera un poco y prueba otra vez.', 'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/popup-blocked': 'El navegador ha bloqueado la ventana de Google. Permítela y prueba otra vez.' };
const diHola = t => { $('#hMsg').textContent = t; }, intenta = async f => { diHola('Un momento…'); try { await f(); diHola(''); return true; } catch (e) { diHola(ERR[e?.code] ?? 'No se ha podido entrar. Mira la conexión y prueba otra vez.'); return false; } };
// dentro de Instagram y parecidas: primero, salir al navegador de verdad. Quien prefiera quedarse juega en vertical
let seQueda = !DENTRO_DE; const TXH = [$('.hoT h2').textContent, $('.hoT p').textContent], miEnlace = () => location.origin + location.pathname + (enlace.cod ? `?${enlace.tipo}=${enlace.cod}` : '');
function pintaHola(correo = false) {
  const x = !seQueda; $('#hoX').hidden = !x; $('.hoT .priv').hidden = x; $('.hoT h2').textContent = x ? 'Ábrelo en tu navegador' : TXH[0]; $('.hoT p').textContent = x ? `Estás dentro de ${DENTRO_DE}. Aquí la pantalla no gira y no se puede entrar con Google. En tu navegador sí, y tu partida se guarda mejor.` : TXH[1];
  if (x) { $('#hoB').hidden = $('#hoF').hidden = true; diHola(''); $('#xAbre').href = salidas(miEnlace())[0]; $('#xAbre').textContent = 'Abrir en mi navegador'; return; }
  $('#hGoogle').hidden = !!DENTRO_DE; $('#hoB').hidden = correo; $('#hoF').hidden = !correo; diHola(''); for (const b of ['#hGoogle', '#hCorreo']) $(b).disabled = !red.activa; $('#hPronto').hidden = red.activa; $('#hVa').textContent = nueva ? 'Crear mi cuenta' : 'Entrar'; $('#hCambia').textContent = nueva ? 'Ya tengo cuenta' : 'Crear una cuenta'; $('#hOlvido').hidden = nueva; $('#hClave').autocomplete = nueva ? 'new-password' : 'current-password'; }
$('#hoF').addEventListener('submit', e => { e.preventDefault(); intenta(() => red.correo($('#hMail').value.trim(), $('#hClave').value, nueva)).then(b => { if (b) $('#hClave').value = ''; }); });
async function cambioCuenta() { const u = red.uid; if (u) entrada('cuenta'); await partida.cuenta(u); if (red.uid !== u) return; if (portada) { if (u && seQueda && raiz.dataset.vista === 'hola') portadaA('menu'); else if (raiz.dataset.vista === 'menu' || raiz.dataset.vista === 'taller' || raiz.dataset.vista === 'opciones') portadaA(raiz.dataset.vista); else if (!seQueda) pintaHola(); } await junta(); if (!u) subeInv(); if (u) { red.miraAdmin().then(() => { if (red.admin && raiz.dataset.vista === 'tiempos') pintaTiempos(false); }); red.ficha(miFicha()).catch(() => {}); vaEnlace(); } }
// arrastrar por la derecha gira la moto; arrastrar por la lista la desplaza
{ const l = $('#tLista'); let x = null; const I0 = $('#inicio'), px = e => e.clientX; I0.addEventListener('pointerdown', e => { x = enTaller() && !e.target.closest('[data-v],button') ? px(e) : null; }); I0.addEventListener('pointermove', e => { if (x === null || !e.buttons) return; giroT -= (px(e) - x) * .011; x = px(e); tocaT = 3; }); }
// ---------- carrera y Gran Premio ----------
const leeJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? { ...d, ...v } : d; } catch { return d; } }, guardaJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const trofeos = leeJ('splashjet.trofeos', { amateur: 0, pro: 0, elite: 0 }), sel = leeJ('splashjet.carrera', { nivel: 'amateur', mar: 'Normal' }); if (!NIVELES[sel.nivel]) sel.nivel = 'amateur'; if (!MARES[sel.mar]) sel.mar = 'Normal';
const FOTOS = Object.fromEntries(Object.keys(CIRCUITOS).map(k => [k, window.__fotos?.[k] || `fotos/${k}.jpg`]));
const NMAR = { Calma: 'Mar en calma', Normal: 'Mar normal', Picada: 'Mar picado', Temporal: 'Temporal' }, miNombre = () => taller.nick || 'Tú', conB = (p, n) => p ? `${bandera(p)} ${n}` : n;
let kSom = ''; // la sombra lleva la moto y el piloto de quien hizo la vuelta
// deja el mar, los rivales y la parrilla como toca en cada modo
function prepara() {
  if (rivales === remotos) { remotos.para(); for (const q of remotos.l) escena.remove(q.mod.g); rivales = bots; } raiz.classList.toggle('ensala', modo === 'sala'); if (modo === 'sala') return preparaSala();
  const mar = desafio ? desafio.mar : modo === 'gp' ? PRUEBAS[gp.n][1] : modo === 'carrera' ? sel.mar : null; if (mar) { marAntes ||= { olaAltura: A.olaAltura, olaPicada: A.olaPicada }; Object.assign(A, MARES[mar]); } else if (marAntes) { Object.assign(A, marAntes); marAntes = null; guarda(); }
  raiz.classList.toggle('encarrera', !!mar && !desafio); carrera.cuenta = !mar; carrera.conMar = !!desafio; if (!mar || desafio) { if (desafio) carrera.reto = sombraReto(); rivales.para(); for (const q of rivales.l) if (q.mod) escena.remove(q.mod.g); const a = carrera.reto ? carrera.reto.a : carrera.propio ? carrera.mejor.a || taller : null, k = JSON.stringify(a); if (k !== kSom) { kSom = k; fant.viste(a ? Taller.valida(a) : Taller.BASE); } return; }
  if (liebre) ponLiebre(false); const nivel = modo === 'gp' ? gp.nivel : sel.nivel, resto = rivales.l.map(q => q.nombre), orden = modo === 'gp' && gp.n ? tablaGp().map(q => q.nombre) : [...resto, 'yo']; // se sale el último; en el Gran Premio, según los puntos
  rivales.empieza(moto, nivel, orden); carrera.sPrev = moto.pista / NL * LARGO; for (const q of rivales.l) escena.add(q.mod.g);
}
const tablaGp = () => Object.entries(gp.puntos).map(([nombre, p]) => ({ nombre, p })).sort((a, b) => b.p - a.p || (b.nombre === 'yo') - (a.nombre === 'yo'));
function acaba() {
  if (modo === 'sala') return acabaSala();
  const l = rivales.acaba(), pos = l.findIndex(q => q.yo) + 1; fin = { l, pos }; di(`${pos}.º<small>${pos === 1 ? '¡Has ganado!' : 'Meta'}</small>`, pos === 1 ? 'gr oro' : 'gr', 2.6); son.nota(pos === 1 ? [523, 659, 784, 1046] : [523, 440], .13); raiz.classList.add('fin'); ctl.dedos([]);
  if (gp) { l.forEach((q, i) => { gp.puntos[q.nombre] = (gp.puntos[q.nombre] || 0) + PUNTOS[i]; }); if (gp.n === PRUEBAS.length - 1 && tablaGp()[0].nombre === 'yo') { trofeos[gp.nivel]++; guardaJ('splashjet.trofeos', trofeos); fin.trofeo = true; } }
  if (!carrera.anula) { const N = gp ? gp.nivel : sel.nivel; anda('corre'); suma('carrera'); if (pos < 4) { suma('podio'); if (!gp) anda('podio'); } if (pos === 1) suma('gana'); premia(Math.round(PREMIO.carrera[pos - 1] * PREMIO.nivel[N])); rachaDeHoy(); if (gp && gp.n === PRUEBAS.length - 1) { suma('gp'); if (fin.trofeo) premia(PREMIO.gp, 'Gran Premio ganado', cartera.unico('trofeo:' + gp.nivel) ? PREMIO.trofeo[gp.nivel] : 0); } }
  tFin = 2.4;
}
// contrarreloj: una vuelta y resultado
function acabaCrono(a) {
  fin = { crono: a }; if (!a.anula) { anda('corre'); premia(PREMIO.vuelta); rachaDeHoy(); if (desafio && !a.sucia) { const x = cartera.hazReto(desafio.tipo, desafio.k, a.t); if (x) { fin.reto = x; desafio = { ...cartera.reto(desafio.tipo) }; if (x.c || x.p) premia(x.c, `medalla de ${MEDALLA[x.m].toLowerCase()}`, x.p); else guardaTodo(); } } if (a.record && a.ant) premia(PREMIO.record, 'récord batido'); if (!desafio && !a.sucia && cartera.unico('casa:' + cual)) premia(0, 'primera marca en este circuito', PREMIO.casa); } if (a.record && red.uid) red.sube(cual, carrera.mejor).then(() => red.lista(cual)).catch(() => {}); else if (a.record) subeInv(); ctl.dedos([]); raiz.classList.add('fin'); son.nota(a.record ? [523, 659, 784, 1046] : [523, 659], .13); { const bu = a.record || (fin.reto && fin.reto.m > fin.reto.antes); di(`${mc(a.t)}<small>${a.record ? '¡Nuevo récord!' : bu ? `¡Medalla de ${MEDALLA[fin.reto.m].toLowerCase()}!` : 'Meta'}</small>`, bu ? 'gr oro' : 'gr', 1.9); } tFin = 1.7;
}
function resultadoReto() {
  const a = fin.crono, x = fin.reto, r = desafio, n = r.m < 3 ? r.t[r.m + 1] : 0; $('#rTit').textContent = !x ? 'Vuelta terminada' : x.m > x.antes ? `¡${MEDALLA[x.m]}!` : x.mejor ? 'Mejoras tu tiempo' : 'Vuelta terminada'; $('#rTiempo').hidden = false; $('#rTiempo b').textContent = mc(a.t);
  $('#rTiempo span').textContent = a.sucia ? 'No cuenta: tienes cambiados los ajustes de física.' : !x ? 'Este reto ya ha terminado. Hay uno nuevo en el menú.' : n ? `Te faltan ${(r.mio - n).toFixed(2).replace('.', ',')} s para ${MEDALLA[r.m + 1].toLowerCase()}` : 'Tienes el oro. ¿Puedes bajar más?';
  const l = [3, 2, 1].map(m => ({ t: r.t[m], n: MEDALLA[m], m })); if (r.mio) l.push({ t: r.mio, n: 'Tu mejor', yo: 1 }); l.sort((p, q) => p.t - q.t || (p.yo ? 1 : -1)); $('#rTabla').replaceChildren(...l.map(v => fila(v.yo ? 'yo' : 'me' + v.m, [['i', ''], ['b', v.yo ? taller.num : '●'], ['span', v.n], ['small', ''], ['strong', mc(v.t)]])));
  $('#rSigue').textContent = 'Volver a intentarlo'; raiz.classList.add('pausa'); portadaA('resultado');
}
function resultadoCrono() {
  if (desafio) return resultadoReto();
  const a = fin.crono, s = x => Math.abs(x).toFixed(2).replace('.', ','), R = carrera.reto, ref = R ? R.t : a.ant, d = a.t - ref, l = filasR(cual), yo = l.findIndex(v => v.yo), i0 = Math.max(0, Math.min(yo - 2, l.length - 5));
  $('#rTit').textContent = R && d < 0 ? `¡Has ganado a ${R.nombre}!` : a.record ? '¡Nuevo récord!' : 'Vuelta terminada'; $('#rTiempo').hidden = false; $('#rTiempo b').textContent = mc(a.t);
  $('#rTiempo span').textContent = a.sucia ? 'No se guarda: tienes el mar o los ajustes cambiados. Con el mar Normal sí cuenta.' : `${!ref ? 'Tu primera marca: la próxima vez corres contra tu sombra' : `${d <= 0 ? `${s(d)} s menos que` : `A ${s(d)} s de`} ${R ? R.nombre : 'tu mejor vuelta'}`} · boyas ${a.aciertos} de ${boyas.length}`;
  $('#rTabla').replaceChildren(...l.slice(i0, i0 + 5).map((v, i) => fila(v.yo ? 'yo' : '', [['i', i0 + i + 1], ['b', v.d], ['span', conB(v.p, v.n)], ['small', v.yo ? (a.record ? 'Esta vuelta' : 'Tu mejor') : ''], ['strong', mc(v.t)]])));
  $('#rSigue').textContent = 'Volver a jugar'; raiz.classList.add('pausa'); portadaA('resultado');
}
let tFin = 0, tPue = 0; const fila = (cl, xs) => { const e = document.createElement('li'); e.className = cl; for (const [t, x, c] of xs) { const q = document.createElement(t); q.textContent = x; if (c) q.style.background = c; e.append(q); } return e; };
function pintaPremio() { const x = fin.premio, h = cumplidas.splice(0), R = x?.racha, tx = [fin.abre && `¡Se abre ${CIRCUITOS[fin.abre]}!`, R && (R.gana ? `Racha de ${R.n} días: ganas ${nombreDe(...R.gana)}` : R.p ? `¡Semana de racha completa! ${R.p} perlas` : `Racha: ${R.n} ${R.n === 1 ? 'día' : 'días'}`), h.length ? `Misión cumplida: ${h[0]}${h.length > 1 ? ` y ${h.length - 1} más` : ''}` : x ? x.por.join(' y ') : '', !fin.abre && fin.falta].filter(Boolean).join(' · '); $('#rPremio').innerHTML = (x ? `${x.c ? `<b>+${Taller.ico('c')}${x.c}</b>` : ''}${x.p ? `<b>+${Taller.ico('p')}${x.p}</b>` : ''}` : '') + `<span>${tx}</span>`; }
function resultado() {
  pintaPremio(); pintaPaso();
  if (fin.crono) return resultadoCrono(); $('#rTiempo').hidden = true; if (fin.sala) return resultadoSala();
  const ultima = gp && gp.n === PRUEBAS.length - 1, l = ultima ? tablaGp().map(q => ({ ...fin.l.find(x => x.nombre === q.nombre), p: q.p })) : fin.l.map(q => ({ ...q, p: gp?.puntos[q.nombre] })), pos = l.findIndex(q => q.yo) + 1;
  $('#rTit').textContent = ultima ? (fin.trofeo ? `¡Trofeo ${NIVELES[gp.nivel]}!` : `Gran Premio: ${pos}.º`) : gp ? `Prueba ${gp.n + 1} de ${PRUEBAS.length}: ${fin.pos}.º` : pos === 1 ? '¡Has ganado!' : `Has llegado ${pos}.º`;
  $('#rTabla').replaceChildren(...l.map((q, i) => fila(q.yo ? 'yo' : '', [['i', i + 1], ['b', q.yo ? taller.num : q.num], ['span', q.yo ? miNombre() : q.nombre], ['small', gp ? `${q.p} puntos` : ''], ['strong', ultima ? '' : mc(q.t)]])));
  $('#rSigue').textContent = gp ? (ultima ? 'Otro Gran Premio' : `Siguiente: ${CIRCUITOS[PRUEBAS[gp.n + 1][0]]}, ${NMAR[PRUEBAS[gp.n + 1][1]].toLowerCase()}`) : 'Otra vez'; raiz.classList.add('pausa'); portadaA('resultado');
}
function sigueCar() { if (fin?.sala) { ACC.menu(1); return portadaA(sala.cod ? 'sala' : 'amigos'); } if (gp) { if (gp.n === PRUEBAS.length - 1) gp = nuevoGp(gp.nivel); else gp.n++; return eligeCircuito(PRUEBAS[gp.n][0], ACC.reinicia); } ACC.reinicia(); }
// la sombra va al ritmo de la próxima medalla
const sombraReto = () => { const m = Math.min(3, desafio.m + 1); return { t: desafio.t[m], d: ritmo(CASAS[desafio.c].d, desafio.t[m], HZ), a: null, nombre: MEDALLA[m] }; }, vaReto = tipo => { const r = cartera.reto(tipo); gp = null; carrera.reto = null; eligeCircuito(r.c, () => { desafio = r; ACC.entra(); }); };
const nuevoGp = nivel => ({ nivel, n: 0, puntos: {} });
// el elegido, más grande; al cambiar, crece el nuevo
const pidiendo = {}, anchos = cs => { cs.style.setProperty('--g', [...cs.children].map(e => e.matches('[aria-pressed=true]') ? 'minmax(0,1.9fr)' : e.matches('.neg') ? 'minmax(0,1.05fr)' : 'minmax(0,1.2fr)').join(' ')); };
function pintaCar(v) {
  const s = $(`[data-v=${v}]`), foto = c => `<img src="${FOTOS[c]}" alt="" width="320" height="180">`, m = id => { const t = marcaDe(id); return t ? `Tu mejor ${mc(t)}` : 'Aún sin tiempo'; };
  if (v === 'crono' && red.activa) for (const c of LANZA) if (cartera.abierto(c) && !red.estado[c] && !pidiendo[c]) { pidiendo[c] = 1; red.lista(c).then(() => { pidiendo[c] = 0; if (raiz.dataset.vista === 'crono') pintaCar('crono'); }); }
  const rec = c => { const q = red.tabla[c]?.[0], t = marcaDe(c); return !q ? '' : t && t <= q.t ? '<br>El récord es tuyo' : `<br>Récord ${mc(q.t)}, <q></q>`; }, cs = s.querySelector('.circs');
  const orden = [...LANZA.filter(c => cartera.abierto(c)), ...LANZA.filter(c => !cartera.abierto(c)), ...Object.keys(CIRCUITOS).filter(c => pronto('circuito', c))];
  cs.innerHTML = v === 'gp' ? PRUEBAS.map(([c, k], i) => `<div>${foto(c)}${trazo(c)}<i>${i + 1}</i><b>${CIRCUITOS[c]}</b><small>${NMAR[k]}</small></div>`).join('') : orden.map(c => { const n = CIRCUITOS[c]; if (pronto('circuito', c)) return `<div class="neg">${trazo(c)}<b>Próximamente</b><small>${PISTA[c] || ''}</small></div>`; if (!cartera.abierto(c)) { const q = cartera.camino(c); return `<div class="cer">${foto(c)}${trazo(c)}${CANDADO}<b>${n}</b><small>${q.que === 'podio' ? `Podio en Carrera en ${CIRCUITOS[q.de]}` : q.tx}</small>${marcas(q.va, q.n)}</div>`; } return `<button data-c="circ" data-x="${c}" aria-pressed="${c === elegido}">${foto(c)}${trazo(c)}<b>${n}</b>${v === 'crono' ? `<small>${m(c)}<span class="rec">${rec(c)}</span></small>` : ''}</button>`; }).join('');
  if (v === 'crono') for (const q of cs.querySelectorAll('q')) { const v = red.tabla[q.closest('button').dataset.x][0]; q.textContent = conB(v.pais, v.nick || 'Sin nick'); } // el nick lo escribe quien juega
  if (v !== 'gp') anchos(cs);
  if (v === 'gp') { const a = gpAbierto(); s.querySelector('.circs').style.setProperty('--g', `repeat(${PRUEBAS.length},minmax(0,1fr))`); $('#vaGp').disabled = !a; $('#vaGp').textContent = a ? 'Empezar' : 'Cerrado'; $('#gpAv').textContent = a ? `${PRUEBAS.length} pruebas en ${LANZA.length} circuitos` : `Se abre cuando tengas los ${LANZA.length} circuitos.`; }
  if (v === 'crono') return; const op = (g, l, x) => `<div class="op"><span>${{ nivel: 'Nivel', mar: 'Mar' }[g]}</span><div>${l.map(([k, n]) => `<button data-c="${g}" data-x="${k}" aria-pressed="${x === k}">${n}</button>`).join('')}</div></div>`;
  s.querySelector('.ops').innerHTML = op('nivel', Object.entries(NIVELES), sel.nivel) + (v === 'carrera' ? op('mar', Object.keys(MARES).map(k => [k, k]), sel.mar) : '');
}
const marAhora = () => Object.keys(MARES).find(k => Object.entries(MARES[k]).every(([a, b]) => A[a] === b));
// ---------- ranking: la mejor vuelta de cada cuenta, y retar a su sombra ----------
let verC = cual, avisoR = '', bajando = 0;
function filasR(c) {
  const m = mejorDe(c), l = ((soloAm && red.uid ? red.deAmigos[c] : red.tabla[c]) || []).filter(v => v.uid !== (red.uid || red.inv)).map(v => ({ t: v.t, n: v.nick || 'Sin nick', d: v.num || '–', m: Taller.FILAS.moto[0][3][v.modelo], id: v.uid, p: v.pais }));
  if (m) l.push({ t: m.t, n: m.nick || miNombre(), d: m.num || taller.num, m: m.nick || taller.nick ? 'Tú' : '', yo: 1, id: 'yo', p: taller.pais }); return l.sort((a, b) => a.t - b.t);
}
let soloAm = false;
function pintaTiempos(trae = true) { // con textContent: el nick lo escribe quien juega
  const c = verC; $('#tieC').innerHTML = LANZA.map(k => [k, CIRCUITOS[k]]).map(([k, n]) => `<button data-r="${k}" aria-pressed="${k === c}"><img src="${FOTOS[k]}" alt="">${n}</button>`).join('');
  $('#tieA').hidden = !red.uid; $('#tieA').setAttribute('aria-pressed', soloAm); $('#tieG').hidden = !red.activa; $('#tieG').textContent = red.uid ? 'Salir de la cuenta' : 'Guardar mi partida';
  $('#tieP').textContent = avisoR || (!red.activa ? 'De momento, solo las marcas de este móvil.' : red.estado[c] === 'mal' ? 'Sin conexión con el ranking.' : !red.uid ? (red.sinInv ? 'Entra con tu cuenta para que tu marca salga aquí.' : !sano(taller.nick) ? 'Ponte un nick en el Garaje y tus récords saldrán aquí.' : '') : '') || (!filasR(c).length && red.estado[c] === 'bien' ? 'Aún no hay marcas. La primera puede ser la tuya.' : ''); $('#tieP').hidden = !$('#tieP').textContent;
  const l = filasR(c), pod = l.length > 2 && !red.admin && !raiz.classList.contains('estrecho'); $('#tieR').classList.toggle('pod', pod); $('#podio').replaceChildren(...(pod ? l.slice(0, 3) : []).map((v, i) => { const e = fila(v.yo ? 'yo' : '', [['b', v.d], ['span', v.n], ['strong', mc(v.t)], ...(v.p ? [['em', bandera(v.p)]] : [])]), b = document.createElement('button'); b.innerHTML = `${i + 1}<small>${v.yo ? 'Superar' : 'Retar'}</small>`; b.dataset.reta = v.id; b.setAttribute('aria-label', v.yo ? 'Correr contra tu mejor vuelta' : `Retar a ${v.n}, puesto ${i + 1}`); e.append(b); return e; }).filter(Boolean)); pintaObj(c, l);
  $('#tabla').replaceChildren(...l.map((v, i) => { if (pod && i < 3) return ''; const e = fila(v.yo ? 'yo' : '', [['i', v.yo && l.length > 50 && i === l.length - 1 ? '+50' : i + 1], ['b', v.d], ['span', conB(v.p, v.n)], ['small', v.m], ['strong', mc(v.t)]]), b = document.createElement('button'); b.textContent = v.yo ? 'Superar' : 'Retar'; b.dataset.reta = v.id; b.setAttribute('aria-label', v.yo ? 'Correr contra tu mejor vuelta' : `Retar a ${v.n}`); e.append(b); if (red.admin && !v.yo) { const x = document.createElement('button'); x.textContent = 'Echar'; x.dataset.fuera = v.id; e.append(x); } return e; }).filter(Boolean)); pintaObj(c, l);
  if (trae && red.activa) (soloAm && red.uid ? red.listaAmigos(c).catch(() => {}) : red.lista(c)).then(() => { if (raiz.dataset.vista === 'tiempos' && verC === c) pintaTiempos(false); });
}
// qué te falta para adelantar al siguiente
function pintaObj(c, l) {
  const i = l.findIndex(v => v.yo), o = $('#obj'), p = o.firstElementChild, b = o.lastElementChild, s = x => (Math.max(.01, x)).toFixed(2).replace('.', ','), di = (...x) => p.replaceChildren(...x.map((t, k) => { if (!(k % 2)) return t; const e = document.createElement('b'); e.textContent = t; return e; }));
  o.hidden = !cartera.abierto(c) || (i < 0 && !l.length && red.activa && red.estado[c] !== 'bien') || (i === 0 && l.length < 2); if (o.hidden) return; delete b.dataset.reta; delete b.dataset.va; b.hidden = false;
  if (i < 0) { di('Da una vuelta y ', 'entra en el ranking'); b.textContent = 'Correr'; b.dataset.va = c; }
  else if (!i) { di('Vas primero. ', l[1].n, ` te sigue a ${s(l[1].t - l[0].t)} s`); b.textContent = 'Superar'; b.dataset.reta = 'yo'; }
  else { const v = l[i - 1]; di('Te faltan ', `${s(l[i].t - v.t)} s`, ' para pasar a ', v.n); b.textContent = 'Retar'; b.dataset.reta = v.id; b.setAttribute('aria-label', `Retar a ${v.n}`); }
}
async function reta(id) {
  if (bajando || eligiendo) return; const c = verC, v = filasR(c).find(x => x.id === id); if (!v) return; if (!cartera.abierto(c)) { avisoR = `${CIRCUITOS[c]} aún está cerrado. ${CAMINO[c].tx} para abrirlo.`; return pintaTiempos(false); } let R = null;
  if (!v.yo) { bajando = 1; avisoR = `Buscando la sombra de ${v.n}…`; pintaTiempos(false); try { const q = await red.sombra(c, id); if (creible(c, q.t, q.d)) { R = { ...q, nombre: v.n }; avisoR = ''; } else avisoR = 'Esa marca no parece una vuelta de verdad. No se puede retar.'; } catch { avisoR = `No se ha podido cargar la sombra de ${v.n}. Prueba otra vez.`; } bajando = 0; if (raiz.dataset.vista !== 'tiempos') return; pintaTiempos(false); if (!R) return; }
  gp = null; eligeCircuito(c, () => { carrera.reto = R; ACC.entra(); });
}
// al entrar con una cuenta: se queda la mejor de las tres (móvil sin cuenta, móvil con cuenta y ranking)
async function junta() {
  const u = red.uid; usaCuenta(u); if (u) for (const c of Object.keys(CIRCUITOS)) try {
    const suelta = mejorDe(c, ''), mia = mejorDe(c, u), m = suelta && (!mia || suelta.t < mia.t) ? suelta : mia; if (m && m !== mia) ponMejor(c, m, u); if (suelta) ponMejor(c, null, '');
    const n = await red.mia(c); if (red.uid !== u) return; if (n && (!m || n.t < m.t)) { const s = await red.sombra(c, u); ponMejor(c, { ...s, nick: n.nick, num: n.num, modelo: n.modelo }, u); } else if (m && (!n || m.t < n.t || (taller.nick && (n.nick !== taller.nick || n.num !== taller.num || red.otroPais(n, taller.pais))))) { const q = { ...carrera.quien(), ...m }; q.nick = sano(q.nick || ''); if (sano(taller.nick)) { q.nick = taller.nick; q.num = taller.num; } q.pais = taller.pais; ponMejor(c, q, u); await red.sube(c, q); }
  } catch {}
  if (portada) { carrera.lee(); if (raiz.dataset.vista === 'tiempos') pintaTiempos(); }
}
// invitado con nick: sus récords también salen en el ranking
let subiendo = 0, otra = 0;
async function subeInv() {
  if (!red.activa || red.uid || red.sinInv || entrada() !== 'invitado') return; if (subiendo) { otra = 1; return; } subiendo = 1; const nick = sano(taller.nick);
  try {
    const l = LANZA.map(c => [c, mejorDe(c, '')]).filter(([, m]) => m); if (!nick) { if (red.inv) for (const c of LANZA) await red.borra(c); }
    else if (l.length && await red.invitado()) for (const [c, m] of l) { const n = await red.mia(c); if (red.uid) return; if (!n || m.t < n.t || (m.t === n.t && (n.nick !== nick || n.num !== taller.num || red.otroPais(n, taller.pais)))) { await red.sube(c, { ...carrera.quien(), ...m, nick, num: taller.num, pais: taller.pais }); await red.lista(c); } }
  } catch {} finally { subiendo = 0; if (otra) { otra = 0; subeInv(); } }
  if (raiz.dataset.vista === 'tiempos') pintaTiempos(false);
}
async function cuentaG() { if (!red.uid) return portadaA('hola'); avisoR = ''; try { await partida.sube(); await red.sale(); } catch { avisoR = 'No se ha podido salir. Prueba otra vez.'; } if (raiz.dataset.vista === 'tiempos') pintaTiempos(false); }
async function borraCuenta() {
  const b = $('#bBor'), u = red.uid; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Se borra todo. ¿Seguro?'; return; } b.textContent = 'Borrando…'; delete b.dataset.seguro; clearTimeout(partida.tm);
  try { await red.borraCuenta(Object.keys(CIRCUITOS)); try { localStorage.removeItem('splashjet.partida@' + u); } catch {} for (const c of Object.keys(CIRCUITOS)) { ponMejor(c, null, u); delete red.tabla[c]; } } catch (e) { b.textContent = e?.code === 'auth/requires-recent-login' ? 'Sal, vuelve a entrar y bórrala' : 'No se ha podido. Prueba otra vez'; }
}
carrera.quien = () => ({ nick: sano(taller.nick), num: taller.num, pais: taller.pais, modelo: taller.modelo, a: Taller.aspecto(taller) });
const aPes = v => { quitaPrueba(); pes = v; $('#tAzar').hidden = v === 'nick' || v === 'trofeos'; if (v === 'nick') { giroT = -2.05; tocaT = 8; } else if (giroT < -1) giroT = 0; pintaT(); }; // para el nick, la moto se ve de espaldas
$('#tLista').addEventListener('input', e => { const i = e.target, k = i.dataset.k; if (!k) return; Taller.cambia(taller, k, i.value); if (k === 'nick') i.value = taller.nick; else if (k === 'num') i.value = i.value.replace(/\D/g, ''); tocaT = 8; Taller.guarda(taller); if (k !== 'nick' || !feo(taller.nick)) modelo.viste(taller); if (k === 'pais') { guardaTodo(); if (red.uid) junta(); else subeInv(); } });
$('#tLista').addEventListener('focusout', e => { const k = e.target.dataset.k; if (k && e.target.tagName === 'INPUT') { if (k === 'nick' && feo(taller.nick)) { taller.nick = ''; Taller.guarda(taller); modelo.viste(taller); $('#nickP').textContent = 'Ese nick no se puede usar. Elige otro.'; } e.target.value = taller[k]; scrollTo(0, 0); guardaTodo(); if (red.uid) junta(); else subeInv(); } }); // número vacío o 0: vuelve al anterior
$('#tLista').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
const vuelve = () => portadaA(vistaPrev === 'pausa' ? 'pausa' : 'menu');
function pintaOp() {
  const mar = marAhora(), marca = (q, v) => { for (const b of document.querySelectorAll(q + ' button')) b.setAttribute('aria-pressed', b.dataset.o === v); };
  marca('#oMar', mar); marca('#oCal', calidad); marca('#oSon', son.mudo ? 'no' : 'si'); $('#oBorra').disabled = !carrera.propio; $('#oBorra').textContent = carrera.propio ? 'Borrar mi récord' : 'Sin récord todavía'; $('#oPant').hidden = !document.fullscreenEnabled; $('#oCta b').textContent = red.uid ? red.mail || 'Cuenta de Google' : 'Invitado, solo en este móvil'; $('#bCta').textContent = red.uid ? 'Salir' : 'Guardar mi partida'; $('#oCta').parentElement.hidden = !portada; $('#bBor').hidden = !red.uid; $('#bBor').textContent = 'Borrar mi cuenta'; delete $('#bBor').dataset.seguro;
}
// cada tipo de botón suena distinto; en Android, además, vibra un poco
const TOQUES = { va: [[523, 784], .07], atras: [[520, 390], .05], elige: [[740], .04], toque: [[620], .05], no: [[165, 130], .07, 'square', .09] };
const toca = q => { son.nota(...TOQUES[q]); if (!son.mudo) try { navigator.vibrate?.(q === 'no' ? [12, 40, 12] : 9); } catch {} };
$('#xAbre').addEventListener('click', e => { diHola(''); sal(e.currentTarget, miEnlace(), () => { if (!seQueda) diHola(`${DENTRO_DE} no lo ha dejado abrir. Hazlo con los tres puntos de arriba.`); }, window.__va); });
$('#inicio').addEventListener('click', e => {
  son.arranca(); const cer = e.target.closest('.cer,.neg'); if (cer) { toca('no'); cer.classList.remove('no'); void cer.offsetWidth; cer.classList.add('no'); return; }
  const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o, g = b.parentElement.id; raiz.classList.toggle('atr', b.matches('.atras')); toca(b.matches('.atras') ? 'atras' : b.matches('.pri,#ya') ? 'va' : b.matches('[aria-pressed],[role=tab]') ? 'elige' : 'toque');
  if (b.dataset.ir) { vistaPrev = raiz.dataset.vista; portadaA(b.dataset.ir); }
  if (b.dataset.acc === 'vuelve') vuelve(); if (b.dataset.acc === 'sigue') ACC.pausa(false); if (b.dataset.acc === 'reinicia') ACC.reinicia(); if (b.dataset.acc === 'menu') ACC.menu();
  if (b.dataset.p) aPes(b.dataset.p); if (b.dataset.f) { fil[pes] = b.dataset.f; if (prueba && !prueba.modelo) quitaPrueba(); pintaT(); } if (b.dataset.r) { verC = b.dataset.r; pintaTiempos(); } if (b.dataset.reta) reta(b.dataset.reta); if (b.dataset.va) return corre('crono', b.dataset.va); if (b.dataset.fuera) { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; } else red.echa(b.dataset.fuera, Object.keys(CIRCUITOS)).then(() => { avisoR = 'Fuera del ranking.'; }, () => { avisoR = 'No se ha podido.'; }).then(() => pintaTiempos()); } if (b.id === 'tieG') cuentaG(); if (b.id === 'tieA') { soloAm = !soloAm; pintaTiempos(); }
  if (b.id === 'nAnt') pasaNave(-1); if (b.id === 'nSig') pasaNave(1); if (b.dataset.reto) return vaReto(b.dataset.reto); if (b.id === 'bCta') cuentaG(); if (b.id === 'bBor') borraCuenta(); else if ($('#bBor').dataset.seguro) pintaOp(); if (b.id === 'bCompra') compraT(); if (b.dataset.cobra && cartera.cobra(b.dataset.cobra, b.dataset.m)) { son.nota([784, 988, 1318], .08); guardaTodo(); pintaSaldo(); pintaMis(); }
  if (b.id === 'xSigue') { seQueda = true; if (red.uid) { portadaA('menu'); vaEnlace(); } else primera(); } if (b.id === 'xCopia') alPortapapeles(miEnlace()).then(v => diHola(v ? 'Enlace copiado. Pégalo en tu navegador.' : miEnlace()));
  if (b.id === 'hInv') { entrada(red.activa ? 'invitado' : 'sin'); portadaA('menu'); subeInv(); } if (b.id === 'hGoogle') intenta(() => red.entra()); if (b.id === 'hCorreo') pintaHola(true); if (b.id === 'hAtras') pintaHola(); if (b.id === 'hCambia') { nueva = !nueva; pintaHola(true); }
  if (b.id === 'hOlvido') { const i = $('#hMail'); if (!i.reportValidity()) return; intenta(() => red.olvido(i.value.trim())).then(v => { if (v) diHola('Te hemos mandado un correo para cambiarla.'); }); }
  if (b.dataset.am) toqueAmigos(b);
  if (b.id === 'ficha') { portadaA('taller'); aPes('nick'); }
  if (b.dataset.c === 'circ') { elegido = b.dataset.x; for (const q of b.parentElement.children) if (q.matches('button')) q.setAttribute('aria-pressed', q === b); return anchos(b.parentElement); }
  if (b.dataset.c) { sel[b.dataset.c] = b.dataset.x; guardaJ('splashjet.carrera', sel); pintaCar(raiz.dataset.vista); }
  if (b.id === 'vaCar') return corre('carrera', elegido); if (b.id === 'vaCro') return corre('crono', elegido); if (b.id === 'vaGp') return corre('gp'); if (b.id === 'ya') { const u = loUltimo(); return corre(u.m, u.c); } if (b.id === 'meta1') return objetivo()?.ir(); if (b.id === 'rPaso') return paso1?.ir(); if (b.id === 'rSigue') sigueCar();
  if (b.dataset.k) { const k = b.dataset.k, v = b.dataset.v2; if (cartera.precio(k, v)) { pruebaT(k, v); $(`#tLista [data-k=${k}][data-v2="${v}"]`)?.focus({ preventScroll: true }); return; } quitaPrueba(); Taller.cambia(taller, k, v); visteT(); $(`#tLista [data-k=${k}][data-v2="${v}"]`)?.focus({ preventScroll: true }); }
  if (b.id === 'tAzar') { quitaPrueba(); Object.assign(taller, Taller.alAzar(pes, (k, v) => cartera.esta(k, v))); Taller.cambia(taller, 'ropa', taller.ropa); visteT(); }
  if (g === 'oMar') { Object.assign(A, MARES[o]); guarda(); pintaOp(); }
  if (g === 'oCal') { calidad = o; try { localStorage.setItem('splashjet.calidad', o); } catch {} niv = NIVC[o]; nit.pon(niv); aplica(); if (pausa) dibuja(); pintaOp(); }
  if (g === 'oSon') { if ((o === 'no') !== son.mudo) ACC.sonido(); pintaOp(); }
  if (b.id === 'oPant') pantalla();
  if (b.id === 'oBorra') { if (b.dataset.seguro) { delete b.dataset.seguro; carrera.olvida(); if (red.uid || red.inv) red.borra(cual).catch(() => {}); delete red.tabla[cual]; pintaOp(); } else { b.dataset.seguro = 1; b.textContent = 'Toca otra vez para borrarlo'; } } else if ($('#oBorra').dataset.seguro) { delete $('#oBorra').dataset.seguro; pintaOp(); }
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
const ALT = [2.05, 2.3, 2.75, 2.2, 3.3, 2.15, 2.1, 1.7]; // alto de cada nave con quien la lleva
function camara(e, dt) {
  if (camY === null) { camYaw = e.yaw; camY = e.y; } let q = mod(e.yaw - camYaw + Math.PI, 2 * Math.PI) - Math.PI; camYaw += q * (1 - Math.exp(-dt * A.camSuave)); { const baja = e.y < camY; tCae = moto.enAire && moto.aire > .5 ? 1 : Math.max(0, tCae - dt * .9); camY += (e.y - camY) * (1 - Math.exp(-dt * (moto.enAire ? (baja ? 1.6 : 7) : tCae > 0 ? 1.8 + 2.7 * (1 - tCae) : 4.5))); camY = Math.min(camY, e.y + 2.5); } cv += (Math.min(1.1, moto.vel / 38) - cv) * (1 - Math.exp(-dt * 3));
  const cerca = portada ? 1 : 1 - A.camCerca * (1 - Math.min(1, cv / .72)); const giro = portada ? camYaw + .75 + Math.sin(t * .13) * .5 : camYaw, d = (A.camDistancia * (portada ? 1.05 : 1) + cv * .7) * cerca, h = A.camAltura * (portada ? .62 : .35 + .65 * cerca), x = e.x - Math.sin(giro) * d, z = e.z - Math.cos(giro) * d; const suelo = Math.max(moto.agua(x, z) + .7, mapa(relieve, x, z) + 1); cam.position.set(x, Math.max(camY + h, suelo), z);
  const l = portada ? 0 : 5; mira.set(e.x + Math.sin(giro) * l, camY + (portada ? .9 : 1.05 - 1.35 * Math.max(0, camY - e.y)), e.z + Math.cos(giro) * l); if (portada && !vert) { mira.x += Math.cos(giro) * 1.7; mira.z -= Math.sin(giro) * 1.7; } ve += ((enTaller() ? 1 : 0) - ve) * (1 - Math.exp(-dt * 5)); if (portada && ve > .01) { // taller: vuelta alrededor de la moto, encuadrada a la derecha
    if (tocaT > 0) tocaT -= dt; else giroT += dt * .16; const g = e.yaw + 2.45 + giroT, alto = ALT[modelo.tipo] || 2.1, cerca = pes === 'piloto' || pes === 'ropa' || pes === 'nick', k = 1 - Math.exp(-dt * 5), h1 = cerca ? 1.25 : alto + .16, c1 = cerca ? alto - .60 : alto / 2 - .04; enc.h += (h1 - enc.h) * k; enc.c += (c1 - enc.c) * k;
    // la nave se encuadra en el hueco que dejan la barra, las pestañas y la tira de abajo
    const an = W / Z, al = H / Z, T = Math.tan(cam.fov * Math.PI / 360), [iz, ar, ab] = vert ? [0, 118, 184] : [80, 62, 116], D = Math.max(enc.h / (2 * T * (al - ar - ab - 6) / al * .94), vert ? (cerca ? 1.7 : 3.6) / (2 * T * cam.aspect) : 0), sx = -iz / an * D * T * cam.aspect, sy = -((ab - ar) / al) * D * T, inc = .2, cx = Math.sin(g) * Math.cos(inc), cz = Math.cos(g) * Math.cos(inc), y0 = plata.position.y + enc.c, ox = Math.cos(g) * -sx + Math.sin(g) * Math.sin(inc) * sy, oy = Math.cos(inc) * sy, oz = Math.sin(g) * sx + Math.cos(g) * Math.sin(inc) * sy;
    cam.position.lerp(v3.set(e.x - cx * D + ox, y0 + Math.sin(inc) * D + oy, e.z - cz * D + oz), ve); mira.lerp(v3.set(e.x + ox, y0 + oy, e.z + oz), ve); }
  { const q = modelo.alz || 0; mira.y += q * .5 * (1 - ve); cam.position.y += q * .35 * (1 - ve); }
  // en el menú la moto va grande y de cara, en el hueco que dejan el título y los botones
  vm += ((portada && raiz.dataset.vista === 'menu' ? 1 : 0) - vm) * (1 - Math.exp(-dt * 5)); if (portada && vm > .01) {
    const g = camYaw + 2.3 + Math.sin(t * .17) * .28, an = W / Z, al = H / Z, T = Math.tan(cam.fov * Math.PI / 360), [iz, ar, ab] = vert ? [-20, 232, 330] : [-6, 74, 128], alto = ALT[modelo.tipo] || 2.1, D = Math.max(alto / (2 * T * Math.max(120, al - ar - ab) / al), 3.3 / (2 * T * cam.aspect * (vert ? .74 : .32))), sx = -iz / an * D * T * cam.aspect, sy = -((ab - ar) / al) * D * T, inc = .13, y0 = camY + (modelo.alz || 0) + alto / 2 - .25, ox = Math.cos(g) * -sx, oz = Math.sin(g) * sx, x = e.x - Math.sin(g) * D + ox, z = e.z - Math.cos(g) * D + oz;
    cam.position.lerp(v3.set(x, Math.max(y0 + inc * D + sy, moto.agua(x, z) + .45, mapa(relieve, x, z) + .6), z), vm); mira.lerp(v3.set(e.x + ox, y0 + sy, e.z + oz), vm); }
  if (window.__cam3) { cam.position.fromArray(window.__cam3); mira.fromArray(window.__cam3, 3); } else if (window.__cam) { const [a, D, al] = window.__cam, g = a === 'sol' ? Math.atan2(SOL.x, SOL.z) : e.yaw + a; cam.position.set(e.x - Math.sin(g) * D, e.y + al, e.z - Math.cos(g) * D); mira.set(e.x, e.y + (a === 'sol' ? 2.6 : .7), e.z); } cam.up.set(0, 1, 0); cam.lookAt(mira); if (!portada) cam.rotateZ(-moto.dir * (.02 + .05 * moto.lean));
  // en vertical se abre el campo para que a los lados se vea lo suficiente
  const c0 = Math.tan((A.camCampo + A.camVelocidad * cv * cv) * Math.PI / 360), c = Math.atan(Math.max(c0, .43 / cam.aspect * c0 / Math.tan(A.camCampo * Math.PI / 360))) * 360 / Math.PI; if (Math.abs(c - campo) > .02) { campo = c; cam.fov = c; cam.updateProjectionMatrix(); }
}

// ---------- bucle ----------
let ult = performance.now(), sf = 0, nf = 0, buenos = 0, ms = 0; const fg = new Array(8).fill(0), I = {}, mez = (a, b, k) => a + (b - a) * k, NOMF = ORDEN;
const interp = (d, a, m, k) => { d.x = mez(a.x, m.x, k); d.y = mez(a.y, m.y, k); d.z = mez(a.z, m.z, k); d.yaw = a.yaw + (mod(m.yaw - a.yaw + Math.PI, 2 * Math.PI) - Math.PI) * k; d.pit = mez(a.pit, m.pit, k); d.rol = mez(a.rol, m.rol, k); d.dir = m.dir; d.lean = m.lean; d.truco = m.truco && m.truco.id; d.tt = m.truco ? m.tTruco / m.truco.t : 0; d.gi = m.torcida; d.agacha = d.gi ? 1 : Math.min(1, m.golpeN * .12 + (m.enAire ? 0 : Math.abs(m.vpit) * .12)); return d; };
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const real = (ahora - ult) / 1000; ult = ahora; if (!(real > 0) || pausa || eligiendo || (girando && modo !== 'sala')) return; avanza(Math.min(real, .1)); medidor(real);
}
// en el garaje la nave va sobre una plataforma que asoma del agua
let vg = 0; function subeNave(dt) { vg = portada ? Math.max(0, Math.min(1, vg + (enTaller() ? dt : -dt) * 2.2)) : 0; plata.visible = vg > 0; if (!vg) return; const k = vg * vg * (3 - 2 * vg), y = moto.nivel(I.x, I.z) + mez(-.7, .52, k) + Math.sin(t * .9) * .015; plata.position.set(I.x, y, I.z); I.y = mez(I.y, y + modelo.apoyo, k); I.pit *= 1 - k; I.rol *= 1 - k; I.v = 0; }
function avanza(dt) {
  const t0 = performance.now(); t += dt; U.t.value = t; if (!portada && !fin && !(panel && auto)) { ctl.enAire = moto.enAire; ctl.lee(moto.ctl, dt); }
  if (modo === 'sala' && !portada) enSala(dt);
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
const primera = () => portadaA(!seQueda || pideEntrada() || enlace.cod ? 'hola' : 'menu');
const listo = async () => { await avance(.88, 'Últimos retoques'); await calienta(); await avance(1, 'Listo'); await espera(Math.max(.2, 1.4 - (performance.now() - tIni) / 1000)); avanza(1 / 60); raiz.classList.remove('carga', 'abriendo'); $('#entra').disabled = false; $('#entraT').textContent = 'Contrarreloj'; primera(); guardaTodo(); red.abre(async () => { const u = red.uid; await cambioCuenta(); if (!u && enlace.cod && seQueda && raiz.dataset.vista === 'hola') diHola(`Entra con tu cuenta para ${enlace.tipo === 'sala' ? 'jugar en la sala de tu amigo' : 'añadir a tu amigo'}.`); }).catch(() => {}); ult = performance.now(); if (!window.__parado) requestAnimationFrame(cuadro); };
if (DE_PRUEBA) window.__juego = { cercano, fant, ponCircuito, sala, remotos, red, get modo() { return modo; }, get circuito() { return cual; }, get rivales() { return rivales; }, cartera, partida, get fin() { return fin; }, get desafio() { return desafio; }, get prueba() { return prueba; }, get gp() { return gp; }, moto, modelo, taller, carrera, avanza, ACC, A, r, estelas, ctl, piloto, cam, mar, ponLiebre, paso, get niv() { return niv; }, get girando() { return girando; }, get pausa() { return pausa; }, get calidad() { return calidad; }, get camY() { return camY; }, get ms() { return ms; } };
listo();
document.addEventListener('visibilitychange', () => { if (document.hidden && !portada && !fin && !pausa && !(panel && auto)) ACC.pausa(true); if (son.c) document.hidden ? son.c.suspend() : son.c.resume(); });
