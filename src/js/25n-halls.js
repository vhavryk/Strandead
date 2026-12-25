// ---- the rooms of the named characters and the cryo centre: plans from tools/halls_plan.py (python3 tools/halls.py ->
// assets/halls.json), furniture of the Office Pack and the Kenney kit, merged into at most three meshes per hall.
// A hall is furnished when the hero comes in (under the black fade), not when its building streams in ----
// colours: t the partitions' frames, o wood, k dark wood and kitchen fronts, a and b cloth, r rug, q rug edge (walls and floors: INTLOOK)
const HALLC = {
  cryoin: { o: 0xb9c4d2, k: 0x4a6288, a: 0x3f7fc4, b: 0x2c4468, r: 0x5b86b8, q: 0x2f4a70 },
  hospitalin: { o: 0xe8d4b4, k: 0x9cc9d6, a: 0x4fa3b8, b: 0x8fd0dc, r: 0x9fd0dc, q: 0x4f93a8 },
  biolabin: { t: 0x4f9e72, o: 0xdfe8dc, k: 0xf2f6f2, a: 0x3f9a68, b: 0x9ad0ac, r: 0x8fc9a4, q: 0x3f7f5c },
  workshopin: { o: 0xc08a50, k: 0x7a5636, a: 0xd97a2c, b: 0x4a5560, r: 0xc88a4c, q: 0x7a4c26 },
  armoryin: { o: 0x9a6a48, k: 0x5c3a34, a: 0xa83c34, b: 0x4c4c56, r: 0x8c4038, q: 0x54241f },
  militaryin: { t: 0x4c5c3c, o: 0xa88a5c, k: 0x6c4c34, a: 0x2f5fa8, b: 0x3c4c64, r: 0x5f7fa8, q: 0x2c446c },
  demoin: { o: 0xb88850, k: 0x6c4a30, a: 0xe08a2c, b: 0x56504a, r: 0xb0603c, q: 0x6c3420 },
  hqin: { o: 0xa07c4c, k: 0x4f4632, a: 0x5f7a3c, b: 0x8a7c50, r: 0x7c8c54, q: 0x47552c },
};
const HALLN = { n: 0, ms: 0 };
function hallPlan(id) {
  return STU.H && STU.H[id];
}
// in: the hall's name in TP; called for the hall the hero is in (intVis)
function hallEnter(g) {
  if (g.userData.fu || !hallPlan(g.userData.id)) return;
  const t0 = performance.now();
  g.userData.fu = 1;
  hallPut(g, g.userData.id);
  if (g.userData.id == "workshopin") hallMachines(g);
  addMeds(g);
  addAmmo(g);
  HALLN.n++;
  HALLN.ms = performance.now() - t0;
}
function hallPut(g, id) {
  const L = hallPlan(id),
    K = Object.assign({}, intLook(id), HALLC[id]),
    Q = { s: stPile(), g: stPile(), l: stPile() };
  for (const p of L.f) {
    stPiece(Q, p, K);
    const n = FURN.i[p[0]][0];
    if (p[4] < 1 && !/^(rug|orug|oround|cryo[gs])/.test(n)) {
      const b = stBox(p);
      stObs(g, b[0], b[1], b[2], b[3], id);
    }
  }
  // partitions 4 m high: panel below, a dark cap; over an opening only the beam with the frame's posts
  for (const [x, z, w, d, dr] of L.w) {
    const ax = w > d;
    if (dr) {
      stBx(Q.s, w, 0.9, d, x, 3.55, z, K.w);
      for (const s of [-1, 1])
        stBx(Q.s, ax ? 0.16 : 0.44, 3.2, ax ? 0.44 : 0.16, x + (ax ? (s * (w - 0.1)) / 2 : 0), 1.6, z + (ax ? 0 : (s * (d - 0.1)) / 2), K.t || K.k);
      stBx(Q.s, ax ? w + 0.06 : 0.44, 0.16, ax ? 0.44 : d + 0.06, x, 3.16, z, K.t || K.k);
    } else {
      stBx(Q.s, w, 4, d, x, 2, z, K.w);
      stBx(Q.s, w + 0.06, 1.1, d + 0.06, x, 0.55, z, K.p);
      stObs(g, x, z, w / 2, d / 2, id);
    }
    stBx(Q.s, w + 0.1, 0.12, d + 0.1, x, 4.04, z, K.t || K.k);
  }
  for (const [x, y, z, w, h, d, c, lit] of L.b) stBx(lit ? Q.l : Q.s, w, h, d, x, y, z, parseInt(c.slice(1), 16));
  for (const [x, y, z, r] of L.p) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.17), posterTex(id));
    m.position.set(x, y, z);
    m.rotation.y = (r * Math.PI) / 2;
    g.add(m);
  }
  stMesh(g, Q);
}
// the sleepers in the capsules: one still mesh each (a capsule = cryopod in the plan; the one with the lifted glass is empty)
function cryoSleepers(g) {
  const ks = SMODELS.filter((k) => kmodels[k]);
  if (g.userData.sl || !hallPlan("cryoin") || ks.length < SMODELS.length) return;
  g.userData.sl = 1;
  const L = hallPlan("cryoin").f,
    up = L.filter((p) => FURN.i[p[0]][0] == "cryoglassup").map((p) => p[1] + "," + p[2]);
  let i = 0;
  for (const p of L) {
    if (FURN.i[p[0]][0] != "cryopod" || up.includes(p[1] + "," + p[2])) continue;
    const h = hum(ks[(i * 3 + (i >> 2)) % ks.length], 1.55 + (i % 3) * 0.06, "idle", 1),
      P = [],
      N = [],
      U = [],
      nm = new THREE.Matrix3(),
      v = new THREE.Vector3();
    let mat = null;
    const k = kmix.indexOf(h.userData.mx);
    if (k >= 0) kmix.splice(k, 1); // they do not move
    h.updateMatrixWorld(true);
    h.traverse((o) => {
      if (!o.isMesh || (mat && o.material !== mat)) return;
      mat = o.material;
      const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
        a = q.attributes;
      nm.getNormalMatrix(o.matrixWorld);
      for (let j = 0; j < a.position.count; j++) {
        v.fromBufferAttribute(a.position, j).applyMatrix4(o.matrixWorld);
        P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.normal, j).applyMatrix3(nm).normalize();
        N.push(v.x, v.y, v.z);
        U.push(a.uv.getX(j), a.uv.getY(j));
      }
    });
    i++;
    if (!mat) continue;
    const e = new THREE.BufferGeometry();
    e.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    e.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    e.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(e, mat);
    m.position.set(p[1], 0.64, p[2] + (p[3] == 2 ? 0.1 : -0.1));
    m.rotation.y = (p[3] * Math.PI) / 2;
    g.add(m);
  }
}
// the workshop's machines
function hallMachines(g) {
  const FA = (n, x, z, yaw, sc, r, y) => {
    const k = "fa-" + n;
    if (!kmodels[k]) return null;
    const m = kmodels[k].clone(true),
      w = G();
    w.add(m);
    w.scale.setScalar(sc);
    w.position.set(x, y || 0, z);
    w.rotation.y = yaw || 0;
    g.add(w);
    if (r) ob(g, x, z, r, "workshopin");
    return w;
  };
  for (const x of [-9.9, -5.5, -1.1, 3.3]) {
    FA("conveyor-long", x, -6, 0, 2.2, 0);
    ob(g, x - 1.1, -6, 1.2, "workshopin");
    ob(g, x + 1.1, -6, 1.2, "workshopin");
  }
  FA("box-large", -9.9, -6, 0.2, 1.5, 0, 0.88);
  FA("box-small", -5.8, -6, -0.3, 1.5, 0, 0.88);
  FA("box-wide", -1.4, -6, 0.1, 1.5, 0, 0.88);
  FA("box-long", 3.2, -6, 0, 1.5, 0, 0.88);
  FA("robot-arm-a", -3.3, -3.4, 0, 2.4, 1.3, 0.48);
  FA("robot-arm-b", 1.1, -3.4, 3.14, 2.4, 1.3, 0.48);
  [
    ["machine", -11],
    ["machine-window", -8],
    ["machine-fortified", -5],
    ["machine-bed", -1.5],
  ].forEach(([n, x]) => FA(n, x, 7.2, Math.PI, 2.2, 1.7));
  FA("hopper-square", -12.4, -1.8, 0, 2.2, 1.3);
  FA("hopper-round", -12.4, 2.2, 0, 2.2, 1.3);
  FA("piston-round", 12.5, -4.4, 0, 2.2, 1.1);
  FA("lever-double", 12, -8, 0, 1.4, 0, 1.28);
}
