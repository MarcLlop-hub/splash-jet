// El Coliseo: anfiteatro inundado, canales elevados sobre pilares, peraltes y barreras flotantes.
import * as THREE from 'three';
import { linea, NL, LARGO, canales, peraltes, rampas, boyas, alturaPeralte, enS, punto, azar, mod } from './circuito.js';
import { Obra, matObra, flotadores } from './decorado.js';

const EX = 300, EZ = 252, CZ = 17, ALTO = 47; // semiejes, centro y altura de la grada
const FILAS = 8, BLANCO = -1, DER = 0, IZQ = 1, RAYAS = 2, AZUL = 3, MARCA = 4, VALLA = 5, LADRILLO = 6;
const NARANJA = 0x7a5a30, OSCURO = 0x4a2430, CHAPA = 0xcfc4aa;

// ---- canales elevados: los usan el Coliseo y el acueducto de la selva. k: colores ----
export const lado = (p, l, y) => [p.x - p.dz * l, y, p.z + p.dx * l], I = s => Math.round(s / LARGO * NL);
const barre = (o, a, b, f) => { let u = 0; for (let i = a; i < b; i++) { const p = linea[mod(i, NL)], q = linea[mod(i + 1, NL)]; f(p, q, u / 12, (u + 3) / 12); u += 3; } };
export function alzaCanales(escena, res, mat, k) {
  const bajo = linea.filter(p => !p.n && !p.hueco), pon = o => { const q = new THREE.Mesh(o.geo(), mat); escena.add(q); return q; };
  for (const cn of canales) {
    const o = new Obra(8), a = I(cn.s0), b = I(cn.s1), H = i => { const t = Math.min(b - 1, Math.max(a + 1, i)); return linea[mod(t, NL)].n || cn.n; }, tono = typeof k.chapa === 'function' ? k.chapa : () => k.chapa; let cuenta = 0;
    barre(o, a, b, (p, q, u0, u1) => { const i0 = a + cuenta, n = H(i0), n1 = H(i0 + 1), al = n + .95, al1 = n1 + .95, fo = n - 1.25, fo1 = n1 - 1.25, CH = tono(p.s);
      for (const s of [-1, 1]) {
        const w = p.w * s, W = w + .8 * s, v = q.w * s, V = v + .8 * s, C = (A, B, D, E, col, f) => { o.cara(A, B, D, E, col, f, 1); const m = o.u.length; if (f >= 0) for (const [k2, x] of [[12, u0], [10, u1], [8, u1], [6, u0], [4, u1], [2, u0]]) o.u[m - k2] = x; };
        C(lado(p, w, n - .8), lado(q, v, n1 - .8), lado(q, v, al1), lado(p, w, al), 0xffffff, AZUL); // cara de dentro
        o.cara(lado(p, w, al), lado(q, v, al1), lado(q, V, al1), lado(p, W, al), k.borde);
        o.cara(lado(p, W, fo), lado(q, V, fo1), lado(q, V, al1), lado(p, W, al), CH, k.fuera ?? -1); o.cara(lado(p, W + .25 * s, fo - .5), lado(q, V + .25 * s, fo1 - .5), lado(q, V + .25 * s, fo1 + .5), lado(p, W + .25 * s, fo + .5), k.marco);
        const g2 = p.dx * linea[mod(I(p.s) + 7, NL)].dz - p.dz * linea[mod(I(p.s) + 7, NL)].dx; // paneles amarillos por fuera de las curvas
        if (Math.abs(g2) > .42 && Math.sign(g2) === -s) C(lado(p, W, al), lado(q, V, al1), lado(q, V + .35 * s, al1 + 1.9), lado(p, W + .35 * s, al + 1.9), 0xffffff, (g2 > 0) ? DER : IZQ);
        if (cuenta % 7 === 3 && fo > .3) { const [X, , Z] = lado(p, w * .86, 0); if (!bajo.some(z => Math.hypot(z.x - X, z.z - Z) < z.w + 1.6)) { o.caja(X, -5, Z, k.pilar || 1.1, fo + 5, k.pilar || 1.1, k.poste ?? CH); o.caja(X, -5, Z, (k.pilar || 1.1) + .6, 6.2, (k.pilar || 1.1) + .6, k.marco); } }
      }
      o.cara(lado(p, -p.w, fo), lado(q, -q.w, fo1), lado(q, q.w, fo1), lado(p, p.w, fo), k.suelo || 0xd9cdb8); cuenta++;
    });
    for (const [i, h] of [[a, .06], [b, .3]]) { const p = linea[mod(i, NL)], W = p.w + 1.3, n = H(i), fo = n - 1.25; if (n < 1) continue; for (const [d, y0, y1, col] of [[.9, fo - .7, n + h - .15, k.marco]]) { const f = (l, y, t) => { const m = lado(p, l, y); return [m[0] + p.dx * t, y, m[2] + p.dz * t]; }; for (const t of [-d, d]) o.cara(f(-W, y0, t), f(W, y0, t), f(W, y1, t), f(-W, y1, t), col); o.cara(f(-W, y1, -d), f(W, y1, -d), f(W, y1, d), f(-W, y1, d), k.tapa); } }
    pon(o);
    // agua del canal: malla fina que sigue la pista. y = nivel
    const M = 14, vp = [], vi = [], vfl = [], F = 2; let nf = 0; for (let i = a; i < b; i++) for (let j = 0; j < F; j++) { const p = linea[mod(i, NL)], q = linea[mod(i + 1, NL)], t = j / F; for (let m = 0; m <= M; m++) { const l = (m / M * 2 - 1), A = lado(p, l * p.w, 0), B = lado(q, l * q.w, 0); vp.push(A[0] + (B[0] - A[0]) * t, H(i) + (H(i + 1) - H(i)) * t, A[2] + (B[2] - A[2]) * t); vfl.push(p.dx * Math.abs(p.pd || 0), p.dz * Math.abs(p.pd || 0)); } nf++; } { const p = linea[mod(b, NL)]; for (let m = 0; m <= M; m++) { const A = lado(p, (m / M * 2 - 1) * p.w, 0); vp.push(A[0], H(b), A[2]); vfl.push(0, 0); } }
    for (let i = 0; i < nf; i++) for (let m = 0; m < M; m++) { const A = i * (M + 1) + m; vi.push(A, A + 1, A + M + 1, A + 1, A + M + 2, A + M + 1); }
    const ga = new THREE.BufferGeometry(); ga.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); ga.setAttribute('fl', new THREE.Float32BufferAttribute(vfl, 2)); ga.setIndex(vi); ga.computeBoundingSphere(); ga.boundingSphere.radius += 3; res.aguas.push(ga);
  }
}

// ---- peraltes: hormigón blanco con flechas ----
export function hazPeraltes(escena, lienzo, res, tex, pon, borde) {
  const [pc, pk] = lienzo(256, 512); pk.drawImage(res.texRampa.image, 0, 14, 256, 494, 0, 0, 256, 512); const pt2 = tex(pc); pt2.wrapT = THREE.RepeatWrapping;
  const mp = new THREE.MeshStandardMaterial({ map: pt2, roughness: .8, normalMap: res.norM, normalScale: new THREE.Vector2(.5, .5), side: THREE.DoubleSide, envMapIntensity: .8 });
  const dorso = new Obra(FILAS);
  for (const pe of peraltes) {
    const a = I(pe.s0), b = I(pe.s1), M = 12, vp = [], vu = [], vi = []; for (let i = a; i <= b; i++) { const p = linea[mod(i, NL)], s = i * LARGO / NL; for (let m = 0; m <= M; m++) { const l = -.3 + 1.38 * m / M, [x, , z] = lado(p, l * p.w * pe.lado, 0); vp.push(x, Math.max(-1.2, alturaPeralte(pe, Math.min(pe.s1, Math.max(pe.s0, s)), Math.max(-.29, l) * p.w * pe.lado, p.w)), z); vu.push(m / M * 1.0, (i - a) * 3 / 15); } }
    for (let i = 0; i < b - a; i++) for (let m = 0; m < M; m++) { const A = i * (M + 1) + m; vi.push(A, A + M + 1, A + 1, A + 1, A + M + 1, A + M + 2); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); q.setIndex(vi); q.computeVertexNormals(); const nn = q.attributes.normal; if (nn.getY(5) < 0) for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); const m = new THREE.Mesh(q, mp); m.receiveShadow = true; escena.add(m);
    for (let i = 0; i < b - a; i++) { const A = i * (M + 1) + M, V = j => [vp[j * 3], vp[j * 3 + 1], vp[j * 3 + 2]], x = V(A), y = V(A + M + 1); dorso.cara([x[0], -1.5, x[2]], [y[0], -1.5, y[2]], y, x, 0xb9b4a6); dorso.cara(x, y, [y[0], y[1] + .5, y[2]], [x[0], x[1] + .5, x[2]], borde); }
  }
  pon(dorso);
}
// ---- barreras flotantes a los lados de la pista baja, con vallas ----
export function hazBarreras(pon) {
  const ba = new Obra(FILAS); const enPeralte = s => peraltes.find(p => s > p.s0 + 5 && s < p.s1 - 5)?.lado;
  for (let i = 0; i < NL; i++) { const p = linea[i], q = linea[(i + 1) % NL]; if (p.n || q.n || p.hueco || q.hueco) continue;
    for (const s of [-1, 1]) { if (enPeralte(p.s) === s) continue; const w = p.w * s, v = q.w * s, r = .42, u = i * 3 / 4; const pt = (o, l, t) => { const an = t / 6 * 6.28319, m = lado(o, l + Math.cos(an) * r, 0); return [m[0], .12 + Math.sin(an) * r, m[2]]; };
      for (let t = 0; t < 4; t++) { ba.cara(pt(p, w, t - .5), pt(q, v, t - .5), pt(q, v, t + .5), pt(p, w, t + .5), 0xffffff, RAYAS, .6); }
      if (i % 9 < 3 && p.s > 60) { const f = i / 9 & 1 ? MARCA : VALLA, h = i % 9, W = w + .75 * s, V = v + .75 * s, m0 = lado(p, W, .3), m1 = lado(q, V, .3); ba.cara(m0, m1, [m1[0], 1.6, m1[2]], [m0[0], 1.6, m0[2]], 0xffffff, f, 1); const m = ba.u.length, d = s < 0 ? x => x : x => 1.5 - x; for (const [k2, x] of [[12, h], [10, h + 1], [8, h + 1], [6, h], [4, h + 1], [2, h]]) ba.u[m - k2] = d(x * .5); } } }
  pon(ba).frustumCulled = false;
}

export function haceColiseo(escena, U, util) {
  const { lienzo, res, lm, aL, mL } = util, R = azar(31), sol = U.sol.value;
  // ---- texturas ----
  const [c, k] = lienzo(1024, 1024); k.fillStyle = '#fff'; k.fillRect(0, 0, 1024, 1024); const Y = f => f * 128;
  for (const f of [DER, IZQ]) { k.fillStyle = '#7c1f33'; k.fillRect(0, Y(f), 1024, 128); k.fillStyle = '#d9b25a'; k.fillRect(0, Y(f), 1024, 7); k.fillRect(0, Y(f) + 121, 1024, 7); k.fillStyle = '#f1e6cc'; const q = f === DER ? 1 : -1; for (let i = -1; i < 17; i++) { const X = i * 64 + 32 - 14 * q; k.beginPath(); k.moveTo(X - 15, Y(f) + 6); k.lineTo(X + 11, Y(f) + 6); k.lineTo(X + 11 + 28 * q, Y(f) + 64); k.lineTo(X + 11, Y(f) + 122); k.lineTo(X - 15, Y(f) + 122); k.lineTo(X - 15 + 28 * q, Y(f) + 64); k.fill(); } }
  k.fillStyle = '#f4efe4'; k.fillRect(0, Y(RAYAS), 1024, 128); k.fillStyle = '#157f83'; for (let i = 0; i < 9; i++) { k.beginPath(); k.moveTo(i * 128, Y(RAYAS)); k.lineTo(i * 128 + 64, Y(RAYAS)); k.lineTo(i * 128 + 20, Y(RAYAS) + 128); k.lineTo(i * 128 - 44, Y(RAYAS) + 128); k.fill(); }
  { // mármol con una greca turquesa
    k.fillStyle = '#e9e2d0'; k.fillRect(0, Y(AZUL), 1024, 128); for (let i = 0; i < 70; i++) { k.strokeStyle = `rgba(120,104,84,${.05 + R() * .13})`; k.lineWidth = 1 + R() * 3; const X = R() * 1024, y = Y(AZUL) + R() * 120; k.beginPath(); k.moveTo(X, y); k.bezierCurveTo(X + 30, y + 14 * R(), X + 60, y - 12 * R(), X + 70 + R() * 60, y + 10 * R()); k.stroke(); }
    k.strokeStyle = '#1a8f93'; k.lineWidth = 6; k.lineJoin = 'miter'; const y = Y(AZUL) + 14; for (let i = 0; i < 16; i++) { const X = i * 64; k.beginPath(); k.moveTo(X, y + 38); k.lineTo(X, y); k.lineTo(X + 46, y); k.lineTo(X + 46, y + 26); k.lineTo(X + 20, y + 26); k.lineTo(X + 20, y + 14); k.moveTo(X, y + 38); k.lineTo(X + 64, y + 38); k.stroke(); }
    k.fillStyle = 'rgba(20,90,96,.30)'; k.fillRect(0, Y(AZUL) + 86, 1024, 42); k.fillStyle = 'rgba(90,76,56,.3)'; for (let i = 0; i < 8; i++) k.fillRect(i * 128, Y(AZUL), 2, 128); }
  k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = 'italic 700 104px "Barlow Condensed", Impact, sans-serif';
  k.fillStyle = '#157f83'; k.fillRect(0, Y(MARCA), 1024, 128); k.fillStyle = '#fff'; k.fillText('SPLASH JET', 256, Y(MARCA) + 68, 470); k.fillText('LEVANTE', 768, Y(MARCA) + 68, 470);
  k.fillStyle = '#7c1f33'; k.fillRect(0, Y(VALLA), 1024, 128); k.fillStyle = '#f2d58a'; k.fillText('COLISEO', 256, Y(VALLA) + 68, 470); k.fillText('GARBÍ', 768, Y(VALLA) + 68, 470);
  { k.fillStyle = '#cdbb94'; k.fillRect(0, Y(LADRILLO), 1024, 128); for (let i = 0; i < 600; i++) { k.fillStyle = `rgba(${R() < .5 ? '90,40,15' : '255,200,140'},${R() * .13})`; k.fillRect(R() * 1024, Y(LADRILLO) + R() * 124, 10 + R() * 60, 3 + R() * 8); } k.fillStyle = 'rgba(70,30,12,.35)'; k.fillRect(0, Y(LADRILLO) + 116, 1024, 12); }
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };
  const mat = matObra(U, tex(c), util), pon = (o, m = mat) => { const q = new THREE.Mesh(o.geo(), m); escena.add(q); return q; };

  // ---- grada: anillo elíptico con tres pisos de público y galerías de arcos ----
  const [gc, g] = lienzo(1024, 1024); // arriba: público (3/4); abajo: arcos
  g.fillStyle = '#40382f'; g.fillRect(0, 0, 1024, 768); for (let f = 0; f < 24; f++) { const y = f * 32; g.fillStyle = f % 2 ? '#564b3e' : '#463d33'; g.fillRect(0, y, 1024, 32); g.fillStyle = 'rgba(30,24,18,.5)'; g.fillRect(0, y + 27, 1024, 5);
    for (let i = 0; i < 74; i++) { if (R() < .14) continue; const X = i * 13.84 + R() * 4, t = 7 + R() * 2.5; g.fillStyle = ['#b9b0c4', '#8a2f24', '#27406e', '#d6d0dc', '#2c3038', '#a87a2c', '#3f5f4a', '#8c4a68', '#6b6488', '#23262d'][R() * 10 | 0]; g.fillRect(X, y + 11, t, 17); g.fillStyle = ['#c79a78', '#8a5f45', '#e0b795', '#5b3d2c'][R() * 4 | 0]; g.beginPath(); g.arc(X + t / 2, y + 8, 4.1, 0, 7); g.fill(); } }
  for (const X of [250, 762]) { g.fillStyle = '#a89c86'; g.fillRect(X, 0, 26, 768); g.fillStyle = 'rgba(50,40,30,.4)'; for (let y = 0; y < 768; y += 16) g.fillRect(X, y, 26, 4); } // escaleras
  g.fillStyle = '#b3965f'; g.fillRect(0, 768, 1024, 256); for (let i = 0; i < 1200; i++) { g.fillStyle = `rgba(${R() < .55 ? '92,74,48' : '255,244,214'},${R() * .14})`; g.fillRect(R() * 1024, 768 + R() * 256, 6 + R() * 44, 3 + R() * 12); }
  for (let i = 0; i < 8; i++) { const X = i * 128 + 64; g.fillStyle = i % 4 === 1 ? '#8fc0ea' : '#2b2219'; g.beginPath(); g.moveTo(X - 34, 996); g.lineTo(X - 34, 868); g.arc(X, 868, 34, Math.PI, 0); g.lineTo(X + 34, 996); g.fill(); g.strokeStyle = '#e2d3ae'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#d9c9a2'; g.fillRect(i * 128 - 8, 790, 16, 216); }
  g.fillStyle = '#e6d8b4'; g.fillRect(0, 768, 1024, 16); g.fillRect(0, 1002, 1024, 22); g.fillStyle = 'rgba(60,44,24,.45)'; g.fillRect(0, 784, 1024, 6);
  // perfil: [separación, altura]. Cada tramo: público (0) o arcos (1), con las filas que abarca
  const P = [[7, 6.2], [23, 15.5], [24, 20.2], [37, 29], [38, 33.4], [50, 41.5], [51, ALTO]], T = [[0, 0, .75], [1], [0, .1, .7], [1], [0, .2, .7], [1]], N = 160, pos = [], uv = [], col = [], ix = [];
  const e = (a, r) => [Math.cos(a) * (EX + r), CZ + Math.sin(a) * (EZ + r)];
  // sombra que la propia grada se hace a sí misma: se busca el borde de arriba en dirección al sol
  const sombra = (x, y, z) => { for (let d = 3; d < 90; d += 3) { const X = x + sol.x * d / Math.hypot(sol.x, sol.z), Z = z + sol.z * d / Math.hypot(sol.x, sol.z), h = y + d * sol.y / Math.hypot(sol.x, sol.z), q = Math.hypot(X / (EX + 51), (Z - CZ) / (EZ + 51)); if (q > 1) return h < ALTO ? .34 : 1; } return 1; };
  let L = 0; const la = [0]; for (let i = 1; i <= N; i++) { const [x0, z0] = e((i - 1) / N * 6.28319, 20), [x1, z1] = e(i / N * 6.28319, 20); L += Math.hypot(x1 - x0, z1 - z0); la.push(L); } const rep = Math.round(L / 46);
  P.slice(0, -1).forEach((p, f) => { const q = P[f + 1], [tipo, v0, v1] = T[f], b = pos.length / 3; for (let i = 0; i <= N; i++) { const a = i / N * 6.28319, u = la[i] / L * rep; for (const [[r, y], v] of [[p, tipo ? .004 : 1 - v1], [q, tipo ? .246 : 1 - v0]]) { const [x, z] = e(a, r), s = sombra(x, y, z); pos.push(x, y, z); uv.push(tipo ? u * 1.25 : u, v); col.push(s, s, s * (s < 1 ? 1.12 : 1)); } } for (let i = 0; i < N; i++) { const a = b + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const gg = new THREE.BufferGeometry(); for (const [n, d, t] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]]) gg.setAttribute(n, new THREE.Float32BufferAttribute(d, t)); gg.setIndex(ix); gg.computeVertexNormals();
  const gt = tex(gc); gt.wrapT = THREE.ClampToEdgeWrapping; const grada = new THREE.Mesh(gg, matObra(U, gt, util)); grada.frustumCulled = false; escena.add(grada);
  { // muro de la arena: ladrillo naranja, puertas y remate azul a ras de agua
    const o = new Obra(FILAS); for (let i = 0; i < N; i++) { const A = i / N * 6.28319, B = (i + 1) / N * 6.28319, [x0, z0] = e(A, 0), [x1, z1] = e(B, 0), [x2, z2] = e(A, 7), [x3, z3] = e(B, 7), s = sombra(x0, 3, z0), t = v => new THREE.Color(v).multiplyScalar(s), pu = i % 5 === 2;
      o.cara([x0, 1.5, z0], [x1, 1.5, z1], [x1, 6.2, z1], [x0, 6.2, z0], t(0xffffff), LADRILLO, 1); o.cara([x0, 6.2, z0], [x1, 6.2, z1], [x3, 6.2, z3], [x2, 6.2, z2], t(0xcdbb94)); const [a0, b0] = e(A, -3), [a1, b1] = e(B, -3); o.cara([a0, -1, b0], [a1, -1, b1], [a1, 1.5, b1], [a0, 1.5, b0], t(0x1f8f96)); o.cara([a0, 1.5, b0], [a1, 1.5, b1], [x1, 1.5, z1], [x0, 1.5, z0], t(0xe6dcc4));
      if (pu) { const m = (u, v) => { const [x, z] = e(A + (B - A) * u, -.15); return [x, v, z]; }; o.cara(m(.25, 1.5), m(.75, 1.5), m(.75, 4.9), m(.25, 4.9), 0x1c130c); } }
    // el sol entra por detrás: las caras miran hacia dentro
    pon(o).frustumCulled = false;
  }
  { // sombra de la grada sobre el agua
    const s = Math.hypot(sol.x, sol.z), d = ALTO * s / sol.y; lm.fillStyle = 'rgba(0,0,0,.5)'; lm.beginPath(); lm.rect(0, 0, 1024, 1024); lm.ellipse(aL(-sol.x / s * d), aL(CZ - sol.z / s * d), (EX + 51) * mL, (EZ + 51) * mL, 0, 0, 7); lm.fill('evenodd');
  }

  alzaCanales(escena, res, mat, { chapa: CHAPA, marco: NARANJA, borde: 0x8f8877, tapa: 0xb08a4c });

  hazPeraltes(escena, lienzo, res, tex, pon, OSCURO);
  hazBarreras(pon);
  { // barra flotante que se salta: adorno a ras de agua en las rectas bajas
    const o = new Obra(FILAS); for (const s of [96, 990]) { const p = enS(s), n = 5, t = p.w * 1.7 / n; if (p.n) continue; for (let i = 0; i < n; i++) { const m = lado(p, (i - 2) * t, 0), yaw = Math.atan2(p.dx, p.dz); const c2 = Math.cos(yaw), s2 = Math.sin(yaw), V = (x, y, z) => [m[0] + c2 * x + s2 * z, y, m[2] - s2 * x + c2 * z]; for (const [x0, x1, col] of [[-.42, -.14, 0xd2321e], [-.14, .14, 0x9aa82a], [.14, .42, 0xd2321e]]) { o.cara(V(x0 * t, -.2, -.22), V(x1 * t, -.2, -.22), V(x1 * t, .16, 0), V(x0 * t, .16, 0), col); o.cara(V(x1 * t, -.2, .22), V(x0 * t, -.2, .22), V(x0 * t, .16, 0), V(x1 * t, .16, 0), col); } } } if (o.p.length) pon(o); }
  // farolas y banderas sobre el muro, para que se note el tamaño
  { const o = new Obra(FILAS); for (let i = 0; i < 40; i++) { const [x, z] = e(i / 40 * 6.28319 + .05, 50.6), h = ALTO, f = [0x7c1f33, 0xd9b25a, 0x157f83, 0xf4f0e6][i % 4], a = R() * .6 + .4; o.caja(x, h - 1, z, .35, 9, .35, 0xe6dcc4); o.cara([x, h + 5, z], [x + 4.6 * Math.cos(a), h + 5.3, z + 4.6 * Math.sin(a)], [x + 4.6 * Math.cos(a), h + 7.6, z + 4.6 * Math.sin(a)], [x, h + 7.9, z], f); } pon(o); }
  { // la espina: obelisco, estatuas de caballos de mar y templo en los huecos del recorrido
    const o = new Obra(FILAS), P = 0xe9dfc6, B = 0xb08a4c, col = (x, z, h, r = 1) => { for (let i = 0; i < 8; i++) { const a = i * .7854, b = a + .7854, v = (t, y, q) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q]; o.cara(v(a, 0, r), v(b, 0, r), v(b, h, r * .82), v(a, h, r * .82), i % 2 ? P : 0xd8ccb0); } o.caja(x, -5, z, r * 2.8, 5.6, r * 2.8, P); o.caja(x, h, z, r * 2.7, .8, r * 2.7, P); };
    const obe = (x, z, h) => { o.caja(x, -5, z, 13, 6.2, 13, P); o.caja(x, 1.2, z, 9, 1.6, 9, 0xd8ccb0); o.caja(x, 2.8, z, 5, 2.4, 5, 0x9a3a4c); const v = (i, j, y, q) => [x + i * q, y, z + j * q]; for (const [i, j, a, b] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) o.cara(v(i, j, 5.2, 1.7), v(a, b, 5.2, 1.7), v(a, b, h, 1), v(i, j, h, 1), P); o.punta(x, h, z, 2, 3, 2, B); };
    obe(-122, -42, 30); obe(-70, 41, 22);
    const templo = (x, z, n, m) => { o.caja(x, -5, z, n * 6 + 6, 6, m * 6 + 6, P); o.caja(x, 1, z, n * 6 + 3, .8, m * 6 + 3, 0xd8ccb0); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i === 0 || j === 0 || i === n || j === m) col(x - n * 3 + i * 6, z - m * 3 + j * 6, 10.5, .95); o.caja(x, 11.3, z, n * 6 + 4, 1.8, m * 6 + 4, P); const L = n * 3 + 2.4, F = m * 3 + 2.4, y = 13.1, t = y + 4.6; o.cara([x - L, y, z - F], [x - L, y, z + F], [x + L, y, z + F], [x + L, y, z - F], B); o.cara([x - L, y, z - F], [x + L, y, z - F], [x + L, t, z], [x - L, t, z], 0x9a3a4c); o.cara([x + L, y, z + F], [x - L, y, z + F], [x - L, t, z], [x + L, t, z], 0x9a3a4c); for (const q of [-1, 1]) o.cara([x + q * L, y, z - F], [x + q * L, y, z + F], [x + q * L, t, z], [x + q * L, t, z], P); };
    templo(128, -30, 7, 3); templo(-60, 178, 8, 2);
    for (const [x, z] of [[92, 41], [112, 41], [132, 41], [152, 41]]) col(x, z, 9 + (x % 3) * 2.4, 1.1);
    pon(o);
  }
  const flot = flotadores(escena, mat, 24, -1.6);
  return { mueve(t, x, z, agua) { flot(x, z, agua); } };
}
