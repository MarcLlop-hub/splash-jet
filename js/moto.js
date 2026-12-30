// Física de una moto de agua. Sin gráficos: también corre en las pruebas.
import { A } from './ajustes.js';
import { alturaOlas } from './agua.js';
import { mapa, relieve, oleaje, alturaRampa, cercaRampa, rampas, solidos, canales, nivel, muro, natural, linea, cercano, punto, enS, LARGO, NL, mod } from './circuito.js';

const cl = (x, a, b) => x < a ? a : x > b ? b : x;
const RAD = Math.PI / 180;
// los cuatro puntos de flotación: x (derecha), z (delante)
const PT = [[-.55, 1.25], [.55, 1.25], [-.55, -1.2], [.55, -1.2]];
export const BRAZO = 1.22;

export const TRUCOS = {
  // imp: segundos de impulso; f: fuerza del impulso. Cuanto más difícil, más de las dos. pro: a qué pasa si se repite el gesto. off: desactivado (quitarlo para que vuelva)
  izq: { id: 'izq', nombre: 'Barrido', t: 0.8, pts: 10, imp: .8, f: .6 },
  der: { id: 'der', nombre: 'Bandera', t: 1.05, pts: 15, imp: 1.1, f: .75 },
  arr: { id: 'arr', nombre: 'Pino', t: 1.4, pts: 24, imp: 1.5, f: .95, pro: 'super' },
  aba: { id: 'aba', nombre: 'Mortal', t: 1.75, pts: 36, imp: 2, f: 1.25, pro: 'doble' },
  super: { id: 'super', nombre: 'Superman', t: 1.65, pts: 33, imp: 1.9, f: 1.2, off: true },
  doble: { id: 'doble', nombre: 'Doble mortal', t: 2.05, pts: 60, imp: 3, f: 1.6, off: true },
};
export const ORDEN = ['', 'izq', 'der', 'aba', 'arr', null, null, 'super', 'doble']; // número de cada truco en el fantasma: no se cambia, las sombras guardadas lo usan
export const dificil = id => { const p = TRUCOS[id].pro; return p && !TRUCOS[p].off ? p : null; };
const sua = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, PI2 = Math.PI * 2;
// cuánto ha girado la moto entera en cada truco (k: 0..1): [cabeceo, guiñada, balanceo]
export function giroTruco(id, k) {
  if (id === 'aba') return [-PI2 * sua(k * .92 + .04 * k), 0, 0]; if (id === 'doble') return [-2 * PI2 * sua(k * .96 + .02), 0, 0];
  return [0, 0, 0];
}
const vuelta = a => mod(a + Math.PI, PI2) - Math.PI;

export const TURBO = 3.6; // segundos de impulso que caben
export class Moto {
  constructor(estelas) {
    this.estelas = estelas;
    this.ctl = { giro: 0, peso: 0, gas: 0 }; // peso: -1 atrás / +1 adelante
    this.medidor = 30;
    this.sucesos = [];
    this.ps = [0, 0, 0, 0]; this.prof = [0, 0, 0, 0]; this.alt = [0, 0, 0, 0];
    this.coloca(0);
  }
  coloca(s, lat = 0) {
    const p = punto(s, lat);
    this.x = p.x; this.z = p.z; this.yaw = p.yaw; this.pista = mod(Math.round(p.s / LARGO * NL), NL); this.y = p.n + 1; this.corto = 0;
    this.vx = this.vy = this.vz = 0; this.vyaw = 0; this.pit = 0; this.rol = 0; this.vpit = 0; this.vrol = 0;
    this.y = this.superficie(this.x, this.z) - .2;
    for (let i = 0; i < 4; i++) this.ps[i] = NaN;
    this.lean = 0; this.dir = 0; this.gas = 0; this.aire = 0; this.enAire = false; this.truco = null; this.tTruco = 0;
    this.caido = 0; this.calado = 0; this.varado = 0; this.enRampa = false; this.golpeN = 0; this.despega = 0; this.puntosSalto = 0; this.pide = null; this.zamb = 0; this.brio = 0; this.turbo = 0; this.turboF = 1; this.torpe = 0; this.mal = null; this.gasL = 0; this.apoyo = 0; this.tumba = 0; this.carga = 0;
    this.inmune = .6;
  }
  agua(x, z) { return alturaOlas(x, z, mapa(oleaje, x, z)) + this.estelas.altura(x, z) + this.nivel(x, z); }
  // agua que tiene debajo: la del canal si está a su altura, o la de abajo si se ha quedado corta
  nivel(x, z) { const n = nivel(x, z, this.pista); return n > this.y + (linea[this.pista].pd === undefined ? 1.1 : 3) ? 0 : n; }
  get piso() { return this.nivel(this.x, this.z); }
  superficie(x, z) { return Math.max(this.agua(x, z), alturaRampa(x, z, this.pista), mapa(relieve, x, z)); }
  get vel() { return Math.hypot(this.vx, this.vz); }
  get kmh() { return this.vel * 3.6; }
  // giro que le queda a la moto tras caer torcida: se endereza poco a poco
  get torcida() { const q = this.mal; if (!q) return null; const k = 1 - sua(q.t / q.T); return q.g.map(v => v * k); }
  suceso(tipo, d) { this.sucesos.push({ tipo, ...d }); }

  truca(id) { // empieza un truco si está en el aire
    if (!this.enAire || this.aire < .12 || this.truco || this.caido > 0 || this.torpe > 0) return false;
    this.pide = null; this.truco = TRUCOS[id]; this.tTruco = 0;
    this.suceso('truco', { truco: this.truco });
    return true;
  }
  // gesto del jugador: se guarda medio segundo por si llega justo antes de despegar
  // repetir el mismo gesto lo convierte en su versión difícil
  pideTruco(id) {
    const pro = dificil(id);
    if (this.truco) { if (this.truco.id === id && pro && this.tTruco < .8) { this.truco = TRUCOS[pro]; this.suceso('truco', { truco: this.truco }); return; } if (this.truco.id === id || dificil(id) === this.truco.id || this.truco.t - this.tTruco > .5) return; }
    const p = this.pide; this.pide = { id: p && p.id === id && pro ? pro : id, t: .5 };
  }
  // tiempo que queda en el aire, para no gastar un truco en un saltito de ola
  get vuelo() { const h = Math.max(0, this.y - this.agua(this.x, this.z)); return (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * A.gravedad * h))) / A.gravedad; }
  cae(motivo) {
    this.caido = A.caidaTiempo; this.truco = null; this.tTruco = 0;
    this.suceso('caida', { motivo });
  }

  paso(dt) {
    if (this.pide) { if (this.enAire && this.aire >= .12 && this.vuelo > .55) this.truca(this.pide.id); if (this.pide && (this.pide.t -= dt) <= 0) this.pide = null; }
    const C = this.ctl, m = this.medidor / 100, sinPiloto = this.caido > 0;
    const parado = sinPiloto || this.calado > 0; this.torpe = Math.max(0, this.torpe - dt); if (this.mal && (this.mal.t += dt) >= this.mal.T) this.mal = null;
    this.inmune -= dt; const hunde = this.zamb > 0 ? .5 : 1; this.zamb -= dt; this.brio = Math.max(0, this.brio - dt);
    if (this.calado > 0) { this.calado -= dt; if (this.calado <= 0) this.suceso('arranca'); }
    if (sinPiloto) { this.caido -= dt; if (this.caido <= 0) { this.suceso('sube'); this.inmune = 1; } }
    const giro = sinPiloto ? 0 : cl(C.giro, -1, 1), peso = sinPiloto ? 0 : cl(C.peso, -1, 1);
    this.gas += ((parado ? 0 : this.torpe > 0 ? C.gas * .3 : C.gas) - this.gas) * (1 - Math.exp(-dt * 14));
    // transferencia de peso: al soltar gas el morro muerde y la popa se va un instante
    this.gasL += (this.gas - this.gasL) * (1 - Math.exp(-dt * (this.gas > this.gasL ? 14 : 1.9)));
    this.apoyo = cl((this.gasL - this.gas) * 1.6, 0, 1) * cl(this.vel / 18, 0, 1);
    this.dir += (giro - this.dir) * (1 - Math.exp(-dt * 9));
    // inclinar: palanca hacia abajo + giro, o una parte automática a tope de giro
    const quiere = Math.abs(giro) * cl(Math.max(-peso * 1.15, A.inclinaAuto * cl((Math.abs(giro) - .75) / .25, 0, 1)), 0, 1);
    this.lean += (quiere - this.lean) * (1 - Math.exp(-dt * 7));

    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fx = sy, fz = cy, rx = -cy, rz = sy; // delante y derecha
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
    const sp = Math.sin(this.pit), sr = Math.sin(this.rol);

    // ---- flotación en 4 puntos ----
    let Fy = 0, Mp = 0, Mr = 0, mojados = 0, golpe = 0, rampa = 0, popa = 0;
    const planea = A.planeo * cl(vf / 30, 0, 1);
    for (let i = 0; i < 4; i++) {
      const [lx, lz] = PT[i];
      const X = this.x + rx * lx + fx * lz, Z = this.z + rz * lx + fz * lz;
      const Y = this.y + lz * sp - lx * sr;
      const ag = this.agua(X, Z), rp = alturaRampa(X, Z, this.pista), tr = mapa(relieve, X, Z);
      let S = ag, duro = 0;
      if (rp > S && rp - Y < 1.1) { S = rp; duro = 1; rampa++; }
      if (tr > S) { S = tr; duro = 2; }
      const ant = this.ps[i]; this.ps[i] = S; this.alt[i] = S;
      // velocidad con la que la superficie sube bajo este punto (la ola "patea")
      let vs = ant === ant ? cl((S - ant) / dt, -14, 14) : 0;
      if (duro !== 1 && this.enRampa && vs < -3) vs = 0;
      const vp = this.vy + lz * this.vpit - lx * this.vrol;
      const d = S - Y; this.prof[i] = d;
      if (d <= 0) continue;
      mojados++; if (i > 1) popa++;
      let f;
      if (duro) {
        f = Math.max(0, 60 * d + 7 * (vs - vp));
      } else {
        const rel = vs * A.rebote - vp, moja = cl(d / .22, 0, 1);
        f = Math.max(0, A.flota * Math.min(d, .7) * (1 + planea * .9) + A.amortigua * moja * rel * (rel > 0 ? 1 : .8 + 1.1 * cl(d - .5, 0, 1)));
        if (d > .7) f += A.flota * 2.2 * (d - .7); if (hunde < 1) f *= .62; f = Math.min(f, 34);
        if (rel > 1.2) golpe += (rel - 1.2) * (i < 2 ? 1 : .5);
      }
      Fy += f; Mp += f * lz; Mr -= f * lx;
    }
    const enAgua = mojados > 0;
    this.vy += (Fy - A.gravedad) * dt;
    if (enAgua && this.brio > .3) { if (this.vy > 2.6) this.vy += (2.6 - this.vy) * Math.min(1, dt * 40); else if (this.vy < -2.5) this.vy += (-2.5 - this.vy) * Math.min(1, dt * 9); } // tras la zambullida asoma, no sale catapultada
    // caiga de donde caiga, el agua llega como mucho al asiento: más hondo parecía que te habías caído de la moto
    if (enAgua && !rampa && this.vy < 0) { const h = this.agua(this.x, this.z) - this.y; if (h > .3) this.vy *= Math.exp(-dt * 55 * Math.min(1.5, (h - .3) / .3)); }
    this.vy = cl(this.vy, -28, 22);

    // ---- cabeceo y balanceo ----
    const inclina = -this.dir * (.16 + .62 * this.lean) * cl(vf / 9, 0, 1); // hacia dentro de la curva
    if (enAgua) {
      Mp += peso * -1.6 * (this.lean > .3 ? .3 : 1) + this.gas * .9 * cl(1 - vf / 20, 0, 1) + planea * 1.2;
      this.vpit += (Mp / 1.5 - this.vpit * 2.6) * dt;
      this.vrol += (Mr / .75 + (inclina * -1 - this.rol) * 34 - this.vrol * 7) * dt;
    } else {
      // en el aire: el morro sigue la trayectoria, y el peso lo sube o baja
      const obj = cl(Math.atan2(this.vy, Math.max(8, vf)) * (this.vy < 0 ? 1.3 : .8) + .05 - peso * .38, -.72, .6);
      this.vpit += ((obj - this.pit) * 9 - this.vpit * 5) * dt;
      this.vrol += ((this.dir * (.28 + .85 * this.tumba) - this.rol) * 10 - this.vrol * 5) * dt;
    }
    this.vpit = cl(this.vpit, -4, 4); this.vrol = cl(this.vrol, -5, 5);
    this.pit = cl(this.pit + this.vpit * dt, -.95, .95); this.rol = cl(this.rol + this.vrol * dt, -1.05, 1.05);

    // ---- motor y rozamiento ----
    const pd = linea[this.pista].pd || 0, baja = pd && this.piso > 0 ? -pd * (fx * linea[this.pista].dx + fz * linea[this.pista].dz) : 0; // pendiente del tobogán
    const tu = A.turbo * this.turboF * Math.min(1, this.turbo * 2.5); this.turbo = Math.max(0, this.turbo - (this.enAire ? 0 : dt)); // impulso de los trucos: se gasta en el agua, no en el aire, y se apaga suave
    const vmax = (A.vMin + (A.vMax - A.vMin) * m + 11 * tu + 70 * Math.max(0, baja)) / 3.6;
    if (popa > 0) {
      const u = cl(vf / vmax, 0, 1.4), chorro = popa / 2;
      const acc = A.acelera * (1 + A.aceleraExtra * m) * this.gas * (1 + A.brio * Math.min(1, this.brio)) * (1 + .4 * tu);
      vf += (acc * (1 - Math.pow(u, 1.35)) * chorro) * dt;
    }
    // en el aire el chorro no empuja y pierde velocidad deprisa hasta unos 65 km/h
    if (!enAgua && vf > 18) vf -= (vf - 18) * (1 - Math.exp(-dt * A.frenaAire * (1 - .55 * Math.min(1, this.tumba * A.scrub)) * cl(this.aire / .25, 0, 1)));
    if (enAgua) {
      const mj = mojados / 4; vf += (baja > 0 ? 6 : -4) * baja * dt; // cuesta abajo cae; cuesta arriba empujan los chorros de la cinta
     
      vf -= vf * (1 - this.gas) * A.frenaSinGas * mj * dt;
      vf -= vf * this.lean * A.frenaInclinado * mj * (.25 + 1.05 * cl((vf - 15) / 9, 0, 1)) * dt;
      const g = golpe * A.frenaPicada;
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), g * cl(vf / 25, 0, 1.3) * 1.5 * dt);
      const vl0 = vl; vl *= Math.exp(-dt * A.agarre * (.55 + .45 * this.gas + .8 * this.lean) * (1 - .62 * A.derrape * Math.max(this.lean, this.apoyo) * cl(vf / 22, 0, 1)) * mj);
      if (vf > 5 && this.gas > .3) vf = Math.sqrt(vf * vf + .6 * (vl0 * vl0 - vl * vl)); // el derrape con gas se convierte en avance, no en frenada
      if (m >= 0 && vf < 1.5 && this.gas < .05) vf *= Math.exp(-dt * .5);
    }
    if (rampa > 1 && !this.enRampa) this.suceso('rampa');
    // al salir de la rampa: impulso ajustable
    if (rampa > 0) this.carga = peso > .3 ? Math.min(1, this.carga + dt * 3.5) : Math.max(0, this.carga - dt * 1.2);
    if (this.enRampa && rampa === 0 && !enAgua && this.vy > 1) {
      this.vy *= A.rampaImpulso; const t = this.lean > .25 ? this.lean : 0;
      if (t) { this.tumba = t; this.vy *= 1 - .34 * Math.min(1, t * A.scrub); this.suceso('scrub', { fuerza: t }); } // tumbada: sale baja y conserva la velocidad
      else if (this.carga > .3) { this.vy *= 1 + A.precarga * this.carga; this.suceso('precarga', { fuerza: this.carga }); }
      this.carga = 0;
    }
    if (enAgua) this.tumba = Math.max(0, this.tumba - dt * 4);
    this.enRampa = rampa > 0;

    // ---- giro: sin gas apenas gira ----
    const empuje = A.giroSinGas + (1 - A.giroSinGas) * Math.max(this.gas, this.gasL * (1 + A.apoyo) * (this.apoyo > .05 ? 1 : 0));
    let w;
    if (enAgua) w = this.dir * (A.giro + (A.giroInclinado - A.giro) * this.lean) * RAD * empuje * cl(vf / 7, .25 * this.gas, 1);
    else w = this.dir * A.aireGiro * RAD;
    this.vyaw += (w - this.vyaw) * (1 - Math.exp(-dt * (enAgua ? A.respuesta : 2.5)));
    // en el peralte la pendiente ayuda a girar
    if (rampa > 1 && muro) { const e = .8, y = d => alturaRampa(this.x + rx * d, this.z + rz * d, this.pista), a = y(-e), b = y(e); if (a > -9 && b > -9) vl -= cl((b - a) / (2 * e), -1, 1) * 9.8 * dt; }
    // las estelas y olas empujan de lado
    if (enAgua && !rampa) {
      const e = .9, gx = (this.agua(this.x + e, this.z) - this.agua(this.x - e, this.z)) / (2 * e), gz = (this.agua(this.x, this.z + e) - this.agua(this.x, this.z - e)) / (2 * e);
      const k = 2.6 * mojados / 4;
      vf -= (gx * fx + gz * fz) * k * dt; vl -= (gx * rx + gz * rz) * k * 1.8 * dt;
      this.vyaw += ((this.alt[0] - this.alt[1]) * .5 + (this.alt[3] - this.alt[2]) * .5) * -.9 * dt;
    }
    this.yaw -= this.vyaw * dt; // girar a la derecha reduce el ángulo
    this.vx = fx * vf + rx * vl; this.vz = fz * vf + rz * vl;
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    this.golpeN = golpe; this.vf = vf; this.vl = vl;

    // ---- aire, trucos y caída ----
    const antes = this.aire;
    if (mojados === 0) {
      if (!this.enAire) { this.enAire = true; this.aire = 0; this.puntosSalto = 0; this.suceso('despega'); }
      this.aire += dt;
    } else if (this.enAire) {
      this.enAire = false;
      const vy0 = -this.vy + Fy * dt;
      this.suceso('cae', { aire: antes, fuerza: vy0 });
      if (this.truco) { // truco sin acabar: no te tira, pero cuanto peor cae la moto, más frena y más tarda en enderezarse
        const k = this.tTruco / this.truco.t, g = giroTruco(this.truco.id, k).map(vuelta), an = Math.max(...g.map(Math.abs)), mal = Math.max(an / Math.PI, k > .85 ? 0 : .42 * (1 - k * .4)), vale = mal < .14, q = vale ? .93 : .66 - .46 * mal;
        this.vx *= q; this.vz *= q; if (!vale) { this.turbo = 0; this.pide = null; this.torpe = .55 + .95 * mal; this.mal = { g, t: 0, T: .45 + .75 * mal }; this.suceso('zambulle', { fuerza: .5 + .7 * mal }); }
        this.suceso('trucoCorto', { truco: this.truco, vale, mal }); this.truco = null; this.tTruco = 0;
      }
      if (antes > .5 && !rampa) {
        // cuanto más de morro cae, más se clava: se hunde bajo la espuma, pierde velocidad y sale disparada
        const morro = cl((-this.pit - .02) / .45, 0, 1), fu = cl(vy0 / 11, 0, 1.2), ladeo = cl((Math.abs(this.rol) - .45) / .5, 0, 1), q = 1 - cl((.03 + .13 * morro + .12 * ladeo) * fu * A.golpe, 0, .7); // caer tumbada también frena: hay que enderezarla antes
        this.vx *= q; this.vz *= q; if (antes > .9) { this.zamb = .20 * fu * (.35 + .65 * morro) * A.zambulle; this.brio = 1.3; this.suceso('zambulle', { fuerza: fu * (.4 + .6 * morro) }); }
      }
      this.aire = 0;
    }
    if (this.truco) {
      this.tTruco += dt * A.trucoRapidez;
      if (this.tTruco >= this.truco.t) {
        this.impulsa(this.truco.imp, this.truco.f); this.suceso('trucoHecho', { truco: this.truco });
        this.truco = null; this.tTruco = 0;
      }
    }

    // ---- tierra: varada y vuelta al agua ----
    const h = mapa(relieve, this.x, this.z);
    if (h > -.5) {
      const e = 3, gx = mapa(relieve, this.x + e, this.z) - mapa(relieve, this.x - e, this.z), gz = mapa(relieve, this.x, this.z + e) - mapa(relieve, this.x, this.z - e), g = Math.hypot(gx, gz) + 1e-6;
      const nx = -gx / g, nz = -gz / g, vn = this.vx * nx + this.vz * nz, k = cl((h + .5) / .8, 0, 1);
      const f = Math.exp(-dt * 2.6 * k); if (!this.enAire) { this.vx *= f; this.vz *= f; }
      if (vn < 0 && !this.enAire) { const q = 1 - Math.exp(-dt * 16 * k); this.vx -= nx * vn * q * 1.25; this.vz -= nz * vn * q * 1.25; }
      this.vx += nx * 9 * k * dt; this.vz += nz * 9 * k * dt;
      if (h > .1) { this.varado += dt; if (this.varado > 1.6) this.recoloca(); }
    } else this.varado = Math.max(0, this.varado - dt);

    // ---- costados de las rampas ----
    for (const r of rampas) {
      if (!cercaRampa(r, this.pista)) continue;
      const X = this.x - r.x, Z = this.z - r.z, u = X * r.dx + Z * r.dz, v = -X * r.dz + Z * r.dx, a = r.a / 2 + .7;
      if (u < -.5 || u > r.l + 1.2 || Math.abs(v) > a) continue;
      const alt = alturaRampa(cl(u, .1, r.l - .1) * r.dx - cl(v, -r.a / 2 + .1, r.a / 2 - .1) * r.dz + r.x, cl(u, .1, r.l - .1) * r.dz + cl(v, -r.a / 2 + .1, r.a / 2 - .1) * r.dx + r.z, r.i);
      if (alt - this.y < 1) continue;
      const porDetras = r.l + 1.2 - u, porLado = a - Math.abs(v);
      let nx, nz, p;
      if (porDetras < porLado) { nx = r.dx; nz = r.dz; p = porDetras; } else { const s = Math.sign(v) || 1; nx = -r.dz * s; nz = r.dx * s; p = porLado; }
      this.x += nx * p; this.z += nz * p; this.choca(nx, nz, .3);
    }
    // ---- boyas, rocas, arcos ----
    for (const q of solidos) {
      const X = this.x - q.x, Z = this.z - q.z, R = q.r + .75, d2 = X * X + Z * Z;
      if (d2 > R * R || this.y > q.n + (q.boya ? 4.5 : 9) || this.y < q.n - 1.2) continue;
      const d = Math.sqrt(d2) || 1e-3, nx = X / d, nz = Z / d;
      this.x += nx * (R - d); this.z += nz * (R - d); this.choca(nx, nz, q.boya ? .2 : .45, q.boya);
    }

    // ---- progreso y límites ----
    const c = cercano(this.x, this.z, this.pista); this.pista = c.i; this.lejos = c.d;
    if (c.d > enS(c.i / NL * LARGO).w + 75) this.recoloca();
    if (muro) this.bordes(dt);

    this.estela(dt, mojados, vf, golpe);
  }
  // paredes de los canales y barreras flotantes; y el muro de delante si el salto se queda corto
  impulsa(s, f = 1) { if (A.turbo > 0) { this.turboF = this.turbo > 0 ? Math.max(this.turboF, f) : f; this.turbo = Math.min(TURBO, this.turbo + s); } }
  bordes(dt) {
    const p = linea[this.pista], X = this.x - p.x, Z = this.z - p.z, lat = -X * p.dz + Z * p.dx, lim = p.w - .8;
    if (Math.abs(lat) > lim && !(natural && !p.n && !p.hueco)) { const s = Math.sign(lat), q = Math.abs(lat) - lim; this.x += p.dz * s * q; this.z -= p.dx * s * q; this.choca(p.dz * s, -p.dx * s, .12, 1); }
    const a = linea[(this.pista + 1) % NL];
    if (a.n > 0 && a.n > this.y + (p.n && p.pd !== undefined ? 3 : 1.1)) { const vf = this.vx * a.dx + this.vz * a.dz; if (vf > 0) { this.vx -= a.dx * vf * 1.2; this.vz -= a.dz * vf * 1.2; if (vf > 4) this.suceso('choque', { fuerza: vf }); } this.corto += dt; if (this.corto > .5) this.recoloca(); }
    else this.corto = Math.max(0, this.corto - dt);
  }
  choca(nx, nz, rebota, boya) {
    const vn = this.vx * nx + this.vz * nz;
    if (vn >= 0) return;
    this.vx -= nx * vn * (1 + rebota); this.vz -= nz * vn * (1 + rebota);
    if (vn < -4) this.suceso('choque', { fuerza: -vn });
    if (!boya && vn < -A.caidaGolpe / 3.6 && this.inmune <= 0 && !(this.caido > 0)) this.cae('choque');
  }
  recoloca() {
    const s = this.pista / NL * LARGO; let q = s;
    for (const r of rampas) if (q > r.s - 25 && q < r.s + r.l + 4) q = r.s - 30; // nunca debajo de una rampa
    for (const c of canales) if (q > c.s0 - 22 && q < c.s0 + 6) q = c.s0 + 6; // salto corto: sigue desde el canal al que iba
    this.coloca(q); this.suceso('recoloca');
  }
  // cómo mueve el agua esta moto
  estela(dt, mojados, vf, golpe) {
    if (!mojados || this.enRampa) return;
    const e = this.estelas, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), k = A.estelaFuerza * mojados / 4;
    const u = cl(vf / 12, 0, 1), v = Math.abs(vf);
    // el casco hunde el agua en el centro y levanta un cordón a cada lado (la uve de la estela)
    const q = (10 + v * 1.0) * u * k * dt;
    e.empuja(this.x - sy * .4, this.z - cy * .4, 1.15, -q * 1.1);
    for (const l of [-1.9, 1.9]) e.empuja(this.x - cy * l - sy * 1.2, this.z + sy * l - cy * 1.2, 1.1, q * (.75 + this.lean * .5 * (l * this.dir < 0 ? 1 : -.6)));
    if (this.lean > .1) { const s = -Math.sign(this.dir); e.empuja(this.x - cy * s * 1.6, this.z + sy * s * 1.6, 1.1, 34 * this.lean * u * k * dt); }
    if (golpe > 2) e.empuja(this.x, this.z, 1.5, -Math.min(golpe, 12) * .9 * k * dt * 6);
  }
}
