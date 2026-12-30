// Salpicaduras: partículas que vuelan solas en la GPU.
import * as THREE from 'three';
const MX = 1100;
export class Agua {
  constructor(escena, U) {
    const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(MX * 3), 3); this.v = new THREE.BufferAttribute(new Float32Array(MX * 3), 3); this.d = new THREE.BufferAttribute(new Float32Array(MX * 4).fill(-99), 4); // nace, vida, tamaño, opacidad
    for (const [k, a] of [['position', this.p], ['v', this.v], ['d', this.d]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    this.i = 0; this.u = { t: { value: 0 }, px: { value: 600 }, sol: U.sol, ruido: U.ruido };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec3 v; attribute vec4 d; uniform float t,px; varying float a,r,go,lu; uniform vec3 sol; void main(){ go=step(d.z,.2); float e=t-d.x, k=e/d.y; if(k<0.||k>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; a=0.; return; }
        float f=(1.-exp(-e*1.1))/1.1; vec3 p=position+v*f-vec3(0.,4.2*e*e,0.); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(px*d.z*(.45+k*1.5)/-q.z,190.); a=d.w*(1.-k)*(1.-k)*smoothstep(0.,.06,k)*smoothstep(.6,2.2,-q.z); r=fract(d.x*37.)*6.28; if(go>.5) a=d.w*smoothstep(1.,.7,k); lu=pow(max(dot(normalize(p-cameraPosition),sol),0.),6.); }`,
      fragmentShader: `uniform sampler2D ruido; varying float a,r,go,lu; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; if(d>1.) discard; if(go>.5){ gl_FragColor=vec4(vec3(.75,.88,.95)+vec3(1.6,1.45,1.2)*(lu+.35*step(length(c-vec2(-.12,-.14)),.16)),a*smoothstep(1.,.5,d)); return; } vec2 q=vec2(c.x*cos(r)-c.y*sin(r),c.x*sin(r)+c.y*cos(r)); float n=texture2D(ruido,q*.5+r).a; float al=a*smoothstep(1.,.15,d)*smoothstep(.22,.66,n+.34*(1.-d)); gl_FragColor=vec4(vec3(.93,.95,.97)*(.86-.34*c.y)+vec3(1.1,.98,.78)*lu*(1.-.5*n),al); // arriba iluminado, abajo en sombra, y encendido a contraluz
        #include <colorspace_fragment>
      }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 5; escena.add(this.m);
  }
  lanza(x, y, z, vx, vy, vz, vida, tam, op) { const i = this.i; this.i = (i + 1) % MX; this.p.setXYZ(i, x, y, z); this.v.setXYZ(i, vx, vy, vz); this.d.setXYZW(i, this.u.t.value, vida, tam, op); this.sucio = true; }
  actualiza(t, px) { this.u.t.value = t; this.u.px.value = px; if (this.sucio) { this.p.needsUpdate = this.v.needsUpdate = this.d.needsUpdate = true; this.sucio = false; } }
  // salpicaduras de una moto en marcha
  // chorros del flyboard al dar en el agua, y ala de la tabla cortándola
  chorro(m, dt, sella, alto) {
    const h = m.agua(m.x, m.z), sy = Math.sin(m.yaw), cy = Math.cos(m.yaw), v = m.vf || 0, R = () => Math.random() - .5; if (m.y + alto - h > 2.6) return; this.rc = (this.rc || 0) + dt * 70;
    while (this.rc > 1) { this.rc--; const l = Math.random() < .5 ? .3 : -.3, x = m.x - cy * l - sy * .45 + R() * .25, z = m.z + sy * l - cy * .45 + R() * .25, a = Math.random() * 6.283, f = 1.4 + Math.random() * 1.8; this.lanza(x, h + .1, z, Math.cos(a) * f + sy * v * .35, 1.2 + Math.random() * 2, Math.sin(a) * f + cy * v * .35, .4 + Math.random() * .35, .22 + Math.random() * .22, .7); }
    sella(m.x - sy * .5, m.z - cy * .5, 1.1, .05);
  }
  moto(m, dt, sella) {
    const sy = Math.sin(m.yaw), cy = Math.cos(m.yaw), v = m.vf || 0, R = () => Math.random() - .5, toca = !m.enAire && !m.enRampa, u = Math.min(1, Math.max(0, v / 30)); this.res = (this.res || 0) + dt * (toca ? u * 250 : 0);
    const en = (lx, lz, y = .1) => [m.x - cy * lx + sy * lz, m.y + y, m.z + sy * lx + cy * lz];
    if (toca && v > 2) {
      // chorro de popa, costados y espuma en el agua
      while (this.res > 1) { this.res--; const q = Math.random();
        if (q < .42) { const [x, y, z] = en(R() * .3, -1.7, .18), a = v * .5; this.lanza(x, y, z, sy * a + R() * 1.6, 2.6 + u * 3.4 * m.gas + R() * 1.8, cy * a + R() * 1.6, .75 + Math.random() * .4, .36 + u * .36, .8 * (.35 + .65 * m.gas)); }
        else { const l = Math.random() < .5 - m.dir * .42 * (.4 + m.lean) ? 1 : -1, f = l * m.dir < 0 ? 1 + m.lean * 2.1 : 1, [x, y, z] = en(l * .5, .75 - Math.random() * 1.6, .12), a = v * .55, s = (1.8 + u * 2.4) * f; this.lanza(x, y, z, sy * a - cy * l * s + R(), 1.2 + u * 1.6 * f + Math.random(), cy * a + sy * l * s + R(), .5 + Math.random() * .35 * f, .26 + .2 * f, .75 * Math.min(1.3, f)); } }
      const n = Math.max(1, Math.ceil(v * dt / .5)); for (let i = 0; i < n; i++) { const d = v * dt * i / n; let [x, , z] = en(R() * .5, -1.5 - d); sella(x, z, .85 + u * .55, (.045 + .06 * u) * (.5 + Math.random())); for (const l of [-1, 1]) { [x, , z] = en(l * (1.05 + Math.random() * .3), -.4 - d); sella(x, z, .6 + m.lean * .6 * (l * m.dir < 0 ? 1.4 : .4), .085 * u * (1 + m.lean * 1.6)); } }
    }
    if (toca && v > 7) { const c = m.lean > .3 ? 5 : 2; for (let i = 0; i < c; i++) if (Math.random() < dt * 60 * .55) { const l = m.lean > .3 ? (m.dir > 0 ? -1 : 1) : Math.random() < .5 ? 1 : -1, [x, y, z] = en(l * .6, Math.random() * 1.4 - .8, .15), a = v * .6, s = 2 + Math.random() * 4 * (1 + m.lean); this.lanza(x, y, z, sy * a - cy * l * s, 2 + Math.random() * 3.4, cy * a + sy * l * s, .5 + Math.random() * .5, .035 + Math.random() * .045, .9); } }
    if (toca && m.golpeN > 1.6 && v > 8) { const n = Math.min(9, m.golpeN * 1.1); for (let i = 0; i < n; i++) { const l = R() * 2, [x, y, z] = en(l * .6, 1 + R() * .6); this.lanza(x, y, z, sy * v * .7 - cy * l * 5, 1.5 + Math.random() * 2.6, cy * v * .7 + sy * l * 5, .55, .4, .5); } }
  }
  // la moto se clava: cortina a los lados y espuma que tapa el casco
  zambulle(m, f, sella) { const sy = Math.sin(m.yaw), cy = Math.cos(m.yaw), n = 70 + 90 * f | 0; for (let i = 0; i < n; i++) { const l = i & 1 ? 1 : -1, d = Math.random() * 2.6 - 1.1, s = 1.6 + Math.random() * 4.2 * f, a = m.vel * (.55 + Math.random() * .4), x = m.x - cy * l * .5 + sy * d, z = m.z + sy * l * .5 + cy * d; this.lanza(x, Math.max(m.y, m.agua(x, z)) + .1, z, sy * a - cy * l * s, 2 + Math.random() * 4.6 * f, cy * a + sy * l * s, .6 + Math.random() * .6, .6 + .35 * f, .9); } for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 6 * f; this.lanza(m.x, m.y + .4, m.z, sy * m.vel * .6 + Math.cos(a) * s, 3 + Math.random() * 6 * f, cy * m.vel * .6 + Math.sin(a) * s, .8 + Math.random() * .6, .04 + Math.random() * .06, .95); } for (let i = 0; i < 22; i++) sella(m.x + sy * (i * .5 - 1) + (Math.random() - .5) * 2.4, m.z + cy * (i * .5 - 1) + (Math.random() - .5) * 2.4, 1.1 + Math.random() * .8, .15 * f); }
  golpe(x, y, z, vx, vz, f, sella) { const n = Math.min(150, 26 + f * 11); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = .5 + Math.random(), s = 1.5 + Math.random() * (1.4 + f * .42); this.lanza(x + Math.cos(a) * r, y + .15, z + Math.sin(a) * r, vx * .45 + Math.cos(a) * s, 1.8 + Math.random() * (1.8 + f * .55), vz * .45 + Math.sin(a) * s, .7 + Math.random() * .7, .5 + f * .025, .62); } for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = Math.random() * 2.2; sella(x + Math.cos(a) * r, z + Math.sin(a) * r, 1.4 + Math.random(), .22); } }
}
