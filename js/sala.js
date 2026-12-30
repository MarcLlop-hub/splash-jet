// Salas privadas: hasta seis personas en la misma carrera, en directo. Cada móvil calcula su moto y manda dónde está ocho veces por segundo.
// salas/<código> = { de: quien la crea, r: {c, mar, v, n, t0, q}, j: {uid: ficha}, p: {uid: posición} }
import { red, codigo } from './red.js';
import { linea, NL, LARGO, mod } from './circuito.js';
import { Moto, TRUCOS, ORDEN } from './moto.js';
import { parrilla } from './rivales.js';
import { valida, limpiaNick } from './taller.js';
import { sano } from './seguro.js';
export const MAXIMO = 6, CADA = .125, RETRASO = .3;
export class Sala {
  // al(que): 'r' cambian las reglas, 'j' la gente, 'fin' se ha cerrado
  constructor(al) { this.al = al; this.cod = ''; this.limpia(); }
  limpia() { for (const f of this.quita || []) f(); this.quita = []; this.r = null; this.j = {}; this.p = {}; this.de = ''; this.n = 0; this.b = null; this.desfase = 0; }
  get mia() { return !!this.cod && this.de === red.uid; }
  get yo() { return this.yoU; }
  ahora() { return Date.now() + this.desfase; } // hora del servidor
  ref(x = '') { return this.b.D.ref(this.b.db, `salas/${this.cod}${x && '/' + x}`); }
  async crea(ficha, r) {
    this.b = await red.directo(); this.yoU = red.uid; const { D } = this.b, vieja = leeVieja(); if (vieja) { this.cod = vieja; await D.remove(this.ref()).catch(() => {}); }
    for (let i = 0; ; i++) { this.cod = codigo(6); try { await D.set(this.ref(), { de: red.uid, ts: D.serverTimestamp(), r: { ...r, n: 0, t0: 0, q: '' }, j: { [red.uid]: { ...ficha, on: true, l: true, n: 0 } } }); break; } catch (e) { if (i > 1) { this.cod = ''; throw e; } } }
    pon(this.cod); this.de = red.uid; this.escucha(ficha);
  }
  // devuelve '' si va bien, o por qué no
  async entra(cod, ficha) {
    this.b = await red.directo(); this.yoU = red.uid; const { D } = this.b; this.cod = cod; const v = (await D.get(this.ref())).val(); if (!v?.de || !v.r) { this.cod = ''; return 'nadie'; }
    if (!v.j?.[red.uid] && Object.values(v.j || {}).filter(x => x.on).length >= MAXIMO) { this.cod = ''; return 'llena'; } this.de = v.de; await D.set(this.ref('j/' + red.uid), { ...ficha, on: true, l: true, n: 0 }); this.n = v.r.n; this.escucha(ficha); return '';
  }
  escucha(ficha) {
    const { D, db } = this.b, on = (r, f) => this.quita.push(D.onValue(r, f, () => {})), mio = 'j/' + red.uid; on(D.ref(db, '.info/serverTimeOffset'), s => { this.desfase = s.val() || 0; });
    // si se corta un momento (cambiar de app, túnel), al volver sigue en la sala
    on(D.ref(db, '.info/connected'), s => { if (!s.val()) return; D.onDisconnect(this.ref(mio + '/on')).set(false); D.set(this.ref(mio + '/on'), true).catch(() => {}); });
    on(this.ref('r'), s => { const v = s.val(); if (!v) return this.cierra(); this.r = v; this.al('r'); }); on(this.ref('j'), s => { const v = s.val() || {}; if (this.j[red.uid] && !v[red.uid]) return this.cierra(); this.j = v; this.al('j'); });
    const llega = s => { if (s.key !== this.yoU) this.p[s.key] = String(s.val()); this.nuevo?.(s.key, this.p[s.key]); }; this.quita.push(D.onChildAdded(this.ref('p'), llega, () => {}), D.onChildChanged(this.ref('p'), llega, () => {}));
  }
  cierra() { const c = this.cod; this.limpia(); this.cod = ''; if (c) { red.directo().then(b => b.D.goOffline(b.db)).catch(() => {}); if (c === leeVieja()) pon(''); this.al('fin'); } }
  async sale() { if (!this.cod) return; const { D, db } = this.b, r = this.ref(), mia = this.mia, u = this.yoU, j = this.ref('j/' + u), p = this.ref('p/' + u), o = this.ref(`j/${u}/on`); this.limpia(); this.cod = ''; try { await D.onDisconnect(o).cancel(); if (mia) { await D.remove(r); pon(''); } else { await D.remove(p); await D.remove(j); } } catch {} if (!this.cod) D.goOffline(db); }
  get gente() { return Object.entries(this.j).map(([uid, v]) => ({ uid, nick: sano(limpiaNick(v?.nick)) || 'Sin nick', num: Number.isInteger(v?.num) ? v.num : 0, on: !!v?.on, l: !!v?.l, n: v?.n || 0, a: v?.a })).sort((a, b) => (b.uid === this.de) - (a.uid === this.de) || (a.uid < b.uid ? -1 : 1)); }
  get corren() { return this.r?.q ? this.r.q.split(',') : []; }
  reglas(o) { return this.b.D.update(this.ref('r'), o).catch(() => {}); }
  mio(o) { return this.b.D.update(this.ref('j/' + this.yoU), o).catch(() => {}); }
  empieza() { const q = this.gente.filter(x => x.on && x.l).slice(0, MAXIMO).map(x => x.uid); return this.reglas({ n: this.r.n + 1, t0: 0, q: q.join(',') }); }
  manda(t) { this.b.D.set(this.ref('p/' + this.yoU), t).catch(() => {}); }
}
const K = 'splashjet.sala', leeVieja = () => { try { return localStorage.getItem(K) || ''; } catch { return ''; } }, pon = v => { try { v ? localStorage.setItem(K, v) : localStorage.removeItem(K); } catch {} };
const r2 = v => Math.round(v * 100) / 100, giro = q => mod(q + Math.PI, 2 * Math.PI) - Math.PI, metros = m => m.pista / NL * LARGO;
// las motos de los demás, con la misma forma que Rivales para que el juego las pinte igual
export class Remotos {
  constructor(estelas, haz) { this.estelas = estelas; this.haz = haz; this.mods = []; this.motos = []; this.l = []; this.activo = false; this.yo = null; }
  empieza(moto, sala) {
    this.sala = sala; this.activo = true; this.V = sala.r.v; const g = sala.corren, G = Object.fromEntries(sala.gente.map(x => [x.uid, x])); this.n = sala.r.n; this.tm = 0; this.mandado = 0; this.t0 = 0; this.tr = -9;
    this.yo = { nombre: 'yo', yo: true, m: moto, d: 0, fin: 0 }; moto.coloca(...parrilla(Math.max(0, g.indexOf(sala.yo)))); moto.medidor = 30; this.yo.s = metros(moto); this.yo.d = this.yo.s - LARGO;
    this.l = g.filter(u => u !== sala.yo && G[u]).map((uid, i) => { let a = null; try { a = JSON.parse(G[uid].a); } catch {} const cfg = { ...valida(a), num: G[uid].num || 1, nick: G[uid].nick }, m = this.motos[i] ||= new Moto(this.estelas), mod = this.mods[i] ||= this.haz(cfg); mod.viste(cfg); mod.g.visible = true; m.coloca(...parrilla(g.indexOf(uid))); return { uid, nombre: G[uid].nick, num: G[uid].num, cfg, m, mod, ant: { x: m.x, y: m.y, z: m.z, yaw: m.yaw, pit: 0, rol: 0 }, b: [], d: metros(m) - LARGO, fin: 0, visto: 0, yo: false }; });
    this.todos = [this.yo, ...this.l]; sala.nuevo = (u, t) => this.llega(u, t); for (const u in sala.p) this.llega(u, sala.p[u]);
  }
  para() { this.activo = false; if (this.sala) this.sala.nuevo = null; }
  get t() { const r = this.sala.r; if (!this.t0 && r?.n === this.n && r.t0) this.t0 = r.t0; return this.t0 ? (this.sala.ahora() - this.t0) / 1000 : -9; } // segundos desde la salida, iguales para todos
  // carrera|tiempo|x|altura sobre el agua|z|y|yaw|pit|rol|velocidad|truco|metros|llegada
  llega(u, t) { const q = this.l.find(x => x.uid === u), v = String(t).split('|').map(Number); if (!q || v.length !== 13 || !v.every(Number.isFinite) || v[0] !== this.n) return; if (q.b.length && v[1] <= q.b.at(-1)[1]) return; q.b.push(v); if (q.b.length > 12) q.b.shift(); q.visto = performance.now(); if (v[12] > 0 && !q.fin) q.fin = v[12]; }
  manda(dt, ya = false) {
    this.tm -= dt; const f = this.yo.fin; if (!ya && (this.tm > 0 || this.t < 0)) return; this.tm = f ? 1.5 : CADA; if (f && !ya && ++this.mandado > 6) return; const m = this.yo.m, i = m.truco ? ORDEN.indexOf(m.truco.id) + r2(m.tTruco / m.truco.t) * .99 : 0;
    this.sala.manda([this.n, r2(this.t), r2(m.x), r2(m.y - m.agua(m.x, m.z)), r2(m.z), r2(m.y), r2(giro(m.yaw)), r2(m.pit), r2(m.rol), r2(m.vel), r2(i), Math.round(this.yo.d), r2(f)].join('|'));
  }
  paso(dt) { // coloca cada moto donde estaba hace un momento, entre dos avisos; si faltan, sigue recta un poco
    { const y = this.yo, s = metros(y.m); y.d += mod(s - y.s + LARGO / 2, LARGO) - LARGO / 2; y.s = s; } const T = this.t; this.tr = Math.abs(T - this.tr) < .3 ? this.tr + dt + (T - this.tr) * .01 : T; const t = this.tr - RETRASO;
    for (const q of this.l) {
      const m = q.m, a = q.ant, b = q.b; a.x = m.x; a.y = m.y; a.z = m.z; a.yaw = m.yaw; a.pit = m.pit; a.rol = m.rol; if (!b.length) continue; let i = b.length - 1; while (i > 0 && b[i][1] > t) i--; const p = b[i], s = b[i + 1]; let x, z, h, Y, yw, v = p[9], k = 0;
      if (s && t > p[1]) { k = (t - p[1]) / (s[1] - p[1]); const e = j => p[j] + (s[j] - p[j]) * k; x = e(2); h = e(3); z = e(4); Y = e(5); yw = p[6] + giro(s[6] - p[6]) * k; m.pit = p[7] + giro(s[7] - p[7]) * k; m.rol = p[8] + giro(s[8] - p[8]) * k; q.d = e(11); v = e(9); }
      else { const w = s ? 0 : Math.max(0, Math.min(.4, t - p[1])); yw = p[6]; x = p[2] + Math.sin(yw) * v * w; z = p[4] + Math.cos(yw) * v * w; h = Math.max(0, p[3]) > .4 ? p[3] : 0; Y = p[5]; m.pit = p[7]; m.rol = p[8]; q.d = p[11] + v * w; if (!s && t - p[1] > .4) v = 0; }
      m.pista = mod(Math.round(mod(q.d, LARGO) / LARGO * NL), NL); m.x = x; m.z = z; m.y = Y; const g = m.agua(x, z), tr = s && k > .5 ? s[10] : p[10], id = tr > 0 || Math.floor(tr) > 0 ? ORDEN[Math.floor(tr)] : null; m.enAire = h > .45; m.y = g + h; m.yaw = yw; m.vx = Math.sin(yw) * v; m.vz = Math.cos(yw) * v; m.vf = v; m.gas = v > 3 ? 1 : 0; m.dir = Math.max(-1, Math.min(1, m.rol * 1.4)); m.lean = Math.min(1, Math.abs(m.rol) * .8); m.truco = id && m.enAire ? TRUCOS[id] : null; m.tTruco = m.truco ? (tr % 1) / .99 * m.truco.t : 0;
      q.v = v; q.mod.g.visible = !(this.fuera(q) || (q.fin && this.t > q.fin + 3));
    } return 0;
  }
  // sin noticias en 8 s, o se ha ido de la sala
  fuera(q) { return !q.yo && !q.fin && (!this.sala.j[q.uid] || (this.t > 8 && performance.now() - q.visto > 8000)); }
  orden() { const k = q => q.yo ? q.d : q.d + (q.v || 0) * RETRASO; return [...this.todos].sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : this.fuera(a) - this.fuera(b) || k(b) - k(a)); }
  puesto() { return this.orden().indexOf(this.yo) + 1; }
  llegada() { if (!this.yo.fin) this.yo.fin = this.t; this.manda(0, true); }
  tabla() { return this.orden().map(q => ({ yo: q.yo, nombre: q.nombre, num: q.num, t: q.fin, fuera: this.fuera(q) })); }
}
