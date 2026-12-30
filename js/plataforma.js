// Plataforma flotante del garaje: disco brillante que refleja la nave con el mismo reflejo del agua.
import * as THREE from 'three';
export function hazPlataforma(u) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x0c3a4d, roughness: .35 });
  m.onBeforeCompile = s => { s.uniforms.refl = u.refl; s.uniforms.mRef = u.mRef; s.vertexShader = 'varying vec3 vM; varying vec2 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvM=(modelMatrix*vec4(transformed,1.)).xyz; vP=position.xz;');
    s.fragmentShader = 'varying vec3 vM; varying vec2 vP; uniform sampler2D refl; uniform mat4 mRef;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      float R=length(vP), f=fwidth(R)+1e-4, ar=smoothstep(f,-f,abs(R-2.02)-.035), a=atan(vP.y,vP.x), ma=smoothstep(f,-f,abs(R-1.80)-.05)*step(.5,fract(a*9.549));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*smoothstep(.4,2.,R)),vec3(.10,.85,.78),max(ar,ma*.55));`).replace('#include <opaque_fragment>', `
      vec4 q=mRef*vec4(vM,1.); vec2 c=q.xy/max(q.w,.01)*.5+.5; vec3 rf=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.5:.5,i==0||i==2?-.5:.5)*vec2(.005,.009); rf+=texture2D(refl,clamp(c+o,.002,.998)).rgb*.25; } float fr=.30+.45*pow(1.-max(dot(normalize(vViewPosition),normalize(vNormal)),0.),3.);
      outgoingLight=mix(outgoingLight,rf,fr*(1.-max(ar,ma)*.7));
      #include <opaque_fragment>`); };
  const tapa = new THREE.Mesh(new THREE.CircleGeometry(2.2, 72).rotateX(-Math.PI / 2), m), canto = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.1, .62, 72, 1, true).translate(0, -.31, 0), new THREE.MeshStandardMaterial({ color: 0xf1eee7, roughness: .6 })), goma = new THREE.Mesh(new THREE.TorusGeometry(2.2, .055, 8, 72).rotateX(Math.PI / 2).translate(0, -.05, 0), new THREE.MeshStandardMaterial({ color: 0xff5a2b, roughness: .5 }));
  tapa.receiveShadow = true; g.add(tapa, canto, goma); g.visible = false; return g;
}
