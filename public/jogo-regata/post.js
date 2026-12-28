// Acabamento da imagem: brilho do sol (bloom), curva de cor e vinheta suave, com anti-serrilhado.
import * as THREE from 'three';
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function makePost(renderer) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false }, main = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
  const mips = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(8, 8, o)), ups = Array.from({ length: 4 }, () => new THREE.WebGLRenderTarget(8, 8, o));
  const S = new THREE.Scene(), C = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; S.add(q);
  const mk = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + fragmentShader, depthTest: false, depthWrite: false });
  const down = mk({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float first; vec3 g(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; c=min(c,vec3(12.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.05,2.2,l); } return c; }
    void main(){ gl_FragColor=vec4((g(vec2(0.))*4.+g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*.125,1.); }`);
  const up = mk({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?1.:-1.,(i%2)==0?1.:-1.); c+=texture2D(t,vUv+o*px).rgb*2.; } gl_FragColor=vec4(c/12.+texture2D(b,vUv).rgb,1.); }`);
  const fin = mk({ t: { value: main.texture }, b: { value: null } }, `uniform sampler2D t,b;
    void main(){ vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*.10; vec2 q=vUv-.5; c*=1.-dot(q,q)*.34;
      float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.10),0.); c*=mix(vec3(.955,.985,1.06),vec3(1.03,1.,.965),smoothstep(.03,.75,l));   // sombras frias, luzes quentes
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  const pass = (m, to) => { q.material = m; renderer.setRenderTarget(to); renderer.render(S, C); }, sz = new THREE.Vector2();
  return {
    target: main,
    render(scene, camera) {
      renderer.getDrawingBufferSize(sz);
      if (main.width !== sz.x || main.height !== sz.y) { main.setSize(sz.x, sz.y); mips.forEach((m, i) => m.setSize(Math.max(2, sz.x >> (i + 1)), Math.max(2, sz.y >> (i + 1)))); ups.forEach((m, i) => m.setSize(mips[i].width, mips[i].height)); }
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      let src = main; mips.forEach((m, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; pass(down, m); src = m; });
      for (let i = 3; i >= 0; i--) { up.uniforms.t.value = src.texture; up.uniforms.b.value = mips[i].texture; up.uniforms.px.value.set(1 / src.width, 1 / src.height); pass(up, ups[i]); src = ups[i]; }
      fin.uniforms.b.value = src.texture; pass(fin, null);
    },
  };
}
