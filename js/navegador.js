// Instagram, TikTok y compañía abren los enlaces en un navegador propio que no deja girar la pantalla, no deja entrar con Google y guarda la partida aparte.
const U = typeof navigator === 'undefined' ? '' : navigator.userAgent;
export const DENTRO_DE = /Instagram/i.test(U) ? 'Instagram' : /Barcelona|Threads/i.test(U) ? 'Threads' : /FBAN|FBAV|FB_IAB/i.test(U) ? 'Facebook' : /musical_ly|BytedanceWebview|TikTok/i.test(U) ? 'TikTok' : /Snapchat/i.test(U) ? 'Snapchat' : /Android.*; wv\)/.test(U) ? 'otra aplicación' : '';
export const EN_IPHONE = /iPhone|iPad|iPod/.test(U);
// Enlaces que salen al navegador predeterminado, del más fiable al menos. Instagram y Threads ignoran intent:// y x-safari-https://, pero tienen uno propio (sin documentar) que sirve en iPhone y en Android
export const salidas = url => {
  const propia = { Instagram: 'instagram', Threads: 'barcelona' }[DENTRO_DE], sin = url.replace(/^https?:\/\//, '');
  return [propia && `${propia}://extbrowser/?url=${encodeURIComponent(url)}`, ...(EN_IPHONE ? [url.replace(/^https:/, 'x-safari-https:')] : [`intent://${sin}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`, `intent://${sin}#Intent;scheme=https;package=com.android.chrome;end`])].filter(Boolean);
};
// Tras el toque en el primero: en Android, si seguimos aquí, prueba los demás solo. En iPhone no, porque puede estar saliendo la pregunta de Instagram: el siguiente va en el toque siguiente. «falla» avisa para explicar cómo hacerlo a mano
let turno = 0;
export function sal(a, url, falla, va = u => { location.href = u; }) {
  const l = salidas(url), yo = ++turno; let fuera = document.hidden, i = Math.max(0, l.indexOf(a.getAttribute('href')));
  const f = () => { if (document.hidden || !document.hasFocus()) fuera = true; }, fin = () => { for (const e of ['visibilitychange', 'pagehide', 'blur']) removeEventListener(e, f, true); }; for (const e of ['visibilitychange', 'pagehide', 'blur']) addEventListener(e, f, true);
  const mira = () => { if (fuera || yo !== turno) return fin(); if (!EN_IPHONE && ++i < l.length) { va(l[i]); return setTimeout(mira, 1300); } fin(); a.href = l[EN_IPHONE ? (i + 1) % l.length : 0]; falla(); };
  setTimeout(mira, EN_IPHONE ? 2500 : 1300);
}
export async function copia(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;opacity:0'; document.body.append(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} i.remove(); return ok;
}
