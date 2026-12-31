// Cuentas de Google y ranking entre jugadores (Firebase Realtime Database). Sin configuración en cuenta.js no hace nada.
// ranking/<circuito>/<uid> = {t, nick, num, modelo, pais?}; sombras/<circuito>/<uid> = {t, d, a}: la sombra solo se baja al retar.
import { FIREBASE } from './cuenta.js';
import { limpiaNick, modeloDe } from './taller.js';
import { paisDe } from './paises.js';
import { sano, MINIMO } from './seguro.js';
const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/';
let auth = null, F = null, user = null, inv = null, app = null, bd = null;
async function pide(ruta, { con = false, ...o } = {}) {
  const c = new AbortController(), id = setTimeout(() => c.abort(), 12000), [r, q = ''] = ruta.split('?'), x = [q, con ? 'auth=' + await (user || inv).getIdToken() : ''].filter(Boolean).join('&');
  try { const v = await fetch(`${FIREBASE.databaseURL.replace(/\/$/, '')}/${r}.json${x || FIREBASE.ns ? '?' + [x, FIREBASE.ns && 'ns=' + FIREBASE.ns].filter(Boolean).join('&') : ''}`, { ...o, signal: c.signal }); if (!v.ok) throw new Error('ranking ' + v.status); return await v.json(); } finally { clearTimeout(id); }
}
// lo que llega de fuera lo ha escrito otra persona: se comprueba todo
const fila = (uid, v, c) => v && Number.isFinite(v.t) && v.t >= MINIMO[c] && v.t < 900 ? { uid, t: v.t, nick: sano(limpiaNick(v.nick)), num: Number.isInteger(v.num) && v.num > 0 && v.num < 1000 ? v.num : 0, modelo: modeloDe(v.modelo), pais: paisDe(v.pais) } : null;
const persona = (uid, v) => v && typeof v === 'object' ? { uid, nick: sano(limpiaNick(v.nick)) || 'Sin nick', num: Number.isInteger(v.num) && v.num > 0 && v.num < 1000 ? v.num : 0, modelo: modeloDe(v.modelo) } : null;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', leer = r => pide(r, { con: true }), parche = o => pide('', { con: true, method: 'PATCH', body: JSON.stringify(o) }), llaves = v => v && typeof v === 'object' ? Object.keys(v) : [];
export const codigo = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => LETRAS[v % 32]).join(''), limpiaCod = v => String(v ?? '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
const yo = () => (user || inv)?.uid || '';
const lee = s => { try { return JSON.parse(s); } catch { return null; } };
const rompe = (U, o) => ['amigos', 'peticiones', 'enviadas', 'invitaciones'].flatMap(k => [[`${k}/${U}/${o}`, null], [`${k}/${o}/${U}`, null]]);
export const red = {
  activa: !!FIREBASE, get uid() { return user ? user.uid : ''; }, get inv() { return inv ? inv.uid : ''; }, sinInv: false, tabla: {}, estado: {},
  async abre(cambio) { // al arrancar: recupera la sesión, si la había
    if (!FIREBASE) return; const [a, b] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]); F = b; app = a.initializeApp(FIREBASE); auth = b.getAuth(app); if (FIREBASE.emula) b.connectAuthEmulator(auth, FIREBASE.emula, { disableWarnings: true }); let ini = false; b.onAuthStateChanged(auth, u => { const a = user?.uid, v = inv; inv = u?.isAnonymous ? u : null; user = inv ? null : u; this.admin = false; if (v && user) this.olvidaInv(v).catch(() => {}); if (!ini || a !== user?.uid || !inv) { ini = true; cambio(); } });
  },
  entra() { if (!auth) return Promise.reject(new Error('sin conexión')); return F.signInWithPopup(auth, new F.GoogleAuthProvider()); },
  // invitado: una identidad anónima de Firebase, solo para que su marca tenga dueño. Se crea al subir la primera. No es una cuenta: uid sigue vacío
  async invitado() { if (user) return ''; if (inv) return inv.uid; if (!auth || this.sinInv) return ''; try { const x = await F.signInAnonymously(auth); if (!user) inv = x.user; return user ? '' : inv.uid; } catch (e) { if (/admin-restricted|operation-not-allowed/.test(e?.code)) this.sinInv = true; throw e; } },
  // al entrar con una cuenta, las marcas de invitado pasan a ella: se quitan las sueltas y la identidad anónima
  async olvidaInv(v) {
    const k = await v.getIdToken(), l = Object.keys(MINIMO), ns = FIREBASE.ns ? '&ns=' + FIREBASE.ns : ''; await fetch(`${FIREBASE.databaseURL.replace(/\/$/, '')}/.json?auth=${k}${ns}`, { method: 'PATCH', body: JSON.stringify(Object.fromEntries(l.flatMap(c => [[`ranking/${c}/${v.uid}`, null], [`sombras/${c}/${v.uid}`, null]]))) });
    await fetch(`${FIREBASE.emula ? FIREBASE.emula + '/' : 'https://'}identitytoolkit.googleapis.com/v1/accounts:delete?key=${FIREBASE.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: k }) }); // deleteUser() del SDK cerraría la sesión nueva
  },
  // correo y contraseña: van directos a Google; el juego no los guarda
  correo(mail, clave, nueva) { if (!auth) return Promise.reject(new Error('sin conexión')); return nueva ? F.createUserWithEmailAndPassword(auth, mail, clave) : F.signInWithEmailAndPassword(auth, mail, clave); },
  olvido(mail) { if (!auth) return Promise.reject(new Error('sin conexión')); return F.sendPasswordResetEmail(auth, mail); },
  get mail() { return user?.email || ''; },
  async partida() { const v = await pide(`partidas/${user.uid}`, { con: true }), d = v && lee(v.d); return d && typeof d === 'object' && Number.isFinite(v.n) ? { n: v.n, d } : null; },
  subePartida(v) { return pide(`partidas/${user.uid}`, { con: true, method: 'PUT', keepalive: true, body: JSON.stringify({ n: v.n, d: JSON.stringify(v.d) }) }); },
  sale() { return F.signOut(auth); },
  // borra todo lo de la cuenta y la cuenta. Google pide haber entrado hace poco: se mira antes, para no dejarla a medias
  async borraCuenta(circuitos) {
    const u = user, x = await u.getIdTokenResult(); if (Date.now() - new Date(x.authTime) > 24e4) throw Object.assign(new Error('hace tiempo'), { code: 'auth/requires-recent-login' });
    // amigos, peticiones, código y sala: de los dos lados
    const social = []; try { const U = u.uid, [g, ...q] = await Promise.all(['gente/' + U, 'amigos/' + U, 'peticiones/' + U, 'enviadas/' + U, 'invitaciones/' + U].map(leer)); for (const o of new Set(q.flatMap(llaves))) social.push(...rompe(U, o)); if (g) { social.push([`gente/${U}`, null]); if (g.cod) social.push([`codigos/${g.cod}`, null]); } } catch {}
    await pide('', { con: true, method: 'PATCH', body: JSON.stringify(Object.fromEntries([[`partidas/${u.uid}`, null], ...social, ...circuitos.flatMap(c => [[`ranking/${c}/${u.uid}`, null], [`sombras/${c}/${u.uid}`, null]])])) }); await F.deleteUser(u);
  },
  // ---------- amigos: por código, y los dos tienen que querer ----------
  cod: '', deAmigos: {},
  // mi ficha (lo que ven los amigos) y mi código, que se crea la primera vez
  async ficha(q) {
    const U = user.uid, g = await leer('gente/' + U), f = { nick: q.nick || '', num: q.num || 1, modelo: q.modelo || 'garbi' }; if (g?.cod) { this.cod = g.cod; if (g.nick !== f.nick || g.num !== f.num || g.modelo !== f.modelo) await parche({ [`gente/${U}`]: { ...f, cod: g.cod } }); return g.cod; }
    for (let i = 0; ; i++) { const cod = codigo(6); try { await parche({ [`gente/${U}`]: { ...f, cod }, [`codigos/${cod}`]: U }); return this.cod = cod; } catch (e) { if (i > 1) throw e; } }
  },
  async amigos() {
    const U = user.uid, [a, p, e, v] = await Promise.all(['amigos/', 'peticiones/', 'enviadas/', 'invitaciones/'].map(r => leer(r + U))), G = {}, ya = new Set(llaves(a)), t = Date.now() - 18e5;
    await Promise.all([...new Set([a, p, e, v].flatMap(llaves))].slice(0, 80).map(async u => { G[u] = persona(u, await leer('gente/' + encodeURIComponent(u))); }));
    const l = q => llaves(q).map(u => G[u]).filter(Boolean).sort((x, y) => x.nick.localeCompare(y.nick)); for (const u of llaves(a)) if (G[u] === null) this.quita(u).catch(() => {}); // cuenta borrada
    return { a: l(a), p: l(p).filter(x => !ya.has(x.uid)), e: l(e).filter(x => !ya.has(x.uid)), v: l(v).filter(x => ya.has(x.uid) && v[x.uid].ts > t).map(x => ({ ...x, cod: limpiaCod(v[x.uid].cod) })) };
  },
  async avisos() { const U = user.uid, [p, v] = await Promise.all([leer('peticiones/' + U), leer('invitaciones/' + U)]), t = Date.now() - 18e5; return [...llaves(p), ...llaves(v).filter(u => v[u].ts > t).map(u => u + v[u].cod)]; },
  async agrega(cod) { // devuelve qué ha pasado
    const U = user.uid; if (cod.length !== 6) return 'mal'; const o = await leer('codigos/' + cod); if (typeof o !== 'string') return 'nadie'; if (o === U) return 'yo'; if (await leer(`amigos/${U}/${o}`)) return 'ya'; if (await leer(`peticiones/${U}/${o}`)) { await this.acepta(o); return 'amigos'; }
    await parche({ [`peticiones/${o}/${U}`]: true, [`enviadas/${U}/${o}`]: true }); return 'pedido';
  },
  acepta(o) { const U = user.uid; return parche({ [`amigos/${U}/${o}`]: true, [`amigos/${o}/${U}`]: true, [`peticiones/${U}/${o}`]: null, [`enviadas/${o}/${U}`]: null }); },
  quita(o) { return parche(Object.fromEntries(rompe(user.uid, o))); },
  invita(o, cod) { return parche({ [`invitaciones/${o}/${user.uid}`]: { cod, ts: { '.sv': 'timestamp' } } }); },
  borraInv(o) { return parche({ [`invitaciones/${user.uid}/${o}`]: null }); },
  async listaAmigos(c) { const a = llaves(await leer('amigos/' + user.uid)).slice(0, 80); return this.deAmigos[c] = (await Promise.all(a.map(async u => fila(u, await pide(`ranking/${c}/${encodeURIComponent(u)}`), c)))).filter(Boolean); },
  // quien lleva el juego (admins/<uid> = true, puesto a mano en la consola) puede echar a alguien del ranking
  admin: false, async miraAdmin() { this.admin = false; try { this.admin = await leer('admins/' + user.uid) === true; } catch {} },
  echa(o, circuitos) { return parche({ [`vetados/${o}`]: true, ...Object.fromEntries(circuitos.flatMap(c => [[`ranking/${c}/${o}`, null], [`sombras/${c}/${o}`, null]])) }); },
  // conexión en directo, solo para las salas
  async directo() { if (!bd) { const D = await import(SDK + 'firebase-database.js'), db = D.getDatabase(app); if (FIREBASE.emulaBd) D.connectDatabaseEmulator(db, ...FIREBASE.emulaBd); bd = { D, db }; } bd.D.goOnline(bd.db); return bd; },
  async lista(c) { try { const v = await pide(`ranking/${c}?orderBy="t"&limitToFirst=50`); this.tabla[c] = Object.entries(v || {}).map(([u, x]) => fila(u, x, c)).filter(Boolean).sort((a, b) => a.t - b.t); this.estado[c] = 'bien'; } catch { this.estado[c] = 'mal'; } return this.tabla[c] || []; },
  async mia(c) { const u = yo(); return fila(u, await pide(`ranking/${c}/${u}`), c); },
  async sombra(c, uid) { const v = await pide(`sombras/${c}/${encodeURIComponent(uid)}`), d = v && lee(v.d); if (!Array.isArray(d) || d.length < 100 || d.length > 9000 || !d.every(q => Array.isArray(q) && q.length === 8 && q.every(Number.isFinite))) throw new Error('sombra rota'); return { t: v.t, d, a: lee(v.a) || {} }; },
  // marca y sombra se escriben juntas: o las dos o ninguna
  // si las reglas de Firebase aún no conocen el país, la marca se sube sin él
  sinPais: false, async sube(c, m) {
    const u = yo(), va = pais => pide('', { con: true, method: 'PATCH', body: JSON.stringify({ [`ranking/${c}/${u}`]: { t: m.t, nick: m.nick || '', num: m.num || 1, modelo: m.modelo || 'garbi', ...(pais ? { pais } : {}) }, [`sombras/${c}/${u}`]: { t: m.t, d: JSON.stringify(m.d), a: JSON.stringify(m.a || {}) } }) });
    const pais = this.sinPais ? '' : paisDe(m.pais); try { return await va(pais); } catch (e) { if (!pais || !/ 40[13]$/.test(e.message)) throw e; const x = await va(''); this.sinPais = true; return x; }
  },
  otroPais(n, pais) { return !this.sinPais && (n.pais || '') !== pais; },
  borra(c) { const u = yo(); return pide('', { con: true, method: 'PATCH', body: JSON.stringify({ [`ranking/${c}/${u}`]: null, [`sombras/${c}/${u}`]: null }) }); },
};
