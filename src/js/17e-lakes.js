// ---- lakes (the user, 1.1.2027: "different lakes, 3 km from each other, from the buildings of the characters, the nests and the ship, with
// the water of the river") ----
// Each stands alone in a square of the road lattice (992 x 992 m, the villages and parks are on its edges), so no road, house or park had to
// move. The middle of a lake is LKR.D = 3000 m or more from the middles of all others and from all places of the story (LKR.P: all but villages, parks
// and wind turbines), up to 15 km from the city. Which squares: lakesInit, the nearest to the city first; always the same.
// The outline of a lake is a distance: lakeD(x, z) = metres to the water's edge, above 0 on land (an island too), below 0 on the water. It is made of
// round pieces and strips that flow together (LKK), a little wavy. The bank, the depth, the colours and the water are those of the river (17, fldC):
// lakeD + RHW stands for "distance to the middle of the river". The shaders do not know the outline, each corner brings its lakeD (aLD).
//   on foot: the chunk's ground is hollowed out (genChunk), GMATL = GMAT with the bank, WATERL = the water, each chunk its own part (lakeWater);
//   from the plane and far away on foot: a flat net of 10 m squares for each lake over the far ground (lakeFar): FGL, WATERG
const LAKES = [],
  LKC = new Map(), // the square's number -> its lake
  LKR = { D: 3000, R: 15000, P: null, K: 36, G: 10 };
// the kinds: s = strips [x0, z0, x1, z1, r] or round pieces [x, z, r] (metres from the middle), i = islands [x, z, r], w = how wavy,
// t = trees: rows round the lake, share of places taken, kind (0 leafy, 1 conifers, 2 leafy trees with pines), arcs without trees
const LKK = [
  { n: "round", s: [[0, 0, 185]], i: [], w: 1, t: [3, 0.6, 0, 1] },
  { n: "long", s: [[-265, 45, -80, -35, 52], [-80, -35, 95, 25, 62], [95, 25, 270, -45, 48]], i: [], w: 0.7, t: [4, 0.8, 1, 0] },
  { n: "island", s: [[0, 0, 205]], i: [[35, -25, 46]], w: 1.1, t: [2, 0.55, 1, 1] },
  { n: "bean", s: [[-135, -75, -55, 65, 92], [-55, 65, 120, 75, 88]], i: [], w: 1, t: [3, 0.45, 2, 1] },
  { n: "two", s: [[-165, 5, 118], [150, 30, 96], [-165, 5, 150, 30, 24]], i: [], w: 0.8, t: [3, 0.65, 0, 1] },
  { n: "bays", s: [[0, 0, 105], [0, 0, 215, 55, 34], [0, 0, 40, 225, 30], [0, 0, -190, 105, 38], [0, 0, -150, -165, 30], [0, 0, 105, -200, 36]], i: [], w: 0.9, t: [4, 0.75, 1, 0] },
  { n: "pond", s: [[0, 0, 72], [40, 25, 55]], i: [], w: 0.6, t: [2, 0.35, 2, 1] },
  { n: "islands", s: [[-90, 10, 165], [95, -20, 160]], i: [[-120, 30, 30], [10, -45, 38], [120, 40, 27], [70, -95, 22]], w: 1.2, t: [2, 0.6, 0, 1] },
];
const lakeCell = (x, z) => Math.floor((x - 496) / 992) * 4096 + Math.floor(z / 992);
function lakeAt(x, z) {
  return LKC.get(lakeCell(x, z));
}
function lakeD(x, z) {
  const L = LKC.get(lakeCell(x, z));
  if (!L) return 1e4;
  const X = x - L.x,
    Z = z - L.z,
    far = Math.max(Math.abs(X), Math.abs(Z)) - L.R;
  if (far > 230) return far;
  const a = (X * L.c + Z * L.s) / L.k,
    b = ((Z * L.c - X * L.s) * L.m) / L.k,
    K = LKR.K;
  let d = 1e4;
  for (const q of L.t.s) {
    let e;
    if (q.length == 3) e = Math.hypot(a - q[0], b - q[1]) - q[2];
    else {
      const ux = q[2] - q[0],
        uz = q[3] - q[1],
        t = Math.max(0, Math.min(1, ((a - q[0]) * ux + (b - q[1]) * uz) / (ux * ux + uz * uz)));
      e = Math.hypot(a - q[0] - t * ux, b - q[1] - t * uz) - q[4];
    }
    const h = Math.max(K - Math.abs(d - e), 0) / K; // (the pieces flow together)
    d = Math.min(d, e) - (h * h * K) / 4;
  }
  d = d * L.k + L.t.w * (9 * Math.sin(X / 43 + L.p) + 7 * Math.sin(Z / 33 + 2 * L.p) + 4 * Math.sin((X + Z) / 17 + 3 * L.p));
  for (const q of L.t.i) d = Math.max(d, q[2] * L.k - Math.hypot(a - q[0], b - q[1]) * L.k + 3 * Math.sin(X / 9 + L.p) + 2 * Math.sin(Z / 7));
  return d;
}
// on an island of the lake
function lakeIsle(L, x, z) {
  const X = x - L.x,
    Z = z - L.z,
    a = (X * L.c + Z * L.s) / L.k,
    b = ((Z * L.c - X * L.s) * L.m) / L.k;
  return L.t.i.some((q) => Math.hypot(a - q[0], b - q[1]) < q[2] + 6);
}
// (called when all places are known: 19)
function lakesInit() {
  if (LAKES.length) return;
  LKR.P = POIS.filter((p) => !p.vg && !p.wt && !/^park|in$/.test(p.id)).map((p) => [p.x, p.z]);
  const C = [],
    n = Math.ceil(LKR.R / 992);
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) C.push([i, j, Math.hypot(992 * i + 992, 992 * j + 496)]);
  C.sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
  for (const [i, j, far] of C) {
    if (far > LKR.R) break;
    const r = rng((Math.imul(i, 88675123) ^ Math.imul(j, 362436069)) | 0),
      t = LKK[LAKES.length % LKK.length],
      an = r() * 2 * Math.PI,
      k = 0.88 + r() * 0.24,
      R = Math.max(...t.s.map((q) => (q.length == 3 ? Math.hypot(q[0], q[1]) + q[2] : Math.max(Math.hypot(q[0], q[1]), Math.hypot(q[2], q[3])) + q[4]))) * k + 20 * t.w + 5,
      f = Math.max(0, 365 - R), // (131 m to the roads and 70 m to the villages stay free)
      x = Math.round(992 * i + 992 + (r() * 2 - 1) * f),
      z = Math.round(992 * j + 496 + (r() * 2 - 1) * f),
      D = (a, b, d) => Math.hypot(a - x, b - z) < d;
    if (LAKES.some((q) => D(q.x, q.z, LKR.D)) || LKR.P.some((q) => D(q[0], q[1], LKR.D)) || WFP.some((q) => D(q[1], q[2], R + 160)) || D(3000, 3000, 700) || D(288, z, 900)) continue;
    const L = { x, z, R, t, k, c: Math.cos(an), s: Math.sin(an), m: r() < 0.5 ? 1 : -1, p: r() * 6, g: null };
    LAKES.push(L);
    LKC.set(i * 4096 + j, L);
  }
}
// metres to the edge of any water (the river or a lake), below 0 on it
function waterD(x, z) {
  return Math.min(riverDist(x, z) - RHW, lakeD(x, z));
}
// the place on dry land beside a place in the water: the river's nearer bank, the outer shore of a lake
function waterOut(x, z) {
  const L = lakeAt(x, z);
  if (!L || lakeD(x, z) > RBK + 3) return [inWater(x, z) ? riverOut(x, z) : x, z];
  const l = Math.hypot(x - L.x, z - L.z),
    a = l > 0.01 ? (x - L.x) / l : 1,
    b = l > 0.01 ? (z - L.z) / l : 0;
  let r = L.R + 40;
  while (r > 0 && lakeD(L.x + a * (r - 2), L.z + b * (r - 2)) > RBK + 3) r -= 2;
  return [L.x + a * r, L.z + b * r];
}
// an alien f at p has just gone from ox, oz: it never stands on the water (the user, 1.1.2027: "enemies on the lakes and the river": one that
// came into being there, or was pushed there, stayed for good, and the bosses walked over it). At the bank it runs along it, the side nearer
// to where it wants to go
function dryStep(f, p, ox, oz) {
  if (!inWater(p.x, p.z)) return false;
  const e = waterD(p.x, p.z),
    g = (x, z) => {
      const a = waterD(x + 1, z) - waterD(x - 1, z),
        b = waterD(x, z + 1) - waterD(x, z - 1),
        l = Math.hypot(a, b) || 1;
      return [a / l, b / l]; // away from the water
    };
  if (inWater(ox, oz)) {
    // in it already: a little way back to the top of the bank, from further out at once to the nearest shore
    if (e > RBK - 4) {
      const [a, b] = g(p.x, p.z);
      p.x += a * (RBK - e + 0.2);
      p.z += b * (RBK - e + 0.2);
    }
    if (inWater(p.x, p.z)) [p.x, p.z] = waterOut(p.x, p.z);
    return true;
  }
  const mx = p.x - ox,
    mz = p.z - oz,
    L = Math.hypot(mx, mz),
    [a, b] = g(ox, oz),
    t = mx * -b + mz * a; // along the bank
  if (Math.abs(t) > 0.3 * L || !f.wsd) f.wsd = t < 0 ? -1 : 1;
  p.x = ox - b * f.wsd * L + a * 0.02;
  p.z = oz + a * f.wsd * L + b * 0.02;
  if (inWater(p.x, p.z)) (p.x = ox), (p.z = oz);
  return true;
}
// the ground underfoot at a lake: GMAT with the bank and the bed of a lake
const GMATL = new THREE.MeshLambertMaterial({ color: GMAT.color.getHex(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
GMATL.defines = { LAKE: 1 };
GMATL.onBeforeCompile = (sh) => {
  GMAT.onBeforeCompile(sh);
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aLD;varying float vLD;").replace("#include <project_vertex>", "#include <project_vertex>\nvLD=aLD;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vLD;")
    .replace("diffuseColor.rgb=gC;", `gC=mix(gC,diffuseColor.rgb*vColor,in1(${(RBK - 0.3).toFixed(1)}-vLD,max(gF.x,1.)));diffuseColor.rgb=gC;`);
};
const WATERL = waterMat(0, 1),
  WATERG = waterMat(1, 1); // (over the far ground)
WATERG.polygonOffset = true;
WATERG.polygonOffsetFactor = WATERG.polygonOffsetUnits = -2;
WATERG.alphaToCoverage = true; // (a soft edge)
WATERG.depthWrite = true; // (drawn before the far ground, which is then not worked out under it)
// the water of a chunk: 5 m squares where the edge is less than 4 m away or behind it
function lakeWater(ch) {
  const x0 = ch.cx * CS,
    z0 = ch.cz * CS,
    L = lakeAt(x0 + CS / 2, z0 + CS / 2);
  if (!L || lakeD(x0 + CS / 2, z0 + CS / 2) > CS) return;
  const n = 8,
    s = CS / n,
    D = [],
    v = [],
    a = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) D.push(lakeD(x0 + i * s, z0 + j * s));
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = j * (n + 1) + i;
      if (Math.min(D[o], D[o + 1], D[o + n + 1], D[o + n + 2]) > 4) continue;
      for (const [p, q] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
        v.push(x0 + (i + p) * s, RWY, z0 + (j + q) * s);
        a.push(D[o + q * (n + 1) + p]);
      }
    }
  if (!v.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3));
  g.setAttribute("aLD", new THREE.BufferAttribute(new Float32Array(a), 1));
  ch.wm = new THREE.Mesh(g, WATERL);
  ch.wm.visible = !FLYING;
  ch.grp.add(ch.wm);
  ch.wg = g;
}
// a lake seen from the plane or from afar: its ground and its water, two meshes over the far ground
function lakeMake(L) {
  const G = LKR.G,
    x0 = Math.floor((-L.R - 40) / G) * G,
    n = -2 * (x0 / G),
    P = new Float32Array((n + 1) * (n + 1) * 3),
    A = new Float32Array((n + 1) * (n + 1)),
    I = [],
    W = [];
  for (let j = 0, o = 0; j <= n; j++)
    for (let i = 0; i <= n; i++, o++) {
      P[o * 3] = x0 + i * G;
      P[o * 3 + 2] = x0 + j * G;
      A[o] = lakeD(L.x + P[o * 3], L.z + P[o * 3 + 2]);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1,
        m = Math.min(A[a], A[a + 1], A[b], A[b + 1]);
      if (m < 24) I.push(a, b, a + 1, a + 1, b, b + 1);
      if (m < 4) W.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const mk = (ix, mat, ro) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", L.pa);
    g.setAttribute("aLD", L.da);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1));
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = ro;
    m.frustumCulled = true;
    return m;
  };
  L.pa = new THREE.BufferAttribute(P, 3);
  L.da = new THREE.BufferAttribute(A, 1);
  L.g = new THREE.Group();
  L.g.userData.flat = 1;
  L.ix = [I, W];
  L.hk = "";
  L.g.add(mk(I, fgMat(1), GORD - 0.02), mk(W, WATERG, GORD - 0.04));
  L.g.position.set(L.x, 0, L.z);
  scene.add(L.g);
}
// on foot: without the squares that lie wholly within 64 m, as the far ground (fgPlace, 25j)
function lakeHole(L) {
  const p = cam.position,
    foot = !FLYING && Math.hypot(p.x - L.x, p.z - L.z) < L.R + 110,
    k = foot ? Math.round(p.x / 10) + "," + Math.round(p.z / 10) : "";
  if (k === L.hk) return;
  L.hk = k;
  L.ix.forEach((I, q) => {
    const X = L.g.children[q].geometry.index,
      P = L.pa.array;
    let n = 0;
    for (let i = 0; i < I.length; i += 6) {
      // (a square: its first corner is the low x, low z one)
      const x = P[I[i] * 3] + LKR.G / 2 + L.x - p.x,
        z = P[I[i] * 3 + 2] + LKR.G / 2 + L.z - p.z;
      if (foot && x * x + z * z < 2500) continue;
      for (let j = 0; j < 6; j++) X.array[n++] = I[i + j];
    }
    X.needsUpdate = true;
    L.g.children[q].geometry.setDrawRange(0, n);
  });
}
// each frame before the drawing: which lakes are in reach; one is built a frame
function lakeFar() {
  const on = FLYING || farOk(),
    p = cam.position,
    R = FLYING ? 2500 : 1500;
  let made = 0;
  for (const L of LAKES) {
    const d = Math.hypot(p.x - L.x, p.z - L.z) - L.R;
    if (L.g && d > R + 900) {
      scene.remove(L.g);
      for (const m of L.g.children) m.geometry.dispose();
      L.g = L.pa = L.da = L.ix = null;
    }
    if (!L.g && on && d < R && !made) {
      made = 1;
      lakeMake(L);
    }
    if (!L.g) continue;
    L.g.visible = on && d < R;
    if (!L.g.visible) continue;
    farLay(L.g);
    lakeHole(L);
    // (further off a little higher, as the river: the far ground's big squares are only roughly flat)
    const y = Math.min(6, Math.max(0, d - 380) * 0.0025);
    L.g.children[0].position.y = y - 0.2;
    L.g.children[1].position.y = y + (FLYING ? 0.1 : -0.05);
  }
}
// the trees round a lake and on its islands that stand in block B (fldRows, 17b); r = the block's own random numbers
function lakeTrees(B, r, tree) {
  const L = lakeAt((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2);
  if (!L) return;
  const [rows, share, kind, gaps] = L.t.t,
    G = 7.2,
    E = L.R + 45,
    x0 = Math.max(B.x0, L.x - E),
    x1 = Math.min(B.x1, L.x + E),
    z0 = Math.max(B.z0, L.z - E),
    z1 = Math.min(B.z1, L.z + E);
  for (let z = z0; z < z1; z += G)
    for (let x = x0; x < x1; x += G) {
      const a = x + r() * 5,
        b = z + r() * 5,
        q = r(),
        h = r(),
        k = r(),
        d = lakeD(a, b);
      if (d < 7.8) continue;
      if (lakeIsle(L, a, b)) {
        if (q < 0.7) tree(a, b, 9 + 8 * h, k < 0.6 ? 1 : kind, 7.5);
        continue;
      }
      if (d > 8 + rows * G) continue;
      // open shores between the groups of trees
      const w = Math.atan2(b - L.z, a - L.x);
      if (gaps && Math.sin(w * 3 + L.p) + 0.7 * Math.sin(w * 5 + 2 * L.p) < -0.1) continue;
      if (q < share) tree(a, b, 8 + 9 * h + d * 0.08, k < 0.7 ? kind : k < 0.85 ? 0 : 1, 7.5);
    }
}
