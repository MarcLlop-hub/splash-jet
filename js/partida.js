// Una partida por cuenta (garaje, monedas, misiones y trofeos), guardada en el móvil y en la nube. Sin cuenta, la del invitado.
const K = 'splashjet.partida', D = 'splashjet.dueno', lee = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && Number.isFinite(v.n) && v.d && typeof v.d === 'object' ? v : null; } catch { return null; } }, pon = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
const hueco = u => K + (u ? '@' + u : '');
export class Partida {
  // saca(): lo que hay ahora en juego; mete(d): cambia a otra partida (null = nueva)
  constructor(red, saca, mete) { this.red = red; this.saca = saca; this.mete = mete; this.dueno = ''; try { this.dueno = localStorage.getItem(D) || ''; } catch {} this.n = lee(hueco(this.dueno))?.n || 0; }
  guarda() { this.n++; pon(hueco(this.dueno), JSON.stringify({ n: this.n, d: this.saca() })); if (this.dueno && this.red.uid === this.dueno) { clearTimeout(this.tm); this.tm = setTimeout(() => this.sube(), 2500); } }
  sube() { clearTimeout(this.tm); this.tm = 0; const v = lee(hueco(this.dueno)); return v && this.dueno && this.red.uid === this.dueno ? this.red.subePartida(v).catch(() => {}) : null; }
  pendiente() { if (this.tm) this.sube(); }
  // al entrar o salir. La primera vez que se crea la cuenta, hereda lo que llevaba el invitado
  async cuenta(u) {
    const antes = this.dueno; if (!u) { if (antes) { pon(D, ''); this.dueno = ''; const v = lee(hueco('')); this.n = v?.n || 0; this.mete(v ? v.d : null); this.guarda(); } return; }
    let nube = null, mal = false; try { nube = await this.red.partida(); } catch { mal = true; } if (this.red.uid !== u) return;
    const local = lee(hueco(u)), v = nube && (!local || nube.n > local.n) ? nube : local; if (!v && mal) return; // sin red y sin copia: sigue el invitado hasta que se pueda
    pon(D, u); this.dueno = u; if (v) { this.n = v.n; if (antes !== u || v === nube) this.mete(v.d); pon(hueco(u), JSON.stringify(v)); if (v !== nube) this.sube(); return; }
    this.n = 0; if (antes) this.mete(null); else pon(hueco(''), null); this.guarda(); await this.sube();
  }
}
