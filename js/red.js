// Cuentas de Google y ranking entre jugadores (Firebase Realtime Database). Sin configuración en cuenta.js no hace nada.
// ranking/<circuito>/<uid> = {t, nick, num, modelo}; sombras/<circuito>/<uid> = {t, d, a}: la sombra solo se baja al retar.
import { FIREBASE } from './cuenta.js';
import { limpiaNick, FILAS } from './taller.js';
const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/', MODELOS = FILAS.moto[0][3];
let auth = null, F = null, user = null;
async function pide(ruta, { con = false, ...o } = {}) {
  const c = new AbortController(), id = setTimeout(() => c.abort(), 12000), [r, q = ''] = ruta.split('?'), x = [q, con ? 'auth=' + await user.getIdToken() : ''].filter(Boolean).join('&');
  try { const v = await fetch(`${FIREBASE.databaseURL.replace(/\/$/, '')}/${r}.json${x ? '?' + x : ''}`, { ...o, signal: c.signal }); if (!v.ok) throw new Error('ranking ' + v.status); return await v.json(); } finally { clearTimeout(id); }
}
// lo que llega de fuera lo ha escrito otra persona: se comprueba todo
const fila = (uid, v) => v && Number.isFinite(v.t) && v.t > 20 && v.t < 900 ? { uid, t: v.t, nick: limpiaNick(v.nick), num: Number.isInteger(v.num) && v.num > 0 && v.num < 1000 ? v.num : 0, modelo: Object.hasOwn(MODELOS, v.modelo) ? v.modelo : 'levante' } : null;
const lee = s => { try { return JSON.parse(s); } catch { return null; } };
export const red = {
  activa: !!FIREBASE, get uid() { return user ? user.uid : ''; }, tabla: {}, estado: {},
  async abre(cambio) { // al arrancar: recupera la sesión, si la había
    if (!FIREBASE) return; const [a, b] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]); F = b; auth = b.getAuth(a.initializeApp(FIREBASE)); b.onAuthStateChanged(auth, u => { user = u; cambio(); });
  },
  entra() { if (!auth) return Promise.reject(new Error('sin conexión')); return F.signInWithPopup(auth, new F.GoogleAuthProvider()); },
  sale() { return F.signOut(auth); },
  async lista(c) { try { const v = await pide(`ranking/${c}?orderBy="t"&limitToFirst=50`); this.tabla[c] = Object.entries(v || {}).map(([u, x]) => fila(u, x)).filter(Boolean).sort((a, b) => a.t - b.t); this.estado[c] = 'bien'; } catch { this.estado[c] = 'mal'; } return this.tabla[c] || []; },
  async mia(c) { return fila(user.uid, await pide(`ranking/${c}/${user.uid}`)); },
  async sombra(c, uid) { const v = await pide(`sombras/${c}/${encodeURIComponent(uid)}`), d = v && lee(v.d); if (!Array.isArray(d) || d.length < 100 || d.length > 9000 || !d.every(q => Array.isArray(q) && q.length === 8 && q.every(Number.isFinite))) throw new Error('sombra rota'); return { t: v.t, d, a: lee(v.a) || {} }; },
  // marca y sombra se escriben juntas: o las dos o ninguna
  sube(c, m) { const u = user.uid; return pide('', { con: true, method: 'PATCH', body: JSON.stringify({ [`ranking/${c}/${u}`]: { t: m.t, nick: m.nick || '', num: m.num || 1, modelo: m.modelo || 'levante' }, [`sombras/${c}/${u}`]: { t: m.t, d: JSON.stringify(m.d), a: JSON.stringify(m.a || {}) } }) }); },
  borra(c) { const u = user.uid; return pide('', { con: true, method: 'PATCH', body: JSON.stringify({ [`ranking/${c}/${u}`]: null, [`sombras/${c}/${u}`]: null }) }); },
};
