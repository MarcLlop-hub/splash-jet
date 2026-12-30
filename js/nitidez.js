// Decide a qué resolución se dibuja. Manda la nitidez: solo baja si bajar sirve de algo.
export const NIV = [2.5, 2, 1.75, 1.5, 1.25, 1]; // puntos dibujados por punto de pantalla
export const TOPE = [18.2, 20.5, 21.5, 23, 27, 1e9]; // ms por fotograma a partir de los que baja; cuanto más bajo ya, más aguanta
export class Nitidez {
  constructor(n) { this.pon(n); }
  pon(n) { this.niv = n; this.malos = this.buenos = 0; this.prueba = null; this.atado = 0; this.fallos = 0; this.sube0 = false; this.espera = 8; this.salta = 1; this.tope = 0; }
  // m: ms por fotograma del último tramo (unos 0,7 s). Devuelve true si cambia
  mide(m) {
    if (this.salta > 0) { this.salta--; return false; } // el tramo del cambio no cuenta
    if (this.prueba) { // acaba de bajar: ¿ha servido?
      const p = this.prueba; this.prueba = null;
      if (m > p.m * .93) { this.atado = p.m * 1.12; this.niv = p.niv; this.malos = this.buenos = 0; this.salta = 1; return true; } // no: el límite es otro (ahorro de batería, 30 fps). Vuelve a lo nítido
    }
    if (m > Math.max(TOPE[this.niv], this.atado)) { this.buenos = 0;
      if (this.subio && this.niv === this.tope && this.sube0) { // la última subida no la aguanta: vuelve enseguida, y a la segunda ya no insiste
        this.sube0 = false; this.subio = false; this.niv++; this.espera = Math.min(90, this.espera * 3); if (++this.fallos > 1) this.tope = this.niv; this.malos = 0; this.salta = 1; return true; }
      if (++this.malos > 2 && this.niv < NIV.length - 1) { this.prueba = { m, niv: this.niv }; if (this.subio) { this.espera = Math.min(90, this.espera * 2); this.subio = false; } this.niv++; this.malos = 0; this.salta = 1; return true; } }
    else { this.malos = 0; if (m < 17.6 && this.niv > this.tope && ++this.buenos >= this.espera) { this.niv--; this.buenos = 0; this.subio = this.sube0 = true; this.salta = 1; return true; } if (m < 17.6 && this.atado) this.atado = 0; }
    return false;
  }
}
