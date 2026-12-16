// ---- impostors: far houses in flight ----
// Every house model is photographed once from 16 sides (lit like by day, in each way it is turned) into one big texture.
// Far away a house is a flat picture that always faces the plane and shows the side it is seen from, with its roof,
// walls and windows, instead of a grey box. A whole village is one draw call. 83 of the sheet's 96 rows are used.
const IMP = { N: 16, T: 64, W: 2048, H: 3072, rt: null, e: new Map(), n: 0, cam: { value: new THREE.Vector3() }, mat: null, sc: null, ms: 0 };
const IMPEL = 0.1; // how high the photo camera looks from (radians): the plane sees far houses from 3-11 degrees up
function impInit() {
  if (IMP.rt) return;
  IMP.rt = new THREE.WebGLRenderTarget(IMP.W, IMP.H, {
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
  });
  // the studio: the day's two lights, and a fog that does nothing (so the houses use the shader programs already made)
  const s = (IMP.sc = new THREE.Scene());
  s.add(new THREE.HemisphereLight(0xfff0f8, 0x6a4a8a, 0.95));
  const l = new THREE.DirectionalLight(0xffe2b0, 0.8);
  l.position.set(30, 50, 20);
  s.add(l);
  s.fog = new THREE.Fog(0xffffff, 1e6, 2e6);
  IMP.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 1000);
  const m = (IMP.mat = new THREE.MeshBasicMaterial({ map: IMP.rt.texture, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCam = IMP.cam;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 imp;uniform vec3 uCam;")
      .replace("#include <uv_vertex>", "")
      .replace(
        "#include <begin_vertex>",
        // imp: corner x (-0.5 / 0.5), corner y (0 / 1), size in metres, number of the house's first picture
        `vec2 iD=uCam.xz-(modelMatrix*vec4(position,1.)).xz;
float iN=mod(floor(atan(iD.x,iD.y)*${(IMP.N / (2 * Math.PI)).toFixed(6)}+.5),${IMP.N}.)+imp.w;
iD=normalize(iD);
vec3 transformed=position+vec3(iD.y*imp.x,imp.y-.08,-iD.x*imp.x)*imp.z;
float iP=${(IMP.W / IMP.T).toFixed(1)};
vUv=(vec2(mod(iN,iP),floor(iN/iP))+vec2(imp.x+.5,imp.y))/vec2(iP,${(IMP.H / IMP.T).toFixed(1)});`,
      );
    // (the empty part of a picture is black: divided out, so the edges do not darken)
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "vec4 iT=texture2D(map,vUv);diffuseColor*=vec4(iT.rgb/max(iT.a,.02),iT.a);");
  };
}
// the number of the first of a house's 16 pictures (taken now if there are none yet) and its size; null: no room or model
// v: 1 = the other colour set of the commercial buildings; ry: which way it is turned
function impShot(name, v, ry) {
  const q = ((Math.round(ry / (Math.PI / 2)) % 4) + 4) % 4,
    key = name + (v ? "+" : "") + q;
  let e = IMP.e.get(key);
  if (e) return e;
  const km = kmodels[name],
    per = IMP.W / IMP.T;
  if (!km || (IMP.n + 1) * IMP.N > per * (IMP.H / IMP.T)) return null;
  impInit();
  const t0 = performance.now(),
    m = km.clone(true);
  if (v) comVar(m, 0, 0, 1);
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m),
    s = b.getSize(new THREE.Vector3()),
    c = b.getCenter(new THREE.Vector3()),
    S = Math.max(Math.hypot(s.x, s.z), s.y * 1.06) * 1.1,
    w = new THREE.Group();
  m.position.set(m.position.x - c.x, m.position.y - b.min.y, m.position.z - c.z);
  w.add(m);
  w.rotation.y = (q * Math.PI) / 2;
  IMP.sc.add(w);
  const oc = IMP.oc;
  oc.left = -S / 2;
  oc.right = S / 2;
  oc.bottom = -0.08 * S;
  oc.top = 0.92 * S;
  oc.near = 0.01;
  oc.far = S * 8;
  oc.updateProjectionMatrix();
  // remember how the renderer was set and put it all back afterwards
  const rt0 = ren.getRenderTarget(),
    ac = ren.autoClear,
    cc = ren.getClearColor(new THREE.Color()).clone(),
    ca = ren.getClearAlpha(),
    first = IMP.n * IMP.N,
    R = IMP.rt;
  ren.setClearColor(0x000000, 0);
  ren.autoClear = false;
  R.texture.generateMipmaps = false;
  R.scissorTest = true;
  for (let i = 0; i < IMP.N; i++) {
    const k = first + i,
      a = (i / IMP.N) * 2 * Math.PI,
      x = (k % per) * IMP.T,
      y = Math.floor(k / per) * IMP.T;
    R.viewport.set(x, y, IMP.T, IMP.T);
    R.scissor.set(x, y, IMP.T, IMP.T);
    oc.position.set(Math.sin(a) * Math.cos(IMPEL), Math.sin(IMPEL), Math.cos(a) * Math.cos(IMPEL)).multiplyScalar(S * 3);
    oc.lookAt(0, 0, 0);
    if (i == IMP.N - 1) R.texture.generateMipmaps = true; // the small copies are made once, after the last picture
    ren.setRenderTarget(R);
    ren.clear();
    ren.render(IMP.sc, oc);
  }
  R.viewport.set(0, 0, IMP.W, IMP.H);
  R.scissor.set(0, 0, IMP.W, IMP.H);
  R.scissorTest = false;
  ren.setRenderTarget(rt0);
  ren.autoClear = ac;
  ren.setClearColor(cc, ca);
  IMP.sc.remove(w);
  IMP.n++;
  IMP.ms += performance.now() - t0;
  e = { first, k: S / Math.max(s.x, s.z, 0.01) };
  IMP.e.set(key, e);
  return e;
}
// one far house of the place being made: model, place-local x z, which way it is turned, footprint in metres, tint.
// Noted in L; false = no picture, make the box
function impAdd(L, name, x, z, ry, fp, v, tint) {
  let e = null;
  try {
    e = impShot(name, v, ry);
  } catch (er) {
    (window.ERRL = window.ERRL || []).push("impostor: " + er.message);
  }
  if (!e) return false;
  L.push([x, z, e.k * fp, e.first, tint == null ? 0xffffff : tint]);
  return true;
}
function impMesh(L) {
  if (!L.length) return null;
  const n = L.length,
    P = new Float32Array(n * 12),
    I = new Float32Array(n * 16),
    C = new Float32Array(n * 12),
    X = new Uint16Array(n * 6),
    c = new THREE.Color();
  L.forEach(([x, z, s, f, t], i) => {
    c.setHex(t);
    for (let k = 0; k < 4; k++) {
      P.set([x, 0, z], (i * 4 + k) * 3);
      I.set([k & 1 ? 0.5 : -0.5, k >> 1, s, f], (i * 4 + k) * 4);
      C.set([c.r, c.g, c.b], (i * 4 + k) * 3);
    }
    X.set([0, 1, 2, 2, 1, 3].map((q) => q + i * 4), i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 8), 2));
  g.setAttribute("imp", new THREE.BufferAttribute(I, 4));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(X, 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 60;
  return new THREE.Mesh(g, IMP.mat);
}
// each frame in flight: where the camera is, and the light of the time of day / rain
function impUpd() {
  if (!IMP.mat) return;
  IMP.cam.value.copy(cam.position);
  IMP.mat.color.setRGB(GENV.value.x, GENV.value.y, GENV.value.z);
}
// the tint a real house gets (bld in 13-towns.js), from its place in the world
function houseTint(x, z) {
  return TINTS[(((Math.round(x) * 73856093) ^ (Math.round(z) * 19349663)) >>> 0) % TINTS.length];
}
function comVarAt(x, z) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + 1.7) * 43758.5453;
  return v - Math.floor(v) < 0.4;
}
// all pictures the towns, parks and landmarks need, taken on the loading screen
function impAll() {
  const add = (nm, r, vs) => {
    for (const q of r) for (const v of vs) impShot(nm, v, (q * Math.PI) / 2);
  };
  try {
    for (const p of POIS) {
      const td = p.td || TOWND[p.id];
      if (td) for (const nm of td.models) add(nm, td.axis == "x" ? [0, 2] : [1, 3], nm.startsWith("com-") && KTX.coma ? [0, 1] : [0]);
      const e = EXT[p.id];
      if (e) {
        const f = e.face || [-1, 0];
        add(e.m, [Math.round(Math.atan2(f[0], f[1]) / (Math.PI / 2)) + (e.flip ? 2 : 0)], [0]);
      }
    }
    for (const nm of ["sub-a", "sub-c", "sub-g", "sub-h", "sub-k"]) add(nm, [0, 1, 2, 3], [0]);
  } catch (e) {
    (window.ERRL = window.ERRL || []).push("impostors: " + e.message);
  }
}
