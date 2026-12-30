// Piloto automático: sirve para las pruebas y para la moto que hace olas.
import { TRUCOS } from './moto.js';
import { punto, enS, boyas, rampas, muro, LARGO, NL, mod } from './circuito.js';

export class Piloto {
  constructor(moto, { trucos = null, ritmo = 1, desvio = 0, loco = false } = {}) { this.m = moto; this.trucos = trucos; this.ritmo = ritmo; this.loco = loco; // loco: hace el truco aunque no dé tiempo
    this.desvio = desvio; this.nt = 0; }
  // desvío lateral ideal a la distancia s
  linea(s) {
    let lat = this.desvio, peso = 0;
    for (const b of boyas) {
      let d = s - b.s; if (d > LARGO / 2) d -= LARGO; if (d < -LARGO / 2) d += LARGO;
      const w = Math.exp(-d * d / 900); if (w < .01) continue;
      const q = b.c === 'r' ? Math.max(b.lat + 4.5, -2) : Math.min(b.lat - 4.5, 2);
      lat += (q - lat) * w; peso += w;
    }
    for (const r of rampas) { const d = s - r.s; if (muro ? d > -26 && d < 26 : d > -70 && d < 90) lat *= d < 0 ? Math.min(1, Math.max(0, muro ? (-d - 8) / 18 : (-d - 25) / 45)) : 0; }
    return lat;
  }
  paso() {
    const m = this.m, s = m.pista / NL * LARGO, v = m.vel;
    const L = 9 + v * .62, sa = mod(s + L, LARGO), o = punto(sa, this.linea(sa));
    let e = Math.atan2(o.x - m.x, o.z - m.z) - m.yaw; e = mod(e + Math.PI, 2 * Math.PI) - Math.PI;
    const g = -e * 3.2 + (-m.vyaw) * .12;
    m.ctl.giro = Math.max(-1, Math.min(1, g));
    m.ctl.peso = Math.abs(e) > .42 ? -1 : 0;
    m.ctl.gas = (Math.abs(e) > 1.15 && v > 14 ? .4 : 1) * this.ritmo;
    if (muro && v > 19) { const a = enS(s), b = enS(s + v * .95), g = Math.abs(a.dx * b.dz - a.dz * b.dx), c = a.dx * b.dx + a.dz * b.dz; if (c < .75 && g > .5) m.ctl.gas *= Math.max(.2, 1 - (v - 19) * .13); } // horquilla a la vista: afloja
    if (m.enAire && this.trucos && m.aire > .2 && !m.truco && m.vy > 5 && (this.loco || m.vuelo > TRUCOS[this.trucos[this.nt % this.trucos.length]].t + .25)) m.truca(this.trucos[this.nt++ % this.trucos.length]);
  }
}
