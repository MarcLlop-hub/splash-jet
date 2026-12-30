// Pulgar izquierdo: dirección e inclinación. Pulgar derecho: gas y trucos. Y teclado.
export class Controles {
  constructor(raiz, { truco, accion }) {
    this.giro = 0; this.peso = 0; this.gas = 0; this.truco = truco; this.te = new Set(); this.izq = null; this.der = null; this.tactil = false; this.enAire = false; this.kg = 0; this.vertical = false;
    const $ = s => raiz.querySelector(s); this.palanca = $('#palanca'); this.bola = $('#palanca i'); this.boton = $('#gas'); this.raiz = raiz;
    const zona = $('#zona');
    zona.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); this.tactil = true; raiz.classList.add('tactil'); try { zona.setPointerCapture(e.pointerId); } catch {} const p = this.pos(e);
      if (p.x < raiz.clientWidth * .46) { if (this.izq) return; this.izq = { id: e.pointerId, ox: p.x, oy: p.y }; this.palanca.style.cssText = `left:${p.x}px;top:${p.y}px;bottom:auto`; this.palanca.classList.add('viva'); }
      else { if (this.der) return; this.der = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y, h: [], hecho: false }; this.boton.classList.add('viva'); } });
    zona.addEventListener('pointermove', e => { const p = this.pos(e);
      if (this.izq && e.pointerId === this.izq.id) { const R = 58; let dx = p.x - this.izq.ox, dy = p.y - this.izq.oy; const l = Math.hypot(dx, dy); if (l > R * 1.35) { this.izq.ox += dx * (1 - R * 1.35 / l); this.izq.oy += dy * (1 - R * 1.35 / l); this.palanca.style.left = this.izq.ox + 'px'; this.palanca.style.top = this.izq.oy + 'px'; dx = p.x - this.izq.ox; dy = p.y - this.izq.oy; }
        const z = v => { const a = Math.abs(v) / R, m = .08; return a < m ? 0 : Math.sign(v) * Math.min(1, (a - m) / (1 - m)); }; this.giro = Math.sign(dx) * Math.pow(Math.abs(z(dx)), 1.25); const y = z(dy); this.peso = Math.abs(y) < .3 ? 0 : -Math.sign(y) * (Math.abs(y) - .3) / .7; const k = Math.min(1, R / (Math.hypot(dx, dy) || 1)); this.bola.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
      if (this.der && e.pointerId === this.der.id) { const d = this.der, t = performance.now(); d.x = p.x; d.y = p.y; d.h.push([t, p.x, p.y]); while (d.h.length > 2 && t - d.h[0][0] > 170) d.h.shift();
        const dx = p.x - d.h[0][1], dy = p.y - d.h[0][2], l = Math.hypot(dx, dy); if (d.hecho && l < 10) d.hecho = false; if (!d.hecho && l > 30 && this.enAire) { d.hecho = true; this.truco(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'aba' : 'arr')); } } });
    const fin = e => { if (this.izq && e.pointerId === this.izq.id) { this.izq = null; this.giro = this.peso = 0; this.palanca.classList.remove('viva'); this.palanca.style.cssText = ''; this.bola.style.transform = ''; } if (this.der && e.pointerId === this.der.id) { this.der = null; this.boton.classList.remove('viva'); } };
    zona.addEventListener('pointerup', fin); zona.addEventListener('pointercancel', fin); zona.addEventListener('lostpointercapture', fin); raiz.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,select,textarea') && e.target.type !== 'range' && e.target.type !== 'checkbox') return; const k = e.code; if (/^(Arrow|Space)/.test(k) && !(e.target.type === 'range')) e.preventDefault(); if (e.repeat) return; if (!(e.target.type === 'range' && /^Arrow/.test(k))) this.te.add(k); const T = { KeyI: 'arr', KeyK: 'aba', KeyJ: 'izq', KeyL: 'der' }[k]; if (T) this.truco(T); if (k === 'KeyR') accion('reinicia'); if (k === 'KeyT') accion('recoloca'); if (k === 'KeyP') accion('panel'); if (k === 'KeyM') accion('sonido'); if (k === 'Enter' && !e.target.closest('button')) accion('entra'); });
    addEventListener('keyup', e => this.te.delete(e.code)); addEventListener('blur', () => { this.te.clear(); this.izq = this.der = null; this.giro = this.peso = 0; this.palanca.classList.remove('viva'); this.palanca.style.cssText = ''; this.bola.style.transform = ''; this.boton.classList.remove('viva'); });
  }
  // si el móvil está en vertical, el juego se dibuja girado 90°
  pos(e) { return this.vertical ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
  lee(ctl, dt) {
    const t = this.te, h = (...k) => k.some(c => t.has(c)), g = (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0);
    this.kg += (g - this.kg) * (1 - Math.exp(-dt * (g ? 7 : 12))); if (!g && Math.abs(this.kg) < .01) this.kg = 0;
    ctl.giro = Math.abs(this.giro) > 0 ? this.giro : this.kg;
    ctl.peso = this.peso || ((h('KeyE') ? 1 : 0) - (h('Space', 'KeyS', 'ArrowDown', 'ShiftLeft', 'ShiftRight') ? 1 : 0)); ctl.gas = this.der || h('KeyW', 'ArrowUp') ? 1 : 0;
  }
}
