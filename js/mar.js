// Dibujo del agua: malla que sigue a la moto, reflejo, espuma y brillo del sol.
import * as THREE from 'three';
import { olas, GLSL_OLAS, N, CELDA, LADO } from './agua.js';
import { relieve, oleaje, T, TMIN, TLADO, azar } from './circuito.js';
import { CIELO_MAR as GLSL_CIELO } from './escena.js';
const mf = THREE.DataUtils.toHalfFloat;

function texDetalle() { // pendientes de rizos, sin costura
  const n = 256, d = new Uint8Array(n * n * 4), R = azar(21), W = [];
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, k = 3 + Math.pow(R(), 1.5) * 26, x = Math.round(Math.cos(a) * k), z = Math.round(Math.sin(a) * k); W.push([x, z, 1 / Math.pow(Math.hypot(x, z) + 1, .85), R() * 6.283]); }
  const gx = new Float32Array(n * n), gz = new Float32Array(n * n); let mx = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 0, b = 0; for (const [x, z, m, f] of W) { const c = Math.cos((x * i + z * j) / n * 6.28318 + f) * m; a += c * x; b += c * z; } const q = j * n + i; gx[q] = a; gz[q] = b; mx = Math.max(mx, Math.abs(a), Math.abs(b)); }
  for (let q = 0; q < n * n; q++) { d[q * 4] = 127.5 + 127.5 * gx[q] / mx; d[q * 4 + 1] = 127.5 + 127.5 * gz[q] / mx; d[q * 4 + 3] = 255; }
  // canal B: dibujo de espuma (celdas de burbujas)
  const P = Array.from({ length: 220 }, () => [R() * n, R() * n]), f = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 1e9, b = 1e9; for (const [x, z] of P) { let X = Math.abs(x - i), Z = Math.abs(z - j); X = Math.min(X, n - X); Z = Math.min(Z, n - Z); const q = X * X + Z * Z; if (q < a) { b = a; a = q; } else if (q < b) b = q; } f[j * n + i] = 1 - Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 9); }
  for (let q = 0; q < n * n; q++) d[q * 4 + 2] = 255 * f[q];
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export class Mar {
  constructor(r, escena, U, estelas) {
    this.r = r; this.escena = escena; this.estelas = estelas;
    const an = T + 1, dm = new Uint16Array(an * an * 4);
    const tm = new THREE.DataTexture(dm, an, an, THREE.RGBAFormat, THREE.HalfFloatType); tm.magFilter = tm.minFilter = THREE.LinearFilter;
    this.mapea = () => { for (let q = 0; q < an * an; q++) { dm[q * 4] = mf(relieve[q]); dm[q * 4 + 1] = mf(oleaje[q]); } tm.needsUpdate = true; }; this.mapea(); this.canal = [];
    this.de = new Uint16Array(N * N * 2); const te = this.te = new THREE.DataTexture(this.de, N, N, THREE.RGFormat, THREE.HalfFloatType); te.magFilter = te.minFilter = THREE.LinearFilter; te.wrapS = te.wrapT = THREE.RepeatWrapping; te.needsUpdate = true;
    this.rt = new THREE.WebGLRenderTarget(640, 320, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera();
    // espuma: textura que se repite cada 96 m y se va borrando
    this.fe = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }); this.fe.texture.wrapS = this.fe.texture.wrapT = THREE.RepeatWrapping;
    this.fc = null; this.sellos = []; this.tick = 0;
    const MX = 64; this.gs = new THREE.InstancedBufferGeometry(); this.gs.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); this.gs.setIndex([0, 1, 2, 0, 2, 3]);
    this.as = new THREE.InstancedBufferAttribute(new Float32Array(MX * 4), 4); this.as.setUsage(THREE.DynamicDrawUsage); this.gs.setAttribute('s', this.as); this.MX = MX;
    const comun = { depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const sello = new THREE.Mesh(this.gs, new THREE.ShaderMaterial({ ...comun, vertexShader: `attribute vec4 s; varying vec2 u; varying float a; void main(){ u=position.xy; a=s.w; gl_Position=vec4((s.xy+position.xy*s.z)/${LADO.toFixed(1)}*2.-1.,0.,1.); }`, fragmentShader: `varying vec2 u; varying float a; void main(){ float d=1.-dot(u,u); if(d<0.) discard; gl_FragColor=vec4(vec3(a*d),1.); }` })); sello.frustumCulled = false;
    const borra = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...comun, blendEquation: THREE.ReverseSubtractEquation, vertexShader: `void main(){ gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: `void main(){ gl_FragColor=vec4(vec3(1.01/255.),0.); }` })); borra.frustumCulled = false;
    this.eS = new THREE.Scene(); this.eS.add(sello); this.eB = new THREE.Scene(); this.eB.add(borra); this.camF = new THREE.Camera();
    r.setRenderTarget(this.fe); r.setClearColor(0, 1); r.clear(); r.setRenderTarget(null);

    this.u = {
      sol: U.sol, t: U.t, ruido: U.ruido, olas: { value: Array.from({ length: olas.length / 4 }, () => new THREE.Vector4()) }, mapa: { value: tm }, est: { value: te }, esp: { value: this.fe.texture }, det: { value: texDetalle() }, refl: { value: this.rt.texture },
      cen: { value: new THREE.Vector2() }, vc: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2(1, 1) }, mRef: { value: new THREE.Matrix4() }, sombra: { value: new THREE.Vector4(0, 0, 0, 9) }, luzm: U.luzm, smap: { value: null }, mSom: { value: new THREE.Matrix4() }, hSom: { value: 0 }, pic: { value: 1 }, hRef: { value: 0 }, pisc: { value: 0 }, hum: { value: 0 },
    };
    const haz = canal => new THREE.ShaderMaterial({ defines: canal ? { CANAL: 1 } : {},
      uniforms: this.u,
      vertexShader: /* glsl */`precision highp float; uniform float hRef; ${GLSL_OLAS}
      uniform sampler2D mapa,est; uniform vec2 cen,vc; varying vec3 w; varying vec4 pn; varying vec2 ma;
      #ifdef CANAL
      attribute vec2 fl; varying vec2 vf;
      #endif
      float E(vec2 p){ return texture2D(est,p/${LADO.toFixed(1)}+${(0.5 / N).toFixed(6)}).r; }
      void main(){ 
#ifdef CANAL
vec2 p=position.xz; float y0=position.y; vf=fl; float des=fl.x*fl.x+fl.y*fl.y>1e-5?3.4:1.;
#else
vec2 p=position.xz+cen; float y0=0.; const float des=1.;
#endif
 vec2 uv=(p-(${TMIN.toFixed(1)}))/${TLADO.toFixed(1)}; uv=(uv*${T.toFixed(1)}+.5)/${(T + 1).toFixed(1)};
        ma=texture2D(mapa,uv).rg; float D=distance(p,cameraPosition.xz);
        vec3 r=vec3(0.); // las olas cortas se apagan de lejos para que no parpadeen
        for(int i=0;i<olas.length();i++){ vec4 o=olas[i]; float f=dot(o.xy,p)-o.w, k=length(o.xy), e=exp(sin(f)-1.)*o.z, q=clamp(1.6-D*k*.011,0.,1.);
          r.x+=(e-.466*o.z)*q; r.yz+=e*cos(f)*o.xy*q; }
        r*=1.55*ma.g;
        vec2 b=abs(p-vc); float v=1.-smoothstep(${(LADO / 2 - 9).toFixed(1)},${(LADO / 2 - 3).toFixed(1)},max(b.x,b.y)); if(abs(y0-hRef)>des) v=0.; // la estela solo va en el agua donde está la moto
        if(v>0.){ const float c=${CELDA}; r.x+=E(p)*v; r.yz+=vec2(E(p+vec2(c,0.))-E(p-vec2(c,0.)),E(p+vec2(0.,c))-E(p-vec2(0.,c)))/(2.*c)*v; }
        w=vec3(p.x,y0+r.x,p.y); pn=vec4(r.yz,v,r.x); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`.replace('olas.length()', String(olas.length / 4)).replace(/vec3 lasOlas[\s\S]*?\n}/, ''),
      fragmentShader: /* glsl */`precision highp float; varying vec3 w; varying vec4 pn; varying vec2 ma; uniform sampler2D esp,det,refl,ruido,luzm,smap; uniform mat4 mSom; uniform float hSom; uniform mat4 mRef; uniform vec4 sombra; uniform float t,pic,hRef,pisc; ${GLSL_CIELO}
      #ifdef CANAL
      varying vec2 vf;
      #endif
      #include <packing>
      float D4(sampler2D s, vec2 p){ return unpackRGBAToDepth(texture2D(s,p)); }
      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 p=w.xz;
        vec2 d1=texture2D(det,p*.058+vec2(t*.020,t*.013)).rg-.5, d2=texture2D(det,p*.171+vec2(-t*.041,t*.030)).rg-.5, d3=texture2D(det,p*.0131-vec2(t*.004,0.)).rg-.5;
        float raf=.55+.9*texture2D(ruido,p*.0042+t*.002).r; // rachas de viento
        vec2 dd=(d1*.55+d2*.42*exp(-D*.022)+d3*.5)*raf*(.55+.45*min(pic,2.));
        vec3 N=normalize(vec3(-pn.x-dd.x,1.,-pn.y-dd.y));
        float nv=max(dot(N,V),.0), F=.02+.98*pow(1.-nv,5.); F=min(F,.62);
        vec3 R=reflect(-V,N); R.y=abs(R.y);
        vec3 vn=(viewMatrix*vec4(N.x,0.,N.z,0.)).xyz; vec4 pr4=mRef*vec4(w.x,hRef,w.z,1.); vec2 q=pr4.xy/max(pr4.w,.01)*.5+.5+vn.xz*vec2(.20,.34)*(.3+.7*exp(-D*.015)); q=clamp(q,.002,.998);
        vec3 rf=vec3(.70,.86,.86)*mix(texture2D(refl,q).rgb,cieloBase(R),abs(w.y-hRef)>1.6?.9:.16); rf=mix(rf,vec3(dot(rf,vec3(.3,.55,.15))),.38);
        // color del cuerpo del agua según el fondo
        float pr=max(-ma.x,0.); vec3 hondo=vec3(.010,.040,.046), bajo=vec3(.085,.17,.11);
        vec3 ag=mix(bajo,hondo,1.-exp(-pr*.42)); ag=mix(ag,vec3(.34,.27,.14),exp(-pr*2.4)*.7);
        if(pisc>2.5){ float tu=texture2D(ruido,p*.007+t*.001).g; ag=mix(vec3(.018,.072,.066),vec3(.050,.128,.098),tu); } // Venecia: verde lechoso
        else if(pisc>1.5){ float tu=texture2D(ruido,p*.009+t*.0015).g; // río de selva: verde pardo, turbio
          ag=mix(vec3(.020,.050,.030),vec3(.062,.074,.030),tu); ag=mix(ag,vec3(.15,.115,.055),exp(-max(pr,0.)*1.1)*step(abs(w.y),1.6)*.8); }
        else if(pisc>.5){ // piscina: agua clara y losas en el fondo
          vec2 lo=abs(fract((p+V.xz/max(V.y,.12)*-1.6+dd*2.)/26.)-.5); float ju=smoothstep(.485,.497,max(lo.x,lo.y));
          #ifdef CANAL
          ag=(pisc>1.2?vec3(.022,.250,.300):vec3(.030,.150,.185))*(.85+.3*texture2D(ruido,p*.03).g);
          #else
          ag=(pisc>1.2?vec3(.020,.190,.255):vec3(.022,.098,.150))*(.8+.4*texture2D(ruido,p*.012).g)*(1.-.45*ju*exp(-D*.012));
          #endif
        }
        // dispersión bajo la superficie: la luz entra por detrás de la cresta y sale verde hacia el ojo
        float cr=clamp(pn.w*.55+.35,0.,1.), con=pow(max(dot(-V,normalize(sol+N*.35)),0.),3.), fina=clamp(length(pn.xy)*1.5,0.,1.)*cr;
        ag+=vec3(.008,.080,.058)*cr*cr*.45+vec3(.03,.36,.23)*(con*fina*1.1+.10*cr*cr*pow(max(dot(-V,normalize(vec3(sol.x,0.,sol.z))),0.),2.));
        ag*=.72+.5*max(dot(N,sol),0.);
        // sombra de la moto
        float so=0., LL=texture2D(luzm,(p-(${TMIN.toFixed(1)}))/${TLADO.toFixed(1)}).r;
        if(hSom>0.){ vec4 q4=mSom*vec4(w,1.); vec2 b2=abs(q4.xy-.5); if(max(b2.x,b2.y)<.48){ float ra=.006+.0035*sombra.w, gi=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283; vec2 g1=vec2(cos(gi),sin(gi))*ra, g2=vec2(-g1.y,g1.x)*.6; // penumbra: más ancha cuanto más alta va la moto
          vec4 k=vec4(D4(smap,q4.xy+g1),D4(smap,q4.xy-g1),D4(smap,q4.xy+g2),D4(smap,q4.xy-g2)); so=dot(step(k,vec4(q4.z-.004)),vec4(.25))*clamp(1.-sombra.w*.07,.25,1.)*.72*smoothstep(.48,.40,max(b2.x,b2.y)); } }
        so=max(so,(1.-LL)*.75); vec2 h=p-sombra.xy; float ca=cos(sombra.z), sa=sin(sombra.z); h=vec2(h.x*ca-h.y*sa,h.x*sa+h.y*ca)/vec2(.95+sombra.w*.1,1.9+sombra.w*.1); so=max(so,(1.-smoothstep(.35,1.1,length(h)))*clamp(1.-sombra.w*.5,0.,1.)*.6); // contacto bajo el casco
        vec3 c=mix(ag,rf,F);
        vec3 H=normalize(V+sol); float es=pow(max(dot(N,H),0.),420.)*3.2+pow(max(dot(N,H),0.),60.)*.12; es*=1.-so; c+=vec3(1.3,1.22,1.05)*es;
        c*=1.-so*(.4+.4*(1.-F));
        // espuma: estelas, orilla y crestas rotas
        vec2 fp=p*.21+d1*.12; float dib=texture2D(det,fp).b*.62+texture2D(det,p*.083+.37).b*.38, gr=texture2D(ruido,p*.33).a;
        float e=texture2D(esp,p/${LADO.toFixed(1)}).r*pn.z;
        float on=sin(t*.85+ma.x*3.4+texture2D(ruido,p*.02).r*7.)*.5+.5; float ori=smoothstep(-1.05,-.05,ma.x+(dib-.5)*.5+on*.32);
        float cre=smoothstep(.75,1.7,pn.w+length(pn.xy)*1.1+(texture2D(ruido,p*.027+t*.004).b-.5)*1.5)*(.24+.2*smoothstep(.45,.8,texture2D(ruido,p*.09).g))*min(pic,1.3);
        float man=smoothstep(.50,.78,texture2D(ruido,p*vec2(.017,.026)+t*.002).g*.6+texture2D(ruido,p*.061).b*.4)*(.30+.40*min(pic,1.4))*clamp(1.2-D*.004,.2,1.); // jirones de espuma sueltos
        #ifdef CANAL
        float pe=length(vf); if(pe>.004){ vec2 fd=vf/pe; float la=dot(p,vec2(-fd.y,fd.x)), lo=dot(p,fd)-t*(5.+pe*70.); // agua que corre por el tobogán: hebras de espuma
          man+=smoothstep(.004,.07,pe)*(smoothstep(.46,.70,texture2D(ruido,vec2(la*.075,lo*.011)).r*.55+texture2D(ruido,vec2(la*.21+.4,lo*.024)).g*.45)*.95+.12); }
        #endif
        float m=clamp(e*1.5+ori*.8+cre+man,0.,1.15); float gra=texture2D(det,p*.62+d2*.1).b*.5+texture2D(ruido,p*1.1).g*.5; float f=smoothstep(.80-m*.82,1.22-m*.72,dib*.60+gr*.28+gra*.2)*smoothstep(0.02,.2,m);
        vec3 ec=vec3(.86,.9,.93)*(.5+.62*max(dot(N,sol),0.))*(.66+.32*gr+.34*gra); c=mix(c,ec,min(f,1.)*.9);
        c=mix(c,ag*1.5+vec3(.03,.075,.075),smoothstep(.05,.7,e)*(1.-f)*.45); // agua batida
        gl_FragColor=vec4(niebla(c,-V,D),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    const mat = haz(false); this.matC = haz(true);
    // malla fina cerca y cada vez más ancha hacia el horizonte
    const eje = [0]; let paso = .75; while (eje[eje.length - 1] < 1100) { if (eje.length > 44) paso *= 1.17; eje.push(eje[eje.length - 1] + paso); }
    const X = [...eje.slice(1).reverse().map(v => -v), ...eje], n = X.length, pos = new Float32Array(n * n * 3), ix = new Uint32Array((n - 1) * (n - 1) * 6);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { pos[(j * n + i) * 3] = X[i]; pos[(j * n + i) * 3 + 2] = X[j]; }
    let q = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], q); q += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.malla = new THREE.Mesh(g, mat); this.malla.frustumCulled = false; this.malla.renderOrder = 1.5; escena.add(this.malla);
  }
  // agua de los canales elevados del circuito puesto. tipo: 0 mar, 1 piscina, 2 río, 3 Venecia
  canales(grupo, l, tipo = 0) { for (const m of this.canal) m.removeFromParent(); this.canal = l.map(g => { const m = new THREE.Mesh(g, this.matC); m.renderOrder = 1; grupo.add(m); return m; }); this.u.pisc.value = tipo; this.u.hum.value = tipo === 2 ? 1 : 0; }
  sella(x, z, r, f) { if (this.sellos.length < 200) this.sellos.push([x, z, r, f]); }

  actualiza(x, z, pic) {
    const u = this.u, e = this.estelas;
    for (let i = 0; i < u.olas.value.length; i++) u.olas.value[i].set(olas[i * 4], olas[i * 4 + 1], olas[i * 4 + 2], olas[i * 4 + 3]);
    u.cen.value.set(Math.round(x / 1.5) * 1.5, Math.round(z / 1.5) * 1.5); u.vc.value.set(e.ci * CELDA, e.cj * CELDA); u.pic.value = pic;
    for (let q = 0; q < N * N; q++) this.de[q * 2] = mf(e.h[q]); this.te.needsUpdate = true;
    // ---- espuma ----
    const r = this.r, f = this.fe, S = 512 / LADO, ac = r.autoClear; r.autoClear = false; r.setRenderTarget(f);
    const cx = Math.round(x * S), cz = Math.round(z * S), m = v => ((v % 512) + 512) % 512;
    if (!this.fc || Math.abs(cx - this.fc[0]) > 250 || Math.abs(cz - this.fc[1]) > 250) { r.setClearColor(0, 1); r.clear(); this.fc = [cx, cz]; }
    const tira = (a, b, ejeX) => { // borra la franja que entra nueva
      if (a === b) return; const d = b > a ? 1 : -1, n = Math.abs(b - a); let p = m(d > 0 ? a + 256 : b - 256), queda = n; r.setClearColor(0, 1);
      while (queda > 0) { const w = Math.min(queda, 512 - p); f.scissorTest = true; ejeX ? f.scissor.set(p, 0, w, 512) : f.scissor.set(0, p, 512, w); r.setRenderTarget(f); r.clear(); queda -= w; p = 0; } f.scissorTest = false; f.scissor.set(0, 0, 512, 512); r.setRenderTarget(f);
    };
    tira(this.fc[0], cx, true); tira(this.fc[1], cz, false); this.fc = [cx, cz];
    if (this.tick++ % 2 === 0) r.render(this.eB, this.camF);
    let n = 0; const a = this.as.array, pon = () => { if (!n) return; this.as.needsUpdate = true; this.gs.instanceCount = n; r.render(this.eS, this.camF); n = 0; };
    for (const [sx, sz, ra, fu] of this.sellos) {
      const X = ((sx % LADO) + LADO) % LADO, Z = ((sz % LADO) + LADO) % LADO;
      for (const ox of [0, X < ra ? LADO : X > LADO - ra ? -LADO : null]) for (const oz of [0, Z < ra ? LADO : Z > LADO - ra ? -LADO : null]) { if (ox === null || oz === null) continue; if (n >= this.MX) pon(); a.set([X + ox, Z + oz, ra, fu], n * 4); n++; }
    }
    pon(); this.sellos.length = 0; r.setRenderTarget(null); r.autoClear = ac;
  }
  // reflejo plano a baja resolución
  refleja(cam, ocultos) { ocultos = [...ocultos, ...this.canal]; const h = this.u.hRef.value;
    const c = this.cam; c.copy(cam, false); cam.updateMatrixWorld();
    c.position.set(cam.position.x, 2 * h - cam.position.y, cam.position.z);
    const d = new THREE.Vector3(); cam.getWorldDirection(d); d.y *= -1; const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); up.y *= -1; up.negate(); // misma imagen, del revés
    c.up.copy(up); c.lookAt(c.position.x + d.x, c.position.y + d.y, c.position.z + d.z); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    // recorta todo lo que está bajo el agua (plano cercano oblicuo)
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), .15 - h).applyMatrix4(c.matrixWorldInverse), P = c.projectionMatrix.elements, cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.u.mRef.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); // cada punto busca su reflejo con la cámara que lo dibujó
    const v = ocultos.map(o => o.visible); this.malla.visible = false; ocultos.forEach(o => { o.visible = false; });
    this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.escena, c); this.r.setRenderTarget(null);
    this.malla.visible = true; ocultos.forEach((o, i) => { o.visible = v[i]; });
  }
}
