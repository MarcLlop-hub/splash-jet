// Instagram, TikTok y compañía abren los enlaces en un navegador propio que no deja girar la pantalla, no deja entrar con Google y guarda la partida aparte.
const U = typeof navigator === 'undefined' ? '' : navigator.userAgent;
export const DENTRO_DE = /Instagram/i.test(U) ? 'Instagram' : /Barcelona|Threads/i.test(U) ? 'Threads' : /FBAN|FBAV|FB_IAB/i.test(U) ? 'Facebook' : /musical_ly|BytedanceWebview|TikTok/i.test(U) ? 'TikTok' : /Snapchat/i.test(U) ? 'Snapchat' : /Android.*; wv\)/.test(U) ? 'otra aplicación' : '';
export const EN_IPHONE = /iPhone|iPad|iPod/.test(U);
// enlace que sale al navegador de verdad. En iPhone depende de la versión y de la aplicación: por eso también se explica cómo hacerlo a mano
export const salida = url => EN_IPHONE ? url.replace(/^https:/, 'x-safari-https:') : `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
export async function copia(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;opacity:0'; document.body.append(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} i.remove(); return ok;
}
