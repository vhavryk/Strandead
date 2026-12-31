// ---- impostors: far houses in flight ----
// Every house model is photographed once from 16 sides (lit like by day, in each way it is turned) into one big texture.
// Far away a house is a flat picture that always faces the plane and shows the side it is seen from, with its roof,
// walls and windows, instead of a grey box. A whole village is one draw call. 83 of the sheet's 96 rows are used.
// K: a sheet of pictures (IMP houses, IMT trees). N pictures per thing, T pixels each, on a sheet of W x H; el: how high the
// photo camera looks from (radians): the plane sees far houses from 3-11 degrees up, trees also from closer; houses: the one nearest photo, not two blended
// (24.12.2026: blended, the windows of a tall house came out double, zigzag); houses at 2.3
// degrees (24.12.2026: from 6 they were 10-15 % taller than the real house on foot, the roof showed); far: they
// dissolve over the last 400 m before this distance, so none pops up; hz: from how many metres on they get as pale as the land
// there. Between two views the pictures are blended, so a thing does not jump as the plane passes it
const IMP = { N: 16, T: 64, W: 2048, H: 3072, el: 0.04, hz: 600, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
const IMT = { N: 8, T: 128, W: 2048, H: 1024, el: 0.35, hz: 300, far: 1500, near: 120 /* nearer than this the plane sees real trees, 25ub */, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
// the same trees seen from the ground (on foot and in the car, 25x): the same sheet layout, the photo camera 2 degrees up
// (the plane's 20 degrees showed the tops: the user saw them at another angle than the real trees); KB: brightness (
// measured against the real trees by day: from the side the leaves match the real ones as they are)
const IMTF = { N: 8, T: 128, W: 2048, H: 1024, el: 0.035, hz: 300, far: 1500, rt: null, e: IMT.e, n: 0, mat: null, ms: 0, KB: 1 };
// the cars (25l-flight-cars.js): any way round (yaw), nearer than 170 m the real ones are drawn
const IMV = { N: 16, T: 64, W: 1024, H: 1024, el: 0.35, hz: 300, far: 700, near: 170, yaw: 1, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
const IMPC = { value: new THREE.Vector3() }, // the camera's place
  IMPS = { sc: null, oc: null }; // the studio
function impInit(K) {
  if (K.rt) return;
  K.rt = new THREE.WebGLRenderTarget(K.W, K.H, {
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
  });
  if (!IMPS.sc) {
    // the studio: the day's two lights, and a fog that does nothing (so the models use the shader programs already made)
    const s = (IMPS.sc = new THREE.Scene());
    s.add(new THREE.HemisphereLight(0xfff0f8, 0x6a4a8a, 0.95));
    const l = new THREE.DirectionalLight(0xffe2b0, 0.8);
    l.position.set(30, 50, 20);
    s.add(l);
    s.fog = new THREE.Fog(0xffffff, 1e6, 2e6);
    IMPS.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 1000);
  }
  const m = (K.mat = new THREE.MeshBasicMaterial({ map: K.rt.texture, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.customProgramCacheKey = () => "imp" + [K.N, K.T, K.W, K.H, K.hz, K.near, K.far, K.yaw, K === IMP].join("_");
  m.onBeforeCompile = (sh) => {
    hillU(sh);
    // the card goes up as a whole by the hill at its middle (17d)
    sh.vertexShader = sh.vertexShader.replace(
      "#include <project_vertex>",
      "vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);mvPosition.xyz+=hillAt((modelMatrix*vec4(position,1.)).xz)*viewMatrix[1].xyz;gl_Position=projectionMatrix*mvPosition;",
    );
    sh.uniforms.uCam = IMPC;
    sh.uniforms.uEnv = GENV;
    sh.uniforms.uHz = GHZ;
    if (K === IMP) sh.uniforms.uEx = IMPE.u;
    sh.uniforms.uNr = K.un = K.un || { value: K.near || 0 }; // (the near cut: in flight only, impUpd)
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 imp;" + (K === IMP ? "uniform highp sampler2D uEx;" : "") + "uniform vec3 uCam,uEnv,uHz;uniform float uNr;varying vec2 vU2;varying vec2 vWL;varying vec4 vHz;varying float vGl;")
      .replace("#include <uv_vertex>", "")
      .replace(
        "#include <begin_vertex>",
        // imp: corner x (-0.5 / 0.5), corner y (0 / 1), size in metres, number of the first picture (+ the turn / 2 pi if K.yaw)
        `vec2 iD=uCam.xz-(modelMatrix*vec4(position,1.)).xz;
float iB=floor(imp.w);float iA=atan(iD.x,iD.y)*${(K.N / (2 * Math.PI)).toFixed(6)}${K.yaw ? `-fract(imp.w)*${K.N}.` : ""},iF=floor(iA),iN=mod(iF,${K.N}.)+iB,iM=mod(iF+1.,${K.N}.)+iB;
float iL=length(iD);iD/=max(iL,.01);vGl=${K.yaw || K === IMP ? "0." : "fract(imp.w)*2."};
${
          // houses: a photo is up to 11 degrees off, so its house was 8 % narrower to 20 % wider than the real one from that
          // side. IMPE holds how far each photo's house goes to the left and to the right; between two photos the real edge
          // is found from both (exact while the same corner is outermost). The card ends there and the photo is stretched to it
          K === IMP
            ? `float iS=${((2 * Math.PI) / K.N).toFixed(6)},iT=(iA-iF)*iS;vec4 eN=texture2D(uEx,vec2((mod(iF,${K.N}.)+.5)/${K.N}.,(iB/${K.N}.+.5)/${IMPE.R}.)),eM=texture2D(uEx,vec2((mod(iF+1.,${K.N}.)+.5)/${K.N}.,(iB/${K.N}.+.5)/${IMPE.R}.));
float iG=sign(imp.x)*1.04,eA=imp.x<0.?eN.x:eN.y,eB=imp.x<0.?eM.x:eM.y;
float iQ=iG*(eA*sin(iS-iT)+eB*sin(iT))/sin(iS),iU=iG*eA,iV=iG*eB;`
            : "float iQ=imp.x,iU=imp.x,iV=imp.x;"
        }
vec3 transformed=position${K === IMP ? "+vec3(iD.x,0.,iD.y)*fract(imp.w)*64." : ""}+vec3(iD.y*iQ,imp.y-.08,-iD.x*iQ)*imp.z${K.far ? `*step(iL,${K.far}.)` : ""}${K.near ? `*step(uNr,iL)` : ""};vWL=vec2(${K === IMP ? "smoothstep(.4,.6,iA-iF)" : "smoothstep(.3,.7,iA-iF)"},iL);
float h1=.32*smoothstep(${K.hz}.,1300.,iL),h2=.45*smoothstep(1100.,1900.,iL),h3=.8*smoothstep(1500.,2250.,iL);
vHz=vec4(mix(mix(vec3(.66,.76,.58)*uEnv*h1,vec3(.78,.87,.7)*uEnv,h2),uHz,h3),(1.-h1)*(1.-h2)*(1.-h3));
float iP=${(K.W / K.T).toFixed(1)};
vUv=(vec2(mod(iN,iP),floor(iN/iP))+vec2(iU+.5,imp.y))/vec2(iP,${(K.H / K.T).toFixed(1)});
vU2=(vec2(mod(iM,iP),floor(iM/iP))+vec2(iV+.5,imp.y))/vec2(iP,${(K.H / K.T).toFixed(1)});`,
      );
    // (the empty part of a picture is black: divided out, so the edges do not darken)
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vU2;varying vec2 vWL;varying vec4 vHz;varying float vGl;")
      .replace(
        "#include <map_fragment>",
        (K.far ? `if(vWL.y>${K.far - 400}.&&(vWL.y-${K.far - 400}.)/400.>fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;\n` : "") +
          "vec4 iT;if(vWL.x<.01)iT=texture2D(map,vUv);else if(vWL.x>.99)iT=texture2D(map,vU2);else iT=mix(texture2D(map,vUv),texture2D(map,vU2),vWL.x);diffuseColor*=vec4(iT.rgb/max(iT.a,.02),iT.a);",
      )
      // as pale with distance as the land around them (25j)
      .replace(
        "#include <fog_fragment>",
        // + the autumn glow of a tree (the real one: emissive in tintObj, 17): in the fraction of imp.w, treeGlow
        "gl_FragColor.rgb=(gl_FragColor.rgb+vec3(.22,.2,0.)*vGl)*vHz.a+vHz.rgb;\n#include <fog_fragment>",
      );
  };
}
// the number of the first of a house's 16 pictures (taken now if there are none yet) and its size; null: no room or model
// v: 1 = the other colour set of the commercial buildings; ry: which way it is turned
function impShot(name, v, ry, K = IMP) {
  const q = ((Math.round(ry / (Math.PI / 2)) % 4) + 4) % 4,
    key = name + (v ? "+" : "") + q;
  let e = K.e.get(key);
  if (e) return e;
  const km = kmodels[name],
    per = K.W / K.T;
  if (!km || (K.n + 1) * K.N > per * (K.H / K.T)) return null;
  impInit(K);
  const t0 = performance.now(),
    m = km.clone(true);
  if (v) comVar(m, 0, 0, 1);
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m),
    s = b.getSize(new THREE.Vector3()),
    pf = isPf(name), // (a tree is turned round its trunk, not round the middle of its crown)
    c = pf ? new THREE.Vector3() : b.getCenter(new THREE.Vector3()),
    S = Math.max(pf ? 2 * Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) : Math.hypot(s.x, s.z), s.y * 1.06) * 1.1,
    w = new THREE.Group();
  m.position.set(m.position.x - c.x, m.position.y - b.min.y, m.position.z - c.z);
  w.add(m);
  w.rotation.y = (q * Math.PI) / 2;
  IMPS.sc.add(w);
  impRender(K, w, S, K.n * K.N);
  if (K === IMT) {
    impInit(IMTF); // (the ground copy: same places on its own sheet)
    impRender(IMTF, w, S, K.n * K.N);
  }
  IMPS.sc.remove(w);
  K.n++;
  K.ms += performance.now() - t0;
  e = { first: K.n * K.N - K.N, S, k: S / Math.max(s.x, s.z, 0.01), mn: Math.min(s.x, s.z) / Math.max(s.x, s.z, 0.01), kx: S / Math.max(s.z > s.x * 1.2 && !pf ? s.z : s.x, 0.01) }; // kx: for a width as kc() takes it
  K.e.set(key, e);
  if (K === IMP) impEdges(w, S, K.n - 1);
  return e;
}
// how far a house goes to the left and to the right of its middle in each of its 16 photos (in parts of S)
const IMPE = { R: IMP.H / IMP.T / (IMP.N / (IMP.W / IMP.T)), a: null, u: { value: null } };
function impEdges(w, S, row) {
  if (!IMPE.a) {
    IMPE.a = new Float32Array(IMP.N * IMPE.R * 4);
    const t = (IMPE.u.value = new THREE.DataTexture(IMPE.a, IMP.N, IMPE.R, THREE.RGBAFormat, THREE.FloatType));
    t.minFilter = t.magFilter = THREE.NearestFilter;
  }
  const v = new THREE.Vector3(),
    X = [];
  w.updateMatrixWorld(true);
  w.traverse((o) => {
    const p = o.isMesh && o.geometry.attributes.position;
    if (p) for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), X.push(v.x, v.z);
  });
  for (let i = 0; i < IMP.N; i++) {
    const a = (i / IMP.N) * 2 * Math.PI,
      c = Math.cos(a) / S,
      s = Math.sin(a) / S;
    let l = 0,
      r = 0;
    for (let j = 0; j < X.length; j += 2) {
      const x = X[j] * c - X[j + 1] * s;
      if (x > r) r = x;
      else if (-x > l) l = -x;
    }
    IMPE.a.set([l, r, 0, 0], (row * IMP.N + i) * 4);
  }
  IMPE.u.value.needsUpdate = true;
}
// the K.N pictures of the thing in the studio (w, size S) onto K's sheet from picture number first on
function impRender(K, w, S, first) {
  const per = K.W / K.T,
    oc = IMPS.oc;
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
    R = K.rt;
  ren.setClearColor(0x000000, 0);
  ren.autoClear = false;
  R.texture.generateMipmaps = false;
  R.scissorTest = true;
  for (let i = 0; i < K.N; i++) {
    const k = first + i,
      a = (i / K.N) * 2 * Math.PI,
      x = (k % per) * K.T,
      y = Math.floor(k / per) * K.T;
    R.viewport.set(x, y, K.T, K.T);
    R.scissor.set(x, y, K.T, K.T);
    oc.position.set(Math.sin(a) * Math.cos(K.el), Math.sin(K.el), Math.cos(a) * Math.cos(K.el)).multiplyScalar(S * 3);
    oc.lookAt(0, 0, 0);
    if (i == K.N - 1) R.texture.generateMipmaps = true; // the small copies are made once, after the last picture
    ren.setRenderTarget(R);
    ren.clear();
    ren.render(IMPS.sc, oc);
  }
  R.viewport.set(0, 0, K.W, K.H);
  R.scissor.set(0, 0, K.W, K.H);
  R.scissorTest = false;
  ren.setRenderTarget(rt0);
  ren.autoClear = ac;
  ren.setClearColor(cc, ca);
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
  // the sheet stands a quarter of the house's depth nearer the camera (in the fraction of the number, metres / 64): between
  // its front wall and its roof ridge (half made the roof 10 % too high)
  const off = Math.min(63.9, 0.25 * fp * (0.5 + 0.5 * (e.mn || 1)));
  const h = [x, z, e.k * fp, e.first + off / 64, tint == null ? 0xffffff : tint];
  h.h = { nm: name, v: v ? 1 : 0, ry, fp }; // for its copy (25y)
  L.push(h);
  return true;
}
function impMesh(L, K = IMP) {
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
  g.setAttribute("imp", new THREE.BufferAttribute(I, 4));
  g.setAttribute("color", new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(X, 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 60;
  return new THREE.Mesh(g, K.mat);
}
// each frame in flight: where the camera is, and the light of the time of day / rain
function impUpd() {
  IMPC.value.copy(cam.position);
  for (const K of [IMP, IMT, IMV, IMK]) {
    if (K.mat) K.mat.color.setRGB(GENV.value.x, GENV.value.y, GENV.value.z);
    if (K === IMT && PFM.m) PFM.m.color.setRGB(GENV.value.x, GENV.value.y, GENV.value.z); // the real trees (17c)
    if (K === IMT && IMTF.mat) IMTF.mat.color.setRGB(GENV.value.x, GENV.value.y, GENV.value.z).multiplyScalar(IMTF.KB);
    // the pictures of the parks' things and of the cars give way to the real ones within 170 m in flight; on foot the
    // real ones fade out at 100-120 m and the far pass starts there, so no cut (it left a gap: things vanished, 25x)
    if (K.un) K.un.value = FLYING ? K.near || 0 : 0;
  }
}
// the tint a real house gets (bld in 13-towns.js), from its place in the world
function houseTint(x, z) {
  return TINTS[(((Math.round(x) * 73856093) ^ (Math.round(z) * 19349663)) >>> 0) % TINTS.length];
}
function comVarAt(x, z) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + 1.7) * 43758.5453;
  return v - Math.floor(v) < 0.4;
}
// the supermarket as one model for its picture: the stretched shop building, its roof and sign (buildMarket)
function marketFar() {
  if (kmodels["market-far"] || !kmodels["com-k"]) return;
  const g = new THREE.Group(),
    c = kmodels["com-k"].clone(true);
  comVar(c, 0, 0, true);
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c),
    s = b.getSize(new THREE.Vector3()),
    q = b.getCenter(new THREE.Vector3()),
    w = new THREE.Group();
  c.position.set(-q.x, -b.min.y, -q.z);
  w.add(c);
  w.scale.set(36 / s.x, 17 / s.y, 22 / s.z);
  g.add(w);
  A(g, Bx(37, 0.8, 23), 0x2f6f4a, 0, 17.4, 0);
  A(g, Bx(27, 4.4, 0.4), 0x2a2d33, 0, 19.8, 11.15);
  // the same sign with its word as the real one (a plain red board got its word only when the real shop came)
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(26, 4), new THREE.MeshBasicMaterial({ map: signTex("SUPERMARKET", 512, 80, "#d1292f", "#ffffff") }));
  sg.position.set(0, 19.8, 11.4);
  g.add(sg);
  kmodels["market-far"] = g;
}
// all pictures the towns, parks and landmarks need, taken on the loading screen
function impAll() {
  const add = (nm, r, vs) => {
    for (const q of r) for (const v of vs) impShot(nm, v, (q * Math.PI) / 2);
  };
  try {
    // trees (25k-flight-trees.js), each turned 2 or 4 ways: those of a row are not all the same (16 places on the sheet: all taken)
    for (const n of new Set([...FIRS, ...LEAFY])) for (let q = 0; q < (LEAFY.includes(n) ? 4 : 2); q++) impShot(n, 0, (q * Math.PI) / 2, IMT);
    for (const n in CARLEN) if (kmodels[n]) impShot(n, 0, 0, IMV);
    for (const n of PKB) if (kmodels[n]) impShot(n, 0, 0, IMK); // the parks (25p-park-flight.js)
    marketFar();
    if (kmodels["market-far"]) impShot("market-far", 0, 0);
    for (const p of POIS) {
      const td = p.td || TOWND[p.id];
      if (td) for (const nm of td.models) add(nm, td.axis == "x" ? [0, 2] : [1, 3], nm.startsWith("com-") && KTX.coma ? [0, 1] : [0]);
      const e = EXT[p.id];
      if (e) {
        const f = e.face || [-1, 0];
        add(e.m, [Math.round(Math.atan2(f[0], f[1]) / (Math.PI / 2)) + (e.flip ? 2 : 0)], [0]);
      }
    }
    for (const nm of ["ind-hangar", "ind-depot", "ind-barracks"]) impShot(nm, 0, 0);
    for (const nm of NG.slice(0, 3)) impShot(nm, 0, 0); // the trees behind the houses of a town (townDecor, 14)
    for (const nm of ["sub-a", "sub-c", "sub-g", "sub-h", "sub-k"]) add(nm, [0, 1, 2, 3], [0]);
  } catch (e) {
    (window.ERRL = window.ERRL || []).push("impostors: " + e.message);
  }
}
