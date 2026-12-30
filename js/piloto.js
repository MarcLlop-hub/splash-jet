// Piloto automático: sirve para las pruebas y para la moto que hace olas.
import { punto, boyas, rampas, LARGO, NL, mod } from './circuito.js';

export class Piloto {
  constructor(moto, { trucos = null, ritmo = 1, desvio = 0 } = {}) { this.m = moto; this.trucos = trucos; this.ritmo = ritmo; this.desvio = desvio; this.nt = 0; }
  // desvío lateral ideal a la distancia s
  linea(s) {
    let lat = this.desvio, peso = 0;
    for (const b of boyas) {
      let d = s - b.s; if (d > LARGO / 2) d -= LARGO; if (d < -LARGO / 2) d += LARGO;
      const w = Math.exp(-d * d / 900); if (w < .01) continue;
      const q = b.c === 'r' ? Math.max(b.lat + 4.5, -2) : Math.min(b.lat - 4.5, 2);
      lat += (q - lat) * w; peso += w;
    }
    for (const r of rampas) { const d = s - r.s; if (d > -70 && d < 90) lat *= d < 0 ? Math.min(1, Math.max(0, (-d - 25) / 45)) : 0; }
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
    if (m.enAire && this.trucos && m.aire > .2 && !m.truco && m.vy > 5) m.truca(this.trucos[this.nt++ % this.trucos.length]);
  }
}
