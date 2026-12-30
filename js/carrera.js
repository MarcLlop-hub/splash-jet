// Vueltas, boyas, medidor y fantasma.
import { A } from './ajustes.js';
import { ORDEN } from './moto.js';
import { boyas, LARGO, NL, mod, cercano } from './circuito.js';

const CLAVE = 'splashjet.mejor.v3';
const CLAVEV = 'splashjet.vueltas.v1';
export const HZ = 12; // muestras del fantasma por segundo

const clave = id => ({ bruma: '', coliseo: '.coliseo2' }[id] ?? '.' + id); // el Coliseo cambió de trazado: sus marcas viejas ya no valen
export const marcaDe = id => { try { return JSON.parse(localStorage.getItem(CLAVE + clave(id))).t || 0; } catch { return 0; } };
export class Carrera {
  // cada circuito tiene su marca, su fantasma y sus vueltas
  cambia(circuito, casa) { const x = clave(circuito); this.kM = CLAVE + x; this.kV = CLAVEV + x; this.casa = casa; this.lee(); this.reinicia(); }
  constructor(moto, casa = null) {
    this.moto = moto; this.casa = casa; this.avisos = [];
    this.quien = () => ({}); this.kM = CLAVE; this.kV = CLAVEV; this.lee(); this.reinicia();
  }
  lee() {
    this.mejor = this.casa; this.propio = false;
    try { const g = JSON.parse(localStorage.getItem(this.kM)); if (g && g.t && g.d.length) { this.mejor = g; this.propio = true; } } catch {}
    this.vueltas = []; try { const v = JSON.parse(localStorage.getItem(this.kV)); if (Array.isArray(v)) this.vueltas = v.filter(x => x && x.t > 0).slice(0, 10); } catch {}
    if (this.propio && !this.vueltas.length) this.vueltas = [{ t: this.mejor.t }];
  }
  reinicia() {
    this.moto.coloca(LARGO - 24); this.moto.medidor = 30;
    this.sPrev = LARGO - 24; this.vueltaN = 0; this.t = 0; this.corre = false; this.sig = 0; this.graba = []; this.aciertos = 0; this.fallos = 0;
    this.tm = 0; this.racha = 0; this.dif = null; this.salida = 3; this.iDif = 0; this.anula = false; this.ultima = null;
  }
  olvida() { this.mejor = this.casa; this.propio = false; this.vueltas = []; try { localStorage.removeItem(this.kM); localStorage.removeItem(this.kV); } catch {} }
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
      if (!this.corre || this.sig >= boyas.length) { this.corre = true; this.vueltaN++; this.t = 0; this.tm = 0; this.sig = 0; this.graba = []; this.aciertos = this.fallos = 0; this.anula = this.auto; }
    if (this.auto) this.anula = true;
    }
    this.sPrev = s;
    if (!this.corre) return;
    this.t += dt;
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
    if (this.mejor) this.dif = this.diferencia(s);
  }
  diferencia(s) {
    const d = this.mejor.d; let i = this.iDif || 0;
    if (i >= d.length || d[i][6] > s + 40) i = 0;
    while (i < d.length - 1 && d[i][6] < s && !(d[i][6] < 30 && s > LARGO - 60)) i++;
    this.iDif = i;
    const a = d[Math.max(0, i - 1)], b = d[i], k = b[6] > a[6] ? Math.min(1, Math.max(0, (s - a[6]) / (b[6] - a[6]))) : 0;
    return this.t - (Math.max(0, i - 1) + k) / HZ;
  }
  cierra() {
    const t = this.t, anula = this.anula, ant = this.propio ? this.mejor.t : null, record = !anula && this.cuenta !== false && (!this.propio || t < this.mejor.t);
    this.ultima = t;
    if (!anula && this.cuenta !== false) { this.vueltas = [...this.vueltas, { t, ...this.quien() }].sort((a, b) => a.t - b.t).slice(0, 10); try { localStorage.setItem(this.kV, JSON.stringify(this.vueltas)); } catch {} }
    if (record) {
      this.mejor = { t, d: this.graba }; this.propio = true;
      try { localStorage.setItem(this.kM, JSON.stringify(this.mejor)); } catch {}
    }
    this.iDif = 0;
    this.avisa('vuelta', { t, record, anula, ant, aciertos: this.aciertos, fallos: this.fallos });
  }
  suceso(e) { // los que vienen de la moto
    if (e.tipo === 'trucoHecho') { const p = Math.round(e.truco.pts * A.medTruco); this.moto.puntosSalto += p; this.sube(p); this.avisa('trucoHecho', { truco: e.truco, p }); }
    if (e.tipo === 'trucoCorto') { const p = e.vale ? Math.round(e.truco.pts * A.medTruco / 2) : 0; if (p) this.sube(p); this.avisa('trucoCorto', { truco: e.truco, p, mal: e.vale ? 0 : e.mal }); }
    if (e.tipo === 'scrub' || e.tipo === 'precarga') this.avisa(e.tipo, { fuerza: e.fuerza });
    if (e.tipo === 'caida') { this.racha = 0; this.sube(-15); this.avisa('caida', e); }
  }
  // posición del fantasma ahora: [x,y,z,yaw,pit,rol,s,truco]
  fantasma(sal) {
    if (!this.mejor || !this.corre) return null;
    const d = this.mejor.d, u = this.t * HZ, i = Math.floor(u), k = u - i;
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
