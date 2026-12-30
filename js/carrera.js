// Vueltas, boyas, medidor y fantasma.
import { A, INICIAL } from './ajustes.js';
import { ORDEN } from './moto.js';
import { boyas, LARGO, NL, mod, cercano } from './circuito.js';

const CLAVE = 'splashjet.mejor.v3';
const CLAVEV = 'splashjet.vueltas.v1';
export const HZ = 12; // muestras del fantasma por segundo

const clave = id => ({ bruma: '', coliseo: '.coliseo2' }[id] ?? '.' + id); // el Coliseo cambió de trazado: sus marcas viejas ya no valen
let cuenta = ''; // la cuenta con la que se ha entrado; sin cuenta, la de este móvil
const llave = (id, c = cuenta) => CLAVE + clave(id) + (c ? '@' + c : '');
export const usaCuenta = c => { cuenta = c || ''; };
export const mejorDe = (id, c = cuenta) => { try { const g = JSON.parse(localStorage.getItem(llave(id, c))); return g && g.t > 0 && Array.isArray(g.d) && g.d.length ? g : null; } catch { return null; } };
export const ponMejor = (id, m, c = cuenta) => { try { m ? localStorage.setItem(llave(id, c), JSON.stringify(m)) : localStorage.removeItem(llave(id, c)); } catch {} };
export const marcaDe = id => mejorDe(id)?.t || 0;
// solo valen las vueltas con el mar normal y sin tocar los ajustes: si no, los tiempos no se pueden comparar
export const limpia = (mar = false) => Object.keys(INICIAL).every(k => /^cam|^desen/.test(k) || (mar && /^ola/.test(k)) || A[k] === INICIAL[k]);
export class Carrera {
  // cada circuito tiene su marca, su fantasma y sus vueltas
  cambia(circuito, casa) { this.id = circuito; this.casa = casa; this.reto = null; this.reinicia(); }
  constructor(moto, casa = null, id = 'bruma') {
    this.moto = moto; this.casa = casa; this.id = id; this.reto = null; this.avisos = []; // reto: {t, d, a, nombre}, la sombra de otra persona
    this.quien = () => ({}); this.reinicia();
  }
  lee() {
    const g = mejorDe(this.id); this.mejor = g || this.casa; this.propio = !!g;
    // antes se guardaban las diez últimas: de ahí solo se aprovecha el nombre de la mejor
    try { const k = CLAVEV + clave(this.id), v = JSON.parse(localStorage.getItem(k)); if (v) { const q = g && !g.modelo && v.find(x => x && x.t === g.t); if (q) { Object.assign(g, { nick: q.nick, num: q.num, modelo: q.modelo }); ponMejor(this.id, g); } localStorage.removeItem(k); } } catch {}
  }
  get contra() { return this.reto || this.mejor; }
  reinicia() {
    this.lee(); this.limpia = true;
    this.moto.coloca(LARGO - 24); this.moto.medidor = 30;
    this.sPrev = LARGO - 24; this.vueltaN = 0; this.t = 0; this.corre = false; this.sig = 0; this.graba = []; this.aciertos = 0; this.fallos = 0;
    this.tm = 0; this.racha = 0; this.dif = null; this.salida = 3; this.iDif = 0; this.anula = false; this.ultima = null;
  }
  olvida() { this.mejor = this.casa; this.propio = false; ponMejor(this.id, null); }
  avisa(tipo, d = {}) { this.avisos.push({ tipo, ...d }); }
  sube(n) { this.moto.medidor = Math.max(0, Math.min(100, this.moto.medidor + n)); }

  paso(dt) {
    const m = this.moto;
    if (this.salida > 0) {
      const a = Math.ceil(this.salida); this.salida -= dt;
      if (this.salida <= 0) this.avisa('ya'); else if (Math.ceil(this.salida) !== a) this.avisa('cuenta', { n: Math.ceil(this.salida) });
      return;
    }
    const s = m.pista / NL * LARGO;
    let ds = s - this.sPrev; if (ds < -LARGO / 2) ds += LARGO; if (ds > LARGO / 2) ds -= LARGO;
    // ¿cruza la línea de meta?
    if (ds > 0 && this.sPrev > LARGO / 2 && s < LARGO / 2) {
      if (this.corre && this.sig >= boyas.length) this.cierra();
      if (!this.corre || this.sig >= boyas.length) { this.corre = true; this.vueltaN++; this.t = 0; this.tm = 0; this.sig = 0; this.graba = []; this.limpia = true; this.aciertos = this.fallos = 0; this.anula = this.auto; }
    if (this.auto) this.anula = true;
    }
    this.sPrev = s;
    if (!this.corre) return;
    this.t += dt; if (this.limpia && !limpia(this.conMar)) this.limpia = false;
    // boya siguiente
    const b = boyas[this.sig];
    if (b) {
      const X = m.x - b.x, Z = m.z - b.z, al = X * b.dx + Z * b.dz, la = -X * b.dz + Z * b.dx;
      if (al > 0 && Math.hypot(X, Z) < 75 && Math.abs(s - b.s) < 60) {
        const bien = b.c === 'r' ? la > 0 : la < 0;
        this.sig++;
        if (bien) { this.aciertos++; this.racha++; this.sube(A.medBoya); this.avisa('boya', { b, i: this.sig - 1 }); }
        else {
          this.fallos++; this.racha = 0; this.sube(-A.medFallo);
          const cala = m.medidor <= 0;
          if (cala) m.calado = Math.max(m.calado, A.calado);
          this.avisa('fallo', { b, cala, i: this.sig - 1 });
        }
      }
    }
    // fantasma
    if (this.t >= this.tm) {
      this.tm += 1 / HZ;
      const r = v => Math.round(v * 100) / 100;
      this.graba.push([r(m.x), r(m.y), r(m.z), r(m.yaw), r(m.pit), r(m.rol), Math.round(s), m.truco ? ORDEN.indexOf(m.truco.id) + r(m.tTruco / m.truco.t) * .99 : 0]);
    }
    if (this.contra) this.dif = this.diferencia(s);
  }
  diferencia(s) {
    const d = this.contra.d; let i = this.iDif || 0;
    if (i >= d.length || d[i][6] > s + 40) i = 0;
    while (i < d.length - 1 && d[i][6] < s && !(d[i][6] < 30 && s > LARGO - 60)) i++;
    this.iDif = i;
    const a = d[Math.max(0, i - 1)], b = d[i], k = b[6] > a[6] ? Math.min(1, Math.max(0, (s - a[6]) / (b[6] - a[6]))) : 0;
    return this.t - (Math.max(0, i - 1) + k) / HZ;
  }
  cierra() {
    const t = this.t, anula = this.anula, ant = this.propio ? this.mejor.t : null, sucia = !this.limpia, record = !anula && !sucia && this.cuenta !== false && (!this.propio || t < this.mejor.t);
    this.ultima = t;
    if (record) {
      this.mejor = { t, d: this.graba, ...this.quien() }; this.propio = true;
      ponMejor(this.id, this.mejor);
    }
    this.iDif = 0;
    this.avisa('vuelta', { t, record, anula, sucia, ant, aciertos: this.aciertos, fallos: this.fallos });
  }
  suceso(e) { // los que vienen de la moto
    if (e.tipo === 'trucoHecho') { const p = Math.round(e.truco.pts * A.medTruco); this.moto.puntosSalto += p; this.sube(p); this.avisa('trucoHecho', { truco: e.truco, p }); }
    if (e.tipo === 'trucoCorto') { const p = e.vale ? Math.round(e.truco.pts * A.medTruco / 2) : 0; if (p) this.sube(p); this.avisa('trucoCorto', { truco: e.truco, p, mal: e.vale ? 0 : e.mal }); }
    if (e.tipo === 'scrub' || e.tipo === 'precarga') this.avisa(e.tipo, { fuerza: e.fuerza });
    if (e.tipo === 'caida') { this.racha = 0; this.sube(-15); this.avisa('caida', e); }
  }
  // posición del fantasma ahora: [x,y,z,yaw,pit,rol,s,truco]
  fantasma(sal) {
    if (!this.contra || !this.corre) return null;
    const d = this.contra.d, u = this.t * HZ, i = Math.floor(u), k = u - i;
    if (i >= d.length - 1) return null;
    const a = d[i], b = d[i + 1];
    for (let e = 0; e < 8; e++) {
      let q = b[e] - a[e];
      if (e === 3) q = mod(q + Math.PI, 2 * Math.PI) - Math.PI;
      sal[e] = a[e] + q * k;
    }
    if (Math.floor(a[7]) !== Math.floor(b[7])) sal[7] = a[7];
    return sal;
  }
}
