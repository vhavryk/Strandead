// ---- impostors: far houses in flight ----
// Every house model is photographed once from 16 sides (lit like by day, in each way it is turned) into one big texture.
// Far away a house is a flat picture that always faces the plane and shows the side it is seen from, with its roof,
// walls and windows, instead of a grey box. A whole village is one draw call. 122 of the sheet's 128 rows are used.
// K: a sheet of pictures (IMP houses, IMT trees). N pictures per thing, T pixels each, on a sheet of W x H; el: how high the
// photo camera looks from (radians): the plane sees far houses from 3-11 degrees up, trees also from closer; houses: the one nearest photo, not two blended
// (24.12.2026: blended, the windows of a tall house came out double, zigzag); houses at 2.3
// degrees (24.12.2026: from 6 they were 10-15 % taller than the real house on foot, the roof showed); far: they
// dissolve over the last 400 m before this distance, so none pops up.
// Between two views the pictures are blended, so a thing does not jump as the plane passes it
// mk: a second sheet, half as big: where a house of the kit Suburban has its roof (red) and its walls (green), so each gets its own colours (13b)
const IMP = { mk: null, N: 16, T: 64, W: 2048, H: 4096, el: 0.04, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
// the trees: photographed from 3 heights (ELS, radians: 2, 20 and 45 degrees up), one under the other on the sheet, 160 pictures each. The card
// stands square to the look and each photo is stretched by its own angle, so a picture is as big as the real tree from any height (the
// user, 31.12.2026: "the real trees are a little bigger than the pictures": with the one photo from 20 degrees they were 2 to 9 % taller from
// 25 to 60 m up and 14 to 31 % from 130 m). bs: where the foot of the trunk is on a photo; near: nearer than this the plane sees real trees (25ub)
// 16 sides (8 before, 2.1.2027: up to 22 degrees off, a pine was up to 17 % narrower than the real one and its crown lay elsewhere), and on
// foot and in the car too only past near + BT metres; between the two it gives way pixel by pixel to the real model
const IMT = { N: 16, T: 128, W: 2048, H: 3840, ELS: [0.035, 0.35, 0.785], bs: 0.12, far: 1500, near: 200, BT: 40, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
// the cars (25l-flight-cars.js): any way round (yaw), nearer than 170 m the real ones are drawn
const IMV = { N: 16, T: 64, W: 1024, H: 1024, el: 0.35, far: 700, near: 170, yaw: 1, rt: null, e: new Map(), n: 0, mat: null, ms: 0 };
const IMPC = { value: new THREE.Vector3() }, // the camera's place
  IMPS = { sc: null, oc: null }; // the studio
// the pattern of a dissolve: a number 0 to 1 for each pixel (the same in the picture and in the real tree, 17c)
const FDN = "fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))";
function impInit(K) {
  if (K.rt) return;
  K.rt = new THREE.WebGLRenderTarget(K.W, K.H, {
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
  });
  if (K === IMP) K.mk = new THREE.WebGLRenderTarget(K.W / 2, K.H / 2, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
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
  m.customProgramCacheKey = () => "imp" + [K.N, K.T, K.W, K.H, !!K.near, K.far, K.yaw, K === IMP].join("_");
  m.onBeforeCompile = (sh) => {
    hillU(sh);
    if (K.ELS) impEls(sh, K); // (first: the next line takes the place of three's own text)
    // the card goes up as a whole by the hill at its middle (17d)
    sh.vertexShader = sh.vertexShader.replace(
      "#include <project_vertex>",
      "vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);mvPosition.xyz+=hillAt((modelMatrix*vec4(position,1.)).xz)*viewMatrix[1].xyz;gl_Position=projectionMatrix*mvPosition;",
    );
    sh.uniforms.uCam = IMPC;
    if (K === IMP) (sh.uniforms.uEx = IMPE.u), (sh.uniforms.uMk = { value: K.mk.texture });
    sh.uniforms.uNr = K.un = K.un || { value: K.near || 0 }; // (the near cut: in flight only, impUpd)
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 imp;" + (K === IMP ? "attribute vec3 rof;varying vec3 vRof;uniform highp sampler2D uEx;" : "") + "uniform vec3 uCam;uniform float uNr;varying vec2 vU2;varying vec2 vWL;varying float vGl;")
      .replace("#include <uv_vertex>", "")
      .replace(
        "#include <begin_vertex>",
        // imp: corner x (-0.5 / 0.5), corner y (0 / 1), size in metres, number of the first picture (+ the turn / 2 pi if K.yaw)
        `${K === IMP ? "vRof=vec3(mod(rof.x,2.),rof.yz);" : ""}vec2 iD=uCam.xz-(modelMatrix*vec4(position,1.)).xz;
float iB=floor(imp.w);float iA=atan(iD.x,iD.y)*${(K.N / (2 * Math.PI)).toFixed(6)}${K.yaw ? `-fract(imp.w)*${K.N}.` : ""},iF=floor(iA),iN=mod(iF,${K.N}.)+iB,iM=mod(iF+1.,${K.N}.)+iB;
float iL=length(iD);iD/=max(iL,.01);vGl=${K === IMP ? "floor(rof.x*.5)*.05" : K.yaw ? "0." : K.ELS ? `uNr>0.?clamp((uNr+${K.BT}.-iL)/${K.BT}.,0.,1.):0.` : "fract(imp.w)*2."};
${
          // houses: a photo is up to 11 degrees off, so its house was 8 % narrower to 20 % wider than the real one from that
          // side. IMPE holds how far each photo's house goes to the left and to the right; between two photos the real edge
          // is found from both (exact while the same corner is outermost). The card ends there and the photo is stretched to it;
          // from the plane one sees more of the roof: the card gets higher (IMPE.a z: how much at the angle E; user, 1.1.2027: "the real houses are a little bigger")
          K === IMP
            ? `float iS=${((2 * Math.PI) / K.N).toFixed(6)},iT=(iA-iF)*iS;vec4 eN=texture2D(uEx,vec2((mod(iF,${K.N}.)+.5)/${K.N}.,(iB/${K.N}.+.5)/${IMPE.R}.)),eM=texture2D(uEx,vec2((mod(iF+1.,${K.N}.)+.5)/${K.N}.,(iB/${K.N}.+.5)/${IMPE.R}.));
float iG=sign(imp.x)*1.04,eA=imp.x<0.?eN.x:eN.y,eB=imp.x<0.?eM.x:eM.y;
float iQ=iG*(eA*sin(iS-iT)+eB*sin(iT))/sin(iS),iU=iG*eA,iV=iG*eB,iH=1.+(mix(eN.z,eM.z,iT/iS)-1.)*(clamp(uCam.y/iL,0.,.35)-.04)*${(1 / (IMPE.E - 0.04)).toFixed(3)};`
            : "const float iH=1.;float iQ=imp.x,iU=imp.x,iV=imp.x;"
        }
vec3 transformed=position${K === IMP ? "+vec3(iD.x,0.,iD.y)*fract(imp.w)*64." : ""}+vec3(iD.y*iQ,(imp.y-.08)*iH,-iD.x*iQ)*imp.z${K.far ? `*step(iL,${K.far}.)` : ""}${K.near ? `*step(uNr,iL)` : ""};vWL=vec2(${K === IMP ? "smoothstep(.4,.6,iA-iF)" : "smoothstep(.3,.7,iA-iF)"},iL);
float iP=${(K.W / K.T).toFixed(1)};
vUv=(vec2(mod(iN,iP),floor(iN/iP))+vec2(iU+.5,imp.y))/vec2(iP,${(K.H / K.T).toFixed(1)});
vU2=(vec2(mod(iM,iP),floor(iM/iP))+vec2(iV+.5,imp.y))/vec2(iP,${(K.H / K.T).toFixed(1)});`,
      );
    // (the empty part of a picture is black: divided out, so the edges do not darken)
    if (K === IMP) sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "").replace("#include <common>", "#include <common>\nvarying vec3 vRof;uniform sampler2D uMk;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vU2;varying vec2 vWL;varying float vGl;")
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\n" + (K.ELS ? impElsF(K) : ""))
      .replace(
        "#include <map_fragment>",
        (K.far ? `if(vWL.y>${K.far - 400}.&&(vWL.y-${K.far - 400}.)/400.>fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;\n` : "") +
          (K.ELS || K === IMP ? "if(vGl>0.&&" + FDN + "<vGl)discard;\n" : "") +
          (K.ELS ? "vec4 iT=elT();diffuseColor*=vec4(iT.rgb/max(iT.a,.02),iT.a);" : "vec4 iT;if(vWL.x<.01)iT=texture2D(map,vUv);else if(vWL.x>.99)iT=texture2D(map,vU2);else iT=mix(texture2D(map,vUv),texture2D(map,vU2),vWL.x);diffuseColor*=vec4(iT.rgb/max(iT.a,.02),iT.a);") +
          (K === IMP ? "vec4 iK=vWL.x<.5?texture2D(uMk,vUv):texture2D(uMk,vU2);iK.rg/=max(iK.a,.02);diffuseColor.rgb*=mix(vec3(1.),2.*vRof,iK.r)*mix(vec3(1.),2.*vColor,iK.g);" : ""),
      );
  };
}
// the cards of a sheet with photos from several heights (IMT). vK: the two photos round the tree, the lower height, 1 / cos of the look down;
// vQ: place on the card, how much of the second photo and of the upper height
function impEls(sh, K) {
  const [a, b, c] = K.ELS.map((v) => v.toFixed(4));
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec4 vK,vQ;")
    .replace(
      "#include <project_vertex>",
      `{vec3 tP=(modelMatrix*vec4(position,1.)).xyz,vc=-(transpose(mat3(viewMatrix))*viewMatrix[3].xyz);
vec3 C=vec3(vc.x-tP.x,vc.y-hillAt(tP.xz),vc.z-tP.z); // the eye from the foot of the tree
float sz=imp.z*step(iL,${K.far}.)*step(vGl,.999),eL=clamp(atan(C.y-.4*imp.z,max(iL,1.)),0.,1.2),sE=sin(eL),cE=cos(eL),Y=(imp.y-${K.bs})*1.02;
vec3 Q=(vec3(iD.y,0.,-iD.x)*imp.x+vec3(-iD.x*sE,cE,-iD.y*sE)*Y)*sz;
Q=C+(Q-C)*(1.-min(.5,.5*imp.z*sE/max(length(C),1.))); // nearer to the eye, the same place on the screen: so the land does not cut the crown
transformed=position+Q;
float el=eL<${b}?clamp((eL-${a})/(${b}-${a}),0.,1.):1.+clamp((eL-${b})/(${c}-${b}),0.,1.),lv=min(floor(el),1.);
vK=vec4(iN,iM,lv,1./cE);vQ=vec4(imp.x+.5,Y,vWL.x,el-lv);}
#include <project_vertex>`,
    );
}
// (the numbers come from the corners and are not quite whole any more on the way to a pixel: 95.9999 took a row of another photo, so a tree seen from
// the side of its first photo was in stripes and flickered; found 2.1.2027)
function impElsF(K) {
  const P = K.W / K.T,
    C = K.ELS.map((v) => Math.cos(v).toFixed(5));
  return `varying vec4 vK,vQ;
vec4 elP(float n,float l){n=floor(n+.5);l=floor(l+.5);float y=vQ.y*vK.w*(l<.5?${C[0]}:l<1.5?${C[1]}:${C[2]})+${K.bs};if(y<.002||y>.998)return vec4(0.);
n+=l*${(K.H / K.T / 3) * P}.;return texture2D(map,(vec2(mod(n,${P}.),floor(n/${P}.))+vec2(vQ.x,y))/vec2(${P}.,${K.H / K.T}.));}
vec4 elA(float l){return vQ.z<.01?elP(vK.x,l):vQ.z>.99?elP(vK.y,l):mix(elP(vK.x,l),elP(vK.y,l),vQ.z);}
vec4 elT(){return vQ.w<.02?elA(vK.z):vQ.w>.98?elA(vK.z+1.):mix(elA(vK.z),elA(vK.z+1.),vQ.w);}
`;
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
  if (!km || (K.n + 1) * K.N > (per * (K.H / K.T)) / (K.ELS ? 3 : 1)) return null;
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
  const sub = SUBM.includes(name);
  if (sub) subPaint(m, "n");
  w.add(m);
  w.rotation.y = (q * Math.PI) / 2;
  IMPS.sc.add(w);
  if (K.ELS) K.ELS.forEach((el, l) => impRender(K, w, S, K.n * K.N + (l * per * K.H) / K.T / 3, el));
  else impRender(K, w, S, K.n * K.N, K.el);
  if (K === IMP) {
    if (!IMPS.mk) IMPS.mk = [new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: subTex("m"), side: THREE.DoubleSide })];
    IMPS.sc.overrideMaterial = IMPS.mk[sub ? 1 : 0];
    impRender(K, w, S, K.n * K.N, K.el, K.mk);
    IMPS.sc.overrideMaterial = null;
  }
  IMPS.sc.remove(w);
  K.n++;
  K.ms += performance.now() - t0;
  e = { first: K.n * K.N - K.N, S, k: S / Math.max(s.x, s.z, 0.01), mn: Math.min(s.x, s.z) / Math.max(s.x, s.z, 0.01), kx: S / Math.max(s.z > s.x * 1.2 && !pf ? s.z : s.x, 0.01) }; // kx: for a width as kc() takes it
  K.e.set(key, e);
  if (K === IMP) impEdges(w, S, K.n - 1, 0.125 * (s.x + s.z));
  return e;
}
// how far a house goes to the left and to the right of its middle in each of its 16 photos (in parts of S)
// E: the sine of the angle from above at which the height is measured too (z = how many times higher than on the photo)
const IMPE = { E: 0.16, R: IMP.H / IMP.T / (IMP.N / (IMP.W / IMP.T)), a: null, u: { value: null } };
function impEdges(w, S, row, off) {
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
    if (p) for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), X.push(v.x, v.z, v.y);
  });
  for (let i = 0; i < IMP.N; i++) {
    const a = (i / IMP.N) * 2 * Math.PI,
      c = Math.cos(a) / S,
      s = Math.sin(a) / S;
    let l = 0,
      r = 0,
      t0 = 0,
      t1 = 0;
    for (let j = 0; j < X.length; j += 3) {
      const x = X[j] * c - X[j + 1] * s,
        b = -X[j] * s - X[j + 1] * c, // how far behind the middle (the eye of photo i stands towards sin a, cos a)
        y = X[j + 2] / S;
      t0 = Math.max(t0, y * Math.cos(IMP.el) + b * Math.sin(IMP.el));
      t1 = Math.max(t1, y + ((b + off / S) * IMPE.E) / Math.sqrt(1 - IMPE.E * IMPE.E));
      if (x > r) r = x;
      else if (-x > l) l = -x;
    }
    IMPE.a.set([l, r, t1 / Math.max(t0, 0.01), 0], (row * IMP.N + i) * 4);
  }
  IMPE.u.value.needsUpdate = true;
}
// the K.N pictures of the thing in the studio (w, size S) onto K's sheet from picture number first on
// R: another sheet, half as big (K.mk)
function impRender(K, w, S, first, el, R = K.rt) {
  const T = R === K.rt ? K.T : K.T / 2,
    per = K.W / K.T,
    oc = IMPS.oc;
  oc.left = -S / 2;
  oc.right = S / 2;
  oc.bottom = -(K.bs || 0.08) * S;
  oc.top = (1 - (K.bs || 0.08)) * S;
  oc.near = 0.01;
  oc.far = S * 8;
  oc.updateProjectionMatrix();
  // remember how the renderer was set and put it all back afterwards
  const rt0 = ren.getRenderTarget(),
    ac = ren.autoClear,
    cc = ren.getClearColor(new THREE.Color()).clone(),
    ca = ren.getClearAlpha();
  ren.setClearColor(0x000000, 0);
  ren.autoClear = false;
  R.texture.generateMipmaps = false;
  R.scissorTest = true;
  for (let i = 0; i < K.N; i++) {
    const k = first + i,
      a = (i / K.N) * 2 * Math.PI,
      x = (k % per) * T,
      y = Math.floor(k / per) * T;
    R.viewport.set(x, y, T, T);
    R.scissor.set(x, y, T, T);
    oc.position.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(S * 3);
    oc.lookAt(0, 0, 0);
    if (i == K.N - 1) R.texture.generateMipmaps = true; // the small copies are made once, after the last picture
    ren.setRenderTarget(R);
    ren.clear();
    ren.render(IMPS.sc, oc);
  }
  R.viewport.set(0, 0, R.width, R.height);
  R.scissor.set(0, 0, R.width, R.height);
  R.scissorTest = false;
  ren.setRenderTarget(rt0);
  ren.autoClear = ac;
  ren.setClearColor(cc, ca);
}
// one far house of the place being made: model, place-local x z, which way it is turned, footprint in metres, sc = its
// colours (13b) or nothing.
// Noted in L; false = no picture, make the box
function impAdd(L, name, x, z, ry, fp, v, sc) {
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
  const h = [x, z, e.k * fp, e.first + off / 64, sc == null ? 0xffffff : subCol(sc, 1), sc == null ? null : subCol(sc, 0)];
  h.h = { nm: name, v: v ? 1 : 0, ry, fp, sc }; // for its copy (25y)
  L.push(h);
  return true;
}
function impMesh(L, K = IMP) {
  if (!L.length) return null;
  const n = L.length,
    P = new Float32Array(n * 12),
    I = new Float32Array(n * 16),
    C = new Float32Array(n * 12),
    RF = K === IMP ? new Float32Array(n * 12).fill(1) : null,
    X = new Uint16Array(n * 6),
    c = new THREE.Color();
  L.forEach(([x, z, s, f, t, rf], i) => {
    if (t.length) c.setRGB(...t);
    else c.setHex(t);
    if (RF && rf) for (let k = 0; k < 4; k++) RF.set(rf, (i * 4 + k) * 3);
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
  if (RF) g.setAttribute("rof", new THREE.BufferAttribute(RF, 3));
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
    if (K === IMT) for (const k in PFM) if (PFM[k]) PFM[k].color.setRGB(GENV.value.x, GENV.value.y, GENV.value.z); // the real trees (17c), those half there too (they shone in the dark; user, 1.1.2027)
    // the pictures of the parks' things and of the cars give way to the real ones within 170 m in flight; on foot the
    // real ones fade out at 100-120 m and the far pass starts there, so no cut (it left a gap: things vanished, 25x)
    if (K.un) K.un.value = FLYING || K === IMT ? K.near || 0 : 0;
  }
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
    // trees (25k-flight-trees.js), each turned 2 or 4 ways: those of a row are not all the same (10 places on the sheet: all taken)
    for (const n of new Set([...FIRS, ...LEAFY])) for (let q = 0; q < pfTurns(n); q++) impShot(n, 0, (q * Math.PI) / 2, IMT);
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
    for (const nm of SUBM) add(nm, [0, 1, 2, 3], [0]); // (villages and parks: any house, any way round)
  } catch (e) {
    (window.ERRL = window.ERRL || []).push("impostors: " + e.message);
  }
}
