// ---- biolab (1 km south of the park), workshop, armory ----
function hallN(g, id, hx, hz) {
  wall(g, -hx, hz, hx, hz, id);
  wall(g, -hx, -hz, -hx, hz, id);
  wall(g, hx, -hz, hx, hz, id);
  wall(g, -hx, -hz, -3, -hz, id);
  wall(g, 3, -hz, hx, -hz, id);
  intCeiling(g, id, hx, hz); // ceiling, lamps and their glows (03z-interior-look.js)
  intFloor(g, id, hx, hz);
  intPosters(g, id, hx, hz);
}
// the flasks of the biolab (tools/lab_pack.py), all in two meshes: the liquids and the glass.
// [kind, x, z, height of the flask, colour of the liquid (0 = empty), y]; the bench is 1.42 m high, the desks 1.34
const LABF = [
  ["a", -7.02, 8.85, 0.56, 0xff4a2a], ["b", -6.05, 9.1, 0.5, 0x58e05a], ["a", -5.75, 8.8, 0.42, 0x3fb4ff], ["b", -6.2, 8.65, 0.34, 0],
  ["a", -4.65, 9.05, 0.56, 0xb05cff], ["b", -4.3, 8.75, 0.46, 0xffc93a], ["b", -3.45, 9, 0.5, 0xff5fa8],
  ["a", 3.45, 9, 0.56, 0x58e05a], ["b", 4.4, 9.05, 0.5, 0xff4a2a], ["b", 4.2, 8.65, 0.34, 0x3fb4ff],
  ["a", 6.1, 8.95, 0.56, 0xffc93a], ["b", 7.1, 9.05, 0.5, 0xb05cff], ["a", 7.2, 8.65, 0.4, 0], ["b", 8.85, 8.8, 0.46, 0x58e05a],
  ["a", -5.95, -0.95, 0.44, 0x58e05a, 1.34], ["b", -4.15, -2.75, 0.4, 0xff4a2a, 1.34], ["b", 4.1, -2.25, 0.44, 0x3fb4ff, 1.34], ["a", 5.85, -2.2, 0.44, 0xff5fa8, 1.34],
];
function labFlasks(g) {
  if (!kmodels["ic-flasks"]) return;
  const src = {},
    c = new THREE.Color();
  kmodels["ic-flasks"].traverse((o) => o.isMesh && (src[o.name] = o.geometry));
  for (const part of ["_l", "_g"]) {
    const P = [],
      C = [],
      I = [];
    LABF.forEach(([k, x, z, h, col, y], n) => {
      if (part == "_l" && !col) return;
      const q = src[k + part],
        p = q.attributes.position,
        b = P.length / 3,
        cs = Math.cos(n) * h,
        sn = Math.sin(n) * h;
      c.setHex(col);
      for (let i = 0; i < p.count; i++) {
        P.push(x + p.getX(i) * cs + p.getZ(i) * sn, (y || 1.42) + 0.01 + p.getY(i) * h, z - p.getX(i) * sn + p.getZ(i) * cs);
        C.push(c.r, c.g, c.b);
      }
      for (const i of q.index.array) I.push(b + i);
    });
    const r = new THREE.BufferGeometry();
    r.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    if (part == "_l") r.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    r.setIndex(I);
    g.add(new THREE.Mesh(r, part == "_l" ? RACKM : glass)); // (both flat shaded)
  }
}
function buildBiolab(g) {
  hallN(g, "biolabin", 14, 10);
  for (const x of [-10, 10]) {
    A(g, Cy(1.6, 1.6, 3.2, 10), 0x4cff9a, x, 1.7, 2, 0x14a05a);
    const gl = new THREE.Mesh(Cy(1.9, 1.9, 3.5, 10), glass);
    gl.position.set(x, 1.8, 2);
    g.add(gl);
    ob(g, x, 2, 2.2, "biolabin");
  }
  labFlasks(g);
  A(g, Bx(3.6, 3, 0.3), 0xf2c230, 0, 5.9, -10.4, 0x806010);
  A(g, Cy(1, 1, 0.1, 6), 0x222222, 0, 5.9, -10.6).rotation.x = Math.PI / 2;
  doorGlass(g, "biolabin", "z", -10);
  (TP.biolab = TP.biolab || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 28, 1.6);
}
function buildWorkshop(g) {
  hall(g, "workshopin", 14, 9, 1);
  doorGlass(g, "workshopin", "x", 14);
  (TP.workshop = TP.workshop || {}).in = rectPad(mkPad(g, 11.6, 0), "x", 13.7, 0, 18, -1.6);
}

function buildDemo(g) {
  hallN(g, "demoin", 14, 10);
  const O = (x, z, r) => ob(g, x, z, r, "demoin");
  for (const z of [-5, -1, 3, 7]) {
    for (const [n, x] of [
      [0, -12.5],
      [1, -11],
    ]) {
      barrel(g, BRR, x, z + n * 0.4);
    }
    milCrate(g, -11.8, z + 1.9, z * 0.4, "demoin");
    O(-12.5, z, 0.6);
    O(-11, z + 0.4, 0.6);
  }
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.8),
    new THREE.MeshBasicMaterial({ map: signTex("DEMOLITION", 512, 100, "#ff9a30", "#222222") }),
  );
  sg.position.set(0, 3.1, 9.6);
  sg.rotation.y = Math.PI;
  g.add(sg);
  if (false) {
    // the magazine crate moved to the military base (Captain John)
    const o = G(),
      bm = A(o, Cy(0.9, 0.9, 5, 14), 0xff9a30, 0, 2.5, 0, 0xc05a10);
    bm.material.transparent = true;
    bm.material.opacity = 0.3;
    beamify(bm); // fades out upwards, with a ring of light on the ground
    A(o, Bx(1.4, 0.9, 0.9), 0x5a6b3a, 0, 0.45, 0);
    A(o, Bx(1.42, 0.2, 0.92), 0xffd24a, 0, 0.45, 0, 0x806010);
    o.position.set(10, 0, 3);
    g.add(o);
    O(10, 3, 1.2);
    MAGOBJ = { m: o, x: g.position.x + 10, z: g.position.z + 3 };
  }
  doorGlass(g, "demoin", "z", -10);
  (TP.demo = TP.demo || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 28, 1.6);
}
const BARM = {
  bar: new THREE.MeshPhongMaterial({ color: 0x6a727e, flatShading: true, shininess: 40 }),
  frame: new THREE.MeshPhongMaterial({ color: 0x3a3f48, flatShading: true, shininess: 10 }),
};
function buildPolice(g) {
  hallN(g, "militaryin", 16, 10);
  // the cell: two panels of bars in front (x = 8.6), each with a door at its left end, and one at the side (z = 1.6)
  if (kmodels["ic-bars"])
    for (const [x, z, ry, w] of [
      [8.6, -9.75, -Math.PI / 2, 5.7],
      [8.6, -4.05, -Math.PI / 2, 5.7],
      [8.6, 1.6, 0, 7.2],
    ]) {
      const o = kmodels["ic-bars"].clone(true);
      o.traverse((m) => {
        if (m.isMesh) m.material = BARM[m.material.name];
      });
      o.scale.set(w, 3.7, 3.7);
      o.position.set(x, 0.08, z);
      o.rotation.y = ry;
      g.add(o);
      if (ry) A(g, Bx(0.14, 0.34, 0.2), 0xd8a52a, x, 1.55, z + w * 0.262); // the lock of the door
    }
  A(g, Bx(0.22, 3.9, 0.22), 0x3a3f48, 8.6, 1.95, 1.6); // the corner post
  for (let k = 0; k < 8; k++) {
    ob(g, 8.6, -8.4 + k * 1.4, 0.5, "militaryin");
  }
  for (let k = 0; k < 5; k++) {
    ob(g, 8.6 + k * 1.4, 1.6, 0.5, "militaryin");
  }
  A(g, Bx(5, 1.2, 0.3), 0x1d4fa8, 0, 5.2, -10.4, 0x0a2a70);
  mkCube(g, 3, 0, -2, "shield", 0x6ab0ff);
  doorGlass(g, "militaryin", "z", -10);
  (TP.military = TP.military || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 32, 1.6);
}
// a weapon rack with three guns in it, as one mesh with vertex colours. st: the standing one (2.6 m wide), else the one for
// the wall (1.3 m wide). Racks: "Weapon racks (Low-poly)" by Saucy (sketchfab.com/saucy), CC BY 4.0, changed
const RACKS = [null, null],
  RACKM = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 20, side: THREE.DoubleSide });
function rackMesh(st) {
  const K = st ? 1 : 0;
  if (RACKS[K]) return new THREE.Mesh(RACKS[K], RACKM);
  if (!kmodels["ic-racks"] || !kmodels["pk-rifle"] || !kmodels["pk-shotgun"]) return null;
  const w = G(),
    r = kmodels["ic-racks"].clone(true),
    S = st ? 2.24 : 2.2;
  r.traverse((o) => {
    if (o.isMesh && o.material.name != (st ? "rackA" : "rackB")) o.visible = false;
  });
  r.scale.setScalar(S);
  w.add(r);
  for (let i = 0; i < 3; i++) {
    const rf = (i + K) % 2,
      o = G();
    o.add(fitWorld(rf ? "pk-rifle" : "pk-shotgun", st ? 1.6 : 1.5));
    if (st) {
      // on its stock, leaning against the bar
      o.rotation.order = "YXZ";
      o.rotation.set(-0.12, 0, Math.PI / 2);
      o.position.set((i - 1) * 0.78, 0.93, 0.03);
    } else o.position.set(0, [0.22, 0.56, 0.88][i] * S, 0.1 * S);
    w.add(o);
  }
  w.updateMatrixWorld(true);
  const P = [],
    N = [],
    C = [],
    v = new THREE.Vector3(),
    n3 = new THREE.Matrix3(),
    wood = new THREE.Color(0x7d5c3e);
  w.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const a = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).attributes,
      c = o.material.name == "rackA" || o.material.name == "rackB" ? wood : o.material.color;
    n3.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld);
      P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize();
      N.push(v.x, v.y, v.z);
      C.push(c.r, c.g, c.b);
    }
  });
  const q = (RACKS[K] = new THREE.BufferGeometry());
  q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  q.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  return new THREE.Mesh(q, RACKM);
}
function buildArmory(g) {
  hallN(g, "armoryin", 16, 10);
  for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
    // weapon racks on the south wall: standing ones, and between them ones that hang on the wall (inside the wall's own collision)
    const st = Math.abs(x) % 8 == 4,
      m = rackMesh(st);
    if (m) {
      m.position.set(x, st ? 0.06 : 0.5, st ? 9.28 : 9.72);
      m.rotation.y = Math.PI;
      g.add(m);
    } else A(g, Bx(2.4, 1.8, 0.5), 0x6b4a3a, x, 0.9, 9.4);
    if (st) for (const t of [-0.9, 0, 0.9]) ob(g, x + t, 9.28, 0.45, "armoryin");
  }
  A(g, Bx(2, 1, 1.6), 0x555566, -11, 0.5, -3);
  A(g, Bx(1.6, 0.1, 1.2), 0xff6a2a, -11, 1.05, -3, 0xff4a10);
  ob(g, -11, -3, 1.5, "armoryin");
  A(g, Bx(3, 1, 0.3), 0xd1493a, 0, 5.2, -10.4, 0x801810);
  {
    const o = G();
    const r = G();
    A(r, Cy(0.17, 0.17, 1.9, 8), 0x4a5a3a, 0, 0, 0).rotation.z = Math.PI / 2;
    A(r, Cy(0.24, 0.17, 0.35, 8), 0x2a2d33, 0.98, 0, 0).rotation.z = Math.PI / 2;
    A(r, Bx(0.3, 0.25, 0.2), 0x6b4a3a, 0.1, -0.28, 0);
    A(r, Bx(0.1, 0.1, 0.1), 0xff4a2a, -0.5, 0.22, 0, 0xff2010);
    if (kmodels["pk-rocket"]) {
      while (r.children.length) r.remove(r.children[0]);
      {
        const w = fitRocket(2.2, true);
        w.rotation.y = Math.PI / 2;
        r.add(w);
      }
    }
    r.position.set(0, 1.62, 0); // above the table of the plan (tools/halls_plan.py)
    o.add(r);
    o.position.set(-3, 0, 0.5);
    g.add(o);
    RKTB = { o, r, x: g.position.x - 3, z: g.position.z + 0.5 };
  }
  DISP.length = 0;
  [
    ["pistol", -8, 0.9],
    ["shotgun", 0, 2.5],
    ["rifle", 8, 2.4],
  ].forEach(([id, lx, len]) => {
    const tz = 4.5;
    const o = G();
    o.position.set(lx, 1.45, tz); // on the tables of the plan
    g.add(o);
    const n = GMOD[id][0];
    if (kmodels[n]) o.add(fitWorld(n, len, "gun"));
    else A(o, Bx(len, 0.2, 0.2), 0x3a3a44, 0, 0.1, 0);
    const gl = A(o, Bx((len + 0.4) * 2, 1, 1), 0x3aa0ff, 0, 0.47, 0, 0x2080ff);
    gl.material.transparent = true;
    gl.material.opacity = 0.35;
    DISP.push({ id, o, gl, x: g.position.x + lx, z: g.position.z + tz });
  });
  doorGlass(g, "armoryin", "z", -10);
  (TP.armory = TP.armory || {}).in = rectPad(mkPad(g, 0, -7.4), "z", 0, -9.7, 32, 1.6);
}
