// ---- plane + vaccine flight ----
// the plane of polya-flight (user, 1.1.2027: "take the plane from polya"), built from numbers as there (planeKit), 1.52 times as
// big: 19 m wings as the old one (the Kenney plane ap-plane is gone). 1680 triangles, 2 draw calls, a light of its own as the
// trees (17c): flat sides by the slopes of the picture, a golden sun, a glint; GENV = time of day and rain.
// gr: it stands on the ground, on its tail wheel (nose 10 degrees up)
const PLK = { S: 1.52, g: null, m: null };
function plkGeo() {
  const red = 0xf02e23,
    scarlet = 0xd61c20,
    ice = 0xfffcf0,
    navy = 0x163548,
    chrome = 0xbfcfdb,
    TAU = Math.PI * 2;
  let P = [],
    C = [];
  const tone = (c, k) => [16, 8, 0].reduce((a, s) => a | (Math.min(255, Math.round(((c >> s) & 255) * k)) << s), 0),
    v = (p, c) => (P.push(p[0], p[1], p[2]), C.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)),
    tri = (a, b, c, k) => (v(a, k), v(b, k), v(c, k)),
    q = (a, b, c, d, k) => (tri(a, b, c, k), tri(a, c, d, k)),
    bake = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
      g.userData.keep = 1;
      P = [];
      C = [];
      return g;
    };
  function box(x, y, z, w, h, d, c) {
    const a = x - w / 2,
      b = x + w / 2,
      f = z - d / 2,
      g = z + d / 2,
      t = y + h;
    q([a, t, f], [b, t, f], [b, t, g], [a, t, g], c);
    q([a, t, f], [a, t, g], [a, y, g], [a, y, f], c);
    q([b, t, f], [b, t, g], [b, y, g], [b, y, f], c);
    q([a, t, f], [b, t, f], [b, y, f], [a, y, f], c);
    q([a, t, g], [b, t, g], [b, y, g], [a, y, g], c);
    q([a, y, f], [b, y, f], [b, y, g], [a, y, g], c);
  }
  function pipe(a, c, r, k, n = 7, r2 = r) {
    const u = new THREE.Vector3(...a),
      w = new THREE.Vector3(...c),
      t = w.clone().sub(u).normalize(),
      i = new THREE.Vector3(0, 1, 0);
    if (Math.abs(t.y) > 0.92) i.set(0, 0, 1);
    i.cross(t).normalize();
    const j = i.clone().cross(t).normalize(),
      ra = (p, g, e) => p.clone().addScaledVector(i, e * Math.cos(g)).addScaledVector(j, e * Math.sin(g)).toArray();
    for (let l = 0; l < n; l++) {
      const e = (TAU * l) / n,
        d = (TAU * (l + 1)) / n,
        p0 = ra(u, e, r),
        p1 = ra(u, d, r),
        p2 = ra(w, d, r2),
        p3 = ra(w, e, r2);
      q(p0, p1, p2, p3, k);
      tri(a, p0, p1, k);
      tri(c, p2, p3, k);
    }
  }
  // the body: cuts along it (z, half width, half height, middle); the nose looks to -z
  const body = [[-3.49, 0.29, 0.32, 0.02], [-3.27, 0.58, 0.54, 0.02], [-2.8, 0.72, 0.62, 0], [-1.83, 0.84, 0.7, 0.02], [-1.18, 0.88, 0.94, 0.11], [0.08, 0.85, 0.96, 0.14], [0.74, 0.75, 0.76, 0.08], [1.35, 0.62, 0.58, 0.02], [3.4, 0.32, 0.32, 0.12], [4.25, 0.19, 0.24, 0.18], [4.65, 0.09, 0.14, 0.18]],
    pt = ([z, w, h, y], k) => [w * Math.sin((k * Math.PI) / 8), y + h * Math.cos((k * Math.PI) / 8), z];
  for (let l = 0; l < body.length - 1; l++)
    for (let i = 0; i < 16; i++) {
      const s = i > 7 ? 15 - i : i;
      let c = ice;
      if (l <= 1) c = red;
      if (l >= 3 && l <= 5 && s <= 2) c = [0x759fb0, 0x29516a, 0x17384c][s];
      if (s === 3 || s === 4) c = red;
      if (s >= 5) c = l < 7 ? scarlet : ice;
      if (l >= 7 && s < 2) c = red;
      if (l === 6 && s === 0) c = 0x729caf;
      q(pt(body[l], i), pt(body[l], i + 1), pt(body[l + 1], i + 1), pt(body[l + 1], i), c);
    }
  for (const s of [-1, 1]) {
    for (const l of [4, 5, 6]) for (let i = 0; i < 3; i++) pipe(pt(body[l], s * i), pt(body[l], s * (i + 1)), 0.034, ice, 5);
    pipe([s * 0.65, 0.03, -1.19], [s * 3.97, 1.09, -1.09], 0.052, navy);
    pipe([s * 0.56, -0.28, -0.65], [s * 3.89, 1.09, -0.3], 0.046, navy);
    pipe([s * 0.43, -0.37, -1.5], [s * 1.2, -1.35, -1.47], 0.065, navy);
    pipe([s * 0.58, -0.22, -0.44], [s * 1.2, -1.35, -1.47], 0.045, navy);
    pipe([s * 1.11, -1.35, -1.47], [s * 1.3, -1.35, -1.47], 0.295, 0x233140, 12);
    pipe([s * 1.305, -1.35, -1.47], [s * 1.32, -1.35, -1.47], 0.14, chrome, 10);
    // a wing (tail: the small one): narrower to its tip, a little raised
    const foil = (tail) => {
      const f = tail ? 2.43 : 6.25,
        at = (t, e, dy = 0) => {
          const w = tail ? 0.26 : 0.16,
            z = (tail ? 3.04 : -1.85) + w * t + 0.1 * t * t + (tail ? 0.42 : 0.19) * t ** 5 + e * ((tail ? 1.4 : 2.01) - (tail ? 0.48 : 0.11) * t ** 2 - 0.18 * t ** 10);
          return [s * t * f, (tail ? 0.29 : 1.125) + t * (tail ? 0.055 : 0.22) + dy, z];
        },
        R = tail ? [0, 0.67, 0.735, 0.875, 0.96, 1] : [0, 0.12, 0.47, 0.695, 0.753, 0.783, 0.818, 0.925, 0.982, 1],
        H = tail ? 0.068 : 0.127,
        V = [0, 0.076, 0.28, 0.731, 0.751, 1],
        L = [0, H * 0.71, H, H * 0.43, H * 0.39, 0];
      for (let a = 1; a < R.length; a++) {
        const t = R[a - 1],
          u = R[a],
          c = (tail ? t >= 0.875 || t === 0.67 : t >= 0.818 || t === 0.753) ? red : ice;
        for (let e = 0; e < 5; e++)
          q(at(t, V[e], L[e]), at(u, V[e], L[e]), at(u, V[e + 1], L[e + 1]), at(t, V[e + 1], L[e + 1]), e === 3 && t < 0.925 && t > 0.1 ? (c === red ? scarlet : 0x94a7b1) : c);
        q(at(t, 0), at(t, 1), at(u, 1), at(u, 0), tone(c, 0.84));
        q(at(t, 1), at(u, 1), at(u, 1, -0.046), at(t, 1, -0.046), c === red ? scarlet : 0xc4ced0);
        if (a === R.length - 1) for (let e = 0; e < 5; e++) q(at(u, V[e]), at(u, V[e], L[e]), at(u, V[e + 1], L[e + 1]), at(u, V[e + 1]), scarlet);
      }
    };
    foil(false);
    foil(true);
    // the fin
    const fin = (y, z) => [s * (0.115 - 0.038 * y), y, z],
      mi = (p) => [-p[0], p[1], p[2]],
      f1 = fin(0.34, 2.69),
      f2 = fin(2.08, 3.88),
      f3 = fin(2.13, 4.47),
      f4 = fin(2.02, 4.61),
      f5 = fin(0.19, 4.66);
    q(f1, f2, f3, f5, red);
    tri(f3, f4, f5, red);
    q([s * 0.125, 0.62, 3.04], [s * 0.085, 1.52, 3.53], [s * 0.085, 1.19, 4.606], [s * 0.125, 0.37, 4.65], ice);
    q(f1, f2, mi(f2), mi(f1), red);
    q(f2, f3, f4, mi(f4), red);
    q(f5, f4, mi(f4), mi(f5), scarlet);
    box(s * 6.19, 1.31, -0.81, 0.117, 0.107, 0.27, s < 0 ? 0xff6254 : 0x27d6aa);
  }
  pipe([0, 0, -3.86], [0, 0, -3.45], 0.076, ice, 12, 0.346);
  pipe([0, 0, 3.89], [0, -0.49, 4.12], 0.049, navy);
  pipe([-0.064, -0.48, 4.11], [0.064, -0.48, 4.11], 0.174, 0x1e2c38, 10);
  const hull = bake();
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3,
      e = (b) => [Math.cos(b) * 1.37, Math.sin(b) * 1.37, 0];
    q([-0.06, 0, 0], e(a - 0.07), e(a + 0.051), [0.06, 0.06, 0], navy);
  }
  return [hull, bake()];
}
function plkMat() {
  if (PLK.m) return PLK.m;
  const m = (PLK.m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.extensions = { derivatives: true };
  m.customProgramCacheKey = () => "plk";
  m.defines = { HUP: 1 }; // (17d: it flies over the hills, it does not bend with them)
  m.onBeforeCompile = (sh) => {
    hillU(sh);
    sh.uniforms.uEnv = GENV;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLd;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLd=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLd;uniform vec3 uEnv;").replace(
      "#include <color_fragment>",
      `#include <color_fragment>
{vec3 n=normalize(cross(dFdx(vLd),dFdy(vLd)));const vec3 su=vec3(.487,.811,.324);
diffuseColor.rgb=uEnv*(diffuseColor.rgb*mix(vec3(.56,.58,.68),vec3(1.12,.973,.777),smoothstep(-.81,.56,dot(n,su)))+vec3(.42,.289,.123)*pow(max(0.,dot(reflect(normalize(vLd),n),su)),24.));}`,
    );
  };
  return m;
}
function mkPlane(gr) {
  const o = G(),
    w = G(),
    S = PLK.S;
  if (!PLK.g) PLK.g = plkGeo();
  const [a, b] = PLK.g.map((g) => {
    const m = new THREE.Mesh(g, plkMat());
    m.frustumCulled = false;
    w.add(m);
    return m;
  });
  b.position.z = -3.55;
  w.rotation.y = Math.PI; // (our planes look to +z)
  w.scale.setScalar(S);
  w.position.y = 1.645 * S; // the wheels on the ground
  if (gr) {
    // on the ground: round the wheels until the tail wheel stands too
    const t = G(),
      z = 1.47 * S;
    w.position.z = -z;
    t.position.z = z;
    t.rotation.x = -0.1757;
    t.add(w);
    o.add(t);
  } else o.add(w);
  o.userData.prop = b;
  return o;
}
function buildPlane(g) {
  PLANE.g = g;
  if (PARKED || FLYING) g.visible = false;
  const p = mkPlane(1);
  p.rotation.y = PLANE.h;
  g.add(p);
  PLOBS.length = 0;
  // along the body and at the wheels, not one big circle: under the high wings a car and the hero pass
  const L = [[0, -6.6, 0.5], [0, -5.6, 0.7], [0, -4.2, 0.8], [0, -3, 0.9], [0, -1.6, 1.1], [0, -0.2, 1.4], [0, 1.4, 1.4], [0, 2.8, 1.3], [0, 4.2, 1.1], [0, 5.4, 0.7]];
  for (const s of [-1, 1]) L.push([1.9 * s, 2.2, 0.5], [1.3 * s, -5.7, 0.8], [2.7 * s, -5.7, 0.8]); // the wheels, the small wing at the tail (1.5 m up)
  for (const [x, z, r] of L) {
    ob(g, x, z, r, "plane");
    const o = obstacles[obstacles.length - 1];
    o.r0 = r;
    PLOBS.push(o);
  }
  planeObs();
}
// the plane's collisions: only while it stands there (flown away or landed elsewhere it left an invisible wall)
const PLOBS = [];
function planeObs() {
  const on = PLANE.g && PLANE.g.visible;
  for (const o of PLOBS) o.r = on ? o.r0 : -99;
}
// the runway: asphalt, white markings, a taxiway to the workshop, lamps along the edges and a windsock, all in one mesh.
// far: the mockup for the plane, its layers further apart (else they flicker from a distance)
function stripPut(g, far) {
  const q = new THREE.Group(),
    W = STRIP.w,
    L = STRIP.l,
    k = far ? 0.25 : 0.08,
    add = (geo, c, x, y, z) => {
      const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 0 }));
      m.position.set(x, y, z);
      q.add(m);
      return m;
    },
    flat = (w, d, x, z, c, n) => add(Bx(w, k * n, d), c, x, (k * n) / 2, z);
  flat(W, L, 0, 0, 0x4a4d55, 1);
  flat(24, 9, W / 2 + 12, 75, 0x565a63, 0.8); // to the back of the workshop
  for (const s of [-1, 1]) {
    flat(0.35, L - 2, s * (W / 2 - 0.7), 0, 0xe9e9e2, 2);
    for (let i = 0; i < 6; i++) flat(1.1, 9, (i - 2.5) * 2.4, s * (L / 2 - 8), 0xe9e9e2, 2); // piano keys
  }
  for (let z = -L / 2 + 20; z < L / 2 - 18; z += 12) flat(0.5, 6, 0, z + 3, 0xe9e9e2, 2);
  for (let z = -L / 2; z <= L / 2; z += 20)
    for (const s of [-1, 1]) add(Bx(0.35, 0.5, 0.35), 0xffd24a, s * (W / 2 + 1), 0.25, z);
  add(Cy(0.09, 0.12, 6, 6), 0xd8dade, -W / 2 - 7, 3, 70);
  for (let i = 0; i < 4; i++) {
    const c = add(Cy(0.5 - i * 0.07, 0.43 - i * 0.07, 0.8, 8), i % 2 ? 0xf4f4f0 : 0xe8602a, -W / 2 - 6.4 + i * 0.8, 5.7 - i * 0.08, 70);
    c.rotation.z = Math.PI / 2 - 0.1;
  }
  mergeFar(q);
  g.add(q);
}
function buildStrip(g) {
  stripPut(g, 0);
  ob(g, -STRIP.w / 2 - 7, 70, 0.4, "runway");
}
var PARKED = null;
// an enemy within 5 m: no getting into a car or the plane (the buttons Drive / Board do not show)
function foeClose() {
  for (const f of foes)
    if (!f.dead && f.m.visible && Math.hypot(f.m.position.x - pl.position.x, f.m.position.z - pl.position.z) < 5) return true;
  return false;
}
const nearPlane = () =>
  !foeClose() &&
  ((PLANE.g &&
    PLANE.g.visible &&
    PLANE.g.parent &&
    Math.hypot(PLANE.x - pl.position.x, PLANE.z - pl.position.z) < 12) ||
    (PARKED && !FLYING && Math.hypot(PARKED.x - pl.position.x, PARKED.z - pl.position.z) < 9));
var FLYING = false;
const FLY = {},
  FLA = { lo: 25, hi: 150 }; // from what height to what height one flies (the user, 30.12.2026; before 45 to 100)
const SPT = [
    ["Cryo center", -1000, 0, 70],
    ["Police station", -496, -48, 60],
    ["Hospital", 1000, 0, 60],
    ["Armory", 496, 48, 50],
    ["Biolab", 0, 1016, 60],
    ["Demo site", -540, 1928, 60],
    ["Birch Park", -400, -480, 60],
    ["Sunset Park", 400, 480, 60],
    ["Alien nest", SHIP.x, SHIP.z, 70],
    ["Supermarket", 2000, -40, 60],
    ["Alien ship", 4000, -40, 70],
    ["Military base", -400, -5040, 80],
  ].map((a) => ({ id: a[0], x: a[1], z: a[2], r: a[3] })),
  FZ = [
    [0, 0],
    [704, 0],
    [0, 512],
    [-704, 0],
  ],
  CELL = 40,
  CKM = (CELL * CELL) / 1e6,
  TANK = 2,
  NEED = SPT.length;
let VEHH = 0;
const FHID = [],
  PHID = [];
const TKC = { wood: 4, stone: 4, crystal: 2 };
function sprayOrd() {
  if (!FLY.ord || FLY.ord.length != SPT.length || !SPT.every((t) => FLY.ord.includes(t.id))) {
    const a = SPT.map((t) => t.id);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    FLY.ord = a;
  }
  return FLY.ord.map((id) => SPT.find((t) => t.id == id));
}
function sprayNext() {
  return sprayOrd().find((t) => !(FLY.cells && FLY.cells.has(t.id))) || null;
}
function tankNeed() {
  return Object.keys(TKC)
    .map((k) => Math.min(inv[k] || 0, TKC[k]) + "/" + TKC[k] + RU[k])
    .join(" ");
}
function tankTask() {
  return Q.s == 6 && FLY.cells && FLY.tank <= 0 && FLY.area < NEED - 0.01 && !((inv.tank || 0) > 0);
}
const WAR = {
    left: 1000,
    kt: { crawler: 0, phantom: 0, brute: 0, spitter: 0, burster: 0 },
    boss: null,
    boost: 0,
  },
  KTYPES = ["crawler", "phantom", "brute", "spitter", "burster"],
  RKT = [];
let BOMBM = null;
function ktDone() {
  return KTYPES.every((k) => WAR.kt[k] >= 10);
}
function warKill(f) {
  if (f.boss) return;
  if (Q.s >= 7) WAR.left = Math.max(Q.s >= 14 ? 0 : 20, WAR.left - 1);
  if (Q.s == 9 && JOHN.s == 1 && f.type == "brute" && (WAR.jb || 0) < 20) {
    WAR.jb = (WAR.jb || 0) + 1;
    say(WAR.jb >= 20 ? "20 brutes! Go back to Captain John at the military base" : "Brutes for John: " + WAR.jb + "/20");
  }
  if (WAR.kts && WAR.kt[f.type] != null && WAR.kt[f.type] < 10) {
    WAR.kt[f.type]++;
    if (WAR.kt[f.type] == 10) say("Enough " + f.type + " tissue");
  }
}
function warBoost() {
  if (WAR.boost) return;
  WAR.boost = 1;
  for (let i = 0; i < 6; i++) {
    addFoe();
    const f = foes[foes.length - 1];
    assignType(f, foes.length - 1);
    skinFoe(f);
  }
}
const BTEXD =
  "data:image/png;base64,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";
let BTEX = null;
const BOSSPH = 1;
let BOSST = null;
function bossTex() {
  if (BOSST) return BOSST;
  const im = ktex.image;
  if (!im || !im.width) return null;
  try {
    const cv = document.createElement("canvas");
    cv.width = im.width;
    cv.height = im.height;
    const x = cv.getContext("2d");
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height),
      q = d.data,
      k = im.width / 512;
    for (let i = 0; i < q.length; i += 4) {
      q[i] = q[i] * 0.54;
      q[i + 1] = q[i + 1] * 0.086;
      q[i + 2] = q[i + 2] * 0.086;
    }
    x.putImageData(d, 0, 0);
    x.fillStyle = "#ff1a24";
    x.fillRect(Math.floor(496 * k), Math.floor(496 * k), Math.ceil(16 * k), Math.ceil(16 * k));
    x.fillStyle = "#3d0509";
    x.fillRect(Math.floor(472 * k), Math.floor(496 * k), Math.ceil(16 * k), Math.ceil(16 * k));
    x.fillStyle = "#000";
    x.fillRect(Math.floor(448 * k), Math.floor(496 * k), Math.ceil(16 * k), Math.ceil(16 * k));
    const t = new THREE.CanvasTexture(cv);
    t.encoding = ktex.encoding;
    t.flipY = false;
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    BOSST = t;
    return t;
  } catch (e) {
    return null;
  }
}
function bossSkin(root) {
  if (BOSSPH) {
    const bt = bossTex();
    root.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      o.frustumCulled = false;
      const m = o.material.clone();
      m.fog = false; // the boss stays visible through the fog
      if (bt) {
        m.map = bt;
        m.color.setHex(0xffffff);
        try {
          const g = o.geometry.clone(),
            ps = g.attributes.position,
            uv = g.attributes.uv;
          for (let i = 0; i < ps.count; i++) {
            const u = uv.getX(i) * 512,
              px = ps.getX(i),
              py = ps.getY(i),
              pz = ps.getZ(i);
            if (
              u >= 424 &&
              u <= 442 &&
              pz > 0.2 &&
              Math.abs(px) >= 0.02 &&
              Math.abs(px) <= 0.145 &&
              py >= 0.44 &&
              py <= 0.512
            ) {
              uv.setXY(i, 504 / 512, 504 / 512); // eyes: the scarlet palette cell
            } else if (
              u >= 424 &&
              u <= 442 &&
              pz > 0.2 &&
              Math.abs(px) <= 0.05 &&
              py >= 0.375 &&
              py <= 0.416
            ) {
              uv.setXY(i, 480 / 512, 504 / 512);
            }
          }
          uv.needsUpdate = true;
          o.geometry = g;
        } catch (e) {}
      } else m.color.setHex(0x8a1620);
      m.needsUpdate = true;
      o.material = m;
    });
    return;
  }
  if (!BTEX) {
    BTEX = new THREE.TextureLoader().load(BTEXD);
    BTEX.wrapS = BTEX.wrapT = THREE.RepeatWrapping;
  }
  root.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    o.frustumCulled = false;
    const m = o.material.clone();
    m.map = BTEX;
    if (m.color) m.color.set(0xffffff);
    m.emissiveMap = BTEX;
    if (m.emissive) m.emissive.setRGB(0.6, 0.6, 0.6);
    m.needsUpdate = true;
    o.material = m;
    try {
      const g = o.geometry.clone(),
        ps = g.attributes.position;
      g.computeBoundingBox();
      const bb = g.boundingBox,
        h = Math.max(bb.max.y - bb.min.y, 0.01),
        uv = new Float32Array(ps.count * 2);
      for (let i = 0; i < ps.count; i++) {
        uv[i * 2] = (Math.atan2(ps.getX(i), ps.getZ(i)) / 6.2832 + 0.5) * 2;
        uv[i * 2 + 1] = ((ps.getY(i) - bb.min.y) / h) * 1.6;
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      o.geometry = g;
    } catch (e) {}
  });
}
// two glowing scarlet eyes on the head of the boss model (placed from its bounding box)
function bossEyes(f) {
  return; // eyes come from the palette now (see bossTex)
  try {
    const sk = f.sk;
    if (!sk || !sk.children[0]) return;
    f.m.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(sk.children[0]),
      lo = sk.worldToLocal(bb.min.clone()),
      hi = sk.worldToLocal(bb.max.clone()),
      w = hi.x - lo.x,
      h = hi.y - lo.y,
      mat = new THREE.MeshBasicMaterial({ color: 0xff1020 }),
      halo = new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.35, depthWrite: false });
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(h * 0.045, 10, 8), mat);
      e.position.set((lo.x + hi.x) / 2 + sx * w * 0.19, lo.y + h * 0.78, hi.z - h * 0.02);
      const g = new THREE.Mesh(new THREE.SphereGeometry(h * 0.075, 10, 8), halo);
      e.add(g);
      sk.add(e);
    }
  } catch (err) {}
}
// boss skeleton animation: walk / sprint / idle as the base, one-shot clips for each ability, die on death
function bossClip(f, n) {
  if (!f.mx || !f.en || !kanim[f.en]) return null;
  f._bac = f._bac || {};
  if (f._bac[n] === undefined) {
    const cl = THREE.AnimationClip.findByName(kanim[f.en], n);
    f._bac[n] = cl ? f.mx.clipAction(cl) : null;
  }
  return f._bac[n];
}
function bossPlay(f, n, once, ts) {
  const a = bossClip(f, n);
  if (!a) return 0;
  ts = ts || 1;
  if (f._bcur === a && !once) return 1;
  if (f._bcur && f._bcur !== a) f._bcur.fadeOut(0.15);
  a.reset();
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  a.clampWhenFinished = !!once;
  a.setEffectiveTimeScale(ts);
  a.setEffectiveWeight(1);
  a.fadeIn(0.15).play();
  f._bcur = a;
  return a.getClip().duration / ts;
}
// a shot or a blow pushes an enemy back, away from the hero: KNOCK metres for each point of damage (moved in the enemy loop)
const KNOCK = 0.5;
function foePush(f, ux, uz, dm) {
  f.kx = (f.kx || 0) + ux * dm * KNOCK;
  f.kz = (f.kz || 0) + uz * dm * KNOCK;
  f.vx = f.vz = 0; // (a leap is cut short)
  if (!f.boss) f.tw = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 2); // rad/s: ~25 degrees to a random side
}
// the first hit on an enemy: for 0.7 s it stops and throws up its right arm, its left one or both (one of the three at
// random); a boss does it without stopping. A new enemy (full health again) reacts anew
const HURTC = ["holding-right", "holding-left", "holding-both"];
function foeHurt(f, dt) {
  if (f._hw === undefined || f.hp > f._hw) {
    // killed in this pose and back again as the same kind: it used to keep the pose for good and slide over the ground
    if (f.hr > 0) bossPlay(f, "walk");
    f.hr1 = f.hr = 0;
  }
  else if (f.hp < f._hw && f.hp > 0 && !f.hr1) {
    f.hr1 = 1;
    const n = HURTC[Math.floor(Math.random() * 3)];
    if (f.boss) f._hq = n;
    else if (bossPlay(f, n, 1, 0.5)) f.hr = 0.7;
  }
  f._hw = f.hp;
  if (f.hr > 0 && (f.hr -= dt) <= 0) bossPlay(f, "walk");
}
// the clips of running play 1.5 times slower than before (the user, 19.12.2026); the speed over the ground is the same
const RUNTS = (sp) => Math.max(0.6, Math.min(1.2, sp / 7.5));
// an ordinary alien runs when it chases, walks when it strolls, stands when it stands (sp: its speed, m/s); a crawler's
// leap and the first hit play their own clips. The limits lie apart, so that it does not change its gait back and forth
function foeAnim(f, sp, dt) {
  if (!f.mx || f.hr > 0 || (f.jp > 0 && (f.jp -= dt) > 0)) return;
  const a = f._bcur,
    c = a ? a.getClip().name : "";
  let n = sp > (c == "sprint" ? 2 : 2.7) ? "sprint" : sp > (c == "idle" ? 0.5 : 0.25) ? "walk" : "idle";
  if (f.type == "brute") {
    // too heavy to run: it always walks, with quicker steps when it goes faster
    if (n == "sprint") n = "walk";
    if (c == "walk") a.timeScale = Math.max(0.8, Math.min(1.33, sp / 3));
  } else if (c == "walk") a.timeScale = Math.max(0.8, Math.min(1.6, sp / 1.3)); // (the steps keep up with the speed)
  if (c == "sprint") a.timeScale = RUNTS(sp); // (all the time: it starts slowly and speeds up)
  if (c == n) return;
  bossPlay(f, n, 0, n == "sprint" ? RUNTS(sp) : 1);
}
function bossAnimUpd(f, dt) {
  if (!f.mx || f.dead) return;
  const p = f.m.position,
    d = Math.hypot(pl.position.x - p.x, pl.position.z - p.z),
    sp = f._ax === undefined ? 0 : Math.hypot(p.x - f._ax, p.z - f._az) / Math.max(dt, 0.001);
  f._ax = p.x;
  f._az = p.z;
  let dur = 0;
  if (f.type == "brute" && f.wd > 0 && !f._wd0) dur = bossPlay(f, "attack-melee-right", 1, 0.47); // slam wind-up 0.9 s
  else if (f.type == "burster" && f.fz > 0 && !f._fz0) dur = bossPlay(f, "emote-yes", 1, 0.48); // swelling 1.4 s
  else if (f.type == "spitter" && f.cd > (f._cd0 || 0) + 1.5) dur = bossPlay(f, "holding-both-shoot", 1, 0.5); // shot
  else if (f.type == "crawler" && f.pc > (f._pc0 || 0) + 1.5) dur = bossPlay(f, "jump", 1, 1); // leap
  else if (f.type == "phantom" && f.bs > 0 && !(f._bs0 > 0)) {
    dur = bossPlay(f, "crouch", 1, 1); // vanishing: held until it reappears
    f._bhold = 1;
  } else if (f._hq && !(f._bol > 0)) {
    dur = bossPlay(f, f._hq, 1, 0.28); // the first hit (foeHurt)
    f._hq = null;
  }
  f._wd0 = f.wd > 0;
  f._fz0 = f.fz > 0;
  f._cd0 = f.cd || 0;
  f._pc0 = f.pc || 0;
  f._bs0 = f.bs;
  if (dur) {
    f._bol = f._bhold ? 99 : dur;
    f._bname = null;
  }
  if (f._bhold && !(f.bs > 0)) {
    f._bhold = 0;
    f._bol = 0;
  }
  if (f._bol > 0) {
    f._bol -= dt;
    if (f._bol > 0) return;
    f._bname = null;
  }
  const nm = sp < 0.4 ? "idle" : d > 14 && sp > 3 ? "sprint" : "walk";
  if (f._bname !== nm) {
    f._bname = nm;
    bossPlay(f, nm, 0, nm == "sprint" ? 0.4 : 0.6);
  }
}
function bossTick(f, dt) {
  bossAnimUpd(f, dt);
  f.abT = (f.abT == null ? 5 : f.abT) - dt;
  if (f.abT <= 0) {
    f.abT = 5;
    const o = KTYPES.filter((k) => k != f.type);
    f.type = o[Math.floor(R() * o.length)];
    f.bs = 0;
    f.fz = 0;
    f.wd = 0;
    f.pc = 0;
    f.sl = 0;
    f.bk = null;
    f.m.visible = !FLYING;
    f.m.scale.setScalar(f.bsc);
    sparks(f.m.position.x, 2, f.m.position.z, 0x4a6aff, 16);
    say("The monster uses " + f.type + " power");
  }
}
// victory party: people come out into the street and fireworks fill the sky
var CEL = null;
const FWC = [0xff3040, 0xffd24a, 0x4aa8ff, 0x6aff7a, 0xff7af0, 0xffffff, 0xff9a30];
function celebrate() {
  if (CEL) return;
  CEL = { t: 0, n: 0, sp: 0, fw: 0, ppl: [] };
  say("The monsters are gone! People are coming out of their houses");
}
function celebUpd(dt) {
  // the game is won: no monster stays on the streets (also after a reload)
  if (Q.s >= 18)
    for (const f of foes)
      if (!(f.dead >= 1e9)) {
        f.dead = 1e9;
        f.m.visible = false;
      }
  if (!CEL || INSIDE) return;
  CEL.t += dt;
  const px = pl.position.x,
    pz = pl.position.z,
    gy = (x, z) => H(x, z);
  // people run out and cheer around the player
  CEL.sp -= dt;
  // after the final win: a small crowd, even smaller out in the woods and fields
  const cap = Q.s >= 18 ? (endPlace(px, pz) ? 10 : 3) : 40;
  if (CEL.n < cap && CEL.sp <= 0) {
    CEL.sp = 0.2;
    CEL.n++;
    try {
      const a = R() * 6.283,
        d0 = 45 + R() * 25,
        k = SMODELS.filter((q) => kmodels[q]),
        m = hum(k[CEL.n % k.length], 1.75 + R() * 0.45, "walk", 1.4),
        ta = R() * 6.283,
        td = 5 + R() * 18;
      m.position.set(px + Math.cos(a) * d0, 0, pz + Math.sin(a) * d0);
      scene.add(m);
      const arms = [];
      m.traverse((o) => {
        if (o.name == "arm-left" || o.name == "arm-right") arms.push([o, o.position.x >= 0 ? 1 : -1]);
      });
      CEL.ppl.push({ m, arms, tx: px + Math.cos(ta) * td, tz: pz + Math.sin(ta) * td, ph: R() * 6.283, at: 0 });
    } catch (e) {}
  }
  for (let i = CEL.ppl.length - 1; i >= 0; i--) {
    const q = CEL.ppl[i];
    // after the final win they cheer for 15-20 s, then go for a slow walk (they join the strolling people)
    if (Q.s >= 18 && q.at && (q.jt = (q.jt === undefined ? 15 + R() * 5 : q.jt) - dt) <= 0) {
      CEL.ppl.splice(i, 1);
      const w = {
        m: q.m,
        arms: q.arms.map(([a, s]) => [a, s, 0, 0]),
        ac: q.m.userData.mx && q.m.userData.mx._actions && q.m.userData.mx._actions[0],
        h: R() * 6.283,
        ht: 3,
        jt: 0,
        seen: 1,
        ph: q.ph,
        k: (R() * 1e6) | 0,
        pr: null,
        hg: 0,
        hgT: 10,
      };
      for (const [a] of w.arms) a.rotation.set(a.rotation.x, a.rotation.y, 0);
      if (w.ac) {
        w.ac.timeScale = 0.6;
        w.ac.play();
      }
      ENDW.list.push(w);
      continue;
    }
    const p = q.m.position,
      dx = q.tx - p.x,
      dz = q.tz - p.z,
      d = Math.hypot(dx, dz);
    if (d > 0.6 && !q.at) {
      p.x += (dx / d) * 4.8 * dt;
      p.z += (dz / d) * 4.8 * dt;
      q.m.rotation.y = Math.atan2(dx, dz);
      p.y = gy(p.x, p.z);
    } else {
      if (!q.at) {
        q.at = 1;
        // stop the walk clip so the arms can be posed by hand
        if (q.m.userData.mx) q.m.userData.mx.stopAllAction();
      }
      // both arms up, waving
      for (const [a, s] of q.arms) a.rotation.z = s * (2.5 + 0.5 * Math.sin(CEL.t * 11 + q.ph));
      q.m.rotation.y = Math.atan2(px - p.x, pz - p.z);
      p.y = gy(p.x, p.z) + Math.abs(Math.sin(CEL.t * 5 + q.ph)) * 0.7;
    }
  }
  // fireworks
  CEL.fw -= dt;
  if (CEL.fw <= 0 && CEL.t < 60) {
    CEL.fw = 0.3 + R() * 0.4;
    const a = R() * 6.283,
      d = 25 + R() * 55,
      cx = px + Math.cos(a) * d,
      cz = pz + Math.sin(a) * d,
      cy = 24 + R() * 24,
      col = FWC[(R() * FWC.length) | 0];
    for (let i = 0; i < 44; i++) {
      const u = R() * 6.283,
        v = Math.acos(2 * R() - 1),
        s = 9 + R() * 6;
      bit(cx, cy, cz, Math.sin(v) * Math.cos(u) * s, Math.cos(v) * s, Math.sin(v) * Math.sin(u) * s, 1.6 + R() * 0.5, 4, col, 7, 0.8, 0.6); // (09)
    }
  }
}
function finishGame(msg) {
  celebrate();
  Q.s = 16;
  INF = true;
  CRS.on = false;
  crBanner("");
  say(msg || "The monster is dead!");
  setTimeout(() => {
    $("end").style.display = "flex";
  }, 14000);
}
function bossDown(f) {
  f.dead = 1e9;
  // falls over (die clip), then disappears with the explosion
  f.m.visible = !FLYING;
  if (bossPlay(f, "die", 1, 0.25)) setTimeout(() => (f.m.visible = false), 1500);
  else f.m.visible = false;
  const bi = BOSSES.indexOf(f);
  if (bi >= 0) BOSSES.splice(bi, 1);
  WAR.boss = BOSSES[0] || null;
  if (f.nest) {
    f.nest.boss = null;
    f.nest.done = 1; // this monster is killed for good (saved)
    podsInit(); // its nest is open now: the capsules can be broken and the nest blown up (27-endgame.js)
  }
  INF = true;
  try {
    saveGame();
  } catch (e) {}
  const p = f.m.position;
  boom(p.x, p.z, 0x3a5aff, 3);
  for (let i = 0; i < 30; i++)
    setTimeout(
      () =>
        sparks(
          p.x + (Math.random() - 0.5) * 14,
          1 + Math.random() * 6,
          p.z + (Math.random() - 0.5) * 14,
          [0x3a5aff, 0x9ab0ff, 0xffffff][i % 3],
          10,
        ),
      i * 90,
    );
  const left = BOSSES.length;
  if (CHAIN) {
    const nx = nestFree();
    if (nx.length) {
      say("The monster is dead! But another egg is cracking open far away...");
      setTimeout(() => spawnBoss(nx[Math.floor(R() * nx.length)]), 3000);
      return;
    }
  }
  if (left > 0) {
    say("A monster is dead! " + left + " left");
    return;
  }
  if (CHAIN || Q.s >= 14) {
    rescueStart(); // next: free the captives in the nests, then blow the nests up
    return;
  }
  celebrate();
  say("The monsters are dead. The people are safe");
}
function hatch() {
  if (Q.s != 14 || CHAIN) return;
  Q.s = 15;
  CHAIN = true;
  for (const o of foes) {
    if (!o.boss) {
      o.dead = 1e9;
      o.m.visible = false;
    }
  }
  const nx = nestFree();
  if (!nx.length) {
    rescueStart();
    return;
  }
  const sv = nx.filter((q) => PENDB[q.id]);
  if (sv.length) for (const q of sv) spawnBoss(q); // after a reload the living monsters come back with their health
  else spawnBoss(nx[Math.floor(R() * nx.length)]);
  say("The ground shakes: an egg cracks open and a huge dark monster hatches!");
  setTimeout(
    () =>
      say("Rocket launcher (" + prTxt(PRC.launcher) + ") kills it fast. When it dies, a new one hatches from another nest"),
    3500,
  );
}
function rocketHit() {
  if (GUN.cur != "rocket" || !gear.launcher) return false;
  cd = 0.6;
  if (!(inv.rkt > 0)) return true;
  if (!heroOut()) return true;
  heldKick("rocket"); // (25za)
  inv.rkt--;
  const cp = Math.cos(pitch),
    dx = -Math.sin(yaw) * cp,
    dy = Math.sin(pitch),
    dz = -Math.cos(yaw) * cp;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), M(0xffa21c, 0xff6a00));
  m.position.set(pl.position.x + dx * 1.5, pl.position.y + 1.3 + dy * 1.5, pl.position.z + dz * 1.5);
  scene.add(m);
  RKT.push({ m, dx, dy, dz, d: 0 });
  ui();
  return true;
}
// damage falls off in a straight line to nothing at 30 m: 99 at the centre (boss 60), half of it at 15 m
const RKR = 30;
function rocketBlast(x, z) {
  boom(x, z, 0xffa21c, 3);
  slam({ m: { position: { x, z } }, boss: 0 }, RKR); // the visible blast wave out to 30 m
  for (const f of foes) {
    if (f.dead > 0) continue;
    const d = Math.hypot(f.m.position.x - x, f.m.position.z - z);
    if (d >= RKR) continue;
    f.hp -= (f.boss ? 60 : 99) * (1 - d / RKR);
    if (f.hp <= 0) {
      f.hp = 0;
      f.dead = 10;
      f.m.visible = false;
      dropFor(f);
    }
  }
  pBlast(x, z, RKR, 99, "rocket"); // people caught in it (25h-people.js)
}
function rktUpd(dt) {
  for (let i = RKT.length - 1; i >= 0; i--) {
    const r = RKT[i],
      m = r.m,
      st = Math.min(80 * dt, 100 - r.d);
    m.position.x += r.dx * st;
    m.position.y += r.dy * st;
    m.position.z += r.dz * st;
    r.d += st;
    sparks(m.position.x, m.position.y, m.position.z, 0xffcf5a, 1);
    const x = m.position.x,
      y = m.position.y,
      z = m.position.z;
    let hit = r.d >= 100 || y <= H(x, z) + 0.2;
    if (!hit)
      for (const f of foes)
        if (f.dead <= 0 && Math.hypot(f.m.position.x - x, f.m.position.z - z) < (f.boss ? 5 : 1.6) && y < 6) {
          hit = true;
          break;
        }
    if (!hit)
      for (const o of obstacles)
        if (o.r && !(o.n && o.n.type != "wood") && Math.hypot(o.x - x, o.z - z) < o.r + 0.4 && y < 8) {
          hit = true;
          break;
        }
    if (hit) {
      scene.remove(m);
      RKT.splice(i, 1);
      rocketBlast(x, z);
    }
  }
}
const inZone = (x, z) => FZ.some((c) => Math.hypot(c[0] - x, c[1] - z) < 1000);
function startFlight() {
  FLY.home = false;
  FLY.tgt = null;
  const pm = mkPlane();
  scene.add(pm);
  FLY.m = pm;
  FLY.h = PLANE.h;
  FLY.alt = 0.7;
  FLY.take = 0;
  FLY.kx = FLY.kz = 0;
  FLY.sp = false;
  FLY.t = 0;
  FLY.bs = FLY.bs || [];
  if (!FLY.cells) {
    FLY.cells = new Set();
    FLY.area = 0;
    FLY.tank = 0;
    FLY.used = 1;
  }
  FLY.fin = 0;
  FLY.msg = 0;
  FLY.sp = false; // the spray is off after take-off: switch it on with the button
  let sx0 = PLANE.x,
    sz0 = PLANE.z;
  if (PARKED && Math.hypot(PARKED.x - pl.position.x, PARKED.z - pl.position.z) < 9) {
    sx0 = PARKED.x;
    sz0 = PARKED.z;
    FLY.h = PARKED.yaw;
    FLY.alt = 0.7;
  }
  if (PARKED) {
    scene.remove(PARKED.m);
    PARKED = null;
  }
  FLY.m.position.set(sx0, FLY.alt, sz0);
  FLYING = true;
  ui();
  if (PLANE.g) PLANE.g.visible = false;
  say(
    "You fly the plane! Stick: turn / up-down = dive/climb. Spray button. Fly over every known place with the spray on (towns, farms" + (shipGone() ? ")" : ", the alien nest and ship)"),
  );
}
// the spray works up to 60 m: switched on higher up, the plane goes down to 50 m by itself (the user, 19.12.2026).
// Pulling the stick to climb or switching the spray off stops that
function sprayOn(on) {
  FLY.sp = on;
  FLY.dn = on && FLY.alt > 60;
  if (FLY.dn) say("Going down to 50 m to spray");
}
function flightUpd(dt) {
  const sx = jx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    sz = jz + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  // moving the stick (or the keys) while the autopilot flies home / lands takes the control back
  if (FLY.home && (Math.abs(sx) > 0.2 || Math.abs(sz) > 0.2)) goManual();
  // the stick as the plane feels it: full turn / climb / roll builds up in 0.25 s, not at once
  const ks = dt / 0.25,
    kx0 = FLY.kx || 0,
    kz0 = FLY.kz || 0;
  FLY.kx = kx0 + Math.max(-ks, Math.min(ks, (FLY.home ? 0 : sx) - kx0));
  FLY.kz = kz0 + Math.max(-ks, Math.min(ks, (FLY.home ? 0 : sz) - kz0));
  let sp = 60 + Math.max(0, Math.min(55, FLY.alt - 45)) * 1.09;
  const SP0 = sp,
    m = FLY.m;
  if (PLANE.g && PLANE.g.visible) PLANE.g.visible = false;
  setTx($("exv"), FLY.home ? "User" : "Home");
  if (!FLY.home) {
    const rp = landSpot(m.position.x, m.position.z, FLY.h),
      on = !!rp && FLY.alt <= 60,
      b = $("land");
    if (on !== FLY.cl) {
      FLY.cl = on;
      b.style.display = on ? "block" : "none";
    }
  } else if (FLY.cl) {
    FLY.cl = false;
    $("land").style.display = "none";
  }
  if (FLY.home) {
    // home: first to a point north of the runway, in line with it, then straight down onto it
    const N0 = STRIP.z - STRIP.l / 2;
    if (!FLY.tgt && !FLY.apr) {
      const ax = STRIP.x - m.position.x,
        az = N0 - 350 - m.position.z;
      if (Math.hypot(ax, az) < 70 || (Math.abs(ax) < 25 && m.position.z < N0 - 120 && m.position.z > N0 - 900 && Math.cos(FLY.h) > 0.9)) FLY.apr = 1;
    }
    const T = FLY.tgt || (FLY.apr ? PLANE : { x: STRIP.x, z: N0 - 350 }),
      dx = T.x - m.position.x,
      dz = T.z - m.position.z,
      dist = Math.hypot(dx, dz);
    // coming in: steer for the runway's middle line 80 m ahead, so that the plane is on it before it touches down
    const ln = !FLY.tgt && FLY.apr && PLANE.z - m.position.z > 80;
    let df = (ln ? Math.atan2(STRIP.x - m.position.x, 80) : Math.atan2(dx, dz)) - FLY.h;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    {
      const tr = (dist < 150 && (FLY.tgt || FLY.apr) ? 4 : 1.3) * dt;
      FLY.h += Math.max(-tr, Math.min(tr, df));
    }
    FLY.sp = false;
    if (FLY.tgt) {
      if (FLY.tgt.st) FLY.alt = Math.max(0.7, Math.min(FLY.alt, Math.max(dist * 0.12, FLY.alt - dt * 16))); // down onto the runway, without a jump
      else {
        FLY.alt = Math.max(1.5, Math.min(FLY.alt, dist * 0.12 + 1.5));
        if (dist < 250 && FLY.alt > 8) FLY.alt -= dt * 8;
      }
    } else if (FLY.apr) {
      // touches down 20 m into the runway and rolls to the plane's stand
      const al = 0.7 + Math.max(0, N0 + 20 - m.position.z) * 0.13;
      FLY.alt += Math.max(-dt * 14, Math.min(dt * 6, al - FLY.alt));
    }
    sp = (FLY.tgt || FLY.apr) && dist < 90 ? Math.max(10, Math.min(30, dist * 0.5)) : SP0;
    if (FLY.tgt ? dist < 10 : FLY.apr && dist < 14) {
      FLY.tgt ? landRoad() : landFlight();
      return;
    }
  } else if (FLY.take < 4) {
    FLY.take += dt;
    sp = Math.min(60, 5 + FLY.take * 16);
    if (FLY.take > 1.5) FLY.alt = Math.min(45, FLY.alt + dt * 12);
  } else {
    FLY.h -= FLY.kx * dt * 0.9;
    if (FLY.dn && (!FLY.sp || sz > 0.3 || FLY.alt <= 50)) FLY.dn = false;
    if (FLY.dn) FLY.alt = Math.max(50, FLY.alt - dt * Math.min(16, 3 + (FLY.alt - 50) * 1.2));
    else FLY.alt = Math.max(FLA.lo, Math.min(FLA.hi, FLY.alt + FLY.kz * dt * 14));
  }
  m.position.x += Math.sin(FLY.h) * sp * dt;
  m.position.z += Math.cos(FLY.h) * sp * dt;
  m.position.y = FLY.alt;
  m.rotation.y = FLY.h;
  m.rotation.z = FLY.kx * 0.45;
  m.userData.prop.rotation.z += dt * 40;
  const mx = m.position.x,
    mz = m.position.z;
  pl.position.x = mx;
  pl.position.z = mz;
  inv_t = 2;
  if (FLY.sp && FLY.alt <= 60 && FLY.tank > 0) {
    FLY.t -= dt;
    if (FLY.t <= 0) {
      FLY.t = 0.05;
      sprayPuff(mx + (Math.random() - 0.5) * 20, m.position.y - 1.2, mz + (Math.random() - 0.5) * 20);
    }
    FLY.tank -= (dt * TANK) / 120;
    if (Q.s == 6)
      for (const t of SPT) {
        if (FLY.cells.has(t.id) || Math.hypot(t.x - mx, t.z - mz) > t.r) continue;
        FLY.cells.add(t.id);
        FLY.area = FLY.cells.size;
        say("Sprayed: " + t.id + " (" + FLY.area + "/" + NEED + ")");
        // the banner with the next place to spray (the last one: the stage's own TASK COMPLETE comes on landing)
        if (FLY.area < NEED) {
          const nx = sprayOrd().find((q) => !FLY.cells.has(q.id));
          tcbShow(t.id.toUpperCase() + " SPRAYED", (nx ? "Next: Spray " + nx.id + ". " : "") + FLY.area + " of " + NEED + " places done");
        }
      }
    if (FLY.tank <= 0) {
      FLY.tank = 0;
      FLY.sp = false;
      if (Q.s == 6 && FLY.area < NEED - 0.01)
        say("Out of spray! Land, gather materials and craft a spray canister");
    }
  }
  if (FLY.tank <= 0 && (inv.tank || 0) > 0 && (Q.s != 6 || FLY.area < NEED - 0.01)) {
    inv.tank--;
    FLY.tank = TANK;
    FLY.used++;
    ui();
    say("Spray refilled from a canister (" + inv.tank + " left)");
  }

  if (Q.s == 6 && FLY.area >= NEED - 0.01) {
    FLY.fin += dt;
    if (FLY.fin > 1.5) endFlight();
  }
}
function flyCam() {
  const m = FLY.m,
    f = m.rotation.y,
    fx = Math.sin(f),
    fz = Math.cos(f);
  cam.position.set(m.position.x - fx * 28, m.position.y + 11, m.position.z - fz * 28);
  cam.lookAt(m.position.x + fx * 6, m.position.y, m.position.z + fz * 6);
  // narrower lens in flight: tall buildings lean less at the screen edges
  if (cam.fov !== 58) {
    cam.fov = 58;
    cam.updateProjectionMatrix();
  }
  flyFx();
}
// ---- flight look: blob shadow, sky gradient + clouds, wind streaks and camera bank (all cheap: 1 + 1 + 1 + clouds draw calls) ----
let FXON = false,
  FXT = 0,
  FSH = null,
  FSKY = null,
  FCL = null,
  FWS = null,
  FROLL = 0;
function flyFxInit() {
  // blob shadow: soft dark ellipse on the ground under the plane
  {
    const cv = document.createElement("canvas");
    // plane silhouette with slightly soft edges (4 px blur on 128 px): canvas top = tail, bottom = nose
    cv.width = cv.height = 128;
    const c = cv.getContext("2d");
    try {
      c.filter = "blur(4px)";
    } catch (e) {}
    c.fillStyle = "#000";
    c.beginPath();
    c.ellipse(64, 66, 9, 56, 0, 0, 6.2832); // fuselage
    c.fill();
    c.beginPath(); // wings, slightly swept
    c.moveTo(6, 84);
    c.lineTo(122, 84);
    c.lineTo(120, 70);
    c.lineTo(8, 70);
    c.closePath();
    c.fill();
    c.fillRect(38, 14, 52, 10); // tail plane
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    FSH = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(cv),
        transparent: true,
        depthWrite: false,
        opacity: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -8,
        polygonOffsetUnits: -8,
      }),
    );
    FSH.renderOrder = 2;
    scene.add(FSH);
  }
  // sky dome: the haze at the horizon (skyRain), light blue over it, deep blue overhead; drawn first, behind everything
  {
    const g = new THREE.SphereGeometry(1, 24, 24),
      P = g.attributes.position,
      C = new Float32Array(P.count * 3),
      zn = new THREE.Color(0x4f97e3),
      MB = new THREE.Color(0xa9d6f5),
      t = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      // (the rings of corners lie closer to each other by the horizon: 1, 3.6, 7.4, 12.5 degrees over it)
      const e = Math.asin(Math.max(-1, Math.min(1, P.getY(i)))) / (Math.PI / 2),
        u = Math.sign(e) * Math.pow(Math.abs(e), 1.8) * (Math.PI / 2),
        q = Math.hypot(P.getX(i), P.getZ(i)) || 1,
        y = Math.max(0, Math.sin(u));
      P.setXYZ(i, (P.getX(i) / q) * Math.cos(u), Math.sin(u), (P.getZ(i) / q) * Math.cos(u));
      t.copy(MB).lerp(zn, Math.pow(Math.max(0, y - 0.08) / 0.92, 0.7));
      C[i * 3] = t.r;
      C[i * 3 + 1] = t.g;
      C[i * 3 + 2] = t.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(C, 3));
    FSKY = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false }),
    );
    skyRain(FSKY.material); // grey in a shower (25d)
    FSKY.renderOrder = -1000;
    FSKY.frustumCulled = false;
    scene.add(FSKY);
  }
  // clouds: 20 puffy low-poly clusters around the player, recycled ahead as you fly
  {
    const mt = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a96a8, flatShading: true });
    mt.defines = { HSKY: 1 }; // (17d)
    FCL = [];
    const r = rng(9157);
    const o = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      // each cloud is ONE mesh (puffs baked into a single geometry) so the clouds cost 36 draw calls
      const n = 3 + Math.floor(r() * 4),
        V = [];
      for (let k = 0; k < n; k++) {
        const b = new THREE.IcosahedronGeometry(1, 0),
          sc = 14 + r() * 16;
        o.scale.set(sc * 1.3, sc * 0.6, sc);
        o.position.set((k - n / 2) * 18 + r() * 8, r() * 6, (r() - 0.5) * 16);
        o.updateMatrix();
        b.applyMatrix4(o.matrix);
        V.push(...b.attributes.position.array);
        b.dispose();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3));
      g.computeVertexNormals();
      const c = new THREE.Mesh(g, mt);
      c.rotation.y = r() * 6.28;
      c.userData.y = i < 20 ? 120 + r() * 50 : 180 + r() * 80; // 20 low clouds, 16 high ones
      FCL.push(c);
      scene.add(c);
    }
  }
  // wind streaks: one line object, segments stream past the camera
  {
    const N = 46,
      g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    FWS = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, fog: false }));
    FWS.frustumCulled = false;
    FWS.material.defines = { HUP: 1 }; // (they fly with the plane, 17d)
    FWS.userData.p = [];
    for (let i = 0; i < N; i++) FWS.userData.p.push([0, 0, 0, 1e9]);
    scene.add(FWS);
  }
}
function flyFxShow(on) {
  FXON = on;
  for (const o of [FSH, FSKY, FWS]) if (o) o.visible = on;
  if (FCL) for (const c of FCL) c.visible = on; // (on foot and in the car: cloudsGround)
  ftShow(on);
  pkShow(on);
  if (!on) fcHide();
}
function flyFxOff() {
  if (!FSH) {
    flyFxInit();
    flyFxShow(false); // clouds, shadow and wind streaks are made visible: hide them until the first flight
  }
  if (FXON) {
    flyFxShow(false);
  }
  // on foot and in the car: the same sky as in flight, blue overhead with a dark haze at the horizon;
  // the fog has the haze colour, so the far ground melts into it
  // fog colour = the sky a few degrees above the horizon (where tall things like signs come out of the fog), so they
  // fade into the sky behind them and do not hang there as pale ghosts
  const hz = envHz(HAZE); // the haze colour of the time of day / rain (25d-time-and-rain.js)
  if (!FSKY.visible || scene.fog.color.getHex() !== hz) {
    FSKY.visible = true;
    scene.fog.color.setHex(hz);
    scene.background.setHex(hz);
  }
  FSKY.position.copy(cam.position);
  sunPut(); // (25d)
  // (the dome is stretched twice as high on foot / in the car)
  FSKY.scale.set(cam.far * 0.45, cam.far * 0.9, cam.far * 0.45); // (inside the far plane)
  cloudsGround();
  // (the view no longer widens with the car's speed: the speed changes a little every frame, and the zoom made the
  // whole picture twitch)
  if (cam.fov !== 70) {
    cam.fov = 70;
    cam.updateProjectionMatrix();
  }
}
// clouds on foot and in the car: all of them one mesh (25.12.2026: 12-20 draw calls before, each pulled towards the camera every
// frame, because it sees only 120-165 m). Now they stand at their real places, and what lies past the camera's reach is put
// at its very end (the depth, not the place): drawn right after the sky, no depth test, no fog, it looks the same
let CLG = -1;
const CLM = { m: null, P: [], at: [], w: [] }; // the mesh; for each cloud its corners round its own middle, where they are in the mesh, its place
function cloudMerge() {
  const N = [];
  let n = 0;
  const v = new THREE.Vector3();
  for (const c of FCL) {
    const p = c.geometry.attributes.position,
      q = c.geometry.attributes.normal,
      P = new Float32Array(p.count * 3);
    c.updateMatrix();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyQuaternion(c.quaternion).toArray(P, i * 3);
      v.fromBufferAttribute(q, i).applyQuaternion(c.quaternion);
      N.push(v.x, v.y, v.z);
    }
    CLM.P.push(P);
    CLM.at.push(n);
    CLM.w.push(new THREE.Vector3(1e9, 0, 0));
    n += P.length;
  }
  const g = new THREE.BufferGeometry(),
    m = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a96a8, fog: false, depthTest: false, depthWrite: false });
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  m.defines = { HSKY: 1 };
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z=min(gl_Position.z,gl_Position.w*.99999);");
  };
  CLM.m = new THREE.Mesh(g, m);
  CLM.m.frustumCulled = false;
  CLM.m.matrixAutoUpdate = false;
  CLM.m.renderOrder = -999;
  CLM.m.visible = false;
  scene.add(CLM.m);
}
function cloudMode(g) {
  if (CLG === g || !FCL) return;
  CLG = g;
  for (const c of FCL) c.visible = !g;
  if (CLM.m) CLM.m.visible = !!g;
}
function cloudsGround() {
  if (!FCL) return;
  if (!CLM.m) cloudMerge();
  const px = pl.position.x,
    pz = pl.position.z,
    first = CLG !== 1;
  cloudMode(1);
  CLM.m.visible = !INSIDE; // (in a room they were drawn behind its ceiling)
  if (INSIDE && !first) return;
  const a = CLM.m.geometry.attributes.position;
  for (let i = 0; i < CLM.P.length; i++) {
    const w = CLM.w[i],
      dx = w.x - px,
      dz = w.z - pz;
    if (!first && dx * dx + dz * dz < 2000 * 2000) continue;
    const an = Math.random() * 6.283,
      d = first ? 250 + Math.random() * 1650 : 1400 + Math.random() * 500,
      P = CLM.P[i],
      o = CLM.at[i];
    w.set(px + Math.cos(an) * d, FCL[i].userData.y, pz + Math.sin(an) * d);
    for (let k = 0; k < P.length; k += 3) {
      a.array[o + k] = P[k] + w.x;
      a.array[o + k + 1] = P[k + 1] + w.y;
      a.array[o + k + 2] = P[k + 2] + w.z;
    }
    if (!first) {
      // one cloud at a time goes to the graphics chip, the next far one in the next frame
      a.updateRange.offset = o;
      a.updateRange.count = P.length;
      a.needsUpdate = true;
      return;
    }
  }
  if (first) {
    a.updateRange.offset = 0;
    a.updateRange.count = -1;
    a.needsUpdate = true;
  }
}
function flyFx() {
  impUpd();
  ftUpd();
  fcUpd();
  pkUpd();
  if (!FSH) flyFxInit();
  // the haze colour follows the time of day and rain (25d-time-and-rain.js) in flight too
  {
    const hz = envHz(HAZE);
    if (FXON && scene.fog.color.getHex() !== hz) {
      scene.fog.color.setHex(hz);
      scene.background.setHex(hz);
    }
  }
  if (!FXON) {
    flyFxShow(true);
    cloudMode(0);
    scene.fog.color.setHex(envHz(HAZE));
    scene.background.setHex(envHz(HAZE));
    $("dot").style.display = "none"; // no crosshair in the plane
    FXT = performance.now();
    // scatter the clouds around the plane on every take-off
    const r = rng((Date.now() & 0xffff) + 7);
    for (const c of FCL) {
      const a = r() * 6.283,
        d = 200 + r() * 1700;
      c.position.set(pl.position.x + Math.cos(a) * d, c.userData.y, pl.position.z + Math.sin(a) * d);
    }
  }
  const now = performance.now(),
    dt = Math.min(0.1, (now - FXT) / 1000);
  FXT = now;
  const m = FLY.m,
    px = m.position.x,
    pz = m.position.z,
    alt = m.position.y,
    h = m.rotation.y,
    fx = Math.sin(h),
    fz = Math.cos(h);
  // shadow: bigger, softer and fainter the higher you fly
  {
    const k = Math.min(1, Math.max(0, alt / 110));
    // the sun is high behind the camera, so the shadow falls ahead of the plane (about one altitude forward);
    // straight below it would be off the bottom of the screen at cruise height
    // as close to the plane as the camera still sees it (just above the bottom of the screen); low = right under it.
    // Altitude indicator: low = big and dark, high = smaller and fainter
    const off = Math.max(0, (alt + 11) * 1.05 - 28);
    FSH.position.set(px + fx * off, 0.9, pz + fz * off);
    FSH.rotation.y = h;
    FSH.scale.set(15 * (1 - 0.45 * k), 1, 12 * (1 - 0.45 * k));
    FSH.material.opacity = 0.45 * (1 - 0.55 * k); // 45% low, about 20% high
    FSH.visible = alt > 0.8;
  }
  FSKY.position.copy(cam.position);
  sunPut(); // (25d)
  FSKY.scale.setScalar(cam.far * 0.9);
  // clouds that fell far behind jump to a spot ahead
  for (const c of FCL) {
    const dx = c.position.x - px,
      dz = c.position.z - pz;
    if (dx * dx + dz * dz > 2000 * 2000) {
      const a = h + (Math.random() - 0.5) * 2.2,
        d = 1400 + Math.random() * 500;
      c.position.set(px + Math.sin(a) * d, c.userData.y, pz + Math.cos(a) * d);
    }
  }
  // wind streaks: short white dashes around the camera, rushing back; longer and more of them at speed
  {
    const sp = 60 + Math.max(0, Math.min(55, alt - 45)) * 1.09,
      L = 4 + sp * 0.12,
      P = FWS.userData.p,
      A = FWS.geometry.attributes.position.array,
      cx = cam.position.x,
      cy = cam.position.y,
      cz = cam.position.z;
    for (let i = 0; i < P.length; i++) {
      const q = P[i];
      q[3] += dt;
      // q: position along the flight axis (f), side offset (s), height (u), age
      q[0] -= sp * 1.6 * dt;
      if (q[0] < 4 || q[3] > 2.5) {
        // spawn only in the outer 20% of the screen on the left and right, so the middle stays clear
        const d = 30 + Math.random() * 90,
          th = Math.tan((cam.fov * Math.PI) / 360);
        q[0] = d;
        q[1] = (Math.random() < 0.5 ? -1 : 1) * (0.62 + Math.random() * 0.34) * d * th * cam.aspect;
        q[2] = (Math.random() - 0.5) * 1.4 * d * th - d * 0.33;
        q[3] = Math.random() * 0.5;
      }
      const x = cx + fx * q[0] + fz * q[1],
        z = cz + fz * q[0] - fx * q[1],
        y = cy + q[2];
      A[i * 6] = x;
      A[i * 6 + 1] = y;
      A[i * 6 + 2] = z;
      A[i * 6 + 3] = x - fx * L;
      A[i * 6 + 4] = y;
      A[i * 6 + 5] = z - fz * L;
    }
    FWS.geometry.attributes.position.needsUpdate = true;
    FWS.material.opacity = FLY.take < 4 || FLY.home ? 0.15 : 0.4;
  }
  // camera banks with the plane in turns (a softened share of the plane's roll)
  FROLL += (m.rotation.z * 0.35 - FROLL) * Math.min(1, dt * 4);
  cam.rotateZ(-FROLL);
}
function roadNear(x, z) {
  let b = null,
    bd = 1e9;
  const i0 = Math.round(x / RC),
    j0 = Math.round(z / RC);
  for (let i = i0 - 2; i <= i0 + 2; i++)
    for (let j = j0 - 2; j <= j0 + 2; j++) {
      if (!rcHas(i, j)) continue;
      const d = Math.hypot(i * RC - x, j * RC - z);
      if (d < bd) {
        bd = d;
        b = {
          x: i * RC,
          z: j * RC,
          yaw:
            (rcHas(i - 1, j) || rcHas(i + 1, j)) && !(rcHas(i, j - 1) && rcHas(i, j + 1)) ? Math.PI / 2 : 0,
        };
      }
    }
  return bd < 30 ? b : null;
}
// where Land puts the plane down: on the runway when it is under or just ahead of the plane (the user, 19.12.2026: by hand one could
// land on roads only), 120 m ahead along it in the direction of the flight, else on the road
function landSpot(x, z, h) {
  if (!onStrip(x, z, 50)) return roadNear(x, z);
  const s = Math.cos(h) >= 0 ? 1 : -1,
    e = STRIP.l / 2 - 12;
  return { x: STRIP.x, z: Math.max(STRIP.z - e, Math.min(STRIP.z + e, z + s * 120)), yaw: s > 0 ? 0 : Math.PI, st: 1 };
}
function goLand() {
  if (!FLYING || FLY.home) return;
  const r = landSpot(FLY.m.position.x, FLY.m.position.z, FLY.h);
  if (!r) return;
  FLY.tgt = r;
  FLY.home = true;
  say("Landing on the road");
}
function landRoad() {
  const T = FLY.tgt;
  if (T.st && Math.hypot(T.x - PLANE.x, T.z - PLANE.z) < 30) return landFlight(); // by its stand
  FLY.tgt = null;
  FLY.home = false;
  scene.remove(FLY.m);
  FLYING = false;
  FLY.sp = false;
  if (PLANE.g) PLANE.g.visible = false;
  if (PARKED) scene.remove(PARKED.m);
  const pm = mkPlane(1);
  pm.position.set(T.x, 0, T.z);
  pm.rotation.y = T.yaw;
  scene.add(pm);
  PARKED = { m: pm, x: T.x, z: T.z, yaw: T.yaw };
  outOf(T.x, T.z, T.yaw, 6.5);
  yaw = 0;
  $("land").style.display = "none";
  FLY.cl = false;
  say("Landed on the road. Come back to the plane to fly again");
  ui();
}
function goManual() {
  if (!FLYING || !FLY.home) return;
  FLY.home = false;
  FLY.tgt = null;
  FLY.cl = false;
  $("land").style.display = "none";
  $("exv").textContent = "Home";
  say("Manual control");
}
function homeBtn() {
  if (FLYING && FLY.home) goManual();
  else goHome();
}
function goHome() {
  if (!FLYING || FLY.home) return;
  FLY.tgt = null;
  FLY.apr = 0;
  FLY.home = true;
  say("Flying home to land on the runway behind the workshop");
}
function landFlight() {
  FLY.home = false;
  FLY.tgt = null;
  scene.remove(FLY.m);
  FLYING = false;
  FLY.sp = false;
  if (PARKED) {
    scene.remove(PARKED.m);
    PARKED = null;
  }
  if (PLANE.g) PLANE.g.visible = true;
  $("land").style.display = "none";
  FLY.cl = false;
  outOf(PLANE.x, PLANE.z, PLANE.h, 6.5);
  yaw = 0;
  say("Landed");
  ui();
}
function endFlight() {
  scene.remove(FLY.m);
  FLY.bs.forEach((b) => scene.remove(b));
  FLY.fin = 0;
  FLYING = false;
  $("land").style.display = "none";
  FLY.cl = false;
  if (PARKED) {
    scene.remove(PARKED.m);
    PARKED = null;
  }
  if (PLANE.g) PLANE.g.visible = true;
  REC = true;
  Q.s = 7;
  WAR.left = 1000;
  warBoost();
  outOf(PLANE.x, PLANE.z, PLANE.h, 6.5);
  yaw = 0;
  SURV.forEach((s) => {
    s.m.visible = false;
  });
  say("The vaccine is sprayed. People are recovering and hiding in their houses.");
  setTimeout(() => say("The streets are empty. About 1000 aliens are left on the map"), 3200);
  setTimeout(() => say("Talk to Sergeant Rex at the military post"), 6200);
  setTimeout(() => say("Tess has a gift for you for the spraying: drop by her workshop"), 9400);
  ui();
}
