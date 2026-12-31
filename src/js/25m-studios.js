// ---- the flats inside the ordinary houses: 50 studio plans x 12 colour schemes, furnished with Kenney's Furniture Kit ----
// The plans are written in tools/studios.txt and turned into coordinates by tools/studios.py (assets/studios.json); the
// furniture is packed by tools/furniture_pack.py. Here: reading them, the check for overlaps, and one merged mesh per flat.
const FURN = "@@FURN@@"; // { z: gzip of the points + the plans, n: bytes of points, mats: names, i: [name, offset, points, [[material, indices]], size] }
const STU = { L: null, H: null, b: null, S: 3.15, err: 0, n: 0, skip: 0 }; // S: 1.5 times the furniture of the other buildings (2.1)
// f floor (wood: boards), w walls, p lower panel, c ceiling, o wood, k kitchen fronts and dark wood, a and b cloth, r rugs, q rug edge
const STCOL = [
  { f: 0xc08a58, wood: 1, w: 0xf0e4cf, p: 0xa87a50, c: 0xf6f0e4, o: 0xd99a62, k: 0xb5763f, a: 0xe0604f, b: 0x4f7fd0, r: 0xd8735c, q: 0x99483c }, // warm classic
  { f: 0xd8d2c6, wood: 1, w: 0xdfe9ee, p: 0x4c7c96, c: 0xf2f6f8, o: 0xe6c9a0, k: 0x5f93ad, a: 0x2f6c8f, b: 0xf0a24a, r: 0x8fb8cc, q: 0x3d6b84 }, // sea
  { f: 0x9a6a42, wood: 1, w: 0xe6ecd8, p: 0x5f7f4a, c: 0xf2f5ea, o: 0xb97f4c, k: 0x6f9258, a: 0x4f8a4a, b: 0xe8b84a, r: 0xa8bf7c, q: 0x567a40 }, // olive
  { f: 0x6a5a52, wood: 1, w: 0xd9d3e8, p: 0x5a4a86, c: 0xeeeaf6, o: 0xc9a58a, k: 0x75639f, a: 0x7d5fc0, b: 0xf27fa0, r: 0xb39ddb, q: 0x5d4a94 }, // violet
  { f: 0xe2c79a, wood: 1, w: 0xfff0c4, p: 0xe0a23a, c: 0xfffaea, o: 0xf0c27c, k: 0xf4ead2, a: 0xf2b134, b: 0x2fa39a, r: 0xf6d77a, q: 0xc98a24 }, // sunny
  { f: 0x5a3f34, wood: 1, w: 0xb8483e, p: 0x3a2c2c, c: 0xf0e6e0, o: 0x8a5a3c, k: 0x46383a, a: 0xe9e2d8, b: 0x2f2f38, r: 0xd9cfc2, q: 0x7d2f2a }, // red wall
  { f: 0xd9b9a4, wood: 1, w: 0xf9dfe0, p: 0xd98a98, c: 0xfff4f4, o: 0xf2d2b6, k: 0xe9a3ae, a: 0xd9607c, b: 0x7fb7a8, r: 0xf3b9c2, q: 0xb8566c }, // rose
  { f: 0x3c4048, w: 0x4c5566, p: 0x23262e, c: 0x8d95a5, o: 0x6f5140, k: 0x2d323d, a: 0xe8472f, b: 0x27b4d8, r: 0x30343f, q: 0xe8472f }, // dark neon
  { f: 0xa87c5a, wood: 1, w: 0xefe3ea, p: 0x8c5f74, c: 0xf8f2f5, o: 0x9c6242, k: 0x7a4a34, a: 0x8c3f5c, b: 0xc9a24a, r: 0xb5748c, q: 0x6a2f46 }, // plum and gold
  { f: 0xcfd2d6, w: 0xf4f5f6, p: 0xb9bec6, c: 0xffffff, o: 0xe9dcc8, k: 0xf1f1ef, a: 0x6b7280, b: 0x30353d, r: 0xdfe2e6, q: 0x8f96a1 }, // white minimal
  { f: 0x7a4e30, wood: 1, w: 0xd8c3a2, p: 0x5e3d28, c: 0xeadfca, o: 0x9a6236, k: 0x5f3d26, a: 0x2f6a5a, b: 0xc8622e, r: 0xb5502f, q: 0x5c2a1a }, // cabin
  { f: 0xe6e0d4, w: 0xcdeee6, p: 0x2f9c8c, c: 0xf4fffc, o: 0xf6dcb4, k: 0xfb8b6a, a: 0xfb7458, b: 0x2f9c8c, r: 0xffd36a, q: 0xf08a3a }, // mint and coral
];
kunpack((b) => {
  if (!b || !FURN.i) return (STU.err = 1);
  try {
    STU.b = b;
    const q = JSON.parse(new TextDecoder().decode(new Uint8Array(b, FURN.n)));
    STU.L = q.s;
    STU.H = q.h; // the halls of the named characters (25n-halls.js)
  } catch (e) {
    STU.err = 1;
    (window.ERRL = window.ERRL || []).push("studios: " + e.message);
  }
}, FURN.z);
// the flat of house entrance e: neighbours in one town never share a plan (7 and 50 have no common divisor)
function stPlan(e) {
  if (!STU.L) return null;
  return STU.L[(e && e.lay != null ? e.lay : 0) % STU.L.length];
}
function stCol(e) {
  const L = stPlan(e);
  return STCOL[((L ? L.c : 0) + ((e && e.col) || 0)) % STCOL.length];
}
// a piece's box on the floor: [x, z, half width, half depth, bottom, top]
function stBox(p) {
  const d = FURN.i[p[0]][4],
    t = p[3] % 2;
  return [p[1], p[2], (d[t ? 2 : 0] * STU.S) / 2, (d[t ? 0 : 2] * STU.S) / 2, p[4], p[4] + d[1] * STU.S];
}
// the pieces that can stand: inside the room, and not more than half inside another one (a chair may go under a table)
function stCheck(L) {
  const B = [];
  return L.f.filter((p) => {
    const n = FURN.i[p[0]][0],
      b = stBox(p);
    if (Math.abs(b[0]) + b[2] > L.hx || Math.abs(b[1]) + b[3] > L.hz) return STU.skip++, false;
    if (p[4] > 0.3 || /^(rug|chair|stool|pillow|bench|books)|Corner$|SofaLong$/.test(n)) return true; // (things on, under, in or around others; L shapes)
    for (const o of B) {
      const w = Math.min(b[0] + b[2], o[0] + o[2]) - Math.max(b[0] - b[2], o[0] - o[2]),
        d = Math.min(b[1] + b[3], o[1] + o[3]) - Math.max(b[1] - b[3], o[1] - o[3]),
        h = Math.min(b[5], o[5]) - Math.max(b[4], o[4]);
      if (w > 0 && d > 0 && h > 0.1 && w * d > 2 * Math.min(b[2] * b[3], o[2] * o[3])) return STU.skip++, false;
    }
    B.push(b);
    return true;
  });
}
// a solid box as a row of round obstacles
function stObs(g, x, z, hw, hd, id = "housein") {
  const l = Math.max(hw, hd),
    s = Math.min(hw, hd),
    r = Math.max(0.3, Math.min(s, 1)),
    nl = l - s < 0.25 ? 1 : Math.max(2, Math.ceil((2 * (l - r)) / (1.3 * r)) + 1),
    ns = s - r < 0.2 ? 1 : Math.max(2, Math.ceil((2 * (s - r)) / (1.3 * r)) + 1);
  for (let i = 0; i < nl; i++)
    for (let j = 0; j < ns; j++) {
      const a = nl == 1 ? 0 : (l - r) * ((2 * i) / (nl - 1) - 1),
        c = ns == 1 ? 0 : (s - r) * ((2 * j) / (ns - 1) - 1);
      ob(g, x + (hw >= hd ? a : c), z + (hw >= hd ? c : a), r, id);
    }
}
// three piles of triangles with their colours: solid, glass, glowing (lamps, the sky in the windows)
function stPile() {
  return { P: [], N: [], C: [] };
}
const _stc = new THREE.Color();
function stTri(q, a, b, c, col) {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2],
    vx = c[0] - a[0],
    vy = c[1] - a[1],
    vz = c[2] - a[2];
  let x = uy * vz - uz * vy,
    y = uz * vx - ux * vz,
    z = ux * vy - uy * vx;
  const l = Math.hypot(x, y, z) || 1;
  x /= l;
  y /= l;
  z /= l;
  for (const p of [a, b, c]) q.P.push(p[0], p[1], p[2]), q.N.push(x, y, z), q.C.push(col[0], col[1], col[2]);
}
const stRGB = (h, raw) => (_stc.setHex(raw ? h : softH(h)), // (softH: bright colours darker, 03z)
  [_stc.r, _stc.g, _stc.b]);
// a box, middle x y z, size w h d
function stBx(q, w, h, d, x, y, z, hex) {
  const col = stRGB(hex),
    v = (i) => [x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2];
  for (const [a, b, c, e] of [
    [4, 5, 7, 6],
    [1, 0, 2, 3],
    [5, 1, 3, 7],
    [0, 4, 6, 2],
    [6, 7, 3, 2],
    [0, 1, 5, 4],
  ])
    stTri(q, v(a), v(b), v(c), col), stTri(q, v(a), v(c), v(e), col);
}
// the colour of a material of the kit on a model, in a scheme
function stMat(m, n, K) {
  if (m[0] == "#" || m[0] == "!") return parseInt(m.slice(1), 16); // the Office Pack: its own colours,
  if (m[0] == "@") return K[m[1]]; // or one of the room's
  if (/^rug/.test(n)) return m == "carpetDarker" ? K.q : K.r;
  switch (m) {
    case "wood":
      return /^(kitchen|bathroom)/.test(n) ? K.k : /^pottedPlant|^plantSmall/.test(n) ? 0xc96f45 : K.o;
    case "woodDark":
      return /^cardboard/.test(n) ? 0xa97c4e : K.k;
    case "carpet":
      return /^bed/.test(n) ? K.b : K.a;
    case "carpetBlue":
      return K.b;
    case "carpetDarker":
      return K.q;
    case "carpetWhite":
      return 0xf6f6f4;
    case "metalLight":
    case "_defaultMat":
      return 0xeceff0;
    case "metal":
      return 0xbfcbd0;
    case "metalMedium":
      return 0x70868a;
    case "metalDark":
      return 0x4a585c;
    case "plant":
      return 0x3fae62;
    case "fur":
      return 0x8a5f3c;
    case "lamp":
      return 0xffe9a8;
    case "glass":
      return 0xbfe3ea;
  }
  return 0xdddddd;
}
function stPiece(Q, p, K) {
  const e = FURN.i[p[0]],
    V = new Int16Array(STU.b, e[1], e[2] * 3),
    S = STU.S / 10000,
    pts = [];
  for (let i = 0; i < e[2]; i++) {
    let x = V[i * 3] * S,
      z = V[i * 3 + 2] * S;
    for (let k = 0; k < p[3]; k++) [x, z] = [z, -x];
    pts.push([x + p[1], V[i * 3 + 1] * S + p[4] + 0.1, z + p[2]]); // (the floor's top is at 0.1)
  }
  let o = e[1] + e[2] * 6;
  for (const [mi, n] of e[3]) {
    const I = new Uint16Array(STU.b, o, n),
      m = FURN.mats[mi],
      q = m == "glass" ? Q.g : m == "lamp" || m[0] == "!" ? Q.l : Q.s,
      c = stRGB(stMat(m, e[0], K));
    for (let i = 0; i < n; i += 3) stTri(q, pts[I[i]], pts[I[i + 1]], pts[I[i + 2]], c);
    o += n * 2;
  }
}
// a window or a picture on wall w at place p
function stOnWall(Q, L, w, p, K, win) {
  const at = (q, u, y, v, sw, sh, sd, c) => {
    // u along the wall, v out of it
    if (w == "W") stBx(q, sd, sh, sw, -L.hx + 0.25 + v, y, p + u, c);
    else stBx(q, sw, sh, sd, p + u, y, w == "N" ? -L.hz + 0.25 + v : L.hz - 0.25 - v, c);
  };
  if (win) {
    at(Q.l, 0, 3.6, 0.03, 2.3, 0.9, 0.04, 0xcfe9f8);
    at(Q.l, 0, 4.5, 0.03, 2.3, 0.9, 0.04, 0xa9d6f5);
    for (const u of [-1.2, 0, 1.2]) at(Q.s, u, 4.05, 0.07, 0.14, 2, 0.12, 0xf7f7f4);
    for (const y of [3.1, 5]) at(Q.s, 0, y, 0.07, 2.54, 0.14, 0.12, 0xf7f7f4);
    at(Q.s, 0, 3.0, 0.18, 2.8, 0.1, 0.36, 0xf7f7f4);
    at(Q.s, 0, 5.35, 0.2, 3.5, 0.08, 0.08, K.k);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) at(Q.s, s * (1.16 + i * 0.18), 4, 0.18 + (i % 2) * 0.06, 0.18, 2.6, 0.1, i % 2 ? K.b : K.a);
  } else {
    at(Q.s, 0, 3.6, 0.04, 1.7, 1.3, 0.08, K.k);
    at(Q.s, 0, 3.6, 0.07, 1.5, 1.1, 0.08, 0xf6f0e2);
    at(Q.s, -0.3, 3.5, 0.09, 0.6, 0.7, 0.08, K.a);
    at(Q.s, 0.3, 3.75, 0.1, 0.5, 0.5, 0.08, K.b);
    at(Q.s, 0.12, 3.35, 0.11, 0.9, 0.16, 0.08, K.r);
  }
}
let STM = null;
// the whole flat into group g (the hall's walls, floor and ceiling are already there, in the same colours)
function studioPut(g) {
  const L = HOUSE.lay,
    K = HOUSE.col;
  if (!L) return false;
  const Q = { s: stPile(), g: stPile(), l: stPile() };
  for (const p of stCheck(L)) {
    stPiece(Q, p, K);
    const n = FURN.i[p[0]][0];
    if (p[4] < 1 && !/^rug/.test(n)) {
      const b = stBox(p);
      stObs(g, b[0], b[1], b[2], b[3]);
    }
  }
  // the bathroom: a 4 m high box in the corner beside the door, with an opening to the hall
  const xb = L.hx - 5.4,
    s = L.m ? 1 : -1, // which side it is on
    zb = 2.3 * s,
    len = L.hz - 2.3,
    W = (w, d, x, z) => {
      stBx(Q.s, w, 4, d, x, 2, z, K.w);
      stBx(Q.s, w + 0.06, 1.1, d + 0.06, x, 0.55, z, K.p);
      stBx(Q.s, w + 0.1, 0.12, d + 0.1, x, 4.04, z, K.k);
      stObs(g, x, z, w / 2, d / 2);
    };
  W(0.3, len, xb, (s * (L.hz + 2.3)) / 2);
  W(0.9, 0.3, xb + 0.45, zb);
  W(2.1, 0.3, L.hx - 1.05, zb);
  stBx(Q.s, 2.5, 0.9, 0.3, L.hx - 3.3, 3.55, zb, K.w);
  stBx(Q.s, 2.5, 0.12, 0.4, L.hx - 3.3, 4.04, zb, K.k);
  for (const x of [L.hx - 4.5, L.hx - 2.1]) stBx(Q.s, 0.16, 3.2, 0.42, x, 1.6, zb, K.k);
  stBx(Q.s, 2.56, 0.16, 0.42, L.hx - 3.3, 3.16, zb, K.k);
  // its floor: light and tinted tiles
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < Math.round(len / 0.85); j++) {
      const t = len / Math.round(len / 0.85);
      stBx(Q.s, 0.87, 0.02, t - 0.02, xb + 0.15 + 0.44 + i * 0.87, 0.115, s * (2.3 + (j + 0.5) * t), (i + j) % 2 ? 0xe9eef0 : K.p);
    }
  for (const [w, p] of L.w) stOnWall(Q, L, w, p, K, 1);
  for (const [w, p] of L.p) stOnWall(Q, L, w, p, K, 0);
  stMesh(g, Q);
  stSun(g, L);
  return true;
}
// warm sunlight on the floor in front of each window (the user, 24.12.2026): one mesh of soft patches, added light
const STSUN = { W: 3.4, D: 4.6, OUT: 2.6, mat: null };
function stSun(g, L) {
  if (!L.w.length) return;
  const P = [],
    U = [],
    I = [];
  for (const [w, p] of L.w) {
    const v = STSUN.OUT,
      x = w == "W" ? -L.hx + 0.25 + v : p,
      z = w == "W" ? p : w == "N" ? -L.hz + 0.25 + v : L.hz - 0.25 - v,
      a = w == "W" ? STSUN.D / 2 : STSUN.W / 2, // half size along x
      b = w == "W" ? STSUN.W / 2 : STSUN.D / 2, // and along z
      n = P.length / 3;
    P.push(x - a, 0.14, z - b, x + a, 0.14, z - b, x + a, 0.14, z + b, x - a, 0.14, z + b);
    U.push(0, 0, 1, 0, 1, 1, 0, 1);
    I.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  o.setIndex(I);
  if (!STSUN.mat) {
    STSUN.mat = intGlowMat(0.3).clone();
    STSUN.mat.opacity = 0.32;
    STSUN.mat.color.setHex(0xffc27a);
  }
  const m = new THREE.Mesh(o, STSUN.mat);
  m.userData.st = 1;
  m.renderOrder = 2;
  g.add(m);
}
// the piles as meshes in group g
function stMesh(g, Q) {
  if (!STM)
    STM = {
      s: new THREE.MeshLambertMaterial({ vertexColors: true }), // (one side: some models have hidden faces turned inwards)
      g: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.35, depthWrite: false }),
      l: new THREE.MeshBasicMaterial({ vertexColors: true }),
    };
  for (const k in Q) {
    if (!Q[k].P.length) continue;
    const o = new THREE.BufferGeometry();
    o.setAttribute("position", new THREE.Float32BufferAttribute(Q[k].P, 3));
    o.setAttribute("normal", new THREE.Float32BufferAttribute(Q[k].N, 3));
    o.setAttribute("color", new THREE.Float32BufferAttribute(Q[k].C, 3));
    const m = new THREE.Mesh(o, STM[k]);
    m.userData.st = 1;
    g.add(m);
  }
  STU.n = (Q.s.P.length + Q.g.P.length + Q.l.P.length) / 9;
}
// the old flat's geometry is freed when the hero goes into another house
function studioFree(g) {
  for (const m of g.children) if (m.userData && m.userData.st) m.geometry.dispose();
}
