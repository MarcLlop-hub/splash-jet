// Pulgar izquierdo: dirección e inclinación. Pulgar derecho: gas y trucos. Y teclado.
export class Controles {
  constructor(raiz, { truco, accion }) {
    this.giro = 0; this.peso = 0; this.gas = 0; this.truco = truco; this.te = new Set(); this.izq = null; this.der = null; this.tactil = false; this.enAire = false; this.kg = 0; this.vertical = false;
    const $ = s => raiz.querySelector(s); this.palanca = $('#palanca'); this.bola = $('#palanca i'); this.boton = $('#gas'); this.raiz = raiz;
    const zona = $('#zona');
    // Se usa la lista real de dedos (e.touches) en cada aviso: si el sistema se come un "dedo levantado", el siguiente aviso lo corrige.
    const lee = e => { e.preventDefault(); this.tactil = true; raiz.classList.add('tactil'); this.dedos([...e.touches].filter(t => t.target === zona).map(t => ({ id: t.identifier, ...this.pos(t) }))); };
    for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) raiz.addEventListener(n, e => { if (e.target === zona || n === 'touchend' || n === 'touchcancel') { if (e.target === zona) lee(e); else this.dedos([...e.touches].filter(t => t.target === zona).map(t => ({ id: t.identifier, ...this.pos(t) })), true); } }, { passive: false });
    const suelta = () => this.dedos([]); addEventListener('pagehide', suelta); document.addEventListener('visibilitychange', suelta);
    raiz.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,select,textarea') && e.target.type !== 'range' && e.target.type !== 'checkbox') return; const k = e.code; if (/^(Arrow|Space)/.test(k) && !(e.target.type === 'range')) e.preventDefault(); if (e.repeat) return; if (!(e.target.type === 'range' && /^Arrow/.test(k))) this.te.add(k); const T = { KeyI: 'arr', KeyK: 'aba', KeyJ: 'izq', KeyL: 'der' }[k]; if (T) this.truco(T); if (k === 'KeyR') accion('reinicia'); if (k === 'KeyT') accion('recoloca'); if (k === 'KeyP') accion('panel'); if (k === 'KeyM') accion('sonido'); if (k === 'Enter' && !e.target.closest('button')) accion('entra'); });
    addEventListener('keyup', e => this.te.delete(e.code)); addEventListener('blur', () => { this.te.clear(); this.dedos([]); });
  }
  dedos(l, soloQuita = false) {
    if (this.izq) { const p = l.find(d => d.id === this.izq.id); if (p) this.mueveIzq(p); else { this.izq = null; this.giro = this.peso = 0; this.palanca.classList.remove('viva'); this.palanca.style.cssText = ''; this.bola.style.transform = ''; } }
    if (this.der) { const p = l.find(d => d.id === this.der.id); if (p) this.mueveDer(p); else { this.der = null; this.boton.classList.remove('viva'); } }
    if (soloQuita) return;
    for (const p of l) {
      if ((this.izq && p.id === this.izq.id) || (this.der && p.id === this.der.id)) continue;
      if (p.x < this.raiz.clientWidth * .46) { if (!this.izq) { this.izq = { id: p.id, ox: p.x, oy: p.y }; this.palanca.style.cssText = `left:${p.x}px;top:${p.y}px;bottom:auto`; this.palanca.classList.add('viva'); } }
      else if (!this.der) { this.der = { id: p.id, h: [[performance.now(), p.x, p.y]], hecho: false }; this.boton.classList.add('viva'); }
    }
  }
  mueveIzq(p) {
    const R = 58, q = this.izq; let dx = p.x - q.ox, dy = p.y - q.oy; const l = Math.hypot(dx, dy);
    if (l > R * 1.35) { q.ox += dx * (1 - R * 1.35 / l); q.oy += dy * (1 - R * 1.35 / l); this.palanca.style.left = q.ox + 'px'; this.palanca.style.top = q.oy + 'px'; dx = p.x - q.ox; dy = p.y - q.oy; }
    const z = v => { const a = Math.abs(v) / R, m = .08; return a < m ? 0 : Math.sign(v) * Math.min(1, (a - m) / (1 - m)); };
    this.giro = Math.sign(dx) * Math.pow(Math.abs(z(dx)), 1.25); const y = z(dy); this.peso = Math.abs(y) < .3 ? 0 : -Math.sign(y) * (Math.abs(y) - .3) / .7;
    const k = Math.min(1, R / (Math.hypot(dx, dy) || 1)); this.bola.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  }
  // un deslizamiento corto en cualquier dirección pide un truco; la moto lo guarda un instante si aún no ha despegado
  mueveDer(p) {
    const d = this.der, t = performance.now(); d.h.push([t, p.x, p.y]); while (d.h.length > 2 && t - d.h[0][0] > 240) d.h.shift();
    const dx = p.x - d.h[0][1], dy = p.y - d.h[0][2], l = Math.hypot(dx, dy); if (d.hecho && l < 9) d.hecho = false;
    if (l <= 24) return; const id = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'aba' : 'arr');
    // volver con el dedo para repetir el gesto no cuenta como el truco contrario
    if (d.ult && id === { izq: 'der', der: 'izq', arr: 'aba', aba: 'arr' }[d.ult] && t - d.tu < 420) { d.hecho = false; d.h = [[t, p.x, p.y]]; return; }
    if (!d.hecho) { d.hecho = true; d.ult = id; d.tu = t; d.h = [[t, p.x, p.y]]; this.truco(id); }
  }
  // si el móvil está en vertical, el juego se dibuja girado 90°
  pos(e) { return this.vertical ? { x: e.clientY, y: (this.ancho || innerWidth) - e.clientX } : { x: e.clientX, y: e.clientY }; }
  lee(ctl, dt) {
    const t = this.te, h = (...k) => k.some(c => t.has(c)), g = (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0);
    this.kg += (g - this.kg) * (1 - Math.exp(-dt * (g ? 7 : 12))); if (!g && Math.abs(this.kg) < .01) this.kg = 0;
    ctl.giro = Math.abs(this.giro) > 0 ? this.giro : this.kg;
    ctl.peso = this.peso || ((h('KeyE') ? 1 : 0) - (h('Space', 'KeyS', 'ArrowDown', 'ShiftLeft', 'ShiftRight') ? 1 : 0)); ctl.gas = this.der || h('KeyW', 'ArrowUp') ? 1 : 0;
  }
}
