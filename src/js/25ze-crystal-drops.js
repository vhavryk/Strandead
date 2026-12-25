// ---- crystals that fall out of a killed brute or burster (the user, 25.12.2026): 1 to 3, they jump out of the body, land 1.2-2.4 m from it,
// hang there and turn; the hero takes them by walking near, the crystal collector pulls them from 35 m like the others. One instanced
// mesh, drawn only while there are any within DR metres; the same kind of material as the pieces of stones (25zc): no new program ----
const CRD = {
  MAX: 60, // more than that: the oldest goes
  LIFE: 300, // s on the ground, the last 3 s it shrinks away
  R: 2, // m: taken on foot
  RC: 3.5, // from the car
  DR: 120,
  S: 0.34,
  UP: 0.8, // m over the ground
  L: [],
  m: null,
  q: new THREE.Quaternion(),
  ax: new THREE.Vector3(0, 1, 0),
  M: new THREE.Matrix4(),
  P: new THREE.Vector3(),
  V: new THREE.Vector3(),
  C: [0x6a86e6, 0x5a66d2, 0x86a4f2],
};
function crdInit() {
  if (CRD.m) return;
  const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1c2a66 }), CRD.MAX);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CRD.MAX * 3), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.count = 0;
  m.visible = false;
  scene.add(m);
  CRD.m = m;
}
// can a crystal from x, z lie at a, b: no wall between, no water, not inside a tree, a stone or a car
function crdFree(x, z, a, b) {
  if (inWater(a, b) || aimWall(x, z, a, b)) return false;
  for (const o of obstacles) {
    if (Math.abs(o.x - a) > 12 || Math.abs(o.z - b) > 12 || (o.n && o.n.t > 0) || (o.v && !o.v.visible)) continue;
    if (Math.hypot(o.x - a, o.z - b) < (o.r || 0) + 0.3) return false;
  }
  return true;
}
function crdDrop(x, y, z, num) {
  crdInit();
  const a0 = Math.random() * 6.28;
  for (let i = 0; i < num; i++) {
    let tx = x,
      tz = z;
    for (let k = 0; k < 8; k++) {
      const a = a0 + (i * 6.28) / num + k * 0.8,
        r = 1.2 + Math.random() * 1.2;
      if (crdFree(x, z, x + Math.cos(a) * r, z + Math.sin(a) * r)) {
        tx = x + Math.cos(a) * r;
        tz = z + Math.sin(a) * r;
        break;
      }
    }
    if (CRD.L.length >= CRD.MAX) CRD.L.shift();
    // t: its age, f: the time of the flight to the hero (-1 = lies)
    CRD.L.push({ x0: x, z0: z, x: tx, y, z: tz, t: 0, f: -1, d: 0, r: Math.random() * 6, c: new THREE.Color(CRD.C[(Math.random() * 3) | 0]) });
  }
}
function crdUpd(dt) {
  const L = CRD.L,
    m = CRD.m;
  if (!m || (!L.length && !m.visible)) return;
  const px = pl.position.x,
    py = pl.position.y,
    pz = pl.position.z,
    pull = MAGT > 0 && MAGON && !DRIVE,
    rr = pull ? 35 : DRIVE ? CRD.RC : CRD.R;
  let n = 0;
  for (let i = 0; i < L.length; i++) {
    const q = L[i];
    q.t += dt;
    q.r += dt * (q.f < 0 ? 2.2 : 9);
    let k = Math.min(1, q.t / 0.55), // out of the body in an arc
      x = q.x0 + (q.x - q.x0) * k,
      z = q.z0 + (q.z - q.z0) * k,
      y = q.y + CRD.UP + Math.sin(k * Math.PI) * 1.5 + (k < 1 ? 0 : Math.sin(q.t * 2.6 + q.x) * 0.08),
      s = CRD.S * (0.5 + 0.5 * k) * Math.min(1, Math.max(0, CRD.LIFE - q.t) / 3);
    const d = Math.hypot(x - px, z - pz),
      near = Math.abs(q.y - py) < 5; // (the halls are 500 m under the same place)
    if (q.f < 0 && k >= 1 && near && d < rr && !FLYING && !DYING) {
      q.f = 0;
      q.d = 0.22 + d / 45;
      sfx("pick");
    }
    if (q.f >= 0) {
      q.f += dt;
      k = Math.min(1, q.f / q.d);
      const e = k * k * (3 - 2 * k);
      x += (px - x) * e;
      z += (pz - z) * e;
      y += (py + 1.1 - y) * e + Math.sin(k * Math.PI) * 0.4;
      s = CRD.S * (1 - 0.5 * k);
      if (k >= 1) {
        inv.crystal++;
        sparks(px, py + 1.1, pz, 0x6affff, 4);
        ui();
      }
    }
    if ((q.f >= 0 && k >= 1) || q.t >= CRD.LIFE) {
      L.splice(i--, 1);
      continue;
    }
    if (!near || d > CRD.DR) continue;
    CRD.M.compose(CRD.P.set(x, y, z), CRD.q.setFromAxisAngle(CRD.ax, q.r), CRD.V.set(s, s * 1.9, s));
    CRD.M.toArray(m.instanceMatrix.array, n * 16);
    q.c.toArray(m.instanceColor.array, n * 3);
    n++;
  }
  m.count = n;
  m.visible = n > 0;
  if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
