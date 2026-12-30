// Pasada final: luz volumétrica, resplandor, desenfoque de movimiento, gotas en la lente y color.
import * as THREE from 'three';
const VS = `varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const HF = { type: THREE.HalfFloatType, depthBuffer: false };
export class Post {
  constructor(r, U) {
    this.r = r; this.niv = -1; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.a = new THREE.WebGLRenderTarget(4, 4, HF); this.b = new THREE.WebGLRenderTarget(4, 4, HF); this.h = new THREE.WebGLRenderTarget(4, 4, HF);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.esc = new THREE.Scene(); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.esc.add(this.q); this.cam = new THREE.Camera(); this.sol = U.sol.value; this.v = new THREE.Vector3();
    const M = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 u;\n' + fs, depthTest: false, depthWrite: false });
    this.mBri = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u-px*vec2(1.,-1.)).rgb)*.25; c=min(c,vec3(12.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.05,2.2,l),1.); }`);
    this.mDif = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb*.227+(texture2D(t,u+px*1.385).rgb+texture2D(t,u-px*1.385).rgb)*.316+(texture2D(t,u+px*3.231).rgb+texture2D(t,u-px*3.231).rgb)*.0703,1.); }`);
    // haces de luz: cada punto suma lo brillante que hay de camino al sol
    this.mHaz = M({ t: { value: null }, s: { value: new THREE.Vector2() }, lar: { value: .8 } }, `uniform sampler2D t; uniform vec2 s; uniform float lar; void main(){ vec2 d=(s-u)*lar/8.; vec3 c=vec3(0.); float w=1.; vec2 p=u; for(int i=0;i<8;i++){ c+=texture2D(t,p).rgb*w; w*=.88; p+=d; } gl_FragColor=vec4(c/5.2,1.); }`);
    this.mFin = M({ t: { value: null }, res: { value: null }, haz: { value: null }, ruido: U.ruido, kHaz: { value: 0 }, kRes: { value: 0 }, vel: { value: 0 }, gira: { value: 0 }, foco: { value: new THREE.Vector2(.5, .6) }, moto: { value: new THREE.Vector3(.5, .4, .1) }, asp: { value: 2 }, gota: { value: 0 }, seg: { value: 0 }, expo: { value: .9 }, px: { value: new THREE.Vector2() }, nit: { value: .4 } }, `
      uniform sampler2D t,res,haz,ruido; uniform float kHaz,kRes,vel,gira,asp,gota,seg,expo; uniform vec2 foco,px; uniform float nit; uniform vec3 moto;
      vec3 co(vec2 p){ vec3 c=texture2D(t,p).rgb; return c/(1.+max(c.r,max(c.g,c.b))); } /* comprimido, para que los brillos no dejen cerco */
      vec3 aces(vec3 c){ c*=expo/.6; c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
      float az(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec2 p=u; float gr=az(gl_FragCoord.xy);
        if(gota>.01){ vec2 ce=vec2(asp,1.)*9., g=p*ce+vec2(0.,seg*.5), id=floor(g), f=fract(g)-.5; vec4 a=texture2D(ruido,(id+.5)*.137); f-=(a.rg-.5)*.7; float ra=.10+.26*a.b, l=length(f*vec2(1.,.8)); p-=f/ce*1.5*smoothstep(ra,ra*.35,l)*step(1.-gota*.55,a.a); /* gotas redondas sueltas que hacen de lupa */ }
        vec3 c=co(p), n1=co(p+vec2(0.,px.y)), n2=co(p-vec2(0.,px.y)), n3=co(p+vec2(px.x,0.)), n4=co(p-vec2(px.x,0.)), mi=min(c,min(min(n1,n2),min(n3,n4))), ma=max(c,max(max(n1,n2),max(n3,n4)));
        // perfilado: realza el detalle sin pasarse de lo que hay alrededor
        c=clamp(c+(c*4.-n1-n2-n3-n4)*nit,mi-(ma-mi)*.12,ma+(ma-mi)*.12); c=max(c,0.); c=c/max(1.-max(c.r,max(c.g,c.b)),.02);
        // movimiento: el fondo se estira desde el punto de fuga; la moto se queda nítida
        vec2 d=p-foco, m=(p-moto.xy)*vec2(asp,.8); float lejos=smoothstep(moto.z*.9,moto.z*2.4,length(m)); vec2 e=(d*vel*.042*smoothstep(.12,.62,length(d*vec2(1.,1.25)))+vec2(gira,0.))*lejos;
        if(dot(e,e)>4e-6){ vec3 s=c; for(int i=0;i<3;i++) s+=min(texture2D(t,p+e*((float(i)+gr)/3.-.5)).rgb,vec3(6.)); c=s*.25; }
        if(kRes>0.) c+=texture2D(res,p).rgb*kRes; if(kHaz>.01) c+=texture2D(haz,p).rgb*vec3(1.,.93,.8)*kHaz;
        c=aces(c);
        // color: sombras verdeazuladas, luces cálidas, algo más de contraste y viveza
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.13); c+=(1.-l)*(1.-l)*vec3(-.010,.004,.012)+l*l*vec3(.022,.010,-.018); c=mix(c,c*c*(3.-2.*c),.20);
        vec2 q=u-.5; c*=1.-dot(q,q)*.34; c=max(c,0.);
        c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c+(gr-.5)/255.,1.); }`);
  }
  mide(w, h, niv, rel = 1) {
    const s = niv > 3 || niv < 1 ? 2 : 4; this.mFin.uniforms.px.value.set(1 / w, 1 / h); this.mFin.uniforms.nit.value = rel > .95 ? .22 : rel > .6 ? .42 : .55; /* cuanto más se estira la imagen, más se perfila */ if (this.rt.samples !== s) { this.rt.samples = s; this.rt.dispose(); } this.niv = niv; this.rt.setSize(w, h); const W = Math.max(8, w / 5 | 0), H = Math.max(8, h / 5 | 0);
    for (const t of [this.a, this.b, this.h]) t.setSize(W, H); this.mBri.uniforms.px.value.set(1.2 / w, 1.2 / h); this.px = [1 / W, 1 / H]; this.mFin.uniforms.asp.value = w / h;
  }
  _p(m, d) { this.q.material = m; this.r.setRenderTarget(d); this.r.render(this.esc, this.cam); }
  // o: { vel, gira, foco, moto, gota, t }
  pinta(escena, cam, o) {
    const r = this.r, F = this.mFin.uniforms; r.setRenderTarget(this.rt); r.render(escena, cam); const lujo = this.niv < 4; let haz = 0;
    r.shadowMap.needsUpdate = false;
    if (lujo) {
      this.mBri.uniforms.t.value = this.rt.texture; this._p(this.mBri, this.a);
      const v = this.v.copy(this.sol).multiplyScalar(500).add(cam.position).project(cam); if (v.z < 1) { const bo = Math.max(Math.abs(v.x), Math.abs(v.y)); haz = Math.max(0, 1 - Math.max(0, bo - .8) / .9); }
      if (haz > 0) { const u = this.mHaz.uniforms; u.s.value.set(v.x * .5 + .5, v.y * .5 + .5); u.t.value = this.a.texture; u.lar.value = .9; this._p(this.mHaz, this.b); u.t.value = this.b.texture; u.lar.value = .16; this._p(this.mHaz, this.h); }
      const D = this.mDif.uniforms; D.t.value = this.a.texture; D.px.value.set(this.px[0], 0); this._p(this.mDif, this.b); D.t.value = this.b.texture; D.px.value.set(0, this.px[1]); this._p(this.mDif, this.a);
    }
    F.t.value = this.rt.texture; F.res.value = this.a.texture; F.haz.value = this.h.texture; F.kRes.value = lujo ? .16 : 0; F.kHaz.value = haz * .8; F.vel.value = lujo ? o.vel : 0; F.gira.value = lujo ? o.gira : 0; F.foco.value.copy(o.foco); F.moto.value.copy(o.moto); F.gota.value = o.gota; F.seg.value = o.t;
    this._p(this.mFin, null);
  }
}
