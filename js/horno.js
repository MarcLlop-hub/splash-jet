// Lo caro se calcula una vez al cargar: cielo HDR, mapas de superficie y luz del terreno.
import * as THREE from 'three';
import { azar } from './circuito.js';

// ---- mapas de superficie, sin costura, a partir de ruido de Perlin por octavas ----
// sup: RG = normal, B = rugosidad, A = oclusión (terreno, rocas). nor + orm: los mismos datos como los pide MeshStandardMaterial.
export function mapasSuperficie() {
  const n = 256, R = azar(77), alt = new Float32Array(n * n);
  for (let p = 8, a = 1; p <= 128; p *= 2, a *= .56) {
    const gr = Array.from({ length: p * p }, () => { const t = R() * 6.283; return [Math.cos(t), Math.sin(t)]; });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i * p / n, v = j * p / n, x = u | 0, y = v | 0, s = u - x, t = v - y, f = q => q * q * q * (q * (q * 6 - 15) + 10), S = f(s), Q = f(t);
      const g = (a, b) => { const q = gr[((y + b) % p) * p + (x + a) % p]; return q[0] * (s - a) + q[1] * (t - b); };
      const h = (g(0, 0) * (1 - S) + g(1, 0) * S) * (1 - Q) + (g(0, 1) * (1 - S) + g(1, 1) * S) * Q; alt[j * n + i] += a * (p < 40 ? h : Math.abs(h) * 1.3 - .3); // arriba suave, abajo en crestas
    }
  }
  const H = (i, j) => alt[((j + n) % n) * n + (i + n) % n], sup = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4), orm = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = (j * n + i) * 4, h = H(i, j), dx = (H(i - 1, j) - H(i + 1, j)) * 2.6, dy = (H(i, j - 1) - H(i, j + 1)) * 2.6, l = 1 / Math.hypot(dx, dy, 1);
    let m = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [9, 9], [-9, 9], [9, -9], [-9, -9]]) m += Math.max(0, H(i + a, j + b) - h); // hueco rodeado de alto = tapado
    const ao = Math.max(0, 1 - m * .42), ru = Math.min(1, Math.max(0, .62 - h * .55)), N = [dx * l, dy * l, l].map(v => 127.5 + 127.5 * v);
    sup.set([N[0], N[1], ru * 255, ao * 255], q); nor.set([N[0], N[1], N[2], 255], q); orm.set([ao * 255, (.45 + .55 * ru) * 255, 0, 255], q);
  }
  return [sup, nor, orm].map(d => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
}

// ---- cielo HDR: nubes con luz marchada hacia el sol, guardadas en media precisión ----
// u = rumbo, v = raíz de la altura (más detalle cerca del horizonte)
export function horneaCielo(r, U, GLSL_CIELO) {
  const rt = new THREE.WebGLRenderTarget(3072, 640, { type: THREE.HalfFloatType, depthBuffer: false }); rt.texture.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { sol: U.sol, ruido: U.ruido },
    vertexShader: `varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `precision highp float; varying vec2 u; uniform sampler2D ruido; ${GLSL_CIELO}
    float nube(vec2 p){ vec2 q=p+(texture2D(ruido,p*1.7).rg-.5)*.055; float n=texture2D(ruido,q).r*.52+texture2D(ruido,q*2.3+.3).g*.25+texture2D(ruido,q*5.1+.7).b*.13+texture2D(ruido,q*11.3).r*.066+texture2D(ruido,q*23.).g*.034; return n; }
    void main(){ float el=u.y*u.y*1.5708, az=u.x*6.28318; vec3 v=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)); vec3 c=cieloBase(v); float mu=max(dot(v,sol),0.);
      vec2 p=v.xz/(v.y+.13)*.115; float d=smoothstep(.535,.70,nube(p))*smoothstep(.025,.13,v.y);
      if(d>.001){ vec2 pa=(sol.xz/(sol.y+.13)-v.xz/(v.y+.13))*.115; pa=normalize(pa+1e-5)*.011; float o=0.; for(int i=1;i<=6;i++) o+=smoothstep(.535,.74,nube(p+pa*float(i)));
        float luz=exp(-o*.42), polvo=1.-exp(-d*3.); // la cara al sol brilla, la barriga queda en sombra
        vec3 nub=mix(vec3(.50,.60,.80),vec3(1.75,1.66,1.52),luz*(.55+.45*polvo))+vec3(1.5,1.3,.95)*pow(mu,14.)*(1.-d*.6)*1.4; // borde encendido
        c=mix(c,nub,d*.95); }
      float ci=smoothstep(.52,.82,texture2D(ruido,p*vec2(.5,2.2)+.4).g*.7+texture2D(ruido,p*vec2(2.,9.)).b*.3)*smoothstep(.12,.4,v.y); c=mix(c,vec3(1.1,1.18,1.3),ci*.28*(1.-d)); // cirros
      float A=az>3.14159?az-6.28318:az; float azz=A/6.28318, tie=smoothstep(.15,.34,abs(azz));
      for(int i=0;i<2;i++){ float f=float(i); float h=(texture2D(ruido,vec2(azz*(1.+f)+.2*f,.31+f*.3)).g*.12+texture2D(ruido,vec2(azz*6.,.7+f*.1)).r*.022-.012-f*.022)*tie; float k=smoothstep(h+.0015,h-.0015,v.y); vec3 mc=mix(cieloBase(vec3(v.x,.02,v.z)),vec3(.17,.26,.34),.42+.2*f); c=mix(c,mc,k*step(.001,h)); }
      gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false;
  const e = new THREE.Scene(); e.add(m); r.setRenderTarget(rt); r.render(e, new THREE.Camera()); r.setRenderTarget(null); m.geometry.dispose(); m.material.dispose(); return rt.texture;
}
