// ---- the long shadows of the trees on the land (31.12.2026, as in polya-flight; Settings -> Tree shadows) ----
// A picture of the land from above (TSH.W metres round the hero, 1024 px) in which each tree lays its own photo (IMT, 25i, the side the sun
// sees) down away from the sun. It is made anew only when the hero has gone 20 m (64 m in flight), and the shader of the land (fldC, 17b)
// reads it once a pixel: so the shadows lie exactly on the hills. Off: nothing is made and nothing is read
let TREESH = true; // the setting (26)
const TSH = {
  rt: null, sc: null, cm: null, m: null, g: null, k: "", n: 0, ms: 0,
  LEN: 2.2, // how long a shadow is, in heights of the tree (polya-flight at sunset: 2.6)
  S: [0.832, 0.554], // where the sun stands, along x and z (the light of the trees, pfMat 17c)
  uM: { value: null }, // the picture
  uC: { value: new THREE.Vector4() }, // its middle x, z, 1 / size, how dark
  uE: { value: new THREE.Vector4() }, // the eye x, z; the shadows fade out from .. to metres from it
};
function setTreeSh(v, sync) {
  TREESH = v;
  setSave();
  sync();
}
function tshInit() {
  TSH.rt = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, stencilBuffer: false });
  TSH.rt.texture.anisotropy = Math.min(2, ren.capabilities.getMaxAnisotropy()); // (1: from a low eye the shadows were washed out; 8 cost twice as much)
  TSH.uM.value = TSH.rt.texture;
  const g = (TSH.g = new THREE.InstancedBufferGeometry()),
    a = new THREE.InstancedBufferAttribute(new Float32Array(4096 * 4), 4);
  a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  g.setAttribute("tr", a); // x, z from the middle, size of the photo, its number
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const K = IMT, // (its first 128 pictures: from 2 degrees up)
    P = K.W / K.T,
    // the photo taken from the sun's side
    q = ((Math.round((Math.atan2(TSH.S[0], TSH.S[1]) * K.N) / (2 * Math.PI)) % K.N) + K.N) % K.N;
  TSH.m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { map: { value: K.rt.texture }, uW: { value: 1 }, uD: { value: new THREE.Vector2(...TSH.S) } },
      vertexShader: `attribute vec4 tr;uniform float uW;uniform vec2 uD;varying vec2 vT;
void main(){float n=tr.w+${q}.;vT=(vec2(mod(n,${P}.),floor(n/${P}.))+vec2(position.x+.5,position.y))/vec2(${P}.,${K.H / K.T}.);
vec2 p=tr.xy+vec2(uD.y,-uD.x)*position.x*tr.z-uD*max(0.,position.y-${K.bs})*tr.z*${TSH.LEN.toFixed(2)};
gl_Position=vec4(p*2./uW,0.,1.);}`,
      fragmentShader: `uniform sampler2D map;varying vec2 vT;void main(){gl_FragColor=vec4(smoothstep(.1,.5,texture2D(map,vT).a));}`,
      depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, // (where two shadows meet it gets no darker)
    }),
  );
  TSH.m.frustumCulled = false;
  TSH.sc = new THREE.Scene();
  TSH.sc.add(TSH.m);
  TSH.cm = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
// all trees of the fields and parks in the square of 2R round x, z: f(x, z, kind, size, turn)
function treesRound(x, z, R, f) {
  const S = FLD.S,
    J = FLD.J + 1;
  for (let i = Math.floor((x - R - J) / S); i <= Math.floor((x + R + J) / S); i++)
    for (let j = Math.floor((z - R - J) / S); j <= Math.floor((z + R + J) / S); j++) for (const t of fldRows(i, j)) if (Math.abs(t[0] - x) < R && Math.abs(t[1] - z) < R) f(t[0], t[1], t[2], t[3], t[4]);
  if (PKF.l) for (const t of PKF.l) if (Math.abs(t[0] - x) < R && Math.abs(t[1] - z) < R) f(t[0], t[1], t[2], t[3], t[4]);
}
// each frame before the drawing
function tshUpd() {
  const U = TSH.uC.value,
    on = TREESH && !QLOW && IMT.rt && IMT.n && cam.position.y > -100;
  if (!on) {
    U.w = 0;
    return;
  }
  if (!TSH.rt) tshInit();
  U.w = 0.95 * Math.min(1, sun.intensity / 0.8) * (1 - 0.6 * (ENV.rain || 0));
  TSH.uE.value.set(cam.position.x, cam.position.z, FLYING ? 300 : 95, FLYING ? 440 : 135);
  const W = FLYING ? 1024 : 320,
    st = W / 16,
    cx = Math.round(pl.position.x / st) * st,
    cz = Math.round(pl.position.z / st) * st;
  // a tree cut down has no shadow any more
  let cut = "";
  if (!FLYING) for (const n of nodes) if (n.tb && n.t > 0 && Math.abs(n.x - cx) < W && Math.abs(n.z - cz) < W) cut += n.x.toFixed(0) + "," + n.z.toFixed(0) + ";";
  const k = [W, cx, cz, PKF.x, PKF.z, !!PKF.l].join() + cut;
  if (k === TSH.k) return;
  TSH.k = k;
  const t0 = performance.now(),
    a = TSH.g.attributes.tr,
    A = a.array;
  let n = 0;
  treesRound(cx, cz, W / 2 + 60, (x, z, nm, s, q) => {
    const e = IMT.e.get(nm + q);
    if (!e || n >= 4096 || (cut && cut.includes(x.toFixed(0) + "," + z.toFixed(0) + ";"))) return;
    A.set([x - cx, z - cz, e.kx * treeW(nm) * s, e.first], 4 * n++);
  });
  a.updateRange.count = n * 4;
  a.needsUpdate = true;
  TSH.g.instanceCount = n;
  TSH.n = n;
  TSH.m.material.uniforms.uW.value = W;
  U.x = cx;
  U.y = cz;
  U.z = 1 / W;
  const rt0 = ren.getRenderTarget(),
    ac = ren.autoClear,
    cc = ren.getClearColor(new THREE.Color()).clone(),
    ca = ren.getClearAlpha();
  ren.setClearColor(0, 0);
  ren.autoClear = true;
  ren.setRenderTarget(TSH.rt);
  ren.render(TSH.sc, TSH.cm);
  ren.setRenderTarget(rt0);
  ren.autoClear = ac;
  ren.setClearColor(cc, ca);
  TSH.ms = performance.now() - t0;
}
