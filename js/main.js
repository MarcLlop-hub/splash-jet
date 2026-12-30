import * as THREE from 'three';
import { A, MARES } from './ajustes.js';
import { avanzaOlas, Estelas } from './agua.js';
import { linea, NL, LARGO, boyas, rampas, mod, relieve, mapa } from './circuito.js';
import { Moto } from './moto.js';
import { Carrera } from './carrera.js';
import { Piloto } from './piloto.js';
import { CASA } from './casa.js';
import { haceEscena, texRuido, SOL } from './escena.js';
import { Post } from './post.js';
import { Mar } from './mar.js';
import { ModeloMoto } from './modelo.js';
import * as Taller from './taller.js';
import { Agua } from './efectos.js';
import { Controles } from './controles.js';
import { Sonido } from './sonido.js';
import { carga, guarda, hazPanel, arrastra } from './panel.js';

const $ = s => document.querySelector(s), raiz = $('#juego'), DT = 1 / 120;
carga();
// los rótulos se pintan en lienzos: hay que tener la letra cargada antes
try { await Promise.race([document.fonts.load('italic 700 50px "Barlow Condensed"', 'SPLASH JET'), new Promise(f => setTimeout(f, 2500))]); } catch {}
const r = new THREE.WebGLRenderer({ canvas: $('#v'), antialias: false, powerPreference: 'high-performance' });
r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 2, .25, 2400);
const U = { sol: { value: SOL }, t: { value: 0 }, ruido: { value: texRuido() } };
const mundo = haceEscena(escena, U, r), post = new Post(r, U); let foco = null;
{ // luz de ambiente sacada del propio cielo
  const p = new THREE.PMREMGenerator(r), e = new THREE.Scene(), c = mundo.cielo.clone(); e.add(c); escena.environment = p.fromScene(e, 0, .1, 10).texture; escena.environmentIntensity = .75;
  const s = new THREE.DirectionalLight(0xfff0dc, 3.2); s.castShadow = true; s.shadow.mapSize.set(512, 512); Object.assign(s.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 60 }); s.shadow.bias = -.0015; s.shadow.normalBias = .02; s.shadow.radius = 3; foco = s; escena.add(s, s.target, new THREE.HemisphereLight(0xbfdcf5, 0x6a7a70, 1.1));
}
const estelas = new Estelas(), mar = new Mar(r, escena, U, estelas), moto = new Moto(estelas), carrera = new Carrera(moto, CASA), piloto = new Piloto(moto, { trucos: ['der', 'izq', 'arr', 'aba'] });
const taller = Taller.lee(), modelo = new ModeloMoto(false, taller), fant = new ModeloMoto(true), agua = new Agua(escena, U); escena.add(modelo.g, fant.g); fant.g.visible = false;
let liebre = null; // moto de prueba
const son = new Sonido(); let portada = true, pausa = false, vistaPrev = null, panel = null, auto = true, t = 0;

// ---------- pantalla ----------
const NIV = [2, 1.54, 1.25, 1, .81, .67], NIVC = { auto: navigator.maxTouchPoints > 0 ? 2 : 1, fluido: 4, alto: 0 }; let calidad = 'auto'; try { calidad = localStorage.getItem('splashjet.calidad') || 'auto'; } catch {} if (!(calidad in NIVC)) calidad = 'auto'; let niv = NIVC[calidad], W = 1, H = 1;
const ctl = new Controles(raiz, { truco: id => { if (!portada && !(panel && auto)) moto.pideTruco(id); }, accion: k => ACC[k] && ACC[k]() });
function mide() {
  const v = innerHeight > innerWidth && (navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches); ctl.vertical = v; raiz.classList.toggle('girado', v); W = v ? innerHeight : innerWidth; H = v ? innerWidth : innerHeight;
  raiz.style.cssText = v ? `width:${W}px;height:${H}px;transform:translateX(${innerWidth}px) rotate(90deg)` : ''; aplica();
}
function aplica() { r.setPixelRatio(Math.min(devicePixelRatio || 1, NIV[niv])); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); r.getDrawingBufferSize(mar.u.res.value); post.mide(mar.u.res.value.x, mar.u.res.value.y, niv); const q = niv > 3 ? .25 : niv > 1 ? .32 : .38; mar.rt.setSize(Math.max(64, mar.u.res.value.x * q | 0), Math.max(32, mar.u.res.value.y * q | 0)); }
addEventListener('resize', () => { mide(); if (pausa) dibuja(); }); mide(); if (navigator.maxTouchPoints > 0) raiz.classList.add('tactil');

// ---------- mensajes y marcador ----------
const msg = $('#mensaje'); let tMsg = 0, tInd = 0;
const di = (h, c = '', s = 1.4) => { msg.innerHTML = h; msg.className = 've ' + c; tMsg = s; };
const mm = x => { const d = Math.floor(x * 10 + 1e-6), s = d / 10; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')},${d % 10}`; };
const mc = x => { const c = Math.round(x * 100); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };
const ind = $('#indice'), pulso = c => { ind.classList.remove('sube', 'baja'); ind.classList.add(c); tInd = .5; };
function avisa(a) {
  if (a.tipo === 'cuenta') { di(a.n, 'gr', .9); son.nota([440], .14); }
  if (a.tipo === 'ya') { di('¡Ya!', 'gr', .8); son.nota([880], .3); }
  if (a.tipo === 'boya') { pulso('sube'); son.nota([660, 990], .07); }
  if (a.tipo === 'fallo') { pulso('baja'); son.nota([220, 150], .14, 'sawtooth', .16); di(`Boya fallada<small>${a.b.c === 'r' ? 'La roja se pasa por su derecha' : 'La amarilla se pasa por su izquierda'}${a.cala ? '. Motor calado' : ''}</small>`, 'mal', 1.8); }
  if (a.tipo === 'trucoHecho') { pulso('sube'); son.nota([523, 659, 784], .07); di(`${a.truco.nombre}<small>+${a.p} de rendimiento</small>`, 'oro'); }
  if (a.tipo === 'scrub') { son.nota([392, 587], .06); di('¡Tumbada!<small>Vuelo bajo y rápido. Endereza antes de caer</small>', 'oro', 1.1); }
  if (a.tipo === 'precarga') { son.nota([330, 660], .06); di('¡Precarga!<small>Salto más alto</small>', 'oro', 1.1); }
  if (a.tipo === 'caida') { pulso('baja'); di(`Al agua<small>${a.motivo === 'truco' ? 'El truco se quedó a medias' : 'Golpe demasiado fuerte'}</small>`, 'mal', 1.8); }
  if (a.tipo === 'vuelta') { son.nota(a.record ? [523, 659, 784, 1046] : [523, 523], .1); di(`${mc(a.t)}<small>${a.anula ? 'Vuelta con piloto automático: no cuenta' : a.record ? (a.ant ? `Récord, ${(a.ant - a.t).toFixed(2).replace('.', ',')} s menos` : 'Tu primera marca. Ya corres contra tu fantasma') : `A ${(a.t - carrera.mejor.t).toFixed(2).replace('.', ',')} s de tu mejor vuelta`} · boyas ${a.aciertos} de ${boyas.length}</small>`, a.record ? 'oro' : '', 3.6); }
}
// plano del circuito
const pl = $('#plano'), pc = pl.getContext('2d'), fondo = document.createElement('canvas'); fondo.width = fondo.height = 220; const PX = x => 110 + x * .36, PZ = z => 110 + z * .36;
{ const k = fondo.getContext('2d'); k.lineJoin = 'round'; for (const [w, c] of [[13, '#04141c99'], [6, '#f6f3ea']]) { k.lineWidth = w; k.strokeStyle = c; k.beginPath(); linea.forEach((p, i) => i ? k.lineTo(PX(p.x), PZ(p.z)) : k.moveTo(PX(p.x), PZ(p.z))); k.closePath(); k.stroke(); } k.fillStyle = '#ff5a2b'; for (const p of rampas) k.fillRect(PX(p.x) - 5, PZ(p.z) - 5, 10, 10); }
const pone = (() => { const m = new Map(); return (id, v) => { if (m.get(id) !== v) { m.set(id, v); $(id).textContent = v; } }; })();
const gu = $('#guia'), gb = gu.querySelector('b'), vp = new THREE.Vector3(); let tH = 0;
function marcador(dt, fg) {
  if ((tMsg -= dt) <= 0) msg.classList.remove('ve'); if ((tInd -= dt) <= 0) ind.classList.remove('sube', 'baja');
  // guía sobre la siguiente boya
  const b = boyas[carrera.sig] || (carrera.sig >= boyas.length ? null : boyas[0]);
  if (!b || portada) gu.style.display = 'none'; else {
    const d = Math.hypot(b.x - moto.x, b.z - moto.z); vp.set(b.x, 9.5, b.z).project(cam); let x = vp.x, y = vp.y; if (vp.z > 1) { x = x > 0 ? -1 : 1; y = .1; } // detrás de la cámara
    if (d > 260 || (d < 42 && vp.z < 1 && Math.abs(vp.x) < .8)) gu.style.display = 'none'; else { gu.style.display = ''; gu.className = b.c; x = Math.max(-.62, Math.min(.72, x)); y = Math.max(.38, Math.min(.5, y + .06)); gu.style.transform = `translate(${((x * .5 + .5) * W).toFixed(1)}px,${((-y * .5 + .5) * H).toFixed(1)}px)`; const z = Math.round(d / 5) * 5 + ' m'; if (gb.textContent !== z) gb.textContent = z; }
  }
  if ((tH -= dt) > 0) return; tH = .06;
  pone('#vuelta', carrera.vueltaN ? 'Vuelta ' + carrera.vueltaN : 'Salida'); pone('#crono', mm(carrera.t)); pone('#mejorE', carrera.propio ? 'Tu mejor' : 'A batir'); pone('#mejor', carrera.mejor ? mc(carrera.mejor.t) : '–'); const di_ = carrera.corre && carrera.t > 2 ? carrera.dif : null; pone('#dif', di_ == null ? '' : (di_ >= 0 ? '+' : '−') + Math.abs(di_).toFixed(1).replace('.', ',')); $('#dif').className = di_ < 0 ? 'bien' : 'mal';
  $('#vel b').textContent = Math.round(Math.hypot(moto.vel, moto.enAire ? moto.vy : 0) * 3.6); $('#arco').style.strokeDasharray = `${moto.medidor * .75} 100`; const tr = moto.truco; $('#esfera').style.background = tr ? `conic-gradient(#ff3a24 ${tr && moto.tTruco / tr.t * 360}deg,#dfe6e8 0)` : ''; ind.classList.toggle('entruco', !!tr); if (tr) pone('#trucoT', tr.nombre); const cal = moto.calado > 0; ind.classList.toggle('calado', cal); pone('#medT', cal ? 'Motor calado' : 'Rendimiento'); raiz.classList.toggle('aire', moto.enAire && moto.aire > .12 && moto.vuelo > .55 && !moto.truco && moto.caido <= 0);
  pc.clearRect(0, 0, 220, 220); pc.drawImage(fondo, 0, 0); const pt = (x, z, c, q) => { pc.fillStyle = '#04141c'; pc.beginPath(); pc.arc(PX(x), PZ(z), q + 3, 0, 7); pc.fill(); pc.fillStyle = c; pc.beginPath(); pc.arc(PX(x), PZ(z), q, 0, 7); pc.fill(); }; if (b) pt(b.x, b.z, b.c === 'r' ? '#ff2a20' : '#ffc400', 5); if (fg) pt(fg[0], fg[2], '#6fe0ff', 6); pt(moto.x, moto.z, '#ffffff', 9);
}

// ---------- acciones ----------
const ACC = {
  entra() { if (!portada || $('#entra').disabled) return; son.arranca(); son.calla(son.mudo); portada = false; raiz.classList.remove('portada'); portadaA('menu'); ACC.reinicia(); if (niv > 1) subir = true; if (ctl.tactil || navigator.maxTouchPoints > 0) { const e = document.documentElement; try { e.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch {} } },
  reinicia() { if (portada) return; if (pausa) ACC.pausa(false); carrera.reinicia(); estelas.limpia(); fuera = null; piloto.nt = 0; di('3', 'gr', .9); son.nota([440], .14); camY = null; if (liebre) ponLiebre(true); },
  pausa(v = !pausa) { if (portada) return; if (v && panel) ACC.panel(); pausa = v; ctl.dedos([]); ctl.te.clear(); raiz.classList.toggle('pausa', v); if (v) { son.motor(moto, false); portadaA('pausa'); dibuja(); } else { ult = performance.now(); portadaA('menu'); } },
  menu() { pausa = false; portada = true; raiz.classList.remove('pausa'); raiz.classList.add('portada'); son.motor(moto, false); carrera.reinicia(); carrera.avisos.length = 0; estelas.limpia(); fuera = null; camY = null; tMsg = 0; moto.coloca(40); copia(antes, moto); ult = performance.now(); portadaA('menu'); },
  recoloca() { if (!portada) moto.recoloca(); },
  panel() { const p = $('#panel'); if (panel) { p.hidden = true; panel = null; raiz.classList.remove('conpanel'); if (!portada) di('Sigues tú', '', 1); return; } p.hidden = false; raiz.classList.add('conpanel'); panel = hazPanel(p, { cierra: ACC.panel, auto: v => { auto = v; }, liebre: ponLiebre, olvida: () => carrera.olvida() }); p.querySelector('#pAuto').checked = auto; p.querySelector('#pLiebre').checked = !!liebre; },
  sonido() { son.calla(!son.mudo); raiz.classList.toggle('mudo', son.mudo); },
};
raiz.classList.toggle('mudo', son.mudo); arrastra($('#panel'), () => ctl.vertical);
$('#entra').onclick = ACC.entra; $('#bPanel').onclick = ACC.panel; $('#bPausa').onclick = () => ACC.pausa();
const pantalla = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); } catch {} };
// ---------- menú: una sola capa con varias vistas ----------
function portadaA(v) {
  for (const s of document.querySelectorAll('#inicio [data-v]')) s.hidden = s.dataset.v !== v; raiz.dataset.vista = v;
  if (v === 'menu') $('#marca').innerHTML = carrera.propio ? `Tu récord en Cala Bruma <b>${mc(carrera.mejor.t)}</b>` : `Marca a batir en Cala Bruma <b>${mc(carrera.mejor.t)}</b>`;
  if (v === 'opciones') pintaOp(); if (v === 'taller') { giroT = 0; pintaT(); }
}
let pes = 'moto'; const pintaT = () => { const l = $('#tLista'), y = l.scrollTop; Taller.pintaTaller(l, pes, taller); l.scrollTop = y; for (const b of document.querySelectorAll('#tPes button')) b.setAttribute('aria-pressed', b.dataset.p === pes); };
const visteT = () => { Taller.guarda(taller); modelo.viste(taller); pintaT(); };
// arrastrar por la derecha gira la moto; arrastrar por la lista la desplaza
{ const l = $('#tLista'); arrastra(l, () => ctl.vertical); let x = null; const I0 = $('#inicio'), px = e => ctl.vertical ? e.clientY : e.clientX; I0.addEventListener('pointerdown', e => { x = enTaller() && !e.target.closest('[data-v]') ? px(e) : null; }); I0.addEventListener('pointermove', e => { if (x === null || !e.buttons) return; giroT -= (px(e) - x) * .011; x = px(e); tocaT = 3; }); }
const vuelve = () => portadaA(vistaPrev === 'pausa' ? 'pausa' : 'menu');
function pintaOp() {
  const mar = Object.keys(MARES).find(k => Object.entries(MARES[k]).every(([a, b]) => A[a] === b)), marca = (q, v) => { for (const b of document.querySelectorAll(q + ' button')) b.setAttribute('aria-pressed', b.dataset.o === v); };
  marca('#oMar', mar); marca('#oCal', calidad); marca('#oSon', son.mudo ? 'no' : 'si'); $('#oBorra').disabled = !carrera.propio; $('#oBorra').textContent = carrera.propio ? 'Borrar mi récord' : 'Sin récord todavía'; $('#oPant').hidden = !document.fullscreenEnabled;
}
$('#inicio').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const o = b.dataset.o, g = b.parentElement.id; son.nota([620], .05);
  if (b.dataset.ir) { vistaPrev = raiz.dataset.vista; portadaA(b.dataset.ir); }
  if (b.dataset.acc === 'vuelve') vuelve(); if (b.dataset.acc === 'sigue') ACC.pausa(false); if (b.dataset.acc === 'reinicia') ACC.reinicia(); if (b.dataset.acc === 'menu') ACC.menu();
  if (b.dataset.p) { pes = b.dataset.p; $('#tLista').scrollTop = 0; pintaT(); }
  if (b.dataset.k) { const k = b.dataset.k, v = b.dataset.v2; Taller.cambia(taller, k, v); visteT(); $(`#tLista [data-k=${k}][data-v2="${v}"]`)?.focus({ preventScroll: true }); }
  if (b.id === 'tAzar') { Object.assign(taller, Taller.alAzar(pes)); visteT(); }
  if (g === 'oMar') { Object.assign(A, MARES[o]); guarda(); pintaOp(); }
  if (g === 'oCal') { calidad = o; try { localStorage.setItem('splashjet.calidad', o); } catch {} niv = NIVC[o]; aplica(); if (pausa) dibuja(); pintaOp(); }
  if (g === 'oSon') { if ((o === 'no') !== son.mudo) ACC.sonido(); pintaOp(); }
  if (b.id === 'oPant') pantalla();
  if (b.id === 'oBorra') { if (b.dataset.seguro) { delete b.dataset.seguro; carrera.olvida(); pintaOp(); } else { b.dataset.seguro = 1; b.textContent = 'Toca otra vez para borrarlo'; } } else if ($('#oBorra').dataset.seguro) { delete $('#oBorra').dataset.seguro; pintaOp(); }
});
addEventListener('keydown', e => { if (e.code === 'Escape') { if (raiz.dataset.vista === 'opciones' || raiz.dataset.vista === 'como' || raiz.dataset.vista === 'taller') vuelve(); else ACC.pausa(); } });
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
  const bot = portada || (panel && auto); carrera.auto = !!bot;
  if (bot) piloto.paso(); if (!portada && carrera.salida > 0) { moto.ctl.gas = 0; moto.vx *= .97; moto.vz *= .97; const p = linea[moto.pista]; }
  if (enTaller()) { moto.ctl.gas = 0; moto.ctl.giro = 0; moto.ctl.peso = 0; moto.vx *= .985; moto.vz *= .985; } // quieta, para verla bien
  copia(antes, moto); moto.paso(DT);
  if (liebre) { const l = liebre, d = mod((l.m.pista - moto.pista) / NL * LARGO + LARGO / 2, LARGO) - LARGO / 2; l.p.ritmo = Math.min(1, Math.max(.35, 1.15 - (d - 14) * .03)); l.p.paso(); if (carrera.salida > 0 && !portada) l.m.ctl.gas = 0; if (Math.abs(d) > 42) { l.m.coloca(moto.pista / NL * LARGO + 18); l.m.vx = moto.vx * .8; l.m.vz = moto.vz * .8; } l.ant = l.ant || {}; copia(l.ant, l.m); l.m.paso(DT); for (const e of l.m.sucesos.splice(0)) alAgua(e, l.m);
    const X = moto.x - l.m.x, Z = moto.z - l.m.z, q = Math.hypot(X, Z); if (q < 1.7 && Math.abs(moto.y - l.m.y) < 1.2) { const nx = X / (q || 1), nz = Z / (q || 1), k = (1.7 - q) / 2; moto.x += nx * k; moto.z += nz * k; l.m.x -= nx * k; l.m.z -= nz * k; const v = (moto.vx - l.m.vx) * nx + (moto.vz - l.m.vz) * nz; if (v < 0) { moto.vx -= nx * v * .6; moto.vz -= nz * v * .6; l.m.vx += nx * v * .6; l.m.vz += nz * v * .6; } } }
  if (!portada) carrera.paso(DT);
  for (const e of moto.sucesos.splice(0)) {
    const f = alAgua(e, moto); if (f && !portada) son.golpe(f); if (!portada) carrera.suceso(e);
    if (e.tipo === 'caida') fuera = { x: moto.x, y: moto.y + 1.1, z: moto.z, vx: moto.vx * .75 + (Math.random() - .5) * 3, vy: 4.2, vz: moto.vz * .75 + (Math.random() - .5) * 3, r: 0 };
    if (e.tipo === 'zambulle') { agua.zambulle(moto, e.fuerza, sella); if (!portada) gota = Math.max(gota, .5 + e.fuerza); if (!portada) son.golpe(6 + 6 * e.fuerza); } if (e.tipo === 'sube') fuera = null; if (e.tipo === 'recoloca') { fuera = null; camY = null; copia(antes, moto); } if (e.tipo === 'choque' && !portada) son.golpe(e.fuerza * .4);
  }
  if (fuera) { const f = fuera, h = moto.agua(f.x, f.z) - .05; f.vy -= 9.8 * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.z += f.vz * DT; if (f.y < h) { if (!f.m) { f.m = 1; agua.golpe(f.x, h, f.z, f.vx, f.vz, 6, sella); } f.y += (h - f.y) * .1; f.vy *= .8; f.vx *= .97; f.vz *= .97; } f.r += (-1.25 - f.r) * DT * 3; if (moto.caido < .7) { const k = DT * 6; f.x += (moto.x - f.x) * k; f.z += (moto.z - f.z) * k; f.y += (moto.y + .9 - f.y) * k; f.r += -f.r * k; } }
}

// ---------- cámara ----------
const enTaller = () => portada && raiz.dataset.vista === 'taller'; let ve = 0, giroT = 0, tocaT = 0;
let tCae = 0, camYaw = moto.yaw, camY = null, campo = 62, cv = 0; const mira = new THREE.Vector3(), v3 = new THREE.Vector3();
function camara(e, dt) {
  if (camY === null) { camYaw = e.yaw; camY = e.y; } let q = mod(e.yaw - camYaw + Math.PI, 2 * Math.PI) - Math.PI; camYaw += q * (1 - Math.exp(-dt * A.camSuave)); { const baja = e.y < camY; tCae = moto.enAire && moto.aire > .5 ? 1 : Math.max(0, tCae - dt * .9); camY += (e.y - camY) * (1 - Math.exp(-dt * (moto.enAire ? (baja ? 1.6 : 7) : tCae > 0 ? 1.8 + 2.7 * (1 - tCae) : 4.5))); camY = Math.min(camY, e.y + 2.5); } cv += (Math.min(1.1, moto.vel / 38) - cv) * (1 - Math.exp(-dt * 3));
  const cerca = portada ? 1 : 1 - A.camCerca * (1 - Math.min(1, cv / .72)); const giro = portada ? camYaw + .75 + Math.sin(t * .13) * .5 : camYaw, d = (A.camDistancia * (portada ? 1.05 : 1) + cv * .7) * cerca, h = A.camAltura * (portada ? .62 : .35 + .65 * cerca), x = e.x - Math.sin(giro) * d, z = e.z - Math.cos(giro) * d; const suelo = Math.max(moto.agua(x, z) + .7, mapa(relieve, x, z) + 1); cam.position.set(x, Math.max(camY + h, suelo), z);
  const l = portada ? 0 : 5; mira.set(e.x + Math.sin(giro) * l, camY + (portada ? .9 : 1.05 - 1.35 * Math.max(0, camY - e.y)), e.z + Math.cos(giro) * l); if (portada) { mira.x += Math.cos(giro) * 1.7; mira.z -= Math.sin(giro) * 1.7; } ve += ((enTaller() ? 1 : 0) - ve) * (1 - Math.exp(-dt * 5)); if (portada && ve > .01) { // taller: vuelta alrededor de la moto, encuadrada a la derecha
    if (tocaT > 0) tocaT -= dt; else giroT += dt * .22; const g = e.yaw + 2.45 + giroT, D = 3.9, lx = Math.cos(g) * 1.95, lz = -Math.sin(g) * 1.95, q = v3.set(e.x - Math.sin(g) * D + lx, e.y + 1.6, e.z - Math.cos(g) * D + lz); q.y = Math.max(q.y, moto.agua(q.x, q.z) + .6); cam.position.lerp(q, ve); mira.lerp(q.set(e.x + lx, e.y + .82, e.z + lz), ve); }
  if (window.__cam) { const [a, D, al] = window.__cam, g = a === 'sol' ? Math.atan2(SOL.x, SOL.z) : e.yaw + a; cam.position.set(e.x - Math.sin(g) * D, e.y + al, e.z - Math.cos(g) * D); mira.set(e.x, e.y + (a === 'sol' ? 2.6 : .7), e.z); } cam.up.set(0, 1, 0); cam.lookAt(mira); if (!portada) cam.rotateZ(-moto.dir * (.02 + .05 * moto.lean));
  const c = A.camCampo + A.camVelocidad * cv * cv; if (Math.abs(c - campo) > .02) { campo = c; cam.fov = c; cam.updateProjectionMatrix(); }
}

// ---------- bucle ----------
let ult = performance.now(), sf = 0, nf = 0, buenos = 0, ms = 0; const fg = new Array(8).fill(0), I = {}, mez = (a, b, k) => a + (b - a) * k, NOMF = ['', 'izq', 'der', 'aba', 'arr'];
const interp = (d, a, m, k) => { d.x = mez(a.x, m.x, k); d.y = mez(a.y, m.y, k); d.z = mez(a.z, m.z, k); d.yaw = a.yaw + (mod(m.yaw - a.yaw + Math.PI, 2 * Math.PI) - Math.PI) * k; d.pit = mez(a.pit, m.pit, k); d.rol = mez(a.rol, m.rol, k); d.dir = m.dir; d.lean = m.lean; d.truco = m.truco && m.truco.id; d.tt = m.truco ? m.tTruco / m.truco.t : 0; d.agacha = Math.min(1, m.golpeN * .12 + (m.enAire ? 0 : Math.abs(m.vpit) * .12)); return d; };
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const real = (ahora - ult) / 1000; ult = ahora; if (!(real > 0) || pausa) return; avanza(Math.min(real, .1)); medidor(real);
}
function avanza(dt) {
  const t0 = performance.now(); t += dt; U.t.value = t; if (!portada && !(panel && auto)) { ctl.enAire = moto.enAire; ctl.lee(moto.ctl, dt); }
  resto += dt; while (resto >= DT) { paso(); resto -= DT; } const k = resto / DT; interp(I, antes, moto, k); I.fuera = fuera; I.v = moto.vel; modelo.pon(I, dt); while (carrera.avisos.length) avisa(carrera.avisos.shift());
  if (liebre && liebre.ant) { const J = interp({}, liebre.ant, liebre.m, k); liebre.mod.pon(J, dt); agua.moto(liebre.m, dt, sella); }
  const f = !portada && carrera.fantasma(fg); fant.g.visible = !!f; if (f) { const d = Math.hypot(f[0] - I.x, f[2] - I.z); fant.mf.uniforms.al.value = Math.min(1, Math.max(.0, (d - 1.2) / 5)); const q = Math.floor(f[7]); fant.pon({ x: f[0], y: Math.max(f[1], moto.agua(f[0], f[2]) - .2), z: f[2], yaw: f[3], pit: f[4], rol: f[5], dir: Math.max(-1, Math.min(1, f[5] * 1.4)), lean: Math.min(1, Math.abs(f[5]) * .8), truco: NOMF[q] || null, tt: (f[7] - q) / .99 }, dt); }
  agua.moto(moto, dt, sella); camara(I, dt); cam.updateMatrixWorld();
  for (const b of mundo.boyas) { const X = b.b.x - I.x, Z = b.b.z - I.z; b.G.visible = X * X + Z * Z < 90000; if (!b.G.visible) continue; const h = moto.agua(b.b.x, b.b.z); b.G.position.y = h; b.G.rotation.z = Math.sin(t * 1.3 + b.fase) * .06; b.G.rotation.x = Math.cos(t * 1.1 + b.fase) * .05; const s = b.b === boyas[carrera.sig] ? 1.25 + Math.sin(t * 6) * .1 : 1.1; b.F.scale.set(Math.sign(b.F.scale.x) * s, s, s); }
  const al = Math.max(0, I.y - moto.agua(I.x, I.z)); mundo.decorado.mueve(t, I.x, I.z, (a, b) => moto.agua(a, b)); mar.u.sombra.value.set(I.x - SOL.x * al * 1.2, I.z - SOL.z * al * 1.2, I.yaw, al);
  // la luz de sombras sigue a la moto
  foco.target.position.set(I.x, I.y + .8, I.z); foco.position.copy(SOL).multiplyScalar(22).add(foco.target.position);
  r.info.reset(); mar.actualiza(I.x, I.z, A.olaPicada * Math.min(1.5, A.olaAltura)); agua.actualiza(t, r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
  if (!window.__sinDibujo && (niv < 2 || nPint % (niv > 3 ? 3 : 2) === 0)) mar.refleja(cam, noRef); nPint++; if (!window.__sinDibujo) dibuja(dt); if (!portada) son.motor(moto, true); marcador(dt, f); ms += (performance.now() - t0 - ms) * .05;
}
// lo que necesita la pasada final: velocidad, giro de cámara, punto de fuga y dónde está la moto en pantalla
const P0 = { vel: 0, gira: 0, foco: new THREE.Vector2(.5, .6), moto: new THREE.Vector3(.5, .4, .1), gota: 0, t: 0 }, pv = new THREE.Vector3(); let yawAnt = 0, gota = 0;
function dibuja(dt = 0) {
  if (dt) { const g = mod(camYaw - yawAnt + Math.PI, 2 * Math.PI) - Math.PI; yawAnt = camYaw; P0.gira += (Math.max(-.02, Math.min(.02, g / dt * .004)) - P0.gira) * .3; gota = Math.max(0, gota - dt * .75); }
  P0.vel = portada ? 0 : Math.max(0, cv - .35) * 1.4 * A.desenfoque; if (portada) P0.gira = 0; P0.gota = Math.min(1, gota) * .8; P0.t = t;
  cam.getWorldDirection(pv); pv.y = 0; pv.normalize().multiplyScalar(400).add(cam.position).project(cam); P0.foco.set(pv.x * .5 + .5, pv.y * .5 + .5); pv.set(moto.x, moto.y + .8, moto.z); const dz = pv.distanceTo(cam.position); pv.project(cam); P0.moto.set(pv.x * .5 + .5, pv.y * .5 + .5, 1.25 / dz);
  r.shadowMap.needsUpdate = true; const sh = foco.shadow; mar.u.hSom.value = sh.map ? 1 : 0; if (sh.map) { mar.u.smap.value = sh.map.texture; mar.u.mSom.value.copy(sh.matrix); } post.pinta(escena, cam, P0);
}
let nPint = 0; const noRef = [agua.m, fant.g, ...mundo.sinReflejo];
function medidor(dt) { // baja la resolución si el móvil no llega a 60
  if (dt > .25 || document.hidden) return; sf += dt; nf++; if (sf < .7) return; const m = sf / nf * 1000; sf = nf = 0; if (panel) panel.fps(`${Math.round(1000 / m)} fps · resolución ${Math.round(r.getPixelRatio() * 100) / 100}× · ${r.info.render.calls} dibujos · ${Math.round(r.info.render.triangles / 1000)} mil triángulos · procesador ${ms.toFixed(1)} ms`);
  if (window.__fijo || calidad !== 'auto') return; if (m > 19.5) { buenos = 0; if (++malos > 1 && niv < NIV.length - 1) { niv++; malos = 0; aplica(); subir = false; } } else { malos = 0; if (m < 17.3 && subir && ++buenos > 12 && niv > 0) { niv--; buenos = 0; aplica(); } }
}
let malos = 0, subir = true;
moto.coloca(40); camYaw = moto.yaw; post.pinta(escena, cam, P0);
const listo = () => { avanza(1 / 60); $('#entra').disabled = false; $('#entra').textContent = 'Contrarreloj'; portadaA('menu'); ult = performance.now(); if (!window.__parado) requestAnimationFrame(cuadro); };
window.__juego = { moto, modelo, taller, carrera, avanza, ACC, A, r, estelas, ctl, piloto, cam, mar, ponLiebre, paso, get niv() { return niv; }, get pausa() { return pausa; }, get calidad() { return calidad; }, get camY() { return camY; }, get ms() { return ms; } };
requestAnimationFrame(listo);
document.addEventListener('visibilitychange', () => { if (document.hidden && !portada && !pausa && !(panel && auto)) ACC.pausa(true); if (son.c) document.hidden ? son.c.suspend() : son.c.resume(); });
