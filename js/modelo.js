// La moto "Levante 900" y su piloto, hechos por código. Delante = +z, derecha = -x.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mez = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.min(b, Math.max(a, x)), sv = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const curva = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const a = P[i - 1], b = P[i]; return mez(a[1], b[1], sv((z - a[0]) / (b[0] - a[0])) * .5 + (z - a[0]) / (b[0] - a[0]) * .5); } return P[P.length - 1][1]; };
const COL = { coral: 0xff4a1c, blanco: 0xf4efe6, negro: 0x15191d, gris: 0x39434b, azul: 0x0c3f55 };

function casco() {
  const pos = [], col = [], ix = [];
  // tiras a lo largo del casco: cada una va de un punto del perfil al siguiente
  const ancho = [[-1.55, .50], [-1.2, .57], [.2, .585], [.9, .47], [1.4, .24], [1.68, .05]], quilla = [[-1.55, .06], [.4, 0], [1.1, .14], [1.68, .46]], borda = [[-1.55, .47], [-.6, .46], [.5, .52], [1.2, .62], [1.68, .66]];
  const cubre = [[-1.55, .52], [-1.35, .56], [-.2, .58], [.12, .70], [.45, .90], [.72, .93], [1.05, .82], [1.4, .72], [1.68, .67]], lomo = [[-1.55, .40], [-.3, .22], [.15, .30], [.6, .37], [1.1, .28], [1.68, .03]];
  const perfil = z => { const w = curva(ancho, z), k = curva(quilla, z), b = curva(borda, z), t = curva(cubre, z), l = Math.min(curva(lomo, z), w * .93), piso = z < .35 ? b - .17 * sv((.35 - z) / .3) * sv((z + 1.6) / .25) : b; const y1 = mez(k, b, .42);
    return [[0, k], [w * .52, mez(k, y1, .5)], [w * .88, y1], [w * .97, mez(y1, b, .55)], [w, b - .09], [w * 1.05, b - .06], [w * 1.05, b + .01], [w * .97, b + .035], [Math.max(l + .04, w * .72), piso + .03], [l * 1.02, piso + .04], [l * .98, mez(piso, t, .55)], [l * .72, mez(piso, t, .92)], [l * .32, t + .015], [0, t + .02]]; };
  const tono = [COL.azul, COL.azul, COL.blanco, COL.blanco, COL.negro, COL.negro, COL.negro, COL.blanco, COL.gris, COL.coral, COL.coral, COL.coral, COL.coral], n = 34, C = new THREE.Color();
  for (const s of [1, -1]) for (let k = 0; k < 13; k++) { const b = pos.length / 3;
    for (let i = 0; i <= n; i++) { const z = mez(-1.55, 1.68, i / n), P = perfil(z); for (const e of [0, 1]) { const q = P[k + e]; pos.push(s * q[0], q[1], z); let t = tono[k]; if (k === 9 && z < .1) t = COL.negro; if (k === 8 && z < -1.2) t = COL.coral; if ((k === 11 || k === 12) && z < .1) t = COL.negro; if (k === 10 && z > .35 && z < 1.25) t = COL.blanco; if (k === 12 && z > .85) t = COL.blanco; C.set(t); { const o = k === 0 ? .55 : k === 7 ? .8 : k === 8 ? .5 : k === 9 ? (e ? .85 : .45) : 1; C.multiplyScalar(o); } col.push(C.r, C.g, C.b); } }
    for (let i = 0; i < n; i++) { const a = b + i * 2; s > 0 ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const b = pos.length / 3, P = perfil(-1.55); C.set(COL.negro); pos.push(0, .3, -1.55); col.push(C.r, C.g, C.b); const ring = [...P.map(p => [p[0], p[1]]), ...P.map(p => [-p[0], p[1]]).reverse()]; for (const [x, y] of ring) { pos.push(x, y, -1.55); col.push(C.r, C.g, C.b); } for (let i = 0; i < ring.length; i++) ix.push(b, b + 1 + (i + 1) % ring.length, b + 1 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const pinta = (g, c) => { const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function junta(l) { const p = [], n = [], c = [], ix = []; for (const g of l) { const b = p.length / 3, a = g.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } const x = g.index; for (let i = 0; i < x.count; i++) ix.push(b + x.getX(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const uv = []; for (let i = 0; i < p.length; i += 3) uv.push(p[i + 2] * .7, (Math.abs(p[i]) + p[i + 1]) * .7); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; }
let gMoto, gMan;
function geos() {
  if (gMoto) return;
  const asiento = new THREE.CapsuleGeometry(.17, .95, 5, 14); asiento.rotateX(Math.PI / 2); asiento.scale(1.15, .62, 1); asiento.translate(0, .64, -.55);
  const parab = new THREE.SphereGeometry(.3, 16, 8, 0, 6.3, 0, 1.4); parab.scale(.85, .62, .75); parab.rotateX(.55); parab.translate(0, .86, .78);
  const tob = new THREE.CylinderGeometry(.11, .13, .3, 12); tob.rotateX(Math.PI / 2); tob.translate(0, .2, -1.6);
  const esp = [-1, 1].map(s => { const g = new THREE.SphereGeometry(.1, 10, 8); g.scale(1.1, .62, .7); g.translate(s * .4, .97, .62); return pinta(g, COL.negro); });
  gMoto = junta([casco(), pinta(asiento, 0x20262b), pinta(parab, 0x0a1a22), pinta(tob, 0x50585e), ...esp]);
  const col = new THREE.CylinderGeometry(.06, .09, .3, 10); col.translate(0, -.1, 0); const bar = new THREE.CylinderGeometry(.026, .026, .5, 8); bar.rotateZ(Math.PI / 2); const pu = [-1, 1].map(s => { const g = new THREE.CylinderGeometry(.036, .036, .17, 8); g.rotateZ(Math.PI / 2); g.translate(s * .32, 0, 0); return pinta(g, 0x0c0e10); }), pad = new THREE.BoxGeometry(.2, .1, .14);
  gMan = junta([pinta(col, COL.gris), pinta(bar, 0x59636b), ...pu, pinta(pad, COL.coral)]);
}
const rotulo = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 300; c.height = 64; const k = c.getContext('2d'); k.font = 'italic 700 52px "Barlow Condensed", Impact, sans-serif'; k.fillStyle = '#0c3f55'; k.textBaseline = 'middle'; k.textAlign = 'center'; k.fillText('LEVANTE 900', 150, 34, 276); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }; })();

// articulaciones de cada pose: pelvis, cuello, manos (null = manillar), pies
const MD = [-.34, 1.12, .34], MI = [.34, 1.12, .34];
const POSE = {
  base: { p: [0, .86, -.62], c: [0, 1.36, -.24], pd: [-.36, .36, -.28], pi: [.36, .36, -.28], cab: .12 },
  izq: { p: [.34, 1.06, -.5], c: [.1, 1.45, -.12], pd: [1.2, 1.12, -.75], pi: [1.3, .98, -.42], cab: .1 },          // Barrido: las dos piernas a un lado
  der: { p: [0, 1.52, -.62], c: [0, 1.52, -.06], pd: [-.13, 1.86, -1.5], pi: [.13, 1.98, -1.52], cab: -.5 },         // Bandera: cuerpo estirado hacia atrás
  arr: { p: [0, 2.12, .24], c: [0, 1.6, .22], pd: [-.12, 2.96, .1], pi: [.12, 2.98, .34], cab: -1.6 },               // Pino sobre el manillar
  aba: { p: [0, .9, -.52], c: [0, 1.26, -.12], pd: [-.35, .38, -.26], pi: [.35, .38, -.26], cab: .2 },                // Mortal: agachado y la moto da la vuelta
};
const _a = V(), _b = V(), _c = V(), _d = V(), Y = V(0, 1, 0);

export class ModeloMoto {
  constructor(fantasma = false, colores = {}, mapas = null) {
    geos(); const G = this.g = new THREE.Group(); G.rotation.order = 'YXZ'; this.gira = new THREE.Group(); this.gira.position.y = .7; G.add(this.gira); const B = new THREE.Group(); B.position.y = -.7; this.gira.add(B); this.B = B; this.fan = fantasma;
    const mf = fantasma && new THREE.ShaderMaterial({ transparent: true, depthWrite: true, vertexShader: `varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=-normalize(p.xyz); gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec3 n,v; uniform float al; void main(){ float f=pow(1.-abs(dot(normalize(n),v)),1.6); gl_FragColor=vec4(mix(vec3(.05,.72,1.),vec3(.9,1.,1.),f),(.5+.5*f)*al); }`, uniforms: { al: { value: 1 } } });
    this.mf = mf; const std = (c, r = .5, m = 0) => mf || new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: 1 });
    const cuerpo = mf || new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide, ...(mapas && { normalMap: mapas.norM, normalScale: new THREE.Vector2(.10, .10), roughnessMap: mapas.ormM, roughness: .5 }) }); if (colores.tinte && !mf) cuerpo.color.set(colores.tinte);
    B.add(new THREE.Mesh(gMoto, cuerpo)); this.man = new THREE.Mesh(gMan, cuerpo); this.man.position.set(0, 1.08, .36); this.man.rotation.x = -.35; B.add(this.man);
    if (!mf) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.92, .2), new THREE.MeshStandardMaterial({ map: rotulo(), transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 })); p.position.set(s * .632, .315, -.35); p.rotation.set(0, s * Math.PI / 2, 0); p.rotation.order = 'YXZ'; p.rotation.x = .12; B.add(p); }
    // piloto
    const R = this.R = new THREE.Group(); B.add(R); const neo = std(colores.traje || 0x17303b, .75), cha = std(colores.chaleco || 0xffc21a, .7), piel = std(0xb87a55, .7), neg = std(0x111417, .6), cas = mf || new THREE.MeshPhysicalMaterial({ color: colores.casco || 0xf4efe6, roughness: .25, clearcoat: 1 }), vis = std(0x07131a, .08, .4);
    const hueso = (r1, r2, m, sx = 1) => { const g = new THREE.CapsuleGeometry(1, 1, 5, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = cl(y + .5, 0, 1), r = mez(r1, r2, t), q = y > .5 ? .5 + (y - .5) * r2 : y < -.5 ? -.5 + (y + .5) * r1 : y; p.setXYZ(i, p.getX(i) * r * sx, q, p.getZ(i) * r); } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); R.add(o); return o; };
    this.h = { tor: hueso(.15, .2, cha, 1.28), cad: hueso(.15, .15, neo, 1.2), bd: hueso(.068, .055, neo), bi: hueso(.068, .055, neo), ad: hueso(.052, .04, piel), ai: hueso(.052, .04, piel), md: hueso(.105, .078, neo), mi: hueso(.105, .078, neo), ed: hueso(.075, .052, neo), ei: hueso(.075, .052, neo), cu: hueso(.06, .06, piel) };
    const bola = (r, m, s) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.scale.set(...s); R.add(o); return o; };
    this.md = bola(.055, neg, [1, 1, 1.2]); this.mi = bola(.055, neg, [1, 1, 1.2]); this.pd = bola(.09, neg, [.75, .7, 1.6]); this.pi = bola(.09, neg, [.75, .7, 1.6]);
    const C = this.cab = new THREE.Group(); R.add(C); const c1 = new THREE.Mesh(new THREE.SphereGeometry(.155, 20, 16), cas); c1.scale.set(.92, 1, 1.12); const c2 = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 8, .45, 2.25, 1.05, .8), vis); c2.scale.set(.96, 1, 1.18); c2.position.z = .012; const c3 = new THREE.Mesh(new THREE.BoxGeometry(.2, .07, .13), cas); c3.position.set(0, -.09, .12); C.add(c1, c2, c3);
    if (!mf) { const fr = new THREE.Mesh(new THREE.BoxGeometry(.035, .03, .3), std(colores.chaleco || COL.coral, .4)); fr.position.y = .148; C.add(fr); }
    if (!mf) G.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
    this.J = { p: V(), c: V(), md: V(), mi: V(), pd: V(), pi: V(), cab: 0 }; this.sm = { lean: 0, dir: 0, alto: 0 };
  }
  _hueso(o, a, b) { _d.subVectors(b, a); const l = _d.length() || 1e-3; o.position.addVectors(a, b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(Y, _d.divideScalar(l)); o.scale.set(1, l, 1); }
  _dos(o1, o2, a, b, l1, l2, polo) { // dos huesos con codo o rodilla hacia "polo"
    _a.subVectors(b, a); let d = _a.length(); const m = (l1 + l2) * .995; if (d > m) { _b.copy(a).addScaledVector(_a, m / d); b.copy(_b); d = m; _a.subVectors(b, a); }
    _a.divideScalar(d); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); _c.copy(polo).addScaledVector(_a, -polo.dot(_a)).normalize(); _b.copy(a).addScaledVector(_a, x).addScaledVector(_c, h); const cod = _b.clone(); this._hueso(o1, a, cod); this._hueso(o2, cod, b);
  }
  // e: {x,y,z,yaw,pit,rol,dir,lean,truco:id|null,tt:0..1,aire,agacha}
  pon(e, dt) {
    const g = this.g, s = this.sm; g.position.set(e.x, e.y, e.z); g.rotation.set(-e.pit, e.yaw, e.rol); const k = 1 - Math.exp(-dt * 9);
    s.lean += ((e.lean || 0) * Math.sign(e.dir || 0) - s.lean) * k; s.dir += ((e.dir || 0) - s.dir) * k; s.alto += ((e.agacha || 0) - s.alto) * (1 - Math.exp(-dt * 12));
    const T = e.truco && POSE[e.truco], t = e.tt || 0, u = T ? sv(t / .3) * sv((1 - t) / .22) : 0, A = POSE.base, J = this.J;
    const m = (d, q) => d.set(mez(A[q][0], T ? T[q][0] : 0, u), mez(A[q][1], T ? T[q][1] : 0, u), mez(A[q][2], T ? T[q][2] : 0, u));
    m(J.p, 'p'); m(J.c, 'c'); m(J.pd, 'pd'); m(J.pi, 'pi');
    const L = s.lean, D = s.dir, w = 1 - u; // cuerpo hacia dentro de la curva
    J.p.x -= (L * .3 + D * .05) * w; J.p.y += (-Math.abs(L) * .04 - s.alto * .1) * w; J.p.z -= Math.abs(L) * .06 * w; J.c.x -= (L * .56 + D * .1) * w; J.c.y -= (Math.abs(L) * .17 + s.alto * .13) * w; J.c.z += (s.alto * .06) * w;
    this.man.rotation.y = -D * .42; const cd = Math.cos(D * .42), sd = Math.sin(-D * .42); J.md.set(-.34 * cd, 1.1, .36 + .34 * sd); J.mi.set(.34 * cd, 1.1, .36 - .34 * sd);
    if (e.truco === 'aba') { this.gira.rotation.x = -Math.PI * 2 * sv(t * .92 + .04 * t); } else this.gira.rotation.x = 0;
    const h = this.h; const hom = V().copy(J.c), eje = V().subVectors(J.c, J.p).normalize(), lado = V(1, 0, 0);
    this._hueso(h.tor, V().copy(J.p).addScaledVector(eje, .16), V().copy(J.c).addScaledVector(eje, -.13)); this._hueso(h.cad, V().copy(J.p).addScaledVector(eje, -.02), V().copy(J.p).addScaledVector(eje, .1));
    const invert = J.p.y > J.c.y + .2, pc = V(0, invert ? .2 : -.55, -.5); hom.addScaledVector(eje, -.06);
    this._dos(h.bd, h.ad, V().copy(hom).addScaledVector(lado, -.2), J.md, .31, .31, V().copy(pc).add(V(-.75, 0, 0))); this._dos(h.bi, h.ai, V().copy(hom).addScaledVector(lado, .2), J.mi, .31, .31, V().copy(pc).add(V(.75, 0, 0)));
    const pr = V(0, 1, 1.3); if (u > .5) pr.set(0, invert ? 0 : -1, invert ? -1 : .4); this._dos(h.md, h.ed, V().copy(J.p).add(V(-.1, 0, 0)), J.pd, .44, .46, V().copy(pr).add(V(-.3, 0, 0))); this._dos(h.mi, h.ei, V().copy(J.p).add(V(.1, 0, 0)), J.pi, .44, .46, V().copy(pr).add(V(.3, 0, 0)));
    this.md.position.copy(J.md); this.mi.position.copy(J.mi); this.pd.position.copy(J.pd).add(V(0, -.02, .05)); this.pi.position.copy(J.pi).add(V(0, -.02, .05));
    if (e.fuera) { const f = e.fuera; this.g.updateMatrixWorld(true); _a.set(f.x, f.y, f.z); this.B.worldToLocal(_a); this.R.rotation.set(f.r, 0, f.r * .3); _b.copy(J.p).applyEuler(this.R.rotation); this.R.position.copy(_a).sub(_b); } else { this.R.position.set(0, 0, 0); this.R.rotation.set(0, 0, 0); }
    this.cab.position.copy(J.c).addScaledVector(eje, .17).add(V(0, .03 * w, .05 * w)); this._hueso(h.cu, J.c, this.cab.position); this.cab.rotation.set(mez(.08 + e.pit * .5, T ? T.cab : 0, u), -D * .35 * w, L * .22 * w);
  }
}
